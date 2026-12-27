import test from 'node:test';
import { getEventListeners } from 'node:events';
import assert from 'node:assert/strict';
import { Quests } from '../src/systems/quests';
import { State } from '../src/systems/state';
import { QUEST_BY_ID } from '../src/data/quests';
import { MAX_LEVEL } from '../src/data/balance';
import { ITEMS } from '../src/data/items';
import { OUTPOSTS } from '../src/data/outposts';
import { Notices } from '../src/ui/notices';
import { talkPanel } from '../src/ui/panels/dialog';
import { shopPanel, tinkerPanel } from '../src/ui/panels/shop';
import { installStorage } from './fake-storage';

function fixture() {
  installStorage();
  const noop = () => {};
  const log: string[] = [], points: Array<string | null> = [];
  const state = new State();
  Object.assign(state.d, { level: 5, scrip: 3000, inv: { scrap: 40 }, quests: { q_welcome: { state: 'done', prog: [1, 1] } } });
  const hud = {
    ctx: 'explore', away: false, laneKick: noop, pointAt: (at: string | null) => points.push(at),
    log: (s: string) => log.push(s), chatApi: { recent: () => log },
    toast: (...args: Parameters<Notices['toast']>) => lane.toast(...args),
    banner: (title: string, sub: string, cls: string) => lane.banner(title, sub, cls),
  };
  const g: any = {
    hud, state, started: true, hooks: {}, cameraRig: {}, panels: {}, zoneName: 'Brasswick', player: { pos: {} },
    interact: { add: noop }, terrain: { h: () => 0 }, npcName: () => 'Yardmaster Odell',
    sfx: noop, fx: { levelUp: noop }, addSystem: noop,
  };
  const quests = g.quests = new Quests(g);
  const sub = { textContent: '' };
  const el = { classList: { add: noop, remove: noop, toggle: noop }, children: [{ lastElementChild: {} }, sub, {}], hidden: false };
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => el } });
  let lane: Notices;
  try { lane = new Notices(g, hud as any); }
  finally { if (old) Object.defineProperty(globalThis, 'document', old); else Reflect.deleteProperty(globalThis, 'document'); }

  const host: any = { game: g, body: { addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [] }, setTabs: noop, confirm: async () => true };
  const panel = (current: string | null) => {
    g.panels = { current, isOpen: !!current };
    lane.update(.016);
  };
  function run(seconds: number) {
    const seen = new Set<string>();
    for (let i = 0; i < seconds * 20; i++) {
      lane.update(.05);
      if (lane.lit && !el.hidden) seen.add(lane.state.on);
      assert.ok(lane.state.waiting <= 4);
    }
    return [...seen];
  }
  return { lane, hud, g, quests, state, sub, log, points, host, panel, run };
}

test('Waste Not collected in the same talk retires the return instruction, live or waiting', () => {
  for (const live of [false, true]) {
    const { lane, quests, panel, run, log } = fixture();
    panel('talk');
    assert.ok(quests.accept('q_salvage'));
    if (live) {
      panel(null);
      assert.equal(lane.state.on, 'Waste Not');
      panel('talk');
    }
    assert.ok(quests.turnIn('q_salvage'));
    assert.equal(log.filter(t => t.startsWith('Quest complete: Waste Not')).length, 1);
    assert.deepEqual(run(2), []);
    panel(null);
    assert.equal(lane.state.on, 'QUEST COMPLETE');
    assert.deepEqual(run(6), ['QUEST COMPLETE']);
    assert.equal(log.filter(t => /quest complete/i.test(t)).length, 1);
  }
});

test('ready prompts require the stock, and a finished objective replaces the count', () => {
  const { state, quests, panel, run, lane, sub } = fixture();
  panel('talk');
  quests.accept('q_salvage');
  state.removeItem('scrap', 40);
  panel(null);
  assert.deepEqual(run(3), []);
  state.d.quests.q_docks = { state: 'active', prog: [7] };
  state.events.emit('kill', { kind: 'pallet', name: 'Jack', variant: 'normal', level: 4 });
  lane.update(.016);
  assert.equal(lane.state.on, 'Dock Work');
  assert.match(sub.textContent, /return to Yardmaster Odell/);
  assert.equal(lane.state.waiting, 0);
});

test('on leaving Odell, the hand-in comes before ambient news, a new job and the level it earned', () => {
  const { lane, state, quests, panel, run, sub } = fixture();
  state.d.quests.q_gatecrasher = { state: 'done', prog: [1] };
  state.d.quests.q_docks = { state: 'active', prog: [8] };
  panel('talk');
  lane.banner('CRATEFALL', 'Gold drop', 'lz-crate');
  assert.ok(quests.turnIn('q_docks'));
  lane.banner('LEVEL 5', 'Third skill open', 'level');
  assert.ok(quests.accept('q_bigpallet'));
  assert.deepEqual(run(20), []);
  panel(null);
  assert.equal(lane.state.on, 'QUEST COMPLETE');
  assert.match(sub.textContent, /Dock Work/);
  assert.ok(run(8).includes('LEVEL 5'));
});

test('Pim logs each fitted tier with cost and result, shows one summary and leaves it behind at travel', () => {
  const { lane, g, host, panel, run, log, sub } = fixture();
  lane.banner(g.zoneName, 'Town · Safe');
  lane.update(.016);
  assert.equal(lane.state.on, g.zoneName);
  panel('tinker');
  const pim = tinkerPanel.make(host, {});
  for (const id of ['forge', 'forge', 'armor']) {
    pim.act!('buy', id, {} as HTMLElement);
    assert.deepEqual(run(5), []);
  }
  assert.equal(log.length, 3);
  assert.match(log[1], /Forge Tier 2 fitted.*attack.*360 scrip.*8 Scrap Plating/);
  assert.match(log[2], /Plate Lining 1 fitted.*max HP/);
  assert.equal(lane.state.waiting, 1);
  panel('talk');
  panel(null);
  assert.match(lane.state.on, /3 upgrades/i);
  assert.match(sub.textContent, /ATK.*HP/i);
  assert.equal(lane.state.waiting, 0);
  g.travelling = true;
  lane.update(.016);
  g.zoneName = 'Pallet Docks'; g.travelling = false;
  lane.toast('Berth Nine', 'good', 'Signal post');
  assert.deepEqual(run(6), ['Berth Nine']);
  assert.equal(log.filter(t => t.includes('fitted')).length, 3);
});

test('the finale keeps one accurate receipt after the scene, including a legacy surplus sale', () => {
  for (const legacy of [false, true]) {
    const { g, state, lane, panel, quests, run, log, sub } = fixture();
    const d = state.d, start = d.scrip, q = QUEST_BY_ID.q_titan;
    d.quests.q_titan = { state: 'active', prog: [1] };
    d.level = legacy ? MAX_LEVEL : q.level;
    Object.assign(state, { xpBoost: 2 });
    if (legacy) { d.flags.shift_legacy_core = 1; d.inv.heartcrate = 1; }
    panel('talk');
    assert.equal(quests.turnIn('q_titan'), true);
    assert.equal(quests.turnIn('q_titan'), false);
    g.cameraRig.cine = {};
    panel(null);
    assert.deepEqual(run(15), []);
    g.cameraRig.cine = null;
    lane.update(.016);
    const paid = q.scrip + (legacy ? ITEMS.heartcrate.value : 0);
    assert.equal(d.scrip - start, paid);
    assert.equal(sub.textContent, `${q.name} · ${legacy ? '' : '+' + q.xp * 2 + ' XP · '}+${paid} scrip`);
    assert.deepEqual(run(1), ['QUEST COMPLETE']);
    panel('ending');
    assert.deepEqual(run(10), []);
    panel(null);
    assert.deepEqual(run(5), []);
    assert.equal(log.filter(t => /quest complete/i.test(t)).length, 1);
  }
});

test('all six field keepers and Voss offer a direct repair-kit purchase through the conversation', async () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: new EventTarget() });
  try {
    for (const npc of [...OUTPOSTS.map(o => o.vendor), 'weapons']) {
      const { host, panel, state } = fixture();
      const wallet = state.d.scrip;
      panel('talk');
      let shopArgs: any;
      host.open = (id: string, arg: unknown, push: boolean) => {
        assert.equal(id, 'shop');
        assert.equal(push, true, 'back from the stall returns to its keeper');
        shopArgs = arg;
      };
      const talk = talkPanel.make(host, { npc, line: 'Kits and bolts.' });
      talk.render();
      const html = host.body.innerHTML;
      assert.ok(html.includes('data-a="supplies"'), npc);
      assert.match(html, /12 [Ss]crip.*0 in pack/);
      assert.equal(html.includes('Browse weapons'), npc === 'weapons');
      talk.act!('supplies', '', {} as HTMLElement);
      talk.dispose?.();
      assert.deepEqual(shopArgs, { from: npc, tab: 'supplies' });
      panel('shop');
      let title = '';
      host.setTitle = (s: string) => { title = s; };
      const shop = shopPanel.make(host, shopArgs);
      shop.render();
      const post = OUTPOSTS.find(o => o.vendor === npc);
      if (post) assert.equal(title, post.short + ' Supplies');
      assert.ok(host.body.innerHTML.includes('Repair Kit'));
      assert.equal(state.d.scrip, wallet);
      shop.act!('supply', 'kit', {} as HTMLElement);
      await Promise.resolve();
      assert.equal(state.count('kit'), 1);
      assert.equal(state.d.scrip, wallet - 12);
      shop.dispose?.();
      if (post) {
        const again = talkPanel.make(host, { npc, resumed: true });
        again.render();
        assert.match(host.body.innerHTML, /1 in pack/);
        assert.ok(host.body.innerHTML.includes('Sell salvage'));
        again.act!('sell', '', {} as HTMLElement);
        assert.deepEqual(shopArgs, { from: npc, tab: 'sell' });
        again.dispose?.();
      }
      assert.equal(getEventListeners(window, 'keydown').length, 0, 'no counter shortcut stays active after leaving');
    }
  } finally {
    if (old) Object.defineProperty(globalThis, 'window', old);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('identical supply transactions retain both receipts even when the summary never gets the lane', async () => {
  const { host, panel, lane, run, log, g } = fixture();
  panel('shop');
  const shop = shopPanel.make(host, { tab: 'supplies' });
  for (let i = 0; i < 2; i++) {
    shop.act!('supply', 'kit', {} as HTMLElement);
    await Promise.resolve();
  }
  assert.deepEqual(log, ['1 × Repair Kit · −12 Scrip', '1 × Repair Kit · −12 Scrip']);
  assert.equal(lane.state.waiting, 1);
  panel('map');
  g.travelling = true; panel(null);
  g.travelling = false;
  assert.deepEqual(run(5), []);
  assert.equal(log.length, 2);
});

test('a queued danger takes the first free frame, then restores the interrupted headline', () => {
  const { lane, panel, run, hud } = fixture();
  lane.banner('LEVEL 3', 'Third skill open', 'level');
  lane.update(.016);
  for (const name of ['talk', 'char', 'shop']) {
    panel(name);
    assert.equal(lane.el.hidden, true);
    assert.deepEqual(run(10), []);
    assert.equal(lane.state.on, 'LEVEL 3');
  }
  lane.toast('Blade', 'loot', 'New weapon');
  lane.toast('Bounty paid', 'quest', '+45 scrip');
  lane.banner('CRATEFALL', 'Gold drop', 'lz-crate');
  lane.banner('NEW BEST', 'Hoverboard Park', 'level');
  lane.banner('RAM', 'Roll away', 'danger');
  hud.ctx = 'fight';
  panel(null);
  assert.equal(lane.state.on, 'RAM');
  assert.deepEqual(run(3), ['RAM']);
  hud.ctx = 'explore';
  assert.ok(run(10).includes('LEVEL 3'));
});

test('a timed bell lesson clears the hint and holds pending pay until the result ends', () => {
  const { lane, g, run } = fixture();
  const hint = {title:'Bounties',text:'Open the board',at:'menu',secs:6};
  assert.ok(lane.tip(hint));
  g.hud.drillAction='wait';
  lane.toast('Shift paid','quest','+45 scrip');
  assert.deepEqual(run(1.4),[]);
  assert.equal(lane.tipOn,false);
  g.hud.drillAction='dodge';
  assert.equal(lane.tip(hint),false);
  assert.deepEqual(run(.4),[]);
  g.hud.drillAction='hit';
  assert.deepEqual(run(3),[]);
  g.hud.drillAction='result';
  assert.deepEqual(run(2),[]);
  g.hud.drillAction=null;
  assert.ok(run(1).includes('Shift paid'));
});

test('time behind a tip counts against ordinary news, and the log keeps the detail', () => {
  const { lane, run, log, points } = fixture();
  assert.ok(lane.tip({ title: 'Fighting', text: 'Click to attack', at: 'attack', secs: 14 }));
  lane.toast('Spare kit', 'loot', '+1 kit');
  assert.deepEqual(run(18), ['Fighting']);
  assert.deepEqual(log, ['Spare kit · +1 kit']);
  assert.deepEqual(points, ['attack', null]);
});

test('an inline hand-in pays once, before the next offer, with no repeat after its scene', () => {
  const { state, g, quests, lane, log, panel, run, host } = fixture();
  state.d.quests.q_gatecrasher = { state: 'done', prog: [1] };
  state.d.quests.q_docks = { state: 'active', prog: [8] };
  const wallet = state.d.scrip;
  panel('talk');
  const old = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: new EventTarget() });
  try {
    const talk = talkPanel.make(host, { npc: 'quest1' });
    const act = (a: string, id: string) => talk.act!(a, id, {} as HTMLElement);
    act('turnin', 'q_docks');
    act('complete', 'q_docks');
    const paid = state.d.scrip - wallet;
    assert.equal(paid, QUEST_BY_ID.q_docks.scrip);
    assert.ok(host.body.innerHTML.includes(`Paid · +${QUEST_BY_ID.q_docks.xp} XP · +${paid} scrip`));
    assert.ok(host.body.innerHTML.includes('Big Pallet'));
    act('offer', 'q_bigpallet');
    assert.doesNotMatch(host.body.innerHTML, /Paid ·/);
    talk.dispose?.();
  } finally {
    if (old) Object.defineProperty(globalThis, 'window', old); else Reflect.deleteProperty(globalThis, 'window');
  }
  assert.equal(quests.turnIn('q_docks'), false);
  assert.ok(quests.accept('q_bigpallet'));
  g.cameraRig.cine = {};
  panel(null);
  assert.equal(lane.el.hidden, true);
  assert.deepEqual(run(8), []);
  g.cameraRig.cine = null;
  assert.deepEqual(run(6), ['Big Pallet']);
  assert.equal(log.filter(t => t.includes('Dock Work')).length, 1);
});

test('a supply burst reports total quantity and charge once, even if one confirmation buys several', async () => {
  const { host, lane, panel, sub, run, log } = fixture();
  panel('shop');
  const shop = shopPanel.make(host, { tab: 'supplies' });
  const act = (a: string) => shop.act!(a, 'kit', {} as HTMLElement);
  act('supply-plus'); act('supply');
  await Promise.resolve();
  act('supply');
  await Promise.resolve();
  panel(null);
  assert.equal(lane.state.on, '3 × Repair Kit');
  assert.equal(sub.textContent, '−36 Scrip');
  assert.deepEqual(run(5), ['3 × Repair Kit']);
  assert.deepEqual(log, ['2 × Repair Kit · −24 Scrip', '1 × Repair Kit · −12 Scrip']);
});

test('combat takes danger immediately, logs loot and restores a tappable reward only in calm', () => {
  const { lane, hud, run, log, panel } = fixture();
  let taps = 0;
  lane.moment({ title: 'Set complete', sub: 'East Gate', feed: 'Set paid', tap: () => taps++ });
  lane.update(.016);
  panel('char');
  lane.tapped();
  assert.equal(taps, 0);
  panel(null);
  hud.ctx = 'fight';
  lane.banner('RAM', 'Roll', 'danger');
  assert.equal(lane.state.on, 'RAM');
  lane.toast('Brass Cog', 'loot', '+1 cog');
  lane.banner('OVERHEAT', 'Back away', 'danger');
  assert.equal(lane.state.on, 'OVERHEAT');
  assert.deepEqual(run(4), ['OVERHEAT']);
  assert.ok(log.includes('Brass Cog · +1 cog'));
  hud.ctx = 'explore';
  lane.update(.016);
  assert.equal(lane.state.on, 'Set complete');
  lane.tapped(); lane.tapped();
  assert.equal(taps, 1);
  assert.equal(log.filter(t => t === 'Set paid').length, 1);
});

test('standalone choices hold live and incoming headlines, with or without a parent panel', () => {
  const { lane, run, g } = fixture();
  lane.banner('LEVEL 5', 'Third skill open', 'level');
  lane.update(.016);
  g.panels.modalOpen = true;
  lane.banner('NEW BEST', 'Hoverboard Park', 'level');
  assert.deepEqual(run(20), []);
  assert.equal(lane.el.hidden, true);
  assert.equal(lane.state.waiting, 1);
  g.panels.modalOpen = false;
  assert.deepEqual(run(7), ['LEVEL 5', 'NEW BEST']);
});

test('a long talk and earlier headlines do not consume first-time directions', () => {
  const { lane, panel, run, log } = fixture();
  panel('talk');
  lane.banner('LEVEL 5', 'Third skill open', 'level');
  lane.banner('NEW BEST', 'Hoverboard Park', 'level');
  lane.toast('Whistle learned', 'good', 'Call Biscuit anywhere outdoors');
  lane.toast('Count from a distance', 'quest', 'Follow the marker to a lookout');
  assert.deepEqual(run(25), []);
  panel(null);
  const shown = run(12);
  assert.ok(shown.includes('Whistle learned'));
  assert.ok(shown.includes('Count from a distance'));
  assert.ok(log.includes('Whistle learned · Call Biscuit anywhere outdoors'));
  assert.ok(log.includes('Count from a distance · Follow the marker to a lookout'));
});

test('a band boundary cannot interrupt an attack warning or replay behind a departing player', () => {
  const { lane, g, hud, run } = fixture();
  hud.ctx = 'fight';
  lane.banner('RAM', 'Roll', 'danger');
  g.zoneName = 'Pallet Docks';
  lane.banner(g.zoneName, 'Levels 4-6', 'danger');
  assert.equal(lane.state.on, 'RAM');
  assert.deepEqual(run(3), ['RAM']);
  g.zoneName = 'Brasswick';
  hud.ctx = 'explore';
  assert.deepEqual(run(4), []);
});

test('combat tracker updates and objective resets supersede queued counts', () => {
  for (const reset of [false, true]) {
    const { state, lane, hud, quests, run } = fixture();
    state.d.quests.q_docks = { state: 'active', prog: [0] };
    const kill = () => state.events.emit('kill', { kind: 'pallet', variant: 'normal', name: 'Jack', level: 4 });
    kill();
    assert.equal(lane.state.waiting, 1);
    hud.ctx = 'fight';
    if (reset) quests.resetObjective('q_docks', 0); else kill();
    lane.update(.016);
    hud.ctx = 'explore';
    assert.deepEqual(run(5), []);
  }
});
