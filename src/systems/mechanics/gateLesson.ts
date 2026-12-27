import { Vector3 } from 'three';
import type { Game } from '../../game';
import type { AttackDef } from '../../data/enemies';
import { SPEAR, SWORD } from '../../data/moves';
import { SP } from '../../gfx/vfx/atlas';
import type { HitInfo } from '../combat';
import { availableForSwing } from '../melee-intent';
import type { Mob } from '../mobs';
import { Trick } from './tricks';

const point = new Vector3(), eye = new Vector3();

/** Brackets and arrow agree. Prefer a visible pick, then the closest
 * visible socket. Never point at a mite still materialising. */
export function broodTarget(g: Game, owner: Mob) {
  let visible: Mob | undefined, behind: Mob | undefined;
  let near = Infinity, far = Infinity;
  for (const m of owner.mobs.list) {
    if (m.summoner !== owner || !availableForSwing(m)) continue;
    const p = m.center(point).project(g.camera);
    const d = m.pos.distanceToSquared(g.player.pos);
    if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && Math.abs(p.z) <= 1) {
      if (m === g.combat.target) return { visible: m };
      if (d < near) { visible = m; near = d; }
    } else if (d < far) { behind = m; far = d; }
  }
  return { visible, behind: visible ? undefined : behind };
}

const lights = new Set([...SWORD.light, ...SPEAR.light].map(s => s.anim));

/** Feedback only. A skid is earned by evading, spent on a press, and
 * confirmed only on impact. No attacks, modifiers or target changes. */
export class GateLesson extends Trick {
  constructor(m: Mob) { super(m, 'gateLesson'); }

  private skidAt = -Infinity;
  private skidLive = false;
  reply: 'swing' | 'shot' | 'expired' | null = null;
  private contactAt = -Infinity;
  private tapAt = -Infinity;
  private shieldAt = -Infinity;
  private before?: Game['combat']['lastHurt'];
  caught = false;
  get resistedTap() { return this.g.simTime - this.tapAt < 1.15; }
  get shieldHit() { return this.g.simTime - this.shieldAt < .85; }
  get clean() { return this.g.simTime - this.contactAt < .85; }
  get skidAge() { return this.g.simTime - this.skidAt; }

  /** The dodge resolves at the end of the robot tick. Remember even
   * the first frame shown, in case the next press spends it at once. */
  showSkid() {
    this.skidAt = this.g.simTime;
    this.skidLive = true;
  }

  override onActive() {
    this.contactAt = this.skidAt = -Infinity;
    this.caught = this.skidLive = false;
    this.reply = null;
  }

  override strike(a: AttackDef) {
    // Called immediately before hurtPlayer. A protected roll spends no HP.
    if (a.type === 'charge') this.before = this.g.combat.lastHurt;
    return false;
  }

  override onHit(h: HitInfo) {
    const m = this.m, t = this.g.simTime;
    if (m.mech?.kind === 'brood') {
      if (m.mech.shielded) { this.shieldAt = t; return; }
      if (m.state !== 'stun' || m.stunTaken <= 1) return;
    } else {
      // Natural stagger can clear atk before this callback. A critical
      // proc, entry strike or ordinary shot cannot claim the counter.
      if (this.skidAge > .5 || !h.forced || (h.poise ?? 1) < 3 ||
          !(h.move === 'counter' || h.source === 'arrow' || h.source === 'bolt' || h.source === 'rifle')) return;
      this.skidLive = false;
      this.reply = null;
    }
    if (!this.clean) this.contactAt = t;
  }

  update(dt: number) {
    const g = this.g, m = this.m;
    if (!this.fighting) {
      this.contactAt = this.skidAt = this.shieldAt = this.tapAt = -Infinity;
      this.before = undefined;
      this.caught = this.skidLive = false;
      this.reply = null;
      return;
    }
    if (this.before) {
      this.caught = g.combat.lastHurt !== this.before;
      this.before = undefined;
    }
    const skid = g.combat.skiddingRam === m;
    if (skid) this.showSkid();
    else if (this.skidLive) {
      this.skidLive = false;
      const gun = g.combat.stance === 'shooter';
      this.reply = g.input.pressed('attack') || gun && g.input.pressed('fire2')
        ? gun ? 'shot' : 'swing' : 'expired';
    }
    const shell = m.mech?.shielded;
    if (shell && !g.combat.skillRunning && g.player.action && lights.has(g.player.action)) {
      // Children tick before their parent. Only a direct hit resets hurtT.
      for (const child of m.mobs.list) {
        if (child.summoner === m && child.alive && child.hurtT <= dt) {
          this.tapAt = g.simTime;
          break;
        }
      }
    }
    if (g.hideHud || g.cameraRig.cine || g.bossMob || !m.rig.root.visible || g.combat.safeGround) return;
    if (shell) {
      const target = broodTarget(g, m).visible;
      if (target) this.bracket(target, 0x8bedff, 1);
    } else if (skid || m.broken || (m.state === 'stun' && m.stunTaken > 1) || this.clean) {
      this.bracket(m, this.clean || skid ? 0x8fffd3 : 0xffd273, skid ? g.combat.counterFraction : 0);
    }
  }

  /** Close the jaws around the socket or the open machine's near face
   * once on contact. Keep the sight and floor warnings clear. */
  private bracket(target: Mob, color: number, remaining: number) {
    const g = this.g, fx = g.fx, small = target !== this.m;
    target.center(point);
    if (small) point.y += target.height * .45 + .11;
    else {
      eye.subVectors(g.camera.position, point);
      if (eye.lengthSq() < target.radius ** 2) return;
      point.addScaledVector(eye.normalize(), target.radius * 1.05);
    }
    const size = Math.min(small ? .44 : .86, fx.thick(point, small ? 15 : 22));
    const age = g.simTime - this.contactAt;
    const snap = fx.calm || small ? 0 : Math.max(0, 1 - age / .22);
    const gap = size * (small ? 1.05 : 1.12 + .62 * remaining - .45 * snap);
    for (const side of [-1, 1]) {
      point.addScaledVector(fx.camR, side * gap);
      const rot = side < 0 ? 0 : Math.PI;
      fx.spot(point, { size: size * 1.4, color: 0x091e25, sprite: SP.CHEVRON, additive: false, rot });
      fx.spot(point, { size, color, sprite: SP.CHEVRON, glow: 2.1, core: .6, rot });
      point.addScaledVector(fx.camR, -side * gap);
    }
    if (snap && fx.strobe) fx.spot(point, { size: size * (3 - snap), color, sprite: SP.RING2, alpha: snap * fx.strobe, glow: 2 });
  }
}
