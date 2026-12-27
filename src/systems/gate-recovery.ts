import type { Game } from '../game';
import { RAY_WORLD } from '../core/physics';
import type { EliteDef } from '../data/enemies';
import { ITEMS, REPAIR_KIT_PRICE } from '../data/items';
import { OUTPOST_BY_ID } from '../data/outposts';
import { retryApproach } from '../world/spots';
import type { Interactable } from './interact';
import type { Mob } from './mobs';

const ROADS = {
  gatecrasher: { quest: 'q_gatecrasher', road: 'South gate', post: 'b1' },
  big_pallet: { quest: 'q_bigpallet', road: 'East gate', post: 'b2' },
};

function attempt(g: Game) {
  // playerDeath comes *after* resetAggro. Read the actual reservation here,
  // never infer an attempt from a nearby elite, a target or the last hit.
  const owner = g.combat['retryGate'], boss = owner?.elite;
  if (!owner || !boss || (boss.id !== 'gatecrasher' && boss.id !== 'big_pallet')) return;
  const slot = g.mobs.elites.find(s => s.mob === owner);
  const at = retryApproach(boss);
  if (!slot || !at || owner.standIn) return;
  return { ...ROADS[boss.id], boss, slot, at };
}
type Attempt = NonNullable<ReturnType<typeof attempt>>;

/** The cause can be a larva or passing robot. The opening belongs to the
 * machine the player will actually face, with the weapon now in hand. */
function opening(g: Game, boss: EliteDef) {
  const gun = g.combat.shooter.kind;
  if (boss.id === 'big_pallet') return gun
    ? 'Roll sideways as the forks arrive. Aim and fire during the skid.'
    : 'Roll sideways as the forks arrive. Attack during the skid to break the plate.';
  const move = gun ? 'Shoot three larvae.' : 'Hold and release ' + (g.input.isTouch ? 'Attack' : 'left mouse') + ' on three larvae.';
  return move + ' Strike when the shell drops.';
}

function avoid(by: string) {
  if (by.endsWith('(pounce)')) return 'Roll out of the landing ring';
  if (by.endsWith('(bite)')) return 'Step out of the bite arc';
  if (by.endsWith('(jab)')) return 'Back out of the fork arc';
  if (/\((ram|charge)\)$/.test(by)) return 'Roll sideways as the forks arrive';
}

function stock(g: Game) {
  const st = g.state, kits = st.count('kit');
  const hint = !kits && st.packUsed >= st.packSize ? 'Pack full · Sell salvage'
    : kits >= ITEMS.kit.stack ? 'Kit stack full'
    : st.d.scrip < REPAIR_KIT_PRICE ? 'Short on scrip · Sell salvage'
    : st.d.scrip + ' scrip';
  return { count: kits === 1 ? '1 kit' : kits + ' kits', price: REPAIR_KIT_PRICE + ' scrip each', hint };
}

const skipNone = new Set<number>();

/** The ordinary road is outside the spawn exclusion. Only once the fresh
 * machine exists may a voluntary retry skip the final stretch. Stay on
 * this side of the gate, on a clear, walkable line from the actual player. */
function challengeSpot(g: Game, a: Attempt, m: Mob) {
  const from = g.player.pos;
  for (const back of [10, 9, 11, 8, 7]) {
    const x = a.boss.x - back * Math.sin(a.at.yaw), z = a.boss.z - back * Math.cos(a.at.yaw);
    const y = g.terrain.h(x, z), p = from.clone().set(x, y, z);
    const dx = m.pos.x - x, dz = m.pos.z - z, d = Math.hypot(dx,dz);
    if (d < 6 || d >= m.def.aggro || !g.terrain.reachable(x, z) ||
        !g.ground.isOpen(x, y, z) || !g.ground.isOpen(x, y + .1, z) ||
        !g.ground.reach(from, p, skipNone) ||
        g.mobs.covered(from, p, 1.2) || g.mobs.covered(p, m.pos, 1.2) ||
        g.mobs.list.some(other => other.alive && other.pos.distanceTo(p) < other.radius + 1.5)) continue;
    // The south road crests between here and the machine. Check sight
    // at chest height, reserving the knee check for the stretch we skip.
    p.y += 1.2;
    const ray = m.pos.clone().sub(p);
    ray.y += m.height * .8;
    const length = ray.length();
    if (g.physics.raycast(p, ray.normalize(), length, RAY_WORLD)) continue;
    return { x, y, z, yaw: Math.atan2(dx, dz) };
  }
}

/** One failed story attempt. Never persisted, never owns a spawn, a kill,
 * a purchase or a checkpoint. The player can always just walk away. */
export class GateRecovery {
  private pending?: Attempt;
  private road?: Attempt;
  private prompt?: Interactable;
  private crossing = 0;

  constructor(private g: Game) {
    g.state.events.on('playerDeath', () => {
      this.leave();
      this.pending = attempt(g);
      // The same last hit is printed by Combat and kept in Character.
      const last = g.combat.lastDefeat.at(-1);
      if (this.pending && last?.avoid === 'Dodge the warning') last.avoid = avoid(last.by) ?? last.avoid;
    });
    g.state.events.on('respawn', () => this.arrive());
  }

  private live(a: Attempt) {
    const g = this.g;
    return !g.interior && !g.travelling && !g.combat.checkpoint && !g.state.flag('gate_' + a.boss.gate) &&
      g.quests.status(a.quest) === 'active' && (a.quest !== 'q_bigpallet' ||
        (g.state.flag('shift_hob') > 0 && g.state.flag('shift_wedge') > 0));
  }

  get returning() {
    const a = this.pending;
    return !!(a?.slot.mob?.alive && this.live(a));
  }

  get report() {
    const a = this.pending, g = this.g;
    if (!a || !this.returning) return;
    const distance = Math.round(Math.hypot(a.boss.x - a.at.x, a.boss.z - a.at.z));
    return { road: a.road, distance, name: a.boss.name, opening: opening(g, a.boss), ...stock(g) };
  }

  private arrive() {
    const a = this.pending, g = this.g, p = g.player.pos;
    this.pending = undefined;
    // Combat rechecks for a win from a shot in flight and chooses open
    // ground. A checkpoint or a fallback away from the road gets no offer.
    if (!a || !this.live(a) || a.slot.mob || a.slot.respawn !== 0 || !g.combat['retrySpot'] ||
        Math.hypot(p.x - a.at.x, p.z - a.at.z) > .5 || !g.ground.isOpen(p.x, p.y, p.z)) return;
    g.input.consume('interact');
    this.road = a;
    this.crossing = 0;
    this.prompt = g.interact.add({
      id: 'gate_rematch', icon: 'dodge', label: 'Rematch · Kits', pos: p.clone(), radius: 3,
      enabled: () => this.ready(a), onUse: () => { void this.choose(a); },
    });
  }

  private ready(a: Attempt) {
    const g = this.g, pl = g.player, m = a.slot.mob;
    return this.road === a && !!this.prompt && this.live(a) && !pl.dead && pl.controllable &&
      !pl.mode && !pl.rolling && !pl.down && pl.grounded && !g.cameraRig.cine &&
      !g.combat.busy && !g.mobs.inCombat && !g.input.uiCapture && !g.panels?.isOpen && !g.panels?.modalOpen &&
      !!m?.alive && m.targetable && !m.aggro && m.hp === m.maxHp &&
      pl.pos.distanceTo(this.prompt.pos) <= this.prompt.radius;
  }

  private async choose(a: Attempt) {
    const g = this.g, ui = g.panels, m = a.slot.mob;
    if (!ui || !m || !this.ready(a)) return;
    const kits = stock(g), post = OUTPOST_BY_ID[a.post];
    const choice = await ui.choose(a.boss.name, opening(g, a.boss), [
      { id: 'retry', title: 'Rematch · Free', sub: 'Skip the patrols and start the fight', pri: true },
      { id: 'kits', title: 'Browse supplies · ' + kits.count + ' left', sub: kits.price + ' · ' + kits.hint },
    ], 'Stay here');
    if (!choice || ui !== g.panels || a.slot.mob !== m || !this.ready(a)) return;
    if (choice === 'kits') {
      // The post owns quantity, confirmation, capacity and the transaction.
      ui.open('shop', { tab: 'supplies', from: post.vendor });
      return;
    }
    if (choice !== 'retry') return;
    const at = challengeSpot(g, a, m);
    if (!at) { g.hud.toast('Road blocked · Approach on foot', 'warn'); return; }
    this.leave();
    g.input.discardActions();
    g.player.teleport(at.x, at.y + .1, at.z, at.yaw);
    g.cameraRig.snap(at.yaw + Math.PI, g.cameraRig.fp || g.combat.stance === 'shooter' ? .035 : .16);
    g.player.invuln = 0;
    // Let namedFight turn the camps away before their first sight check.
    m.aggro = true;
  }

  private leave() {
    if (!this.road) return;
    // Consume only our own one-use shelter, including instant shots
    // which don't keep Combat.busy set until the next simulation step.
    this.g.combat['retrySpot'] = null;
    this.g.combat.graceT = 0;
    if (this.prompt) this.g.interact.remove(this.prompt);
    this.prompt = this.road = undefined;
  }

  /** After combat, before the sight checks. Reading at the road is safe.
   * A short, narrow approach also works after a long stop to shop. */
  update(dt: number) {
    const a = this.road;
    if (!a) return;
    const g = this.g, c = g.combat, pl = g.player, m = a.slot.mob;
    if (pl.dead || !pl.controllable || pl.mode || !this.live(a) || g.cameraRig.cine) { this.leave(); return; }
    // The frame of respawn still carries the previous life's trigger.
    // The first camp scan reserves or builds the fresh machine below.
    if (!m && a.slot.respawn === 0) return;
    if (c.busy || (c.stance === 'shooter' && (c.shooter.firing || c.shooter.sinceShot === 0)) ||
        g.mobs.inCombat || m?.aggro || (m && !m.alive) || c.sinceHurt === 0) {
      this.leave();
      return;
    }
    if (this.prompt) {
      if (c['retrySpot']) return;
      g.interact.remove(this.prompt);
      this.prompt = undefined;
      this.crossing = 4;
    }
    const p = pl.pos, dx = p.x - a.at.x, dz = p.z - a.at.z, sin = Math.sin(a.at.yaw), cos = Math.cos(a.at.yaw);
    this.crossing -= dt;
    if (dx * sin + dz * cos <= 0 || Math.abs(dx * cos - dz * sin) > 3 || this.crossing <= 0) {
      this.leave();
      return;
    }
    // Let the gate guard notice the approach before a camp can claim
    // the very same frame. Respect its normal sight and level range.
    c.graceT = 0;
    if (m?.state === 'idle' && m.watchesRoad && m.targetable &&
        Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < m.def.aggro * (m.level + 4 < g.state.d.level ? .6 : 1) && m.sees()) {
      m.aggro = true;
      this.leave();
    } else if (Math.hypot(a.boss.x - p.x, a.boss.z - p.z) < 7) this.leave();
    else c.graceT = .1;
  }
}
