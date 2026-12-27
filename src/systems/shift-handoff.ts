import { BELL_TARGET } from '../data/range';
import { OUTPOSTS } from '../data/outposts';
import { CAMPS } from '../data/enemies';
import { CONTRACTS, MAIN_QUESTS, QUEST_BY_ID, type QuestDef } from '../data/quests';
import type { Game } from '../game';
import type { NpcSpot } from '../world/town';
import type { Destination } from './navigation';
import type { JobBoards } from './objectives/boards';
import { craneStop } from './crane-order';
import { LOAD_TEST } from './load-test';
import { neededXp, patrolCount, rangePlan } from './quests';

export function unlockGap(g: Game, q: QuestDef) {
  return neededXp(g, q).toLocaleString('en-US');
}

/** A greeting can recommend a regular choice or offer directions. Only an
 * explicit tap changes the player's route. No part of this is a quest gate. */
export interface Handoff {
  line: string;
  local?: QuestDef;
  detail?: string;
  route?: { label: string; detail: string; to: Destination | string };
}

/** The board and the person sending Rook to it must point to the same
 * receipt. Never offer the next tier before the previous one was claimed. */
export function pendingContract(g: Game) {
  let best: { id: string; name: string; xp: number; tab: string } | undefined;
  for (const c of CONTRACTS) {
    const pay = g.quests.contract(c);
    if (!pay.claimable || (best && pay.xp <= best.xp)) continue;
    best = { id: c.id, name: c.name.replace(/^WANTED: /, ''), xp: pay.xp,
      tab: c.tiers.length === 1 ? 'wanted' : 'hunts' };
  }
  return best;
}

/** Use the front of the real counter. A lead is directions only. It never
 * collects a reward, changes tracking, or skips a visit to the board. */
export function readyPay(g: Game, npc?: string) {
  return boardPay(g,npc).next().value;
}

interface Receipt { key: string; name: string; to: { x:number; z:number; label:string }; xp: number }

function *boardPay(g: Game, npc?: string): Generator<Receipt, undefined> {
  const id = MAIN_QUESTS.find(key => g.quests.status(key) !== 'done');
  if (!id || g.quests.status(id) !== 'low' || g.interior) return;
  const post = OUTPOSTS.find(o => o.giver === npc);
  if (npc && !post && npc !== QUEST_BY_ID[id].giver) return;
  const counter = (key: string, label: string) => {
    const it = g.interact.list.find(i => i.id === key);
    if (it) return { x: it.pos.x, z: it.pos.z, label };
  };
  if (!post) {
    const pay = pendingContract(g);
    const to = pay && counter('contract_board', 'Contract Board');
    if (pay && to) yield { name: pay.name, to, xp: g.state.rewardXp(pay.xp), key: pay.id };
  }
  const boards = (g as Game & { field?: { boards: JobBoards } }).field?.boards;
  if (!boards || npc && !post) return;
  for (const stop of post ? [post] : OUTPOSTS) {
    for (const pay of boards.jobs(stop.band)) {
      if (pay.paid || pay.prog < pay.n) continue;
      const to = counter('board_' + stop.id, stop.name + ' board');
      if (to) yield { name: pay.text, to, xp: g.state.rewardXp(pay.xp), key: pay.key };
    }
  }
}

/** The story row can save a trip when several counters owe money.
 * Prefer a payment that clears the gap, then the closer counter. Leave
 * unfinished work and the player's tracker alone. */
export function levelPay(g: Game) {
  if (g.interior) return;
  const qs = g.quests, id = MAIN_QUESTS.find(key => qs.status(key) !== 'done');
  if (!id || qs.status(id) !== 'low') return;
  const short = neededXp(g, QUEST_BY_ID[id]), p = g.player.pos;
  let best: Receipt | undefined, distance = Infinity;
  function consider(r: Receipt) {
    const d = Math.hypot(p.x-r.to.x,p.z-r.to.z);
    if (best) {
      if (r.xp < short && best.xp >= short) return;
      if ((r.xp >= short) === (best.xp >= short) && d >= distance) return;
    }
    best = r;
    distance = d;
  }
  for (const r of boardPay(g)) consider(r);
  for (const q of qs.active()) {
    if (qs.status(q.id) !== 'ready') continue;
    const xp = g.state.rewardXp(q.xp);
    if (!xp || q.id === 'q_range' && xp < short && rangePlan(g)?.bell) continue;
    const to = speakerPin(g, q.turnIn ?? q.giver);
    if (to) consider({key:q.id, name:q.name, to, xp});
  }
  return best;
}

/** Keyed by the next story job. Keep the answer in one dialogue beat, and
 * resolve the suggested work from its current level and prerequisites. */
const waiting: Record<string, { line: string; jobs: string[]; band: number }> = {
  q_gatecrasher: {
    line: 'Seals intact? Then why haul the timber south? Let’s get you through that gate.',
    jobs: ['q_salvage', 'q_range', 'b1_holes'], band: 1,
  },
  q_bigpallet: {
    line: 'I’ve sent word about the white line. We need the road to Berth Nine clear.',
    jobs: ['q_docks', 'b2_freight', 'b1_lid', 'b1_holes'], band: 1,
  },
  q_prime: {
    line: 'Hob’s right. I built those forks to hold their load. This time the load was a bridge.',
    jobs: ['q_heights', 'q_lenses', 'b3_north', 'b2_freight', 'b2_union', 'q_locks'], band: 2,
  },
  q_storm: {
    line: 'That line moved a whole pencil width overnight. I need another set of eyes on the Heights.',
    jobs: ['q_heights', 'q_lenses', 'b3_north', 'b3_glass', 'q_nightshift'], band: 3,
  },
  q_slag: {
    line: 'Four lights. Good. Now we find out which span takes the weight when the pressure drops.',
    jobs: ['b3_level', 'b3_glass', 'b3_north', 'q_nightshift'], band: 3,
  },
  q_reliable: {
    line: 'My order kept them there. The relief wagons are at Cinder Gate, just south of Rivet Row.',
    jobs: ['b4_hot', 'b4_cold', 'b4_shift'], band: 4,
  },
  q_arc: {
    line: 'The props held. Now I need a way to tell the rest of the yard to stand down.',
    jobs: ['b5_echo', 'b5_reel', 'b5_calib', 'q_row'], band: 5,
  },
  q_gauntlet: {
    line: 'The line’s live again. Let’s get a crew together. Pell knows who’s still out at Lineman’s Rest.',
    jobs: ['b5_echo', 'b5_reel', 'b5_calib'], band: 5,
  },
  q_foreman: {
    line: 'Crew’s ready. While I check the roll, see to the line at Last Light.',
    jobs: ['b6_charge', 'b6_drop'], band: 6,
  },
  q_titan: {
    line: 'Every tag on the hook. I’ll get the jacks together. Check in at Last Light before you go.',
    jobs: ['b6_drop', 'b6_charge', 'b6_slip'], band: 6,
  },
};

export const RIVET_CAMP_LEVEL = Math.min(...CAMPS
  .filter(c => c.band === QUEST_BY_ID.q_row.patrolBand && !c.night && c.kind === 'riveter')
  .map(c => c.lo));

/** Show what Brask can sign off now. The board can vouch for earlier
 * fighting, but a signed patrol uses its own saved tally. */
export function rivetTally(g: Game) {
  const q = QUEST_BY_ID.q_row, target = q.objectives[0].n;
  const count = g.state.d.quests[q.id] ? g.quests.progress(q)[0]
    : Math.min(target, patrolCount(g.state.d, q.patrolBand!));
  return { count, target };
}

export function speakerPin(g: Game, id: string) {
  if (g.interior) return;
  const n = g.town?.npcs?.find((p: NpcSpot) => p.id === id);
  if (n) return { x: n.x, z: n.z, label: g.npcName(id) };
}

function mark(g: Game, line: string, id: string, detail: string): Handoff | undefined {
  const to = speakerPin(g, id);
  if (to) return { line, route: { label: 'Mark ' + to.label, detail, to } };
}

/** Offer the same work in the log and in person. Once the docks
 * open, keep the recommendations on the new side of the gate. */
export function districtJobs(g: Game, id: string) {
  const lead = waiting[id];
  if (!lead) return;
  const docks = id === 'q_bigpallet' && g.state.d.level >= QUEST_BY_ID.b2_freight.level;
  return {
    post: OUTPOSTS[(docks ? 2 : lead.band) - 1],
    jobs: (docks ? ['q_docks', 'b2_freight'] : lead.jobs).map(key => QUEST_BY_ID[key]),
  };
}

export function storyHandoff(g: Game, npc: string): Handoff | undefined {
  if (!npc.startsWith('quest')) return;
  const qs = g.quests, id = MAIN_QUESTS.find(q => qs.status(q) !== 'done');
  if (!id) return;
  const next = QUEST_BY_ID[id], status = qs.status(id);
  if (status !== 'low' && status !== 'available') return;

  // The previous speaker can point across town even if another job is tracked.
  if (id === 'q_gatecrasher' && npc === 'quest_b1') {
    if (status === 'available')
      return mark(g, 'Seals intact. Odell will want to hear that before he opens the south gate.', next.giver, 'Report to Brasswick');
    // Show the requirement here, before someone crosses the district.
    // An already claimed or tracked lookout must not turn into a new offer.
    const count = QUEST_BY_ID.b1_holes, state = qs.status(count.id);
    const canCount = state === 'available' || state === 'active' || state === 'ready';
    const range = qs.status('q_range');
    const line = state === 'ready' ? 'Three nests on your sheet? Good. Let me pay you before you head back.'
      : canCount && range === 'available' ? 'The south gate takes a trained hand. Count the nests for me, or ask Odell for range work.'
      : canCount ? 'I need a count of those three nests. I’ll pay you here before you head back to Odell.'
      : 'Take the seal numbers back to Odell. He’ll find you work before you head south.';
    const offer = mark(g, line, next.giver, unlockGap(g, next) + ' XP to level ' + next.level + ' · South gate');
    if (offer && canCount) {
      offer.local = count;
      offer.detail = 'Scope three nests · +' + g.state.rewardXp(count.xp) + ' XP';
    }
    return offer;
  }
  if (id === 'q_prime' && npc === 'quest1')
    return mark(g, 'Ines drew up those forks herself. Tell her exactly what Hob saw.', next.giver, 'Ask about the span · Brasswick');
  if (npc !== next.giver) return;
  const lead = waiting[id];
  if (!lead) return;
  const line = id === 'q_prime' && g.state.flag(LOAD_TEST)
    ? 'That’s one bridge we can hold ourselves. Now I need a clear view from Plumb Heights.'
    : lead.line;
  if (status === 'available') {
    // Leave the story offer first, even when the patrol is unfinished.
    if (id === 'q_reliable' && qs.status('q_row') === 'done')
      return { line: 'The first relief wagon made it through. Old Reliable’s still at the west gate.' };
    return id === 'q_prime' ? { line } : undefined;
  }

  const work = districtWork(g, npc, id, line);
  // An unstarted salvage job needs a separate trip when Rook is short
  // of plates. Keep earned pay and existing assignments ahead of a new one.
  if (id === 'q_gatecrasher' && !readyPay(g,npc) &&
      (!work.local || qs.status(work.local.id) !== 'ready')) {
    const plan = rangePlan(g);
    if (plan?.status === 'available' && work.local?.id === 'q_salvage' &&
        g.state.count('scrap') < work.local.objectives[0].n) return {
      line: plan.bell
        ? 'Three dummies and a clean reply to the bell. Bring me both and you’ll be ready for the south gate.'
        : 'Put three dummies on the ground. I’ll have your bow and your orders for the south gate ready.',
      local: QUEST_BY_ID.q_range,
    };
    if (plan?.status === 'done' && plan.bell) return {
      line: 'Hear that bell above the dummies? Roll when it rings. Hit back and I’ll clear you for the south gate.',
      local: work.local, detail: work.detail,
      route: { label: 'Mark the roll drill', detail: 'Weapon Range · +' + plan.bell + ' XP',
        to: BELL_TARGET },
    };
  }
  if (id !== 'q_reliable') return work;
  // Brask can offer both a local route in the Slagworks and the
  // patrol a band ahead. Neither choice accepts or replaces other work.
  const row = qs.status('q_row');
  if (row === 'low' || row === 'locked') return work;
  if (row === 'done') return { ...work, line: 'First wagon through. All four wheels, too. You gave the relief crew a road.' };
  const { count, target } = rivetTally(g);
  const report = row === 'ready' ? 'No shots on the south bend. I’ll send the first relief wagon through.'
    : count >= target / 2 ? 'The drivers used to duck at that bend. Today one of them waved.'
    : count > 0 ? 'Pell sent the tally down from the Row. Every quiet gun helps the wagon crew.'
    : line;
  return { ...work, line: report, local: QUEST_BY_ID.q_row };
}

function districtWork(g: Game, npc: string, id: string, line: string): Handoff {
  const next = QUEST_BY_ID[id], qs = g.quests;
  const { jobs, post } = districtJobs(g, id)!;
  const boards = (g as Game & { field?: { boards: JobBoards } }).field?.boards;
  const board = g.interact.list.find(i => i.id === 'board_' + post.id);
  const boardTarget = board && { x: board.pos.x, z: board.pos.z, label: post.name + ' board' };
  const unpaid = boards?.jobs(post.band).filter(j => !j.paid);
  const claim = unpaid?.find(j => j.prog >= j.n);
  // Offer a local assignment immediately. Otherwise prefer work already
  // finished, including earned board XP in the district just crossed.
  for (const local of [true, false]) {
    if (!local && boardTarget && claim) return { line, route: {
      label: 'Mark ' + boardTarget.label, detail: 'Collect · ' + claim.text, to: boardTarget,
    } };
    // A previously paid Big Pallet can leave an inherited character below
    // Survey Patrol. Offer Ines's model first, then a practical dock shift.
    if (!local && id === 'q_prime' && g.state.d.level < QUEST_BY_ID.q_heights.level && g.state.flag(LOAD_TEST)) {
      const stop = craneStop(g.state);
      if (stop) {
        const missed = stop.id === 'berth_offcut';
        const label = missed ? 'Crane offcuts' : 'Dock crane';
        return {
          line: missed ? 'We can still save that timber. Take the offcuts to Dobbin before you head uphill.'
            : 'Good hands. Dobbin needs a pair like yours on the dock crane. Help him bring that load in.',
          route: {
            label: missed ? 'Mark the offcuts' : 'Mark the crane',
            detail: missed ? 'Salvage Dobbin’s load · Berth Nine' : 'Work the brake · Berth Nine',
            to: { x: stop.x, z: stop.z, label },
          },
        };
      }
    }
    for (const state of ['ready', 'active', 'available'] as const) {
      for (const q of jobs) {
        const giver = state === 'ready' ? q.turnIn ?? q.giver : q.giver;
        if ((giver === npc) !== local || qs.status(q.id) !== state) continue;
        if (local && state !== 'active') {
          const n = q.objectives[0].n;
          if (q.id === 'q_docks') return {
            line: state === 'ready' ? 'All eight Jacks accounted for. Let me sign off on your dock pay.' : line,
            local: q, detail: 'Scrap ' + n + ' Jacks · earlier kills count',
          };
          if (q.id === 'q_heights') return { line, local: q, detail: 'Down ' + n + ' drones in Plumb Heights' };
          return { line, local: q };
        }
        if (state !== 'available') {
          const progress = qs.progress(q);
          const pending = q.objectives.find((o, i) => progress[i] < o.n);
          return { line, route: {
            label: 'Track ' + q.name,
            detail: pending?.text ?? 'Hand in to ' + g.npcName(giver), to: q.id,
          } };
        }
        const where = OUTPOSTS.find(o => o.giver === giver);
        const path = mark(g, line, giver, [q.name, where?.name].filter(Boolean).join(' · '));
        if (path) return path;
      }
    }
  }
  if (boardTarget && unpaid?.length) return { line, route: {
    label: 'Mark ' + boardTarget.label, detail: unpaid[0].text, to: boardTarget,
  } };
  return { line, route: { label: 'Mark ' + post.name, detail: 'Patrol nearby camps · ' + next.name + ' at level ' + next.level,
    to: { x: post.x, z: post.z, label: post.name } } };
}
