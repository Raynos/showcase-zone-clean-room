// node --test --import tsx tools/v4/economy.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BANDS, CAMPS, CLOCK, CONTRACTS, COURSE_PARS, ELITES, EXCHANGE, ITEMS, OT, QUESTS, SETS, SHIFT,
  BOARDS_ALL, KEEPSAKES, restoreKeepsakes, changeWear, wearing,
  State, UPGRADES, WEAPONS, WEAPON_ORDER, balance, clockLevel, close, freshSave, game,
  repairClock, seeded, strongbox, victory,
} from './economy-game.mjs';
import { audit } from './economy.mjs';

after(close);
const { MAX_LEVEL, PACE_MIN, xpToNext } = balance;
const cash = list => list.reduce((n, r) => n + (r.k === 'scrip' ? r.n : 0), 0);
function paid(st, fn) {
  const before = st.d.scrip;
  fn();
  return st.d.scrip - before;
}

test('six bands plus the cap climb, real rollover, no boost or cap XP', () => {
  assert.equal(MAX_LEVEL, 20);
  assert.equal(BANDS.length, 6);
  const g = game(), st = g.state;
  let target = 0;
  for (let l = 1; l < MAX_LEVEL; l++) {
    const need = xpToNext(l);
    assert.ok(Number.isSafeInteger(need) && need > 0);
    assert.equal(st.addXp(need - st.d.xp - 1), 0);
    assert.equal(st.d.level, l);
    assert.equal(st.addXp(2), 1);
    assert.equal(st.d.xp, l === MAX_LEVEL - 1 ? 0 : 1);
    target += PACE_MIN[l];
  }
  assert.equal(target, 258, 'AAA-PLAN Phase 9');
  assert.equal(st.addXp(1000), 0);
  assert.equal(st.d.xp, 0);
  assert.equal(xpToNext(20), Infinity);
});

test('opening floor, one mite versus three commons, first hand-ins and the six-scrap cost', t => {
  for (const count of [1, 3]) seeded(412, () => {
    const g = game(), st = g.state, q = g.quests;
    assert.ok(q.accept('q_welcome'));
    st.setFlag('shift_trail');
    if (count === 1) g.kill('mite', 1);
    else g.clear(CAMPS[0], 6, () => 'normal');
    assert.ok(q.turnIn('q_welcome'));
    t.diagnostic(count + ' mite(s) after First Day L' + st.d.level + ' +' + st.d.xp + ' XP, ' + st.d.scrip + ' scrip');
    assert.ok(q.accept('q_411'));
    st.setFlag('shift_stack');
    assert.ok(q.turnIn('q_411'));
    assert.equal(st.d.level, 2);
    assert.ok(st.d.scrip >= 60);
    assert.equal(q.status('q_gatecrasher'), 'low');
    assert.ok(q.accept('q_salvage'));
    st.d.inv.scrap = 6;
    assert.ok(q.turnIn('q_salvage'));
    assert.equal(st.count('scrap'), 4);
    assert.equal(paid(st, () => g.pim.act('buy', 'forge')), -105);
    assert.equal(st.up('forge'), 1);
    assert.equal(st.count('scrap'), 0);
  });
});

test('clearing the freight road opens the next job on the same visit, even at minimum level', () => {
  for (const [id, follow] of [['q_gatecrasher', ['q_docks']], ['q_bigpallet', ['q_heights', 'q_lenses']]]) {
    const g = game(), d = g.state.d, qs = g.quests;
    const job = QUESTS.find(q => q.id === id);
    d.level = job.level;
    d.xp = 0;
    d.quests[id] = { state: 'active', prog: job.objectives.map(o => o.n) };
    assert.equal(qs.turnIn(id), true, id);
    for (const next of follow) assert.equal(qs.status(next), 'available', next);
    const paid = [d.level, d.xp, d.scrip];
    if (id === 'q_bigpallet') {
      assert.equal(d.level, 6);
      assert.equal(d.xp, 0);
      assert.equal(qs.status('q_prime'), 'low');
      g.state.addXp(xpToNext(d.level));
      assert.equal(qs.status('q_prime'), 'available');
      paid[0]++;
    }
    assert.equal(qs.turnIn(id), false);
    assert.deepEqual([d.level, d.xp, d.scrip], paid);
  }
});

test('all quest and contract payouts match effective definitions, including one-time claims', () => {
  const g = game(), st = g.state, q = g.quests;
  const recorded = [];
  st.events.on('xp', x => recorded.push(x));
  // Isolate hand-in accounting from route feasibility for optional jobs.
  for (const job of QUESTS) {
    st.d.inv = {};
    st.d.level = job.level;
    st.d.xp = 0;
    st.d.quests[job.id] = { state: 'active', prog: job.objectives.map(o => o.n) };
    for (const o of job.objectives) if (o.take) st.d.inv[o.on.slice(8)] = o.n;
    assert.equal(paid(st, () => assert.ok(q.turnIn(job.id), job.id)), job.scrip);
    assert.deepEqual(recorded.pop(), { src: 'quest', amount: job.xp }, job.id);
    assert.equal(paid(st, () => assert.ok(!q.turnIn(job.id))), 0);
  }
  for (const c of CONTRACTS) for (const [i, need] of c.tiers.entries()) {
    st.d.level = 10;
    st.d.xp = 0;
    st.d.kills[c.target] = need - 1;
    assert.equal(q.claim(c.id), false);
    st.d.kills[c.target]++;
    assert.equal(paid(st, () => assert.ok(q.claim(c.id))), c.scrip[i]);
    assert.deepEqual(recorded.pop(), { src: 'contract', amount: c.xp[i] });
    assert.equal(q.claim(c.id), false);
  }
  assert.equal(recorded.length, 0);
});

test('every course pays 150 once, direct gold or staged, with reload and repeat', () => {
  assert.equal(COURSE_PARS.length, 7);
  for (const par of COURSE_PARS) for (const staged of [false, true]) {
    let g = game();
    const start = g.state.d.scrip;
    if (par.score) assert.equal(paid(g.state, () => g.course(par, 0)), 0);
    for (const score of staged ? [par.bronze, par.silver, par.gold] : [par.gold]) {
      g.course(par, score);
      g = game(new State().d);
    }
    assert.equal(g.state.d.scrip - start, 150, par.id);
    assert.equal(g.state.d.xp, 80);
    assert.equal(paid(g.state, () => g.course(par, par.gold)), 0);
    assert.equal(g.state.d.xp, 80);
  }
  const g = game(), st = g.state;
  for (const par of COURSE_PARS) g.course(par, par.gold);
  assert.equal(st.d.scrip, freshSave().scrip + 7 * 150);
  assert.equal(paid(st, () => g.tally.update(1, 1)), cash(SETS.find(s => s.id === 'medals').reward));
  assert.equal(paid(st, () => g.tally.update(1, 1)), 0);
});

test('real shop refuses a level, scrip or part short, then charges exactly once at each tier', () => {
  const g = game(), st = g.state, d = st.d;
  assert.deepEqual([...WEAPON_ORDER].sort(), Object.keys(WEAPONS).sort());
  for (const id of WEAPON_ORDER) {
    const w = WEAPONS[id];
    if (st.ownsWeapon(id)) continue;
    d.scrip = w.price;
    d.level = w.level - 1;
    const buy = () => g.shop.act('buy', id);
    assert.equal(paid(st, buy), 0);
    d.level++;
    d.scrip--;
    assert.equal(paid(st, buy), 0);
    d.scrip++;
    assert.equal(paid(st, buy), -w.price);
    assert.ok(st.ownsWeapon(id));
    d.scrip = w.price;
    assert.equal(paid(st, buy), 0);
  }
  for (const u of UPGRADES) for (let tier = 1; tier <= u.max; tier++) {
    const cost = u.cost(tier), buy = () => g.pim.act('buy', u.id);
    d.scrip = cost.scrip;
    d.level = u.level(tier) - 1;
    d.inv = {};
    for (const [id, n] of cost.parts ?? []) assert.equal(st.addItem(id, n), n);
    assert.equal(paid(st, buy), 0);
    d.level++;
    d.scrip--;
    assert.equal(paid(st, buy), 0);
    d.scrip++;
    for (const [id] of cost.parts ?? []) {
      st.removeItem(id);
      assert.equal(paid(st, buy), 0);
      st.addItem(id);
    }
    assert.equal(paid(st, buy), -cost.scrip);
    assert.equal(st.up(u.id), tier);
    for (const [id] of cost.parts ?? []) assert.equal(st.count(id), 0);
  }
  assert.equal(CLOCK.length, 5);
  for (const [i, step] of CLOCK.entries()) {
    d.scrip = step.cost - 1;
    assert.equal(repairClock(st, i), false);
    d.scrip++;
    assert.equal(paid(st, () => repairClock(st, i)), -step.cost);
    d.scrip = 100000;
    assert.equal(repairClock(st, i), false);
    assert.equal(clockLevel(new State()), i + 1);
  }
});

test('drop variants, sales, spare tuning, cog trade and set overflow', () => seeded(411, () => {
  for (const b of BANDS) for (const v of ['normal', 'trapped', 'storm', 'gold']) {
    const g = game(), st = g.state;
    st.d.level = Math.max(b.lo, 2);
    assert.ok(paid(st, () => g.drop(b, v)) > 0);
    assert.equal(st.d.xp, balance.killXp(st.d.level) * (v === 'gold' ? 10 : 4));
  }
  const g = game(), st = g.state;
  st.addItem('scrap', 5);
  assert.equal(paid(st, () => g.shop.act('sellstack', 'scrap')), 5 * ITEMS.scrap.value);
  assert.equal(st.count('scrap'), 0);
  st.addItem('core', ITEMS.core.stack);
  assert.equal(paid(st, () => g.tally.grant([{ k: 'item', id: 'core', n: 1 }], 'full')), ITEMS.core.value * 2);
  const trade = EXCHANGE.find(x => x.id === 'scrip');
  st.addItem('cog', trade.cost);
  assert.equal(paid(st, () => g.tally.trade(trade.id, true)), cash(trade.give));
  assert.equal(st.count('cog'), 0);
  for (let i = 0; i < 2; i++) g.grind.offerTrait(st.weaponId, g.grind.rollTrait(st.weaponId, false), 'spare');
  assert.equal(paid(st, () => g.grind.chooseTune(false)), 60 + 12 * st.d.level);
}));

test('all six boards, named rare and champion payments, and gate keepsakes', () => seeded(412, () => {
  const g = game(), st = g.state;
  assert.deepEqual(KEEPSAKES.map(k => k.id).sort(), ELITES.filter(e => e.gate).map(e => e.id).sort());
  for (const b of BANDS) {
    st.d.level = b.lo;
    st.d.xp = 0;
    for (const j of g.boards.jobs(b.id)) {
      assert.equal(g.boards.claim(j.key), false);
      st.d.field.jobs.prog[j.key] = j.n;
      const before = st.d.xp;
      const pay = paid(st, () => assert.ok(g.boards.claim(j.key)));
      assert.equal(st.d.xp - before, j.xp);
      assert.equal(pay, j.scrip + (g.boards.boardsDone() === BANDS.length ? cash(BOARDS_ALL) : 0));
      assert.equal(g.boards.claim(j.key), false);
    }
    const elite = ELITES.find(e => e.gate && e.level === b.hi);
    const k = KEEPSAKES.find(k => k.id === elite.id);
    assert.equal(changeWear(st, k.slot), false);
    g.kill(elite.kind, elite.level, elite.variant, { elite });
    const stats = () => [st.attackPower, st.moveMult, st.maxHp, st.d.scrip, st.packUsed];
    const before = stats();
    restoreKeepsakes(st);
    restoreKeepsakes(st);
    assert.equal(st.flag(k.flag), 1);
    assert.ok(changeWear(st, k.slot));
    assert.equal(wearing(st), k);
    assert.deepEqual(stats(), before);
    assert.ok(changeWear(st, 0));
    assert.equal(wearing(st), undefined);
  }
  const payouts = [];
  st.events.on('scrip', ({ amount }) => payouts.push(amount));
  g.kill('sentry', 18, 'rare', { namedRare: true });
  g.kill('sentry', 18, 'elite', { champion: true });
  assert.ok(payouts.includes(balance.killScrip(18) * 6));
  assert.ok(payouts.includes(balance.killScrip(18) * 8));
}));

test('Titan payout is banked before the box, repeat kills and overtime have separate prices', () => seeded(1, () => {
  const g = game(), st = g.state;
  g.interior = 'arena';
  st.d.level = 19;
  for (const first of [true, false]) {
    assert.equal(paid(st, () => victory(g, false)), 6 * (first ? 260 : 90));
    assert.equal(st.d.xp, 12000);
    assert.equal(new State().d.scrip, st.d.scrip);
    assert.equal(paid(st, () => strongbox(g, false)), first ? 2500 : 500);
  }
  for (const def of Object.values(OT)) for (const first of [true, false]) {
    const bonus = cash(def.first) + Object.values(def.firsts).reduce((n, list) => n + cash(list), 0);
    assert.equal(paid(st, () => g.overtime.heroic.finish({ act: def.act, t: def.gold })), def.pay[3] + (first ? bonus : 0));
  }
  const shift = g.overtime.shift;
  shift.cleared = SHIFT.far;
  for (const first of [true, false]) {
    st.d.inv = {};
    const bonus = cash(SHIFT.farGive) + Object.values(SHIFT.firsts).reduce((n, list) => n + cash(list), 0);
    assert.equal(paid(st, () => shift.end('test')), SHIFT.perWave * SHIFT.far + (first ? bonus : 0));
  }
}));

test('three fresh routes cover 15 minutes, 51 B5 checks, every band and every permanent purchase', t => {
  const report = audit();
  for (const [name, r] of Object.entries(report)) {
    assert.equal(r.bands.length, BANDS.length + 1);
    assert.ok(r.opening.at(-1).sec <= 900 && r.rows.at(-1).start > 900);
    assert.ok(r.opening.some(e => e.sec <= 300 && (name === 'course' ? e.action.endsWith(' gold') : e.action === 'q_welcome')));
    assert.deepEqual(r.noPair, [], name);
    assert.deepEqual(r.noPricePair, [], name);
    assert.equal(r.quests.q_row, undefined);
    assert.equal(r.waits.length, 12);
    for (const wait of r.waits) {
      assert.ok(wait.seconds >= 0);
      assert.equal(wait.seconds, r.quests[wait.next].accepted.sec - r.quests[wait.after].paid.sec);
    }
    assert.deepEqual(r.unbought, []);
    assert.equal(r.rows.at(-1).level, MAX_LEVEL);
    assert.equal(r.rows.slice(1, 18).length, 17);
    const sources = ['kill', 'camp', 'cache/jackpot', 'bounty', 'main', 'contract', 'board', 'vault', 'gauntlet', 'titan'];
    if (name === 'explorer') sources.push('drop', 'find', 'trade');
    if (name === 'course') sources.push('course', 'sets');
    for (const key of sources) assert.ok(r.income[key] > 0, name + ' missing ' + key);
    assert.equal(r.spent + r.rows.at(-1).wallet, freshSave().scrip + Object.values(r.income).reduce((a, b) => a + b));
    t.diagnostic(name + ' B5 misses ' + r.noPair.join(', ') + ' | pacing flags ' + r.bands.filter(b => b.paceFlag).map(b => b.band).join(', '));
  }
  assert.deepEqual(report, audit(), 'same seed must reproduce every entry');
});

test('voluntary Rivet Row patrol credits the actual mixed camps before returning to Brask', () => {
  const patrol = QUESTS.find(q => q.id === 'q_row');
  for (const jobs of [false, true]) for (const r of Object.values(audit(412, false, jobs, true))) {
    const q = r.quests.q_row;
    assert.equal(q.accepted.level, patrol.level);
    assert.ok(q.accepted.sec >= r.quests.q_vault.paid.sec);
    assert.equal(q.departed.level, 12);
    assert.ok(q.departed.sec > q.accepted.sec);
    assert.equal(new Set(q.camps.map(c => c.x)).size, 2);
    assert.ok(q.camps[0].sec >= q.departed.sec + 70);
    assert.ok(q.camps[0].credit < q.camps[1].credit - q.camps[0].credit, 'mixed and pure camps differ');
    for (let i = 2; i < q.camps.length; i++) assert.ok(q.camps[i].sec - q.camps[i - 2].sec >= 44);
    assert.equal(q.camps.at(-1).credit, patrol.objectives[0].n);
    assert.equal(q.paid.sec, q.camps.at(-1).sec + 30);
    assert.ok(q.paid.sec <= r.quests.q_reliable.accepted.sec);
    assert.equal(r.rows[11].xp.side, patrol.xp);
    assert.equal(r.rows[11].income.side, patrol.scrip);
    assert.deepEqual(r.unbought, []);
  }
});


test('late field work keeps the unboosted climb near pace and the first Titan pays toward the clock', () => {
  for (const fast of [false, true]) for (const [name, r] of Object.entries(audit(412, fast, true))) {
    const route = name + (fast ? ' fast' : '');
    assert.deepEqual(r.noPricePair, [], route);
    assert.deepEqual(r.unbought, [], route);
    assert.ok(Math.abs(r.fightShare - 70) <= 5, route);
    for (const b of r.bands.slice(3)) {
      assert.ok(!b.shareFlag, route + ' kill share ' + b.band);
      if (!fast) assert.ok(!b.paceFlag, route + ' pace ' + b.band);
    }
    const at = level => r.rows[level - 1];
    for (const l of [11, 12, 15, 19]) assert.ok(at(l).xp.field >= at(l).need * .1, route + ' L' + l);
    assert.ok(at(6).purchases.includes('kitcap2'));
    assert.ok(at(7).purchases.includes('cell2'));
    assert.ok(at(19).purchases.includes('kitcap4'));
    assert.ok(at(18).income.titan >= 1560 + 2500);
    assert.ok(at(18).income.main >= 5000 && at(18).income.contract >= 6000);
    assert.ok(r.rows.find(l => l.purchases.includes('clock5')).level >= 18);
  }
});
