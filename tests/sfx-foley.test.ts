import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { Engine } from '../src/core/audio';
import { FOLEY, loadFoley, type FoleyCut } from '../src/core/audio/foley';
import { SFX, catOf, type SfxName } from '../src/core/audio/sfx';

test('foley files match the listening audit and only replace non-warning recipes', () => {
  const dir = new URL('../public/foley/', import.meta.url);
  const names = Object.entries(FOLEY).flatMap(([cue, gains]) => {
    assert.notEqual(catOf(cue), 'tell');
    assert.equal(typeof SFX[cue as SfxName].fn, 'function');
    return gains.map((gain, i) => {
      assert.ok(Number.isFinite(gain) && gain > 0);
      return `${cue}-${i}.mp3`;
    });
  });
  assert.equal(names.length, 13);
  assert.deepEqual(readdirSync(dir).sort(), names.sort());
  assert.equal(names.reduce((sum, f) => sum + statSync(new URL(f, dir)).size, 0), 74876);
});

test('missing or corrupt variants leave the whole cue on synthesis and other cues ready', async t => {
  const bank = new Map<SfxName, FoleyCut[]>();
  t.mock.method(globalThis, 'fetch', async (path: string) => {
    if (path.endsWith('step_metal-2.mp3')) return new Response(null, { status: 404 });
    return new Response(path.endsWith('step_gravel-0.mp3') ? 'bad' : path);
  });
  const ctx = {
    async decodeAudioData(bytes: ArrayBuffer) {
      const file = new TextDecoder().decode(bytes);
      if (file === 'bad') throw new Error('Decode failed');
      return { file };
    },
  } as unknown as BaseAudioContext;
  await loadFoley(ctx, (name, cuts) => bank.set(name, cuts));
  assert.equal(bank.size, 5);
  assert.ok(!bank.has('step_gravel') && !bank.has('step_metal'));
  assert.deepEqual(bank.get('step_wood'), [
    { buffer: { file: './foley/step_wood-0.mp3' }, gain: 2.23872 },
    { buffer: { file: './foley/step_wood-1.mp3' }, gain: 1.90546 },
  ]);
});

test('sample decks cover every cut without boundary repeats, single cuts keep pitch variation', () => {
  const engine = new Engine();
  for (const name of Object.keys(FOLEY) as (keyof typeof FOLEY)[]) {
    const n = FOLEY[name].length;
    const size = n > 1 ? n : SFX[name].vars ?? 4;
    let previous = -1;
    for (let deck = 0; deck < 10; deck++) {
      const seen = new Set<number>();
      for (let i = 0; i < size; i++) {
        const take = engine['takeOf'](name, SFX[name], n);
        assert.ok(take >= 0 && take < size);
        assert.notEqual(take, previous);
        previous = take;
        seen.add(take);
      }
      assert.equal(seen.size, size);
    }
  }
});
