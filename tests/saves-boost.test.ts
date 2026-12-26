import test from 'node:test';
import assert from 'node:assert/strict';
import { installStorage } from './fake-storage';

// Each test file has its own module cache. Set the URL before State selects a slot.
Object.defineProperty(globalThis, 'location', { value: new URL('http://localhost/?boost=3.5'), configurable: true });
const { BASE_KEY, V2_KEY, State, freshSave } = await import('../src/systems/state');
const boosted = BASE_KEY + '.boost', oldBoosted = V2_KEY + '.boost';
const sheet = (name: string, v = 2) => JSON.stringify({ ...freshSave(), name, v });

test('boost imports its own old sheet first and keeps both normal slots intact through reset', () => {
  const store = installStorage();
  store.setItem(V2_KEY, sheet('before'));
  store.setItem(BASE_KEY, sheet('normal', 3));
  store.setItem(oldBoosted, sheet('boosted'));
  const st = new State();
  assert.equal(st.d.name, 'boosted');
  st.addXp(10); st.save();
  assert.equal(JSON.parse(store.getItem(boosted)!).xp, 35);
  store.setItem(oldBoosted, sheet('late old tab'));
  assert.equal(new State().d.name, 'boosted');
  st.reset(); st.save();
  assert.equal(State.hasSave(), false);
  assert.equal(State.load(), null);
  assert.equal(store.getItem(V2_KEY), sheet('before'));
  assert.equal(store.getItem(BASE_KEY), sheet('normal', 3));
  assert.equal(store.getItem(oldBoosted), sheet('late old tab'));
});

test('a first boost copies the latest normal save independently, respecting a prior boost reset', () => {
  for (const current of [false, true]) {
    const store = installStorage();
    store.setItem(V2_KEY, sheet('before'));
    if (current) store.setItem(BASE_KEY, sheet('normal', 3));
    assert.equal(State.hasSave(), true);
    assert.equal(new State().d.name, current ? 'normal' : 'before');
    assert.equal(store.getItem(BASE_KEY), current ? sheet('normal', 3) : null);
    store.removeItem(boosted);
    store.setItem(oldBoosted, 'fresh');
    assert.equal(State.hasSave(), false);
    assert.equal(State.load(), null);
    assert.equal(store.getItem(boosted), 'fresh');
  }
});
