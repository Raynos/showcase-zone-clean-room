// Open ground, placing a saved hero, and the world stamp, against a real Rapier world on the game's terrain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RAPIER, YARD, box, makeWorld, meshRock } from './world';
import { G_PLAYER } from '../src/core/physics';
import { worldStamp } from '../src/core/world-stamp';
import { placeSaved, spotToSave, type Facing } from '../src/systems/saveguard';
import { TOWN_RESPAWN, designedSpots } from '../src/world/spots';

const Y = (w: ReturnType<typeof makeWorld>, x: number, z: number) => w.terrain.h(x, z);

test('the yard is open ground (the fixture the other tests stand on)', () => {
  const w = makeWorld();
  assert.equal(w.ground.check(YARD.x, Y(w, YARD.x, YARD.z), YARD.z), 'ok');
});

test('check() names every way a spot is not open ground', () => {
  const w = makeWorld(), g = w.ground, x = YARD.x, z = YARD.z, h = Y(w, x, z);
  box(w.world, x + 6, h + 1, z, 1.5, 2, 1.5);
  meshRock(w.world, x - 8, h + 2, z, 3);
  w.world.step();
  assert.equal(g.check(NaN, h, z), 'nan');
  assert.equal(g.check(260, 0, 0), 'oob');
  assert.equal(g.check(x, h - 4, z), 'underground');
  assert.equal(g.check(x + 6, h, z), 'buried', 'in a box');
  assert.equal(g.check(x - 8, h, z), 'inside', 'wholly inside a closed mesh, which Rapier does not see as solid');
  assert.equal(g.check(x, h + 5, z), 'noground', 'in mid air');
  assert.equal(g.check(x, h, z), 'ok');
});

test('a save whose position is inside a solid loads onto open ground nearby', () => {
  const w = makeWorld(), x = YARD.x, z = YARD.z, h = Y(w, x, z);
  box(w.world, x, h + 1.5, z, 2, 3, 2);   // a rock grown where the hero stood
  w.world.step();
  const town = { x: TOWN_RESPAWN.x, y: Y(w, TOWN_RESPAWN.x, TOWN_RESPAWN.z), z: TOWN_RESPAWN.z, yaw: 0 };
  const p = placeSaved({ playTime: 100, world: 'W', pos: [x, h, z], yaw: 1 }, 'W', w.ground, {
    arrival: town, town, respawnNear: () => { throw new Error('same world: no respawn'); },
  });
  assert.equal(p.how, 'moved');
  assert.equal(p.state, 'buried');
  assert.equal(w.ground.check(p.x, p.y, p.z), 'ok');
  assert.ok(Math.hypot(p.x - x, p.z - z) < 4, 'close by, just outside the rock');
});

test('a save inside a closed mesh rock loads onto open ground too', () => {
  const w = makeWorld(), x = YARD.x, z = YARD.z, h = Y(w, x, z);
  meshRock(w.world, x, h + 2, z, 4);
  w.world.step();
  const town = { x: TOWN_RESPAWN.x, y: Y(w, TOWN_RESPAWN.x, TOWN_RESPAWN.z), z: TOWN_RESPAWN.z, yaw: 0 };
  const p = placeSaved({ playTime: 100, world: 'W', pos: [x, h, z], yaw: 1 }, 'W', w.ground, { arrival: town, town, respawnNear: () => town });
  assert.equal(p.state, 'inside');
  assert.equal(w.ground.check(p.x, p.y, p.z), 'ok');
  assert.ok(Math.abs(p.x - x) > 4 || Math.abs(p.z - z) > 4 || p.y > h + 5, 'out of the rock');
});

test('a save with another world stamp keeps progress but puts the hero at the respawn near it', () => {
  const w = makeWorld(), x = YARD.x, z = YARD.z, h = Y(w, x, z);
  const town = { x: TOWN_RESPAWN.x, y: Y(w, TOWN_RESPAWN.x, TOWN_RESPAWN.z), z: TOWN_RESPAWN.z, yaw: TOWN_RESPAWN.yaw };
  const asked: number[][] = [];
  const respawn: Facing = { x: x + 3, y: Y(w, x + 3, z), z, yaw: 2 };
  const p = placeSaved({ playTime: 100, world: 'OLD', pos: [x, h, z], yaw: 1 }, 'NEW', w.ground, {
    arrival: town, town, respawnNear: (rx, rz) => { asked.push([rx, rz]); return respawn; },
  });
  assert.equal(p.how, 'other-world');
  assert.deepEqual(asked, [[x, z]], 'the respawn the world picks for where the save stood');
  assert.deepEqual([p.x, p.y, p.z, p.yaw], [respawn.x, respawn.y, respawn.z, respawn.yaw]);
  // and a save with no stamp at all is the same
  const q = placeSaved({ playTime: 100, pos: [x, h, z], yaw: 1 }, 'NEW', w.ground, { arrival: town, town, respawnNear: () => respawn });
  assert.equal(q.how, 'other-world');
});

test('a matching save on open ground resumes where it stood; a new game arrives', () => {
  const w = makeWorld(), x = YARD.x, z = YARD.z, h = Y(w, x, z);
  const town = { x: TOWN_RESPAWN.x, y: Y(w, TOWN_RESPAWN.x, TOWN_RESPAWN.z), z: TOWN_RESPAWN.z, yaw: 0 };
  const p = placeSaved({ playTime: 100, world: 'W', pos: [x, h, z], yaw: 1 }, 'W', w.ground, { arrival: town, town, respawnNear: () => town });
  assert.equal(p.how, 'saved');
  assert.deepEqual([p.x, p.y, p.z], [x, h, z]);
  const n = placeSaved({ playTime: 0, world: 'W', pos: [x, h, z], yaw: 1 }, 'W', w.ground, { arrival: town, town, respawnNear: () => town });
  assert.equal(n.how, 'new');
  assert.deepEqual([n.x, n.z], [town.x, town.z]);
});

test('save() never records a buried spot: the last safe spot, else nothing', () => {
  const w = makeWorld(), x = YARD.x, z = YARD.z, h = Y(w, x, z);
  box(w.world, x, h + 1.5, z, 2, 3, 2);
  w.world.step();
  const buried: Facing = { x, y: h, z, yaw: 0 }, safe: Facing = { x: x + 6, y: Y(w, x + 6, z), z, yaw: 1 };
  assert.equal(spotToSave(w.ground, buried, null), null);
  assert.deepEqual(spotToSave(w.ground, buried, safe), safe);
  assert.deepEqual(spotToSave(w.ground, safe, null), safe);
});

test('every designed respawn and checkpoint stands on open ground in the current terrain', () => {
  // (the whole built world, buildings and rocks included, is checked by the game at boot: game.checkDesignedSpots)
  const w = makeWorld();
  // the gauntlet's checkpoint stands on its court's raised floor, which only the built world has: here it may float, nothing else
  const bad = designedSpots().map((s) => ({ id: s.id, state: w.ground.check(s.x, s.y ?? Y(w, s.x, s.z), s.z) }))
    .filter((s) => s.state !== 'ok' && !(s.state === 'noground' && s.id === 'gauntlet-checkpoint'));
  assert.deepEqual(bad, []);
  assert.ok(designedSpots().length >= 10);
});

// ---- the world stamp

test('the stamp is deterministic for the game world and does not depend on creation order', () => {
  const a = makeWorld(), b = makeWorld();
  const x = YARD.x, z = YARD.z;
  box(a.world, x, 1, z, 1, 1, 1); box(a.world, x + 5, 1, z, 2, 1, 1); meshRock(a.world, x - 9, 2, z, 2);
  meshRock(b.world, x - 9, 2, z, 2); box(b.world, x + 5, 1, z, 2, 1, 1); box(b.world, x, 1, z, 1, 1, 1);
  const sa = worldStamp(a.world), sb = worldStamp(b.world);
  assert.match(sa, /^[0-9a-f]{16}$/);
  assert.equal(sa, sb);
  assert.equal(worldStamp(makeWorld().world), worldStamp(makeWorld().world), 'terrain alone, twice');
});

test('the stamp changes when a static collider is added, moved or resized, or the terrain changes', () => {
  const w = makeWorld(), s0 = worldStamp(w.world);
  const c = box(w.world, YARD.x, 1, YARD.z, 1, 1, 1);
  const s1 = worldStamp(w.world);
  assert.notEqual(s1, s0, 'added');
  c.setTranslation({ x: YARD.x + 0.5, y: 1, z: YARD.z });
  const s2 = worldStamp(w.world);
  assert.notEqual(s2, s1, 'moved');
  c.setHalfExtents({ x: 1, y: 1.5, z: 1 });
  assert.notEqual(worldStamp(w.world), s2, 'resized');
  // a default-group static box counts as world too
  const v = makeWorld(), v0 = worldStamp(v.world);
  box(v.world, YARD.x, 1, YARD.z, 1, 1, 1, null);
  assert.notEqual(worldStamp(v.world), v0, 'default collision groups');
  // the terrain sheet itself: one vertex raised
  const t = makeWorld(), t0 = worldStamp(t.world);
  const tm = t.terrain.trimesh(); tm.vertices[1 + 3 * 5000] += 0.5;
  t.world.removeCollider(t.sheet, false);
  t.world.createCollider(RAPIER.ColliderDesc.trimesh(tm.vertices, tm.indices));
  assert.notEqual(worldStamp(t.world), t0, 'terrain');
});

test('the hero, mobs and sensors moving about do not change the stamp', () => {
  const w = makeWorld(), s0 = worldStamp(w.world);
  // the hero's kinematic capsule (makeWorld made it) moves
  w.hero.parent()!.setTranslation({ x: YARD.x, y: 3, z: YARD.z }, true);
  w.world.step();
  assert.equal(worldStamp(w.world), s0);
  // a robot on a kinematic body, a crate on a dynamic one, a trigger volume
  const kb = w.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(1, 2, 3));
  w.world.createCollider(RAPIER.ColliderDesc.capsule(0.5, 0.4).setCollisionGroups(G_PLAYER), kb);
  const db = w.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(4, 5, 6));
  w.world.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.5), db);
  w.world.createCollider(RAPIER.ColliderDesc.cuboid(3, 3, 3).setTranslation(YARD.x, 1, YARD.z).setSensor(true));
  w.world.step();
  kb.setNextKinematicTranslation({ x: 9, y: 2, z: 3 }); w.world.step();
  assert.equal(worldStamp(w.world), s0);
});
