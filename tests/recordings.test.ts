import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { Recordings, recording } from '../src/core/audio/recordings';
import { questVoicePath, sceneVoicePath, articulation } from '../src/systems/scene-voice';
import { SCENE_IDS, SCRIPT } from '../src/systems/scene-script';
import { MAIN_QUESTS, QUESTS } from '../src/data/quests';

test('the shipping English pack matches every scene caption and every beat on the main road', () => {
  const paths = SCENE_IDS.flatMap(id => SCRIPT[id].lines.map((_, i) => sceneVoicePath(id, i)));
  assert.equal(paths.length, 33);
  for (const id of MAIN_QUESTS) {
    const q = QUESTS.find(q => q.id === id)!;
    for (const side of ['intro', 'outro'] as const) {
      const role = side === 'outro' ? q.turnIn ?? q.giver : q.giver;
      q[side].forEach((line, i) => {
        assert.ok(line.length <= 104, 'Split long lines into voiced beats in ' + id);
        paths.push(questVoicePath(id, side, i, role, line));
      });
    }
  }
  assert.equal(paths.length, 89);
  assert.deepEqual(readdirSync('public/voice').filter(p => p.endsWith('.mp3')).map(p => 'voice/' + p).sort(), paths.sort());
});

test('a dry take drives the jaw only on its audible syllables', () => {
  const wave = new Float32Array(4410);
  wave.fill(.4, 1500, 3100);
  const buffer = { sampleRate: 44100, getChannelData: () => wave } as AudioBuffer;
  assert.equal(articulation(buffer, .04), 1);
  assert.equal(articulation(buffer, .073), 0);
  assert.equal(articulation(buffer, .4), 0);
});

test('all eleven themes resolve to the shipped pack and the arena owns Titan', () => {
  const states = ['town', 'title', 'wild', 'combat', 'band1', 'band2', 'band3', 'band4', 'band5', 'band6',
    'dungeon', 'gauntlet', 'boss', 'boss3', 'storm', 'night'] as const;
  const names = new Set(states.flatMap(s => [recording(s, 0, false), recording(s, 2, true)]));
  assert.equal(names.size, 11);
  assert.deepEqual(readdirSync('public/score').filter(p => p.endsWith('.mp3')).sort(),
    [...names, 'strain', 'squall', 'afterdark'].map(n => n + '.mp3').sort());
  assert.equal(recording('boss', 2, false), 'foreman');
  assert.equal(recording('boss3', 2, true), 'titan');
  assert.equal(recording('none', 2, true), null);
  assert.equal(recording('victory', 0, true), null);
});

const frame = () => new Promise<void>(resolve => setImmediate(resolve));
function player(t: TestContext) {
  const files: string[] = [], signals: AbortSignal[] = [], starts: string[] = [], stops: string[] = [];
  let online = true;
  t.mock.method(globalThis, 'fetch', async (url: string, options: {signal: AbortSignal}) => {
    files.push(url); signals.push(options.signal);
    return { ok: online, arrayBuffer: async () => url };
  });
  const ctx = {
    currentTime: 0,
    async decodeAudioData(bytes: string) { return bytes; },
    createBufferSource() {
      return { buffer: '', connect() {}, disconnect() {}, start() { starts.push(this.buffer); },
        stop() { stops.push(this.buffer); } };
    },
    createGain() { return { connect() {}, disconnect() {}, gain: {
      value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {},
    } }; },
  };
  const score = new Recordings(ctx as unknown as AudioContext, {} as AudioNode);
  return { ctx, score, starts, stops, files, signals, offline: () => { online = false; } };
}

test('a rainstorm and a fight layer onto the district, then the release cuts all three', async t => {
  const { ctx, score, starts, stops, files } = player(t);
  const step = () => score.update('band4', 1, false, 'storm');
  assert.equal(step(), false);
  assert.equal(files.length, 0);
  ctx.currentTime = 1; step(); await frame();
  assert.equal(step(), true);
  ctx.currentTime = 2; step(); await frame();
  assert.deepEqual(starts.sort(), ['score/high.mp3', 'score/squall.mp3', 'score/strain.mp3']);
  assert.equal(score.update('none', 2, true), false);
  assert.deepEqual(stops.sort(), starts);
  ctx.currentTime = 42; score.update('none', 2, true);
  assert.equal(files.length, 3);
});

test('an interrupted decode cannot come back after the camera leaves the hall', async t => {
  const { ctx, score, starts, signals } = player(t);
  let resolve!: (name: string) => void;
  ctx.decodeAudioData = () => new Promise(done => { resolve = done; });
  score.update('boss3', 2, true);
  ctx.currentTime = 1; score.update('boss3', 2, true); await frame();
  score.update('none', 0, false);
  assert.equal(signals[0].aborted, true);
  resolve('score/titan.mp3'); await frame();
  assert.deepEqual(starts, []);
});

test('missing packs hand back to synthesis and wait before retrying', async t => {
  const { ctx, score, starts, files, stops, offline } = player(t);
  score.update('title', 0, false);
  ctx.currentTime = 1; score.update('title', 0, false);
  assert.equal(files.length, 0);
  ctx.currentTime = 2; score.update('title', 0, false); await frame();
  offline();
  score.update('wild', 0, false);
  ctx.currentTime = 3; score.update('wild', 0, false); await frame();
  assert.deepEqual(starts, ['score/town.mp3']);
  assert.deepEqual(stops, starts);
  ctx.currentTime = 47; assert.equal(score.update('wild', 0, false), false);
  assert.equal(files.length, 2);
  ctx.currentTime = 49; score.update('wild', 0, false); await frame();
  assert.equal(files.length, 3);
});
