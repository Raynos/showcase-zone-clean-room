// node --import tsx tools/v4/economy.mjs [--json] [--fast] [--jobs] [--patrol] [--strict]
// A reward replay, not a speedrun. See economy.md for route assumptions.
import assert from 'node:assert/strict';
import {
  BANDS, CAMPS, CLOCK, CONTRACTS, COURSE_PARS, ELITES, MAIN_QUESTS, QUESTS, QUEST_BY_ID, RELIEF,
  UPGRADES, WEAPONS, WEAPON_ORDER, balance, clockLevel, close, finds, finishGauntlet,
  game, repairClock, seeded, strongbox, victory, waves,
} from './economy-game.mjs';

const { PACE_MIN, xpToNext, MAX_LEVEL } = balance;
const sum = ns => ns.reduce((a, b) => a + b, 0);
const add = (obj, key, n) => { obj[key] = (obj[key] ?? 0) + n; };
const round = x => Math.round(x * 10) / 10;
const bandAt = level => BANDS.find(b => level <= b.hi) ?? BANDS.at(-1);
const routes = ['fighter', 'explorer', 'course'];

// Record which producer actually credited State, including nested bounty and
// camp payments. Split spillover XP at the threshold, never count cap waste.
function ledger(g) {
  const st = g.state, d = st.d;
  const rows = Array.from({ length: MAX_LEVEL }, (_, i) => ({
    level: i + 1, need: i + 1 === MAX_LEVEL ? 0 : xpToNext(i + 1), xp: {}, income: {},
    kills: 0, purchases: [], spent: 0, offered: QUESTS.filter(q => q.level === i + 1).map(q => q.id),
  }));
  const row = () => rows[d.level - 1];
  const opening = [];
  const snap = action => {
    if (g.time <= 900) opening.push({ sec: g.time, action, level: d.level, xp: d.xp, wallet: d.scrip });
  };
  let source = 'kill', overflow = 0;
  const as = (key, fn) => {
    const prev = source;
    source = key;
    try { return fn(); } finally { source = prev; }
  };
  const wrap = (obj, key, label) => {
    const fn = obj[key].bind(obj);
    obj[key] = (...args) => as(label, () => fn(...args));
  };
  for (const [key, label] of Object.entries({ extras: 'cache/jackpot', campCheck: 'camp', payBounty: 'bounty' })) wrap(g.grind, key, label);
  wrap(g.tally, 'update', 'sets');
  wrap(g.boards, 'claim', 'board');
  wrap(g.quests, 'claim', 'contract');
  wrap(g, 'course', 'course');
  wrap(g, 'drop', 'drop');
  wrap(g, 'kill', 'kill');
  const kill = g.mobs.onKill.bind(g.mobs);
  g.mobs.onKill = m => {
    row().kills++;
    kill(m);
    snap(m.elite?.id ?? m.kind);
  };
  st.events.on('xp', ({ amount, src }) => {
    const key = src === 'kill' ? 'kill' : source;
    let left = amount;
    for (let level = d.level; left > 0 && level < MAX_LEVEL; level++) {
      const part = Math.min(left, xpToNext(level) - (level === d.level ? d.xp - amount : 0));
      add(rows[level - 1].xp, key, part);
      left -= part;
    }
    overflow += left;
  });
  st.events.on('scrip', ({ amount }) => {
    if (amount > 0) add(row().income, source, amount);
    else row().spent -= amount;
  });
  st.events.on('levelUp', () => { row().start = g.time; row().entryCash = d.scrip; });
  row().start = 0;
  row().entryCash = d.scrip;

  const finish = () => {
    let wallet = rows[0].entryCash;
    for (const [i, r] of rows.entries()) {
      assert.equal(r.entryCash, wallet);
      assert.equal(sum(Object.values(r.xp)), r.need, 'XP ledger L' + r.level);
      const jobs = r.offered.map(id => QUEST_BY_ID[id]);
      r.jobXP = sum(jobs.map(q => q.xp));
      r.jobScrip = sum(jobs.map(q => q.scrip));
      r.afterJobs = Math.max(0, r.need - r.jobXP);
      r.gross = sum(Object.values(r.income));
      r.wallet = wallet += r.gross - r.spent;
      assert.ok(wallet >= 0);
      if (r.need) {
        r.killPct = round(100 * (r.xp.kill ?? 0) / r.need);
        r.minutes = round((rows[i + 1].start - r.start) / 60);
        r.target = PACE_MIN[r.level];
      }
    }
    assert.equal(wallet, d.scrip);
    return { rows, opening, overflow };
  };
  return { row, snap, as, finish };
}

function offers(st) {
  const items = [];
  for (const u of UPGRADES) {
    const t = st.up(u.id) + 1;
    if (t <= u.max) items.push({ id: u.id, key: u.id + t, tier: t, level: u.level(t), ...u.cost(t) });
  }
  for (const id of WEAPON_ORDER) if (!st.ownsWeapon(id)) {
    const w = WEAPONS[id];
    items.push({ id, key: id, level: w.level, scrip: w.price });
  }
  const step = clockLevel(st);
  if (CLOCK[step]) items.push({ id: 'clock', key: 'clock' + (step + 1), level: 1, scrip: CLOCK[step].cost });
  for (const o of items) {
    const missing = (o.parts ?? []).filter(([id, n]) => st.count(id) < n);
    o.reason = o.level > st.d.level ? 'level' : missing.length ? 'parts' : st.d.scrip < o.scrip ? 'scrip' : '';
  }
  return items;
}

// Stress B5 by spending down every time. A kit, duplicate gear or a clock
// repair cannot count as useful combat gear. Report the clock separately.
function shop(g, log, route) {
  const st = g.state, d = st.d, r = log.row();
  const priority = { fighter: ['forge', 'armor'], explorer: ['boots', 'armor'], course: ['boots', 'kitcap'] }[route];
  for (;;) {
    const options = offers(st);
    const affordable = options.filter(o => !o.reason);
    const pick = priority.map(id => affordable.find(o => o.id === id)).find(Boolean) ?? affordable[0];
    const blocked = options.find(o => o.reason === 'scrip') ?? options.find(o => o.reason === 'parts') ?? options.find(o => o.reason);
    if (pick && pick.id !== 'clock') {
      r.useful ??= pick.key;
      if (blocked) r.pair ??= [pick.key, blocked.key, blocked.reason, d.scrip];
      if (blocked?.reason === 'scrip') r.pricePair ??= [pick.key, blocked.key, d.scrip];
    }
    if (!pick) {
      r.remaining = options.filter(o => o.reason !== 'level').map(o => o.key + '/' + o.reason);
      break;
    }
    const before = d.scrip;
    if (pick.id === 'clock') assert.ok(repairClock(st, clockLevel(st)));
    else if (pick.tier) {
      const parts = (pick.parts ?? []).map(([id]) => st.count(id));
      g.pim.act('buy', pick.id);
      assert.equal(st.up(pick.id), pick.tier);
      pick.parts?.forEach(([id, n], i) => assert.equal(st.count(id), parts[i] - n));
    } else {
      g.shop.act('buy', pick.id);
      assert.ok(st.ownsWeapon(pick.id));
    }
    assert.equal(before - d.scrip, pick.scrip);
    r.purchases.push(pick.key);
    log.snap('buy ' + pick.key);
  }
  g.tally.update(1, 1);
}

function replay(route, fast, jobs, patrol) {
  const g = game(), st = g.state, d = st.d, q = g.quests;
  const log = ledger(g), { snap, as } = log;
  const find = route === 'explorer' ? seeded(0, () => finds(g)) : null;
  const done = id => q.status(id) === 'done';
  const stamp = () => ({ sec: g.time, level: d.level, xp: d.xp });
  const quests = {};
  const accept = id => {
    assert.ok(q.accept(id), id + ' ' + q.status(id));
    quests[id] = { accepted: stamp() };
  };
  const turn = id => {
    const key = MAIN_QUESTS.includes(id) ? 'main' : QUEST_BY_ID[id].band ? 'field' : 'side';
    assert.ok(as(key, () => q.turnIn(id)), id + ' ' + q.status(id));
    assert.ok(!q.turnIn(id));
    quests[id].paid = stamp();
    snap(id);
  };
  const claimBoard = band => {
    for (const j of g.boards.jobs(band)) if (g.boards.claim(j.key)) snap(j.key);
  };
  const stop = () => {
    for (const c of CONTRACTS) while (q.contract(c).claimable) {
      assert.ok(q.claim(c.id));
      snap(c.id);
    }
    claimBoard(bandAt(d.level).id);
    g.tally.update(1, 1);
    shop(g, log, route);
    snap('stop');
  };
  const last = new Map();
  const clear = (def, walk, seconds) => {
    g.tick(walk);
    g.clear(def, seconds);
    last.set(def, g.time);
    snap('camp ' + def.x + ',' + def.z);
  };
  function opening() {
    if (route === 'course') {
      accept('q_horse');
      for (const par of COURSE_PARS) {
        g.tick(42 + (par.score ? 60 : par.gold));
        g.course(par, par.gold);
        snap(par.id + ' gold');
        if (par.id === 'riding') turn('q_horse');
        stop();
      }
    }
    g.tick(25);
    accept('q_welcome');
    st.setFlag('shift_trail');
    clear(CAMPS[0], 30, 6);
    g.tick(25);
    turn('q_welcome');
    accept('q_411');
    g.tick(45);
    st.setFlag('shift_stack');
    g.tick(25);
    turn('q_411');
    stop();
    if (route === 'fighter') {
      accept('q_salvage');
      clear(CAMPS[1], 24, 6);
      clear(CAMPS[2], 24, 6);
      if (q.status('q_salvage') === 'ready') turn('q_salvage');
      stop();
    }
  }
  function main(id) {
    accept(id);
    const elite = ELITES.find(e => e.id === RELIEF[id]);
    g.tick(30);
    if (elite) {
      g.player.pos = { x: elite.x, y: 0, z: elite.z };
      g.tick(elite.id === 'gatecrasher' ? 60 : 75);
      g.kill(elite.kind, elite.level, elite.variant, { elite });
    }
    if (id === 'q_vault') {
      assert.ok(st.count('vault_key'));
      g.interior = 'vault';
      as('vault', () => st.addXp(400)); // Vault logic chamber
      waves(g, true);
      g.tick(180);
      g.kill('warden', 12);
      as('vault', () => { victory(g, true); strongbox(g, true); });
      g.interior = null;
    } else if (id === 'q_gauntlet') {
      waves(g, false);
      as('gauntlet', () => finishGauntlet(g));
    } else if (id === 'q_titan') {
      assert.ok(st.flag('shift_road'));
      g.interior = 'arena';
      g.tick(270);
      g.kill('titan', 20);
      as('titan', () => {
        victory(g, false);
        strongbox(g, false);
      });
      g.interior = null;
    }
    // Successful non-combat objectives are scripted inputs. Real kill credit
    // and ready/turn-in checks still apply.
    for (const o of QUEST_BY_ID[id].objectives) {
      const [type, key] = o.on.split(':');
      if (type === 'flag' && !st.flag(key)) st.setFlag(key);
      if (type === 'use') for (let i = 0; i < o.n; i++) st.events.emit('interact', { id: key });
    }
    g.tick(24);
    turn(id);
    if (id === 'q_titan') log.row().endingXP = d.xp;
  }
  // Take the Slagworks and Rivet Row chains and the post-story hunt.
  // Script successful interactions. Count wave enemies and repeat elites
  // separately from the job's non-combat minutes.
  function field(job) {
    accept(job.id);
    g.tick(job.min * 60);
    function wave(w) {
      for (let i = 0; i < w.n; i++) {
        g.tick(fast ? 2 : 3);
        g.kill(w.kind, w.level);
      }
    }
    for (const [i, step] of job.steps.entries()) {
      if (step.t === 'elite') {
        const elite = ELITES.find(e => e.id === step.id);
        g.tick(75);
        g.kill(elite.kind, elite.level, elite.variant, { elite });
      }
      if (step.t === 'escort') for (const a of step.ambush) wave(a.wave);
      if (step.t === 'defend') step.waves.forEach(wave);
      if (step.t === 'rare') {
        g.tick(20);
        g.kill(step.kind, step.level, 'rare', { name: step.name });
      }
      const o = job.objectives[i];
      for (let n = 0; n < o.n; n++) st.events.emit('flag', { key: o.on.slice(5) });
    }
    turn(job.id);
  }
  // Take Brask's patrol as soon as it opens. Finish the Slagworks jobs first,
  // then fight one level uphill at the two daylight camps south of the Row.
  function rivetRow() {
    const camps = CAMPS.filter(c => c.band === 5 && !c.night && c.kind === 'riveter' && c.hi === 13);
    assert.equal(camps.length, 2);
    const route = quests.q_row;
    route.departed = stamp();
    route.camps = [];
    for (let i = 0; q.status('q_row') === 'active'; i++) {
      assert.ok(i < QUEST_BY_ID.q_row.objectives[0].n, 'Rivet Row stalled');
      const camp = camps[i % camps.length];
      const delay = Math.max(i ? 9 : 70, (last.get(camp) ?? -Infinity) + 44 - g.time);
      clear(camp, delay, 4);
      route.camps.push({ ...stamp(), x: camp.x, z: camp.z, credit: d.quests.q_row.prog[0] });
    }
    assert.equal(q.status('q_row'), 'ready');
    claimBoard(5);
    g.tick(30); // signal post back to Brask
    turn('q_row');
    stop();
  }
  const visited = new Set();
  opening();
  for (let i = 0; d.level < MAX_LEVEL; i++) {
    assert.ok(i < 4000, 'route stalled at L' + d.level);
    const b = bandAt(d.level);
    const next = MAIN_QUESTS.find(id => !done(id));
    if (next && q.status(next) === 'available') {
      main(next);
      stop();
      continue;
    }
    if (patrol && q.status('q_row') === 'available') accept('q_row');
    const job = jobs && QUESTS.find(j => (j.band === 4 || j.band === 5 || j.id === 'b6_blackout') && q.status(j.id) === 'available');
    if (job) {
      field(job);
      stop();
      continue;
    }
    if (patrol && d.level >= 12 && quests.q_row && !done('q_row')) {
      rivetRow();
      continue;
    }
    if (find && !visited.has(b.id)) {
      visited.add(b.id);
      for (const index of [0, 1]) {
        g.tick(45);
        as('find', () => find(b.id, index));
        snap('cache and cog ' + b.id + '/' + index);
        stop();
      }
      if (st.count('cog') >= 4) as('trade', () => assert.ok(g.tally.trade('scrip', true)));
      if (d.level >= 2) {
        g.tick(65);
        g.drop(b, 'normal');
        snap('supply drop');
      }
      stop();
      continue;
    }
    if (q.status('q_salvage') === 'ready') turn('q_salvage');
    // Rotate through the highest day camps available. A cleared slot
    // respawns in 28-44 s. Add travel before re-entering a previous camp.
    const camps = CAMPS.filter(c => c.band === b.id && !c.night && c.lo <= d.level)
      .sort((a, b) => (last.get(a) ?? -Infinity) - (last.get(b) ?? -Infinity));
    const camp = camps.find(c => c.hi >= d.level && g.time - (last.get(c) ?? -Infinity) >= 44)
      ?? camps.find(c => c.hi === b.hi && g.time - (last.get(c) ?? -Infinity) >= 44) ?? camps[0];
    const delay = Math.max(d.level < 4 ? 24 : fast ? 4 : 9, (last.get(camp) ?? -Infinity) + 44 - g.time);
    clear(camp, delay, d.level < 4 ? 6 : fast ? 2 : 3);
    stop();
  }
  assert.ok(MAIN_QUESTS.every(done));
  if (patrol) assert.ok(done('q_row'));
  const report = log.finish();
  report.quests = quests;
  // Measure the interval between two story interactions, independent of level boundaries.
  report.waits = MAIN_QUESTS.slice(1).map((next, i) => {
    const after = MAIN_QUESTS[i];
    const seconds = quests[next].accepted.sec - quests[after].paid.sec;
    return { after, next, seconds, minutes: round(seconds / 60) };
  });
  const { rows, opening: events } = report;
  const marks = [0, ...new Set(events.filter(e => e.action !== 'stop').map(e => e.sec)), 900];
  report.gapsOver60 = marks.slice(1).flatMap((end, i) => end - marks[i] > 60 ? [[marks[i], end]] : []);
  report.bands = [...BANDS, { name: 'Cap', lo: 19, hi: 19 }].map(b => {
    const levels = rows.slice(b.lo - 1, b.hi);
    const total = f => sum(levels.map(f));
    const minutes = round((rows[b.hi].start - levels[0].start) / 60);
    const target = total(r => r.target);
    const xp = total(r => r.need), fight = total(r => r.xp.kill ?? 0);
    const killPct = round(100 * fight / xp);
    return { band: b.name, xp, killPct, shareFlag: Math.abs(killPct - 70) > 10, minutes, target,
      paceFlag: Math.abs(minutes / target - 1) > .2 || levels.some(r => r.minutes > r.target * 1.5),
      gross: total(r => r.gross), spent: total(r => r.spent), wallet: levels.at(-1).wallet };
  });
  const b5 = rows.slice(1, 18);
  report.income = {};
  for (const r of rows) for (const [key, n] of Object.entries(r.income)) add(report.income, key, n);
  report.spent = sum(rows.map(r => r.spent));
  report.fightShare = round(100 * sum(rows.map(r => r.xp.kill ?? 0)) / sum(rows.map(r => r.need)));
  report.noPair = b5.filter(r => !r.pair).map(r => r.level);
  report.noPricePair = b5.filter(r => !r.pricePair).map(r => r.level);
  report.unbought = offers(st).map(o => o.key);
  return report;
}

export function audit(seed = 412, fast = false, jobs = false, patrol = false) {
  return Object.fromEntries(routes.map(route => [route, seeded(seed, () => replay(route, fast, jobs, patrol))]));
}

function print(report) {
  console.log('Unboosted reward replays | fixed inputs | modeled minutes, not observed time');
  for (const [route, r] of Object.entries(report)) {
    console.log(route, 'last stop by 15m', r.opening.at(-1), 'gaps >60s', r.gapsOver60);
    console.table(r.bands);
    console.table(r.waits);
    if (r.quests.q_row) console.log('Optional Rivet Row patrol', r.quests.q_row);
    console.log('Sources', r.income, 'spent', r.spent, 'combat XP %', r.fightShare);
    console.table(r.rows.slice(1, 18).map(row => ({
      L: row.level, cash: row.entryCash, useful: row.pair?.[0] ?? row.useful, blocked: row.pair?.[1],
      why: row.pair?.[2], atCash: row.pair?.[3], bought: row.purchases.join(' '), left: row.wallet,
    })));
    console.log('No simultaneous B5 pair', r.noPair, 'No price-only pair', r.noPricePair, 'Remaining', r.unbought);
  }
  console.table(report.fighter.rows.filter(r => r.level >= 10).map(r => ({
    L: r.level, XP: r.need, kills: r.kills, fightPct: r.killPct, min: r.minutes, target: r.target,
    afterJobs: r.afterJobs, gross: r.gross, wallet: r.wallet, newJobs: r.offered.join(' '),
  })));
}

if (import.meta.main) {
  try {
    const report = audit(412, process.argv.includes('--fast'), process.argv.includes('--jobs'), process.argv.includes('--patrol'));
    if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
    else print(report);
    if (process.argv.includes('--strict') && Object.values(report).some(r =>
      r.noPair.length || r.unbought.length || r.bands.some(b => b.paceFlag || b.shareFlag))) process.exitCode = 1;
  } finally { await close(); }
}
