// Exercise the real injected bot parts against the same data the build exports.
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { installStorage } from './fake-storage';
import { MAIN_QUESTS, QUESTS, QUEST_BY_ID, RELIEF } from '../src/data/quests';
import { STATIONS } from '../src/data/shift';
import { UPGRADES } from '../src/data/upgrades';
import { WEAPONS } from '../src/data/weapons';
import { xpToNext } from '../src/data/balance';
import { State } from '../src/systems/state';
import { SCENE_IDS } from '../src/systems/scene-script';
import { auditContinuation, auditRoute } from '../tools/bot/verify-route.mts';
import { keepBackup, recoverSlots, runKeys, runTarget, snapshotLabels } from '../tools/bot/save-backup.mjs';

const environment = globalThis as any;
const book = { MAIN_QUESTS, QUESTS, QUEST_BY_ID, UPGRADES, WEAPONS, xpToNext };
const page = environment.window = {
  game: {
    state: null as unknown as State, botData: async () => book,
    terrain: { h: () => 0 }, quests: { active: () => [], progress: () => [] as number[] },
    player: { pos: { x: -30, y: 0, z: 0 } },
  },
} as any;
const game = page.game;
let bot: any;
before(async () => {
  installStorage();
  game.state = new State();
  environment.location = { href: 'http://localhost/' };
  environment.requestAnimationFrame = () => {};
  await import('../tools/bot/00-core.js');
  await import('../tools/bot/07-forensics.js');
  await import('../tools/bot/20-combat.js');
  await import('../tools/bot/30-ui.js');
  await import('../tools/bot/40-quests.js');
  await import('../tools/bot/60-main.js');
  await import('../tools/bot/checkpoints.js');
  bot = page.__pb;
  bot.main = bot.hook = () => {};
  await bot.start({ from: 'fresh', runId: 'story', story: true });
});

test('named targets stay selected in reach but cannot be hit through a gate or on reset', () => {
  const escort = { __d: 4, hp: 20, maxHp: 100 };
  const boss = { __d: 20, hp: 400, maxHp: 500, isBoss: true };
  const crowd = [escort, boss];
  assert.equal(bot.pickTarget(crowd), escort);
  assert.equal(bot.pickTarget(crowd, null, boss), boss);
  assert.equal(bot.pickTarget([escort], null, boss), escort);
  boss.__d = 25;
  assert.equal(bot.pickTarget(crowd, null, boss), escort);
});

test('death logging preserves the real hazard and advice, including the finishing hit', () => {
  installStorage();
  const st = game.state = new State();
  const { player } = game;
  const from = { x: 1, y: 0, z: 2 };
  const source = [100, from, 6, null, false, 'Dropped load', 'Step clear of the hoist'];
  game.time = 41;
  game.mobs = { list: [] };
  game.player = { teleport: () => {}, pos: { ...from, clone: () => ({ set: () => ({ project: () => from }) }) } };
  game.combat = { hurtPlayer(...args: any[]) {
    assert.deepEqual(args, source);
    this.lastHurt = { by: args[5], avoid: args[6], t: game.time };
    st.d.hp = 0;
    st.events.emit('playerDeath', {});
    return true;
  } };
  try {
    bot.installForensics();
    assert.equal(game.combat.hurtPlayer(...source), true);
    const death = bot.rep.deathLog[0];
    assert.deepEqual(death.lastHurt, { by: source[5], avoid: source[6], ago: 0 });
    assert.equal(death.hits.length, 1);
    assert.equal(death.hits[0].by, source[5]);
    assert.equal(death.hits[0].avoid, source[6]);
  } finally {
    game.player = player;
    delete game.combat; delete game.mobs;
  }
});

test('archive labels follow durable milestones and never fall back across New Game', () => {
  const d = JSON.stringify({ level: 19, flags: { shift_chapter: 12, shift_road: 1, gauntlet_clear: 1 } });
  assert.deepEqual(snapshotLabels(['fresh', d]), []);
  assert.deepEqual(snapshotLabels([null, d]), ['level-19','chapter-12','courts-clear','titan-road']);
  assert.deepEqual(snapshotLabels([JSON.stringify({level:2,flags:{}}),d]), ['level-02']);
});

test('the offline route audit rejects boost, early hand-ins, missing receipts and mixed archives', () => {
  installStorage();
  const d = new State().d, runId = 'sample', url = 'http://localhost/?q=low';
  const build = { runId, url, entry: 'http://localhost/assets/index-example.js' };
  const reported: any = {
    runId, url, boost: 1, startMode: 'fresh', startLevel: 1, startPlayTime: 0, gameSec: 200,
    outcome: { result: 'complete', level: 20, titanDead: true, titanAt: { game: 125 } },
    route: { chapter: 13, crack: 5, door: true, card: true, hearts: 1, installed: false, films: SCENE_IDS },
    levels: {}, quests: {}, cardAt: { game: 142 },
  };
  d.level = 20;
  d.kills.titan = 1;
  d.inv.shift_heart = 1;
  d.flags = { shift_chapter:13, shift_crack:5, shift_trail:1, gauntlet_clear:1, shift_road:1, titan_dead:1, zone_card:1 };
  for (const s of STATIONS) d.flags[s.flag] = 1;
  for (const name of Object.values(RELIEF)) d.flags['shift_relieved_' + name] = 1;
  for (const name of SCENE_IDS) d.flags[name === 'arrival' ? 'cine_open' : 'film_' + name] = 1;
  for (let i = 1; i <= d.level; i++) reported.levels[i] = { game: (i - 1) * 5 };
  MAIN_QUESTS.forEach((q, i) => {
    d.quests[q] = { state: 'done', prog: QUEST_BY_ID[q].objectives.map(o => o.n) };
    reported.quests[q] = { accept: { game: i * 10 }, turnIn: { game: i * 10 + 9 } };
  });
  const audit = () => auditRoute(reported, build, {
    runId, keys: runKeys(1), slots: [JSON.stringify(d), null, JSON.stringify({ rep: reported })],
  }, true);
  assert.deepEqual(audit().issues, []);
  const archive = (rep: any, level: number, playTime: number) => ({
    report:rep, build:{ ...build,runId:rep.runId },
    snapshot:{ runId:rep.runId, keys:runKeys(1), slots:[JSON.stringify({ ...d,level,playTime }),null,JSON.stringify({rep})] },
  });
  const first = archive({ ...reported, story:true, outcome:{ ...reported.outcome,level:18 } },18,200);
  const later = archive({ ...reported, story:true, runId:'continued', throughLevel:20, startMode:'resume',
    startPlayTime:201, startLevel:18,levels:{ 19:{game:32},20:{game:73} } },20,272);
  assert.deepEqual(auditContinuation(first,later,first.snapshot).issues,[]);
  const swapped = structuredClone(first.snapshot);
  swapped.slots[0] = JSON.stringify({ ...JSON.parse(swapped.slots[0]!),xp:333 });
  assert.match(auditContinuation(first,later,swapped).issues.join(' '),/opening character/);
  reported.boost = 10;
  reported.quests.q_titan.accept.game = 118;
  d.flags.film_return = 2;
  delete d.flags.zone_card;
  d.inv.shift_heart++;
  build.runId = 'other';
  const failures = audit().issues.join('\n');
  for (const problem of [/IDs disagree/, /Boost/, /zone_card/, /scene return/, /Heart/, /hand-in q_titan/])
    assert.match(failures, problem);
});

test('the runner uses the game’s review slot for URL and CLI boosts', () => {
  const base = 'http://localhost/?q=low';
  assert.equal(runTarget(base + '&boost').boost, 10);
  assert.equal(runTarget(base + '&boost=12.12').boost, 12.1);
  assert.equal(runTarget(base + '&boost=20', '1').url, base);
  assert.equal(runTarget(base, '500').boost, 50);
  assert.throws(() => runTarget(base, '1.01'));
  assert.throws(() => runTarget(base, 'typo'));
});

test('a browser restart preserves both save generations without overwriting surviving slots', () => {
  const id = 'run', report = (runId: string, gameSec: number) => JSON.stringify({ rep: { runId, gameSec } });
  for (const n of [1, 20]) {
    const keys = runKeys(n), suffix = n === 1 ? '' : '.boost';
    assert.deepEqual(keys, ['cratefall.save.v3' + suffix, 'cratefall.save.v2' + suffix, 'cratefall.bot.report']);
    const imported = keepBackup(null, [null, 'before upgrade', report(id, 1)], id);
    const saved = keepBackup(imported, ['hero', null, report(id, 2)], id);
    assert.deepEqual(recoverSlots(keys, saved, [null, null, null], id).sheets,
      [[keys[0], 'hero'], [keys[1], 'before upgrade']]);
    const recovered = recoverSlots(keys, saved, ['fresh', null, report(id, 3)], id);
    assert.deepEqual(recovered.sheets, [[keys[1], 'before upgrade']]);
    assert.deepEqual(JSON.parse(recovered.report).rep, { runId: id, gameSec: 3, restores: 1 });
    assert.equal(recoverSlots(keys, saved, ['future', 'old', report(id, 4)], id), null);
    assert.equal(recoverSlots(keys, saved, [null, null, report('other', 1)], id), null);
    assert.equal(recoverSlots(keys, saved, undefined, id), null);
  }
});

test('the fourth beacon can be lit when its prompt appears mid-fight', async () => {
  const { goTo, fight, use } = bot;
  const spot = { id: 'beacon#3', pos: { x: 176, z: -62 }, radius: 3.6 };
  game.interact = { list: [spot], current: null };
  const taps: string[] = [];
  try {
    bot.goTo = async () => 'combat';
    bot.fight = async (o: any) => {
      assert.equal(o.until(), false);
      game.interact.current = spot;
      assert.equal(o.until(), true);
    };
    bot.use = async (id: string) => { taps.push(id); return true; };
    assert.equal(await bot.goUse(spot.id), true);
    assert.deepEqual(taps, [spot.id]);
  } finally {
    Object.assign(bot, { goTo, fight, use });
    delete game.interact;
  }
});

test('the next work prompt wins over shopping only after the previous objective is met', () => {
  installStorage();
  game.state = new State();
  const { quests } = game;
  const { story } = bot;
  let ready = false, enabled = true;
  const spot = { id: 'shift_vault_log', pos: { ...game.player.pos }, enabled: () => enabled };
  try {
    bot.story = new Set(MAIN_QUESTS);
    game.quests = { active: () => [QUEST_BY_ID.q_vault], progress: () => [+ready, 0] };
    game.interact = { list: [spot] };
    game.east = { gState: 'idle' };
    game.mobs = { elites: [] };
    assert.equal(bot.workNearby(), null);
    ready = true;
    assert.equal(bot.workNearby()?.goalKey, 'q_vault:flag:shift_vault_log');
    enabled = false;
    assert.equal(bot.workNearby(), null);
    enabled = true;
    spot.pos.x += 100;
    assert.equal(bot.workNearby(), null);
  } finally {
    game.quests = quests;
    bot.story = story;
    delete game.interact; delete game.east; delete game.mobs;
  }
});

test('the story report distinguishes scenes that finished from those still owed', () => {
  installStorage();
  const st = game.state = new State();
  st.setFlag('cine_open');
  st.setFlag('film_order', 2);
  st.setFlag('shift_chapter', 7);
  st.setFlag('shift_crack', 3);
  bot.scanQuests();
  assert.deepEqual(bot.rep.route.films, ['arrival']);
  assert.deepEqual(bot.rep.route.pending, ['order']);
  assert.equal(bot.rep.route.door, false);
  assert.equal(bot.rep.route.card, false);
  st.setFlag('film_order');
  bot.scanQuests();
  assert.deepEqual(bot.rep.route.films, ['arrival', 'order']);
  assert.deepEqual(bot.rep.route.pending, []);
});

test('a high ledge is not a hunting shortcut at Rivet Row', async t => {
  const idle = { alive:true, state:'idle', pos:{ x:-24, y:10, z:0 }, targetable:true, level:game.state.d.level };
  t.mock.method(bot, 'mobs', (_r: number, pred: (m: unknown) => boolean) => {
    assert.equal(pred(idle), false);
    assert.equal(pred({ ...idle, pos:{ ...idle.pos,y:1 } }), true);
    assert.equal(pred({ ...idle, aggro:true }), true);
    return [];
  });
  t.mock.method(bot, 'pickCamp', () => null);
  assert.equal(await bot.huntOnce({ xp:true }), false);
});

test('story mode declines side jobs and uses the real prompts in order', async t => {
  const durations: number[] = [];
  t.mock.method(bot, 'sleep', async (dt: number) => { durations.push(dt); });
  game.quests.forGiver = () => ({ ready: [], offer: [QUEST_BY_ID.q_411, QUEST_BY_ID.q_tour] });
  assert.deepEqual(bot.giverWork('quest_b1').offer.map((q: any) => q.id), ['q_411']);
  const visits: string[] = [];
  bot.goUse = async (id: string) => { visits.push(id); return true; };
  for (const s of STATIONS) {
    const q = QUEST_BY_ID[s.quest];
    const index = q.objectives.findIndex(o => o.on === 'flag:' + s.flag);
    game.quests.progress = () => q.objectives.map((o, i) => i < index ? o.n : 0);
    const job = bot.jobFor(q);
    assert.ok(job, s.flag);
    await job.run();
  }
  assert.deepEqual(visits, STATIONS.map(s => s.flag));
  assert.deepEqual(durations,[3,1.2]);
});

test('the shop plan quotes live prices and spends reserved parts at most once', () => {
  installStorage();
  const st = game.state = new State();
  st.d.level = 2;
  st.d.scrip = 1000;
  st.d.inv.scrap = 10;
  game.quests.active = () => [QUEST_BY_ID.q_salvage];
  const plan = () => bot.shopPlan().filter((x: any) => x.kind === 'upgrade').map((x: any) => x.id);
  // Six reserved, four usable. Forge consumes all four. Boots and bandolier
  // only cost scrip at the first fitting, so both remain available.
  assert.deepEqual(plan(), ['forge', 'kitcap', 'boots']);
  st.d.inv.scrap += 5;
  assert.deepEqual(plan(), ['forge', 'armor', 'kitcap', 'boots']);
  st.giveWeapon('trainer_bow');
  st.d.scrip = UPGRADES.find(u => u.id === 'forge')!.cost(1).scrip;
  assert.deepEqual(plan(), ['forge']);
});

test('the bot waits for the visible ending receipt and uses the return button', async () => {
  installStorage();
  const st = game.state = new State(), actions: string[] = [];
  game.panels = { current: 'ending' };
  const { act, rawUntil, tool } = bot;
  try {
    bot.act = async (action: string) => { actions.push(action); return true; };
    bot.rawUntil = async (ready: () => boolean) => ready();
    bot.tool = (name: string) => actions.push(name);
    await bot.closeUi();
    assert.deepEqual(actions, [], 'a still-fading card must remain open');
    st.setFlag('zone_card');
    await bot.closeUi();
    assert.deepEqual(actions, ['done', 'ending card']);
  } finally {
    Object.assign(bot, { act, rawUntil, tool });
    delete game.panels;
  }
});

test('all training checkpoints are contiguous main routes with the right gates and keys', async () => {
  for (const key of Object.keys(page.__pbCheckpoints())) {
    installStorage();
    const st = game.state = new State();
    assert.match(await page.__pbCheckpoint(key), /^ok/);
    const d = State.load()!;
    const chapter = d.flags.shift_chapter;
    assert.deepEqual(MAIN_QUESTS.filter(id => d.quests[id]?.state === 'done'), MAIN_QUESTS.slice(0, chapter), key);
    assert.equal(!!d.flags.shift_span, chapter >= 4, key);
    assert.equal(!!d.flags.shift_road, chapter >= 12, key);
    assert.equal(!!d.flags.zone_card, chapter >= 13, key);
    assert.equal(d.scrip, 150 * d.level, 'removed pack investment must never create an extra refund');
    if (key === 'vault') assert.equal(st.count('vault_key'), 1);
    if (chapter >= 8) assert.equal(st.flag('vault_open'), 1);
  }
});
