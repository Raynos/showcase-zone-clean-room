import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import type { Host } from '../src/ui/panels/common';
import { close, load } from './built-world';
import { installStorage } from './fake-storage';

after(close);
const { State, BASE_KEY } = await load<typeof import('../src/systems/state')>('/src/systems/state.ts');
const { endingPanel } = await load<typeof import('../src/ui/panels/ending')>('/src/ui/panels/ending.ts');

function card(first = true) {
  const store = installStorage(), state = new State();
  state.d.quests.q_titan = { state: 'done', prog: [1] };
  state.d.scrip = 66384;
  state.setFlag('titan_dead');
  state.setFlag('shift_party');
  if (!first) state.setFlag('zone_card');
  state.save();

  let closed = 0, presented = 0;
  const game = {
    state, sfx() {}, paused: false, camera: { aspect: .5 },
    env: { isNight: () => true, clockRunning: true, forcedHour: 21, forcedWeather: null, weather: 'clear' },
    cameraRig: {
      cine: null as null | { pos(): {x: number} },
      startCine(frame: null | { pos(): {x: number} }) { this.cine = frame; },
      endCine() { this.cine = null; },
    },
  };
  const sheet = { parentElement: { classList: { contains: () => true } } };
  const element = { closest: () => sheet, isConnected: true, offsetWidth: 340, offsetHeight: 540 };
  const body = { innerHTML: '', querySelector: () => element, scrollTop: 0, scrollHeight: 540 };
  const host = { game, body, close() { closed++; view.dispose?.(); } };
  const view = endingPanel.make(host as unknown as Host, { first, over: !first,
    presented: first ? () => { presented++; state.setFlag('zone_card'); state.save(); } : undefined });
  view.render();
  const act = (a: string) => view.act!(a, '', {} as HTMLElement);
  const show = () => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    Object.defineProperty(globalThis, 'getComputedStyle', { value: () => ({ opacity: 1 }), configurable: true });
    view.update!(.016);
    assert.equal(presented, 0);
    assert.equal(game.paused, false);
    view.update!(.016);
    assert.equal(presented, 1);
  };
  return { game, body, store, state, act, show, closed: () => closed, dispose: () => view.dispose?.() };
}

test('Finish waits for actual presentation, verifies the paid slot and holds only the view until Resume', () => {
  const { game, body, state, store, act, show, closed } = card();
  assert.match(body.innerHTML, /Finish for now/);
  assert.match(body.innerHTML, /Back to the yard/);
  act('finish');
  assert.equal(state.flag('zone_card'), 0);
  assert.doesNotMatch(body.innerHTML, /Safe to close/);
  show();
  assert.match(body.innerHTML, /Progress saved. Safe to close/);
  assert.equal(game.paused, true);
  assert.equal(game.env.clockRunning, false);
  assert.equal(state.flag('zone_card'), 1);
  assert.equal(state.flag('shift_overtime'), 0);
  assert.equal(state.d.scrip, 66384);
  const paid = JSON.stringify(state.d);
  assert.equal(store.getItem(BASE_KEY), paid);
  const portrait = game.cameraRig.cine!.pos().x;
  game.camera.aspect = 2;
  assert.notEqual(game.cameraRig.cine!.pos().x, portrait);
  act('finish');
  act('done');
  assert.equal(closed(), 0);
  act('resume');
  assert.equal(closed(), 1);
  assert.equal(game.cameraRig.cine, null);
  assert.equal(game.paused, false);
  assert.equal(game.env.clockRunning, true);
  assert.equal(game.env.forcedHour, 21);
  assert.equal(game.env.forcedWeather, null);
  assert.equal(JSON.stringify(state.d), paid);
});

test('Blocked storage keeps the card and its rewards available for a verified retry', () => {
  const { game, body, state, store, act, show, dispose } = card();
  const save = store.setItem;
  store.setItem = () => { throw Error('quota'); };
  show();
  act('finish');
  assert.equal(game.paused, false);
  assert.match(body.innerHTML, /Retry save/);
  assert.doesNotMatch(body.innerHTML, /Safe to close/);
  store.setItem = () => {};
  act('finish');
  assert.match(body.innerHTML, /Retry save/);
  store.setItem = save;
  act('finish');
  assert.match(body.innerHTML, /Safe to close/);
  assert.equal(store.getItem(BASE_KEY), JSON.stringify(state.d));
  assert.equal(state.d.scrip, 66384);
  dispose();
  assert.equal(game.paused, false);
});

test('An exit check cannot interrupt a reward or replace a newer character', () => {
  const { state, store, dispose } = card();
  state.commitReward(() => assert.equal(state.saveForExit(), false));
  const newer = JSON.stringify({ v: 9000, name: 'Other' });
  store.setItem(BASE_KEY, newer);
  assert.equal(state.saveForExit(), false);
  assert.equal(store.getItem(BASE_KEY), newer);
  dispose();
});

test('Back to the yard and Tally Book replay neither start a shift nor take control of the camera', () => {
  for (const first of [true, false]) {
    const { game, body, state, store, act, show, closed } = card(first);
    if (first) show();
    const paid = store.getItem(BASE_KEY);
    if (!first) {
      assert.match(body.innerHTML, /Back to Tally Book/);
      assert.doesNotMatch(body.innerHTML, /data-a="finish"/);
      act('finish');
    }
    act('done');
    assert.equal(closed(), 1);
    assert.equal(game.cameraRig.cine, null);
    assert.equal(game.paused, false);
    assert.equal(state.flag('shift_overtime'), 0);
    assert.equal(store.getItem(BASE_KEY), paid);
  }
});
