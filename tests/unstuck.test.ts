// The runtime unstuck watch (systems/saveguard.ts StuckWatch), against a real Rapier world on the game's terrain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RAPIER, YARD, box, makeWorld, meshRock } from './world';
import { G_WORLD } from '../src/core/physics';
import { StuckWatch, type HeroState, type Rescue } from '../src/systems/saveguard';

const DT = 1 / 60;
function hero(x: number, y: number, z: number, o: Partial<HeroState> = {}): HeroState {
  return { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, grounded: true, sliding: false, pushing: false, free: true, interior: false, ...o };
}
/** run the watch for `secs` with the hero held as given; the first rescue, and when */
function run(w: StuckWatch, h: HeroState | ((t: number) => HeroState), secs: number): { r: Rescue | null; t: number } {
  for (let t = 0; t < secs; t += DT) {
    const r = w.update(DT, typeof h === 'function' ? h(t) : h);
    if (r) return { r, t };
  }
  return { r: null, t: secs };
}
function setup() {
  const tw = makeWorld(), x = YARD.x, z = YARD.z, h = tw.terrain.h(x, z);
  const respawn = { x: x + 15, y: tw.terrain.h(x + 15, z), z, yaw: 1 };
  const watch = new StuckWatch(tw.ground, () => respawn);
  return { tw, x, z, h, respawn, watch };
}

test('buried in a box, not pushing: out onto open ground after about half a second', () => {
  const { tw, x, z, h, watch } = setup();
  box(tw.world, x, h + 1.5, z, 1.2, 3, 1.2); tw.world.step();
  const { r, t } = run(watch, hero(x, h, z), 2);
  assert.ok(r, 'rescued');
  assert.equal(r!.why, 'buried');
  assert.ok(t >= 0.45 && t < 0.8, 'after ~0.5 s, was ' + t.toFixed(2));
  assert.equal(tw.ground.check(r!.x, r!.y, r!.z), 'ok');
});

test('buried inside a closed mesh rock, pushing the stick: out', () => {
  const { tw, x, z, h, watch } = setup();
  meshRock(tw.world, x, h + 2, z, 3); tw.world.step();
  const { r } = run(watch, hero(x, h, z, { pushing: true }), 2);
  assert.equal(r?.why, 'buried');
  assert.equal(tw.ground.check(r!.x, r!.y, r!.z), 'ok');
});

test('wedged in a V-notch (off the ground, sliding, not moving): out, at least a step away', () => {
  const { tw, x, z, h, watch } = setup();
  // two slabs leaning in to meet below the hero: a crease the controller cannot climb out of
  const q = (a: number) => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });
  tw.world.createCollider(RAPIER.ColliderDesc.cuboid(2, 0.2, 2).setTranslation(x - 0.9, h + 2.2, z).setRotation(q(-1.1)).setCollisionGroups(G_WORLD));
  tw.world.createCollider(RAPIER.ColliderDesc.cuboid(2, 0.2, 2).setTranslation(x + 0.9, h + 2.2, z).setRotation(q(1.1)).setCollisionGroups(G_WORLD));
  tw.world.step();
  const y = h + 0.95;
  assert.notEqual(tw.ground.check(x, y, z), 'ok', 'the notch is not open ground');
  const { r } = run(watch, hero(x, y, z, { grounded: false, sliding: true, pushing: true }), 2);
  assert.ok(r && (r.why === 'wedged' || r.why === 'buried'), 'rescued: ' + r?.why);
  assert.equal(tw.ground.check(r!.x, r!.y, r!.z), 'ok');
  assert.ok(Math.hypot(r!.x - x, r!.z - z) >= 0.7);
});

test('hung up off the ground and not moving (caught on an edge): wedged, out onto open ground', () => {
  const { tw, x, z, h, watch } = setup();
  const { r, t } = run(watch, hero(x, h + 2.5, z, { grounded: false, pushing: true }), 2);
  assert.equal(r?.why, 'wedged');
  assert.ok(t >= 0.55 && t < 0.9, 'after ~0.6 s, was ' + t.toFixed(2));
  assert.equal(tw.ground.check(r!.x, r!.y, r!.z), 'ok');
});

test('standing still on open ground is never "wedged", whatever the contact flag says', () => {
  const { x, z, h, watch } = setup();
  assert.equal(run(watch, hero(x, h, z, { grounded: false, pushing: true }), 3).r, null);
  assert.equal(run(watch, hero(x, h, z), 3).r, null);
});

test('out of the zone: back to the last safe spot', () => {
  const { x, z, h, watch } = setup();
  run(watch, hero(x, h, z), 1);   // standing on open ground: a safe spot once walked off
  assert.equal(watch.lastSafe, null, 'not until the hero walks off it');
  run(watch, hero(x + 1, h, z), 0.5);
  assert.ok(watch.lastSafe);
  const { r } = run(watch, hero(260, 0, 12), 1);
  assert.equal(r?.why, 'oob');
  assert.deepEqual([r!.x, r!.z], [x, z]);
});

test('fallen through the ground: back to the last safe spot, else the respawn', () => {
  const { x, z, h, respawn, watch } = setup();
  const { r } = run(watch, hero(x, h - 6, z, { grounded: false, vel: { x: 0, y: -10, z: 0 } }), 2);
  assert.equal(r?.why, 'fallen');
  assert.deepEqual([r!.x, r!.z], [respawn.x, respawn.z], 'no safe spot yet: the respawn');
  run(watch, hero(x + 2, h, z), 1); run(watch, hero(x + 3, h, z), 0.5);
  const s = run(watch, hero(x, h - 6, z, { grounded: false }), 2);
  assert.equal(s.r?.why, 'fallen');
  assert.equal(s.r!.x, x + 3, 'the last open ground stood on and left (by falling off it, here)');
});

test('a NaN position or velocity goes to the respawn at once', () => {
  const { x, z, h, respawn, watch } = setup();
  const a = watch.update(DT, hero(NaN, h, z));
  assert.equal(a?.why, 'nan');
  assert.deepEqual([a!.x, a!.z], [respawn.x, respawn.z]);
  const b = watch.update(DT, hero(x, h, z, { vel: { x: Infinity, y: 0, z: 0 } }));
  assert.equal(b?.why, 'nan');
});

test('the last safe spot is only taken on open ground, standing', () => {
  const { tw, x, z, h, watch } = setup();
  box(tw.world, x, h + 1.5, z, 1.2, 3, 1.2); tw.world.step();
  // buried and "grounded": never a safe spot (the watch rescues first)
  run(watch, hero(x, h, z), 0.4);
  assert.equal(watch.lastSafe, null);
  // in the air over open ground: not a safe spot
  run(watch, hero(x + 6, h + 3, z, { grounded: false }), 0.4);
  assert.equal(watch.lastSafe, null);
  // sliding: not a safe spot
  run(watch, hero(x + 6, h, z, { sliding: true }), 0.4);
  assert.equal(watch.lastSafe, null);
  run(watch, hero(x + 6, h, z), 1);
  assert.equal(watch.lastSafe, null, 'stood on, not yet walked off');
  run(watch, hero(x + 7, h, z), 0.5);
  assert.equal(watch.lastSafe?.x, x + 6);
});

test('nothing happens while the hero is not the player\'s (a cutscene, a climb, travelling)', () => {
  const { tw, x, z, h, watch } = setup();
  box(tw.world, x, h + 1.5, z, 1.2, 3, 1.2); tw.world.step();
  assert.equal(run(watch, hero(x, h, z, { free: false }), 2).r, null);
});

test('in a dungeon the terrain is not the floor: a hero far under it on a floor is fine', () => {
  const { tw, x, z, h, watch } = setup();
  box(tw.world, x, h - 60.2, z, 8, 0.2, 8); tw.world.step();   // a vault floor 60 m down
  assert.equal(run(watch, hero(x, h - 60, z, { interior: true }), 2).r, null);
});
