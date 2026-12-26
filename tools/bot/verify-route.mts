// Offline cross-check of a fresh, unboosted Last Shift run. Reads only the
// archived evidence. Missing bytes must never be substituted with game defaults.
// node --import tsx tools/bot/verify-route.mts <archive directory> [--level20]
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAIN_QUESTS, RELIEF } from '../../src/data/quests';
import { STATIONS } from '../../src/data/shift';
import { SCENE_IDS } from '../../src/systems/scene-script';
import { SAVE_VERSION } from '../../src/systems/state';
import { runKeys } from './save-backup.mjs';

/** The report is written in the runner, the slots by the game and bot in
 * localStorage. Confirm that all three refer to the same playthrough. */
export function auditRoute(report: any, build: any, snapshot: any, level20 = false) {
  const issues: string[] = [];
  const check = (ok: unknown, why: string) => { if (!ok) issues.push(why); };
  const r = report, route = r.route ?? {}, id = r.runId;
  const d = JSON.parse(snapshot.slots[0] ?? 'null');
  const copy = JSON.parse(snapshot.slots[2] ?? 'null')?.rep;
  if (!d || !copy) throw new Error('Missing archived character or bot report');
  const f = d.flags ?? {};
  check(id && [snapshot, build, copy].every(s => s.runId === id), 'Run IDs disagree');
  check(JSON.stringify(snapshot.keys) === JSON.stringify(runKeys(1)) && !snapshot.slots[1], 'Not a fresh normal save slot');
  check(d.v === SAVE_VERSION && r.startMode === 'fresh' && r.startLevel === 1 && r.startPlayTime === 0 && !r.checkpoint,
    'This was not a fresh level-one run');
  const address = new URL(build.url);
  check(build.url === r.url && copy.url === r.url && !address.searchParams.has('dev') && !address.searchParams.has('boost') &&
    r.boost === 1 && copy.boost === 1, 'Boost, dev mode or mismatched game URL');
  check(new URL(build.entry).pathname.includes('/assets/'), 'Production module not recorded');
  check(r.outcome?.result === 'complete' && copy.outcome?.result === 'complete' && d.level === r.outcome?.level,
    'No complete run at the saved level');
  check(Number.isInteger(d.level) && d.level >= 18 && d.level <= 20 && (!(level20 || r.throughLevel === 20) || d.level === 20),
    'Required ending level not reached');
  check(r.outcome?.titanDead && d.kills?.titan === 1, 'Expected one Titan kill');
  check(route.chapter === MAIN_QUESTS.length && f.shift_chapter === route.chapter && f.shift_crack === 5 && route.crack === 5,
    'Story milestones incomplete');
  check(route.card && route.door && !r.route.pending?.length && !f.shift_overtime, 'Missing normal ending receipts');
  for (const k of ['shift_trail', 'gauntlet_clear', 'shift_road', 'titan_dead', 'zone_card',
    ...STATIONS.map(s => s.flag), ...Object.values(RELIEF).map(name => 'shift_relieved_' + name)])
    check(f[k] === 1, 'Missing saved flag ' + k);
  for (const name of SCENE_IDS)
    check(f[name === 'arrival' ? 'cine_open' : 'film_' + name] === 1 && route.films?.includes(name), 'Missing scene ' + name);
  const heart = d.inv?.shift_heart ?? 0;
  check(heart === (f.clock_repair >= 5 ? 0 : 1) && !!f.shift_bell === (f.clock_repair >= 5) &&
    heart === route.hearts && !!f.shift_bell === route.installed, 'Heart missing, duplicated or installed before repairs');
  if (r.story) check(Object.keys(d.quests).every(q => MAIN_QUESTS.includes(q)), 'Side job accepted during a story-only run');
  let prev = 0;
  const chapters = MAIN_QUESTS.map(q => {
    const entry = r.quests?.[q], accept = entry?.accept?.game, turnIn = entry?.turnIn?.game;
    check(d.quests?.[q]?.state === 'done' && Number.isFinite(accept) && Number.isFinite(turnIn) && accept >= prev && turnIn >= accept,
      'Missing or out-of-order hand-in ' + q);
    const record = { id: q, waitSec: accept - prev, activeSec: turnIn - accept, turnIn };
    prev = turnIn;
    return record;
  });
  check(r.outcome?.titanAt?.game >= r.quests?.q_titan?.accept?.game && r.outcome?.titanAt?.game <= prev &&
    r.cardAt?.game >= prev && r.cardAt?.game <= Math.round(r.gameSec), 'Titan, hand-in and card are out of order');
  let reached = 0;
  const levels = Array.from({ length: Math.min(20, d.level) }, (_, i) => {
    const n = i + 1, at = r.levels?.[n]?.game;
    check(Number.isFinite(at) && at >= reached && at <= Math.round(r.gameSec), 'Invalid arrival time for level ' + n);
    reached = at;
    const level = r.perLevel?.[n];
    return { n, at, sec: Math.round(level?.sec ?? 0), kills: level?.kills ?? 0, deaths: level?.deaths ?? 0 };
  });
  return { id, issues, levels, chapters, cardAt: r.cardAt, kills: r.kills, gameSec: Math.round(r.gameSec),
    wallSec: Math.round(r.wallSec), deaths: r.deaths?.length, stalls: r.stalls?.length, reloads: r.reloads, restores: r.restores };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) throw new Error('Pass a playthrough directory saved with --archive-state');
  const read = (name: string) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
  const result = auditRoute(read('report.json'), read('build.json'), read('states/latest.json'), process.argv.includes('--level20'));
  console.log(JSON.stringify(result, null, 2));
  if (result.issues.length) process.exitCode = 1;
}
