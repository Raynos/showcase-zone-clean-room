import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LoadingCadence, SceneResolution } from '../src/core/cadence';

function measure(...gaps: number[]) {
  const loader = new LoadingCadence();
  let t = 0;
  loader.frame(t);
  for (const dt of gaps) loader.frame(t += dt);
  return loader.rate();
}

const trace = (n: number, hz: number) => Array.from({ length: n }, (_, i) => 1000 / hz + (i % 2 ? .12 : -.12));

test('only a regular, independently measured slower loading cadence changes the 60 fps goal', () => {
  assert.equal(measure(), 60);
  assert.equal(measure(...trace(7, 30)), 60);
  assert.equal(measure(...trace(8, 30)), 30);
  for (const hz of [30, 40, 45, 48, 50, 60, 90, 120]) {
    assert.equal(measure(...trace(10, hz), 600, ...trace(24, hz)), Math.min(hz, 60));
  }
  assert.equal(measure(...trace(13, 30), 16.7, 16.6, ...trace(25, 30)), 60);
  assert.equal(measure(...trace(2, 40), ...trace(18, 30)), 60);
  assert.equal(measure(211, 48, 72, 33, 229, 45, 51, 36, 42, 52, 62, 200, 66), 60);
});

function run(rate: number, start = 1) {
  const control = new SceneResolution();
  control.rate = rate;
  let t = 0, scale = start;
  const changes: number[] = [];
  return {
    control, changes,
    play(...ms: number[]) {
      for (const gap of ms) {
        const next = control.sample(gap / 1000, t += gap, scale);
        if (next !== scale) changes.push(t);
        scale = next;
      }
      return scale;
    },
  };
}

test('30 Hz retains full detail when capped, but a 60 Hz browser missing half its frames scales down', () => {
  const limited = run(30), missed = run(60);
  assert.equal(limited.play(...trace(720, 30)), 1);
  assert.equal(missed.play(...trace(720, 30)), .55);
  assert.equal(missed.control.rate, 60);
  assert.equal(missed.play(...trace(1800, 60)), 1);
  assert.ok(missed.changes.every((t, i, a) => !i || t - a[i - 1] >= 1500));
});

test('an isolated freeze leaves detail intact, persistent overruns reduce it even on a capped display', () => {
  const r = run(30);
  assert.equal(r.play(...trace(22, 30), 1200, ...trace(22, 30)), 1);
  assert.equal(r.play(...trace(45, 20)), .9);
  assert.equal(r.play(...trace(900, 16)), .55);
  assert.equal(r.play(...trace(1200, 30)), 1);
});

test('faster refresh restores the 60 fps goal and a quality change clears incomplete samples', () => {
  const r = run(30);
  r.play(...trace(4, 60));
  assert.equal(r.control.rate, 30);
  r.play(...trace(1, 60));
  assert.equal(r.control.rate, 60);
  r.play(...trace(44, 20));
  r.control.reset();
  assert.equal(r.play(...trace(45, 60)), 1);
  assert.equal(r.changes.length, 0);
});

function windows(hz = 60) {
  const control = new SceneResolution();
  control.rate = hz;
  let now = 0, scale = 1;
  return {
    control,
    step(ms: number, cpu = 8, count = 45) {
      for (let i = 0; i < count; i++) scale = control.sample(ms / 1000, now += ms, scale, cpu / 1000);
      return scale;
    }
  };
}

test('recover detail when cutting shaded pixels buys no time, without lowering the goal', () => {
  for (const hz of [30, 60]) {
    const trial = windows(hz);
    const small = trial.step(44, 8, 180);
    assert.ok(small < .66 && small > .6);
    assert.equal(trial.step(44), 1);
    assert.equal(trial.step(43, 8, 900), 1);
    assert.equal(trial.control.rate, hz);
    assert.equal(trial.step(51), .9, 'a busier scene resumes normal scaling');
  }
});

test('a slower full-resolution trial backs out immediately and cannot repeat during cooldown', () => {
  const trial = windows();
  const measured = trial.step(45, 8, 180);
  assert.equal(trial.step(45), 1);
  assert.equal(trial.step(55), measured);
  assert.equal(trial.step(45, 8, 900), .55);
  assert.equal(trial.control.rate, 60);
});

test('busy submissions, long stalls, or speed gains at smaller sizes do not trigger a trial', () => {
  assert.equal(windows().step(45, 18, 540), .55);
  assert.equal(windows().step(75, 8, 540), .55);
  const fast = windows();
  fast.step(46, 7, 135);
  assert.equal(fast.step(35, 7, 360), .55);
  const reset = windows();
  reset.step(44, 8, 180);
  reset.control.reset();
  assert.equal(reset.step(44, 8, 180), .55);
});
