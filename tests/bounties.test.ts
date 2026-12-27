import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Bounty } from '../src/systems/state';
import type { Camp } from '../src/systems/mobs';
import type { Host } from '../src/ui/panels/common';
import { buildGame, close, load, type Built } from './built-world';

let world: Built;
const receipts: string[] = [];
before(async () => {
  Object.assign(globalThis, { innerWidth: 852, innerHeight: 393 });
  world = await buildGame();
  const { game: g } = world;
  const log = (line: string) => { if (line.startsWith('Bounty paid:')) receipts.push(line); };
  g.hud = new Proxy(g.hud, { get: (hud, key) => key === 'log' ? log : Reflect.get(hud, key) });
  g.state.events.on('levelUp', () => g.state.save());
});
after(close);

function start(band: number, ranged = true) {
  const g = world.game, st = g.state;
  st.d = world.mod.state.freshSave();
  st.d.level = band * 3 - 1;
  st.d.quests.q_welcome = { state: 'done', prog: [1, 1] };
  for (let i = 1; i < band; i++) st.d.flags['gate_g' + i + (i + 1)] = 1;
  if (ranged) st.giveWeapon('trainer_bow');
  g.combat.stance = ranged ? 'shooter' : 'melee';
  g.grind['refillT'].length = 0;
  g.grind.heat = 0;
  g.grind.summary();
  receipts.length = 0;
  return st.d.grind!;
}

// A new slip formerly consumed four size rolls, one choice and one salvage
// roll. A loaded one must leave the next seeded combat roll untouched.
function deal(count: number, roll: () => number) {
  const original = Math.random;
  let calls = 0;
  Math.random = () => { calls++; return roll(); };
  try { world.game.grind.ensureBounties(); }
  finally { Math.random = original; }
  assert.equal(calls, count * 6);
}

function crew(c: Camp) {
  const g = world.game, { def } = c;
  return c.slots.map((slot, i) => {
    const kind = def.mix?.[i % def.mix.length] ?? def.kind;
    return slot.mob = g.mobs.spawn(kind, { camp: c, slot: i, level: def.lo, x: def.x, z: def.z, noLoot: true });
  });
}

test('post only reachable work, with a named quarry and enough real daytime slots', async () => {
  const { game: g } = world;
  const { BANDS } = await load<typeof import('../src/world/layout')>('/src/world/layout.ts');
  const { BOUNTY, BOUNTY_DISTRICTS, KIND_NAME, BAND_KIND } = await load<typeof import('../src/data/grind')>('/src/data/grind.ts');
  const { OUTPOSTS } = await load<typeof import('../src/data/outposts')>('/src/data/outposts.ts');
  const { ENEMIES } = await load<typeof import('../src/data/enemies')>('/src/data/enemies.ts');
  const { ITEMS } = await load<typeof import('../src/data/items')>('/src/data/items.ts');
  for (const { band, name, x } of OUTPOSTS) {
    if (band > 1 && band < 6) assert.deepEqual(BOUNTY_DISTRICTS[band].post, { name, x });
    for (const [id] of ENEMIES[BAND_KIND[band]].salvage) {
      assert.equal(BOUNTY.salvage[id], ITEMS[id].name);
      assert.equal(BOUNTY.stack, ITEMS[id].stack);
    }
  }
  const st = g.state;
  const s = start(1, false);
  st.d.level = 1;
  delete st.d.quests.q_welcome;
  deal(0, Math.random);
  assert.equal(s.bounties.length, 0);
  st.d.quests.q_welcome = { state: 'done', prog: [1, 1] };
  deal(3, () => .99);
  assert.ok(s.bounties.every(b => ['camp', 'hunt', 'break', 'band'].includes(b.kind)));
  st.d.level = 9;
  deal(0, Math.random);
  assert.equal(s.bountyBand, 1, 'locked Docks and Heights');
  st.d.level = 10;
  deal(3, Math.random);
  assert.equal(s.bountyBand, 4, 'the service gate is a real way in');

  let seed = 412;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (const band of BANDS) {
    const seen = new Set<string>();
    for (const ranged of [false, true]) {
      const s = start(band.id, ranged);
      for (let i = 0; i < 100; i++) {
        s.bounties = [];
        deal(3, random);
        assert.equal(s.bountyBand, band.id);
        assert.equal(new Set(s.bounties.map(b => b.kind)).size, 3);
        assert.deepEqual(s.bounties.map(b => b.route), band.id === 1 ? ['district', 'north', 'south'] : ['district', 'west', 'east']);
        for (const b of s.bounties) {
          seen.add(b.kind);
          assert.notEqual(b.kind, 'elite');
          if (!ranged) assert.notEqual(b.kind, 'ranged');
          assert.ok(KIND_NAME[b.target!].some(name => b.text.includes(name)), b.text);
          assert.ok(b.text.includes(b.route === 'district' ? band.name : b.route! + ' of '), b.text);
          // Independent map cut and actual mixed slot order, not the bounty predicate.
          const x = [0, 0, 76, 172, 198, 186, 62][band.id];
          let available = 0;
          for (const { def: c } of g.mobs.camps) {
            if (c.band !== band.id || c.night) continue;
            const side = band.id === 1 ? (c.z < 0 ? 'north' : 'south') : (c.x < x ? 'west' : 'east');
            if (b.route !== 'district' && b.route !== side) continue;
            const matches = Array.from({ length: c.n }, (_, j) => c.mix?.[j % c.mix.length] ?? c.kind).filter(k => k === b.target).length;
            available += b.kind === 'camp' ? Number(c.n >= 3 && matches > 0) : matches;
          }
          assert.ok(available >= b.n, b.text);
        }
      }
    }
    assert.deepEqual([...seen].sort(), ['band', 'break', 'camp', 'hunt', 'ranged', 'rare', 'streak']);
  }
});

test('board directions point to actual day crews from the field and follow the gates from town', () => {
  const { game: g } = world, p = g.player.pos, origin = p.clone();
  const s = start(1);
  deal(3, () => 0);
  const [hunt, north, south] = s.bounties;
  try {
    p.set(15, 0, 0);
    assert.equal(g.grind.bountyLead(north), '5 day camps · nearest ~22 m NE');
    assert.equal(g.grind.bountyLead(south), '7 day camps · nearest ~18 m SE');
    p.set(26, 0, 14);
    assert.match(g.grind.bountyLead(hunt), /at a camp/);
    p.set(-22, 0, 0);
    assert.match(g.grind.bountyLead(north), /nearest ~[0-9]+ m$/);
    hunt.prog = 5;
    assert.ok(g.grind.trackerLine().includes('Bounty 5/8'));
  } finally { p.copy(origin); }
});

test('a full crew cannot settle three one-short orders, even across stagger, kill and camp events', () => {
  const { game: g } = world;
  for (const c of g.mobs.camps) {
    const s = start(c.def.band);
    // Request a hunt, a stagger order and a timed clear on the other side.
    const rolls = [0, .29, .6];
    let n = 0;
    deal(3, () => rolls[Math.floor(n++ / 6)]);
    const orders = s.bounties;
    assert.deepEqual(orders.map(b => b.kind), ['hunt', 'break', 'camp']);
    for (const b of orders) b.prog = b.n - 1;
    const members = crew(c);
    for (const m of members) {
      m.state = 'chase';
      // Drag different members across the line in opposite directions.
      m.pos.set(m.id % 2 ? 11 : 245, 0, m.id % 2 ? -55 : 55);
      m.forceBreak();
      m.takeDot(1e6, 0xffffff);
      g.mobs.remove(m);
    }
    const where = [c.def.band, c.def.x, c.def.z].join(',');
    assert.ok(s.bountiesDone <= 2, where);
    assert.equal(receipts.length, s.bountiesDone);
    assert.equal(s.bounties.length + s.bountiesDone, 3);
    assert.equal(s.camps, Number(c.def.n >= 3), where);
    const paid = orders.filter(b => b.prog === b.n);
    assert.equal(paid.length, s.bountiesDone);
    for (const b of paid) assert.ok(receipts.some(r => r.includes(b.text)));
    if (c.def.band === 1) assert.equal(paid.length, 2, 'one honest overlap on both sides of East Gate');
    if (c.def.band === 6 && c.def.n < 3) assert.ok(!paid.some(b => b.kind === 'camp'));
  }
});

test('old three-way shooter overlap keeps every tally and settles both real matches in one save', async () => {
  const { game: g, mod } = world, st = g.state;
  const { xpToNext } = await load('/src/data/balance.ts');
  const { boardPanel } = await load<typeof import('../src/ui/panels/board')>('/src/ui/panels/board.ts');
  for (const id of [1, 6]) {
    const old = start(id);
    old.bountyBand = id;
    old.bountyId = 51;
    old.bounties = (['hunt', 'band', 'ranged'] as const).map((kind, i): Bounty => ({
      id: 48 + i, kind, band: id, target: kind === 'hunt' ? (id === 1 ? 'mite' : 'sentry') : undefined,
      n: [10, 16, 8][i], prog: [9, 15, 7][i], text: 'Old posting', xp: 10, scrip: 45, item: ['wire', 2],
    }));
    st.d = mod.state.parseSave(JSON.stringify({ ...st.d, v: id === 1 ? 2 : 3 }))!;
    const s = st.d.grind!;
    deal(0, Math.random);
    const terms = ({ id, prog, n, xp, scrip, item }: Bounty) => ({ id, prog, n, xp, scrip, item });
    assert.deepEqual(s.bounties.map(terms), old.bounties.map(terms));
    assert.equal(s.bountyId, 51);
    const posted = structuredClone(s.bounties);
    const body = { innerHTML: '', scrollTop: 12 };
    const view = boardPanel.make({ game: g, body, setTabs() {}, setFoot() {} } as unknown as Host, {});
    view.render();
    for (const b of posted) {
      assert.ok(body.innerHTML.includes(b.text) && body.innerHTML.includes(g.grind.bountyNote(b)));
      assert.ok(body.innerHTML.includes(b.prog + ' / ' + b.n));
      assert.ok(body.innerHTML.includes(g.grind.bountyLead(b)));
    }
    assert.match(body.innerHTML, /Copper Wire ×2/);
    st.d.xp = xpToNext(st.d.level) - 1;
    st.d.inv.wire = 98;
    view.update!(0);
    assert.match(body.innerHTML, /Copper Wire ×2 · room for 1/);
    const wallet = st.d.scrip;
    st.save();
    const c = g.mobs.camps.find(c => c.def.band === id && c.def.x === (id === 1 ? 26 : 98))!;
    const members = crew(c);
    g.grind.onKill(members[0], 1);
    for (const m of members) g.mobs.remove(m);
    assert.equal(s.bountiesDone, 2);
    assert.equal(receipts.length, 2);
    assert.equal(receipts.filter(r => r.includes('+1 Copper Wire')).length, 1);
    assert.equal(receipts.filter(r => r.includes('+2 Copper Wire')).length, 0);
    assert.deepEqual(s.bounties, [posted[1]]);
    assert.equal(st.d.scrip, wallet + 90);
    assert.equal(st.d.xp, 19);
    assert.equal(s.field, 31);
    assert.equal(st.count('wire'), 99);
    const loaded = mod.state.State.load()!;
    assert.deepEqual(loaded.grind, s);
    assert.equal(loaded.scrip, st.d.scrip);
    assert.equal(loaded.xp, st.d.xp);
    assert.equal(loaded.inv.wire, 99);
    assert.deepEqual(g.grind.summary().refill, [40, 40]);
    g.grind.update(39);
    view.update!(0);
    assert.match(body.innerHTML, /In 1 s/);
    assert.equal(body.scrollTop, 12);
    g.grind.update(1);
    assert.equal(s.bounties.length, 3);
    assert.equal(new Set(s.bounties.map(b => b.route)).size, 3);
    assert.deepEqual(s.bounties[0], posted[1]);
    st.d = loaded;
    deal(2, () => .5);
    assert.deepEqual(st.d.grind!.bounties[0], posted[1]);
    assert.equal(st.d.grind!.bountiesDone, 2);
    assert.equal(st.d.scrip, wallet + 90);
  }
});

test('a mixed clear and the final quarry pay together even when that kill opens the next district', async () => {
  const { game: g, mod } = world, st = g.state;
  const { xpToNext } = await load('/src/data/balance.ts');
  const s = start(2);
  st.d.flags.gate_g23 = 1;
  const rolls = [0, .72, 0];
  let n = 0;
  deal(3, () => rolls[Math.floor(n++ / 6)]);
  const [hunt, camp] = s.bounties;
  assert.equal(hunt.kind, 'hunt');
  assert.equal(camp.kind, 'camp');
  assert.equal(camp.target, 'mite');
  const c = g.mobs.camps.find(c => c.def.x === 58 && c.def.z === 100)!;
  const members = crew(c).reverse();
  assert.equal(members.at(-1)!.kind, 'pallet');
  for (const m of members.slice(0, -1)) {
    m.alive = false;
    g.grind.onKill(m, 1);
  }
  hunt.prog = hunt.n - 1;
  camp.prog = camp.n - 1;
  const wallet = st.d.scrip;
  st.d.xp = xpToNext(5) - 1;
  g.grind.onKill(members.at(-1)!, 1);
  for (const m of members) g.mobs.remove(m);
  assert.equal(s.bountiesDone, 2);
  assert.equal(s.bountyBand, 3);
  assert.equal(s.bounties.length, 1);
  assert.equal(s.bounties[0].band, 3);
  assert.deepEqual(g.grind.summary().refill, [40, 40]);
  assert.equal(receipts.length, 2);
  const loaded = mod.state.State.load()!;
  assert.equal(loaded.scrip, wallet + hunt.scrip + camp.scrip);
  assert.equal(loaded.grind!.bountiesDone, 2);
});

test('gate rematches accept only their own elite ID, including the workshop stand-in', () => {
  const { game: g } = world, st = g.state;
  const gates = g.mobs.elites.filter(e => e.def.gate);
  assert.equal(gates.length, 6);
  for (const { def: e } of gates) {
    const s = start(e.level / 3);
    st.d.kills[e.id] = 1;
    st.d.flags['shift_relieved_' + e.id] = 1;
    deal(3, () => .999);
    const [b] = s.bounties;
    assert.equal(b.kind, 'elite');
    assert.equal(b.target, e.id);
    assert.ok(b.text.includes(e.name));
    assert.match(g.grind.bountyNote(b), /Stand-ins/);
    const options = { x: e.x, z: e.z, level: e.level, variant: e.variant, noLoot: true };
    const impostor = g.mobs.spawn(e.kind, { ...options, name: e.name });
    g.grind.onKill(impostor, 1);
    g.mobs.remove(impostor);
    assert.equal(b.prog, 0);
    const standIn = g.mobs.spawn(e.kind, { ...options, elite: e });
    assert.ok(standIn.name.includes('Stand-in'));
    g.grind.onKill(standIn, 1);
    g.mobs.remove(standIn);
    assert.equal(s.bountiesDone, 1);
    assert.equal(b.item![1], 3);
    assert.ok(receipts[0].includes(e.name));
    assert.equal(receipts.length, 1);
  }
});

test('loose prey, rare variants, shooter stance and a streak already in progress follow the posted rule', () => {
  const { game: g } = world;
  const s = start(2);
  const kill = (kind: 'mite' | 'pallet', x: number, z: number, rare = false) => {
    const m = g.mobs.spawn(kind, { level: 5, x, z, noLoot: true, variant: rare ? 'rare' : 'normal' });
    g.grind.onKill(m, 1);
    g.mobs.remove(m);
  };
  let draws = 0;
  deal(3, () => draws++ === 0 ? .5 : 0);
  const [hunt] = s.bounties;
  assert.equal(hunt.n, 10);
  hunt.prog = 9;
  kill('pallet', 140, 180);
  assert.equal(hunt.prog, 9);
  kill('pallet', 62, 101);
  assert.match(receipts[0], /^Bounty paid: Scrap 10 Pallet Jacks/);

  start(2);
  deal(3, () => .75);
  const [poster] = g.grind.summary().bounties;
  assert.match(poster.text, /Pallet Royale/);
  kill('mite', 62, 101, true);
  kill('pallet', 62, 101);
  assert.equal(poster.prog, 0);
  kill('pallet', 62, 101, true);
  assert.equal(poster.prog, 1);

  for (const [kind, choice] of [['ranged', .6], ['streak', .99]] as const) {
    const s = start(2);
    deal(3, () => choice);
    const [b] = s.bounties;
    assert.equal(b.kind, kind);
    g.combat.stance = 'melee';
    kill('pallet', 62, 101);
    assert.equal(b.prog, 0);
    g.combat.stance = 'shooter';
    g.grind.heat = 9;
    kill('pallet', 62, 101);
    assert.equal(b.prog, 1);
    kill('pallet', 62, 101);
    assert.equal(b.prog, 2);
  }
});

test('the board and receipt count only XP and parts that fit at the cap', async () => {
  const { game: g } = world, st = g.state;
  const { xpToNext } = await load('/src/data/balance.ts');
  const s = start(6);
  st.d.level = 19;
  st.d.xp = xpToNext(19) - 3;
  deal(3, () => 0);
  const [hunt] = s.bounties;
  assert.equal(g.grind.bountyXp(hunt), 3);
  hunt.prog = hunt.n - 1;
  const [item] = hunt.item!;
  st.d.inv[item] = 99;
  const m = g.mobs.spawn('sentry', { level: 18, x: 98, z: -136, noLoot: true });
  g.grind.onKill(m, 1);
  g.mobs.remove(m);
  assert.equal(st.d.level, 20);
  assert.equal(st.count(item), 99);
  assert.equal(g.grind.bountyXp(s.bounties[0]), 0);
  assert.ok(receipts[0].endsWith(`(+3 XP, +${hunt.scrip} scrip).`));
});

test('a kill at the level cap shows only credited XP, even when crossing two levels', async () => {
  const { game: g } = world, st = g.state, hud = g.hud;
  const { xpToNext } = await load<typeof import('../src/data/balance')>('/src/data/balance.ts');
  start(6);
  st.d.level = 18; st.d.xp = xpToNext(18) - 2;
  const remaining = xpToNext(19) + 2;
  assert.equal(st.rewardXp(remaining * 2), remaining);
  assert.equal(st.rewardXp(7), 7);
  st.d.level = 19; st.d.xp = xpToNext(19) - 3;
  const floats: string[] = [], paid: number[] = [];
  const off = st.events.on('xp', e => { if (e.src === 'kill') paid.push(e.amount); });
  g.hud = new Proxy(hud, { get: (o,k) => k === 'damage'
    ? (_: unknown, text: string, kind: string) => { if (kind === 'xp') floats.push(text); } : Reflect.get(o,k) });
  try {
    for (let n = 0; n < 2; n++) {
      const m = g.mobs.spawn('sentry', { level: 18, x: 98, z: -136, noLoot: true });
      g.mobs.onKill(m); g.mobs.remove(m);
    }
    assert.equal(st.d.level,20);
    assert.equal(st.d.xp,0);
    assert.deepEqual(paid,[3]);
    assert.deepEqual(floats,['+3 XP']);
  } finally { g.hud = hud; off(); }
});

test('Lucky Lid points north toward lower Z and south toward higher Z, then pays the named order', () => {
  const { game: g } = world, p = g.player.pos, origin = p.clone(), hud = g.hud;
  const random = Math.random, log: string[] = [], toast: string[] = [];
  g.hud = new Proxy(hud, {
    get(h, key) {
      if (key === 'log') return (line: string) => { log.push(line); h.log(line); };
      if (key === 'toast') return (title: string, _kind: string, detail: string) => toast.push(title + ' ' + detail);
      return Reflect.get(h, key);
    },
  });
  try {
    for (const [z, dir] of [[62, 'north'], [-62, 'south']] as const) {
      const s = start(1);
      deal(3, () => .75);
      const [rare] = s.bounties;
      assert.match(rare.text, /Lucky Lid/);
      p.set(26, 0, z);
      // Pick the first eligible day camp at (26, 14). Skip delayed chatter.
      let first = true;
      Math.random = () => { if (first) { first = false; return 0; } return .8; };
      log.length = toast.length = 0;
      assert.ok(g.grind['spawnRare']());
      const m = g.grind.rare!;
      assert.equal(m.pos.z < p.z, dir === 'north');
      assert.ok(toast.some(t => t.includes('Rare spotted: Lucky Lid') && t.includes(' m ' + dir)));
      assert.ok(log.some(t => t.includes('Rare spotted: Lucky Lid') && t.includes(dir + ' of you')));
      g.grind.onKill(m, 1);
      g.mobs.remove(m);
      assert.equal(rare.prog, 1);
      assert.equal(receipts.length, 1);
      assert.ok(receipts[0].includes('Lucky Lid'));
    }
  } finally { Math.random = random; g.hud = hud; p.copy(origin); }
});
