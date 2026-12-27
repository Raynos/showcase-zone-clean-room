import type { Game } from '../game';
import type { Mob } from '../systems/mobs';

/** The shell belongs to the mother even when the reticle is on a larva.
 * Keep a detached reticle or a passing field mite from swapping out her
 * health bar in the middle of the hatch. Never acquire a combat target. */
export function broodFrame(g: Game, previous: Mob | null): Mob | null {
  if (g.bossMob || g.combat.safeGround || g.player.dead) return null;
  const t = g.combat.target as Mob | null;
  const owner = t?.summoner?.alive ? t.summoner : t;
  if (owner?.alive && owner.mech?.kind === 'brood' && owner.state !== 'return') return owner;
  const active = (m: Mob) => m.alive && m.aggro && m.state !== 'return' && !m.mending &&
    m.pos.distanceToSquared(g.player.pos) <= 25 * 25;
  if (previous && active(previous)) return previous;
  if (g.mobs.inCombat) {
    for (const m of g.mobs.list) if (m.mech?.kind === 'brood' && active(m)) return m;
  }
  return null;
}

/** Inside a drop's clearing, direct the player to a living guard rather
 * than to the closed box. A selected guard takes priority over distance. */
export function supplyGuard(guards: readonly Mob[], p: {x: number; z: number}, selected: unknown) {
  let pick: Mob | null = null, distance = Infinity;
  for (const m of guards) {
    if (!m.alive || !m.targetable) continue;
    if (m === selected) return m;
    const d = (m.pos.x - p.x) ** 2 + (m.pos.z - p.z) ** 2;
    if (d < distance) { pick = m; distance = d; }
  }
  return pick;
}

export function finishResult(kind: 'finished' | 'punished' | 'expired', name: string) {
  return kind === 'finished' ? name + ' defeated' : kind === 'punished' ? name + ' punished' : name + ' · Opening closed';
}
