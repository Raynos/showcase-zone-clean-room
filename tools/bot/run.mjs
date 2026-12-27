#!/usr/bin/env node
// Playthrough bot runner. See tools/playthrough.sh for usage.
// Opens the game in its own agent-browser session, injects the bot (tools/bot/NN-*.js), watches
// it, re-injects after a page reload, takes a screenshot at every stall and writes the report.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { keepBackup, recoverSlots, runKeys, runTarget, snapshotLabels } from './save-backup.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : def; };
const flag = (name) => args.includes('--' + name);
if (flag('help') || flag('h')) {
  console.log(`usage: tools/playthrough.sh [--url <base>] [--from <checkpoint>] [--max-minutes N]
  --url <base>        game URL (default http://localhost:5174/?q=medium)
  --from <name>       fresh (default): wipe the save and play from level 1
                      resume: keep the save that is in the browser session and carry on
                      a checkpoint: l4-docks, l7-heights, l10-slag, vault, l12-slagboss, l13-rivet,
                      l16-arc, gauntlet, l19-titan, titan (set up with dev cheats, then played without)
  --max-minutes N     stop after N minutes of real time (default 180)
  --out <dir>         where the report and stall screenshots go (default shots/playthrough/<run id>)
  --scale N           device pixel ratio for the 402x874 viewport (default 1; rendering load only)
  --reload-at N       reload the page N minutes in, to prove the run resumes from the save
  --style <s>         competent (default): dodges, counters, sweeps, breakers, cover, flanks, finishers,
                      skills, perks. careless: walks in and taps attack, drinks kits below 30%, nothing else
  --boost N           play with ?boost=N (XP times N, on the game's separate boost save slot): the fast
                      full-journey run. Pacing checks run without it.
  --story             follow the Last Shift main quest chain, declining optional jobs
  --archive-state     retain raw browser slots at each chapter and level, plus the latest recovery copy
  --rejoin            with --from resume, keep this session's matching unfinished report
  --through-level N   play through the card, then continue until at least level N
  --until-level N     stop when the player reaches level N (one band's honest pacing check)
  --keep-open         leave the browser session open when the run ends (it is closed by default)
  --list              list checkpoints and exit`);
  process.exit(0);
}
const { boost, url } = runTarget(opt('url', 'http://localhost:5174/?q=medium'), opt('boost'));
const untilLevel = Number(opt('until-level', '0'));
const throughLevel = Number(opt('through-level', '0'));
if (!Number.isInteger(throughLevel) || throughLevel < 0 || throughLevel > 20 || throughLevel && untilLevel)
  throw new Error('Use --through-level 1 to 20 without --until-level');
const from = opt('from', 'fresh');
const maxMin = Number(opt('max-minutes', '180'));
const scale = opt('scale', '1');
const reloadAt = Number(opt('reload-at', '0'));
const style = opt('style', 'competent');
if (!['competent', 'careless'].includes(style)) { console.error('--style is competent or careless'); process.exit(1); }
let runId = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-') + '-' + from + (style === 'careless' ? '-careless' : '') + (boost > 1 ? '-boost' + boost : '') + (untilLevel ? '-to' + untilLevel : '');
const outDir = resolve(opt('out', join(ROOT, 'shots', 'playthrough', runId)));
const archive = flag('archive-state'), stateDir = join(outDir, 'states'), latest = join(stateDir, 'latest.json');
// The watcher polls every four seconds. A zero timeout on some native CLI
// versions tears down the session before the following command arrives.
const env = { ...process.env, AGENT_BROWSER_SESSION: process.env.PLAYTHROUGH_SESSION || 'playthrough-bot' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const attach = process.env.PLAYTHROUGH_CDP ? ['--cdp', process.env.PLAYTHROUGH_CDP] : [];
const ab = (argv, input) => execFileSync('agent-browser', [...attach, ...argv], { env, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 60000, maxBuffer: 64 << 20 }).trim();
/** Evaluate in the page. Returns the parsed value, or undefined if the page could not be reached. */
const ev = (js) => {
  try {
    const out = ab(['eval', '--stdin'], js);
    try { return JSON.parse(out); } catch { return out; }
  } catch { return undefined; }
};
const evJson = (js) => { const v = ev(js); if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch { return v; } };
const withDev = (u, on) => { const x = new URL(u); if (on) x.searchParams.set('dev', ''); else x.searchParams.delete('dev'); return x.toString().replace(/dev=(&|$)/, 'dev$1'); };
const botSource = () => readdirSync(HERE).filter((f) => /^\d\d-.*\.js$/.test(f)).sort().map((f) => readFileSync(join(HERE, f), 'utf8')).join('\n;\n');
const log = (s) => console.log(`[${new Date().toTimeString().slice(0, 8)}] ${s}`);

async function openGame(u) {
  for (let attempt = 0; attempt < 8; attempt++) {
    try { ab(['open', u]); } catch { /* retried below */ }
    for (let i = 0; i < 30; i++) {
      await sleep(1000);
      if (ev('!!(window.game && window.game.state && window.game.player && window.game.mobs)') === true) {
        const actual = ev('window.game.state.xpBoost');
        if (actual === undefined) continue;
        if (actual !== boost) throw new Error('Refusing to use a different save slot from the requested boost');
        return;
      }
    }
    log('game did not load (someone may be mid-edit): waiting 30 s and retrying');
    await sleep(30000);
  }
  throw new Error('the game never loaded at ' + u);
}
/**
 * The browser session can be torn down under us (daemon restart, crash), and its localStorage with it.
 * The runner keeps a copy of the game save and the bot's report and puts them back if they vanish, so a
 * long run is not lost. That is the bot's own save coming back, never an edited one; the report counts it.
 */
let backup = null;
const KEYS = runKeys(boost);
const readSlots = () => evJson(`JSON.stringify(${JSON.stringify(KEYS)}.map((k) => localStorage.getItem(k)))`);
function writeSnapshot(path, data) {
  // The one recovery file must survive the runner itself losing power mid-write.
  const tmp = path + '.' + process.pid + '.part';
  writeFileSync(tmp, data);
  renameSync(tmp, path);
}
function takeBackup() {
  const before = backup;
  backup = keepBackup(backup, readSlots(), runId);
  if (!archive || !backup || before === backup) return;
  const data = JSON.stringify({ runId, keys: KEYS, slots: backup, at: new Date().toISOString() });
  for (const label of snapshotLabels(backup)) {
    const path = join(stateDir, label + '.json');
    if (!existsSync(path)) writeSnapshot(path, data);
  }
  writeSnapshot(latest, data);
}
async function restoreIfLost() {
  if (!backup) return;
  const recover = recoverSlots(KEYS, backup, readSlots(), runId);
  if (!recover) return;
  log('the browser lost the save (session restarted): restoring the last copy the runner took');
  const js = `window.game && window.game.state && (window.game.state.onSave = null, window.game.state.save = () => {}); for (const [slot, value] of ${JSON.stringify(recover.sheets)}) { if (localStorage.getItem(slot) === null) localStorage.setItem(slot, value); } localStorage.setItem(${JSON.stringify(recover.reportKey)}, ${JSON.stringify(recover.report)}); "restored"`;
  ab(['eval', '--stdin'], js);
  await openGame(withDev(url, false));
}
const inject = () => {
  const source = botSource();
  ab(['eval', '--stdin'], source + '\n;"injected"');
  if (archive) {
    const path = join(outDir, 'bot-source.js');
    if (!existsSync(path)) writeFileSync(path, source);
    else if (readFileSync(path, 'utf8') !== source) writeFileSync(join(outDir, 'bot-source-' + Date.now() + '.js'), source);
  }
};
const startBot = () => ev(`window.__pb.start(${JSON.stringify({ runId, from, style, boost, untilLevel, throughLevel, story: flag('story') })})`);

function summary(r) {
  const t = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + 'h' : '') + String(m).padStart(h ? 2 : 1, '0') + 'm' + String(s % 60).padStart(2, '0') + 's'; };
  const at = (x) => (x === 'checkpoint' ? 'before run' : x ? t(x.game) : '-');
  const L = [];
  L.push(`PLAYTHROUGH ${r.runId}`);
  if (r.boost > 1) L.push(`Review slot with XP ×${r.boost}. Exclude this run from pacing samples.`);
  if (r.story) L.push('Last Shift, main jobs only.');
  if (r.cardAt) L.push(`First completion card at ${at(r.cardAt)}${r.cardAt.level ? ' on level ' + r.cardAt.level : ''}.`);
  if (r.route) L.push(`${r.route.chapter} chapters complete. Crack stage ${r.route.crack}. Titan road ${r.route.door ? 'open' : 'sealed'}. Ending card ${r.route.card ? 'shown' : 'pending'}.`);
  if (r.route?.films) {
    const s = r.route;
    L.push(`Scene receipts ${s.films.length}. Still pending ${s.pending.join(', ') || 'none'}.`);
    L.push(`Clock repairs ${s.clock}/5. Heart installed ${s.installed ? 'yes' : 'no'}. Hearts in pack ${s.hearts}.`);
  }
  const how = { fresh: 'true fresh start (level 1, empty save): every number below was played',
    resume: `RESUMED an existing save at level ${r.startLevel}: numbers cover only the stretch played in this run`,
    checkpoint: `CHECKPOINT "${r.checkpoint}" (level ${r.startLevel}, set up with dev cheats): numbers cover only the stretch played after it` };
  L.push('start: ' + how[r.startMode] + (r.style === 'careless' ? '; CARELESS player (attack only)' : '; competent player (uses its tools)'));
  L.push(`outcome: ${r.outcome.result.toUpperCase()}${r.outcome.titanDead ? ' - Crate Titan destroyed at ' + at(r.outcome.titanAt) : ''} - ${r.outcome.why || ''}`);
  if (r.outcome.result !== 'complete') L.push(`  stopped at level ${r.outcome.level ?? '?'} in ${r.outcome.where || '?'} ${JSON.stringify(r.outcome.pos || {})} while: ${r.outcome.goal || ''}`);
  L.push(`time: ${t(r.wallSec)} wall, ${t(r.gameSec)} in-game; kills ${r.kills}, deaths ${r.deaths.length}, stalls ${r.stalls.length}, page reloads survived ${r.reloads}${r.restores ? `, saves restored after a browser restart ${r.restores}` : ''}`);
  L.push('', 'level reached at (in-game):');
  const lv = Object.keys(r.levels).map(Number).sort((a, b) => a - b);
  for (let i = 0; i < lv.length; i += 5) L.push('  ' + lv.slice(i, i + 5).map((l) => `L${l} ${t(r.levels[l].game)}`.padEnd(15)).join(''));
  L.push('', 'band    time      kills  deaths  dmg taken  kits');
  for (const k of ['1-3', '4-6', '7-9', '10-12', '13-15', '16-18', '19-20']) { const b = r.bands[k]; if (b) L.push(`  ${k.padEnd(6)}${t(b.gameSec).padEnd(10)}${String(b.kills).padEnd(7)}${String(b.deaths).padEnd(8)}${String(Math.round(b.damageTaken)).padEnd(11)}${b.kitsUsed}`); }
  if (r.perLevel) {
    L.push('', 'per level (in-game): time   kills  dmg taken (x max hp)  kits  deaths  XP from quests/field/contracts/kills/bounties/events/other');
    for (const l of Object.keys(r.perLevel).map(Number).sort((a, b) => a - b)) {
      const x = r.perLevel[l], xp = x.xp || {}, tot = Object.values(xp).reduce((a, b) => a + b, 0) || 1;
      const pc = (k) => String(Math.round(100 * (xp[k] || 0) / tot)).padStart(3) + '%';
      L.push(`  L${String(l).padEnd(3)} ${t(x.sec).padEnd(8)} ${String(x.kills).padEnd(6)} ${String(Math.round(x.dmg)).padEnd(6)} (${(x.dmg / Math.max(1, x.maxHp || 1)).toFixed(1).padStart(4)})       ${String(x.kits).padEnd(5)} ${String(x.deaths).padEnd(7)} ${pc('quest')} ${pc('field')} ${pc('contract')} ${pc('kill')} ${pc('bounty')} ${pc('event')} ${pc('other')}`);
    }
  }
  if (r.fights && r.fights.length) {
    L.push('', 'elite and boss fights: name (its level / ours)  time  dmg  kits  deaths  lowest hp  result  tools');
    for (const f of r.fights) L.push(`  ${(f.name + ' (' + f.mobLevel + '/' + f.level + ')').padEnd(28)} ${t(f.sec).padEnd(7)} ${String(f.dmg).padEnd(5)} ${String(f.kits).padEnd(4)} ${String(f.deaths).padEnd(3)} ${String(Math.round(f.minHp * 100)).padStart(3)}%  ${f.result.padEnd(7)} ${Object.entries(f.tools).map(([k, v]) => k + ' ' + v).join(', ')}`);
  }
  if (r.xpBySrc) { const tot = Object.values(r.xpBySrc).reduce((a, b) => a + b, 0) || 1; L.push('', 'XP by source: ' + Object.entries(r.xpBySrc).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(100 * v / tot)}%`).join(', ') + (r.boost > 1 ? ` (boosted x${r.boost})` : '')); }
  if (r.campFights && r.campFights.length) {
    // health lost per fight with commons (x max hp), by level: the careless harness's measure
    const by = {};
    for (const f of r.campFights) (by[f.lvl] = by[f.lvl] || []).push(f);
    const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
    L.push('', 'fights with commons (health lost x max hp; kills a fight): level  fights  median lost  worst  median kills  deaths');
    for (const l of Object.keys(by).map(Number).sort((a, b) => a - b)) { const xs = by[l]; L.push(`  L${String(l).padEnd(3)} ${String(xs.length).padEnd(7)} ${med(xs.map((f) => f.lost)).toFixed(2).padEnd(12)} ${Math.max(...xs.map((f) => f.lost)).toFixed(2).padEnd(6)} ${String(med(xs.map((f) => f.kills))).padEnd(13)} ${xs.filter((f) => f.died).length}`); }
  }
  if (r.grind) {
    const G = r.grind, life = (xs) => xs.map((x) => `${x.name} L${x.level} at ${at(x.at)} ${x.result}`).join('; ') || 'none';
    L.push('', `grind: camps cleared ${G.camps}, bounties paid ${G.bounties}, best streak ${G.bestStreak} kills (peak heat ${Math.round(G.bestHeat)}), field perks ${G.fieldPerks}, tuning cards ${G.tuneCards || 0} (Fit tapped ${G.tuneTaps || 0})`);
    L.push(`  rares: ${life(G.rares)}`, `  champions: ${life(G.champs)}`);
  }
  if (r.fieldSteps) L.push('', 'field quest steps played: ' + Object.entries(r.fieldSteps).map(([k, v]) => k + ' ' + v).join(', '));
  if (r.fieldSkipped) L.push('field quests not taken (steps the bot does not play): ' + Object.entries(r.fieldSkipped).map(([k, v]) => k + ' (' + v + ')').join(', '));
  if (r.tools) L.push('', 'tools used: ' + Object.entries(r.tools).map(([k, v]) => k + ' ' + v).join(', '));
  if (r.perks && r.perks.length) L.push('perks learned: ' + r.perks.map((p) => p.id + ' (L' + p.level + ')').join(', '));
  L.push('', 'quests (accepted -> turned in, in-game):');
  for (const id in r.quests) { const q = r.quests[id]; L.push(`  ${(q.name || id).padEnd(24)} ${at(q.accept).padEnd(11)} -> ${q.turnIn ? at(q.turnIn) : 'not turned in'}`); }
  if (r.deaths.length) { L.push('', 'deaths:'); for (const d of r.deaths) L.push(`  ${t(d.game)} L${d.level} ${d.where} (${d.pos.x}, ${d.pos.z}) killed by ${d.killer} while: ${d.goal}`); }
  if (r.deathLog && r.deathLog.length) {
    // the last 8 s of hits before each death: dmg, who (attack), distance, on screen, wind-up shown before it, attacker's age, robots aggro
    L.push('', 'hits in the 8 s before each death (dmg by [attack] at m, on screen?, tell s, attacker age s, aggro):');
    for (const d of r.deathLog) {
      L.push(`  ${t(d.game)} L${d.level} (${d.pos.x}, ${d.pos.z})`);
      for (const h of d.hits) L.push(`    -${h.dmg} (${h.hp}/${h.max}) ${h.by}${h.atk ? ' [' + h.atk + ']' : ''} at ${h.dist} m, ${h.seen ? 'on screen' : 'OFF SCREEN' + (h.arrow ? ' (edge arrow up)' : h.arrow === false ? ' (NO edge arrow)' : '')}, tell ${h.tell ?? 'none'}, age ${h.age ?? '?'}, aggro ${h.aggro}`);
      if (!d.hits.length) L.push(`    no hit logged; last hurt: ${d.lastHurt ? d.lastHurt.by + ' ' + d.lastHurt.ago + ' s before' : 'none'}; hp changes: ${(d.hpTrail || []).map((x) => x.d).join(' ')}`);
    }
  }
  if (r.lifts && r.lifts.length) { L.push('', 'vertical jumps over 8 m outside a fade (teleports and moves):'); for (const x of r.lifts) if (x.under) L.push(`  ${t(x.game)} ${x.interior} FELL BELOW THE FLOOR (y ${x.floorY}) at ${x.at.join(',')} while: ${x.goal}; near: ${x.mobs.join('; ') || 'nothing'} (frames in report.json lifts[].trail)`); else L.push(`  ${t(x.game)} ${x.interior || 'surface'} ${x.from ? 'teleport ' + x.from.join(',') + ' -> ' + x.to.join(',') + ' by ' + x.stack : 'moved ' + x.jump.join(' -> ') + ' at ' + x.at.join(',') + (x.mode ? ' in ' + x.mode : '')} while: ${x.goal}`); }
  if (r.travel) L.push('', `fast travel: ${r.travel.jumps} jumps, ${r.travel.saved} m of walking saved`);
  if (r.stalls.length) { L.push('', 'stalls (3 in-game minutes without quest, level or kill progress):'); for (const s of r.stalls) L.push(`  ${t(s.game)} L${s.level} ${s.where} (${s.pos.x}, ${s.pos.y}, ${s.pos.z}) while: ${s.goal}\n      screenshot: ${s.shot || 'none'}`); }
  const notes = r.notes.filter((n) => /cannot|could not|blocked|no path|leashed|wrong plate|error|not strong|died \d|no cover|did nothing|thrown|no lap|not in the saddle|did not come|no waypoint passed|did not happen|could not light the post|fast travel:|field/.test(n.text));
  if (notes.length) { L.push('', 'trouble noted:'); for (const n of notes.slice(0, 40)) L.push(`  ${t(n.game)} L${n.level} (${n.pos.x}, ${n.pos.z}) ${n.text}${n.n ? ' x' + n.n : ''}`); }
  return L.join('\n');
}

async function main() {
  if (flag('rejoin') && from !== 'resume') throw new Error('--rejoin requires --from resume');
  if (flag('list')) {
    await openGame(withDev(url, true));
    ab(['eval', '--stdin'], readFileSync(join(HERE, 'checkpoints.js'), 'utf8') + '\n;"ok"');
    console.log(evJson('JSON.stringify(window.__pbCheckpoints())'));
    return;
  }
  mkdirSync(outDir, { recursive: true });
  if (archive) {
    if (existsSync(latest) && !flag('rejoin')) throw new Error('A run already exists in --out. Choose a new directory or use --from resume --rejoin.');
    mkdirSync(stateDir, { recursive: true });
  }
  const reportPath = join(outDir, 'report.json'), summaryPath = join(outDir, 'summary.txt');
  log(`run ${runId}: ${url} from ${from}, limit ${maxMin} min, session ${env.AGENT_BROWSER_SESSION}`);
  log(`report will be written to ${reportPath}`);
  try { ab(['set', 'viewport', '402', '874', scale]); } catch { /* the first open sets it */ }

  // ---- setup (the only place a save is written directly)
  if (from === 'fresh') {
    await openGame(withDev(url, false));
    ev(`localStorage.removeItem('cratefall.bot.report'); window.game.state.reset(); "wiped"`);
    await openGame(withDev(url, false));
    const lvl = ev('window.game.state.d.level'), pt = ev('window.game.state.d.playTime');
    if (lvl !== 1 || pt > 5) throw new Error(`fresh start did not take: level ${lvl}, play time ${pt}`);
  } else if (from === 'resume') {
    await openGame(withDev(url, false));
    if (archive && !flag('rejoin')) {
      // Save the boundary between a completed card run and a separately
      // timed level-20 continuation before the new report replaces it.
      const slots = readSlots(), path = join(stateDir,'opening.json');
      let previous;
      try { previous = JSON.parse(slots?.[2] ?? 'null')?.rep; } catch { /* no prior bot */ }
      if (previous?.outcome?.result === 'complete' && previous.url === url && previous.boost === boost && !existsSync(path)) {
        writeSnapshot(path,JSON.stringify({ runId:previous.runId, keys:KEYS, slots, at:new Date().toISOString() }));
      }
    }
    if (flag('rejoin')) {
      const saved = archive && existsSync(latest) ? JSON.parse(readFileSync(latest, 'utf8')) : null;
      const live = readSlots();
      if (!Array.isArray(live)) throw new Error('could not verify session storage to rejoin');
      if (saved && JSON.stringify(saved.keys) !== JSON.stringify(KEYS)) throw new Error('archive uses different save slots');
      const previous = JSON.parse(live[2] ?? saved?.slots?.[2] ?? 'null')?.rep;
      if (!previous?.runId || previous.outcome.result !== 'running' || previous.url !== url || previous.boost !== boost ||
          previous.style !== style || !!previous.story !== flag('story') || (previous.throughLevel || 0) !== throughLevel ||
          (saved && previous.runId !== saved.runId)) throw new Error('no matching unfinished run');
      runId = previous.runId;
      if (saved) {
        backup = keepBackup(null, saved.slots, runId);
        if (!backup || (!live[2] && (live[0] || live[1]))) throw new Error('archive does not match this browser session');
        await restoreIfLost();
      }
      takeBackup();
      log('rejoining ' + runId);
    }
  } else {
    await openGame(withDev(url, true));
    ev(`localStorage.removeItem('cratefall.bot.report'); window.game.state.reset(); "wiped"`);
    await openGame(withDev(url, true));
    ab(['eval', '--stdin'], readFileSync(join(HERE, 'checkpoints.js'), 'utf8') + '\n;"ok"');
    const res = ev(`window.__pbCheckpoint(${JSON.stringify(from)})`);
    log('checkpoint setup (dev cheats): ' + res);
    if (!String(res).startsWith('ok')) throw new Error(String(res));
    await openGame(withDev(url, false));
  }
  try { ab(['set', 'viewport', '402', '874', scale]); } catch { /* ignore */ }
  if (ev('location.search.includes("dev")') === true) throw new Error('refusing to play with ?dev in the URL');
  if (archive) {
    const build = evJson('JSON.stringify({ entry: document.querySelector("script[type=module]")?.src, quality: game.renderer.quality.name, viewport: [innerWidth, innerHeight, devicePixelRatio], ua: navigator.userAgent, url: location.href })');
    if (!build?.entry) throw new Error('could not identify the game build');
    const path = join(outDir, 'build.json');
    if (existsSync(path) && JSON.parse(readFileSync(path, 'utf8')).entry !== build.entry) throw new Error('the frozen game changed');
    if (!existsSync(path)) writeSnapshot(path, JSON.stringify({ ...build, runId }, null, 2));
  }
  inject();
  log('bot ' + startBot());

  // ---- watch
  const t0 = Date.now();
  let lastLine = 0, lastWrite = 0, lost = 0, frozen = 0, reloaded = !reloadAt, last = null;
  for (;;) {
    await sleep(4000);
    const mins = (Date.now() - t0) / 60000;
    const s = evJson('window.__pb && window.__pb.rep ? window.__pb.status() : JSON.stringify({ ok: false })');
    if (!s || !s.ok) {
      // the page reloaded or navigated: bring the bot back; it resumes from the game save and its own saved report
      if (++lost < 2) continue;
      log('bot not found in the page: re-injecting');
      try {
        if (ev('!!(window.game && window.game.state)') !== true) await openGame(withDev(url, false));
        await restoreIfLost();
        try { ab(['set', 'viewport', '402', '874', scale]); } catch { /* ignore */ }
        inject(); log('bot ' + startBot());
      } catch (e) { log('re-inject failed: ' + e.message); }
      lost = 0;
      continue;
    }
    lost = 0; last = s;
    if (s.viewport && (s.viewport[0] !== 402 || s.viewport[1] !== 874 || s.viewport[2] !== Number(scale))) {
      // A new CDP session loses its predecessor's device emulation while
      // leaving the page intact. Keep the rendering budget reproducible.
      try { ab(['set', 'viewport', '402', '874', scale]); } catch { /* next poll retries */ }
    }
    frozen = s.frameAge > 15000 ? frozen + 1 : 0;
    if (frozen >= 4) { log('page stopped rendering frames: reloading'); try { ab(['reload']); } catch { /* next poll re-injects */ } frozen = 0; continue; }
    for (const id of s.shots || []) {
      const p = join(outDir, id + '.png');
      try { ab(['screenshot', p]); ev(`window.__pb.shotDone(${JSON.stringify(id)}, ${JSON.stringify(p)})`); log(`STALL screenshot: ${p}`); } catch (e) { log('screenshot failed: ' + e.message); }
    }
    if (Date.now() - lastLine > 30000 || s.done) {
      lastLine = Date.now();
      log(`${String(Math.round(mins)).padStart(3)}m L${s.level} ${s.xp}% hp ${s.hp}% kits ${s.kits} scrip ${s.scrip} kills ${s.kills} deaths ${s.deaths} stalls ${s.stalls} | ${s.where} (${s.pos.x}, ${s.pos.z}) | ${s.goal}${s.err ? ' | ERR ' + String(s.err).split('\n')[0] : ''}`);
    }
    if (Date.now() - lastWrite > 12000) {
      lastWrite = Date.now();
      const r = evJson('window.__pb.report()');
      if (r && r.v) writeSnapshot(reportPath, JSON.stringify(r, null, 1));
      if (archive) appendFileSync(join(outDir, 'progress.ndjson'), JSON.stringify({ at: new Date().toISOString(), ...s, chapter: r?.route?.chapter }) + '\n');
      takeBackup();
    }
    if (!reloaded && mins >= reloadAt) { reloaded = true; log('reloading the page on request (--reload-at)'); try { ab(['reload']); } catch { /* next poll re-injects */ } continue; }
    if (s.done) break;
    if (mins >= maxMin) { ev(`window.__pb.halt(${JSON.stringify(`time limit reached (--max-minutes ${maxMin})`)})`); await sleep(500); break; }
  }
  const r = evJson('window.__pb.report()');
  if (!r || !r.v) throw new Error('could not read the final report' + (last ? '; last status: ' + JSON.stringify(last) : ''));
  r.finishedAt = new Date().toISOString();
  takeBackup();
  if (archive && r.outcome.result === 'complete') {
    // The last kill in a --through-level run can beat the game's six-second
    // autosave. Let the real sheet catch up before closing the browser.
    const label = 'level-' + String(r.outcome.level).padStart(2, '0');
    for (let i = 0; i < 12 && !snapshotLabels(backup).includes(label); i++) {
      await sleep(1000);
      takeBackup();
    }
    if (!snapshotLabels(backup).includes(label)) log('Warning: final save has not reached ' + label);
  }
  writeSnapshot(reportPath, JSON.stringify(r, null, 1));
  const text = summary(r);
  writeFileSync(summaryPath, text + '\n');
  console.log('\n' + text + '\n');
  console.log('report: ' + reportPath);
  console.log('summary: ' + summaryPath);
  process.exitCode = r.outcome.result === 'complete' ? 0 : 2;
}
// every open session renders the game flat out: close ours when the run ends, however it ends
// (--keep-open leaves it up, for a following --from resume)
const closeSession = () => { if (flag('keep-open')) return; try { ab(['close']); } catch { /* already gone */ } };
main().then(closeSession, (e) => { console.error('playthrough runner failed: ' + (e && e.message || e)); closeSession(); process.exit(1); });
