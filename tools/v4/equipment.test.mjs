// node --test --import tsx tools/v4/equipment.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { game, close } from './economy-game.mjs';
import { load } from '../../tests/built-world.ts';

const { reveal } = await load('/src/ui/panels/common.ts');
const { slotButtons, weaponComparison, weaponStudy, bindTurnSurface } = await load('/src/ui/panels/inspection.ts');
const { WEAPON_ORDER, WEAPONS, skillLoadout } = await load('/src/data/weapons.ts');
const { Combat } = await load('/src/systems/combat.ts');
const { shopPanel, tinkerPanel } = await load('/src/ui/panels/shop.ts');
const { bagPanel } = await load('/src/ui/panels/bag.ts');
const { charPanel } = await load('/src/ui/panels/char.ts');
after(close);

function fixture(g, panel, arg) {
  const opened = [];
  const host = {
    game: g,
    body: { scrollTop: 0, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, removeEventListener() {} },
    setTabs() {}, setTitle() {}, setFoot(html) { this.foot = html; },
    open(...args) { opened.push(args); },
  };
  const view = panel.make(host, arg);
  view.render();
  return { view, host, opened };
}

test('displayed attack matches actual equipped attack for each weapon, level and forge tier', () => {
  const st = game().state;
  for (const id of WEAPON_ORDER) st.giveWeapon(id);
  for (const level of [1, 2, 10, 18, 20]) for (let tier = 0; tier <= 6; tier++) {
    st.d.level = level;
    st.d.upgrades.forge = tier;
    for (const id of WEAPON_ORDER) {
      const prior = st.weaponId;
      const html = weaponComparison(st, id);
      assert.equal(st.weaponId, prior);
      st.equip(id, 0);
      assert.ok(html.includes('<small>Attack</small><strong>' + st.attackPower.toFixed(1) + '</strong>'), [level, tier, id].join(' '));
    }
  }
  st.equip('shop_blade', 0);
  assert.match(weaponComparison(st, 'rail_rifle'), /<strong>\+123<\/strong>/);
  st.equip('rail_rifle', 0);
  assert.match(weaponComparison(st, 'shop_blade'), /<strong>−123<\/strong>/);
  st.d.wtraits = { shop_blade: 'ember_core' };
  assert.match(weaponStudy(st,'shop_blade'), /Ember Core/);
});

test('slot actions follow equipment rules and Character opens the requested Pack item', () => {
  const g = game(), st = g.state;
  const first = st.weaponId;
  assert.match(slotButtons(st, first), /aria-disabled="true"/);
  assert.doesNotMatch(slotButtons(st, first), /data-a="equip1"/);
  st.giveWeapon('trainer_bow');
  assert.match(slotButtons(st, 'trainer_bow'), /data-a="equip1"/);
  st.equip('trainer_bow', 1);
  st.d.inv.kit = 2;
  assert.match(slotButtons(st, first), /data-a="equip1"/);
  const { view, opened } = fixture(g,charPanel,{tab:'gear'});
  view.act('equip1', first);
  assert.deepEqual(st.d.loadout, ['trainer_bow', first]);
  view.act('rack', first);
  view.act('headpiece', '');
  view.act('kits', '');
  assert.deepEqual(opened, [
    ['bag', {tab:'gear',item:first}, true],
    ['bag', {tab:'wear'}, true],
    ['bag', {item:'kit'}, true],
  ]);
});

test('Character skill swaps immediately match the weapon study in the Armoury', () => {
  const g = game(), st = g.state;
  st.d.level = 12;
  const { view } = fixture(g,charPanel,{tab:'gear'});
  const ids = () => skillLoadout(st.d.skills,'sword',st.d.level).map(s => s.id);
  const [first, second, third] = ids();
  view.act('skill', 'sword:' + first + ':1');
  assert.deepEqual(ids(), [second,first,third]);
  view.act('skill','sword:arc_wave:1');
  assert.deepEqual(ids(), [second,'arc_wave',third]);
  assert.match(weaponStudy(st,st.weaponId), /Arc Wave/);
});

test('Back from a Pack inspection restores the current Character tab and position only once', () => {
  const g = game();
  const { host,view } = fixture(g,charPanel,{tab:'records'});
  view.act('tab','gear');
  host.body.scrollTop = 530;
  view.act('rack',g.state.weaponId);
  const next = fixture(g,charPanel,view.resumeArgs());
  assert.match(next.host.body.innerHTML,/data-weapon-slot="0"/);
  assert.equal(next.host.body.scrollTop,530);
  next.host.body.scrollTop = 180;
  next.view.render();
  assert.equal(next.host.body.scrollTop,180);
  next.view.act('tab','records');
  assert.equal(next.host.body.scrollTop,0);
});

test('locked weapons have a price and a preview but no purchase action', () => {
  const g = game(), st = g.state;
  st.d.level = 1;
  st.d.scrip = 9999;
  const { host } = fixture(g,shopPanel);
  for (const id of WEAPON_ORDER.filter(id => WEAPONS[id].level > 1)) {
    const w = WEAPONS[id];
    const row = host.body.innerHTML.split('data-inspect="' + id + '"')[1].split('class="pn-row')[0];
    assert.match(row,/class="lockd price-lock"/);
    assert.ok(row.includes('Level ' + w.level));
    assert.ok(row.includes(w.price.toLocaleString('en-US')));
    assert.doesNotMatch(row,/data-a="buy"/);
  }
});

test('Armoury shows the item paid for and its actual destination until the next purchase or tab', () => {
  const g = game(), st = g.state;
  st.d.level = 12;
  st.d.scrip = 9999;
  const { host, view } = fixture(g,shopPanel);
  view.act('buy','trainer_bow');
  assert.match(host.body.innerHTML,/Bought · −60 scrip · Slot 2/);
  view.act('buy','jack_lance');
  assert.match(host.body.innerHTML,/Bought · −1,400 scrip · Pack → Gear/);
  assert.equal(host.body.innerHTML.match(/gear-receipt/g).length,1);
  view.act('tab','supplies');
  view.act('tab','weapons');
  assert.doesNotMatch(host.body.innerHTML,/gear-receipt/);
});

test('a fitting receipt preserves its comparison alongside the next step', () => {
  const g = game(), st = g.state;
  st.d.level = 5;
  st.d.scrip = 999;
  st.d.inv.scrap = 22;
  const { host, view } = fixture(g,tinkerPanel);
  view.act('buy', 'forge');
  assert.equal(st.up('forge'), 1);
  for (const tier of [1,2]) assert.ok(host.body.innerHTML.includes('data-fitting="forge" data-tier="' + tier + '"'));
});

test('Pack Use calls the field heal once and mirrors the cooldown, even with captured input', () => {
  const g = game(), st = g.state;
  st.d.inv = {kit:3};
  st.d.hp = 1;
  g.player.controllable = true;
  g.input = {uiCapture:true};
  g.combat = { game:g, potionCd:0, usePotion:Combat.prototype.usePotion };
  const { host, view } = fixture(g,bagPanel,{item:'kit'});
  assert.match(host.foot,/data-a="use"/);
  view.act('use','kit');
  assert.equal(st.count('kit'),2);
  assert.equal(st.d.hp,1 + Math.round(st.maxHp * .45));
  assert.match(host.foot,/Ready in 12s/);
  view.act('use','kit');
  assert.equal(st.count('kit'),2);
  g.combat.potionCd = 0;
  view.update(.1);
  assert.doesNotMatch(host.foot,/Ready in/);
  st.d.hp = st.maxHp;
  view.update(.1);
  assert.match(host.foot,/Health is full/);
  view.act('use','kit');
  assert.equal(st.count('kit'),2);
});

test('turn controls wrap, ignore vertical scroll and release on cancellation', () => {
  const listeners = {};
  const el = { clientWidth:240, isConnected:true, hasPointerCapture:()=>false, setPointerCapture(){}, addEventListener:(n,fn)=>listeners[n]=fn };
  let step = 0;
  bindTurnSurface(el,24,()=>step, i=>step=i);
  const down = {button:0,isPrimary:true,pointerId:1,clientX:200};
  listeners.pointerdown(down);
  listeners.pointermove({...down,clientY:90});
  assert.equal(step,0);
  listeners.pointermove({...down,clientX:190});
  assert.equal(step,23);
  listeners.pointercancel(down);
  listeners.pointermove({...down,clientX:150});
  assert.equal(step,23);
  const key = key=>listeners.keydown({key,preventDefault(){},stopPropagation(){}});
  key('ArrowRight'); assert.equal(step,0);
  key('ArrowLeft'); assert.equal(step,23);
  key('Home'); assert.equal(step,0);
  key('End'); assert.equal(step,23);
});

test('inspection moves only the list, including a row taller than the landscape viewport', () => {
  const box = (top,height) => ({ getBoundingClientRect: () => ({top, height, bottom: top+height}) });
  const list = { ...box(58,208), scrollTop:0 };
  reveal(list, box(720,540),true);
  assert.equal(list.scrollTop,654);
  reveal(list, box(150,44));
  assert.equal(list.scrollTop,654);
  reveal(list, box(238,44));
  assert.equal(list.scrollTop,678);
  reveal(list, box(10,44));
  assert.equal(list.scrollTop,622);
});
