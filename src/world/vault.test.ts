// Run with node --test --import tsx src/world/vault.test.ts.
// Keep the headless harness and Node types outside the browser compilation.
const nodeTest = 'node:test', strict = 'node:assert/strict', harness = '../../tests/built-world.ts';
const { test, before, after } = await import(nodeTest);
const { default: assert } = await import(strict);
const { buildGame, close } = await import(harness);
let world: Awaited<ReturnType<typeof buildGame>>;
before(async () => { world = await buildGame(); });
after(close);

test('the Vault pit floor is walkable in both directions below the east shuttle', () => {
  const { player, physics } = world.game;
  for (const x of [197, 199.544, 202]) {
    for (const dir of [1, -1]) {
      player.placeUnchecked(x, -69.975, dir === 1 ? -28 : -21);
      const step = player.pos.clone().set(0, -0.02, dir * 0.08);
      for (let i = 0; i < 90; i++) {
        player.grounded = player.moveBy(step);
        physics.step(1 / 60);
      }
      assert.ok(dir === 1 ? player.pos.z > -21.4 : player.pos.z < -27.6, 'blocked at ' + player.pos.toArray());
      assert.ok(Math.abs(player.pos.y + 70) < 0.08);
    }
  }
});

test('Vault hints survive a wrong answer, an abandoned run and a replay', () => {
  const { game: g } = world;
  const v = g.vault;
  const guide = g.systems.find((s: { constructor: { name: string } }) => s.constructor.name === 'Guide');
  const target = () => guide.route(guide.pick());
  const prompt = (id: string) => g.interact.list.find((i: { id: string }) => i.id === id);
  const exit = prompt('vault_leave');
  g.travel = (trip: { interior: string | null; x: number; y: number; z: number; onArrive: () => void }) => {
    g.interior = trip.interior;
    g.player.placeUnchecked(trip.x, trip.y + 0.03, trip.z);
    trip.onArrive();
  };
  const plate = (i: number) => {
    g.player.grounded = true;
    g.player.pos.set(200, -70, 55);
    v.updateLogic(1 / 60);
    g.player.pos.set(i % 2 ? 206.5 : 193.5, -70, i < 2 ? 51.5 : 38.5);
    v.updateLogic(1 / 60);
  };

  v.enter();
  assert.equal(target().label, 'Repeat the lights');
  assert.ok(!target().mapOnly);
  plate(v.seq[0]);
  assert.ok(target().mapOnly, 'keep the marker off the pylon');
  assert.match(exit.label(), /reset/);
  plate((v.seq[1] + 1) % 4);
  assert.equal(v.step, 0);
  assert.ok(v.errT > 0);
  g.player.pos.set(200, -70, 55);
  v.updateLogic(1);
  for (let round = 0; round < 3; round++) {
    for (const i of [...v.seq]) plate(i);
    assert.equal(v.round, round + 1);
  }
  assert.equal(target().label, 'Open passage');
  assert.match(exit.label(), /reset/);
  exit.onUse();
  v.enter();
  assert.equal(v.round, 0);
  assert.equal(v.step, 0);
  assert.equal(exit.label(), 'Leave the vault');

  // Start at the post-fight boundary and exercise the actual chest and lift.
  v.stage = 'done';
  g.state.setFlag('vault_clear');
  g.player.pos.set(200, -54, -77);
  assert.equal(target().label, "Examiner's chest");
  prompt('vault_chest').onUse();
  assert.equal(target().label, 'Return to the surface');
  prompt('vault_exit').onUse();
  v.enter();
  assert.equal(target().label, 'Surface lift');
  g.player.pos.z = 65;
  assert.equal(target().label, 'Repeat the lights');
  assert.ok(g.state.flag('vault_chest'));
});

export {};
