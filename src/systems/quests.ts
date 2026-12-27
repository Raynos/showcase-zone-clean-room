import * as THREE from 'three';
import { ELITES, ENEMIES } from '../data/enemies';
import { xpToNext } from '../data/balance';
import { drillXp } from '../data/range';
import { BOARD_JOB_KINDS } from '../data/quests-field';
import { TOWN } from '../world/layout';
import { CONTRACTS, QUESTS, QUEST_BY_ID, chapterOf, type ContractDef, type Objective, type QuestDef } from '../data/quests';
import { advanceCrack, checkRoad, finishChapter, setClockHeart } from './shift-progress';
import { claimTitanBox, deliver, unclaimedBox } from './drops/cargo';
import { WEAPONS } from '../data/weapons';
import type { WeaponId } from '../entities/humanoid/types';
import type { Game } from '../game';
import type { Interactable } from './interact';
import type { FieldSave } from './objectives/save';

export type QuestStatus = 'locked' | 'low' | 'available' | 'active' | 'ready' | 'done';
/** Kills that happen once per story beat (named elites, bosses): the save's kill record can stand in for the event. */
const ONE_OFF = new Set<string>([...ELITES.map((e) => e.id), ...Object.values(ENEMIES).filter((e) => e.boss).map((e) => e.kind)]);

/** An outpost receipt is evidence for its own district only. The board and
 * the quest can describe the same fight, so the two counts never add up. */
export function patrolCount(d: Game['state']['d'], band: number): number {
  type Boards = Partial<FieldSave['jobs']>;
  const field = (d as { field?: { jobs?: Boards; daily?: Boards } }).field;
  const board = field?.jobs ?? field?.daily;
  const key = band + ':kind', n = board?.prog?.[key];
  const marked = typeof n === 'number' && Number.isSafeInteger(n) ? n : 0;
  // V2 Dock Work can predate the field ledger. Its Jacks and Big Pallet
  // already counted from the lifetime register. Keep that promise on import.
  const legacy = band === 2 ? (d.kills.pallet ?? 0) + (d.kills.big_pallet ?? 0) : 0;
  const limit = BOARD_JOB_KINDS.kind.n;
  return Math.max(legacy, board?.paid?.[key] === 1 ? limit : Math.min(marked, limit));
}

/** Experience still required for this offer, including intervening levels. */
export function neededXp(g: Game, q: QuestDef) {
  const d = g.state.d;
  let missing = -d.xp;
  for (let lv = d.level; lv < q.level; lv++) missing += xpToNext(lv);
  return Math.max(0, missing);
}

/** Only recommend another exercise if it can actually clear the level
 * requirement. The Trainer Bow is paid at Odell, the bell at the range. */
export function rangePlan(g: Game) {
  const qs = g.quests, gate = QUEST_BY_ID.q_gatecrasher;
  if (qs.status(gate.id) !== 'low') return;
  const status = qs.status('q_range');
  if (status === 'locked' || status === 'low') return;
  const bow = status === 'done' ? 0 : g.state.rewardXp(QUEST_BY_ID.q_range.xp);
  const short = Math.max(0, neededXp(g,gate) - bow);
  const bell = short ? drillXp(g.state) : 0;
  if (short <= bell) return { status, short, bell, bow };
}

/** Quest log, objective tracking and the kill-contract board. */
export class Quests {
  private trackerSig = '';
  /** fired when a quest side effect needs the world to react (storm, keys...) */
  onEffect: (effect: string, quest: QuestDef) => void = () => {};

  constructor(private game: Game) {
    const ev = game.state.events;
    ev.on('kill', (k) => {
      this.bump('kill:' + k.kind);
      if (k.id && k.id !== k.kind) this.bump('kill:' + k.id);
      if (k.id === 'gatecrasher' && this.status('q_gatecrasher') === 'ready') advanceCrack(game.state, 1);
      // A migrated Hot Work hand-in may predate the player's first encounter with Slag.
      if (k.id === 'slag_boss' && this.status('q_slag') === 'done') game.state.setFlag('shift_relieved_slag_boss');
      this.bump('kill:any');
      if (k.variant === 'night' || k.variant === 'nightElite') this.bump('kill:any:night');
      if (k.variant === 'rare') this.bump('kill:any:rare');
    });
    ev.on('reach', (r) => this.bump('reach:' + r.place));
    ev.on('course', (c) => this.bump('course:' + c.id));
    ev.on('interact', (i) => this.bump('use:' + i.id.split('#')[0]));
    ev.on('flag', ({ key }) => {
      // Field quests emit momentary fq: steps, with no corresponding saved flag.
      if (!key.startsWith('shift_') || game.state.flag(key)) this.bump('flag:' + key);
      if (key === 'gauntlet_clear') checkRoad(game.state);
      if (key === 'clock_repair') setClockHeart(game.state);
      if (key === 'shift_hob') advanceCrack(game.state, 2);
    });
    checkRoad(game.state);
    // saves made before accept() credited flags and one-off kills may hold a quest that can no longer progress
    for (const id in game.state.d.quests) { const q = QUEST_BY_ID[id], s = game.state.d.quests[id]; if (q && s.state !== 'done' && this.credit(q, s.prog)) game.state.touch(); }
    const a = 122 * Math.PI / 180;
    const x = TOWN.plazaX + Math.cos(a) * 14.3, z = TOWN.plazaZ + Math.sin(a) * 14.3;
    this.duskBench('dusk_bench', new THREE.Vector3(x, game.terrain.h(x, z) + .6, z), 2.4);
  }

  /** The night shift uses the same bench action in Brasswick and at every post.
   * A few seats share their prompt area with a worker. Never spend the day on
   * the strength of a prompt the player saw before taking the last step. */
  duskBench(id: string, pos: THREE.Vector3, radius = 2.2) {
    const g = this.game;
    const available = () => !g.env.isNight() && g.env.forcedHour === null && !g.interior && !g.combat.inCombat;
    const atSeat = () => available() && !g.player.dead && g.player.controllable && !g.travelling &&
      Math.abs(pos.y - g.player.pos.y) <= 3.2 && Math.hypot(pos.x - g.player.pos.x, pos.z - g.player.pos.z) <= radius;
    const canTalk = (i: Interactable) => i.id.startsWith('npc_') && Math.abs(i.pos.y - g.player.pos.y) <= 3.2 &&
      Math.hypot(i.pos.x - g.player.pos.x, i.pos.z - g.player.pos.z) <= i.radius && (!i.enabled || i.enabled());
    g.interact.add({
      id, pos, radius, icon: 'sun', priority: 1, label: id === 'dusk_bench' ? 'Sit and wait for dusk' : 'Rest until dusk',
      enabled: available,
      onUse: async () => {
        const ui = g.panels;
        if (!ui || ui.isOpen || ui.modalOpen || g.input.uiCapture || !atSeat()) return;
        const speaker = g.interact.list.filter(canTalk).sort((a,b) =>
          a.pos.distanceToSquared(g.player.pos) - b.pos.distanceToSquared(g.player.pos))[0];
        const choices = [{ id: 'dusk', title: 'Rest until dusk', sub: 'Wake at 20:36 for the night shift', pri: !speaker }];
        if (speaker) {
          const name = typeof speaker.label === 'function' ? speaker.label() : speaker.label;
          choices.unshift({ id: 'talk', title: name.startsWith('Talk to ') ? name : 'Talk to ' + name, sub: '', pri: true });
        }
        const picked = await ui.choose('Take a break?', 'Local time ' + g.env.clockText(), choices, 'Keep going');
        if (!atSeat() || ui.isOpen || ui.modalOpen || g.panels !== ui) return;
        if (picked === 'talk' && speaker && g.interact.list.includes(speaker) && canTalk(speaker)) {
          g.state.events.emit('interact', { id: speaker.id });
          speaker.onUse();
        } else if (picked === 'dusk') {
          g.env.waitForDusk();
          g.hud.toast('Resting until dusk', 'info', 'The night shift clocks on at 20:00');
        }
      },
    });
  }

  /**
   * What an objective has already earned from the save, before any event is heard: places seen, flags
   * set, courses finished, one-off kills and patrols recorded by the local board.
   */
  private earned(q: QuestDef, o: Objective): number {
    const d = this.game.state.d, cut = o.on.indexOf(':'), type = o.on.slice(0, cut), key = o.on.slice(cut + 1);
    if (type === 'reach') return d.flags['seen_' + key] || d.found[key] ? o.n : 0;
    if (type === 'flag') return d.flags[key] ? o.n : 0;
    if (type === 'course') return d.pbs[key] !== undefined ? o.n : 0;
    if (type === 'kill' && q.patrolBand) return patrolCount(d, q.patrolBand);
    if (type === 'kill' && ONE_OFF.has(key)) return d.kills[key] ?? 0;
    return 0;
  }
  /** Raise a quest's progress to what the save already proves. Returns true when anything changed. */
  private credit(q: QuestDef, prog: number[]): boolean {
    let changed = false;
    q.objectives.forEach((o, i) => { const n = Math.min(o.n, this.earned(q, o)); if (n > (prog[i] ?? 0)) { prog[i] = n; changed = true; } });
    return changed;
  }

  status(id: string): QuestStatus {
    const q = QUEST_BY_ID[id], s = this.game.state.d.quests[id];
    if (!q) return 'locked';
    if (s) return s.state === 'done' ? 'done' : this.complete(q) ? 'ready' : 'active';
    if (q.requires && !q.requires.every((r) => this.game.state.d.quests[r]?.state === 'done' ||
      (id === 'q_titan' && r === 'q_foreman' && !!this.game.state.flag('shift_road')))) return 'locked';
    return this.game.state.d.level >= q.level ? 'available' : 'low';
  }
  /** Current count for each objective. */
  progress(q: QuestDef): number[] {
    const s = this.game.state.d.quests[q.id], st = this.game.state;
    return q.objectives.map((o, i) => {
      if (o.on.startsWith('collect:')) return Math.min(o.n, st.count(o.on.slice(8)));
      return Math.min(o.n, s?.prog[i] ?? 0);
    });
  }
  private complete(q: QuestDef) { const p = this.progress(q); return q.objectives.every((o, i) => p[i] >= o.n); }

  private bump(key: string, n = 1) {
    const d = this.game.state.d;
    let changed = false;
    for (const id in d.quests) {
      const s = d.quests[id];
      if (s.state === 'done') continue;
      const q = QUEST_BY_ID[id];
      if (!q) continue;
      const was = this.complete(q);
      q.objectives.forEach((o, i) => {
        if (o.on !== key || s.prog[i] >= o.n) return;
        s.prog[i] = Math.min(o.n, (s.prog[i] ?? 0) + n);
        changed = true;
        // A work site tells the player what changed where they used it.
        if (!key.startsWith('flag:shift_') || key === 'flag:shift_trail') {
          this.game.hud.toast(`${o.text}: ${s.prog[i]}/${o.n}`, 'quest', '', '', { questId: id, progress: { index: i, count: s.prog[i] } });
        }
      });
      if (!was && this.complete(q)) {
        const next = id === 'q_range' ? () => this.rangeReturn() : 'Objectives complete: return to ' + this.giverName(q);
        this.game.hud.toast(q.name, 'quest', next, 'check', { questId: id, ready: true });
      }
    }
    if (changed) { this.game.state.touch(); this.game.state.events.emit('questUpdate', { id: key }); }
  }
  // A player can answer the bell before this message wins the notice lane.
  private rangeReturn() {
    const xp = drillXp(this.game.state);
    if (!xp) return 'Collect the Trainer Bow from Odell';
    const plan = rangePlan(this.game);
    return plan?.short ? 'Bow leaves ' + plan.short + ' XP to go · Roll drill here +' + xp + ' XP'
      : 'Bow at Odell’s · Optional roll drill here +' + xp + ' XP';
  }
  private giverName(q: QuestDef) { return this.game.npcName(q.turnIn ?? q.giver); }

  accept(id: string) {
    const q = QUEST_BY_ID[id];
    if (!q || this.status(id) !== 'available') return false;
    const g = this.game;
    g.state.d.quests[id] = { state: 'active', prog: q.objectives.map(() => 0) };
    // objectives the player has already met: places seen, flags set (a gauntlet cleared early), one-off kills
    this.credit(q, g.state.d.quests[id].prog);
    g.state.touch();
    const ready = this.complete(q);
    g.hud.toast(q.name, 'quest', ready ? 'Already done: return to ' + this.giverName(q) : 'Quest accepted', ready ? 'check' : '', { questId: id, ready });
    g.hud.log(`Quest accepted: ${q.name}`, 'quest');
    g.sfx('quest_accept');
    if (q.onAccept) this.effect(q.onAccept, q);
    if (id === 'q_welcome') g.state.setFlag('shift_mite');
    if (id === 'q_bigpallet') g.state.setFlag('shift_span');
    if (id === 'q_foreman' && !g.state.flag('titan_dead') && this.status('q_titan') !== 'done') g.state.setFlag('shift_rollcall');
    if (id === 'q_gatecrasher' && this.complete(q)) advanceCrack(g.state, 1);
    // Pin the first job. Picking up side work preserves the route the player chose.
    if (!this.tracked) g.state.d.track = id;
    g.state.events.emit('questUpdate', { id });
    if (chapterOf(id)) g.state.save();
    return true;
  }
  /**
   * A field job's attempt failed (systems/objectives): put one objective back to `to`. The quest
   * stays in hand, so the player retries on the spot instead of going back to the giver.
   */
  resetObjective(id: string, i: number, to = 0) {
    const s = this.game.state.d.quests[id];
    if (!s || s.state === 'done' || (s.prog[i] ?? 0) <= to) return;
    s.prog[i] = to;
    this.game.state.touch();
    this.game.state.events.emit('questUpdate', { id });
  }
  turnIn(id: string, receipt?: (earned: string) => void) {
    const q = QUEST_BY_ID[id];
    if (!q || this.status(id) !== 'ready') return false;
    const g = this.game, st = g.state;
    const xp = st.rewardXp(q.xp);
    let paid = 0;
    st.commitReward(() => {
      st.d.quests[id].state = 'done';
      for (const o of q.objectives) if (o.take && o.on.startsWith('collect:')) st.removeItem(o.on.slice(8), o.n);
      g.sfx('quest_complete');
      g.fx.levelUp(g.player.pos);
      const cargo = Object.fromEntries(q.items ?? []);
      if (id === 'q_titan' && st.flag('shift_legacy_core')) cargo.heartcrate = 1;
      paid = deliver(st, q.scrip, cargo);
      if (id === 'q_titan' && unclaimedBox(st)) {
        const box = claimTitanBox(st);
        paid += box;
        g.hud.log('Crew delivered the Titan’s strongbox · +' + box + ' scrip and parts', 'loot');
      }
      if (q.weapon) {
        const alreadyOwned = st.ownsWeapon(q.weapon as WeaponId);
        st.giveWeapon(q.weapon as WeaponId);
        if (!st.d.loadout[1]) st.equip(q.weapon as WeaponId, 1);
        if (!alreadyOwned) g.hud.toast(WEAPONS[q.weapon as WeaponId].name, 'loot', 'New weapon');
      }
      g.hud.log(`Quest complete: ${q.name} (${xp ? '+' + xp + ' XP, ' : ''}+${paid} Scrip)`, 'quest');
      st.addXp(q.xp, 'quest');
      if (q.onDone) this.effect(q.onDone, q);
      finishChapter(st, id);
    });
    const earned = `${xp ? `+${xp} XP · ` : ''}+${paid} scrip`;
    if (receipt) receipt(earned);
    else g.hud.banner('QUEST COMPLETE', `${q.name} · ${earned}`, 'reward hand-in');
    st.events.emit('questUpdate', { id });
    return true;
  }
  private effect(e: string, q: QuestDef) {
    const st = this.game.state;
    if (e === 'vault_key') st.addItem('vault_key', 1);
    else if (e === 'horse_whistle') { st.setFlag('horse_whistle'); this.game.hud.toast('Whistle learned', 'good', 'Call Biscuit anywhere outdoors, on either side of the wall'); }
    else if (e === 'storm_start') { st.addItem('beacon_fuse', 4); st.setFlag('storm', 1); }
    else if (e === 'storm_end') st.setFlag('storm', 0);
    this.onEffect(e, q);
  }

  /** Quests an NPC has something to say about, most urgent first. */
  forGiver(npc: string) {
    const ready: QuestDef[] = [], offer: QuestDef[] = [], active: QuestDef[] = [], low: QuestDef[] = [];
    for (const q of QUESTS) {
      const s = this.status(q.id);
      if ((q.turnIn ?? q.giver) === npc && s === 'ready') ready.push(q);
      else if (q.giver === npc && s === 'available') offer.push(q);
      else if (q.giver === npc && s === 'active') active.push(q);
      else if (q.giver === npc && s === 'low') low.push(q);
    }
    const first = (a: QuestDef, b: QuestDef) => (chapterOf(a.id) || 99) - (chapterOf(b.id) || 99);
    return { ready: ready.sort(first), offer: offer.sort(first), active: active.sort(first), low: low.sort(first) };
  }
  /** Overhead marker: 't' turn-in "?", 'y' yellow "!", 'g' grey "!" (too low), '' nothing. */
  marker(npc: string): '' | 'y' | 'g' | 't' {
    const f = this.forGiver(npc);
    return f.ready.length ? 't' : f.offer.length ? 'y' : f.low.length ? 'g' : '';
  }
  /** Active and ready quests; the one the player tracks comes first (the tracker and the waypoint follow it). */
  active(): QuestDef[] {
    const list = QUESTS.filter((q) => { const s = this.status(q.id); return s === 'active' || s === 'ready'; });
    const t = this.tracked;
    return t ? [...list.filter((q) => q.id === t), ...list.filter((q) => q.id !== t)] : list;
  }
  /** The quest the player pinned, while it is still in hand. */
  get tracked(): string | null { const t = this.game.state.d.track; return t && this.game.state.d.quests[t] && this.game.state.d.quests[t].state !== 'done' ? t : null; }
  track(id: string | null) { if (id) this.game.state.d.track = id; else delete this.game.state.d.track; this.game.state.touch(); this.game.state.events.emit('questUpdate', { id: id ?? '' }); }
  /** Quests that hand over items or start world events when accepted cannot be dropped. */
  canAbandon(id: string) { const q = QUEST_BY_ID[id]; return !!q && !q.onAccept && this.game.state.d.quests[id]?.state === 'active'; }
  /** Drop a quest: it goes back on offer from its giver with progress cleared. */
  abandon(id: string): boolean {
    if (!this.canAbandon(id)) return false;
    delete this.game.state.d.quests[id];
    if (this.game.state.d.track === id) delete this.game.state.d.track;
    this.game.state.touch();
    this.game.hud.log(`Quest abandoned: ${QUEST_BY_ID[id].name}`, 'quest');
    this.game.state.events.emit('questUpdate', { id });
    return true;
  }

  // ---- contracts ----
  contract(c: ContractDef) {
    const st = this.game.state, kills = st.d.kills[c.target] ?? 0, claimed = st.d.contracts[c.id] ?? 0;
    const tier = Math.min(claimed, c.tiers.length - 1);
    const done = claimed >= c.tiers.length;
    return { kills, claimed, done, need: c.tiers[tier], claimable: !done && kills >= c.tiers[claimed], scrip: c.scrip[tier], xp: c.xp[tier] };
  }
  claim(id: string): boolean {
    const c = CONTRACTS.find((x) => x.id === id);
    if (!c) return false;
    const s = this.contract(c), st = this.game.state, g = this.game;
    if (!s.claimable) return false;
    const xp = st.rewardXp(s.xp);
    st.commitReward(() => {
      st.d.contracts[c.id] = s.claimed + 1;
      st.addScrip(s.scrip); st.addXp(s.xp, 'contract');
      g.sfx('contract_claim');
      if (s.claimed === 0) {
        st.d.trophies.push(c.id);
        if (!st.d.titles.includes(c.title)) st.d.titles.push(c.title);
        if (!st.d.title) st.d.title = c.title;
        g.hud.banner('TROPHY EARNED', `${c.trophy} · title "${c.title}"`, '');
        st.events.emit('flag', { key: 'trophy' });
      } else g.hud.toast(c.name, 'loot', `Contract tier ${s.claimed + 1} paid`);
      g.hud.log(`Contract paid: ${c.name} (+${s.scrip} Scrip${xp ? ', +' + xp + ' XP' : ''})`, 'loot');
    });
    return true;
  }
  anyClaimable() { return CONTRACTS.some((c) => this.contract(c).claimable); }

  /** Refresh the on-screen tracker (cheap: only rewrites when something changed). */
  update() {
    const act = this.active().slice(0, 3);
    let html = '';
    for (const q of act) {
      const p = this.progress(q), ready = p.every((v, i) => v >= q.objectives[i].n);
      html += `<div class="q${ready ? ' ready' : ''}"><div class="qt">${q.name}</div>`;
      if (ready) html += `<div class="qo">Return to <b>${this.giverName(q)}</b></div>`;
      // (a kill line is written as the outcome, "Vault Warden defeated": it carries its count even for one, so an
      // open one reads 0/1 and not as already done)
      else q.objectives.forEach((o, i) => { html += `<div class="qo${p[i] >= o.n ? ' done' : ''}">${o.text}${o.n > 1 || o.on.startsWith('kill:') ? ` <b>${p[i]}/${o.n}</b>` : ''}</div>`; });
      html += '</div>';
    }
    html += this.game.grind?.trackerLine() ?? '';
    // after the Titan: what after hours offers, until each has been tried (systems/overtime/handover.ts)
    if (act.length < 3) html += (this.game as unknown as { overtime?: { hand?: { trackerLine(): string } } }).overtime?.hand?.trackerLine() ?? '';
    // (the HUD owns how a changing line appears: one cross-fade, then it holds: hud.setTracker)
    if (html !== this.trackerSig) { this.trackerSig = html; this.game.hud.setTracker(html); }
  }
}
