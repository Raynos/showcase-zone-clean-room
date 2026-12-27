// node --test --import tsx tools/v4/economy-buyers.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { game, close, UPGRADES, QUEST_BY_ID, KEEPSAKES, restoreKeepsakes } from './economy-game.mjs';
import { load } from '../../tests/built-world.ts';

const { shopPanel, tinkerPanel } = await load('/src/ui/panels/shop.ts');
const { bagPanel } = await load('/src/ui/panels/bag.ts');
const { rewardsHtml, questsPanel } = await load('/src/ui/panels/quests.ts');
after(close);

function fixture(panel, arg = {}) {
  const g = game(), st = g.state, d = st.d;
  d.level = 2;
  d.scrip = 108;
  d.inv = { scrap: 6, kit: 3 };
  d.quests.q_welcome = { state: 'done', prog: [1, 1] };
  assert.ok(g.quests.accept('q_salvage'));
  const prompts = [], opened = [], notices = [], toasts = [];
  g.hud.toast = (...args) => toasts.push(args);
  const host = {
    game: g,
    body: { scrollTop: 0, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, removeEventListener() {} },
    setTabs() {}, setTitle() {}, setFoot(html) { this.foot = html; },
    open(...args) { opened.push(args); },
    confirm(text) { return new Promise(resolve => prompts.push({ text, resolve })); },
    notice(...args) { notices.push(args); },
  };
  const view = panel.make(host, arg);
  const render = () => { view.render(); return host.body.innerHTML; };
  const answer = async ok => { prompts.at(-1).resolve(ok); await Promise.resolve(); };
  return { view, host, g, st, d, prompts, answer, render, opened, notices, toasts };
}

test('Forge I warns for job stock, cancels safely, and spends only free stock without asking', async () => {
  const { view, d, prompts, answer, g, render, toasts } = fixture(tinkerPanel);
  const act = () => view.act('buy', 'forge');
  assert.match(render(), /Keep 6 for Waste Not/);
  act(); act();
  assert.equal(prompts.length, 1);
  assert.match(prompts[0].text, /Leaves 2 of 6.*4 back/);
  await answer(false);
  assert.equal(d.inv.scrap, 6);
  assert.equal(d.scrip, 108);
  d.inv.scrap = 10;
  act();
  assert.equal(prompts.length, 1);
  assert.equal(g.quests.status('q_salvage'), 'ready');
  assert.equal(d.inv.scrap, 6);
  assert.equal(d.scrip, 3);
  assert.match(render(), /Equipped.*14\.6 attack.*Fitted tier 1.*105 scrip.*4 Scrap Plating/);
  assert.match(toasts.at(-1)[0], /Forge Tier 1 fitted/);
});

test('Glass Eyes and incomplete old stock can be spent deliberately and replenished', async () => {
  const { view, d, st, g, prompts, answer } = fixture(tinkerPanel);
  d.level = 8; d.scrip = 450;
  d.upgrades.lens = 1;
  d.quests.q_lenses = { state: 'ready', prog: [5] };
  d.inv.lens = 4;
  assert.equal(g.quests.status('q_lenses'), 'active');
  view.act('buy', 'lens');
  assert.match(prompts[0].text, /Glass Eyes.*0 of 5/);
  await answer(true);
  assert.equal(st.up('lens'), 2);
  assert.equal(st.count('lens'), 0);
  st.addItem('lens', 5);
  assert.ok(g.quests.turnIn('q_lenses'));
  assert.equal(st.count('lens'), 0);
});

for (const [name, panel, arg] of [
  ['outpost', shopPanel, { from: 'vend_b1', tab: 'sell' }],
  ['Armoury', shopPanel, { tab: 'sell' }],
  ['Pim', bagPanel, { sell: true }],
]) {
  test(name + ' protects partial, ready, epic and key stock on bulk sale and warns for single or stack', async () => {
    const { view, st, d, g, prompts, answer, render } = fixture(panel, arg);
    d.quests.q_lenses = { state: 'active', prog: [5] };
    Object.assign(d.inv, { scrap: 8, lens: 2, core: 1, vault_key: 1, heartcrate: 1, shift_heart: 1, bolt_blast: 10 });
    const before = structuredClone(d.inv);
    assert.match(render(), /Sell spare salvage/);
    const sell = () => view.act('sellall', '');
    sell(); sell();
    assert.equal(prompts.length, 1);
    assert.match(prompts[0].text, /64 scrip.*2 × Scrap Plating.*Logic Core/);
    await answer(false);
    assert.deepEqual(d.inv, before);
    sell(); await answer(true);
    delete before.core;
    assert.deepEqual(d.inv, { ...before, scrap: 6 });
    assert.equal(d.scrip, 172);
    assert.equal(g.quests.status('q_salvage'), 'ready');
    view.act('sellstack', 'vault_key');
    assert.equal(st.count('vault_key'), 1);
    view.act(panel === bagPanel ? 'sell' : 'sell1', 'scrap');
    assert.match(prompts.at(-1).text, /Waste Not.*5 of 6/);
    await answer(false);
    view.act('sellstack', 'lens');
    assert.match(prompts.at(-1).text, /Glass Eyes.*0 of 5/);
    await answer(false);
    assert.equal(st.count('lens'), 2);
    assert.equal(st.count('scrap'), 6);
  });
}

test('a confirmed stack sale can be recovered by collecting the hand-in again', async () => {
  const { view, st, g, prompts, answer } = fixture(bagPanel, { sell: true });
  view.act('sellstack', 'scrap');
  assert.match(prompts[0].text, /12 scrip.*Waste Not.*0 of 6/);
  await answer(true);
  assert.equal(st.d.scrip, 120);
  assert.equal(st.count('scrap'), 0);
  assert.equal(g.quests.status('q_salvage'), 'active');
  assert.equal(g.quests.turnIn('q_salvage'), false);
  st.addItem('scrap', 6);
  assert.ok(g.quests.turnIn('q_salvage'));
  assert.equal(st.count('scrap'), 4);
  assert.equal(st.d.scrip, 165);
});

test('bundles set the quantity without buying, stop at funds or capacity, then confirm the actual amount', async () => {
  const {view, st, prompts, answer, render} = fixture(shopPanel,{tab:'supplies'});
  assert.match(render(),/data-a="supply-batch"/);
  const batch=()=>view.act('supply-batch','kit');
  batch();
  assert.match(render(),/5 ×<\/b>/);
  batch();batch();
  assert.equal(st.count('kit'),3);
  assert.equal(prompts.length,0);
  view.act('supply','kit');
  assert.match(prompts[0].text,/9 × Repair Kit.*108 Scrip total/);
  await answer(false);
  st.addItem('kit',13);
  batch();
  view.act('supply','kit');
  assert.match(prompts[1].text,/4 × Repair Kit.*48 Scrip total/);
  await answer(true);
  assert.equal(st.count('kit'),20);
  assert.equal(st.d.scrip,60);
  assert.doesNotMatch(render(),/data-a="supply-batch"/);
});

test('supply confirmation cancels, debounces and rechecks pack capacity', async () => {
  const { view, st, prompts, answer } = fixture(shopPanel, { tab: 'supplies' });
  view.act('supply-plus', 'kit');
  const buy = () => view.act('supply', 'kit');
  buy(); buy();
  assert.equal(prompts.length, 1);
  assert.match(prompts[0].text, /2 × Repair Kit.*24 Scrip total.*84 left/);
  await answer(false);
  assert.equal(st.d.scrip, 108);
  assert.equal(st.count('kit'), 3);
  buy(); await answer(true);
  assert.equal(st.d.scrip, 84);
  assert.equal(st.count('kit'), 5);
  buy();
  st.addItem('kit', 15);
  await answer(true);
  assert.equal(st.d.scrip, 84);
  assert.equal(st.count('kit'), 20);
});

test('confirmation cannot spend a changed stack, a later tier or a closed counter', async () => {
  const { st, view, answer, notices } = fixture(tinkerPanel);
  view.act('buy', 'forge');
  st.addItem('scrap', 1);
  await answer(true);
  assert.equal(notices.length, 1);
  view.act('buy', 'forge');
  st.d.upgrades.forge = 1;
  await answer(true);
  assert.equal(st.d.scrip, 108);
  assert.equal(st.count('scrap'), 7);
  const shop = fixture(shopPanel, { tab: 'sell' });
  shop.st.addItem('wire', 8);
  shop.view.act('sellall', '');
  shop.st.addItem('wire', 3);
  await shop.answer(true);
  assert.equal(shop.st.count('wire'), 11);
  shop.view.act('sellall', '');
  shop.view.dispose();
  await shop.answer(true);
  assert.equal(shop.st.count('wire'), 11);
});

test('all fitting quotes show locked prices, counts, correct charge and a receipt', () => {
  const { view, d, render } = fixture(tinkerPanel);
  d.quests.q_salvage.state = 'done';
  for (const u of UPGRADES) for (let t = 1; t <= u.max; t++) {
    const { scrip, parts = [] } = u.cost(t);
    const row = () => render().split('data-upgrade="' + u.id + '"')[1].split('data-upgrade=')[0];
    d.level = u.level(t) - 1;
    d.inv = Object.fromEntries(parts);
    d.scrip = scrip;
    assert.ok(row().includes('Level ' + u.level(t)));
    assert.ok(row().includes(scrip.toLocaleString('en-US')));
    d.level++;
    for (const [, n] of parts) assert.ok(row().includes(n + '/' + n));
    view.act('buy', u.id);
    assert.equal(d.scrip, 0);
    assert.deepEqual(d.inv, {});
    assert.equal(d.upgrades[u.id], t);
    assert.ok(row().includes('Fitted tier ' + t));
  }
});

test('late job links open the correct offer without replacing tracked work', () => {
  const { d, view, g, render, opened, host } = fixture(tinkerPanel);
  g.quests.track('q_salvage');
  for (const [level, id] of [[15, 'b5_echo'], [19, 'b6_blackout']]) {
    d.level = level;
    assert.ok(render().includes(QUEST_BY_ID[id].name));
    view.act('job', id);
    assert.deepEqual(opened.at(-1), ['quests', { tab: 'avail', focus: id }, true]);
    const active = questsPanel.make(host);
    active.render();
    assert.ok(host.body.innerHTML.includes('data-a="job" data-v="' + id + '"'));
    active.act('job', id);
    assert.ok(host.body.innerHTML.includes(QUEST_BY_ID[id].xp.toLocaleString('en-US')));
    questsPanel.make(host, opened.at(-1)[1]).render();
    assert.ok(host.body.innerHTML.includes(QUEST_BY_ID[id].xp.toLocaleString('en-US')));
    assert.equal(g.quests.tracked, 'q_salvage');
    assert.equal(g.quests.status(id), 'available');
  }
});

test('the strip, hand-in and log agree on the last few XP to level 20', async () => {
  const { g, d } = fixture(shopPanel);
  const { xpToNext } = await load('/src/data/balance.ts');
  d.level = 19;
  d.xp = xpToNext(19) - 3;
  const q = QUEST_BY_ID.q_salvage;
  assert.match(rewardsHtml(q, g), />3 XP</);
  const log = [];
  g.hud.log = text => log.push(text);
  assert.equal(g.quests.status('q_salvage'), 'ready');
  let receipt;
  g.quests.turnIn('q_salvage', text => { receipt = text; });
  assert.match(receipt, /^\+3 XP/);
  assert.ok(log.some(line => line.includes('(+3 XP,')));
  assert.equal(d.level, 20);
  assert.match(rewardsHtml(q, g), />Max level</);
});

test('bow alternative and ownership, special bolts, live kit labels and one-time restoration', () => {
  const { g, d, st, view, render } = fixture(shopPanel);
  assert.match(render(), /Earn free · Mind Your Aim/);
  view.act('buy', 'trainer_bow');
  assert.match(rewardsHtml(QUEST_BY_ID.q_range, g), /Trainer Bow · Already owned/);
  view.act('tab', 'supplies');
  d.upgrades.kitcap = 4;
  assert.match(render(), /77% of max HP · 7.2 s/);
  assert.match(render(), /need a crossbow/);
  const pack = fixture(bagPanel);
  pack.d.upgrades.kitcap = 4;
  pack.view.act('pick', 'kit');
  assert.match(pack.host.foot, /77% of max HP · 7.2 s/);
  st.d.kills[KEEPSAKES[0].id] = 1;
  assert.deepEqual(restoreKeepsakes(st), [KEEPSAKES[0]]);
  assert.deepEqual(restoreKeepsakes(st), []);
});
