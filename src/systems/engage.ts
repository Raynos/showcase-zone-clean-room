import { angleDiff, clamp01 } from '../core/util';
import type { Game } from '../game';
import type { Hittable } from './combat';
import type { Mob } from './mobs';

/**
 * Whether the player is in the fight or leaving it, for the camera.
 *
 * The camera frames the combat target only while the player is engaged: attacking, strafing
 * around it or closing on it. Steering away from it for 0.4 s, or sprinting anywhere but at it,
 * releases the framing and asks the camera to swing behind the direction of travel. About three
 * seconds of that drops the target altogether and holds off auto-targeting until the player
 * attacks, picks a target, or stops running.
 *
 * In first person nothing is framed and nothing swings: the view is the player's alone.
 */
export class Engagement {
  /** the target to frame this frame, or null */
  framed: Hittable | null = null;
  danger = false;
  /** Passing a camp with the stick held keeps the route in view. */
  travelling = false;
  private fightT = 0;
  private travelT = 0;
  /** A tap or cycle is a request to turn even if the player is moving. */
  chooseTarget() {
    this.manual = this.disengaged = this.game.combat.autoTargetOff = false;
    this.fightT = 1.7; this.travelT = 0;
  }
  private lastThreat: Hittable | null = null;
  private hold = 0;
  /** The walking line stays with the selected machine. Keep room for the
   * other wind-up even when a lunge briefly takes us outside its range. */
  get packThreat(): Hittable | null {
    const m = this.lastThreat as Mob | null;
    return m?.alive && m.camp && (this.danger || this.hold > 0 && m.state === 'windup') ? m : null;
  }
  /** Safer side of a melee exchange along a bank. Zero keeps the normal
   * shoulder. Hold it through a turn so a circling target cannot flip it
   * back and forth on consecutive frames. */
  openSide = 0;
  private sideTime = 0;
  private bankSide(dt:number) {
    const g=this.game, t=this.framed, p=g.player.pos;
    if (!t || g.interior || !(g.cameraRig.combatFollow ?? g.cameraRig.autoFollow) || g.cameraRig.fp ||
        g.cameraRig.steering || g.cameraRig.cine || !(t as Partial<Mob>).camp) {
      this.sideTime = this.openSide = 0;
      return;
    }
    if ((this.sideTime -= dt) > 0) return;
    this.sideTime = .25;
    // The three samples lie beyond the fighters in the direction of
    // view. Prefer a low horizon beside a high wall or embankment.
    const a=Math.atan2(p.x-t.pos.x,p.z-t.pos.z);
    const horizon=(yaw:number)=>g.terrain.h(p.x-Math.sin(yaw)*10,p.z-Math.cos(yaw)*10)-p.y;
    const left=horizon(a-.68), right=horizon(a+.68);
    if (Math.max(left,right)>2.8 && Math.abs(left-right)>2.6) {
      this.openSide = left<right ? -1 : 1;
      this.sideTime = 1.25;
    } else if (horizon(a)<1) this.openSide=0;
  }
  /** 0..1 strength of the swing behind the direction of travel */
  flee = 0;
  /** true once the target has been dropped for running away */
  disengaged = false;
  private awayT = 0; private fleeT = 0; private calmT = 0; private manual = false;
  constructor(private game: Game) {}

  /**
   * The player let go of the target on purpose (held the target button): drop it, and leave
   * auto-targeting off until they attack, pick a target or the fight ends.
   */
  clearTarget() {
    const c = this.game.combat;
    if (c.stance === 'shooter') return;
    // A bar hold finishes between frames. Combat checks this flag before
    // the next update of the camera and could otherwise reselect the mob.
    c.autoTargetOff = this.disengaged = this.manual = true;
    c.target = this.framed = this.lastThreat = null;
    this.calmT = this.hold = this.fightT = 0;
    this.danger = false;
  }

  update(dt: number) {
    const g = this.game, c = g.combat, pl = g.player;
    const inFight = g.mobs.inCombat > 0;
    if (c.stance === 'melee' && (c.target || inFight) && !g.paused && !pl.dead &&
        !g.input?.uiCapture && g.input?.pressed?.('releaseTarget')) {
      this.clearTarget();
      g.sfx('ui_click', { vol:.7, pitch:.75 });
    }
    // Finish an already committed swing without turning its recovery or
    // subsequent hits into a new request to frame the enemy.
    if (this.manual) {
      const input = g.input;
      if (!inFight || c.stance === 'shooter' || input?.pressed?.('attack') ||
          input?.pressed?.('skill1') || input?.pressed?.('skill2') || input?.pressed?.('skill3') ||
          input?.pressed?.('overdrive')) {
        this.manual = this.disengaged = false;
      } else c.target = null;
    }
    const t = c.target && c.target.alive ? c.target : null;
    // what the player would be running from: the target, else the nearest robot that is after them
    let threat: Hittable | null = t;
    if (!threat && inFight) {
      let bd = 1e9;
      for (const m of g.mobs.list) {
        if (!m.alive || !m.aggro) continue;
        const d = Math.hypot(m.pos.x - pl.pos.x, m.pos.z - pl.pos.z);
        if (d < bd) { bd = d; threat = m; }
      }
    }
    const attacking = !this.manual && (c.busy || c.aiming);
    this.fightT = attacking ? 1.2 : Math.max(0,this.fightT-dt);
    const pack = !!(threat as Partial<Mob> | null)?.camp;
    const held = g.input?.holdingMove || pl.moveHeading != null;
    // Losing control briefly to a flinch must not turn a through-run
    // into a lock-on. Stopping, striking or choosing a target invites
    // the framing back. Named threats keep their explicit cues.
    if (!pack || !inFight || this.fightT > 0) this.travelT = 0;
    else {
      // Stopping to inspect a seal or fetch a parcel is still a
      // through-run. Only extend an existing approach, so a pickup
      // appearing mid-fight never takes the view off the opponent.
      const id = this.travelT > 0 ? g.interact?.current?.id : undefined;
      const atTask = id?.startsWith('shift_') || id?.startsWith('fq_') || id === 'cratefall_open';
      this.travelT = held || atTask ? .45 : Math.max(0,this.travelT-dt);
    }
    this.travelling = this.travelT > 0;
    // judged by where the stick points, so a knockback or a roll is not a retreat
    let along = 0;
    if (threat && pl.moveHeading !== null && !pl.rolling && pl.speed2d > 2) {
      along = Math.cos(angleDiff(pl.moveHeading, Math.atan2(threat.pos.x - pl.pos.x, threat.pos.z - pl.pos.z)));
    }
    const away = along < -0.35;
    if (attacking || !threat) this.awayT = 0;
    else if (away) this.awayT += dt;
    else this.awayT = Math.max(0, this.awayT - dt * 3);
    const sprintOff = pl.sprinting && along < 0.7;
    const fleeing = inFight && !!threat && !attacking && (this.awayT > 0.4 || sprintOff);
    // ease the swing in, so a short step back out of a red circle does not whip the camera round
    this.flee = fleeing ? (sprintOff ? 1 : clamp01((this.awayT - 0.4) / 0.35)) : 0;
    this.fleeT = fleeing ? this.fleeT + dt : 0;
    if (fleeing && this.fleeT > 2.6 && c.target) { c.target = null; this.disengaged = true; }
    if (this.disengaged) {
      this.calmT = away || sprintOff ? 0 : this.calmT + dt;
      // back in it: the player attacked or chose a target, the fight ended, or they stopped running
      if (attacking || c.target || !inFight || (!this.manual && this.calmT > 0.8)) { this.disengaged = false; this.manual = false; this.calmT = 0; }
    }
    c.autoTargetOff = this.disengaged;
    this.framed = t && !fleeing && inFight && c.target === t ? t : null;
    this.danger = false;
    this.hold -= dt;
    // A selected enemy owns the attack controls. The lens also needs to
    // protect the enemy winding up a blow, even while the hero is idle.
    if (this.travelling) { this.framed=null; this.flee=0; }
    if (inFight && !this.travelling && !fleeing && !this.disengaged && c.stance === 'melee' && !g.cameraRig.fp) {
      let nearest = Infinity, windup: Mob | null = null, brood: Mob | null = null;
      for (const m of g.mobs.list) {
        if (!m.alive || !m.aggro) continue;
        if (m.mech?.kind === 'brood' && m.targetable && m.pos.distanceToSquared(pl.pos) < 25 ** 2) brood = m;
        if (!m.atk || !(m.state === 'windup' || m.state === 'active')) continue;
        if (m.atk.type === 'summon' || m.atk.type === 'rain' || m.atk.type === 'ring') continue;
        const d = Math.hypot(m.pos.x - pl.pos.x, m.pos.z - pl.pos.z);
        if (d > m.atk.range[1] + m.radius + 2 || d > 24) continue;
        const score = d - (m === this.lastThreat ? 2 : 0) - (m === t ? 1 : 0);
        if (score < nearest) { nearest = score; windup = m; }
      }
      // Larvae cross the hero's feet during the mother's pounce. Following
      // each one can swing the lens away from a charge and back twice in a
      // second. Keep the parent in view through the turn after a joust.
      const charging = brood?.state === 'windup' || brood?.state === 'active' || brood?.atk?.id === 'joust';
      if (brood && (charging || (!windup || windup.summoner === brood) && (!attacking || t === brood))) {
        this.lastThreat = brood;
        this.hold = .4;
        this.danger = charging;
      } else if (windup) {
        this.lastThreat = windup; this.hold = .4; this.danger = true;
      }
      // Ordinary packs have two attack turns. Whipping between their
      // opposite flanks leaves the chosen target under or behind the lens.
      // Keep its lane through knockback and recovery. The red edge cue
      // still points at a second attacker out of view. Named encounters
      // retain priority for their committed mechanics.
      const other = this.lastThreat as Mob | null;
      if (t && !brood && g.mobs.inCombat > 1 && !other?.isBoss && !other?.elite) {
        this.framed = t;
      } else if (this.hold > 0 && this.lastThreat?.alive) this.framed = this.lastThreat;
      else this.framed ??= threat;
    } else { this.hold = 0; this.lastThreat = null; }
    // First person never turns the view by itself: the target keeps its marker and the player looks.
    // Engagement still decides when a retreat drops the target. The shooter stance has no target to
    // frame at all: the crosshair is the aim (systems/stance.ts).
    if (g.cameraRig.view === 'first' || c.stance === 'shooter') { this.framed = null; this.flee = 0; }
    if (c.stance === 'shooter') { this.disengaged = false; this.manual = false; c.autoTargetOff = true; }
    this.bankSide(dt);
  }
}
