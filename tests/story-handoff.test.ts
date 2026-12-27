import test from 'node:test';
import assert from 'node:assert/strict';
import { installStorage } from './fake-storage';
import { MAIN_QUESTS, NPC_NAMES, QUEST_BY_ID } from '../src/data/quests';
import { OUTPOSTS } from '../src/data/outposts';
import { BASE_KEY, V2_KEY, freshSave, State } from '../src/systems/state';
import { Quests } from '../src/systems/quests';
import { LOAD_TEST, loadTestXp, workshops } from '../src/systems/load-test';
import { rivetTally, storyHandoff } from '../src/systems/shift-handoff';
import { navigation, pin } from '../src/systems/navigation';
import { talkPanel } from '../src/ui/panels/dialog';
import type { Game } from '../src/game';

const noop = () => {};
const dock = QUEST_BY_ID.q_docks;
const need = dock.objectives[0].n;

function character(chapter: number, level: number) {
  const d = freshSave();
  d.level = level;
  d.flags.shift_chapter = chapter;
  for (const id of MAIN_QUESTS.slice(0, chapter))
    d.quests[id] = { state: 'done', prog: QUEST_BY_ID[id].objectives.map(o => o.n) };
  return d;
}

function game(d: ReturnType<typeof freshSave>, jobs: any[] = []) {
  installStorage().setItem(d.v === 2 ? V2_KEY : BASE_KEY, JSON.stringify(d));
  const state = new State();
  const g = {
    state, npcName: (id: string) => NPC_NAMES[id]?.name ?? id,
    town: { npcs: [
      { id: 'quest1', x: -52, z: -3 }, { id: 'quest2', x: -30, z: -10 },
      ...OUTPOSTS.map(p => ({ id: p.giver, x: p.x + 1, z: p.z + 1 })),
    ] },
    interact: { add: noop, list: OUTPOSTS.map(p => ({ id: 'board_' + p.id, pos: { x: p.x - 1, z: p.z - 1 } })) },
    field: { boards: { jobs: () => jobs } }, terrain: { h: () => 0 }, player: { pos: {} },
    hud: { log: noop, toast: noop, banner: noop }, fx: { levelUp: noop }, hooks: {},
    sfx: noop, addSystem: noop,
  } as unknown as Game;
  g.quests = new Quests(g);
  return g;
}

test('Odell and Tally carry the handoff past the first gates and point to live work', () => {
  const before = game(character(2, QUEST_BY_ID.q_gatecrasher.level - 1));
  assert.match(storyHandoff(before, 'quest_b1')!.route!.label, /Odell/);
  assert.equal(storyHandoff(before, 'quest1')?.local?.id, 'q_salvage');
  const gate = game(character(3, dock.level - 1), [{ text: 'Scrap 10 mites', n: 10, prog: 10, paid: false }]);
  const directions = storyHandoff(gate, 'quest1')!;
  assert.match(directions.line, /white line/);
  assert.match(directions.route!.label, /Tallyline/);
  assert.match(directions.route!.detail, /Collect.*mites/);
  gate.state.d.level = dock.level;
  assert.equal(storyHandoff(gate, 'quest1')?.local, dock);
  gate.state.d.level = QUEST_BY_ID.q_bigpallet.level;
  assert.equal(storyHandoff(gate, 'quest1'), undefined);
});

test('Ines answers Hob even when every local job is locked, then offers her own assignment', () => {
  const d = character(4, QUEST_BY_ID.b2_union.level);
  d.quests.b2_freight = { state: 'done', prog: [1] };
  const g = game(d);
  assert.match(storyHandoff(g, 'quest1')!.route!.label, /Ines/);
  const h = storyHandoff(g, 'quest2')!;
  assert.match(h.line, /Hob.*forks.*bridge/);
  assert.match(h.route!.label, /Marlo/);
  assert.match(h.route!.detail, /Forklift Union.*Berth Nine/);
  assert.equal(storyHandoff(g, 'quest3'), undefined);
  g.state.d.level = QUEST_BY_ID.q_heights.level;
  assert.equal(storyHandoff(g, 'quest2')?.local?.id, 'q_heights');
  g.state.d.level = QUEST_BY_ID.q_prime.level;
  assert.match(storyHandoff(g, 'quest2')!.line, /bridge/);
  assert.equal(storyHandoff(g, 'quest2')!.route, undefined);
  assert.ok(g.quests.accept('q_prime'));
  assert.equal(storyHandoff(g, 'quest2'), undefined);
});

test('an inherited L5 hand-in offers the model before crane duty, then directs recovery', () => {
  const d = character(4, 5);
  d.flags.gate_g12 = 1;
  const g = game(d);
  const stop = () => storyHandoff(g, 'quest2')!;
  assert.doesNotMatch(stop().route!.label, /crane/i);
  g.state.setFlag(LOAD_TEST);
  assert.match(stop().route!.label, /crane/i);
  g.state.setFlag('haul_fault');
  assert.match(stop().route!.label, /offcuts/i);
  g.state.setFlag('haul_fault', 0);
  g.state.setFlag('haul_next', Math.ceil(g.state.d.playTime + 100));
  assert.doesNotMatch(stop().route!.label, /crane|offcuts/i);
  g.state.setFlag('haul_next',0);
  g.state.d.level = QUEST_BY_ID.q_heights.level;
  assert.equal(stop().local?.id,'q_heights');
  assert.equal(stop().route,undefined);
});

test('live story waits point at valid work without taking a job or changing the tracked route', () => {
  for (let i = 1; i < MAIN_QUESTS.length; i++) {
    const next = QUEST_BY_ID[MAIN_QUESTS[i]], prev = QUEST_BY_ID[MAIN_QUESTS[i - 1]];
    for (let l = prev.level; l < next.level; l++) {
      const g = game(character(i, l));
      const before = structuredClone(g.state.d);
      const h = storyHandoff(g, next.giver);
      assert.ok(h?.route || h?.local, next.id + ' at ' + l);
      assert.ok(h.line.length <= 104, next.id + ' greeting split into two beats');
      if (h.local) assert.equal(g.quests.status(h.local.id), 'available');
      assert.deepEqual(g.state.d, before);
      assert.equal(navigation(g).pin, null);
    }
  }
  assert.equal(storyHandoff(game(character(13, 20)), 'quest3'), undefined);
});

test('a dialogue waypoint is opt-in, resolves to the field NPC, then tracks the accepted job', () => {
  const g = game(character(4, QUEST_BY_ID.b2_freight.level + 1));
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener: noop, removeEventListener: noop } });
  const old = { x: 45, z: 6, label: 'My pin' };
  pin(g, old);
  let closed = 0;
  const opens: unknown[][] = [];
  const body = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  const host = { game: g, body, close: () => closed++, open: (...args: unknown[]) => opens.push(args) };
  const talk = () => {
    const p = talkPanel.make(host as any, { npc: 'quest2' });
    p.render();
    return p;
  };
  try {
    workshops.set(g, { centre:{x:0,y:0,z:0}, show:noop, close:noop });
    const first = talk();
    assert.match(body.innerHTML, /data-a="workshop".*Test the span/);
    assert.ok(body.innerHTML.includes('+' + loadTestXp(g.state) + ' XP'));
    first.act!('workshop','');
    assert.deepEqual(opens, [['talk', { npc:'quest2', workshop:true }, true]]);
    assert.equal(g.state.flag(LOAD_TEST), 0);
    assert.match(body.innerHTML, /data-a="route".*Mark Marlo/);
    assert.equal(navigation(g).pin, old);
    first.act!('route', '');
    first.dispose?.();
    const marker = navigation(g).pin!;
    assert.equal(marker.x, OUTPOSTS[1].x + 1);
    assert.equal(marker.z, OUTPOSTS[1].z + 1);
    assert.equal(g.quests.status('b2_freight'), 'available');
    assert.ok(g.quests.accept('b2_freight'));
    g.quests.track(null);
    g.state.setFlag(LOAD_TEST);
    const again = talk();
    assert.match(body.innerHTML, /Test the span again.*Replay · no reward/);
    assert.match(body.innerHTML, /Track Dead Freight/);
    again.act!('route', '');
    again.dispose?.();
    assert.equal(g.quests.tracked, 'b2_freight');
    assert.equal(navigation(g).pin, null);
    assert.equal(closed, 2);
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('Brask offers earned pay, unfinished field work or the next Cinder Gate job alongside the patrol', () => {
  const d = character(8, 11);
  const first = storyHandoff(game(d), 'quest3')!;
  assert.equal(first.local?.id, 'q_row');
  assert.equal(first.route?.detail, 'Hot Delivery · Cinder Gate');
  d.quests.b4_hot = { state: 'done', prog: [1] };
  assert.equal(storyHandoff(game(d), 'quest3')?.route?.detail, 'Cold Line · Cinder Gate');
  d.quests.b4_cold = { state: 'active', prog: [0] };
  assert.equal(storyHandoff(game(d), 'quest3')?.route?.to, 'b4_cold');
  const paid = storyHandoff(game(d, [{ text: 'Scrap ten', n: 10, prog: 10, paid: false }]), 'quest3')!;
  assert.equal(paid.route?.label, 'Mark Cinder Gate board');
  assert.equal(paid.local?.id, 'q_row');
  d.level = 12;
  d.quests.b4_cold = { state: 'done', prog: [1] };
  assert.equal(storyHandoff(game(d), 'quest3')?.route?.detail, 'End of Shift · Cinder Gate');
});

test('Rivet Row shows the same tally before acceptance, after reload and at Brask’s hand-in', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener: noop, removeEventListener: noop } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  });
  const d = character(8, 11);
  Object.assign(d, { field: { jobs: { prog: { '5:kind': 8 }, paid: {} } } });
  const body = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  let g = game(d);
  const visit = () => {
    const view = talkPanel.make({ game: g, body, close: noop } as any, { npc: 'quest3' });
    view.render();
    assert.equal(body.innerHTML.match(/data-v="q_row"/g)?.length, 1);
    return view;
  };
  const old = { x: 45, z: 6, label: 'My pin' };
  pin(g, old);
  const first = visit();
  assert.equal(navigation(g).pin, old);
  assert.match(body.innerHTML, /Hot Delivery · Cinder Gate.*8\/14 Riveters/);
  assert.equal(g.quests.status('q_row'), 'available');
  first.act!('route', '');
  first.dispose?.();
  assert.equal(navigation(g).pin?.x, OUTPOSTS[3].x + 1);
  assert.ok(g.quests.accept('q_row'));
  assert.equal(rivetTally(g).count, 8);
  g.state.d.level = 12;
  g = game(g.state.d);
  g.quests.track(null);
  pin(g, old);
  const active = visit();
  assert.match(body.innerHTML, /Track Rivet Row.*8\/14 Riveters.*Hot Delivery/);
  active.act!('track', 'q_row');
  active.dispose?.();
  assert.equal(g.quests.tracked, 'q_row');
  assert.equal(navigation(g).pin, null);
  for (let i = 0; i < 6; i++) g.state.events.emit('kill', { kind: 'riveter', variant: 'normal', level: 13, name: 'Riveter' });
  assert.equal(g.quests.status('q_row'), 'ready');
  const ready = visit();
  assert.match(body.innerHTML, /data-a="turnin" data-v="q_row".*14\/14 Riveters · Road clear/);
  ready.dispose?.();
  assert.ok(g.quests.turnIn('q_row'));
  assert.match(storyHandoff(g, 'quest3')!.line, /First wagon through/);
  assert.equal(storyHandoff(g, 'quest3')!.local, undefined);
  g.state.d.level = 13;
  assert.match(storyHandoff(g, 'quest3')!.line, /west gate/);
  assert.equal(g.quests.status('q_reliable'), 'available');

  // An unpaid patrol must never displace the next story beat.
  g = game(character(8, 13));
  const skipped = visit();
  assert.match(body.innerHTML, /data-a="offer" data-v="q_reliable".*data-a="offer" data-v="q_row"/);
  skipped.dispose?.();
});

test('Dock Work recognises the board’s ten Jacks and still needs one explicit hand-in', () => {
  const d = character(3, dock.level);
  d.kills.pallet = 10;
  const g = game(d), q = g.quests;
  const { scrip, xp, inv } = structuredClone(g.state.d);
  assert.ok(q.accept(dock.id));
  assert.equal(q.status(dock.id), 'ready');
  assert.match(storyHandoff(g,'quest1')!.line, /eight Jacks/);
  assert.deepEqual(q.progress(dock), [need]);
  assert.equal(g.state.d.scrip, scrip);
  assert.equal(g.state.d.xp, xp);
  assert.ok(q.turnIn(dock.id));
  assert.equal(q.turnIn(dock.id), false);
  assert.equal(q.accept(dock.id), false);
  const loaded = game(g.state.d);
  assert.equal(loaded.quests.turnIn(dock.id), false);
  assert.equal(loaded.state.d.scrip, scrip + dock.scrip);
  assert.equal(loaded.state.d.xp, xp + dock.xp);
  assert.deepEqual(loaded.state.d.inv, inv);
});

test('Dock Work counts overlapping records once, including interrupted and legacy attempts', () => {
  for (const v of [2, freshSave().v]) {
    const d = character(3, dock.level);
    d.v = v;
    d.kills.pallet = 3;
    d.kills.big_pallet = 1;
    d.quests.q_docks = { state: 'active', prog: [2] };
    const field = { [v === 2 ? 'daily' : 'jobs']: { prog: { '2:kind': 4 }, paid: {} } };
    Object.assign(d, { field });
    let g = game(d);
    assert.deepEqual(g.quests.progress(dock), [4]);
    for (let n = 5; n <= need; n++) {
      g.state.addKill('pallet');
      g.state.events.emit('kill', { kind: 'pallet', variant: 'normal', level: 4, name: 'Pallet Jack' });
      g = game(g.state.d);
      assert.deepEqual(g.quests.progress(dock), [n]);
    }
    assert.equal(g.quests.status(dock.id), 'ready');
    assert.deepEqual(game(g.state.d).quests.progress(dock), [need]);
  }
});

test('a board-only receipt survives a missing kill log, and unrelated hunts still start at zero', () => {
  for (const records of [{ prog: { '2:kind': 6 } }, { paid: { '2:kind': 1 } }]) {
    const d = character(4, QUEST_BY_ID.q_heights.level);
    d.kills.drone = 12;
    Object.assign(d, { field: { jobs: records } });
    const g = game(d);
    assert.ok(g.quests.accept(dock.id));
    assert.deepEqual(g.quests.progress(dock), [records.paid ? need : 6]);
    assert.ok(g.quests.accept('q_heights'));
    assert.deepEqual(g.quests.progress(QUEST_BY_ID.q_heights), [0]);
  }
});
