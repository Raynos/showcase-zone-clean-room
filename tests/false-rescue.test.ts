// No false rescues: a hero who can walk away is never moved. The break-it repros (round three), in the world
// the browser builds (tests/built-world.ts), with the REAL Player, combat and game.watchStuck framed as
// game.ts frames them: movers, player, watchStuck, combat, physics. 60 fps.
//  - a jump that goes nowhere at a wall is not a trap (unstuck.ts: a dead jump alone never is), nor is one
//    pressed during a dodge or a swing;
//  - walking under a low slab or into a leaning board is not "buried" (saveguard.ts: the body is tested
//    where it stands, never lifted into what is over the head).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildGame, close, type Built } from './built-world';

let W: Built;
before(async () => { W = await buildGame(); });
after(close);

const g = () => W.game as any;
const DT = 1 / 60;
const _f = new THREE.Vector3();
/** the stick that pushes the hero world way (dx, dz), against the camera (player.ts: w = r * mx + f * my) */
function stick(dx: number, dz: number) {
  const G = g(); G.cameraRig.forward(_f); const rx = -_f.z, rz = _f.x;
  G.input.moveX = dx * rx + dz * rz; G.input.moveY = dx * _f.x + dz * _f.z;
}
function letGo() { const G = g(); G.input.moveX = G.input.moveY = 0; }
let rescues: string[] = [];
/** one frame as game.frame runs it; `press` buttons pressed this frame (released at its end) */
function frame(press: string[] = []) {
  const G = g();
  for (const b of press) G.input.press(b);
  G.movers.update(DT); G.player.update(DT);
  const was = G.player.pos.clone();
  G.watchStuck(DT);
  if (G.player.pos.distanceTo(was) > 1e-6) rescues.push(`moved ${was.distanceTo(G.player.pos).toFixed(2)} m from (${was.x.toFixed(2)}, ${was.y.toFixed(2)}, ${was.z.toFixed(2)})`);
  G.combat.update(DT, DT);
  G.physics.step(DT);
  G.input.endFrame();
  for (const b of press) G.input.release(b);
}
function put(x: number, y: number, z: number) {
  const G = g(); letGo(); G.interior = null; G.player.setMode?.(null);
  G.player.teleport(x, y, z, 0);
  for (let i = 0; i < 30; i++) frame();
  rescues = [];
}
/**
 * From (x, y, z) push world way (dx, dz) for 6 s, pressing `at[frame]` on the frames given; then push the
 * other way 1 s. Returns the rescues and how far the hero walked away.
 */
function run(x: number, y: number, z: number, dx: number, dz: number, at: Record<number, string[]> = {}) {
  put(x, y, z);
  for (let i = 0; i < 360; i++) { stick(dx, dz); frame(at[i] ?? []); }
  const held = [...rescues], p0 = g().player.pos.clone();
  for (let i = 0; i < 60; i++) { stick(-dx, -dz); frame(); }
  letGo();
  return { rescues: held, away: p0.distanceTo(g().player.pos) };
}

/** the two walls where one real jump rose 0.00 m and the watch called it a trap (lane C, Cratefall break 1) */
const WALLS: Array<[number, number, number, number, number]> = [
  [-178.60, -1.86, 96.19, 0.7071, 0.7071],
  [-210.98, 1.03, -43.78, -0.9239, 0.3827],
];

test('one jump at a wall that rises nothing, then pushing into it 6 s: never moved, and he walks away', () => {
  for (const [x, y, z, dx, dz] of WALLS) {
    let jumped = false;
    const was = g().player.onJump; g().player.onJump = (...a: unknown[]) => { jumped = true; return was?.(...a); };
    const r = run(x, y, z, dx, dz, { 10: ['jump'] });
    g().player.onJump = was;
    assert.ok(jumped, `(${x}, ${z}): the jump really started`);
    assert.deepEqual(r.rescues, [], `(${x}, ${z}): no rescue`);
    assert.ok(r.away > 3, `(${x}, ${z}): walks away (${r.away.toFixed(2)} m in 1 s)`);
  }
});

test('a dodge and a jump into a wall, jumping again and again: never moved, and he walks away', () => {
  for (const [x, y, z, dx, dz] of WALLS) {
    const at: Record<number, string[]> = { 18: ['dodge'], 22: ['jump'] };
    for (let i = 60; i < 360; i += 42) { at[i] = ['dodge']; at[i + 4] = ['jump']; }
    const r = run(x, y, z, dx, dz, at);
    assert.deepEqual(r.rescues, [], `(${x}, ${z}): no rescue`);
    assert.ok(r.away > 3, `(${x}, ${z}): walks away (${r.away.toFixed(2)} m in 1 s)`);
  }
});

test('a swing and a jump into a wall, again and again: never moved, and he walks away', () => {
  for (const [x, y, z, dx, dz] of WALLS) {
    const at: Record<number, string[]> = { 10: ['attack'], 14: ['jump'] };
    for (let i = 60; i < 360; i += 42) { at[i] = ['attack']; at[i + 4] = ['jump']; }
    const r = run(x, y, z, dx, dz, at);
    assert.deepEqual(r.rescues, [], `(${x}, ${z}): no rescue`);
    assert.ok(r.away > 3, `(${x}, ${z}): walks away (${r.away.toFixed(2)} m in 1 s)`);
  }
});

test('walking under a slab 1.75 m over the feet (the hero is 1.72 m): never "buried", and he walks back out', () => {
  // lane C break 2: the body tested 0.25 m up cut into the slab, and he was put 2.25 m up on top of it
  const r = run(-142.5, -2.32, 129, 1, 0);
  assert.deepEqual(r.rescues, []);
  assert.ok(r.away > 3, `walks back out (${r.away.toFixed(2)} m in 1 s)`);
  assert.equal(g().ground.overlaps(-140.94, -2.00, 129.03), null, 'standing under the slab, the body cuts into nothing');
});

test('walking, and jumping, into a leaning board: never "buried", and he walks away', () => {
  // lane C break 2: a board tilted ~15 degrees over him; the lifted body cut into it
  for (const at of [{}, { 30: ['jump'] }, { 30: ['jump'], 120: ['jump'] }]) {
    const r = run(200, 0.53, -205, 0.9239, -0.3827, at);
    assert.deepEqual(r.rescues, [], JSON.stringify(at));
    assert.ok(r.away > 3, `walks away (${r.away.toFixed(2)} m in 1 s)`);
  }
});

test('the body test still sees a hero really in a solid: a box round the chest is "buried"', () => {
  const G = g(), RAPIER = W.mod.physics.RAPIER;
  const x = -140, z = 140, y = G.terrain.h(x, z);
  // a slab from 1.2 m to 1.6 m over the feet: through the chest, well under the head
  const c = G.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(1, 0.2, 1).setTranslation(x, y + 1.4, z).setCollisionGroups(W.mod.physics.G_WORLD));
  G.physics.step(1e-4);
  try {
    assert.notEqual(G.ground.overlaps(x, y, z), null);
    assert.equal(G.ground.check(x, y, z), 'buried');
  } finally { G.physics.world.removeCollider(c, false); G.physics.step(1e-4); }
});
