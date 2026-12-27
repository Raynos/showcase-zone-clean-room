import { OUTPOSTS } from '../data/outposts';
import { ELITES, type EliteDef } from '../data/enemies';
import { arrival } from '../systems/travel';
import { ARRIVAL, BANDS, BAND_GATES, GAUNTLET, SPAWN, type BandGate } from './layout';

/**
 * Every place the game itself puts the hero down: a new game's arrival, the town square, the field
 * respawns (each band gate's safe side, each signal post), the gauntlet's checkpoint. Each must be
 * open ground in the world as built (systems/saveguard.ts): the suite checks them against the
 * terrain, and the game checks them against the whole built world at boot and warns if one is not
 * (a warning fails tools/release-check.sh). A remaster that drops a rock on one is caught.
 */
export interface DesignedSpot { id: string; x: number; z: number; yaw: number; /** a fixed height (a raised floor), else the ground's */ y?: number }

/** the town respawn (systems/combat.ts, world/east.ts, world/outposts.ts use the same spot) */
export const TOWN_RESPAWN = { x: -30, z: 6, yaw: -Math.PI / 2 };

// Approach each fight on its own road, on the near side of the lock.
// The machine needs >16 m of room for a fresh spawn on the next scan.
const APPROACHES: Record<string, [number, number]> = {
  g12: [69, 50], g23: [87, 160.5], g34: [187.5, 114],
  g45: [192, -45], g56: [154, -165], shortcut: [78, -139],
};
export function retryApproach(elite: EliteDef) {
  const mark = elite.gate && APPROACHES[elite.gate];
  if (!mark) return null;
  const [x, z] = mark;
  return { x, z, yaw: Math.atan2(elite.x - x, elite.z - z) };
}

/** which way a band gate faces into its band (world/east.ts gateDir) */
export function gateDir(g: BandGate): [number, number] {
  const to = BANDS[g.to - 1], cx = (to.x0 + to.x1) / 2, cz = (to.z0 + to.z1) / 2;
  return g.axis === 'z' ? [0, Math.sign(cz - g.z) || 1] : [Math.sign(cx - g.x) || 1, 0];
}
/** a band gate's field respawn: `back` (9 m) back on its safe side (world/east.ts respawnPoint) */
export function gateRespawn(g: BandGate): { x: number; z: number; yaw: number } {
  const [dx, dz] = gateDir(g), back = g.back ?? 9;
  return { x: g.x - dx * back, z: g.z - dz * back, yaw: Math.atan2(dx, dz) };
}

export function designedSpots(): DesignedSpot[] {
  const out: DesignedSpot[] = [
    { id: 'arrival', ...ARRIVAL },
    { id: 'spawn', ...SPAWN },
    { id: 'town-respawn', ...TOWN_RESPAWN },
    { id: 'post:town', ...arrival('town') },
  ];
  for (const g of BAND_GATES) out.push({ id: 'gate:' + g.id, ...gateRespawn(g) });
  for (const elite of ELITES) {
    const mark = retryApproach(elite);
    if (mark) out.push({ id: 'retry:' + elite.id, ...mark });
  }
  for (const o of OUTPOSTS) out.push({ id: 'post:' + o.id, ...arrival(o.id) });
  const A = GAUNTLET.courts[0];
  out.push({ id: 'gauntlet-checkpoint', x: A.x, z: A.z + GAUNTLET.size / 2 + 6, yaw: Math.PI, y: GAUNTLET.y + 0.4 });
  return out;
}
