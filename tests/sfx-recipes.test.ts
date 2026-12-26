import test from 'node:test';
import assert from 'node:assert/strict';
import { SFX, SFX_NAMES, catOf, type SfxName } from '../src/core/audio/sfx';
import { SFX_NORM } from '../src/core/audio/norm';
import { hashStr, Kit, RNG, seeded } from '../src/core/audio/kit';
import { TELLS } from '../src/core/audio/sfx-robots';
import { WINDUP } from '../src/core/audio/director-mech';
import { TELL_SET } from '../src/core/audio/sfx-mech';

// Run real recipes with the same name/take seeds as startVoice. Capture primitives after
// ring, knock etc. have expanded. This tests schedules and layer budgets, not rendered LUFS.
function trace(name: SfxName, len = 0.8, v = 0) {
  const events: Array<{ type: string; t: number; d: number; f: number[]; g: number; attack: number }> = [];
  const k = Object.create(Kit.prototype);
  const save = RNG.f;
  RNG.f = seeded(hashStr(name) * 31 + v * 7919);
  k.v = v; k.len = len; k.pm = 1; k.shaper = () => ({});
  for (const type of ['tone', 'fm', 'noise']) {
    k[type] = (t: number, d: number, ...args: any[]) => {
      if (type === 'noise') RNG.f(); // Kit.noise draws a start offset per burst
      const f = type === 'noise' ? [] : args.shift();
      const [g, opts] = args;
      events.push({ type, t, d, f: Array.isArray(f) ? f : [f], g, attack: opts?.a ?? 0.003 });
    };
  }
  try { SFX[name].fn(k, 0); } finally { RNG.f = save; }
  return events;
}

const hazards: SfxName[] = ['crate_trap', 'crate_storm'];
const foley: SfxName[] = ['crate_pawl', 'crate_burst', 'quarry_slip', 'quarry_brace', 'yard_applause'];

test('timed cues and impacts never schedule before contact, including short windups on a fresh context', () => {
  const names = new Set([...SFX_NAMES.filter(n => /^(impH?_|step_|rstep_|hoof_|mt_|tell_)/.test(n)), ...foley, ...hazards]);
  for (const name of names) for (let v = 0; v < 4; v++) {
    const events = trace(name, v ? 0.8 : 0.25, v);
    assert.ok(events.length > 0, name);
    for (const event of events) {
      assert.ok(event.t >= 0 && event.d > 0 && event.g > 0 && event.f.every(x => x > 0 && Number.isFinite(x)), name + JSON.stringify(event));
    }
  }
});

test('every attack shape and dedicated windup gives an immediate midrange cue, including on small speakers', () => {
  for (const name of [...TELLS.map(t => `tell_${t}` as const), ...Object.values(WINDUP), ...hazards]) {
    assert.equal(catOf(name), 'tell', name);
    const len = TELL_SET.find(([n]) => name === n)?.[1] || 1.3;
    const events = trace(name, len);
    assert.ok(events.some(o => o.t + o.attack < 0.045 && o.f[0] >= 380 && o.f[0] <= 3800 && o.g >= 0.12), name);
    assert.ok(events.some(o => o.t + o.d >= len - 0.05), name);
  }
});

test('impacts keep the first transient and have a delayed material response with bounded polyphony', () => {
  for (const name of SFX_NAMES.filter(n => /^impH?_/.test(n))) {
    const events = trace(name);
    assert.ok(events.some(o => o.t === 0 && o.attack <= 0.003), name);
    assert.ok(events.some(o => o.t > 0.008 && o.t < 0.08 && o.f[0] >= 300 && o.f[0] < 1700), name);
    assert.ok(events.length <= 32, name + ' sources ' + events.length);
  }
});

test('footfalls carry distinct heel and toe contacts and every new world cue stays within budget', () => {
  for (const name of SFX_NAMES.filter(n => /^(step_|hoof_|rstep_)/.test(n))) {
    const events = trace(name);
    assert.ok(events.some(o => o.t >= 0.025 && o.t < 0.14), name);
    assert.ok(events.length <= 10, name);
  }
  for (const name of [...foley, ...hazards]) {
    assert.ok(trace(name, 1.35).length <= 24, name);
    assert.deepEqual(trace(name), trace(name));
  }
});

test('all new effects have explicit trims and the Titan shutdown leaves room for joint impacts', () => {
  for (const id of [...foley, ...hazards]) assert.ok(SFX_NORM[id] > 0 && Number.isFinite(SFX_NORM[id]), id);
  const shutdown = trace('titan_death');
  assert.ok(shutdown.length <= 20);
  assert.ok(shutdown.every(layer => layer.t < 1));
  const slam = trace('tell_slam', 1);
  assert.ok(slam.some(layer => layer.d >= 0.9 && layer.f[0] * 0.7 > 400 && layer.g >= 0.4));
});
