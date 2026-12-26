// Real terrain, interaction selection, field controllers and rewards. Move
// between work sites directly and resolve fights through the death handler.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { buildGame, close, load } from '../../tests/built-world.ts';

after(close);
test('Echo Line and Blackout have accessible prompts, retries and one payout each', async () => {
  const { game: g } = await buildGame();
  const { FieldRunner } = await load('/src/systems/objectives/runner.ts');
  const { FIELD_BY_ID } = await load('/src/data/quests-field.ts');
  const runner = g.systems.find(s => s instanceof FieldRunner);
  const st = g.state;
  g.player.controllable = true;
  g.cameraRig.cine = null;
  const stand = (x, z) => g.player.pos.set(x, g.terrain.h(x, z) + .08, z);
  const step = (dt = .05) => runner.update(dt);
  const use = id => {
    const prompt = g.interact.list.find(p => p.id === 'fq_' + id);
    assert.ok(prompt?.enabled(), id);
    // The actual prop can be solid. Find open feet within its use radius
    // where this prompt wins against every other nearby interaction.
    g.input.consume = () => false;
    for (let d = .4; d <= prompt.radius; d += .3) for (let i = 0; i < 16; i++) {
      stand(prompt.pos.x + d * Math.cos(i * Math.PI / 8), prompt.pos.z + d * Math.sin(i * Math.PI / 8));
      const { x, y, z } = g.player.pos;
      if (!g.ground.isOpen(x, y, z)) continue;
      g.interact.update();
      if (g.interact.current !== prompt) continue;
      g.input.consume = key => key === 'interact';
      g.interact.update();
      step();
      return;
    }
    assert.fail('No usable position for ' + id);
  };
  function start(job) {
    st.d.level = job.level;
    st.d.xp = 0;
    assert.ok(g.quests.accept(job.id));
    step();
  }
  function finish(job) {
    assert.equal(g.quests.status(job.id), 'ready');
    const { xp, scrip } = st.d;
    assert.ok(g.quests.turnIn(job.id));
    assert.ok(!g.quests.turnIn(job.id));
    assert.equal(st.d.xp - xp, job.xp);
    assert.equal(st.d.scrip - scrip, job.scrip);
  }

  const echo = FIELD_BY_ID.b5_echo;
  stand(...echo.steps[0].lamp);
  start(echo);
  for (let i = 0; i < 24; i++) step(.1);
  for (let i = 0; i < 3; i++) {
    const target = runner.live.get('b5_echo:0').ctl.target();
    const stake = echo.steps[0].stakes.findIndex(([x, z]) => target.x === x && target.z === z);
    use('b5_echo_stake' + stake);
  }
  use('b5_echo_def');
  for (const [i, wave] of echo.steps[1].waves.entries()) {
    step(5.1);
    const foes = runner.live.get('b5_echo:1').mobs.filter(m => m.alive);
    assert.equal(foes.length, wave.n);
    for (const mob of foes) mob.die();
    step();
    if (i === 0) {
      stand(0, 0);
      step(9);
      assert.deepEqual(g.quests.progress(echo), [3, 1]);
      use('b5_echo_def');
    }
  }
  finish(echo);

  const blackout = FIELD_BY_ID.b6_blackout;
  start(blackout);
  for (let i = 0; i < 3; i++) use('b6_blackout_sign' + i);
  step(blackout.steps[1].time + 1);
  step();
  assert.deepEqual(g.quests.progress(blackout), [2, 0, 0]);
  use('b6_blackout_sign2');
  const thief = runner.live.get('b6_blackout:1').mobs[0];
  assert.equal(thief.variant, 'rare');
  const before = new Set(g.scene.children);
  thief.die();
  step();
  // Read the actual lamps. A flips 1+2, B flips 2+3, C flips all.
  const lamps = g.scene.children.find(m => !before.has(m) && m.isInstancedMesh && m.count === 3);
  const dark = [0, 1, 2].map(i => {
    const color = new Color();
    lamps.getColorAt(i, color);
    return Number(color.g < color.r);
  });
  const all = dark[0] ^ dark[1] ^ dark[2];
  const solve = [dark[0] ^ all, dark[2] ^ all, all];
  solve.forEach((flip, i) => { if (flip) use('b6_blackout_brk' + i); });
  finish(blackout);
});
