import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, type Built } from './built-world';

let world: Built;
before(async () => { world = await buildGame(); });
after(close);

const dt = 1 / 60;
const post = { x: 159, z: 117 };

test('the walk from Benchmark past the cog container reaches the Jack patrol', () => {
  const { player, input, physics, terrain, cameraRig, combat } = world.game;
  const p = player.pos;
  for (const [x, z] of [[167.1, 122.3], [164.8, 120.6]]) {
    player.teleport(x, terrain.h(x, z) + .1, z);
    input.moveY = 1;
    for (let i = 0; i < 3 / dt && Math.hypot(p.x - post.x, p.z - post.z) > .5; i++) {
      cameraRig.snap(Math.atan2(p.x - post.x, p.z - post.z));
      player.update(dt);
      physics.step(dt);
    }
    input.moveY = 0;
    assert.ok(Math.hypot(p.x - post.x, p.z - post.z) <= .5, `stopped at ${p.x}, ${p.z} from ${x}, ${z}`);
    assert.equal(combat.safeGround, false);
  }
});

test('a Rare Pallet Jack can return around the container when the player retreats into Benchmark', () => {
  const { player, terrain, combat, mobs } = world.game;
  player.teleport(167.1, terrain.h(167.1, 122.3) + .1, 122.3);
  assert.ok(combat.safeGround);
  mobs.playerHostile = combat.enabled;
  const camp = mobs.camps.find(c => c.def.x === 152 && c.def.z === 112);
  assert.ok(camp);
  const jack = mobs.spawn('pallet', { ...post, level: 8, variant: 'rare', camp });
  jack.pos.set(166, terrain.h(166, 120), 120);
  jack.state = 'return';
  try {
    for (let i = 0; i < 4 / dt && jack.state === 'return'; i++) jack.update(dt);
    assert.equal(jack.state, 'idle');
    assert.ok(jack.pos.distanceTo(jack.home) < 2);
  } finally {
    mobs.clear();
  }
});
