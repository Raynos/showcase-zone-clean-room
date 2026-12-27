import test from 'node:test';
import assert from 'node:assert/strict';
import { installStorage } from './fake-storage';
import { MAIN_QUESTS, NPC_NAMES, QUEST_BY_ID } from '../src/data/quests';
import { OUTPOSTS } from '../src/data/outposts';
import { BASE_KEY, V2_KEY, freshSave, State } from '../src/systems/state';
import { Quests, rangePlan } from '../src/systems/quests';
import { BELL_DRILL, BELL_TARGET, BELL_XP } from '../src/data/range';
import { LOAD_TEST, loadTestXp, workshops } from '../src/systems/load-test';
import { pendingContract, readyPay, rivetTally, storyHandoff } from '../src/systems/shift-handoff';
import { mobKillXp, xpToNext } from '../src/data/balance';
import { ENEMIES } from '../src/data/enemies';
import { jobHint, questsPanel, unlockGap } from '../src/ui/panels/quests';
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

test('two hand-ins, the first mite contract, salvage and range training earn the south road even with reduced mite credit', () => {
  const g = game(character(2, 2));
  const d = g.state.d, q = QUEST_BY_ID;
  const mite = mobKillXp({level: 1, kindHp: ENEMIES.mite.hp, variant: 'normal', boss: false, xpMul: 1}, 2);
  d.xp = q.q_welcome.xp + q.q_411.xp - xpToNext(1) + 10 * mite;
  d.kills.mite = 10;
  assert.equal(g.quests.status('q_gatecrasher'), 'low');
  assert.ok(g.quests.claim('c_mite'));
  g.state.addItem('scrap', 6);
  assert.ok(g.quests.accept('q_salvage'));
  assert.ok(g.quests.turnIn('q_salvage'));
  assert.equal(unlockGap(g, q.q_gatecrasher), '350');
  assert.ok(g.quests.accept('q_range'));
  d.quests.q_range.prog = [1,3];
  assert.ok(g.quests.turnIn('q_range'));
  assert.equal(d.level, 3);
  assert.equal(g.quests.status('q_gatecrasher'), 'available');
  assert.equal(readyPay(g), undefined);
  const after = game(d);
  assert.equal(after.quests.turnIn('q_range'), false);
  assert.equal(after.quests.claim('c_mite'), false);
  assert.ok(after.state.ownsWeapon('trainer_bow'));
  assert.equal(after.state.d.xp, d.xp);
});

test('Odell offers unclaimed pay and the exact level gap without auto-claiming, switching quests or marking a stale destination', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener: noop, removeEventListener: noop } });
  t.after(() => { if (original) Object.defineProperty(globalThis, 'window', original); else Reflect.deleteProperty(globalThis, 'window'); });
  const g = game(character(2, 2)), d = g.state.d;
  d.kills.mite = 10;
  d.xp = 500;
  d.inv.scrap = 5;
  d.quests.b1_holes = { state: 'active', prog: [0] };
  d.track = 'b1_holes';
  assert.equal(readyPay(g), undefined, 'no board in the world');
  g.interact.list.push({id:'contract_board', pos:{x:-32,z:1}} as any);
  assert.deepEqual(pendingContract(g), {id:'c_mite',name:'Pest Control',xp:40,tab:'hunts'});
  assert.equal(readyPay(g, 'quest_b1'), undefined);
  const body = {innerHTML:'',querySelector:()=>null,querySelectorAll:()=>[]};
  let closed = 0;
  const v = talkPanel.make({game:g,body,close:()=>closed++} as any, {npc:'quest1'});
  v.render();
  assert.match(body.innerHTML, /Mark Contract Board/);
  assert.match(body.innerHTML, /40 XP to level 3/);
  assert.match(body.innerHTML, /5\/6 plates/);
  assert.match(body.innerHTML, /Trainer Bow · \+360 XP/);
  assert.equal(navigation(g).pin, null);
  v.act!('mark-pay','c_mite');
  assert.equal(closed,1);
  assert.deepEqual(navigation(g).pin, {x:-32,z:1,label:'Contract Board'});
  assert.equal(d.xp,500);
  assert.equal(d.track,'b1_holes');
  assert.ok(g.quests.claim('c_mite'));
  pin(g,null);
  v.act!('mark-pay','c_mite');
  assert.equal(closed,1);
  assert.equal(navigation(g).pin,null);
  assert.doesNotMatch(body.innerHTML,/Mark Contract Board/);
  assert.equal(d.level,3);
  v.dispose?.();
});

test('Tally can direct Rook to her own paid job, and never offers a repeat', () => {
  const job = { key: '1:kind', n: 10, prog: 10, paid: false, text: 'Mites', xp: 60 };
  const g = game(character(2,2), [job]);
  assert.equal(readyPay(g,'quest_b1')?.to.label, 'Tallyline Post board');
  assert.equal(readyPay(g,'quest_b1')?.key, job.key);
  assert.equal(readyPay(g,'quest1'), undefined);
  job.paid = true;
  assert.equal(readyPay(g,'quest_b1'), undefined);
  assert.equal(readyPay(g), undefined);
});

test('Odell and Tally carry the handoff past the first gates and point to live work', () => {
  const before = game(character(2, QUEST_BY_ID.q_gatecrasher.level - 1));
  assert.match(storyHandoff(before, 'quest_b1')!.route!.label, /Odell/);
  assert.equal(storyHandoff(before, 'quest1')?.local?.id, 'q_range');
  before.state.d.inv.scrap = 6;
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

test('the range can cover all 453 missing points in one trip, with both payments kept separate', () => {
  const g = game(character(2, 2)), d = g.state.d;
  d.xp = xpToNext(2) - 453;
  d.inv.scrap = 1;
  const next = storyHandoff(g,'quest1')!;
  assert.equal(next.local?.id,'q_range');
  assert.match(next.line,/bell/);
  assert.equal(g.quests.tracked,null);
  assert.equal(g.quests.accept('q_range'),true);
  assert.match(jobHint(g,QUEST_BY_ID.q_range),/last 93 XP/);
  const body={innerHTML:'',scrollTop:0};
  let closed=0;
  const panel=questsPanel.make({game:g,body,setTabs:noop,close:()=>closed++} as any,{});
  panel.render();
  assert.match(body.innerHTML,/Bow \+360 · Roll drill \+180 XP/);
  assert.doesNotMatch(body.innerHTML,/Mark giver|Mark drill/);
  panel.act!('mark-drill','');
  assert.equal(closed,0);
  d.quests.q_range.prog = [1,2];
  let detail!: string | (()=>string);
  const read = () => typeof detail === 'string' ? detail : detail();
  g.hud.toast = (_name,_kind,sub) => { detail = sub!; };
  g.state.events.emit('kill',{kind:'dummy', variant:'normal', level:2, name:'Training Dummy'});
  assert.match(read(),/93 XP to go.*Roll drill here \+180 XP/);
  assert.equal(g.quests.status('q_range'),'ready');
  panel.render();
  assert.match(body.innerHTML,/Bow \+360 · Roll drill \+180 XP/);
  assert.match(body.innerHTML,/Mark drill/);
  assert.equal(navigation(g).pin,null);
  panel.act!('mark-drill','');
  assert.equal(closed,1);
  assert.equal(navigation(g).pin,BELL_TARGET);
  assert.equal(g.quests.tracked,'q_range');
  pin(g,null);
  assert.equal(d.xp,xpToNext(2)-453);
  g.state.setFlag(BELL_DRILL);
  g.state.addXp(BELL_XP);
  assert.equal(read(),'Collect the Trainer Bow from Odell');
  panel.act!('mark-drill','');
  assert.equal(closed,1,'the stale marker cannot be reused');
  assert.doesNotMatch(body.innerHTML,/Mark drill/);
  assert.equal(navigation(g).pin,null);
  assert.equal(d.level,2);
  assert.equal(g.quests.turnIn('q_range'),true);
  assert.equal(d.level,3);
  assert.equal(g.quests.status('q_gatecrasher'),'available');
  assert.equal(rangePlan(g),undefined);
});

test('a paid bell, inventory, active work and an earlier payment change the advice', () => {
  const g = game(character(2,2)), d = g.state.d;
  const lead=()=>storyHandoff(g,'quest1')!;
  d.xp=0;
  assert.equal(rangePlan(g)!.short,180);
  g.state.setFlag(BELL_DRILL);
  assert.equal(rangePlan(g),undefined);
  assert.equal(lead().local!.id,'q_salvage');
  d.xp=180;
  assert.equal(rangePlan(g)!.short,0);
  assert.equal(lead().local!.id,'q_range');
  assert.doesNotMatch(lead().line,/bell/);
  d.inv.scrap=6;
  assert.equal(lead().local!.id,'q_salvage');
  d.inv.scrap=3;
  assert.equal(g.quests.accept('q_salvage'),true);
  assert.equal(lead().route?.to,'q_salvage');
  d.inv.scrap=6;
  assert.equal(lead().local!.id,'q_salvage');
  assert.equal(g.quests.tracked,'q_salvage');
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

test('Tally prices the south gate before the return trip and remembers the nest survey', () => {
  const d = character(2, 2);
  d.xp = xpToNext(2) - 453;
  const g = game(d);
  const lead = () => storyHandoff(g, 'quest_b1')!;
  const offer = lead();
  assert.equal(offer.route!.detail, '453 XP to level 3 · South gate');
  assert.equal(offer.local?.id, 'b1_holes');
  assert.ok(offer.detail?.includes('+' + g.state.rewardXp(QUEST_BY_ID.b1_holes.xp)));
  assert.equal(g.quests.tracked, null);
  assert.equal(g.quests.accept('b1_holes'), true);
  assert.equal(lead().local!.id, 'b1_holes');
  assert.equal(g.quests.tracked, 'b1_holes');
  const progress = g.state.d.quests.b1_holes!;
  progress.prog[0] = 3;
  assert.match(lead().line, /pay you/);
  progress.state = 'done';
  assert.equal(lead().local, undefined);
  assert.equal(lead().route!.detail, '453 XP to level 3 · South gate');
  g.state.d.level = 3;
  assert.equal(lead().route!.detail, 'Report to Brasswick');
  assert.equal(lead().local, undefined);
});

test('Odell offers the bell only if a first clear would finish level three and pay is not waiting', () => {
  const g = game(character(2, 2)), d = g.state.d;
  const route = () => storyHandoff(g, 'quest1')?.route;
  d.xp = xpToNext(2) - 93;
  d.quests.q_range = {state:'active',prog:[1,2]};
  const subtitles: string[] = [];
  g.hud.toast = (_name,_kind,sub) => { subtitles.push(typeof sub === 'function' ? sub() : sub!); };
  g.state.events.emit('kill',{ kind:'dummy', variant:'normal', level:2, name:'Training Dummy' });
  assert.equal(g.quests.status('q_range'),'ready');
  assert.match(subtitles.at(-1)!,/Bow at Odell.*Optional roll drill here \+180 XP/);
  assert.notEqual(route()?.label, 'Mark the roll drill');
  d.quests.q_range.state='done';
  assert.deepEqual(route(),{label:'Mark the roll drill',detail:'Weapon Range · +180 XP',to:{x:-56,z:-70.5,label:'Roll drill'}});
  assert.equal(navigation(g).pin, null, 'Odell asks before changing the route');
  assert.equal(storyHandoff(g,'quest1')?.local?.id, 'q_salvage');
  d.xp = xpToNext(2) - 181;
  assert.notEqual(route()?.label, 'Mark the roll drill');
  d.xp++;
  assert.equal(route()?.label, 'Mark the roll drill');
  d.quests.q_salvage={state:'active',prog:[0]}; d.inv.scrap=6;
  assert.notEqual(route()?.label, 'Mark the roll drill');
  d.quests.q_salvage.state='done';
  assert.equal(route()?.label, 'Mark the roll drill');
  g.state.setFlag('range_bell');
  assert.notEqual(route()?.label, 'Mark the roll drill');
});

test('choose a hand-in that reaches Big Pallet before a smaller contract, without spending either', () => {
  const g = game(character(3, 4)), d = g.state.d;
  d.quests.q_docks = { state:'active', prog:[8] };
  d.quests.b2_freight = { state:'active', prog:[1] };
  d.xp = xpToNext(4) - 800;
  d.kills.mite = 10;
  d.track = 'b2_freight';
  g.interact.list.push({id:'contract_board',pos:{x:-32,z:1}} as any);
  Object.assign(g.player.pos, {x:61, z:114});
  const body = {innerHTML:'', scrollTop:0};
  let closed = 0;
  const v = questsPanel.make({game:g, body, close:()=>closed++,setTabs:noop} as any,{});
  v.render();
  assert.match(body.innerHTML,/Level 5 on collection · Dock Work · \+1,030 XP/);
  assert.match(body.innerHTML,/data-a="mark-pay" data-v="q_docks"/);
  v.act!('mark-pay','q_docks');
  assert.equal(navigation(g).pin?.label,g.npcName('quest1'));
  assert.equal(closed,1);
  assert.equal(d.track,'b2_freight');
  assert.equal(g.quests.status('q_docks'),'ready');
  assert.equal(d.xp,xpToNext(4)-800);
  pin(g,null);
  d.xp = xpToNext(4) - 100;
  v.act!('mark-pay','q_docks');
  assert.equal(closed,1,'old button cannot displace the nearer eligible stop');
  assert.equal(navigation(g).pin,null);
  assert.match(body.innerHTML,/Dead Freight · \+270 XP/);
  v.act!('mark-pay','b2_freight');
  assert.equal(navigation(g).pin?.label,g.npcName('quest_b2'));
  v.dispose?.();
});
