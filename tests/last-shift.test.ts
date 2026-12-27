import test from 'node:test';
import assert from 'node:assert/strict';
import { installStorage } from './fake-storage';
import { MAIN_QUESTS, QUEST_BY_ID, QUESTS, RELIEF } from '../src/data/quests';
import { ITEMS } from '../src/data/items';
import { State, SAVE_VERSION, BASE_KEY, V2_KEY, freshSave, parseSave } from '../src/systems/state';
import { Quests } from '../src/systems/quests';
import { claimTitanBox, unclaimedBox, TITAN_BOX } from '../src/systems/drops/cargo';
import { restoreKeepsakes } from '../src/data/economy';
import { afterHours, advanceCrack } from '../src/systems/shift-progress';

// Original objective counts, independent of the current data. A removed or
// renamed job must still have a defined destination.
const old: Record<string, number[]> = {
  q_welcome: [5], q_range: [1,3], q_salvage: [6], q_gatecrasher: [1], q_docks: [8],
  q_bigpallet: [1], q_tour: [1,1,1,1,1,1], q_horse: [1], q_heights: [10], q_lenses: [5],
  q_prime: [1], q_slag: [12,4], q_vault: [1], q_nightshift: [8], q_storm: [4], q_workings: [1,1],
  q_locks: [1,1], q_row: [14], q_reliable: [1], q_arc: [12], q_gauntlet: [1], q_foreman: [1], q_titan: [1],
  b1_holes: [3], b1_lid: [3,1], b2_freight: [1], b2_union: [3,1], b3_north: [3], b3_glass: [3,1],
  b3_level: [2,1], b4_hot: [1], b4_cold: [1], b4_shift: [1,1], b5_calib: [2], b5_reel: [1,1],
  b6_charge: [1], b6_drop: [1,3,1], b6_slip: [1,1],
};
function legacy(id: string, prog: number[], state: 'active' | 'ready' | 'done' = 'active') {
  const d = freshSave();
  d.v = 2;
  d.track = id;
  d.quests[id] = { state, prog };
  d.inv = { kit: 5, scrap: 8, lens: 6, vault_key: 1, cell: 4, heartcrate: 1 };
  d.scrip = 997;
  d.flags = { gate_service: 1, gate_g12: 1, gate_g23: 1, vault_open: 1 };
  d.level = 18;
  return d;
}
function harness(data = freshSave()) {
  installStorage().setItem(data.v === 2 ? V2_KEY : BASE_KEY, JSON.stringify(data));
  const st = new State();
  const noop = () => {};
  const game = {
    state: st, interact: { add: noop }, terrain: { h: () => 0 }, npcName: (id: string) => id,
    hud: { log: noop, toast: noop, banner: noop }, fx: { levelUp: noop }, player: { pos: {} },
    sfx: noop, addSystem: noop,
  };
  return { st, q: new Quests(game as any) };
}

test('all 38 v2 jobs survive every count, pending payout and paid state', () => {
  assert.equal(Object.keys(old).length, 38);
  assert.equal(MAIN_QUESTS.length, 13);
  assert.equal(new Set(MAIN_QUESTS).size, 13);
  assert.deepEqual(QUESTS.map(q => q.id).sort(), [...Object.keys(old), 'q_411', 'b5_echo', 'b6_blackout'].sort());
  for (const [id, counts] of Object.entries(old)) {
    const fixtures = [legacy(id, counts, 'ready'), legacy(id, counts, 'done')];
    for (let i = 0; i < counts.length; ++i) {
      for (let n = 0; n <= counts[i]; ++n) {
        fixtures.push(legacy(id, counts.map((v, j) => j < i ? v : j > i ? 0 : n)));
      }
    }
    for (const before of fixtures) {
      const { st, q } = harness(before), d = st.d;
      assert.equal(d.v, SAVE_VERSION);
      assert.equal(d.track, id);
      assert.equal(d.quests[id].state, before.quests[id].state);
      assert.equal(d.quests[id].prog.length, QUEST_BY_ID[id].objectives.length, id);
      for (const k in before.flags) assert.equal(d.flags[k], before.flags[k], id);
      for (const k in before.inv) assert.equal(d.inv[k], before.inv[k], id);
      if (!MAIN_QUESTS.includes(id)) assert.deepEqual(d.quests[id], before.quests[id]);
      assert.equal(d.scrip, before.scrip);
      if (before.quests[id].state === 'done') {
        assert.equal(q.status(id), 'done', id);
        assert.equal(q.turnIn(id), false, id);
      } else if (before.quests[id].state === 'ready') {
        assert.equal(q.status(id), 'ready', id);
        assert.equal(q.turnIn(id), true, id);
        // The fixture already has a full stack of the old Titan salvage.
        const surplus = id === 'q_titan' ? ITEMS.heartcrate.value : 0;
        assert.equal(d.scrip, before.scrip + QUEST_BY_ID[id].scrip + surplus);
        assert.equal(q.turnIn(id), false, id);
      }
      st.save();
      assert.deepEqual(State.load(), d, id);
    }
  }
});

test('partial work, an issued key, a paid ending and old gate access', () => {
  const read = (id: string, p: number[]) => parseSave(JSON.stringify(legacy(id, p)))!;
  assert.deepEqual(read('q_welcome',[1]).quests.q_welcome.prog, [1,1]);
  assert.deepEqual(read('q_arc',[8]).quests.q_arc.prog, [1,0]);
  assert.deepEqual(read('q_slag',[9,0]).quests.q_slag.prog, [1,0]);
  assert.deepEqual(read('q_slag',[12,0]).quests.q_slag.prog, [1,1]);
  const vault = harness(legacy('q_vault', [0]));
  assert.equal(vault.q.status('q_vault'), 'active');
  assert.equal(vault.q.accept('q_vault'), false);
  assert.equal(vault.st.count('vault_key'), 1);
  const road = legacy('q_gauntlet', [1], 'done');
  road.flags.gauntlet_clear = 1;
  const { q, st } = harness(road);
  assert.equal(st.flag('shift_road'), 1);
  assert.equal(q.status('q_titan'), 'available');
  const paid = legacy('q_titan', [1], 'done');
  paid.flags.titan_dead = paid.flags.zone_card = 1;
  const end = harness(paid);
  assert.equal(end.st.flag('shift_chapter'), 13);
  assert.equal(end.st.flag('shift_party'), 0);
  assert.equal(end.st.flag('shift_road'), 1);
  assert.equal(afterHours(end.st), true);
  assert.equal(end.st.count('shift_heart'), 1);
  assert.equal(ITEMS.shift_heart.value, 0);
  assert.equal(ITEMS.shift_heart.kind, 'quest');
  assert.equal(end.q.turnIn('q_titan'), false);
  assert.equal(end.st.d.scrip, paid.scrip);
  const owed = legacy('q_titan', [1]);
  delete owed.inv.heartcrate;
  owed.flags.clock_repair = 5;
  const due = harness(owed);
  assert.ok(due.q.turnIn('q_titan'));
  assert.equal(due.st.count('heartcrate'), 1, 'schema 2 contract still pays its original salvage');
  assert.equal(due.st.flag('shift_bell'), 1);
  assert.equal(due.st.count('shift_heart'), 0, 'a fully paid clock takes the heart at once');
});

test('the level 10 road, repeat kills and early gauntlet do not advance the plot', () => {
  const { q, st } = harness();
  st.d.level = 18;
  st.setFlag('gate_service');
  for (const id of Object.values(RELIEF)) {
    st.d.kills[id] = 3;
    st.events.emit('kill', { id, kind: id, variant: 'normal', level: 1, name: id });
    assert.equal(st.flag('shift_relieved_' + id), 0);
  }
  st.setFlag('gauntlet_clear');
  assert.equal(st.flag('shift_road'), 0);
  assert.equal(st.flag('shift_crack'), 0);
  assert.equal(st.flag('shift_chapter'), 0);
  assert.equal(q.status('q_titan'), 'locked');
  assert.equal(q.status('q_storm'), 'locked');
  assert.equal(q.status('q_gatecrasher'), 'locked');
  st.d.quests.q_411 = { state: 'done', prog: [1] };
  assert.ok(q.accept('q_gatecrasher'));
  assert.equal(q.status('q_gatecrasher'), 'ready');
  assert.equal(st.flag('shift_crack'), 1);
  assert.ok(q.turnIn('q_gatecrasher'));
  assert.ok(q.accept('q_bigpallet'));
  assert.deepEqual(q.progress(QUEST_BY_ID.q_bigpallet), [0,0,1]);
  st.setFlag('shift_hob');
  assert.ok(q.abandon('q_bigpallet'));
  assert.ok(q.accept('q_bigpallet'));
  assert.deepEqual(q.progress(QUEST_BY_ID.q_bigpallet), [1,0,1]);
  st.setFlag('shift_wedge');
  assert.ok(q.turnIn('q_bigpallet'));
  assert.equal(st.flag('shift_crack'), 2);
  assert.equal(st.flag('shift_relieved_big_pallet'), 1);
});

test('field steps remain repeatable, side jobs preserve a pinned route and scrap is counted at hand-in', () => {
  const { q, st } = harness();
  st.d.level = 3;
  st.d.quests.q_welcome = { state: 'done', prog: [1,1] };
  assert.ok(q.accept('q_411'));
  assert.ok(q.accept('b1_holes'));
  assert.ok(q.accept('q_salvage'));
  assert.equal(q.tracked, 'q_411');
  for (let i = 0; i < 3; i++) st.events.emit('flag', { key: 'fq:b1_holes:0' });
  assert.equal(q.status('b1_holes'), 'ready');
  st.addItem('scrap', 7);
  assert.equal(q.status('q_salvage'), 'ready');
  st.removeItem('scrap', 3);
  assert.equal(q.turnIn('q_salvage'), false);
  st.addItem('scrap', 2);
  assert.ok(q.turnIn('q_salvage'));
  assert.equal(st.count('scrap'), 4, 'Waste Not takes six plates and returns four for Forge I');
});

test('a level-up and nested saves publish the entire reward once, even on retry after quota failure', () => {
  const d = legacy('q_titan', [1]);
  delete d.inv.heartcrate;
  d.flags.titan_dead = 1;
  const { st, q } = harness(d);
  st.d.xp = st.xpNext - 1;
  st.events.on('levelUp', () => st.save());
  st.events.on('flag', ({key}) => {
    if (key === 'shift_party') st.setFlag('film_return', 2);
    st.save();
  });
  const store = globalThis.localStorage;
  const write = store.setItem.bind(store);
  const snapshots: any[] = [];
  store.setItem = (key, value) => {
    snapshots.push(JSON.parse(value));
    if (snapshots.length === 1) throw Error('quota');
    write(key, value);
  };
  assert.equal(q.turnIn('q_titan'), true);
  assert.equal(q.turnIn('q_titan'), false);
  assert.equal(snapshots.length, 1);
  assert.equal(State.load()!.quests.q_titan.state, 'active');
  st.update(7);
  assert.equal(snapshots.length, 2);
  for (const out of [...snapshots, State.load()!]) {
    assert.equal(out.level, 19);
    assert.equal(out.scrip, d.scrip + 5000);
    assert.equal(out.quests.q_titan.state, 'done');
    assert.equal(out.flags.shift_chapter, 13);
    assert.equal(out.flags.shift_party, 1);
    assert.equal(out.flags.film_return, 2);
    assert.equal(out.inv.shift_heart, 1);
  }
});

test('a contract level-up cannot write a claimed tier without its trophy', () => {
  const d = freshSave();
  d.kills.mite = 10;
  const {st, q} = harness(d);
  st.d.xp = st.xpNext - 1;
  st.events.on('levelUp', () => st.save());
  let writes = 0;
  st.onSave = () => {
    writes++;
    assert.deepEqual(st.d.trophies, ['c_mite']);
    assert.equal(st.d.contracts.c_mite, 1);
  };
  assert.ok(q.claim('c_mite'));
  assert.equal(q.claim('c_mite'), false);
  assert.equal(writes, 1);
});

test('partial saves recover lit beacons and a missing issued key on both schemas', () => {
  for (const v of [2, 3]) {
    const d = freshSave();
    d.v = v;
    d.quests.q_storm = { state: 'active', prog: [] };
    d.quests.q_vault = { state: 'active', prog: [0] };
    d.flags = { beacon_0: 1, beacon_2: 1, storm: 1 };
    const {st, q} = harness(d);
    assert.equal(st.count('vault_key'), 1);
    assert.equal(q.canAbandon('q_vault'), false);
    assert.deepEqual(q.progress(QUEST_BY_ID.q_storm), [2]);
    st.save();
    assert.equal(new State().count('vault_key'), 1);
    Object.assign(d.flags, { beacon_1: 1, beacon_3: 1, vault_open: 1 });
    const full = harness(d);
    assert.equal(full.q.status('q_storm'), 'ready');
    assert.equal(full.st.flag('storm'), 0);
    assert.equal(full.st.count('vault_key'), 0);
  }
});

test('legacy overtime survives accepting and handing in Cratefall while the offers wait for the card', () => {
  const d = legacy('q_gauntlet', [1], 'done');
  d.flags.gauntlet_clear = d.flags.titan_dead = d.kills.titan = 1;
  const {st, q} = harness(d);
  assert.ok(afterHours(st));
  assert.ok(q.accept('q_titan'));
  assert.ok(afterHours(new State()));
  assert.ok(q.turnIn('q_titan'));
  assert.ok(afterHours(new State()));
  assert.equal(st.flag('zone_card'), 0);
  d.quests.q_titan = {state: 'active', prog: [1]};
  assert.ok(afterHours(harness(d).st));
});

test('old optional jobs can pay in either order without delaying the crack or replaying rollcall', () => {
  for (const paid of [true, false]) {
    const d = legacy('q_bigpallet', [1], 'done');
    d.quests.q_storm = {state: paid ? 'done' : 'active', prog: [4]};
    d.kills.plumb_prime = 1;
    const {st, q} = harness(d);
    advanceCrack(st, 3);
    assert.equal(st.flag('shift_crack'), 2);
    assert.equal(q.turnIn('q_storm'), !paid);
    assert.equal(st.flag('shift_chapter'), 4);
    assert.ok(q.accept('q_prime'));
    st.setFlag('shift_lens');
    assert.ok(q.turnIn('q_prime'));
    assert.equal(st.flag('shift_chapter'), 6);
    assert.equal(st.flag('shift_crack'), 3);
    assert.equal(q.status('q_slag'), 'available');
  }
  const d = legacy('q_titan', [1], 'done');
  d.quests.q_gauntlet = {state: 'done', prog: [1]};
  d.flags.titan_dead = d.flags.zone_card = 1;
  const {st, q} = harness(d);
  assert.ok(q.accept('q_foreman'));
  assert.equal(st.flag('shift_rollcall'), 0);
  assert.equal(st.flag('shift_chapter'), 13);
});

test('legacy welders keep their payment without giving Slag’s wearable or stand-in early', () => {
  for (const paid of [true, false]) {
    const d = legacy('q_slag', [12,0], paid ? 'done' : 'active');
    d.kills.welder = 12;
    const {st,q} = harness(d);
    assert.equal(q.turnIn('q_slag'), !paid);
    restoreKeepsakes(st);
    assert.equal(st.flag('wear_slag_boss'), 0);
    assert.equal(st.flag('shift_relieved_slag_boss'), 0);
    st.addKill('slag_boss');
    st.events.emit('kill', {kind:'welder', id:'slag_boss', level:12, name:'Slag', variant:'elite'});
    assert.equal(st.flag('shift_relieved_slag_boss'), 1);
    st.save();
    const back = new State();
    restoreKeepsakes(back);
    assert.equal(back.flag('wear_slag_boss'), 1);
    assert.equal(q.turnIn('q_slag'), false);
  }
});

test('full and partial stacks exchange only excess quest items at their sale price', () => {
  for (const space of [0,1,2]) {
    const d = legacy('q_welcome', [5]);
    d.inv.kit = ITEMS.kit.stack - space;
    const {st,q} = harness(d);
    assert.ok(q.turnIn('q_welcome'));
    assert.equal(q.turnIn('q_welcome'), false);
    assert.equal(st.count('kit'), ITEMS.kit.stack);
    assert.equal(new State().d.scrip, d.scrip + QUEST_BY_ID.q_welcome.scrip + (2-space)*ITEMS.kit.value);
  }
});

test('the interrupted v3 level-up snapshot recovers the town and film without another payment', () => {
  const d = freshSave();
  d.scrip = 5025;
  d.quests.q_titan = {state: 'done', prog: [1]};
  d.flags = {shift_chapter: 12, shift_crack: 4, titan_dead: 1};
  const {st, q} = harness(d);
  assert.equal(q.turnIn('q_titan'), false);
  assert.equal(st.flag('shift_chapter'), 13);
  assert.equal(st.flag('shift_crack'), 5);
  assert.equal(st.flag('shift_party'), 1);
  assert.equal(st.flag('film_return'), 2);
  assert.equal(st.count('shift_heart'), 1);
  st.setFlag('shift_party', 0);
  st.setFlag('film_return', 1);
  st.setFlag('zone_card');
  st.save();
  const back = new State();
  assert.equal(back.flag('shift_party'), 0);
  assert.equal(back.flag('film_return'), 1);
  assert.equal(back.d.scrip, 5025);
});

test('Brask brings the first strongbox back once, with the same sale of surplus as the hall', () => {
  const original = freshSave();
  original.level = 20;
  original.flags.titan_dead = 1;
  original.flags.film_release = 1;
  original.quests.q_titan = {state:'ready',prog:[1]};
  for (const full of [false,true]) {
    const routes = [];
    for (const pickup of ['hall','desk','legacy']) {
      const d = structuredClone(original);
      if (pickup !== 'legacy') d.flags.titan_manifest = 1;
      if (full) for (const id of Object.keys(TITAN_BOX.parts)) d.inv[id] = ITEMS[id].stack;
      const { st } = harness(d);
      assert.equal(unclaimedBox(st),pickup!=='legacy');
      if (pickup==='hall') st.commitReward(()=>{ claimTitanBox(st); });
      // Reload after the movie or after opening the chest and leave it
      // to the job receipt to perform only what remains.
      const { st: next, q } = harness(State.load());
      const before = next.d.scrip;
      const receipts:string[]=[];
      assert.ok(q.turnIn('q_titan', line=>receipts.push(line)));
      assert.equal(q.turnIn('q_titan'),false);
      assert.equal(receipts.length,1);
      assert.ok(receipts[0].includes('+'+(next.d.scrip-before)+' scrip'));
      const final = new State();
      assert.equal(unclaimedBox(final),false);
      assert.equal(final.flag('titan_chest'),pickup==='legacy'?0:1);
      if (pickup!=='legacy') assert.equal(claimTitanBox(final),0);
      routes.push({cash:final.d.scrip,parts:final.d.inv});
    }
    assert.deepEqual(routes[0],routes[1]);
    assert.ok(routes[0].cash >= routes[2].cash+TITAN_BOX.scrip);
  }
});
