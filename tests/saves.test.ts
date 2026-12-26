// The save file: key, version, the legacy nuke, and the field checks (docs/SAVES.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installStorage, type FakeStorage } from './fake-storage';

const store: FakeStorage = installStorage();
const { State, BASE_KEY, V2_KEY, LEGACY_KEYS, SAVE_VERSION, freshSave, nukeLegacySaves, parseSave } = await import('../src/systems/state');

/** a v1 save as builds before the fix wrote it (cratefall.save.v1, a raw position, no world stamp) */
function v1Blob() {
  const d = freshSave() as any;
  d.v = 1; delete d.world; delete d.savedAt;
  d.level = 7; d.playTime = 4000; d.pos = [-22, 1.35, -2]; d.yaw = 1;
  return JSON.stringify(d);
}

beforeEach(() => store.clear());

test('schema 3 has its own slot even when a v2 tab stays open', () => {
  assert.equal(V2_KEY, 'cratefall.save.v2');
  assert.equal(BASE_KEY, 'cratefall.save.v3');
  assert.equal(SAVE_VERSION, 3);
  assert.equal(freshSave().v, SAVE_VERSION);
});

test('a pre-fix save (old key, no stamp) is dropped, its key removed; preferences stay', () => {
  store.setItem('cratefall.save.v1', v1Blob());
  store.setItem('cratefall.save.v1.boost', v1Blob());
  store.setItem('cratefall.living.v1', JSON.stringify({ x: 1, z: 2, at: Date.now() }));
  store.setItem('cratefall.autotier', 'medium');
  store.setItem('cf.stack.best', '12');
  store.setItem('driftwood-save-v1', '{"another":"room"}');
  assert.equal(State.hasSave(), false, 'no stale Continue');
  assert.equal(State.load(), null);
  for (const k of LEGACY_KEYS) assert.equal(store.getItem(k), null, k + ' removed');
  assert.equal(store.getItem('cratefall.autotier'), 'medium');
  assert.equal(store.getItem('cf.stack.best'), '12');
  assert.equal(store.getItem('driftwood-save-v1'), '{"another":"room"}', 'another room on the same origin is untouched');
  const st = new State();
  assert.equal(st.d.level, 1, 'a fresh start');
  assert.equal(st.d.playTime, 0);
});

test('nukeLegacySaves says what it removed and is a no-op the second time', () => {
  store.setItem('cratefall.save.v1', v1Blob());
  assert.deepEqual(nukeLegacySaves(store), ['cratefall.save.v1']);
  assert.deepEqual(nukeLegacySaves(store), []);
});

test('an older save version is dropped and its key removed', () => {
  const d = { ...freshSave(), v: 1, level: 9, playTime: 50 };
  store.setItem(BASE_KEY, JSON.stringify(d));
  assert.equal(State.hasSave(), false);
  assert.equal(State.load(), null);
  assert.equal(store.getItem(BASE_KEY), null);
  for (const v of [0, '2', null]) {
    store.setItem(BASE_KEY, JSON.stringify({ ...freshSave(), v }));
    assert.equal(State.load(), null, 'v=' + v);
    assert.equal(store.getItem(BASE_KEY), null);
  }
});

test('a newer build\'s save is left alone: not loaded, not removed, not offered, never written over nor wiped', () => {
  // an older cached build on the shared origin meets the save a newer build wrote
  const raw = JSON.stringify({ ...freshSave(), v: SAVE_VERSION + 1, level: 30, playTime: 5000, pos: [1, 2, 3] });
  store.setItem(BASE_KEY, raw);
  assert.equal(State.hasSave(), false, 'Continue does not offer it');
  assert.equal(State.load(), null, 'not loaded');
  assert.equal(store.getItem(BASE_KEY), raw, 'not removed by load');
  const st = new State();
  assert.equal(st.d.level, 1, 'this session starts fresh');
  st.d.playTime = 99; st.save();
  assert.equal(store.getItem(BASE_KEY), raw, 'never written over');
  st.reset();
  assert.equal(store.getItem(BASE_KEY), raw, 'New game does not remove it');
  // and once this build's own save is there again (the newer one gone), saving works as ever
  store.removeItem(BASE_KEY);
  const st2 = new State();
  st2.d.playTime = 10; st2.save();
  assert.equal(JSON.parse(store.getItem(BASE_KEY)!).v, SAVE_VERSION);
});

test('garbage in the save key is dropped, not half-loaded', () => {
  for (const raw of ['{', 'null', '[]', '42', '"x"']) {
    store.setItem(BASE_KEY, raw);
    assert.equal(State.load(), null, raw);
    assert.equal(store.getItem(BASE_KEY), null);
  }
});

test('save() writes the envelope: version, this world, when', () => {
  const st = new State();
  st.world = 'abcdef0123456789';
  st.d.playTime = 10;
  st.save();
  const raw = JSON.parse(store.getItem(BASE_KEY)!);
  assert.equal(raw.v, SAVE_VERSION);
  assert.equal(raw.world, 'abcdef0123456789');
  assert.ok(raw.savedAt > 0);
  const back = State.load()!;
  assert.equal(back.world, 'abcdef0123456789');
  assert.equal(State.hasSave(), true);
});

test('every field is checked: unknown ids dropped, bad numbers fresh, bad enums fixed', () => {
  const d: any = { ...freshSave(), playTime: 100, world: 'w' };
  d.level = 'x'; d.xp = NaN; d.hp = null; d.scrip = -5; d.hour = 99; d.yaw = 'east';
  d.pos = [1, 'two', 3];
  d.weapons = ['shop_blade', 'laser_sword', 'trainer_bow'];
  d.loadout = ['laser_sword', 'trainer_bow']; d.active = 7; d.ammo = 'plasma';
  d.inv = { kit: 2, mystery_box: 3, scrap: Infinity };
  d.quests = { no_such_quest: { state: 'done', prog: [1] } };
  d.perks = { no_such_perk: 2 };
  d.wtraits = { shop_blade: 'no_such_trait', laser_sword: 'serrated' };
  d.found = { a: true, b: 'yes' };
  d.flags = { ok: 1, bad: 'x' };
  const out = parseSave(JSON.stringify(d))!;
  assert.ok(out);
  assert.equal(out.level, 1);
  assert.equal(out.xp, 0);
  assert.equal(out.hp, freshSave().hp);
  assert.equal(out.scrip, 0);
  assert.equal(out.hour, 24);
  assert.equal(out.yaw, freshSave().yaw);
  assert.deepEqual(out.pos, freshSave().pos);
  assert.deepEqual(out.weapons, ['shop_blade', 'trainer_bow']);
  assert.deepEqual(out.loadout, ['shop_blade', 'trainer_bow']);
  assert.equal(out.active, 0);
  assert.equal(out.ammo, 'bolt');
  assert.deepEqual(out.inv, { kit: 2 });
  assert.deepEqual(out.quests, {});
  assert.deepEqual(out.perks, {});
  assert.deepEqual(out.wtraits, {});
  assert.deepEqual(out.found, { a: true });
  assert.deepEqual(out.flags, { ok: 1 });
});

test('a good v2 save loads whole', () => {
  const d: any = { ...freshSave(), v: 2, playTime: 100, level: 5, xp: 30, scrip: 400, world: 'w1', pos: [10, 2, -3], yaw: 0.5 };
  d.weapons = ['shop_blade', 'trainer_bow']; d.loadout = ['trainer_bow', 'shop_blade']; d.active = 1;
  d.inv = { kit: 2 }; d.settings = { ...d.settings, sfx: 0.2 };
  (d as any).tally = { perks: 2 };
  store.setItem(V2_KEY, JSON.stringify(d));
  const out = State.load()! as any;
  assert.equal(out.level, 5); assert.equal(out.xp, 30); assert.equal(out.scrip, 400);
  assert.deepEqual(out.pos, [10, 2, -3]);
  assert.deepEqual(out.loadout, ['trainer_bow', 'shop_blade']); assert.equal(out.active, 1);
  assert.equal(out.settings.sfx, 0.2);
  assert.deepEqual(out.tally, { perks: 2 }, 'fields other systems keep ride along');
});

test('Continue previews without writing, then imports once and survives an old tab and New game', () => {
  const raw = JSON.stringify({ ...freshSave(), v: 2, name: 'Iris', playTime: 123, custom: { badge: 7 } });
  store.setItem(V2_KEY, raw);
  store.setItem('cratefall.save.custom', 'unrelated');
  assert.ok(State.hasSave());
  assert.equal(store.getItem(BASE_KEY), null);
  const st = new State();
  assert.equal(store.getItem(V2_KEY), raw);
  assert.equal(JSON.parse(store.getItem(BASE_KEY)!).v, 3);
  st.addScrip(5000);
  st.save();
  store.setItem(V2_KEY, raw);
  const resumed = new State();
  assert.equal(resumed.d.scrip, 5025);
  assert.deepEqual((resumed.d as any).custom, { badge: 7 });
  resumed.reset();
  resumed.save(); // pagehide
  assert.equal(State.hasSave(), false);
  assert.equal(State.load(), null);
  assert.equal(store.getItem(V2_KEY), raw);
  assert.equal(store.getItem('cratefall.save.custom'), 'unrelated');
  const next = new State();
  next.save();
  assert.equal(new State().d.name, 'Rook');
});

test('a provisional v3 sheet in the old slot is imported without remapping its objectives', () => {
  const raw = JSON.stringify({ ...freshSave(), quests: { q_welcome: { state: 'active', prog: [1,0] } } });
  store.setItem(V2_KEY, raw);
  assert.deepEqual(State.load()?.quests.q_welcome.prog, [1,0]);
  assert.equal(store.getItem(V2_KEY), raw);
});

test('future versions are protected even if written after boot, and old source bytes survive a failed import', () => {
  const st = new State(), future = JSON.stringify({ v: 10 });
  store.setItem(BASE_KEY, future);
  st.save(); st.reset();
  assert.equal(store.getItem(BASE_KEY), future);
  store.clear();
  const raw = JSON.stringify({ ...freshSave(), v: 2, level: 9 });
  store.setItem(V2_KEY, raw);
  const write = store.setItem;
  store.setItem = () => { throw Error('quota'); };
  try { assert.equal(new State().d.level, 9); } finally { store.setItem = write; }
  assert.equal(store.getItem(BASE_KEY), null);
  assert.equal(store.getItem(V2_KEY), raw);
  assert.equal(new State().d.level, 9);
});
