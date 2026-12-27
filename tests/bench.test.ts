import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close } from './built-world';

after(close);

test('every bench keeps the day until the player chooses to wait', async () => {
  const { game: g } = await buildGame();
  const benches = g.interact.list.filter(i => i.id === 'dusk_bench' || i.id.startsWith('bench_'));
  assert.equal(benches.length, 7);
  const env = g.env;
  env.hour = 7.5;
  let calls = 0;
  let answer: string | null = null;
  g.panels = { choose: async (title: string, line: string, choices: { id: string }[]) => {
    calls++;
    assert.match(line, /07:30/);
    assert.ok(choices.some(c => c.id === 'dusk'));
    return answer;
  } };
  for (const bench of benches) {
    g.player.pos.copy(bench.pos);
    await bench.onUse();
    assert.equal(env.forcedHour, null, bench.id + ' cancelled');
    assert.equal(g.input.uiCapture, false);
  }
  assert.equal(calls, 7);
  answer = 'dusk';
  await benches.at(-1)!.onUse();
  assert.equal(env.forcedHour, 20.6);
  for (let i = 0; i < 540 && env.forcedHour !== null; i++) {
    const before = env.hour;
    env.tickClock(1 / 60);
    assert.ok(env.hour >= before, 'an early start must not wind back through dawn');
  }
  assert.equal(env.forcedHour, null);
  assert.equal(env.clockText(), '20:36');
  assert.ok(benches.every(b => !b.enabled!()));
  env.tickClock(1 / 60);
  assert.ok(env.hour > 20.6);
});

test('the bench offers the nearby speaker and rechecks both choices before acting', async () => {
  const { game: g } = await buildGame();
  const bench = g.interact.list.find(i => i.id === 'dusk_bench')!;
  const env = g.env;
  env.hour = 10;
  g.player.pos.copy(bench.pos);
  let talks = 0;
  const speaker = g.interact.add({ id: 'npc_test', label: 'Bram', pos: bench.pos.clone(), radius: 2.8,
    onUse: () => { talks++; } });
  let answer = 'talk';
  let whileChoosing = () => {};
  g.panels = { choose: async (_title: string, _line: string, list: { id: string; title: string }[]) => {
    assert.equal(list.find(c => c.id === 'talk')?.title, 'Talk to Bram');
    whileChoosing();
    return answer;
  } };
  await bench.onUse();
  assert.equal(talks, 1);
  assert.equal(env.forcedHour, null);
  whileChoosing = () => { speaker.pos.x += 10; };
  await bench.onUse();
  assert.equal(talks, 1, 'the speaker has left');
  speaker.pos.copy(bench.pos);
  answer = 'dusk';
  whileChoosing = () => { g.player.pos.x += 10; };
  await bench.onUse();
  assert.equal(env.forcedHour, null, 'the player has left');
  assert.equal(g.input.uiCapture, false);
});
