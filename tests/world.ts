// A real Rapier world for the suite: the game's own terrain (world/terrain.ts) as the game builds it,
// plus whatever solids a test drops in. Headless: no renderer, no browser.
import RAPIER from '@dimforge/rapier3d-compat';
import { G_PLAYER, G_WORLD } from '../src/core/physics';
import { Terrain } from '../src/world/terrain';
import { HERO_HALF_H, HERO_RADIUS, OpenGround } from '../src/systems/saveguard';

await RAPIER.init();
export { RAPIER };

let terrain: Terrain | null = null;
/** the game's terrain, built once */
export function gameTerrain(): Terrain {
  if (!terrain) { terrain = new Terrain(); terrain.build(); }
  return terrain;
}

export interface TestWorld { world: RAPIER.World; terrain: Terrain; sheet: RAPIER.Collider; ground: OpenGround; hero: RAPIER.Collider }

/** the terrain sheet and the hero's capsule (a kinematic body, as entities/player.ts makes it) */
export function makeWorld(): TestWorld {
  const t = gameTerrain(), tm = t.trimesh();
  const world = new RAPIER.World({ x: 0, y: -22, z: 0 });
  const sheet = world.createCollider(RAPIER.ColliderDesc.trimesh(tm.vertices, tm.indices).setCollisionGroups(G_WORLD).setFriction(0.9));
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -500, 0));
  const hero = world.createCollider(RAPIER.ColliderDesc.capsule(HERO_HALF_H, HERO_RADIUS).setCollisionGroups(G_PLAYER), body);
  const ground = new OpenGround(world, (x, z) => t.h(x, z), hero, sheet);
  world.step();
  return { world, terrain: t, sheet, ground, hero };
}

/** a fixed box on the world group (a rock, a wall), centred at (x, y, z) */
export function box(w: RAPIER.World, x: number, y: number, z: number, hx: number, hy: number, hz: number, group: number | null = G_WORLD): RAPIER.Collider {
  const d = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z);
  if (group !== null) d.setCollisionGroups(group);
  return w.createCollider(d);
}

/** a closed, outward-wound box mesh (the way a modelled rock or a building shell is a trimesh), centred at (x, y, z) */
export function meshRock(w: RAPIER.World, x: number, y: number, z: number, h: number): RAPIER.Collider {
  const v = new Float32Array([-h, -h, -h, h, -h, -h, h, h, -h, -h, h, -h, -h, -h, h, h, -h, h, h, h, h, -h, h, h]);
  for (let i = 0; i < v.length; i += 3) { v[i] += x; v[i + 1] += y; v[i + 2] += z; }
  const i = new Uint32Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]);
  return w.createCollider(RAPIER.ColliderDesc.trimesh(v, i).setCollisionGroups(G_WORLD));
}

/** flat, open ground well away from the town and every designed spot: the tests' yard */
export const YARD = { x: -100, z: 60 };
