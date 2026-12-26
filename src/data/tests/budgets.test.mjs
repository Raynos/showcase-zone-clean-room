// A deterministic shopping model, not a timed playthrough. Use the level pace, expected
// drops rounded down, one gate per band, no selling or bounties. Spend until nothing fits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PACE_MIN, killScrip, VARIANT } from '../balance.ts';
import { ENEMIES } from '../enemies.ts';
import { CLOCK } from '../economy.ts';
import { UPGRADES } from '../upgrades.ts';
import { WEAPONS } from '../weapons.ts';
import { MAIN_QUESTS, QUESTS } from '../quests.ts';
import { COURSE_CLEAR_PAY, COURSE_PARS, MEDAL_PAY } from '../overtime.ts';

const gold = COURSE_CLEAR_PAY + MEDAL_PAY.reduce((a,b) => a+b);
const routes = [
  ['fighter', 10, ['forge','armor','kitcap','lens','cell','boots']],
  ['explorer', 6, ['boots','armor','cell','kitcap','forge','lens']],
  ['courses', 7, ['boots','kitcap','armor','forge','cell','lens']],
];
for (const [route,rate,priority] of routes) {
  test(route + ' can improve gear and still has a savings goal at levels 2–18', t => {
    const bag = {}, tiers = {}, weapons = new Set(['shop_blade']);
    let wallet = 25, repairs = 0;
    assert.equal(gold,150);
    for (let level = 2; level <= 18; level++) {
      const prev = level-1, band = Math.floor((prev-1)/3);
      const kind = ['mite','pallet','drone','welder','riveter','sentry'][band];
      const kills = level === 2 ? 1 : Math.floor(PACE_MIN[prev]*rate);
      for (const [id,chance] of ENEMIES[kind].salvage) {
        bag[id] = (bag[id] ?? 0) + Math.floor(kills*chance);
      }
      const gate = prev%3 === 0;
      if (gate) bag.core = (bag.core ?? 0) + 1;
      wallet += killScrip(prev)*(kills + (gate ? VARIANT.elite.scrip : 0));
      for (const q of QUESTS) {
        if (q.level !== prev || (route !== 'explorer' && !MAIN_QUESTS.includes(q.id))) continue;
        wallet += q.scrip;
        if (q.weapon) weapons.add(q.weapon);
      }
      if (route === 'courses' && level-2 < COURSE_PARS.length) wallet += gold;

      function offers() {
        const menu = [];
        for (const id of priority) {
          const u = UPGRADES.find(u => u.id === id), tier = (tiers[id] ?? 0)+1;
          if (tier > u.max || u.level(tier) > level) continue;
          const { scrip, parts = [] } = u.cost(tier);
          if (parts.some(([id,n]) => (bag[id] ?? 0) < n)) continue;
          menu.push({ name:u.name + ' ' + tier, price:scrip, buy() {
            tiers[id] = tier;
            for (const [part,n] of parts) bag[part] -= n;
          } });
        }
        for (const w of Object.values(WEAPONS).sort((a,b) => b.level-a.level)) {
          if (!weapons.has(w.id) && w.level <= level) {
            menu.push({ name:w.name, price:w.price, buy() { weapons.add(w.id); } });
          }
        }
        const step = CLOCK[repairs];
        if (step) menu.push({ name:step.part, price:step.cost, buy() { repairs++; } });
        return menu;
      }

      const menu = offers(), first = menu.find(o => o.price <= wallet);
      assert.ok(first && first.name !== CLOCK[repairs]?.part, 'No gear at level ' + level);
      const goal = menu.find(o => o.price > wallet) ?? {
        name:'Restore clock', price:CLOCK.slice(repairs).reduce((sum,c) => sum+c.cost,0),
      };
      assert.ok(goal.price > wallet, 'No savings goal at level ' + level);
      t.diagnostic('L' + level + ' · ' + wallet + ' · ' + first.name + ' ' + first.price + ' · ' + goal.name + ' ' + goal.price);
      for (let o = first; o; o = offers().find(o => o.price <= wallet)) {
        wallet -= o.price;
        o.buy();
      }
      assert.ok(offers().some(o => o.price > wallet), 'Bought everything at level ' + level);
    }
  });
}
