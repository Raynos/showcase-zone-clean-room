import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close } from './built-world';

after(close);

test('a disengaged Jack walks around the cargo and up the bank to its post', async () => {
  const { game, mod } = await buildGame();
  const { player, terrain, mobs, combat, physics } = game;
  player.teleport(167.1, terrain.h(167.1, 122.3) + .1, 122.3);
  assert.ok(combat.safeGround);
  mobs.playerHostile = combat.enabled;
  const camp = mobs.camps.find(c => c.def.x === 152 && c.def.z === 112);
  assert.ok(camp);
  // One approach along the box, one already on the steep bank.
  for (const hz of [30, 60, 120]) for (const [x, z] of [[166, 120], [167, 116]]) {
    const jack = mobs.spawn('pallet', { x: 161, z: 115, level: 8, variant: 'rare', camp, aggro: true });
    jack.pos.set(x, terrain.h(x, z), z);
    jack.state = 'chase';
    const before = jack.pos.clone(), step = before.clone();
    try {
      for (let i = 0; i < 5 * hz; i++) {
        before.copy(jack.pos);
        jack.update(1 / hz);
        if (i === 0) assert.equal(jack.state, 'return');
        assert.equal(jack.aggro, false);
        step.subVectors(jack.pos, before);
        assert.ok(Math.hypot(step.x, step.z) <= jack.def.speed * 1.5 / hz + 1e-6, 'no warp');
        const length = step.length();
        before.y += .8; // Sweep the centre line at the Jack's steering height.
        if (length) assert.ok(!physics.raycast(before, step.normalize(), length, mod.physics.RAY_WORLD), 'walk around solid cargo');
        if (String(jack.state) === 'idle') break;
      }
      assert.equal(jack.state, 'idle', `${hz} Hz from ${x},${z} stopped at ${jack.pos.toArray()}`);
      assert.ok(jack.pos.distanceTo(jack.home) < 2);
    } finally {
      mobs.clear();
    }
  }
});
