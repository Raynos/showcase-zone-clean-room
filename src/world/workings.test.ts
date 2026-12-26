// Run with node --test --import tsx src/world/workings.test.ts.
// Keep the headless harness and Node types outside the browser compilation.
const nodeTest = 'node:test', strict = 'node:assert/strict', harness = '../../tests/built-world.ts';
const { test, before, after } = await import(nodeTest);
const { default: assert } = await import(strict);
const { buildGame, close } = await import(harness);
let world: Awaited<ReturnType<typeof buildGame>>;
before(async () => { world = await buildGame(); });
after(close);

test('all three quarry stairs block entry beneath the treads and retain their walking surface', () => {
  const { game: g } = world;
  const pl = g.player;
  const walk = (dx: number, dz: number, frames: number) => {
    const d = pl.pos.clone().set(dx, -0.02, dz);
    for (let i = 0; i < frames; i++) {
      pl.grounded = pl.moveBy(d);
      g.physics.step(1 / 60);
    }
  };
  for (const [y, z] of [[164, 44], [160.5, 53], [157, 62]]) {
    // A sideways approach used to admit the whole capsule under the top riser.
    assert.ok(g.ground.overlaps(117.7, y, z + 0.4), 'hollow step at y=' + y);
    pl.placeUnchecked(120, y + 0.03, z + 0.4);
    walk(-0.08, 0, 45);
    assert.ok(pl.pos.x > 118.7 && pl.pos.x < 119, 'blocked at the visible side');
    pl.placeUnchecked(117.2, y + 0.03, z + 7.2);
    for (let i = 0; i < 180 && pl.pos.z > z - 0.75; i++) walk(0, -0.085, 1);
    assert.ok(pl.pos.z < z - 0.5 && Math.abs(pl.pos.y - y - 3.5) < 0.08, 'up to next landing ' + pl.pos.toArray());
    for (let i = 0; i < 180 && pl.pos.z < z + 7; i++) walk(0, 0.085, 1);
    assert.ok(pl.pos.z > z + 6.3 && Math.abs(pl.pos.y - y) < 0.08, 'back to stair foot ' + pl.pos.toArray());
  }
});

test('High Workings pins the solved hoist before the Crown and remains rideable after re-entry', () => {
  const { game: g } = world;
  const hw = g.workings, st = g.state;
  // Skip only the travel fade. Drive the puzzle through the real prompts.
  g.travel = (trip: { interior: string; onArrive: () => void }) => {
    g.interior = trip.interior;
    g.player.pos.set(128, 150, 95);
    trip.onArrive();
  };
  const use = (id: string) => {
    const prompt = g.interact.list.find((i: { id: string }) => i.id === id);
    assert.equal(prompt.enabled(), true, id);
    prompt.onUse();
  };
  const tick = (seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) {
      hw.update(1 / 60, 1 / 60);
      g.movers.update(1 / 60);
    }
  };
  const pins = () => hw.dockPins.map((p: { position: { x: number } }) => Math.abs(p.position.x));
  hw.enter();
  tick(0.1);
  // Follow the guide after every possible saved stack, including reversed
  // loads and stacks that require removing good blocks to reach the 1 T.
  for (const code of [0, 1, 3, 4, 13, 14, 31, 41, 34, 43, 134, 143, 314, 341, 413, 431]) {
    hw.leave();
    st.setFlag('hw_cage', code);
    hw.enter();
    for (let moves = 0; moves < 6 && hw.tons() !== 6; moves++) {
      const t = hw.guideTarget();
      const id = t.label === 'Unload cage' ? 'hw_cage' : t.label === '2 T ballast' ? 'hw_block2' : 'hw_block3';
      const prompt = g.interact.list.find((i: { id: string }) => i.id === id);
      assert.ok(Math.hypot(t.x - prompt.pos.x, t.z - prompt.pos.z) < prompt.radius, 'marker in reach of ' + id);
      use(id);
      assert.equal(hw.guideTarget(), null, 'no competing hint during a swing');
      tick(12);
    }
    assert.equal(hw.tons(), 6, 'recovered from cage ' + code);
    assert.equal(hw.guideTarget().label, 'Hoist brake');
  }
  hw.leave();
  st.setFlag('hw_cage', 0);
  hw.enter();
  use('hw_block1');
  tick(12);
  assert.equal(hw.tons(), 0, '5 T exceeds the jib limit');
  use('hw_block2');
  tick(3.5);
  hw.leave();
  hw.enter();
  assert.equal(hw.tons(), 0, 'a block mid-swing is back in its bay');
  assert.equal(hw.guideTarget().label, '2 T ballast');
  const withdrawn = pins();
  use('hw_brake');
  tick(2);
  assert.equal(st.flag('hw_stage'), 0);
  assert.deepEqual(pins(), withdrawn, 'an empty cage cannot pin the hoist');
  for (const id of ['hw_block2', 'hw_block3']) { use(id); tick(12); }
  use('hw_block0');
  tick(12);
  use('hw_brake');
  tick(4);
  assert.equal(st.flag('hw_stage'), 0);
  assert.deepEqual(pins(), withdrawn, 'an overload bounces back without docking');
  use('hw_cage');
  tick(12);
  assert.equal(st.flag('hw_cage'), 34);
  use('hw_brake');
  tick(2);
  assert.deepEqual(pins(), withdrawn);
  assert.equal(hw.stage, 'hoist');
  hw.leave();
  hw.enter();
  assert.equal(hw.tons(), 6, 'leaving mid-lift keeps the load and allows a retry');
  use('hw_brake');
  tick(5.4);
  assert.ok(pins()[0] > withdrawn[0], 'bolt slides as the deck aligns');
  tick(0.6);
  const seated = pins();
  assert.equal(hw.stage, 'benches');
  assert.equal(hw.platform.position.y, 157);
  assert.equal(seated.length, 2);
  assert.ok(seated.every((x: number) => x > 1.6), 'both bolts extend past the deck');
  for (const y of [150.06, 157]) {
    g.player.pos.copy(hw.platform.position);
    use('hw_ride');
    tick(1);
    assert.deepEqual(pins(), withdrawn);
    tick(4);
    assert.equal(hw.platform.position.y, y);
    assert.deepEqual(pins(), seated);
  }
  st.setFlag('hw_benches', 15);
  tick(0.1);
  assert.equal(hw.stage, 'bossWait');
  assert.equal(hw.door.col, null);
  hw.leave();
  hw.enter();
  tick(0.1);
  assert.deepEqual(pins(), seated, 'an existing stage-two save docks at the lower landing');
  g.player.pos.set(124, 167.6, 31);
  tick(0.1);
  assert.equal(hw.stage, 'boss');
  assert.deepEqual(pins(), seated);
  assert.equal(st.flag('hw_clear'), 0);
  assert.equal(st.flag('hw_chest'), 0);
  hw.leave();
  st.setFlag('hw_stage', 3);
  st.setFlag('hw_clear');
  hw.enter();
  assert.equal(hw.guideTarget().label, 'Chest');
  g.player.pos.set(134, 150, 47);
  assert.ok(hw.guideTarget().recovery, 'the pit still has an escape after the clear');
  g.player.pos.set(128, 167.5, 12.3);
  use('hw_chest');
  assert.equal(hw.guideTarget().z, 7.9);
  hw.leave();
  hw.enter();
  assert.equal(hw.guideTarget().z, 96.6, 'use the adjacent cage after a looted clear');
  use('hw_leave');
});

export {};
