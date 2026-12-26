import { MAIN_QUESTS, QUEST_BY_ID, RELIEF, chapterOf } from '../data/quests';
import type { SaveData, State } from './state';

/** Milestones are monotone. A return to an earlier post must never take a prop away. */
export function crackAt(chapter: number): number {
  return chapter >= 13 ? 5 : chapter >= 9 ? 4 : chapter >= 6 ? 3 : chapter >= 4 ? 2 : chapter >= 3 ? 1 : 0;
}
export function advanceCrack(st: State, stage: number) {
  // An old active Storm Hour can light its fourth beacon before Look Up.
  if (stage === 3 && st.d.quests.q_storm && st.d.quests.q_prime?.state !== 'done') return;
  if (st.flag('shift_crack') < stage) st.setFlag('shift_crack', stage);
}

export function checkRoad(st: State) {
  if (st.flag('gauntlet_clear') && st.d.quests.q_foreman?.state === 'done' && st.d.quests.q_gauntlet?.state === 'done') {
    st.setFlag('shift_road');
  }
}

/** Legacy characters who already had overtime keep it. New runs see the card first. */
export function afterHours(st: State) {
  return !!st.flag('titan_dead') && !!(st.flag('zone_card') || st.flag('shift_overtime'));
}

/** The original Hot Work only required welders and cells. A paid job alone proves no gate kill. */
function relieved(d: SaveData, id: string) {
  return !!RELIEF[id] && (id !== 'q_slag' || d.kills.slag_boss > 0 || !!d.flags.gate_g45);
}

/** A single real heart. The numbered salvage crates stay tradeable, including old ones. */
export function setClockHeart(st: State) {
  if (st.d.quests.q_titan?.state !== 'done' || st.flag('shift_bell')) return;
  if (st.flag('clock_repair') >= 5) {
    st.setFlag('shift_bell');
    if (st.count('shift_heart')) st.removeItem('shift_heart');
  } else if (!st.count('shift_heart')) st.addItem('shift_heart');
}

/** Executed inside the hand-in before the reward and all its consequences are saved. */
export function finishChapter(st: State, id: string) {
  let n = chapterOf(id);
  if (!n) return;
  if (relieved(st.d, id)) st.setFlag('shift_relieved_' + RELIEF[id]);
  checkRoad(st);
  const q = st.d.quests;
  if (id === 'q_storm' && q.q_prime?.state !== 'done') return;
  if (id === 'q_prime' && q.q_storm?.state === 'done') n = chapterOf('q_storm');
  if (n <= st.flag('shift_chapter')) return;
  st.setFlag('shift_chapter', n);
  advanceCrack(st, crackAt(n));
  if (id === 'q_titan') {
    setClockHeart(st);
    st.setFlag('shift_party');
  }
}

/**
 * v2 -> v3. All 38 ids survive. Reindex only changed objectives. A finished or
 * claimable job stays so, incomplete work gets credit towards its replacement.
 * Never grant rewards here, even on a second read before the game next saves.
 */
export function migrateShift(d: SaveData) {
  const q = d.quests, f = d.flags;
  if (f.gauntlet_clear || f.titan_dead || q.q_titan) f.shift_road = 1;
  // The old portals unlocked on the kill, even with Cratefall still in the log.
  if (f.titan_dead) f.shift_overtime = 1;
  if (q.q_gatecrasher || q.q_bigpallet || q.q_titan) q.q_411 ??= { state: 'done', prog: [1] };
  if (q.q_tour && f.seen_rock) q.q_tour.prog[5] = 1;
  let chapter = 0;
  for (const id of MAIN_QUESTS) {
    const job = q[id];
    if (!job) continue;
    const def = QUEST_BY_ID[id], was = job.prog[0] ?? 0;
    if (job.state === 'done' || job.state === 'ready') {
      job.prog = def.objectives.map(o => o.n);
    } else {
      switch (id) {
        case 'q_welcome': job.prog = was > 0 ? [1, 1] : [0, 0]; break;
        case 'q_bigpallet': job.prog = was ? [1, 1, 1] : [0, 0, 0]; break;
        case 'q_prime': case 'q_vault': case 'q_reliable': case 'q_gauntlet': case 'q_foreman':
          job.prog = was ? [1, 1] : [0, 0]; break;
        case 'q_slag': job.prog = [+(was > 0), +(was >= 12 && (d.inv.cell ?? 0) >= 4)]; break;
        case 'q_arc': job.prog = [+(was > 0), +(was >= 12)]; break;
      }
    }
    def.objectives.forEach((o, i) => {
      if (o.on.startsWith('flag:shift_') && job.prog[i]) f[o.on.slice(5)] = 1;
    });
    if (job.state === 'done') {
      // Storm Hour and Hot Work used to be optional. Existing jobs stay payable even
      // if the player has already passed their place in the new order.
      if (id !== 'q_storm' || q.q_prime?.state === 'done') chapter = chapterOf(id);
      if (relieved(d, id)) f['shift_relieved_' + RELIEF[id]] = 1;
    }
  }
  if (q.q_welcome) f.shift_mite = 1;
  if (q.q_bigpallet) f.shift_span = 1;
  if (q.q_foreman) f.shift_rollcall = 1;
  if (chapter) {
    f.shift_chapter = chapter;
    f.shift_crack = crackAt(chapter);
  }
  if (q.q_titan && q.q_titan.state !== 'done') f.shift_legacy_core = 1;
}

/** Recover non-repeatable actions before the world decides which prompts to enable. */
export function restoreShift(d: SaveData) {
  const { quests: q, flags: f } = d;
  const storm = q.q_storm;
  if (storm && storm.state !== 'done') {
    const need = QUEST_BY_ID.q_storm.objectives[0].n;
    let lit = 0;
    for (let i = 0; i < need; i++) if (f['beacon_' + i]) lit++;
    storm.prog[0] = Math.max(storm.prog[0] ?? 0, lit);
    if (storm.prog[0] >= need && f.storm) f.storm = 0;
  }
  if (q.q_vault && q.q_vault.state !== 'done' && !f.vault_open && !d.inv.vault_key) d.inv.vault_key = 1;
  if (f.shift_chapter === chapterOf('q_prime') && storm?.state === 'done') {
    f.shift_chapter = chapterOf('q_storm');
    f.shift_crack = Math.max(f.shift_crack ?? 0, crackAt(f.shift_chapter));
  }
  if (q.q_titan?.state === 'done') {
    // Early schema 3 builds could persist the level-up before the final chapter.
    // Only that interrupted hand-in owes a party. A migrated past ending is already at 13.
    if ((f.shift_chapter ?? 0) < chapterOf('q_titan')) {
      f.shift_chapter = chapterOf('q_titan');
      f.shift_crack = crackAt(f.shift_chapter);
      if (!f.zone_card && !f.film_return) {
        f.shift_party = 1;
        f.film_return = 2;
        d.hour = 20.5;
      }
    }
    if (f.clock_repair >= 5 || f.shift_bell) {
      f.shift_bell = 1;
      delete d.inv.shift_heart;
    } else d.inv.shift_heart = 1;
  }
}
