/**
 * Transient feedback (docs/HUD.md, "Overlays"). Every toast, banner and tip any system raises
 * comes through here, and each goes to one of three places:
 *
 *  - the notice lane: one line at the top centre, under the target frame. One on screen at a
 *    time, the rest wait in a short queue by priority;
 *  - the caption by the thumbs: a refusal ("Not enough energy"), at once;
 *  - the feed: one quiet line in the left column, for news that is not worth the lane right now.
 *
 * In a fight the lane carries only what the fight needs: a warning to act on, an encounter's own
 * call-outs, a first-time pointer at a control. Rewards and news go to the feed; headlines (level,
 * quest complete, a zone's name) wait for the fight to end.
 */
import type { Game } from '../game';
import { enclosed, screenBusy } from '../systems/intro';
import type { Hud } from './hud';
import { icon } from './icons';

interface QuestPrompt { questId: string; ready?: boolean; progress?: { index: number; count: number } }
interface Purchase {
  price: number;
  supply?: { name: string; count: number };
  fitting?: { id: string; stat: string; costs: string };
}
export type NoticeContext = QuestPrompt | Purchase;
interface Receipt { count: number; total: number; supply?: Purchase['supply']; stats: Map<string, string> }

interface Note {
  /** the same key replaces instead of queueing ("Crate Mites broken: 3/5" then "4/5") */
  key: string;
  title: string; sub: string; ic: string;
  /** Re-evaluate binding copy in the lane. Empty means its activity ended. */
  wording?: () => string;
  /** look: a toast kind, 'tip', or 'head' for a headline */
  kind: string; cls: string;
  /** 1 news, 2 loot, 3 quest and tips, then headlines, hand-ins, call-outs and danger */
  pri: number;
  secs: number;
  /** may show while a fight is on */
  fight: boolean;
  /** seconds it may wait for the lane; after that it is dropped (the feed has its line) */
  hold: number;
  age: number;
  quest?: QuestPrompt;
  receipt?: Receipt;
  /** Short-lived confirmations belong to the place where the player acted. */
  localZone?: string;
  /** a tip: the control it points at, and what to call when it leaves the lane */
  at?: string;
  /** write it to the feed if it never gets the lane */
  feed: boolean;
  /** a moment: a row under the lines (what it paid, as chips), the word that invites the tap, and what the tap does */
  extra?: string; tapWord?: string; tap?: () => void;
}
/** A small celebration on the lane (a set completed): the headline, what it is, what it paid, and one tap to see it. */
export interface MomentOpts { title: string; sub: string; chips?: string; tapWord?: string; tap?: () => void; feed?: string }
export interface TipOpts { title: string; text: string; at?: string; secs?: number }

const HEAD = 4, HAND_IN = 5, CALLOUT = 6, DANGER = 7;
const PRI: Record<string, number> = { info: 1, good: 2, loot: 2, pb: 2, secret: 3, find: 3, quest: 3, level: 3 };
const QUEUE = 4;
const keyOf = (s: string) => s.replace(/[\d/.,×+:-]+/g, '#').trim().toLowerCase();
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, '');

export class Notices {
  readonly el: HTMLElement;
  private tEl: HTMLElement; private sEl: HTMLElement; private xEl: HTMLElement;
  private q: Note[] = [];
  private cur: Note | null = null; private t = 0; private shown = 0; private gap = 0;
  private fittedWidth = 0;
  private pend: Array<{ text: string; title: string; kind: string; quest?: QuestPrompt }> = [];
  /** what is on the lane now and how many wait (for tests and the layout matrix) */
  get state() { return { on: this.cur ? this.cur.title : '', kind: this.cur?.kind ?? '', waiting: this.q.length }; }

  constructor(private game: Game, private hud: Hud) {
    this.el = document.createElement('div');
    this.el.className = 'note';
    this.el.innerHTML = '<div class="n-t"></div><div class="n-s"></div><div class="n-x"></div>';
    this.tEl = this.el.children[0] as HTMLElement; this.sEl = this.el.children[1] as HTMLElement; this.xEl = this.el.children[2] as HTMLElement;
  }

  /** A fight the lane must stay out of. A cinematic is not one: it owns the screen. */
  private fighting() { return this.hud.ctx === 'fight' && !this.game.cameraRig.cine; }
  /** A boss, a vault chamber, the gauntlet: fights whose banners and call-outs are the fight's own directions. */
  private encounter() { return this.hud.bossUp || enclosed(this.game); }
  private busy() { return this.hud.away || screenBusy(this.game) || !!this.game.panels?.modalOpen; }
  private obsolete(q: QuestPrompt) {
    if (q.progress && this.game.state.d.quests[q.questId]?.prog[q.progress.index] !== q.progress.count) return true;
    return this.game.quests.status(q.questId) !== (q.ready ? 'ready' : 'active');
  }
  private stale(n: Note) {
    const g = this.game;
    if (n.quest && this.obsolete(n.quest)) return true;
    if (n.wording) {
      const text = n.wording();
      if (!text) return true;
      if (n.sub !== text) {
        n.sub = text;
        if (n === this.cur) this.refreshSub(n);
      }
    }
    if (n.localZone !== undefined && (g.travelling || g.zoneName !== n.localZone || g.player.dead)) return true;
    // Closing a counter can return to its keeper. Moving on to a different
    // panel ends the visit, even if the player never stopped in the field.
    const panel = g.panels?.current;
    if (n.receipt && panel && panel !== 'talk' && panel !== (n.receipt.stats.size ? 'tinker' : 'shop')) return true;
    return n.cls.includes(' zone') && (n.title !== g.zoneName || enclosed(g) || g.player.dead);
  }

  /** Each charge gets its own complete System line, even for identical purchases.
   * Only the short confirmation is shared. A second tier replaces the first tier's stat. */
  private purchase(title: string, sub: string, kind: string, p: Purchase) {
    this.hud.log([title, sub, p.fitting?.costs].filter(Boolean).join(' · '), kind === 'good' ? 'sys' : 'loot');
    if (this.fighting()) return;
    // A completed transaction supersedes the arrival at this counter's town.
    if (this.cur?.cls.includes(' zone')) this.hide();
    this.q = this.q.filter(n => !n.cls.includes(' zone'));
    const prev = this.q.find(n => n.receipt && !this.stale(n))?.receipt;
    const stats = prev?.stats ?? new Map<string, string>();
    if (p.fitting) stats.set(p.fitting.id, p.fitting.stat);
    const count = (prev?.count ?? 0) + 1, total = (prev?.total ?? 0) + p.price;
    const supply = p.supply && (!prev || prev.supply?.name === p.supply.name)
      ? { name: p.supply.name, count: (prev?.supply?.count ?? 0) + p.supply.count } : undefined;
    if (prev) {
      title = supply ? `${supply.count} × ${supply.name}` : p.fitting ? `${count} upgrades` : `${count} purchases`;
      sub = p.fitting ? [...stats.values()].join(' · ') : `−${total} Scrip`;
    }
    this.push({ key: 'purchase', title, sub, kind, ic: '', cls: '', pri: HEAD, secs: 2.5, fight: false,
      hold: 2, age: 0, feed: false, receipt: { count, total, supply, stats }, localZone: this.game.zoneName });
  }

  toast(text: string, kind = 'info', detail: string | (() => string) = '', ic = '', context?: NoticeContext) {
    const wording = typeof detail === 'function' ? detail : undefined;
    const sub = typeof detail === 'string' ? detail : detail();
    if (context && 'price' in context) { this.purchase(text, sub, kind, context); return; }
    // a refusal belongs by the thumb that asked
    if (kind === 'warn' && !sub) { this.hud.caption(text, 'warn'); return; }
    const callout = kind === 'warn' || (kind === 'good' && this.encounter());
    // Teach a short-lived control before the course's "Go!" leaves it too late.
    const instruction = kind === 'info' && !!wording;
    if (this.fighting() && !callout && !instruction) {
      // a count going up ("Crate Mites broken: 4/5") is the quest line's to show: it comes back when it changes
      if (kind !== 'quest' || !/\d\s*\/\s*\d/.test(text)) this.toFeed(text, sub, kind, context);
      return;
    }
    const key = context ? 'quest:' + context.questId : keyOf(text);
    // A new control or field instruction may follow the reward that unlocked it.
    const brief = kind === 'loot' || kind === 'pb' || !!context?.progress || (kind === 'info' && !sub);
    this.push({ key, title: text, sub, wording, ic, kind, cls: '', pri: callout ? CALLOUT : instruction ? 3 : PRI[kind] ?? 1, secs: sub.length > 48 ? 3.5 : 2.5,
      fight: callout || instruction, hold: brief ? 4 : 12, age: 0, feed: true, quest: context });
  }

  banner(b1: string, b2 = '', cls = '') {
    const zone = b1 === this.game.zoneName, danger = cls.includes('danger'), level = cls.includes('level');
    // zone-wide news has no place indoors (systems/intro.ts, `enclosed`)
    if (zone && (enclosed(this.game) || this.game.player.dead)) return;
    // the fall owns the screen (hud.downed): the lane says nothing over it
    if (danger && this.game.player.dead) { this.hud.downed(b1, b2); return; }
    // A hostile zone borrows the danger colour. Only an actual threat may interrupt a wind-up.
    const handIn = cls.includes('hand-in');
    const fight = !zone && (danger || (!level && !handIn && this.encounter()));
    const hold = zone ? 8 : level ? 90 : handIn ? 4 : cls.includes('small') ? 10 : cls.includes('lz-crate') ? 20 : 45;
    // Quests.turnIn already writes the exact payout to System, including any surplus sold.
    this.push({ key: 'h:' + keyOf(b1), title: b1, sub: b2, ic: '', kind: 'head', cls: cls + (zone ? ' zone' : ''),
      pri: danger && !zone ? DANGER : fight ? CALLOUT : handIn ? HAND_IN : HEAD, secs: 2.5, fight, hold, age: 0,
      feed: !zone && !handIn, localZone: handIn ? this.game.zoneName : undefined });
  }

  /**
   * A moment: a headline that shows what was won and takes one tap (a set completed opens the book at its sets).
   * It waits for calm like any headline, holds a little longer, and writes its line to the feed either way.
   */
  moment(o: MomentOpts) {
    if (o.feed) this.hud.log(o.feed, 'quest');
    this.push({ key: 'm:' + keyOf(o.title + o.sub), title: o.title, sub: o.sub, ic: '', kind: 'head', cls: 'reward moment' + (o.tap ? ' tap' : ''), pri: HEAD, secs: 5.5, fight: false, hold: 90, age: 0, feed: false,
      extra: o.chips ?? '', tapWord: o.tapWord, tap: o.tap });
  }
  /** A tap on the lane: a tip goes away; a moment does what it offers. */
  tapped() {
    const c = this.cur;
    if (!c || this.busy()) return;
    if (c.kind === 'tip') { this.dismissTip(); return; }
    if (c.tap) { const f = c.tap; this.hide(); f(); }
  }

  /**
   * A first-time tip. With `at` it points at a control (the control pulses) and may show in a
   * fight; without, it waits for calm. False when the lane cannot take it yet: ask again later.
   */
  tip(o: TipOpts): boolean {
    const fight = this.fighting();
    // the controls it teaches are away (a panel, a conversation, a cinematic): ask again
    if (this.busy() || this.hud.drillAction || this.game.player.dead) return false;
    // the lane is free when nothing is on it and nothing that could show now is waiting (a headline held for after the fight does not count)
    if (this.cur || this.gap > 0 || this.q.some((n) => !fight || n.fight)) return false;
    if (fight && !o.at) return false;
    this.show({ key: 't:' + o.title, title: o.title, sub: o.text, ic: '', kind: 'tip', cls: '', pri: 3, secs: o.secs ?? 6, fight: !!o.at, hold: 0, age: 0, at: o.at, feed: false });
    return true;
  }
  /** Drop everything shown and waiting (capture tools: a clean frame). */
  clear() { this.q.length = 0; this.pend.length = 0; this.hide(); this.gap = 0; }
  /** Take back a line that has stopped being true (a gate's "sealed" warning once it opens): off the lane and out of the queue. */
  withdraw(text: string) {
    const k = keyOf(text);
    this.q = this.q.filter((n) => n.key !== k);
    if (this.cur?.key === k) this.t = Math.min(this.t, 0.01);
  }
  /** Put the tip away (a tap on it, or its control was used). */
  dismissTip() { if (this.cur?.kind === 'tip') this.t = Math.min(this.t, 0.01); }
  /** Preserve the time already spent reading when the device or weapon changes. */
  refreshTip(text: string) {
    const n = this.cur;
    if (n?.kind !== 'tip' || n.sub === text) return;
    n.sub = text;
    this.refreshSub(n);
    this.hud.pointAt(n.at ?? null);
  }
  get tipOn() { return this.cur?.kind === 'tip'; }
  /** something is showing in the lane */
  get lit() { return !!this.cur; }

  private push(n: Note) {
    // Write details at the event, before a replacement, overflow or interruption can lose them.
    if (n.feed && n.sub) { this.toFeed(n.title, n.sub, n.kind, n.quest); n.feed = false; }
    const c = this.cur;
    if (c?.key === n.key) {
      this.cur = n; this.draw(n); this.el.classList.add('on'); this.shown = 0; this.t = Math.max(this.t, 1.6);
      return;
    }
    const same = this.q.findIndex((x) => x.key === n.key);
    if (same >= 0) this.q.splice(same, 1);
    if (n.pri >= CALLOUT && !this.busy() && this.cutsIn(n)) {
      this.interrupt(n); return;
    }
    this.enqueue(n);
  }
  /** Apply the same priority rules for live events and the first frame out of a modal. */
  private cutsIn(n: Note) {
    const c = this.cur;
    if (n.pri === DANGER) return true;
    if (n.pri === CALLOUT) return !c || c.pri < CALLOUT;
    if (n.pri === HAND_IN || n.receipt) return !c || (c.pri < n.pri && c.kind !== 'tip' && !c.tap);
    return false;
  }
  private interrupt(n: Note) {
    const c = this.cur;
    if (c && c.kind === 'head' && c.pri < CALLOUT && (this.shown < 1.5 || c.tap) && !this.stale(c)) this.enqueue(c);
    this.show(n);
  }
  private enqueue(n: Note) {
    this.q.push(n);
    if (this.q.length > QUEUE) {
      let lo = 0;
      for (let i = 1; i < this.q.length; i++) if (this.q[i].pri < this.q[lo].pri) lo = i;
      this.drop(this.q.splice(lo, 1)[0]);
    }
  }
  private drop(n: Note) { if (n.feed && !this.stale(n)) this.toFeed(n.title, n.sub, n.kind, n.quest); }
  /** One feed line, written on the next frame so a twin line from the same system can land first. */
  private toFeed(title: string, sub: string, kind: string, quest?: QuestPrompt) {
    this.pend.push({ title, quest, text: sub ? `${title} · ${sub}` : title, kind: kind === 'good' || kind === 'info' || kind === 'pb' ? 'sys' : kind === 'secret' || kind === 'level' || kind === 'find' ? 'quest' : kind });
  }
  private flushFeed() {
    if (!this.pend.length) return;
    const recent = (this.hud.chatApi?.recent?.(15) ?? []).map(plain);
    for (const p of this.pend) {
      if (p.quest && this.obsolete(p.quest)) continue;
      const t = plain(p.title);
      if (recent.some((r) => r.includes(t))) continue;
      this.hud.log(p.text, p.kind); recent.push(plain(p.text));
    }
    this.pend.length = 0;
  }

  private draw(n: Note) {
    this.el.className = 'note ' + n.kind + (n.cls ? ' ' + n.cls : '') + (n.sub ? '' : ' solo');
    this.tEl.innerHTML = (n.ic ? icon(n.ic, 13, 2.3) : '') + '<span></span>';
    this.el.classList.toggle('walk-help', n.at === 'stick');
    this.tEl.lastElementChild!.textContent = n.title;
    const x = n.extra || n.tapWord ? `${n.extra ? `<div class="n-chips">${n.extra}</div>` : ''}${n.tapWord ? `<div class="n-tap">${n.tapWord}${icon('chev', 11, 3)}</div>` : ''}` : '';
    if (this.xEl.innerHTML !== x) this.xEl.innerHTML = x;
    this.refreshSub(n);
  }
  /** Change words without touching visibility, animation, priority or reading time. */
  private refreshSub(n: Note) {
    if (n.kind === 'tip') this.sEl.innerHTML = n.sub;
    else this.sEl.textContent = n.sub;
    this.fit(n);
  }
  /** Keep one line when it fits. Use the existing stacked treatment when a control
   * or the end of an instruction would disappear. Measure on change, never per frame. */
  private fit(n: Note) {
    this.fittedWidth = this.hud.viewWidth;
    this.hud.laneKick();
    if (n.kind === 'tip' || n.cls.includes('moment')) return;
    this.el.classList.add('brief');
    const title = this.tEl.lastElementChild!;
    if (this.sEl.scrollWidth > this.sEl.clientWidth || title.scrollWidth > title.clientWidth) this.el.classList.remove('brief');
  }
  private show(n: Note) {
    this.cur = n; this.t = n.secs; this.shown = 0;
    this.draw(n);
    void this.el.offsetWidth;
    this.el.classList.add('on');
    this.hud.pointAt(n.at ?? null);
  }
  private hide() {
    if (!this.cur) return;
    if (this.cur.at) this.hud.pointAt(null);
    this.cur = null; this.gap = 0.3;
    this.el.classList.remove('on');
  }

  update(dt: number) {
    this.flushFeed();
    // Keep a live lesson clear. Hold earned messages until it finishes,
    // including the result. A real attack cancels the lesson immediately.
    const fight = this.fighting(), busy = this.busy() || !!this.hud.drillAction;
    const resume = this.el.hidden && !busy;
    if (this.el.hidden !== busy) this.el.hidden = busy;
    // Waiting time includes time behind another notice. Reading a panel pauses
    // headlines and the counter's confirmation, but never freezes their validity.
    let best = -1;
    for (let i = 0; i < this.q.length; i++) {
      const n = this.q[i];
      if (!busy || (n.kind === 'loot' && !n.receipt) || n.kind === 'pb') n.age += dt;
      if (this.stale(n)) { this.q.splice(i--, 1); continue; }
      if (n.age > n.hold) { this.q.splice(i--, 1); this.drop(n); continue; }
      if (fight && !n.fight) continue;
      if (best < 0 || n.pri > this.q[best].pri) best = i;
    }
    if (this.cur && this.stale(this.cur)) this.hide();
    if (busy) {
      // A receipt already shown must not restart after the next panel (including the ending card).
      if (this.cur?.kind === 'tip' || this.cur?.localZone !== undefined) this.hide();
      return;
    }
    // A warning queued under a panel must beat even a paused headline on the first free frame.
    const next = this.q[best];
    if (next && this.cutsIn(next)) {
      this.interrupt(this.q.splice(best, 1)[0]);
      return;
    }
    if (this.cur) {
      if (resume || this.fittedWidth !== this.hud.viewWidth) this.fit(this.cur);
      this.t -= dt; this.shown += dt;
      // news that was up when a fight began steps out for it
      if (fight && !this.cur.fight && this.shown > 0.4) {
        // a headline it cut short comes back when the fight is over
        if (this.cur.kind === 'head' && this.shown < 1.5 && this.t > 0.01) this.enqueue(this.cur);
        this.t = 0;
      }
      // a line that is holding others up keeps to its minimum
      else if (next && this.shown > (this.cur.sub.length > 48 ? 2.5 : 1.5) && this.cur.kind !== 'tip') this.t = 0;
      if (this.t <= 0) this.hide();
      return;
    }
    if (this.gap > 0) this.gap -= dt;
    if (next && this.gap <= 0) this.show(this.q.splice(best, 1)[0]);
  }
}
