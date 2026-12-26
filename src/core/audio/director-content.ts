/**
 * The director's ear for the content added after the first sound pass. Reads the game, never writes:
 *
 *  - gameplay events carry cue IDs, medal tiers and numeric clocks independently of HUD delivery;
 *  - the field runner's log (start, bump, fail) by step kind: the objective tick, a puzzle lamp, the
 *    photo's shutter; a field job's completion gets the sting of its kind;
 *  - state edges: fast travel out and in, the map and the quick tray, the opening shot;
 *  - conversation voices: soft syllables paced by the reveal cursor (ui/speech.ts),
 *    a voice and pitch per speaker;
 *  - other adventurers and the town smiths play as a distant crowd (two voices, gone by 32 m);
 *  - positional loops by data: each outpost's brazier, tarp and mast (data/outposts.ts), Rivet Row's
 *    welders and steam vents (dressing info), the Docks' cranes.
 */
import type { Engine, PlayOpts } from '../audio';
import type { LoopName } from './loops';
import type { SfxName } from './sfx';
import { OUTPOSTS } from '../../data/outposts';
import { FIELD_BY_ID } from '../../data/quests-field';
import { TOWN } from '../../world/layout';
import { speech } from '../../ui/speech';

type V3 = { x: number; y: number; z: number };
const R = (a: number, b: number) => a + (b - a) * Math.random();

/** a speaker's voice: timbre and pitch. Named people are cast; everyone else is hashed from their id */
type Voice = 'voice_warm' | 'voice_bright' | 'voice_gruff' | 'voice_reedy' | 'voice_tin';
const CAST: Record<string, [Voice, number]> = {
  quest1: ['voice_gruff', 0.92], quest2: ['voice_warm', 0.95], quest3: ['voice_gruff', 1.08], weapons: ['voice_gruff', 0.8], tinker: ['voice_reedy', 1.12],
  folk1: ['voice_warm', 1.18], stable: ['voice_warm', 0.84], folk13: ['voice_bright', 1.2], folk15: ['voice_reedy', 0.95], folk6: ['voice_gruff', 1.0], folk7: ['voice_gruff', 0.95],
  bram: ['voice_warm', 0.78],
};
const POOL: Voice[] = ['voice_warm', 'voice_bright', 'voice_gruff', 'voice_reedy'];
function voiceOf(id: string): [Voice, number] {
  if (CAST[id]) return CAST[id];
  let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h >>>= 0;
  return [/proctor|foreman|robot|unit/i.test(id) ? 'voice_tin' : POOL[h % POOL.length], 0.85 + ((h >>> 8) % 40) / 100];
}

/** the Docks' cranes (world/dressing/works.ts BERTH and ROADC) and how high their winches sit */
const CRANES: Array<{ x: number; z: number; h: number }> = [{ x: 46.2, z: 164, h: 8.5 }, { x: 57.15, z: 118, h: 9.8 }];
/** outpost parts in the post's own frame (world/outposts.ts): the brazier, the lean-to's tarp, the mast */
const CAMP: Array<[string, LoopName, number, number, number, number, number]> = [
  // id, loop, local x, local z, height, radius, level
  ['fire', 'fire', 0.8, -2.3, 0.8, 14, 0.55], ['tarp', 'tarp', 2.1, -5.0, 2.0, 14, 0.6], ['mast', 'mast', -4.2, -2.8, 7, 20, 0.7],
];
const wp = (o: { x: number; z: number; yaw: number }, lx: number, lz: number): [number, number] => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };

/** a field job's kind, for its success sting */
function family(id: string): 'hunt' | 'run' | 'puzzle' | 'search' | 'guard' {
  const q = FIELD_BY_ID[id];
  const ts = new Set((q?.steps ?? []).map((s) => s.t));
  if (ts.has('run')) return 'run';
  if (ts.has('sequence') || ts.has('route') || ts.has('signs')) return 'puzzle';
  if (ts.has('escort') || ts.has('defend')) return 'guard';
  if (ts.has('scan') || ts.has('photo') || ts.has('use') || ts.has('drop')) return 'search';
  return 'hunt';
}
export type ContentCue =
  | { id: 'tally_set' | 'tally_cog' | 'tally_trade' | 'tally_stamp' | 'ot_start' | 'ls_wave' | 'ls_record' | 'ah_handover' }
  | { id: 'medal'; tier: number }
  | { id: 'countdown'; key: string; left: number }
  | { id: 'escort'; key: string; danger: boolean };
const MEDALS: readonly SfxName[] = ['medal_bronze', 'medal_silver', 'medal_gold'];

function dropQuiet(g: any) {
  const ev = g.living?.events?.ev;
  return ev?.phase === 'inbound' && ev.eta < 5.6;
}

export class ContentSound {
  private pending: SfxName[] = [];
  private seen = { fieldAccept: '', fieldDone: '', departed: false, post: false, medal: false, trade: false, trap: false };
  private zoneEvents?: object;
  private clocks = new Map<string, { sec: number; alarm: number; at: number }>();
  private partyAt = 0;
  private travelling = false; private fast = false; private mapAt = -9;
  private panel = ''; private tray = false; private cine: string | null = null;
  private logLast: unknown = null; private logInit = false;
  private t = 0;
  private voice = { done: 0, next: 0 };
  private advMem = new WeakMap<object, string>();
  private cheerAt = -99;
  private loopsOn = new Set<string>();

  constructor(private e: Engine, private g: any, private push: (name: string, o?: PlayOpts) => void) {
    const ev = g.state?.events;
    if (ev) ev.on('questUpdate', (x: { id?: string }) => {
      const id = x?.id; if (!id || !FIELD_BY_ID[id]) return;
      if (g.state?.d?.quests?.[id]?.state === 'done') this.seen.fieldDone = id; else this.seen.fieldAccept = id;
    });
    ev?.on('contentCue', (cue: ContentCue) => this.onCue(cue));
    ev?.on('flag', ({ key }: { key: string }) => {
      if (key.startsWith('post_')) this.seen.post = true;
      if (key === 'shift_crack') {
        const stage = g.state.d.flags.shift_crack;
        if (stage >= 1 && stage <= 5) this.pending.push(stage < 4 ? 'quarry_slip' : 'quarry_brace');
      }
    });
  }

  // The drop system can arrive after the sound director. Listen once per instance.
  wrap() {
    const events = this.g.living?.events?.on;
    if (!events?.on || events === this.zoneEvents) return;
    this.zoneEvents = events;
    events.on('trap', () => { this.seen.trap = true; });
  }

  private onCue(cue: ContentCue) {
    switch (cue.id) {
      case 'countdown': case 'escort': {
        let clock = this.clocks.get(cue.key);
        if (!clock) {
          clock = { sec: -1, alarm: -Infinity, at: this.t };
          this.clocks.set(cue.key, clock);
        }
        clock.at = this.t;
        if (cue.id === 'escort') {
          if (!cue.danger) clock.alarm = -Infinity;
          else if (this.t - clock.alarm >= 8) { clock.alarm = this.t; this.pending.push('fq_alarm'); }
        } else {
          const sec = Math.ceil(cue.left);
          if (sec > 0 && sec <= 10 && sec < clock.sec) {
            this.push('fq_count', { pitch: sec <= 3 ? 1.5 : 1, vol: sec <= 3 ? 1 : 0.8 });
          }
          clock.sec = sec;
        }
        return;
      }
      case 'medal': {
        const name = MEDALS[cue.tier - 1];
        if (name) { this.seen.medal = true; this.pending.push(name); }
        return;
      }
      case 'tally_trade': this.seen.trade = true; break;
      case 'ls_record': this.seen.medal = true; break;
    }
    this.pending.push(cue.id);
  }

  // ---------------------------------------------------------------- per frame, before the queue resolves
  poll(dt: number) {
    const g = this.g, e = this.e;
    this.t += dt;
    // fast travel: out, and in at the post
    const tr = !!g.travelling;
    if (tr && !this.travelling) { this.seen.departed = true; this.fast = false; }
    if (!tr && this.travelling && this.fast) { this.push('ft_arrive'); }
    this.travelling = tr;
    // the map and the quick tray
    const cur = String(g.panels?.current ?? '');
    if (cur === 'map') this.mapAt = this.t;
    this.panel = cur;
    const tray = !!g.hud?.trayOpen;
    if (tray !== this.tray) this.push('tray_slide', { pitch: tray ? 1.12 : 0.9 });
    this.tray = tray;
    // the opening shot
    const cine = g.cine?.playing ?? null;
    if (cine === 'open' && this.cine !== 'open') e.play('open_sting');
    this.cine = cine;
    try { this.pollRunner(); } catch { /* */ }
    try { this.pollVoice(); } catch { /* */ }
    try { this.pollAdvs(); } catch { /* */ }
    for (const [key, clock] of this.clocks) if (this.t - clock.at > 1.5) this.clocks.delete(key);
  }

  /** slow tick (10 Hz): positional sources */
  sources() {
    const g = this.g, e = this.e, pl = g.player?.pos;
    if (!pl) return;
    const out = !!g.started && !g.travelling && !g.interior;
    // the nearest outpost's camp: brazier, tarp, mast (the mast sings louder once its post is lit)
    let near: (typeof OUTPOSTS)[number] | null = null, nd = 40;
    for (const o of OUTPOSTS) { const d = Math.hypot(o.x - pl.x, o.z - pl.z); if (d < nd) { nd = d; near = o; } }
    for (const [id, name, lx, lz, h, r, lv] of CAMP) {
      const key = 'camp_' + id;
      if (!out || !near) { this.off(key, name); continue; }
      const [x, z] = wp(near, lx, lz), y = (g.terrain?.h?.(x, z) ?? 0) + h;
      const lit = !!g.field?.travel?.unlocked?.(near.id);
      const night = !!g.env?.isNight?.();
      const k = id === 'mast' ? (lit ? 1 : 0.35) : id === 'fire' ? (night ? 1.2 : 0.8) : 0.6 + 0.6 * Math.min(1, g.env?.w?.wind ?? 0.5);
      this.on(key, name, lv * k, { x, y, z }, r);
    }
    // Rivet Row's welders and steam vents, the two nearest of each; the Docks' cranes
    const info = g.dressing?.info;
    const lamps = out && g.env?.isNight?.() && !dropQuiet(g);
    this.nearest('lamp', 'arc', lamps ? g.town?.lanterns ?? [] : [], 1, 8, 0.15, pl);
    this.nearest('worklight', 'arc', lamps ? info?.lamps ?? [] : [], 1, 8, 0.13, pl);
    if (out && g.state?.d?.flags?.shift_party === 1 && this.t >= this.partyAt &&
        !dropQuiet(g) && g.panels?.current !== 'talk' && !g.cine?.playing && !g.cameraRig?.cine && !g.hooks?.storyScene?.() &&
        Math.hypot(pl.x - TOWN.plazaX, pl.z - TOWN.plazaZ) < 22) {
      this.partyAt = this.t + R(7, 13);
      e.play('yard_applause', { pos: { x: TOWN.plazaX + R(-5, 5), y: 1.4, z: TOWN.plazaZ + R(-5, 5) } });
    }
    this.nearest('welder', 'welder', out ? info?.welders ?? [] : [], 2, 22, 0.7, pl);
    this.nearest('vent', 'steam_vent', out ? info?.vents ?? [] : [], 2, 18, 0.6, pl);
    this.nearest('crane', 'crane', out ? CRANES.map((c) => ({ x: c.x, y: (g.terrain?.h?.(c.x, c.z) ?? 0) + c.h, z: c.z })) : [], 2, 40, 0.55, pl);
  }
  private nearest(tag: string, name: LoopName, pts: V3[], n: number, r: number, lv: number, pl: V3) {
    const best: Array<[number, number]> = [];
    for (let i = 0; i < pts.length; i++) { const p = pts[i], d = Math.hypot(p.x - pl.x, p.y - pl.y, p.z - pl.z); if (d < r) best.push([d, i]); }
    best.sort((a, b) => a[0] - b[0]);
    const keep = new Set(best.slice(0, n).map((b) => tag + b[1]));
    for (const k of [...this.loopsOn]) if (k.startsWith(tag) && !keep.has(k)) this.off(k, name);
    for (const [, i] of best.slice(0, n)) this.on(tag + i, name, lv, pts[i], r);
  }
  private on(id: string, name: LoopName, vol: number, at: V3, r: number) { this.loopsOn.add(id); this.e.loopAt(id, name, vol, at, { r }); }
  private off(id: string, name: LoopName) { if (this.loopsOn.delete(id)) this.e.loopAt(id, name, 0, null); }

  // ---------------------------------------------------------------- the field runner's log
  private pollRunner() {
    const run = this.g.field?.runner, log: any[] | undefined = run?.log;
    if (!log) return;
    // the first look only marks where the log is (a loaded save's old lines are not news)
    if (!this.logInit) { this.logInit = true; this.logLast = log.length ? log[log.length - 1] : null; return; }
    let i = this.logLast ? log.lastIndexOf(this.logLast) + 1 : 0;
    if (this.logLast && i === 0) i = Math.max(0, log.length - 4);   // spliced away: take the newest few
    for (; i < log.length; i++) {
      const L = log[i];
      const q = FIELD_BY_ID[L.q], step = q?.steps?.[L.i];
      if (L.ev === 'bump') {
        const n = (q && this.g.quests?.progress?.(q)?.[L.i]) ?? 0;
        this.flags.tick = true;
        if (step?.t === 'sequence') this.push('fq_lamp', { pitch: Math.pow(2, [0, 3, 5, 7, 10, 12][Math.min(5, Math.max(0, n - 1))] / 12) });
        else if (step?.t === 'photo') { this.flags.shot = true; this.push('fq_shutter'); }
        else this.push('fq_tick', { pitch: 1 + Math.min(6, n) * 0.06 });
      } else if (L.ev === 'fail') { this.flags.fail = true; this.push('fq_fail'); }
    }
    this.logLast = log.length ? log[log.length - 1] : null;
  }

  // Follow the reveal cursor in every script. Tapping to finish never plays a burst.
  private pollVoice() {
    const v = this.voice, shown = Math.floor(speech.shown);
    if (!speech.speaking || shown < v.done) { v.done = 0; v.next = 0; }
    if (!speech.speaking || shown === v.done) return;
    const advance = shown - v.done;
    v.done = shown;
    if (advance > 6 || this.t < v.next) return;
    const [voice, pitch] = voiceOf(String(this.g.panels?.arg?.npc ?? 'folk'));
    v.next = this.t + 0.11;
    this.e.play(voice, { pitch: pitch * (shown + 3 >= speech.text.length ? 0.92 : R(0.97, 1.05)), vol: 0.5 });
  }

  // ---------------------------------------------------------------- adventurers' emotes
  private pollAdvs() {
    const list = this.g.living?.advs?.list;
    if (!list || dropQuiet(this.g)) return;
    for (const a of list) {
      const act = String(a.act2 ?? '');
      const was = this.advMem.get(a) ?? '';
      if ((act === 'cheer' || act === 'wave') && act !== was && a.dist < 26 && this.t - this.cheerAt > 2.5) {
        this.cheerAt = this.t;
        this.e.play('adv_cheer', { pos: { x: a.x, y: a.y + 1.6, z: a.z }, pitch: R(0.85, 1.2), delay: act === 'wave' ? 0.3 : 0.1 });
      }
      this.advMem.set(a, act);
    }
  }

  // ---------------------------------------------------------------- cue resolution
  /** true when the cue is replaced by (or merged into) a content sound */
  pre(name: string, o?: PlayOpts): boolean {
    const g = this.g, e = this.e, pl = g.player?.pos, drop = g.living?.events?.ev;
    switch (name) {
      case 'beacon_lit': if (this.seen.post) { e.play('post_online'); e.duckHit(0.4, 1); return true; } break;
      case 'enemy_attack_tell':
        if (this.seen.trap && !o?.pos) {
          e.play('crate_trap', { len: g.living?.events?.trapTele?.t ?? 1.35 });
          e.duckHit(0.65, 1.35);
          return true;
        }
        if (!o?.pos && drop?.variant === 'storm' && drop.phase === 'guarded') {
          e.play('crate_storm', { len: 1.3 });
          e.duckHit(0.6, 1.3);
          return true;
        }
        break;
      case 'lever':
        if (!o?.pos && drop?.phase === 'opening') { e.play('crate_pawl', o); return true; }
        if (this.runnerTicked) return true;
        break;
      case 'chest_open':
        if (drop?.phase === 'revealing' && !o?.pos) {
          e.play('crate_burst', o);
          return true;
        }
        break;
      case 'ui_close': if (this.seen.departed) return true; break;   // the travel confirm's own sound is the tap
      case 'teleport': if (this.seen.departed) { this.fast = true; if (this.t - this.mapAt < 1.5) e.play('map_travel'); e.play('ft_depart', { delay: 0.05 }); return true; } break;
      case 'quest_accept': if (this.seen.fieldAccept) { e.play('fq_accept'); return true; } break;
      case 'quest_complete':
        if (this.seen.fieldDone) { e.play(('sting_' + family(this.seen.fieldDone)) as SfxName); return true; }
        break;
      case 'quest_progress': case 'checkpoint': case 'secret':
        // the runner's own tick plays for the step
        if (this.runnerTicked) return true;
        break;
      case 'plate_click': case 'arc_zap': if (this.runnerTicked && !o?.pos) return true; break;
      case 'ui_error': case 'defeat': if (this.runnerFailed) return true; break;
      case 'ui_tap': if (this.runnerShot) return true; break;
      case 'course_pb': if (this.seen.medal) return true; break;
      case 'ui_open': if (g.panels?.current === 'map') { e.play('map_open'); return true; } break;
      case 'ui_tab': if (g.panels?.current === 'map') { e.play('map_tab'); return true; } break;
      case 'ui_click':
        if (this.seen.trade) return true;
        // the conversation sheet ticks every sixth letter: the speaker's voice is that sound now
        if (speech.speaking && (o?.vol ?? 1) < 0.2) return true;
        if (g.panels?.current === 'map') { e.play('map_tab', { pitch: 1.15 }); return true; }
        break;
      // other people's business, played as a distant crowd
      case 'hit_metal_light': case 'hit_metal': {
        if (!o?.pos || !pl) break;
        if (this.mobNear(o.pos, 4)) break;   // a blow on a robot: the director's impact table decides
        e.play(this.advNear(o.pos) ? 'adv_hit' : 'smith_strike', { pos: o.pos, vol: Math.min(1, (o.vol ?? 1) * 2), pitch: o.pitch && o.pitch > 1.1 ? 1 : o.pitch });
        return true;
      }
      case 'rifle_fire': case 'bow_release': case 'xbow_fire': if (o?.pos && this.advNear(o.pos)) { e.play('adv_shot', { pos: o.pos, pitch: name === 'rifle_fire' ? 1 : 1.3 }); return true; } break;
      case 'swing_light': case 'spear_thrust': if (o?.pos && this.advNear(o.pos)) { e.play('adv_swing', { pos: o.pos }); return true; } break;
      case 'kill_pop': if (o?.pos && pl && Math.hypot(o.pos.x - pl.x, o.pos.z - pl.z) > 8 && this.advNear(o.pos, 9)) { e.play('kill_pop', { ...o, cat: 'crowd' }); return true; } break;
    }
    return false;
  }

  /** what this frame's runner log said (pollRunner sets these) */
  private get runnerTicked() { return this.flags.tick; }
  private get runnerFailed() { return this.flags.fail; }
  private get runnerShot() { return this.flags.shot; }
  private flags = { tick: false, fail: false, shot: false };
  /** Deliver one-shot events before the director resolves the frame's generic cues. */
  lines() {
    for (const name of this.pending) {
      if (name === 'ah_handover') this.e.duckHit(0.6, 1.5);
      if (name === 'fq_alarm') this.e.duckHit(0.45, 0.8);
      if (name === 'quarry_slip' || name === 'quarry_brace') {
        const stage = this.g.state.d.flags.shift_crack;
        this.push(name, { pitch: [1, 1.17, 1, 0.8, 1.08, 0.86][stage] });
      } else this.push(name);
    }
    this.pending.length = 0;
  }
  endFrame() {
    this.seen.post = this.seen.medal = this.seen.trade = this.seen.trap = false;
    this.seen.fieldAccept = ''; this.seen.fieldDone = ''; this.seen.departed = false;
    this.flags.tick = false; this.flags.fail = false; this.flags.shot = false;
  }

  private advNear(p: V3, r = 4) { for (const a of this.g.living?.advs?.list ?? []) if (Math.abs(a.x - p.x) < r && Math.abs(a.z - p.z) < r) return a; return null; }
  private mobNear(p: V3, r: number) { for (const m of this.g.mobs?.list ?? []) if (m.rig && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) - (m.radius ?? 0) < r) return m; return null; }
}
