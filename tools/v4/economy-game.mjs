// Run the game's reward handlers in the test suite's memory-only browser.
// Skip rendering, collisions and AI. Each foe is an input to Mobs.onKill.
import assert from 'node:assert/strict';
import { Object3D } from 'three';
import { load, close } from '../../tests/built-world.ts';
export { close };

const source = path => load('/src/' + path + '.ts');
export const balance = await source('data/balance');
export const { BANDS } = await source('world/layout');
export const { QUESTS, QUEST_BY_ID, MAIN_QUESTS, RELIEF, CONTRACTS } = await source('data/quests');
export const { CAMPS, ENEMIES, ELITES } = await source('data/enemies');
export const { WEAPONS, WEAPON_ORDER } = await source('data/weapons');
export const { ITEMS } = await source('data/items');
export const { UPGRADES } = await source('data/upgrades');
export const { CLOCK, clockLevel, repairClock, KEEPSAKES, restoreKeepsakes, changeWear, wearing } = await source('data/economy');
export const { BOARDS_ALL } = await source('data/quests-field');
export const { COURSE_PARS, OT, SHIFT } = await source('data/overtime');
export const { ENTRIES, SETS, EXCHANGE } = await source('data/tally');
export const { State, freshSave } = await source('systems/state');
const { Mobs, Camp } = await source('systems/mobs');
const { Grind } = await source('systems/grind');
const { Quests } = await source('systems/quests');
const { JobBoards } = await source('systems/objectives/boards');
const { awardCourse } = await source('systems/world');
const { Overtime } = await source('systems/overtime/index');
const { Tally } = await source('systems/tally');
const { ZoneEvents } = await source('systems/events');
const { shopPanel, tinkerPanel } = await source('ui/panels/shop');
const { Vault } = await source('world/vault');
const { East } = await source('world/east');

export function seeded(seed, run) {
  const random = Math.random;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  try { return run(); } finally { Math.random = random; }
}

const noop = () => {};
const quiet = new Proxy({}, { get: () => noop });
export function game(save = freshSave()) {
  const st = new State();
  st.d = structuredClone(save);
  assert.equal(st.xpBoost, 1);
  const g = {
    state: st, time: 0, player: { pos: { x: 0, y: 0, z: 0 } },
    hud: { hud: document.createElement('div'), notices: quiet }, fx: quiet, cameraRig: { shake: noop },
    terrain: { h: () => 0 }, combat: { usePotion: noop, hurtPlayer: noop, stance: 'melee' },
    interact: { list: [], add: noop }, hooks: {}, pois: [], plateFns: [],
    addSystem: noop, haptic: noop, sfx: noop, npcName: id => id,
  };
  g.hud = new Proxy(g.hud, { get: (obj, k) => obj[k] ?? noop });
  g.mobs = new Mobs(g);
  g.quests = new Quests(g);
  g.boards = new JobBoards(g);
  g.grind = new Grind(g);
  // Omit the Tally constructor's world geometry. Retain its real polling and set payouts.
  g.tally = Object.assign(Object.create(Tally.prototype), { game: g, entries: ENTRIES, names: new Map(), seen: new Set(), pollT: 0 });
  g.overtime = new Overtime(g);
  const host = {
    game: g, body: { querySelectorAll: () => [], querySelector: () => null, addEventListener: noop }, setTabs: noop, setFoot: noop,
    // The model commits its planned transaction, including reserved stock, in the current step.
    // economy-buyers.test.mjs covers real async confirmation, cancellation and changes in stock.
    confirm: () => ({ then: resolve => resolve(true) }),
  };
  g.shop = shopPanel.make(host);
  g.pim = tinkerPanel.make(host);
  g.loot = { showDelivery: noop, item: (_, id, n = 1) => st.addItem(id, n), scrip: (_, n) => st.addScrip(n) };
  g.tick = seconds => {
    // Quarter-second steps for streak grace and bounty refill. No ambient spawns.
    for (let t = 0; t < seconds; t += .25) g.grind.update(Math.min(.25, seconds - t));
    g.time += seconds;
  };
  g.kill = (kind, level, variant = 'normal', extra = {}) => {
    const def = ENEMIES[kind], pos = g.player.pos;
    const mob = { kind, def, pos, name: def.name, level, variant, xpMul: 1, isBoss: !!def.boss,
      center: v => v.copy(pos), ...extra };
    if (extra.namedRare) g.grind.rare = mob;
    if (extra.champion) g.grind.champ = mob;
    g.mobs.onKill(mob);
    if (mob.elite?.gate) st.setFlag('gate_' + mob.elite.gate);
  };
  g.clear = (def, interval, variant = () => Math.random() < .06 ? 'rare' : 'normal') => {
    const camp = new Camp(def);
    g.player.pos = { x: def.x, y: 0, z: def.z };
    for (const [i, slot] of camp.slots.entries()) {
      const kind = def.mix?.[i % def.mix.length] ?? def.kind;
      const level = def.lo + Math.floor(Math.random() * (def.hi - def.lo + 1));
      slot.mob = { kind, level, variant: variant(), alive: true };
    }
    for (const { mob } of camp.slots) {
      g.tick(interval);
      mob.alive = false;
      g.kill(mob.kind, mob.level, mob.variant, { camp });
    }
  };
  g.course = (par, value) => {
    const key = par.score ? 'hover_score' : par.id;
    const pb = par.score ? value > (st.d.pbs[key] ?? 0) : value < (st.d.pbs[key] ?? Infinity);
    if (pb) st.d.pbs[key] = value;
    awardCourse(g, par.id, par.score ? 60 : value, pb, !par.score || value > 0);
  };
  g.drop = (band, variant) => {
    const zone = Object.assign(Object.create(ZoneEvents.prototype), { game: g, on: quiet, forget: noop });
    const event = { phase: 'revealing', level: Math.min(band.hi, Math.max(band.lo, st.d.level)), variant, band };
    zone.pay(event);
    assert.equal(event.phase, 'opened');
    const wallet = st.d.scrip;
    zone.pay(event);
    assert.equal(st.d.scrip, wallet, 'drop paid twice');
  };
  return g;
}

// Use the actual wave scripts, collecting their spawns instead of creating rigs.
export function waves(g, vault) {
  const pending = [], mocks = {
    ...g, mobs: { after: (_t, _owner, fn) => fn(), spawn: (kind, opts) => {
      const unit = { kind, ...opts };
      pending.push(unit);
      return unit;
    } },
  };
  const room = Object.assign(Object.create((vault ? Vault : East).prototype), {
    game: mocks, stage: 'combat', waveMobs: [], gMobs: [], bell: quiet,
  });
  for (let i = 0; i < (vault ? 3 : 5); i++) {
    room.spawnWave(i);
    for (const m of pending.splice(0)) {
      g.tick(3);
      g.kill(m.kind, m.level, m.variant, { xpMul: m.xpMul });
    }
  }
}

const { GAUNTLET } = await source('world/layout');
const { Arena } = await source('world/arena');
const { startFinds } = await source('world/dressing/finds');

// Trigger the production boss rewards separately from the kill itself.
// Keep the arena's auto-banked film payout distinct from its optional box.
export function victory(g, vault) {
  if (vault) {
    const room = Object.assign(Object.create(Vault.prototype), {
      game: { ...g, slowMo: noop, mobs: { clear: noop, after: noop,
        spawn: (_kind, opts) => ({ ...opts, takeHit: noop }) } },
      checkpoint: noop, setDoor: noop, exam: quiet, chest: {},
    });
    room.startBoss();
    assert.equal(room.warden.level, 12);
    room.warden.onDeath();
  } else {
    Arena.prototype.onTitanDeath.call({
      game: { ...g, player: { pos: g.player.pos, invuln: 0 }, combat: quiet,
        cameraRig: quiet, slowMo: noop, hitStop: noop, renderer: { post: { flash: quiet } } },
      titan: { pos: g.player.pos }, deathPos: quiet, timers: [], vents: [], ductBeds: [],
      dropShield: noop, shield: {}, tether: {}, bolt: {}, drops: [],
    });
  }
}

export function strongbox(g, vault) {
  const chest = new Object3D();
  const room = { game: g, chest, stage: 'done' };
  (vault ? Vault : Arena).prototype.loot.call(room);
  assert.ok(room.looted);
}

export function finishGauntlet(g) {
  g.player.pos = { x: GAUNTLET.x, y: 0, z: GAUNTLET.z };
  const room = Object.assign(Object.create(East.prototype), {
    game: { ...g, slowMo: noop }, gState: 'fight', gWave: 4, gDelay: 0, gMobs: [], bell: quiet,
  });
  room.updateGauntlet(.1);
  assert.ok(g.state.flag('gauntlet_clear'));
}

// A high and a low nook per band, with a cog at each stop. Use the live
// interaction closures, including once flags and the delayed chest payment.
export function finds(g) {
  const chests = [], cogs = [], prompts = [], systems = [];
  for (const { id: band } of BANDS) for (const i of [0, 1]) {
    const spot = { band, x: band * 100 + 10 * i, y: 1, z: 0, yaw: 0 };
    chests.push({ ...spot, id: 'chest_b' + band + '_' + i, rare: !i });
    cogs.push({ ...spot, id: 'cog_b' + band + '_' + i });
  }
  startFinds({ ...g, scene: quiet, interact: { add: p => prompts.push(p) }, addSystem: s => systems.push(s) },
    { anchors: {} }, { chests, cogs, vistas: [] });
  return (band, i) => {
    const c = chests.find(c => c.id === 'chest_b' + band + '_' + i);
    const prompt = prompts.find(p => p.id === 'dress#' + c.id);
    assert.ok(prompt.enabled());
    g.player.pos = c;
    prompt.onUse();
    for (const sys of systems) sys.update(.5, .5);
    assert.ok(!prompt.enabled());
  };
}
