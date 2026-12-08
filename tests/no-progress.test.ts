// The hero's body walked by the game's own character controller (entities/player.ts settings) on the game's
// terrain, watched by StuckWatch as game.ts wires it: traps no geometric test sees are freed, a hero pushing
// into a wall, a fence or a corner is never moved, a rescue never crosses a closed gate, sunk feet get out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RAPIER, YARD, box, makeWorld, type TestWorld } from './world';
import { G_PLAYER, G_WORLD } from '../src/core/physics';
import { HERO_CENTER_Y, HERO_HALF_H, HERO_RADIUS, StuckWatch, type Rescue } from '../src/systems/saveguard';

const DT = 1 / 60;

/** the hero's body and controller, as entities/player.ts builds them */
function body(T: TestWorld, x: number, y: number, z: number) {
  const w = T.world;
  const b = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + HERO_CENTER_Y, z));
  const col = w.createCollider(RAPIER.ColliderDesc.capsule(HERO_HALF_H, HERO_RADIUS).setCollisionGroups(G_PLAYER), b);
  const k = w.createCharacterController(0.03);
  k.setUp({ x: 0, y: 1, z: 0 }); k.enableAutostep(0.45, 0.18, true); k.enableSnapToGround(0.4);
  k.setMaxSlopeClimbAngle((52 * Math.PI) / 180); k.setMinSlopeSlideAngle((58 * Math.PI) / 180);
  T.ground.self = col;
  w.step();
  return { b, col, k, pos: { x, y, z }, vy: 0, grounded: false };
}
type Body = ReturnType<typeof body>;

/**
 * Drive the body for `secs`: the stick at `stick(t)` (world x, z; null = let go), jump when `jump(t)`.
 * Every tick the watch looks, as game.ts watchStuck does; a rescue puts the body there (game.putDown).
 * Returns every rescue and how far the body got from where it began.
 */
function drive(T: TestWorld, B: Body, W: StuckWatch, secs: number, stick: (t: number) => [number, number] | null, jump: (t: number) => boolean = () => false) {
  const rescues: Rescue[] = [];
  const x0 = B.pos.x, z0 = B.pos.z;
  let far = 0;
  for (let t = 0; t < secs; t += DT) {
    const s = stick(t), j = jump(t) && B.grounded;
    B.vy = j ? 9.4 : B.grounded ? -1 : B.vy - 22 * DT;
    const sp = 5.2;
    B.k.computeColliderMovement(B.col, { x: (s?.[0] ?? 0) * sp * DT, y: B.vy * DT, z: (s?.[1] ?? 0) * sp * DT }, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, G_PLAYER);
    const m = B.k.computedMovement(); B.pos.x += m.x; B.pos.y += m.y; B.pos.z += m.z;
    B.grounded = B.k.computedGrounded() && !j;
    B.b.setNextKinematicTranslation({ x: B.pos.x, y: B.pos.y + HERO_CENTER_Y, z: B.pos.z }); T.world.step();
    far = Math.max(far, Math.hypot(B.pos.x - x0, B.pos.z - z0));
    const r = W.update(DT, {
      pos: B.pos, vel: { x: m.x / DT, y: m.y / DT, z: m.z / DT }, yaw: 0, grounded: B.grounded, sliding: false,
      pushing: !!s, pushX: s?.[0] ?? 0, pushZ: s?.[1] ?? 0, jumped: j, free: true, interior: false,
    });
    if (r) {
      rescues.push(r);
      B.pos.x = r.x; B.pos.y = r.y + 0.1; B.pos.z = r.z; B.vy = 0; B.grounded = false;
      B.b.setTranslation({ x: B.pos.x, y: B.pos.y + HERO_CENTER_Y, z: B.pos.z }, true); W.teleported(); T.world.step();
    }
  }
  return { rescues, far };
}
function setup() {
  const T = makeWorld(), x = YARD.x, z = YARD.z, h = T.terrain.h(x, z);
  const respawn = { x: x + 25, y: T.terrain.h(x + 25, z), z, yaw: 0 };
  const W = new StuckWatch(T.ground, () => respawn);
  return { T, x, z, h, W, respawn };
}
const ring = (t: number): [number, number] => { const a = t * 1.3; return [Math.sin(a), Math.cos(a)]; };

test('a cage of posts no geometric test sees: freed once the stick tries another way', () => {
  const { T, x, z, h, W } = setup();
  // eight thin posts round the hero, gaps narrower than its body: nothing touches it, it can go nowhere
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; box(T.world, x + Math.sin(a) * 0.62, h + 1.2, z + Math.cos(a) * 0.62, 0.12, 1.5, 0.12); }
  box(T.world, x, h + 2.9, z, 0.9, 0.2, 0.9);   // and a lid: no jumping out
  T.world.step();
  assert.equal(T.ground.check(x, h, z), 'ok', 'every geometric test calls the inside of the cage open ground');
  const B = body(T, x, h, z);
  // one way for a while, then back the other way: a player trying to get out
  const { rescues } = drive(T, B, W, 4, (t) => (t < 1 ? [1, 0] : [-1, 0]));
  assert.equal(rescues.length, 1, 'set free once');
  assert.equal(rescues[0].why, 'trapped');
  assert.ok(Math.hypot(B.pos.x - x, B.pos.z - z) > 0.8, 'out of the cage');
  assert.equal(T.ground.check(rescues[0].x, rescues[0].y, rescues[0].z), 'ok');
});

test('pushing into a wall for 10 s, a corner both ways, a fence, a jump at a wall: never moved', () => {
  const cases: Array<[string, (T: TestWorld, x: number, h: number, z: number) => void, (t: number) => [number, number] | null, (t: number) => boolean]> = [
    ['a wall', (T, x, h, z) => box(T.world, x + 0.8, h + 2, z, 0.2, 3, 4), () => [1, 0], () => false],
    ['a corner, into each wall in turn', (T, x, h, z) => { box(T.world, x + 0.8, h + 2, z, 0.2, 3, 4); box(T.world, x, h + 2, z + 0.8, 4, 3, 0.2); }, (t) => (Math.floor(t) % 2 ? [1, 0] : [0, 1]), () => false],
    ['a corner, into the corner', (T, x, h, z) => { box(T.world, x + 0.8, h + 2, z, 0.2, 3, 4); box(T.world, x, h + 2, z + 0.8, 4, 3, 0.2); }, () => [0.707, 0.707], () => false],
    ['a fence of posts', (T, x, h, z) => { for (let i = -4; i <= 4; i++) box(T.world, x + 0.8, h + 0.7, z + i * 0.5, 0.08, 0.7, 0.08); box(T.world, x + 0.8, h + 1.2, z, 0.05, 0.05, 2.5); }, () => [1, 0], () => false],
    ['a jump at a wall', (T, x, h, z) => box(T.world, x + 0.8, h + 4, z, 0.2, 5, 4), () => [1, 0], (t) => t % 1 < DT],
  ];
  for (const [name, build, stick, jump] of cases) {
    const { T, x, z, h, W } = setup();
    build(T, x, h, z); T.world.step();
    const B = body(T, x, h, z);
    const { rescues } = drive(T, B, W, 10, stick, jump);
    assert.deepEqual(rescues.map((r) => r.why), [], name + ': never moved');
  }
});

test('walking about the open yard for 20 s, stopping and starting: never moved', () => {
  const { T, x, z, h, W } = setup();
  const B = body(T, x, h, z);
  const { rescues } = drive(T, B, W, 20, (t) => (t % 3 < 2 ? ring(t) : null), (t) => t % 4 < DT);
  assert.deepEqual(rescues, []);
});

test('a rescue never crosses a closed gate: open ground past it is nearer, but out of reach', () => {
  const { T, x, z, h, W } = setup();
  // a closed gate 1.5 m east, and the hero buried in a rock against it: the far side of the gate is nearest
  box(T.world, x + 1.5, h + 2, z, 0.15, 3, 12);
  box(T.world, x - 1.2, h + 1.5, z, 2.5, 2.5, 2.5);
  T.world.step();
  const g = T.ground, from = { x, y: h, z };
  const any = g.nearest(x, h, z);
  assert.ok(any && any.x > x + 1.5, 'without the reach test the nearest open ground is past the gate (the hole)');
  const r = g.nearest(x, h, z, { from });
  assert.ok(r && r.x < x + 1.5, 'with it, the open ground on the hero\'s own side');
  // and the watch, as the game runs it
  const B = body(T, x, h, z);
  const { rescues } = drive(T, B, W, 1.5, () => null);
  assert.equal(rescues[0]?.why, 'buried');
  assert.ok(rescues[0].x < x + 1.5, 'the watch\'s rescue stays this side of the gate');
});

test('a closed shell (a hut with no door) is never a rescue target', () => {
  const { T, x, z, h } = setup();
  // a hollow hut of four walls and a roof 3 m east; the hero buried in a rock between
  const hx = x + 3;
  box(T.world, hx - 1.5, h + 1.5, z, 0.1, 1.5, 1.6); box(T.world, hx + 1.5, h + 1.5, z, 0.1, 1.5, 1.6);
  box(T.world, hx, h + 1.5, z - 1.5, 1.6, 1.5, 0.1); box(T.world, hx, h + 1.5, z + 1.5, 1.6, 1.5, 0.1);
  box(T.world, hx, h + 3.1, z, 1.6, 0.1, 1.6);
  box(T.world, x, h + 1, z, 1.2, 2, 1.2);
  T.world.step();
  const r = T.ground.nearest(x, h, z, { from: { x, y: h, z } })!;
  assert.ok(r, 'somewhere');
  assert.ok(!(Math.abs(r.x - hx) < 1.5 && Math.abs(r.z - z) < 1.5), 'not inside the hut');
});

test('feet sunk into a block 0.1-0.5 m with the chest clear: out within 4 s every time (the review\'s probe)', () => {
  // the verifier's probe (save-verify/showcase-zone/feet.test.ts), as a regression: the body pushes eight
  // ways and jumps; it climbs out, or the watch frees it
  for (const sunk of [0.1, 0.2, 0.25, 0.3, 0.4, 0.5]) {
    const { T, x, z, h, W } = setup();
    box(T.world, x, h + sunk - 1.5, z, 3, 1.5, 3, G_WORLD); T.world.step();
    const B = body(T, x, h, z);
    const dirs: Array<[number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
    const { rescues } = drive(T, B, W, 4, (t) => dirs[Math.min(7, Math.floor(t / 0.5))], (t) => t % 0.5 > 0.16 && t % 0.5 < 0.16 + DT);
    const out = rescues.length > 0 || B.pos.y > h + sunk - 0.05;
    assert.ok(out, `feet ${sunk} m in: on top of the block or freed`);
    assert.equal(T.ground.check(B.pos.x, B.pos.y, B.pos.z) === 'buried' || T.ground.check(B.pos.x, B.pos.y, B.pos.z) === 'sunk', false, `feet ${sunk} m in: not in it after`);
  }
});

test('a spot going nowhere is never kept as the last safe spot', () => {
  const { T, x, z, h, W } = setup();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; box(T.world, x + Math.sin(a) * 0.62, h + 1.2, z + Math.cos(a) * 0.62, 0.12, 1.5, 0.12); }
  T.world.step();
  const B = body(T, x, h, z);
  drive(T, B, W, 1.2, () => [1, 0]);
  assert.equal(W.lastSafe, null, 'the cage was never walked off');
  assert.equal(W.suspect, true, 'and the spot is suspect: save() records the last safe spot instead');
});
