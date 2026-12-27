import * as THREE from 'three';
import { bountiesOpen } from '../systems/intro';
import { bearing, navigation, routeLook } from '../systems/navigation';
import { TargetHold } from './target-hold';
import { meleeScale, meleeSight } from './target-sight';
import { reservePlate } from './nameplates';
import { burstIndex, reserveFloat } from './floats';
import { healthPercent, levelStamp, threat } from './threat';
import type { Btn } from '../core/input';
import { keyFor, viewKey } from './bindings';
import './scope-hint.css';
import './route-look.css';
import { clamp, clamp01, fmtNum } from '../core/util';
import type { Game } from '../game';
import { OVERDRIVE_LEVEL, SLOT3_LEVEL, WEAPONS } from '../data/weapons';
import { BLAST_WALL } from '../world/layout';
import { toggleView } from '../systems/view';
import { icon } from './icons';
import { ARRIVAL_NOTICE, CTX_SEAT, formFor, landscapeSeat, OUTSIDE, pickLayout, rangedFor, SLOT_IDS, type Form, type Layout, type Place, type SlotId, type Stance } from './layout';
import { steerTouch } from './touch-controls';
import { Notices, type MomentOpts, type TipOpts } from './notices';
import { readMech } from './mechRead';
import { broodFrame, finishResult } from './encounter';
import type { Living } from '../systems/living';
import type { Mob } from '../systems/mobs';
import { QuickWheel, type QuickItem } from './quick';
import './style.css';
import './foundry.css';
import './encounter.css';
import './touch-controls.css';

const _v = new THREE.Vector3();
export const el = (tag: string, cls = '', html = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

interface Plate { root: HTMLElement; fill: HTMLElement | null; marked: boolean; compact: boolean; canShift: boolean; used: boolean; key: string; sig: string; stag?: HTMLElement | null;
  /** laid out this frame: the anchor on screen, the scale, the box size at scale 1, who gives way to whom, a bar alone */
  x: number; y: number; sc: number; w: number; h: number; pri: number; op: number; thin: boolean; shown: boolean;
  speaker?: { x:number; y:number; w:number; h:number } }
export interface PlateInfo { name: string; level?: number; hp?: number; cls?: string; title?: string; mark?: '' | 'y' | 'g' | 't'; markText?: string; scale?: number;
  /** robots: status icons (shock, burn, jam), the stagger meter (elites) and the broken state */
  fx?: string[]; stagger?: number; broken?: boolean;
  /** robots only: true on the target, false on the rest. The target and the elites carry a full plate;
   *  the approach shows one level badge and a thin bar takes over when a robot joins in. */
  focus?: boolean;
  /** Keep this robot's bar at its body while another subject owns the top frame. */
  body?: boolean }
interface Dmg {
  target?: object; kind: string; amount: number; hits: number;
  pendingBreak: boolean; badge: boolean;
  el: HTMLElement; t: number; x: number; y: number; z: number; vx: number; vy: number; life: number; crit: boolean; hw: number; slot?: number; word?: boolean; relevant?: () => boolean }
export type ActionId = 'attack' | 'dodge' | 'jump' | 'skill1' | 'skill2' | 'skill3' | 'overdrive' | 'swap' | 'kit' | 'target' | 'mount' | 'board' | 'holster' | 'grapple'
  /** shooter stance: main fire, the other thumb's fire (only while aiming), aim down sights, reload */
  | 'fire' | 'fire2' | 'aim' | 'reload';
/** One button of the action bar, as combat describes it (docs/COMBAT.md, "Combat to HUD interface"). */
export interface ActionSlot {
  id: ActionId;
  /** icon id; weapon-specific for attack and skills */
  icon: string;
  /** the action's name: never printed on the button (docs/HUD.md); shown once as a caption on first uses, and on hover on a desktop */
  label: string;
  state: 'ready' | 'cooldown' | 'noenergy' | 'locked' | 'hidden' | 'active';
  /** 0..1 of the cooldown remaining, for the sweep */
  cd?: number;
  /** 0..1 of an attack hold, Overdrive, or time left to counter */
  charge?: number;
  /** kits left, ammo */
  count?: number;
  /** shooter stance: the magazine's size, printed beside `count` on reload */
  mag?: number;
  /** seconds of cooldown left, printed over the sweep when given */
  cdSec?: number;
  /** level that opens a `locked` slot (a locked slot is not drawn) */
  unlock?: number;
}
/** Extras for the target frame: stagger under health, the broken state, status-effect icons. */
export interface TargetState { stagger: number; broken: boolean; effects: string[] }
export interface ActBtn {
  id: ActionId; root: HTMLElement; ico: HTMLElement; cd: HTMLElement; cdt: HTMLElement; cnt: HTMLElement; ring: SVGCircleElement; oda: SVGCircleElement | null; cap: HTMLElement;
  btn: Btn;
  // what is on screen now, so an unchanged slot costs nothing
  icon: string; label: string; state: ActionSlot['state']; cdQ: number; cdTxt: string; chargeQ: number; cnt_: string; cdSec: number; odQ: number; capTxt: string;
  uses: number; useKey: string; ptr: number; sx: number; sy: number; lx: number; ly: number; aim: boolean; hold: number; wheel: boolean;
}
interface ActSpec { btn: Btn; cls: string; key: string }
/** What each action is. Where it sits and how big it is comes from the layout table (layout.ts). */
const ACT: Record<ActionId, ActSpec> = {
  attack: { btn: 'attack', cls: 'atk', key: 'LMB' },
  dodge: { btn: 'dodge', cls: '', key: keyFor('dodge') },
  skill1: { btn: 'skill1', cls: 'sk', key: keyFor('skill1') },
  skill2: { btn: 'skill2', cls: 'sk', key: keyFor('skill2') },
  jump: { btn: 'jump', cls: '', key: '␣' },
  skill3: { btn: 'skill3', cls: 'sk', key: keyFor('skill3') },
  overdrive: { btn: 'overdrive', cls: 'od', key: keyFor('overdrive') },
  kit: { btn: 'potion', cls: 'chip kit', key: keyFor('potion') },
  swap: { btn: 'swap', cls: 'chip swp', key: keyFor('swap') },
  target: { btn: 'target', cls: '', key: keyFor('target') },
  mount: { btn: 'mount', cls: 'chip', key: keyFor('mount') },
  // the hoverboard call: a desktop hotbar slot; a phone has it in the quick wheel (no thumb seat)
  board: { btn: 'board', cls: 'chip', key: keyFor('board') },
  // empty hands or draw again: a desktop hotbar slot; a phone has it in the quick wheel (no thumb seat)
  holster: { btn: 'holster', cls: 'chip', key: keyFor('holster') },
  // the grapple out in the zone: a phone has it on the context seat while a ring or a robot is in its sights
  grapple: { btn: 'grapple', cls: 'chip', key: keyFor('grapple') },
  // main fire is the attack input to combat; the other thumb's fire, aim and reload are their own
  fire: { btn: 'attack', cls: 'atk', key: 'LMB' },
  fire2: { btn: 'fire2', cls: 'f2', key: '' },
  aim: { btn: 'aim', cls: 'aim', key: 'RMB' },
  reload: { btn: 'reload', cls: 'rl', key: keyFor('reload', true) },
};
/** the buttons a drag from steers the view, as a drag on the view would */
const STEERS = new Set<ActionId>(['attack', 'fire', 'fire2']);
/** times a skill's name is shown as a caption when it is used, before the player knows it */
const LEARNED = 3;
const LEGACY_ID: Record<string, ActionId> = { potion: 'kit' };
const ACT_IDS = Object.keys(ACT) as ActionId[];
const IDX = Object.fromEntries(ACT_IDS.map((k, i) => [k, i])) as Record<ActionId, number>;
/** status effect id -> icon id */
const FX_ICON: Record<string, string> = { shock: 'shock', burn: 'burn', jam: 'jam', guard: 'shield', mend: 'kit' };
const MENUS: Array<[id: string, ic: string, label: string, key: string]> = [['bag', 'bag', 'Pack', keyFor('bag')], ['quests', 'quests', 'Quests', keyFor('quests')], ['map', 'map', 'Map', keyFor('map')], ['char', 'char', 'Character', keyFor('char')], ['tally', 'book', 'Tally', keyFor('tally')], ['menu', 'gear', 'Settings', keyFor('menu')], ['view', 'eye', 'View', viewKey]];
export type HudContext = 'explore' | 'fight' | 'ride';

/**
 * The HUD (docs/HUD.md), built from DOM: frames, touch controls, toasts, nameplates, damage text.
 * It shows what the moment needs: an action budget of seven buttons in a fight, no labels, nothing
 * locked, rare actions behind the quick wheel and the menu glyph, and information that fades when
 * it stops changing.
 */
/** interiors by name (game.interior), for the line under the minimap and the map's place chip */
const PLACES: Record<string, string> = { vault: 'Training Vault', arena: 'Titan Works', workings: 'High Workings', locks: 'Drowned Locks' };

export class Hud {
  root: HTMLElement;
  hud: HTMLElement;
  private unit!: HTMLElement; private hpFill!: HTMLElement; private hpLag!: HTMLElement; private hpText!: HTMLElement; private enFill!: HTMLElement;
  private lvl!: HTMLElement; private nameEl!: HTMLElement; private scripEl!: HTMLElement; private buffs!: HTMLElement;
  private tframe!: HTMLElement; private tName!: HTMLElement; private tFill!: HTMLElement; private tLag!: HTMLElement; private tSub!: HTMLElement;
  private boss!: HTMLElement; private bossName!: HTMLElement; private bossFill!: HTMLElement; private bossLag!: HTMLElement; private bossSub!: HTMLElement;
  private mini!: HTMLCanvasElement; private zoneEl!: HTMLElement; private clockEl!: HTMLElement;
  tracker!: HTMLElement;
  private logEl!: HTMLElement; private xpFill!: HTMLElement; private xpText!: HTMLElement;
  private stick!: HTMLElement; private stickNub!: HTMLElement;
  private ibtn!: HTMLElement; private ibtnLabel!: HTMLElement; private ibtnIcon!: HTMLElement;
  private cancelPrompt!: () => void;
  private result!: HTMLElement;
  private brood: Mob | null = null;
  private pinned: Mob | null = null;
  private readonly targetHold: TargetHold;
  private centerButton!: HTMLElement;
  private routeAngle: number | null = null;
  private lostTarget: object | null = null;
  private lostTime = 0;
  get needsCenter() { return this.lostTime >= .8; }
  private reticleState: TargetState | null = null;
  private guideMark: HTMLElement | null = null;
  private localThreat = false;
  /** every toast, banner and tip: one lane, a queue, and what a fight lets through (notices.ts) */
  readonly notices: Notices;
  private streakEl!: HTMLElement; private streakSig = ''; private streakTier = 0; private pointed: HTMLElement | null = null;
  private floatEl!: HTMLElement; private reticle!: HTMLElement; private lowHp!: HTMLElement;
  private timerOwner?: object;
  private timerEl!: HTMLElement; private timerT = 0; private timerSig = ''; private timerWard = -1;
  private plates = new Map<string, Plate>();
  private plateList: Plate[] = []; private plateBoxes: number[] = [];
  /** Run the guide's presentation pass after the quest giver, so every
   * other caption can see the current frame's waypoint footprint. */
  drawWaypoint?: (occupied: number[]) => void;
  private nearNpc = ''; private talkNpc = ''; private safeGround = false;
  private reader: Mob | null = null;
  private reading: Mob | null = null;
  private readAt = new THREE.Vector3();
  private readScore = Infinity;
  private damageBoxes: number[] = [];
  private sightBox = { x: 0, y: 0, half: 0 };
  private dmgs: Dmg[] = []; private dmgPool: HTMLElement[] = [];
  acts = {} as Record<ActionId, ActBtn>;
  private actsEl!: HTMLElement; private barEl!: HTMLElement; private actsSig = ''; private mirror = false;
  /** the slots as last given to setActionBar, kept so the bar can be redrawn every frame */
  private actBase: Partial<Record<ActionId, ActionSlot>> = {};
  /** what callers of the older `setAct` want of a button, and the frame they last said so (mounts restyle buttons while riding) */
  private actOver: Partial<Record<ActionId, { icon?: string; off?: boolean; hidden?: boolean; n: number }>> = {};
  private actFrame = 0;
  private actTmp: ActionSlot = { id: 'attack', icon: '', label: '', state: 'hidden' };
  private tStg!: HTMLElement; private bStg!: HTMLElement; private tFx!: HTMLElement; private bFx!: HTMLElement;
  private tStateSig = ''; private tStaggerPct = 0; private tBroken = false;
  /** the panel shortcuts: in the menu tray on a phone, in the micro menu on a desktop */
  menuBtns: Record<string, HTMLElement> = {};
  private hub!: HTMLElement; private tray!: HTMLElement; private trayGrid!: HTMLElement; private trayInfo!: HTMLElement; private micro!: HTMLElement; private trayOpen = false; private traySig = '';
  /** set by the panels module */
  onMenu: (id: string) => void = () => {};
  /** draw callback for the minimap (set by the map module) */
  drawMini: ((ctx: CanvasRenderingContext2D, size: number) => void) | null = null;
  /** set by the chat module: open the chat panel, and the emotes as wheel items */
  chatApi: { open: () => void; dismiss: () => boolean; emotes: () => QuickItem[]; recent?: (secs: number) => string[] } | null = null;
  readonly wheel: QuickWheel;
  private miniT = 0; private lastHp = -1; private lastEn = -1; private lastXp = -1; private lastScrip = -1; private lastLvl = -1;
  private tLast = -1; private lastZone = ''; private lastClock = ''; private lastInteract = ''; private w = 1; private h = 1;
  visible = true;
  private veiled = false;

  // ---- context: what the moment is, and what has just changed (docs/HUD.md, principles 6 and 7)
  ctx: HudContext = 'explore';
  private calm = 99; private bossOn = false; private aiming = false; private hpFrac = 1; private riding = 'none';
  /** seconds left for each thing that shows on change and then fades */
  private fresh = { status: 0, xp: 0, scrip: 0, zone: 0, tracker: 0 };
  private freshSig = '';
  private capEl!: HTMLElement; private capT = 0;
  private castEl!: HTMLElement; private castFill!: HTMLElement; private castLbl!: HTMLElement; private castSig = '';

  // ---- layout (layout.ts): named slots placed by a table chosen from the viewport, the input and the stance
  /** the wrapper element of every slot; what a slot shows lives inside it */
  readonly slots = {} as Record<SlotId, HTMLElement>;
  layout!: Layout;
  stance: Stance = 'melee';
  private kUi = 1; private kActs = 1;
  /** the safe-area insets in px, as last measured */
  readonly safe = { t: 0, r: 0, b: 0, l: 0 };
  private probe!: HTMLElement;
  private layoutSig = ''; private touchWas = false;
  /** where the stick rests when no thumb is on it (screen px) */
  readonly stickRest = { x: 86, y: 700, scale: 1 };
  /** how long the last change of layout took to apply, ms (the switch on rotation must stay under 200) */
  lastLayoutMs = 0;

  constructor(public game: Game) {
    this.root = document.getElementById('ui')!;
    this.hud = el('div', 'hud');
    this.root.appendChild(this.hud);
    const q = new URLSearchParams(location.search);
    // ?safe=top,right,bottom,left fakes the safe-area insets (a notch on one side, the home indicator) for testing
    const safe = q.get('safe')?.split(',').map(Number);
    if (safe && safe.length === 4 && safe.every((n) => isFinite(n))) ['--sat', '--sar', '--sab', '--sal'].forEach((k, i) => document.documentElement.style.setProperty(k, safe[i] + 'px'));
    this.wheel = new QuickWheel(this.root, this.safe);
    this.wheel.onFx = (k) => {
      const g = this.game;
      // the fan is the only thing a thumb meets while it is open: the cluster under it steps back
      if (k === 'open' || k === 'close') this.root.classList.toggle('wheel-on', k === 'open');
      if (k === 'open') { g.sfx('ui_open', { vol: 0.4 }); g.haptic(14); }
      else if (k === 'hot') g.haptic(6);
      else if (k === 'pick') { g.sfx('ui_click', { vol: 0.5 }); g.haptic(10); }
      else if (k === 'deny') g.sfx('ui_deny', { vol: 0.4 });
    };
    this.notices = new Notices(game, this);
    this.targetHold = new TargetHold(game);
    this.build();
    window.addEventListener('blur', () => this.releaseAll());
    this.resize();
    // a rotation re-lays the HUD at once (the resize event can trail it on some browsers)
    matchMedia('(orientation: portrait)').addEventListener?.('change', () => this.resize());
  }
  get viewWidth() { return this.w; }
  get viewHeight() { return this.h; }
  resize() { this.w = window.innerWidth; this.h = window.innerHeight; this.applyLayout(); }

  /** Read before any labels or controls move. A late read forces the browser
   * to lay out those changes while the current frame is still being built.
   * Some phones report the new viewport a frame before the resize event. */
  beginFrame() {
    const w = window.innerWidth, h = window.innerHeight;
    if (w === this.w && h === this.h && this.game.input.isTouch === this.touchWas) return;
    this.w = w; this.h = h;
    this.applyLayout();
  }
  /** The stance picks the action layout. */
  setStance(s: Stance) { if (s !== this.stance) { this.stance = s; this.keycaps(); this.applyLayout(true); } }
  /** In the shooter stance R reloads (core/input.ts), so skill 2 shows its other key. */
  private keycaps() {
    const k2 = this.acts.skill2?.root.querySelector('.key');
    if (k2) k2.textContent = keyFor('skill2', this.stance === 'shooter');
  }
  /** Put an element into a slot (modules that own their own DOM: tip cards, the frame-rate readout). */
  mount(id: SlotId, e: HTMLElement) { if (e.parentElement !== this.slots[id]) this.slots[id].appendChild(e); }

  /**
   * Choose the layout for this viewport, input and stance, and place every slot by its table.
   * Cheap and synchronous, so a rotation re-lays in the same frame. When the layout itself changes
   * (portrait to landscape, say) every held button and the stick are let go: the buttons move out
   * from under the fingers, and nothing may stay pressed.
   */
  applyLayout(force = false) {
    if (!this.probe) return;
    const t0 = performance.now(), g = this.game, touch = g.input.isTouch;
    this.touchWas = touch;
    const form: Form = formFor(this.w, this.h, touch);
    const L = pickLayout(form, this.stance, rangedFor(form, g.state.d.settings.rangedLayout));
    const sig = L.id + '|' + this.w + 'x' + this.h + (this.mirror ? 'L' : 'R') + (touch ? 't' : 'm') + g.input.travel;
    if (!force && sig === this.layoutSig) return;
    this.layoutSig = sig;
    this.keepAt = -Infinity;
    // A weapon swap changes the buttons but leaves the movement thumb
    // in the same lane. Keep its heading even if it is perfectly still.
    if (this.layout && this.layout.id !== L.id) this.releaseAll(this.layout.form === form);
    this.layout = L;
    const sc = L.scale(this.w, this.h); this.kUi = sc.ui; this.kActs = sc.acts;
    // The compact layout can be driven by a keyboard. Keep its interaction
    // prompt accurate without putting a hotbar over the smaller viewport.
    this.ibtn.querySelector('small')!.style.display = touch ? 'none' : 'block';
    document.body.classList.toggle('desktop', form === 'desktop');
    this.hud.toggleAttribute('data-touch', touch);
    for (const e of [this.hud, this.root]) { e.dataset.layout = L.id; e.dataset.form = form; e.dataset.stance = this.stance; }
    // The HUD may still have its previous height for one resize event on
    // iOS. Read the resolved insets directly so that delta is never counted
    // as part of the home indicator.
    const r = getComputedStyle(this.probe);
    this.safe.t = parseFloat(r.top) || 0; this.safe.l = parseFloat(r.left) || 0;
    this.safe.r = parseFloat(r.right) || 0; this.safe.b = parseFloat(r.bottom) || 0;
    this.hud.classList.toggle('short-wide', form === 'landscape' && this.h - this.safe.t - this.safe.b < 316);
    for (const id of SLOT_IDS) this.place(id, L.slots[id]);
    this.hud.style.setProperty('--k', this.kActs.toFixed(3));
    this.hud.style.setProperty('--ku', this.kUi.toFixed(3));
    // the panel shortcuts live in the tray on a phone and in the micro menu on a desktop
    const host = form === 'desktop' ? this.micro : this.trayGrid;
    for (const [id] of MENUS) { const b = this.menuBtns[id]; if (b.parentElement !== (id === 'view' ? this.micro : host)) (id === 'view' ? this.micro : host).appendChild(b); }
    this.trayCols();
    this.setTray(false);
    this.wheel.close();
    this.actsSig = ''; this.freshSig = ''; this.laneT = 0; this.layoutActs();
    const st = L.stick;
    if (st) {
      // Leave the widest arc (188 + 26) clear in every portrait stance.
      // The ring can contract independently of full travel.
      const lane = form === 'portrait' ? this.w - this.safe.l - this.safe.r - 214*this.kActs : Infinity;
      const flank = this.w * .3 - (this.mirror ? this.safe.r : this.safe.l);
      this.stickRest.scale = form === 'portrait' ? clamp((lane-6)/124,.8,1)
        : clamp((flank - st.x*this.kActs)/62, .8, 1);
      if (g.input.travel === 'short') this.stickRest.scale = Math.min(this.stickRest.scale, .84);
      const radius = 62*this.stickRest.scale;
      const x = clamp(st.x*this.kActs, radius, Math.max(radius, lane-radius-3));
      this.stickRest.x = this.mirror ? this.w - this.safe.r - x : this.safe.l + x;
      const compact = form === 'landscape' && this.h - this.safe.b - this.safe.t < 316;
      this.stickRest.y = this.h - this.safe.b - (compact ? 74 : st.y) * this.kActs;
    }
    g.input.stickZone = st ? { x: st.zx, y: st.zy, nearAction: (x, y) => {
      // A near miss by Classic Aim on a narrow phone, or by the second
      // trigger, can turn the view. It mustn't steal the movement thumb.
      const rest = this.stickRest;
      if (Math.hypot(x - rest.x, y - rest.y) <= 62 * rest.scale) return false;
      return this.thumbGuards.some(p => p.button.state !== 'hidden' && Math.hypot(x - p.x, y - p.y) < p.r);
    } } : null;
    this.lastLayoutMs = performance.now() - t0;
  }
  /** Place one slot's wrapper: anchor on the safe rect, inward offsets, width, scale, mirror. */
  private place(id: SlotId, p: Place) {
    const s = this.slots[id], st = s.style;
    // a slot that flows under another lives inside it, and takes its place, width and scale from it
    const host = p.under ? this.slots[p.under] : OUTSIDE.includes(id) ? this.root : this.hud;
    if (s.parentElement !== host) host.appendChild(s);
    if (p.hide) { st.display = 'none'; return; }
    st.display = '';
    if (p.under) {
      s.className = 'slot s-' + id + ' k-under' + (p.cls ? ' ' + p.cls.split(' ').map((c) => 'k-' + c).join(' ') : '') + (s.classList.contains('yield') ? ' yield' : '');
      s.dataset.h = host.dataset.h ?? 'l'; s.dataset.v = 't';
      st.left = st.right = st.top = st.bottom = st.width = st.transform = st.transformOrigin = '';
      return;
    }
    const frame = p.acts ? this.kActs : this.kUi;
    // Keep 44 pt targets even in mobile Safari's 292 pt high landscape view.
    const k = (id === 'menu' || id === 'prompt' || id === 'chat' || id === 'focus') && this.layout.form !== 'desktop' ? Math.max(1, frame) : frame;
    const v = p.at[0], h0 = p.at[1];
    const h = this.mirror && h0 !== 'c' ? (h0 === 'l' ? 'r' : 'l') : h0;
    // arrangement classes carry a k- prefix so they never meet the HUD's own classes (.bar, .up...)
    // (what the HUD has marked on the slot outlives a change of layout: news, the column's budget, a docked waypoint)
    let keep = '';
    for (const c of ['fresh', 'early', 'way']) if (s.classList.contains(c)) keep += ' ' + c;
    s.className = 'slot s-' + id + (p.cls ? ' ' + p.cls.split(' ').map((c) => 'k-' + c).join(' ') : '') + keep;
    s.dataset.h = h; s.dataset.v = v;
    st.left = st.right = st.top = st.bottom = st.width = '';
    const SW = '(100% - var(--sal) - var(--sar))', SH = '(100% - var(--sat) - var(--sab))';
    const x = (p.x ?? 0) * k * (h0 === 'c' && this.mirror ? -1 : 1);
    if (id === 'prompt' && this.layout.form === 'landscape') {
      // Long instructions must end before the stick's outer rim, plus
      // space for the thumb. The slot itself is scaled around its edge.
      const width = (this.w - this.safe.l - this.safe.r - x - 62) / k - (this.layout.stick!.x + 12);
      s.style.setProperty('--prompt-room', width + 'px');
    }
    // In a short browser viewport keep Talk below the character's head
    // and crosshair, leaving the line above health clear for feedback.
    const cap = this.layout.form === 'landscape' && (id === 'caption' || id === 'prompt')
      ? this.h * .25 - this.safe.b + (id === 'caption' ? -17 : 5) * k
      : Infinity;
    // On narrow phones the row above the skills moves with the cluster.
    // Its buttons keep their full hit area and their horizontal separation.
    const ky = this.layout.form === 'portrait' && p.acts ? frame : k;
    const y = Math.min((p.y ?? 0) * ky, cap), yy = `${y.toFixed(1)}px + ${SH} * ${p.yf ?? 0}`;
    if (h === 'l') st.left = `calc(var(--sal) + ${x.toFixed(1)}px)`;
    else if (h === 'r') st.right = `calc(var(--sar) + ${x.toFixed(1)}px)`;
    else st.left = `calc(var(--sal) + ${SW} / 2 + ${x.toFixed(1)}px)`;
    if (v === 't') st.top = `calc(var(--sat) + ${yy})`;
    else if (v === 'b') st.bottom = `calc(var(--sab) + ${yy})`;
    else st.top = `calc(var(--sat) + ${SH} / 2 + ${yy})`;
    if (p.w !== undefined) {
      const w = p.w < 0 ? `calc((${SW} - ${-p.w}px) / ${k.toFixed(3)})` : p.w + 'px';
      st.width = p.wf ? `min(${w}, calc(${SW} * ${p.wf} / ${k.toFixed(3)}))` : w;
    }
    st.transformOrigin = `${h === 'l' ? 'left' : h === 'r' ? 'right' : 'center'} ${v === 't' ? 'top' : v === 'b' ? 'bottom' : 'center'}`;
    st.transform = `translate(${h === 'c' ? '-50%' : '0'}, ${v === 'm' ? '-50%' : '0'}) scale(${k.toFixed(3)})`;
  }
  /** Let go of every held HUD button and the stick (a layout change moves them out from under the fingers). */
  releaseAll(keepMovement = false) {
    const inp = this.game.input;
    for (const a of Object.values(this.acts)) {
      if (a.ptr === -1) continue;
      const pid = a.ptr;
      a.ptr = -1; a.root.classList.remove('down', 'steer');
      if (a.hold) { clearTimeout(a.hold); a.hold = 0; }
      a.wheel = false;
      try { a.root.releasePointerCapture(pid | 0); } catch { /* ignore */ }
      // A touch on a desktop shortcut can itself switch layouts.
      // Keep its command edge, but never fire a charge on teardown.
      if (STEERS.has(a.id)) inp.cancel(a.btn);
      else inp.release(a.btn);
    }
    this.cancelPrompt();
    this.targetHold.cancel();
    this.wheel.close();
    if (!keepMovement) inp.cancelTouches();
  }

  private build() {
    const g = this.game, h = this.hud;
    // world-anchored layer first so frames draw over it
    this.floatEl = el('div', 'float'); h.appendChild(this.floatEl);
    this.reticle = el('div', 'reticle', meleeSight); this.floatEl.appendChild(this.reticle);
    this.lowHp = el('div', 'vign-low'); h.appendChild(this.lowHp);
    // the safe rect, measured when laying out
    this.probe = el('div', 'safe-probe'); h.appendChild(this.probe);
    // one wrapper per slot; the layout table places the wrapper, the element inside keeps its own look
    for (const id of SLOT_IDS) { const s = el('div', 'slot s-' + id); (OUTSIDE.includes(id) ? this.root : h).appendChild(s); this.slots[id] = s; }
    const S = this.slots;

    // the hero: level, health, energy, buffs. A thin bar on a phone, a unit frame over the hotbar on a desktop.
    const u = this.unit = el('div', 'unit');
    u.innerHTML = `<div class="buffs"></div><b class="u-lv"></b><div class="u-bars"><div class="u-top"><span class="u-name"></span><span class="u-hp"></span></div>
      <div class="bar hp"><i class="lag"></i><i class="fill"></i></div><div class="bar en"><i class="fill"></i></div></div>
      <div class="streak">${icon('burn', 11, 2.4)}<b></b><span></span><i><i></i></i><em></em></div>`;
    S.status.appendChild(u);
    this.streakEl = u.querySelector('.streak')!;
    this.lvl = u.querySelector('.u-lv')!; this.nameEl = u.querySelector('.u-name')!; this.hpText = u.querySelector('.u-hp')!;
    this.hpFill = u.querySelector('.hp .fill')!; this.hpLag = u.querySelector('.hp .lag')!;
    this.enFill = u.querySelector('.en .fill')!; this.buffs = u.querySelector('.buffs')!;

    // menus: one glyph and a tray on a phone, a micro menu row on a desktop. The same buttons serve both.
    this.hub = el('button', 'hbtn m-hub', icon('menu', 20, 2.1) + '<i class="pip"></i><b class="cnt"></b>');
    this.hub.setAttribute('aria-label', 'Menu');
    this.tray = el('div', 'tray'); this.trayGrid = el('div', 'tray-g'); this.trayInfo = el('div', 'tray-i');
    this.tray.append(this.trayGrid, this.trayInfo);
    this.micro = el('div', 'micro');
    for (const [id, ic, label, key] of MENUS) {
      const b = el('button', 'mbtn m-' + id, `<span class="mi">${icon(ic, 20, 2)}</span><span class="ml">${label}</span>${key ? `<em class="mk">${key}</em>` : ''}<i class="pip"></i><b class="cnt"></b>`);
      b.setAttribute('aria-label', label);
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); g.sfx('ui_click'); this.setTray(false); if (id === 'view') toggleView(g); else this.onMenu(id); });
      (id === 'view' ? this.micro : this.trayGrid).appendChild(b); this.menuBtns[id] = b;
    }
    this.hub.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); g.sfx('ui_click', { vol: 0.5 }); this.setTray(!this.trayOpen); });
    this.tray.addEventListener('pointerdown', (e) => e.stopPropagation());
    // a touch anywhere else puts the tray away
    window.addEventListener('pointerdown', (e) => { if (this.trayOpen && !(e.target as Element | null)?.closest?.('.s-menu')) this.setTray(false); }, true);
    S.menu.append(this.hub, this.tray);
    S.micro.appendChild(this.micro);
    const focus = this.centerButton = el('button', 'hbtn m-focus', icon('recenter', 22, 1.8) + '<span class="act-word">Center</span>');
    focus.setAttribute('aria-label', 'Recenter camera');
    const recenter = () => {
      g.view.recenter();
      focus.classList.remove('resetting'); void focus.offsetWidth; focus.classList.add('resetting');
    };
    focus.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); recenter(); });
    focus.addEventListener('click', e => { if (!e.detail) recenter(); });
    S.focus.appendChild(focus);
    this.scripEl = el('div', 'scrip', `${icon('coin', 13)}<span>0</span>`); S.scrip.appendChild(this.scripEl);

    // target + boss. The target frame is the target control: tap for the next one, hold to let go.
    this.tframe = el('div', 'tframe', `<div class="tname shadow-text"></div><div class="bar"><i class="lag"></i><i class="fill"></i></div><div class="stg"><i></i></div><div class="trow"><div class="tsub"></div><div class="tm"></div><div class="tfx"></div></div>`);
    S.target.appendChild(this.tframe);
    this.tName = this.tframe.querySelector('.tname')!; this.tFill = this.tframe.querySelector('.fill')!; this.tLag = this.tframe.querySelector('.lag')!; this.tSub = this.tframe.querySelector('.tsub')!;
    this.tStg = this.tframe.querySelector('.stg i')!; this.tFx = this.tframe.querySelector('.tfx')!;
    this.boss = el('div', 'bossbar', `<div class="bn"></div><div class="bar"><i class="lag"></i><i class="fill"></i><div class="ticks"></div></div><div class="stg"><i></i></div><div class="bs"></div><div class="tfx"></div><div class="tm"></div>`);
    S.boss.appendChild(this.boss);
    this.bossName = this.boss.querySelector('.bn')!; this.bossFill = this.boss.querySelector('.fill')!; this.bossLag = this.boss.querySelector('.lag')!; this.bossSub = this.boss.querySelector('.bs')!;
    this.bStg = this.boss.querySelector('.stg i')!; this.bFx = this.boss.querySelector('.tfx')!;
    this.targetHold.bind(this.tframe, () => this.pinned ?? g.combat.target);
    this.targetHold.bind(this.boss, () => g.bossMob);

    // minimap: opens the map. The zone shows when it changes; a desktop keeps it, with the clock.
    const mm = el('div', 'mini', `<canvas width="208" height="208"></canvas><div class="north">N</div><div class="zinfo"><span class="zone"></span><span class="clock"></span></div>`);
    S.mini.appendChild(mm);
    this.mini = mm.querySelector('canvas')!; this.zoneEl = mm.querySelector('.zone')!; this.clockEl = mm.querySelector('.clock')!;
    mm.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onMenu('map'); });

    this.tracker = el('div', 'tracker'); S.tracker.appendChild(this.tracker);
    this.tracker.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onMenu('quests'); });
    // the quest line is news when it changes, and steps back when it does not
    new MutationObserver(() => { this.fresh.tracker = 7; }).observe(this.tracker, { childList: true, subtree: true, characterData: true });
    this.logEl = el('div', 'log'); S.log.appendChild(this.logEl);
    const xp = el('div', 'xp', '<i></i><span></span>'); S.xp.appendChild(xp);
    this.xpFill = xp.querySelector('i')!; this.xpText = xp.querySelector('span')!;
    this.capEl = el('div', 'capn'); S.caption.appendChild(this.capEl);
    this.castEl = el('div', 'cast', '<span></span><div class="cb"><i></i></div>'); S.cast.appendChild(this.castEl);
    this.castLbl = this.castEl.querySelector('span')!; this.castFill = this.castEl.querySelector('i')!;

    // touch stick
    this.stick = el('div', 'stick', '<i></i>'); h.appendChild(this.stick);
    this.stickNub = this.stick.querySelector('i')!;

    // action cluster (touch) and hotbar (desktop): the same buttons, seated by the layout
    this.actsEl = el('div', 'acts'); h.appendChild(this.actsEl);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
    this.barEl = el('div', 'hbar'); S.bar.appendChild(this.barEl);
    for (const id of ACT_IDS) this.makeAct(id);

    // interact prompt
    this.ibtn = el('button', 'ibtn', `<span class="ii">${icon('interact', 20)}</span><span class="il"></span><small>${keyFor('interact')}</small>`);
    this.ibtnLabel = this.ibtn.querySelector('.il')!; this.ibtnIcon = this.ibtn.querySelector('.ii')!;
    // On a phone the prompt has the context seat's turn while it shows, so it does what the seat does: a tap (on
    // release) is its own action, a hold opens the quick wheel. A mouse presses it at once.
    let ihold = 0, iwheel = false, iptr: number | null = null, interaction: string | undefined;
    this.cancelPrompt = () => {
      if (iptr === null) return;
      const pid = iptr;
      iptr = null; iwheel = false;
      clearTimeout(ihold); ihold = 0;
      this.ibtn.classList.remove('down');
      try { this.ibtn.releasePointerCapture(pid); } catch { /* already gone */ }
      g.input.release('interact');
    };
    this.ibtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (iptr !== null) return;
      interaction = g.interact.current?.id;
      iptr = e.pointerId; this.ibtn.classList.add('down');
      try { this.ibtn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      iwheel = false;
      // A displayed finisher belongs to this press. The opening may be
      // gone on release and a hold must never replace it with the wheel.
      if (this.layout.form === 'desktop' || (g.interact.current?.id === 'finisher' && g.mobs.finishers?.offer)) {
        g.sfx('ui_click', {vol:.5}); g.input.press('interact'); return;
      }
      ihold = window.setTimeout(() => { ihold = 0; iwheel = true; this.openWheel(this.ibtn, e); }, 300);
    });
    this.ibtn.addEventListener('pointermove', (e) => { if (e.pointerId === iptr && iwheel) this.wheel.move(e.clientX, e.clientY); });
    const iup = (e: PointerEvent) => {
      if (e.pointerId !== iptr) return;
      const tap = ihold && e.type === 'pointerup' && interaction === g.interact.current?.id;
      const wheel = iwheel;
      this.cancelPrompt();
      if (tap) { g.sfx('ui_click', { vol: 0.5 }); g.input.press('interact'); g.input.release('interact'); }
      if (wheel) this.wheel.endHold(e);
    };
    this.ibtn.addEventListener('pointerup', iup); this.ibtn.addEventListener('pointercancel', iup);
    this.ibtn.addEventListener('lostpointercapture', iup);
    // every HUD button answers a press with a tick (the action buttons send their own)
    h.addEventListener('pointerdown', (e) => { const b = (e.target as Element | null)?.closest?.('button, .mini, .tracker'); if (b && !b.classList.contains('abtn')) g.haptic(8); }, true);
    this.result = el('div', 'finish-result');
    this.result.setAttribute('role','status');
    S.prompt.append(this.ibtn, this.result);

    this.timerEl = el('div', 'ctimer', '<div class="cl"></div><div class="ct"></div><div class="cs"></div><div class="cw"><i></i></div>'); S.timer.appendChild(this.timerEl);
    // the notice lane: one toast, headline or tip at a time (notices.ts). A tap puts a tip away.
    S.banner.appendChild(this.notices.el);
    this.notices.el.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.notices.tapped(); });
  }

  setVisible(v: boolean) { if (v !== this.visible) { this.visible = v; this.hud.classList.toggle('hidden', !v); if (!v) { this.setTray(false); this.releaseAll(); } } }

  // ---- menu tray ----
  private setTray(on: boolean) {
    if (on === this.trayOpen) return;
    this.trayOpen = on; this.traySig = '';
    this.tray.classList.toggle('on', on); this.hub.classList.toggle('on', on);
    if (on) this.trayFit();
  }
  /** The tray hangs from the menu glyph, and is held inside the safe area whatever its width and wherever the glyph sits. */
  private trayFit() {
    const t = this.tray, slot = this.slots.menu.getBoundingClientRect(), w = t.offsetWidth, pad = 8;
    const left = this.slots.menu.dataset.h === 'l' ? slot.left : slot.right - w;
    const lo = this.safe.l + pad, hi = Math.max(lo, this.w - this.safe.r - pad - w);
    t.style.setProperty('--tx', `${Math.round(clamp(left, lo, hi) - left)}px`);
  }
  /**
   * The tray's grid: one row on a phone held sideways; on an upright phone one row up to five entries and two rows
   * beyond that (six is three and three, seven or eight is four across), so no label is ever cut by the screen edge.
   */
  private trayCols() {
    const n = this.trayGrid.children.length;
    this.trayGrid.style.setProperty('--tc', String(this.layout.form === 'portrait' && n > 5 ? Math.ceil(n / 2) : Math.max(1, n)));
  }
  /**
   * A count on a menu entry and on the menu glyph: something waiting behind it (perk points to spend). Zero clears it.
   * A plain pip (`alert`, set by the panels) says "look here" without a number.
   */
  menuBadge(id: string, n: number) {
    const b = this.menuBtns[id];
    if (!b || this.badges[id] === n) return;
    this.badges[id] = n;
    const c = b.querySelector('.cnt') as HTMLElement;
    c.textContent = n > 99 ? '99+' : String(n); b.classList.toggle('has-n', n > 0);
    let sum = 0;
    for (const k in this.badges) sum += this.badges[k];
    (this.hub.querySelector('.cnt') as HTMLElement).textContent = sum > 99 ? '99+' : String(sum); this.hub.classList.toggle('has-n', sum > 0);
  }
  private badges: Record<string, number> = {};
  /** What is only read in a menu: the clock, scrip, the zone, level and experience. */
  private drawTray() {
    const g = this.game, st = g.state, d = st.d, max = st.xpNext;
    const sig = g.env.clockText() + '|' + d.scrip + '|' + d.xp + '|' + d.level + '|' + g.zoneName;
    if (sig === this.traySig) return;
    this.traySig = sig;
    const wx = g.env.isNight() ? 'moon' : g.env.weather === 'storm' ? 'storm' : g.env.weather === 'rain' ? 'rain' : 'sun';
    this.trayInfo.innerHTML = `<div><span>${icon(wx, 12, 2.2)}${g.env.clockText()}</span><span class="gold">${icon('coin', 12, 2.2)}${fmtNum(d.scrip)}</span></div>` +
      `<div><span class="zn">${this.placeName}</span><span>LV ${d.level}${isFinite(max) ? ` · ${fmtNum(d.xp)} / ${fmtNum(max)} XP` : ' · MAX'}</span></div>`;
  }

  // ---- messages ----
  /** News for a moment. Where it shows, and whether it shows now, is the notice lane's call (notices.ts). */
  toast(text: string, kind = 'info', sub: string | (() => string) = '', ic = '', context?: import('./notices').NoticeContext) { this.notices.toast(text, kind, sub, ic, context); }
  /** A small celebration that takes one tap: a set completed, with what it paid as chips (notices.ts, `moment`). */
  moment(o: MomentOpts) { this.notices.moment(o); }
  /** A headline: a level, a quest done, a zone's name, an encounter's call-out. */
  banner(b1: string, b2 = '', cls = '') {
    // a level says what it opened, in the one line under the number. Only the level's own headline: other moments
    // borrow its gold look (a gauntlet cleared, a boss toppled) and keep their own words. Perk points waiting to be
    // spent are a count on the menu glyph and on Character (menuBadge), not a headline.
    if (cls.includes('level') && /^LEVEL \d/.test(b1)) {
      const lv = this.game.state.d.level, got: string[] = [];
      if (lv === SLOT3_LEVEL) got.push('Third skill open');
      if (lv === OVERDRIVE_LEVEL) got.push('Overdrive open');
      if (got.length) b2 = got.join(' · ');
    }
    this.notices.banner(b1, b2, cls);
  }
  /**
   * The fall. The world is already grey and slow (combat's); this says what happened, that nothing
   * is lost and how long until the hero stands again, and takes the controls off the screen. It
   * leaves by itself when the hero is back on his feet.
   */
  private downEl: HTMLElement | null = null;
  private recoveryBar: HTMLElement | null = null;
  private downRoad: HTMLElement | null = null;
  downed(title: string, sub: string) {
    if (!this.downEl) {
      this.downEl = el('div', 'death');
      this.downEl.setAttribute('role', 'status');
      this.root.appendChild(this.downEl);
    }
    const split = sub.lastIndexOf(' · ');
    const report = this.game.gateRecovery.report;
    this.downEl.classList.toggle('at-gate', !!report);
    this.downEl.innerHTML = `<div class="d-k">${icon('skull', 15, 2.2)}<span></span></div><div class="d-t"></div><div class="d-s"></div><div class="d-bar"><i></i></div><div class="d-n">You keep your gear and scrip. Returning at full health.</div>`;
    const loss = this.game.combat.lastHurt.amount;
    const showLoss = this.game.state.d.settings.dmgNumbers && loss > 0;
    const cause = split < 0 ? 'Systems down' : sub.slice(0, split);
    this.downEl.querySelector('.d-k span')!.textContent = showLoss ? `${cause} · −${loss} HP` : cause;
    this.downEl.querySelector('.d-t')!.textContent = title;
    if (this.game.interior === 'arena' && this.game.state.count('kit') < 3)
      this.downEl.querySelector('.d-n')!.textContent = 'Full health at the lift. Buy kits at the bench.';
    this.downEl.querySelector('.d-s')!.textContent = split < 0 ? sub : sub.slice(split + 3);
    this.downRoad = null;
    if (report) {
      const road = this.downRoad = el('div', 'd-road');
      const where = el('div', 'd-where', icon('shield', 15));
      where.append(`Returning to ${report.road} · ${report.name} ${report.distance} m ahead`);
      const next = el('div', 'd-next');
      next.textContent = report.opening;
      const stock = el('div', 'd-stock', icon('kit', 15));
      stock.append(`${report.count} · ${report.price}`);
      const retry = el('b');
      retry.textContent = 'Free rematch';
      stock.appendChild(retry);
      road.append(where, next, stock);
      this.downEl.querySelector('.d-bar')!.before(road);
      this.downEl.querySelector('.d-n')!.textContent = 'Full health · Gear and scrip kept';
      const advice = this.downEl.querySelector<HTMLElement>('.d-s')!;
      advice.hidden = advice.textContent === 'Dodge the warning' || report.opening.startsWith(advice.textContent || '');
    }
    this.recoveryBar = this.downEl.querySelector('.d-bar i');
    void this.downEl.offsetWidth;
    this.downEl.classList.add('on'); this.root.classList.add('is-down');
    this.notices.clear(); this.setTray(false); this.wheel.close(); this.releaseAll();
    this.game.panels?.close(true);
  }
  /**
   * A first-time tip, in the notice lane. `at` names the control it teaches (an action, 'stick',
   * 'prompt', 'tracker', 'mini', 'menu'): that control pulses while the tip is up. Returns false
   * when the lane is busy or a fight is on and the tip is not about a control; ask again later.
   */
  tip(o: TipOpts): boolean { return this.notices.tip(o); }
  /** Hints follow the active device, even when a narrow window still has a phone layout. */
  get touchUi() { return this.game.input.isTouch; }
  /** Where the hero is, by name: indoors the place's own name (the zone outside is not where they are). */
  get placeName() { const i = this.game.interior; return i ? PLACES[i] ?? 'Indoors' : this.game.zoneName; }
  /** The line under a cutscene, for the controls on screen: touch says tap; a keyboard and mouse say click or a key. */
  skipWords() { return this.touchUi ? 'TAP TO SKIP' : 'CLICK OR SPACE TO SKIP'; }
  get bossUp() { return this.bossOn; }
  /**
   * The part of the view an edge marker may sit in (the quest waypoint when its target is off
   * screen): inside the HUD's columns, so a marker never lands on the quest line, the minimap or
   * the action cluster. Screen px.
   */
  freeBand(): { x0: number; x1: number; y0: number; y1: number } {
    const f = this.layout.form, w = this.w, h = this.h, s = this.safe;
    // [stick side, thumb side] insets
    let a = 34, b = 34;
    if (f === 'landscape') { a = 224 * this.kUi; b = Math.max(176 * this.kActs, this.markerInset); }
    else if (f === 'desktop') b = 290 * this.kUi;
    const l = (this.mirror ? b : a) + s.l, r = (this.mirror ? a : b) + s.r;
    // top: above the clear middle on a wide screen (the top centre is the lane's, and a marker under it
    // reads as a heading); under the minimap, the lane and the offer chip on a tall one
    // bottom: above the hero; on a phone also above the thumb cluster's highest seat (a short upright phone: the weapon chip),
    // with room for the marker and the distance under it
    const y1 = f === 'landscape' ? Math.min(h * 0.6, h - s.b - 178 * this.kActs) : f === 'portrait' ? Math.min(h * 0.6, h - s.b - this.actsHigh - 36) : h * 0.6;
    const room = this.timerT > 0 && this.timerEl.dataset.boarding ? 98 * this.kUi : 0;
    const top = f === 'portrait' ? Math.max(h*.3,240) : Math.max(h*.16,room);
    return { x0: l, x1: w - r, y0: s.t + top, y1 };
  }
  /** During combat keep the one gold heading in the quest column, away
   * from Rook and enemy telegraphs. A short screen uses it for turns too. */
  dockGuide(mark: HTMLElement, edge: boolean, fight: boolean, prompt: boolean) {
    this.ibtn.classList.toggle('objective', prompt);
    const dock = !mark.hidden && mark.classList.contains('on') &&
      (fight || edge && this.layout.form === 'landscape' || this.ibtn.classList.contains('on'));
    const parent = dock ? this.slots.tracker : this.hud;
    if (mark.parentElement !== parent) {
      parent.appendChild(mark);
      this.keepAt = -Infinity;
      this.laneKick();
    }
    mark.classList.toggle('dock', dock);
    return dock;
  }
  get inFight() { return this.ctx === 'fight' || this.bossOn; }
  /** A row changed size. Reposition the timer and notices before the next paint. */
  laneKick() { this.laneT = 0; }
  private laneT = 0; private laneY = 0; private laneHold = 0; private laneRows = 0; private timerY = 0;
  private laneVisible = false;
  /**
   * The notice lane hangs under whatever holds the top centre: the target frame or the boss bar,
   * and a course or wave timer where the lane would otherwise cross it. It steps down at once and
   * comes back up only when they have been gone a while: in the shooter stance the target comes
   * and goes with the aim.
   */
  private laneStep(dt: number) {
    // the timer slot's lines: the course or wave timer, and a channel bar another system mounted there (the crate's)
    const ts = this.slots.timer, kids = ts.children;
    let tm = false;
    for (let i = 0; i < kids.length; i++) if (kids[i].classList.contains('on')) tm = true;
    const tf = this.tframe.classList.contains('on'), bs = this.bossOn, col0 = this.slots.tracker.classList;
    // A wave timer can already be showing when an elite enters the reticle.
    const rows = (tf ? 1 : 0) | (bs ? 2 : 0) | (tm ? 4 : 0);
    const up = rows !== 0;
    if (up) this.laneHold = 1.5; else if (this.laneHold > 0) this.laneHold -= dt;
    if ((this.laneT -= dt) > 0 && rows === this.laneRows) return;
    this.laneT = 0.12; this.laneRows = rows;
    const s = this.slots.banner;
    // Keep the initial place name beside the clock tower. Once a job,
    // encounter or timer needs the corner, use the normal notice lane.
    const arrival = !up && this.game.zoneName === 'Brasswick' && !this.game.state.d.quests.q_welcome &&
      this.notices.el.classList.contains('zone');
    if (arrival !== s.classList.contains('k-arrival')) {
      this.place('banner', arrival ? ARRIVAL_NOTICE[this.layout.form] : this.layout.slots.banner);
    }
    // (a frame the layout has hidden measures zero)
    const bottom = Math.max(tf ? this.tframe.getBoundingClientRect().bottom : 0, bs ? this.boss.getBoundingClientRect().bottom : 0);
    // on a phone the timer is the next line under the frame or the boss bar: it gives way when one grows a row (stagger, effects)
    const ty = this.layout.form !== 'desktop' && tm && bottom > 0 ? Math.max(0, Math.round(bottom + 3 - ts.offsetTop)) : 0;
    if (ty !== this.timerY) { this.timerY = ty; ts.style.translate = ty ? `0 ${ty}px` : ''; }
    let y = this.laneY;
    // the timer's lines as they stand: wherever the lane ends up, it is not across them
    let r0 = 1e9, r1 = 0;
    if (tm) for (let i = 0; i < kids.length; i++) if (kids[i].classList.contains('on')) { const r = kids[i].getBoundingClientRect(); if (r.height > 0) { r0 = Math.min(r0, r.top); r1 = Math.max(r1, r.bottom); } }
    // A message spends another 300 ms fading out. Keep it clear of the
    // quest after a stance change and the feed while its copy reappears.
    this.laneVisible = this.notices.lit || (this.laneVisible && !this.notices.el.hidden && +getComputedStyle(this.notices.el).opacity > .01);
    const besideTracker = !arrival && this.layout.form === 'portrait' && this.laneVisible;
    // Only a displayed timer or a portrait overlap needs the message height.
    const laneH = r1 || besideTracker ? Math.max(34, this.notices.el.offsetHeight) : 0;
    const laneTop = bottom || laneH ? s.offsetTop : 0;
    const pastTimer = (v: number) => (r1 > 0 && laneTop + v < r1 + 2 && laneTop + v + laneH > r0 - 2 ? Math.max(0, Math.round(r1 + 4 - laneTop)) : v);
    if (up) {
      y = bottom > 0 ? Math.max(0, Math.round(bottom + 4 - laneTop)) : 0;
      y = pastTimer(y);
    } else if (this.laneHold <= 0) y = 0;
    // An upright phone: the lane shares the top of the screen with the left column. The quest line keeps its
    // place and the lane hangs under it; the feed (chat and loot lines, which pass) gives way while a notice is lit.
    let give = false;
    if (besideTracker) {
      const top = laneTop, col = this.slots.tracker, log = this.slots.log;
      let cb = 0;
      for (let i = 0; i < col.children.length; i++) {
        const c = col.children[i] as HTMLElement;
        if (c === log || !c.offsetHeight || getComputedStyle(c).opacity === '0') continue;
        cb = Math.max(cb, c.getBoundingClientRect().bottom);
      }
      // (the column pushes the lane down; a wave or course timer may be the next thing below it)
      if (cb > top + y - 4) y = pastTimer(Math.round(cb + 6 - top));
      const lr = log.getBoundingClientRect(), hgt = laneH;
      give = lr.height > 0 && lr.top < top + y + hgt + 4 && lr.bottom > top + y + 1;
    }
    if (this.slots.log.classList.contains('yield') !== give) this.slots.log.classList.toggle('yield', give);
    if (y !== this.laneY) { this.laneY = y; s.style.translate = y ? `0 ${y}px` : ''; }
    // Until bounties open (systems/intro.ts keeps that rule) the column is the quest and one other line at most
    // (style.css, `.early`).
    const early = !bountiesOpen(this.game);
    if (col0.contains('early') !== early) col0.toggle('early', early);
  }
  /** hidden for a cinematic, or stepped out under a panel or a conversation */
  get away() { return !this.visible || this.veiled; }
  /** Use the final button state, including the phone's shared quick seat. */
  canTeach(at: string) {
    if (this.away) return false;
    if (at === 'stick') return this.game.player.controllable;
    if (at === 'focus') return this.needsCenter && !this.trayOpen;
    const a = this.acts[(at === 'attack' && this.stance === 'shooter' ? 'fire' : at) as ActionId];
    return !!a && (a.state === 'ready' || a.state === 'active');
  }
  /** Pulse a control while a tip teaches it. */
  pointAt(at: string | null) {
    this.pointed?.classList.remove('teach'); this.pointed = null;
    if (!at) return;
    if (at === 'attack' && this.stance === 'shooter') at = 'fire';
    const a = this.acts[(LEGACY_ID[at] ?? at) as ActionId];
    const e = a ? a.root : at === 'focus' ? this.centerButton : at === 'stick' ? this.stick : at === 'prompt' ? this.ibtn : at === 'menu' ? this.hub : at === 'tracker' ? this.tracker : at === 'mini' ? this.mini.parentElement : null;
    if (e) { e.classList.add('teach'); this.pointed = e; }
  }
  /**
   * The kill streak, in the HUD's own type at the far end of the health bar: the count, the XP
   * multiplier, a hairline that runs down as the streak cools. Null puts it away.
   */
  setStreak(s: { n: number; mul: number; heat: number; tier: number; name?: string; drain?: boolean } | null) {
    const e = this.streakEl, sig = s ? `${s.n}|${s.mul.toFixed(2)}|${s.tier}|${s.drain ? 1 : 0}|${Math.round(s.heat * 40)}` : '';
    if (sig === this.streakSig) return;
    this.streakSig = sig;
    e.classList.toggle('on', !!s);
    if (!s) { this.streakTier = 0; return; }
    e.dataset.t = String(s.tier);
    e.children[1].textContent = String(s.n);
    e.children[2].textContent = '×' + s.mul.toFixed(2);
    (e.children[3].firstElementChild as HTMLElement).style.transform = `scaleX(${clamp01(s.heat)})`;
    e.classList.toggle('drain', !!s.drain);
    if (s.tier > this.streakTier) { e.children[4].textContent = s.name ?? ''; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
    this.streakTier = s.tier;
  }
  log(text: string, kind = 'sys') {
    const d = el('div', kind, text);
    this.logEl.appendChild(d);
    while (this.logEl.children.length > 6) this.logEl.firstElementChild!.remove();
    setTimeout(() => d.remove(), 7000);
  }
  /** Floating combat text at a world position. */
  damage(pos: { x: number; y: number; z: number }, text: string, cls = '', relevant?: () => boolean, target?: object) {
    // Pool plain hits only. A weak spot, finishing shot, critical or status gets
    // its own immediate mark, even in a fast chain.
    // A broken chassis announces itself during takeHit, just before
    // strikeTarget knows the amount. Reuse that mark on the same machine
    // before the first paint. Indirect breaks and numbers-off keep the word.
    let reused: HTMLElement | undefined;
    if (target && (/^\d+!?$/.test(text) || cls === 'blocked')) {
      for (let j = this.dmgs.length - 1; j >= 0; j--) {
        const m = this.dmgs[j];
        if (m.t > 0) break;
        if (m.target !== target || !m.word) continue;
        if (m.kind === 'blocked' && (cls === 'guarded' || cls === 'blocked')) {
          // Keep the specific instruction instead of also printing GUARDED.
          if (cls === 'blocked') return;
          text = m.el.textContent + ' · ' + text;
          relevant = m.relevant;
          cls = 'blocked';
        } else if (m.pendingBreak && cls !== 'blocked') {
          cls = cls ? cls + ' fracture' : 'fracture';
        } else continue;
        reused = m.el;
        this.dmgs.splice(j, 1);
        break;
      }
    }
    const ordinary = target && (cls === '' || cls === 'shot') && /^\d+$/.test(text);
    const earned = cls === 'xp' && /^\+\d+ XP$/.test(text);
    let amount = ordinary ? Number(text) : earned ? parseInt(text, 10) : 0, hits = ordinary ? 1 : 0;
    const i = amount ? burstIndex(this.dmgs, pos, cls, target) : -1;
    if (i >= 0) {
      const old = this.dmgs[i];
      amount += old.amount;
      hits += old.hits;
      text = earned ? '+' + amount + ' XP' : String(amount);
      reused = old.el;
      this.dmgs.splice(i, 1);
    }
    if (this.dmgs.length > 40) return;
    const e = reused ?? this.dmgPool.pop() ?? el('div', 'dmg');
    // a word (GROUNDED, VENTING, PLATED) is not a number: it sits on a dark plate so it reads on any ground, a night
    // sky or its own glow, rises straight and stays long enough to read
    const word = /[A-Za-z]{3}/.test(text) && !/^[+\-]?\d/.test(text);
    // the same word said again over the same robot (PLATED on every turned hit) takes the place of the last one: plates never pile up
    if (word) for (const o of this.dmgs) if (o.word && o.el.textContent === text && Math.abs(o.x - pos.x) + Math.abs(o.z - pos.z) < 4) o.t = o.life;
    e.className = 'dmg ' + cls + (word ? ' word' : ''); e.textContent = text;
    if (hits > 1) {
      e.classList.add('total');
      e.dataset.hits = String(hits);
    } else e.removeAttribute('data-hits');
    this.floatEl.appendChild(e);
    const crit = cls.includes('crit');
    const badge = !word && /riposte|fracture|heavy|guarded/.test(cls);
    const wide = badge && cls.includes('fracture') && /riposte|heavy/.test(cls);
    const halfWidth = word ? 11 + text.length * 5.4 :
      Math.max(wide ? 71 : badge ? 45 : 16, text.length * (crit ? 12 : 7.5) + 3);
    this.dmgs.push({
      el: e, target, kind: cls, hits, amount, relevant, t: 0, x: pos.x, y: pos.y, z: pos.z,
      vx: word ? 0 : (Math.random() - 0.5) * 70, vy: word ? -46 : -(70 + Math.random() * 50),
      life: word ? 1.3 : crit || badge ? 1 : .8, crit: crit && !word, word,
      pendingBreak: !!target && text === 'BROKEN', badge, hw: halfWidth,
    });
  }
  setInteract(label: string | null, ic = 'interact') {
    const g = this.game, f = g.mobs.finishers;
    const recipient = label && g.interact.current?.id === 'finisher' && f?.offer;
    const key = label ? label + ic + (recipient ? recipient.id : '') : '';
    if (recipient && f) this.ibtn.style.setProperty('--window', clamp01(f.remaining / Math.max(.001, f.window)).toFixed(2));
    if (key === this.lastInteract) return;
    this.lastInteract = key;
    this.keepAt = -Infinity;
    this.ibtn.classList.toggle('on', !!label);
    this.ibtn.classList.toggle('finishing', !!recipient);
    if (label) {
      this.ibtn.classList.toggle('talk', !!g.interact.current?.id.startsWith('npc_'));
      this.ibtnLabel.textContent = label; this.ibtnIcon.innerHTML = icon(ic, 20);
    }
    if (recipient) {
      const who = el('span','recipient');
      who.textContent = recipient.name;
      this.ibtnLabel.appendChild(who);
    }
  }
  /** A skill's name, shown for a moment over the health bar: the first-use hint that replaces button labels. */
  caption(text: string, kind = '') {
    // a desktop names its skills on hover; it keeps the caption for refusals only
    if (this.layout.form === 'desktop' && kind !== 'warn') return;
    this.capEl.textContent = text;
    this.capEl.className = 'capn ' + kind; void this.capEl.offsetWidth; this.capEl.classList.add('on');
    this.capT = kind === 'warn' ? 1.8 : 1.5;
  }
  /**
   * Older per-button call, kept for systems that restyle a button for a while: mounts show and
   * hide the mount button and swap the skill icons while riding. What it sets is laid over the
   * slots from `setActionBar` for as long as the caller keeps calling, every frame.
   */
  setAct(id: string, o: { icon?: string; cd?: number; cdMax?: number; count?: string; off?: boolean; hidden?: boolean }) {
    const k = (LEGACY_ID[id] ?? id) as ActionId;
    if (!ACT[k]) return;
    const v = (this.actOver[k] ??= { n: 0 });
    if (v.n < this.actFrame) { v.icon = undefined; v.off = undefined; v.hidden = undefined; }
    v.n = this.actFrame + 1;
    if (o.icon !== undefined) v.icon = o.icon;
    if (o.off !== undefined) v.off = o.off;
    if (o.hidden !== undefined) v.hidden = o.hidden;
  }

  private makeAct(id: ActionId) {
    const g = this.game, sp = ACT[id], primary = id === 'attack' || id === 'fire';
    const b = el('button', 'abtn ' + sp.cls,
      `<span class="face"></span><span class="ico"></span><i class="cd"></i>` +
      `<svg class="ring" viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="47"/><circle class="val" cx="50" cy="50" r="47" pathLength="100"/></svg>` +
      (primary ? `<svg class="oda" viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="48" pathLength="100"/><circle class="val" cx="50" cy="50" r="48" pathLength="100"/></svg>` : '') +
      `<b class="cdt"></b><b class="cnt"></b><span class="en">${icon('bolt', 9, 2.8)}</span><span class="cap"></span><em class="key">${sp.key}</em><span class="tipn"></span><span class="fanp"></span>`);
    const lesson = id === 'attack' ? 'HOLD' : id === 'fire' ? 'TAP' : id === 'dodge' ? 'ROLL' : id === 'kit' ? 'KIT' : '';
    if (lesson) b.appendChild(el('span','lesson',lesson));
    if (id === 'swap') b.appendChild(el('span', 'act-word', 'Swap'));
    if (CTX_SEAT.includes(id)) b.classList.add('wheel-seat');
    b.dataset.act = id;
    const a: ActBtn = {
      id, root: b, ico: b.querySelector('.ico')!, cd: b.querySelector('.cd')!, cdt: b.querySelector('.cdt')!, cnt: b.querySelector('.cnt')!, ring: b.querySelector('.ring .val')!,
      oda: b.querySelector('.oda .val'), cap: b.querySelector('.cap')!, btn: sp.btn,
      icon: '', label: '', state: 'hidden', cdQ: -1, cdTxt: '', chargeQ: -1, cnt_: '', cdSec: 0, odQ: -1, capTxt: '',
      uses: 0, useKey: '', ptr: -1, sx: 0, sy: 0, lx: 0, ly: 0, aim: false, hold: 0, wheel: false,
    };
    b.style.display = 'none';
    const deny = () => { b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny'); };
    // every press is heard: the action's own sound when it fires, a soft refusal when it cannot
    const fire = () => {
      if (a.state === 'noenergy' || (a.state === 'cooldown' && (a.cdSec > 0.25 || (a.cdSec === 0 && a.cdQ > 4)))) { deny(); g.sfx('ui_deny', { vol: 0.35 }); }
      else if (!primary) g.sfx('ui_click', { vol: 0.3 });
      g.input.press(sp.btn);
      // the name of a skill, the first few times it is used
      if (sp.cls.includes('sk') || id === 'overdrive') {
        if (a.label && a.uses < LEARNED && a.state !== 'noenergy' && a.state !== 'cooldown') { a.uses++; g.state.setFlag(a.useKey, a.uses); this.caption(a.label); }
      }
    };
    /** a phone seat that holds more than itself: the context seat opens the quick wheel, the shooter's skill seat its fan */
    const holds = (): 'wheel' | 'fan' | null => {
      if (this.layout.form === 'desktop') return null;
      if (CTX_SEAT.includes(id)) return 'wheel';
      return this.layout.acts.fan?.at === id && this.riding === 'none' && this.fanItems().length ? 'fan' : null;
    };
    let held: 'wheel' | 'fan' | null = null;
    const down = (e: PointerEvent) => {
      e.stopPropagation(); e.preventDefault();
      if (a.ptr !== -1 || g.input.uiCapture) return;
      // Store the unsigned bits of the browser's signed long. Even a
      // WebKit pointer of -1 then differs from our idle sentinel.
      a.ptr = e.pointerId >>> 0; b.classList.remove('ready-flash'); b.classList.add('down');
      try { b.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      g.haptic(8);
      held = holds();
      if (held) {
        // a tap is the seat's own action (on release), a hold opens the rest under the thumb
        const kind = held;
        a.wheel = false; a.sx = e.clientX; a.sy = e.clientY;
        a.hold = window.setTimeout(() => {
          a.hold = 0; a.wheel = true;
          if (kind === 'fan') this.fanAt(b, this.fanItems(), e); else this.openWheel(b, e);
        }, 300);
        return;
      }
      fire();
      if (STEERS.has(id) || id === 'aim') { a.sx = e.clientX; a.sy = e.clientY; a.aim = false; }
    };
    const move = (e: PointerEvent) => {
      if ((e.pointerId >>> 0) !== a.ptr || g.input.uiCapture) return;
      if (held) { if (a.wheel) this.wheel.move(e.clientX, e.clientY); return; }
      const touch = e.pointerType === 'touch' || e.pointerType === 'pen';
      if (!STEERS.has(id) && !(id === 'aim' && touch)) return;
      // A resting Aim finger mustn't double the turn from Fire. Keep
      // rebasing it so the handoff cannot replay a suppressed swipe.
      if (g.input.steeringButton !== null && g.input.steeringButton !== sp.btn) {
        a.sx = e.clientX; a.sy = e.clientY;
        return;
      }
      const was = a.aim;
      steerTouch(a, e.clientX, e.clientY, g.input, touch ? g.input.buttonGuard : 8);
      if (!was && a.aim) { g.input.steeringButton = sp.btn; b.classList.add('steer'); }
    };
    const up = (e: PointerEvent) => {
      if ((e.pointerId >>> 0) !== a.ptr) return;
      e.stopPropagation();
      if (!held && e.type === 'pointerup') move(e);
      a.ptr = -1; b.classList.remove('down', 'steer');
      if (held) {
        held = null;
        if (a.hold) {
          clearTimeout(a.hold); a.hold = 0;
          if (e.type !== 'pointerup') return;
          if (id !== 'swap') { fire(); g.input.release(sp.btn); }
          // with one weapon there is nothing to swap to: the chip is the wheel
          else if (this.actBase.swap && this.actBase.swap.state !== 'hidden') { g.sfx('ui_click', { vol: 0.3 }); g.input.press('swap'); g.input.release('swap'); }
          else this.openWheel(b);
        } else if (a.wheel) { a.wheel = false; this.wheel.endHold(e); }
        return;
      }
      if (e.type === 'pointerup') g.input.release(sp.btn);
      else g.input.cancel(sp.btn);
    };
    b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    this.actsEl.appendChild(b);
    this.acts[id] = a;
  }

  // ---- quick wheel ----
  /**
   * The rare actions (docs/HUD.md): heal kit, mount, emote, chat, view, and in a fight whatever the
   * context seat is not showing now (Overdrive, the swap). Only what the player has, and nothing the
   * seat already shows or a fight refuses (Mount, Board): no dead slots.
   */
  private wheelItems(): QuickItem[] {
    const g = this.game, st = g.state, inp = g.input, out: QuickItem[] = [];
    const tap = (b: Btn) => () => { inp.press(b); inp.release(b); };
    const od = this.actBase.overdrive, seat = this.ctxNow, fight = this.ctx === 'fight';
    // what the layout keeps here on foot leads (the orbit layout's jump, and its reload while the magazine is short)
    if (this.riding === 'none') for (const id of this.layout.acts.wheel ?? []) {
      const s = this.actBase[id];
      if (!s || s.state === 'hidden' || s.state === 'locked') continue;
      if (id === 'reload' && !(s.state === 'active' || (s.count !== undefined && !!s.mag && s.count < s.mag))) continue;
      out.push({ id, icon: s.icon, label: s.label, off: id === 'reload' && s.state === 'active', count: id === 'reload' ? s.count : undefined, run: tap(ACT[id].btn) });
    }
    if (fight && this.riding === 'none' && od && seat !== 'overdrive' && od.state !== 'hidden' && od.state !== 'locked' && (od.charge ?? 0) >= 0.995) out.push({ id: 'overdrive', icon: od.icon || 'star', label: od.label || 'Overdrive', run: tap('overdrive') });
    const sw = this.actBase.swap, other = st.d.loadout[st.d.active ? 0 : 1];
    if (seat !== 'swap' && sw && sw.state !== 'hidden' && other && WEAPONS[other]) out.push({ id: 'swap', icon: WEAPONS[other].kind, label: WEAPONS[other].name, run: tap('swap') });
    // the holster: empty hands and the view from behind, and the same entry draws again (in a fight only to draw)
    const ho = this.actBase.holster;
    if (this.riding === 'none' && ho && ho.state !== 'hidden' && (!fight || ho.icon !== 'holster')) out.push({ id: 'holster', icon: ho.icon, label: ho.label, run: tap('holster') });
    // the grapple, when the seat is showing something else: lit while it has something in its sights, dim while the pull cools
    const gr = this.actBase.grapple;
    if (this.riding === 'none' && seat !== 'grapple' && gr && (gr.state === 'ready' || (gr.state === 'cooldown' && (gr.cdSec ?? 0) > 0))) out.push({ id: 'grapple', icon: 'grapple', label: gr.label || 'Grapple', off: gr.state !== 'ready', count: gr.state === 'cooldown' ? Math.ceil(gr.cdSec ?? 0) : undefined, run: tap('grapple') });
    const kit = this.actBase.kit, kits = st.count('kit');
    if (kits > 0 && (this.riding !== 'none' || this.layout.form === 'desktop')) out.push({ id: 'kit', icon: 'potion', label: 'Heal Kit', count: kits, off: kit?.state === 'cooldown' || this.hpFrac >= 1, run: tap('potion') });
    if (fight && this.riding === 'none') { this.wheelTail(out); return out; }
    const mo = this.actOver.mount, live = !!mo && mo.n >= this.actFrame;
    if (live && !mo!.hidden && seat !== 'mount') out.push({ id: 'mount', icon: mo!.icon ?? 'horse', label: this.riding !== 'none' ? (this.riding === 'board' ? 'Step off' : 'Dismount') : mo!.icon === 'board' ? 'Board' : 'Mount', off: !!mo!.off, run: tap('mount') });
    // the hoverboard, as a second entry beside the horse once both can be called
    const bo = this.actOver.board;
    if (bo && bo.n >= this.actFrame && !bo.hidden && this.riding !== 'board' && !(live && !mo!.hidden && mo!.icon === 'board')) out.push({ id: 'board', icon: 'board', label: 'Board', off: !!bo.off, run: tap('board') });
    this.wheelTail(out);
    return out;
  }
  /** The wheel's last entries, always there: emote, chat, the view. */
  private wheelTail(out: QuickItem[]) {
    const g = this.game;
    if (this.chatApi) {
      out.push({ id: 'emote', icon: 'wave', label: 'Emote', run: () => this.chatApi!.emotes() });
      out.push({ id: 'chat', icon: 'chat', label: 'Chat', run: () => { this.chatApi!.open(); } });
    }
    out.push({ id: 'view', icon: 'eye', label: g.state.d.settings.view === 'first' ? 'Third person' : 'First person', run: () => { toggleView(g); } });
  }
  /** Open the wheel as a fan on the inward side of the context seat (or of the prompt that has its turn, or `from`). */
  openWheel(from?: HTMLElement, press?: PointerEvent) {
    const seat = from ?? (this.ctxNow ? this.acts[this.ctxNow].root : this.ibtn);
    this.fanAt(seat, this.wheelItems(), press);
  }
  private fanAt(from: HTMLElement, items: QuickItem[], press?: PointerEvent) {
    // A long prompt can cross the centre line. Its owner is still the
    // action hand, and the original contact survives a changed prompt.
    const r = from.getBoundingClientRect();
    const cx = press?.clientX ?? r.left + r.width / 2, cy = press?.clientY ?? r.top + r.height / 2;
    // the menu glyph is in the corner above the seat on a landscape phone: the fan stays clear of it
    const hub = this.hub.getBoundingClientRect(), near = hub.width > 0 && Math.abs(hub.left + hub.width / 2 - cx) < 120;
    this.wheel.open(cx, cy, this.mirror ? 1 : -1, items, near ? hub.bottom : 0);
  }
  /** The skills a held seat fans out (the shooter's one skill seat): slotted ones only, dim while they cannot be used. */
  private fanItems(): QuickItem[] {
    const out: QuickItem[] = [], inp = this.game.input;
    for (const id of this.layout.acts.fan?.items ?? []) {
      const s = this.actBase[id];
      if (!s || s.state === 'hidden' || s.state === 'locked') continue;
      const cool = s.state === 'cooldown' && (s.cdSec ?? 0) > 0.25;
      out.push({ id, icon: s.icon, label: s.label, off: s.state === 'noenergy' || cool, count: cool ? Math.ceil(s.cdSec!) : undefined, run: () => { inp.press(ACT[id].btn); inp.release(ACT[id].btn); } });
    }
    return out;
  }

  /** Left-handed layout: buttons on the left, stick on the right. */
  setMirror(on: boolean) {
    if (on === this.mirror) return;
    this.releaseAll();
    this.mirror = on; this.game.input.mirror = on;
    this.hud.classList.toggle('lefty', on);
    this.applyLayout(true);
  }

  /**
   * Seat every button by the layout's table: in the thumb cluster on a phone, in the hotbar's
   * groups on a desktop. A button the layout gives no seat is never shown. Seats are fixed: a
   * button that is not showing leaves its seat empty, so the others never move under the thumb.
   */
  /** how far up from the bottom safe edge the thumb cluster reaches (its highest seat), px */
  private actsHigh = 0;
  /** How far the upper arc of buttons projects into the waypoint band. */
  private markerInset = 0;
  private thumbGuards: { button: ActBtn; x: number; y: number; r: number }[] = [];
  private layoutActs() {
    const A = this.layout?.acts;
    if (!A) return;
    const sig = this.layoutSig;
    if (sig === this.actsSig) return;
    this.actsSig = sig;
    const k = this.kActs, dir = this.mirror ? 1 : -1;
    const seated = new Set<ActionId>();
    this.barEl.innerHTML = '';
    for (const grp of A.bar ?? []) {
      const ge = el('div', 'hb-g');
      for (const id of grp) {
        const a = this.acts[id], d = A.barD?.[id];
        ge.appendChild(a.root); a.root.classList.add('in-bar'); a.root.style.left = a.root.style.top = '';
        if (d) a.root.style.setProperty('--d', d + 'px'); else a.root.style.removeProperty('--d');
        seated.add(id);
      }
      this.barEl.appendChild(ge);
    }
    const across = this.w - this.safe.l - this.safe.r;
    const flank = this.w * .3 - (this.mirror ? this.safe.l : this.safe.r);
    this.actsHigh = this.markerInset = 0;
    this.thumbGuards.length = 0;
    for (const [list, far] of [[A.seats, false], [A.far, true]] as const) for (const seat of list ?? []) {
      const [id, x, y, d] = this.layout.form === 'landscape' && !far ? landscapeSeat(seat, flank / k) : seat;
      const size = Math.max(44, d*k);
      // Put off-hand Fire just outside the idle stick, below the
      // objective even with both Safari toolbars visible.
      const tall = this.h - this.safe.t - this.safe.b;
      const a = this.acts[id];
      const xx = far ? across - x*k : x*k;
      const yy = far && this.layout.form === 'landscape' && tall < 316 ? 96 : y;
      // Use actual seated centres, including the short landscape arc
      // and both safe insets. Never measure the DOM on pointerdown.
      this.thumbGuards.push({ button: a, x: this.mirror ? this.safe.l + xx : this.w - this.safe.r - xx,
        y: this.h - this.safe.b - yy*k, r: size/2 + 16 });
      this.actsHigh = Math.max(this.actsHigh, yy*k + size/2);
      // With no tracked job the arrow is free to slide along this edge.
      // The second orbit skill reaches into the band on short wide phones.
      if (!far && yy*k + size/2 + 19 > 178 * k) {
        this.markerInset = Math.max(this.markerInset, xx + size/2 + 19);
      }
      if (a.root.parentElement !== this.actsEl) this.actsEl.appendChild(a.root);
      a.root.classList.remove('in-bar');
      a.root.style.left = (dir * xx).toFixed(1) + 'px'; a.root.style.top = (-yy * k).toFixed(1) + 'px';
      a.root.style.setProperty('--d', size.toFixed(1) + 'px');
      seated.add(id);
    }
    for (const id of ACT_IDS) {
      const a = this.acts[id], off = !seated.has(id) || !!A.hide?.includes(id);
      if (!seated.has(id) && a.root.parentElement !== this.actsEl) this.actsEl.appendChild(a.root);
      a.root.classList.toggle('no-seat', off);
      a.root.classList.toggle('has-fan', A.fan?.at === id && !A.bar);
    }
    this.fanSig = '';
  }
  private fanSig = '';
  /** The held seat's pips: one per skill it fans out, lit while that skill can be used (a glance says a hold has something). */
  private drawFan() {
    const F = this.layout.acts.fan;
    if (!F || this.layout.form === 'desktop') return;
    let sig = '';
    for (const id of F.items) {
      const s = this.actBase[id];
      if (s && s.state !== 'hidden' && s.state !== 'locked') sig += s.state === 'ready' || s.state === 'active' ? '1' : '0';
    }
    if (this.riding !== 'none') sig = '';
    if (sig === this.fanSig) return;
    this.fanSig = sig;
    this.acts[F.at].root.querySelector('.fanp')!.innerHTML = [...sig].map((c) => `<i${c === '1' ? ' class="on"' : ''}></i>`).join('');
  }

  /**
   * The action bar, from combat: one entry per slot, once per change and at most once per frame.
   * A slot left out is hidden. The HUD owns position, size, press feedback, and which of them the
   * moment shows (`gate`).
   */
  setActionBar(slots: ActionSlot[], bar?: { stance?: Stance }) {
    // the stance picks the action layout: set by combat (setStance), given with the bar, or read from it
    // (a fire button means the shooter stance); a bar that says nothing leaves it as it is
    const stance = bar?.stance ?? (slots.some((s) => s.id === 'fire') ? 'shooter' : undefined);
    if (stance && stance !== this.stance) this.setStance(stance);
    let seen = 0;
    for (const s of slots) {
      if (!ACT[s.id]) continue;
      seen |= 1 << IDX[s.id];
      const b = (this.actBase[s.id] ??= { id: s.id, icon: '', label: '', state: 'hidden' });
      b.icon = s.icon; b.label = s.label; b.state = s.state; b.cd = s.cd; b.charge = s.charge; b.count = s.count; b.mag = s.mag; b.cdSec = s.cdSec; b.unlock = s.unlock;
    }
    for (const id of ACT_IDS) if (!(seen & (1 << IDX[id]))) { const b = this.actBase[id]; if (b) b.state = 'hidden'; }
  }
  /**
   * Whether the moment shows this button (docs/HUD.md). A desktop's hotbar shows every unlocked
   * action with its key. A phone shows up to seven contextual and combat buttons plus a dedicated heal, with
   * the rest one hold away (the context seat's wheel, the shooter's skill fan).
   */
  private gate(t: ActionSlot): boolean {
    if (t.state === 'hidden' || t.state === 'locked') return false;
    const desk = this.layout.form === 'desktop', id = t.id;
    if (desk) return true;
    // The weapon chip, Grapple, Mount and Overdrive share one seat.
    if (CTX_SEAT.includes(id)) return id === this.ctxNow;
    if (this.riding !== 'none') {
      // in the saddle: jump (and the context seat: dismount); on the board the two tricks and the flip as well
      if (id === 'jump') return true;
      return this.riding === 'board' && (id === 'skill1' || id === 'skill2' || id === 'dodge');
    }
    // the skills a held seat fans out have no button of their own, nor what the layout keeps in the quick wheel
    if (this.layout.acts.fan?.items.includes(id) || this.layout.acts.wheel?.includes(id)) return false;
    switch (id) {
      case 'kit': return (t.count ?? 0) > 0 || this.hpFrac < 1 || t.state === 'cooldown';
      case 'fire2': return this.aiming;
      // aiming down sights the other thumb fires, and jump steps aside for it
      case 'jump': return !(this.aiming && this.stance === 'shooter');
      case 'reload': return t.state === 'active' || (t.count !== undefined && !!t.mag && t.count < t.mag);
      default: return true;
    }
  }
  /** what the context seat shows this frame; null while the interaction prompt has the turn */
  private ctxNow: ActionId | null = 'swap';
  /** The visible long-press target, including a prompt that took the weapon's place. */
  get wheelTrigger() { return this.ctxNow ? this.acts[this.ctxNow].root : this.ibtn; }
  get wheelHandle() {
    if (!this.ctxNow) return 'prompt';
    if (this.ctxNow === 'swap') return this.acts.swap.icon === 'more' ? '•••' : 'weapon';
    return this.ctxNow === 'mount' ? (this.acts.mount.icon === 'board' ? 'board' : 'horse')
      : this.ctxNow === 'grapple' ? 'Grapple' : 'Overdrive';
  }
  /**
   * The context seat's pick (docs/HUD.md, "The context seat"). The interaction prompt first: it is
   * what the player walked up to, and while it shows the seat steps aside. Riding, the seat is
   * Dismount. On foot the seat follows Overdrive, Grapple and Swap.
   * A repair kit always has its own button. Its press never opens the wheel.
   */
  private ctxPick(): ActionId | null {
    if (this.lastInteract) return null;
    const n = this.actFrame, mo = this.actOver.mount, mount = !!mo && mo.n >= n && !mo.hidden;
    if (this.riding !== 'none') return mount ? 'mount' : null;
    const od = this.actBase.overdrive;
    const odUp = !!od && od.state !== 'hidden' && od.state !== 'locked' && ((od.charge ?? 0) >= 0.995 || od.state === 'active');
    // A safe lookout still needs the scope. Keep its weapon swap in reach
    // even if the horse whistle would otherwise own the context button.
    const survey = this.game.state.d.quests.b1_holes;
    if (survey?.state === 'active' && !this.game.combat.enabled && this.game.state.d.loadout[1]) return 'swap';
    // the grapple while a ring or a robot is in its sights (world/west/grapple-hooks.ts)
    const gr = this.actBase.grapple?.state === 'ready';
    if (od?.state === 'active') return 'overdrive';
    if (this.ctx === 'fight') {
      if (odUp) return 'overdrive';
      if (gr) return 'grapple';
      return 'swap';
    }
    if (gr) return 'grapple';
    return mount && !mo!.off ? 'mount' : 'swap';
  }
  /** Draw the bar: the slots combat gave, with what `setAct` callers want laid over them. Every frame; unchanged buttons cost nothing. */
  private drawActs(dt: number) {
    const n = ++this.actFrame, t = this.actTmp, st = this.game.state;
    const od = this.actBase.overdrive, odCharge = od && od.state !== 'locked' && od.state !== 'hidden' ? clamp01(od.charge ?? 0) : -1;
    this.aiming = this.actBase.aim?.state === 'active';
    this.ctxNow = this.ctxPick();
    for (const id of ACT_IDS) {
      const b = this.actBase[id], a = this.acts[id];
      let o = this.actOver[id];
      if (o && o.n < n) o = undefined;                 // the caller stopped asking
      t.id = id; t.state = b ? b.state : 'hidden'; t.icon = b ? b.icon : ''; t.label = b ? b.label : '';
      t.cd = b?.cd; t.charge = b?.charge; t.count = b?.count; t.mag = b?.mag; t.cdSec = b?.cdSec; t.unlock = b?.unlock;
      if (b && (b.state === 'cooldown' || b.state === 'active') && b.cdSec && b.cd) {
        // between two calls the sweep and the seconds keep running here, so a sender that only calls on change still looks smooth
        const total = b.cdSec / b.cd;
        b.cdSec = Math.max(0, b.cdSec - dt); b.cd = b.cdSec / total;
      }
      if (o) {
        if (id === 'mount' && !b && !o.hidden) { t.state = 'ready'; t.icon = 'horse'; t.label = 'Mount'; }
        if (id === 'board' && !b && !o.hidden) { t.state = 'ready'; t.icon = 'board'; t.label = 'Hoverboard'; }
        if (o.hidden) t.state = 'hidden';
        else if (t.state !== 'hidden') {
          if (o.icon) { if (o.icon !== t.icon && id !== 'mount') { t.label = ''; t.state = 'ready'; } t.icon = o.icon; if (id === 'mount') t.label = o.icon === 'board' ? 'Board' : 'Mount'; }
          if (o.off) { t.state = 'cooldown'; t.cd = 0; t.cdSec = undefined; }
        }
      }
      // Mounted controls borrow combat slots, including their hover and accessibility labels.
      if (this.riding === 'board') {
        if (id === 'skill1') t.label = 'Kickflip';
        if (id === 'skill2') t.label = 'Indy Grab';
        if (id === 'dodge') t.label = 'Backflip';
        if (id === 'mount') t.label = 'Step off';
      } else if (id === 'mount' && this.riding === 'horse') t.label = 'Dismount';
      if (id === 'swap') {
        // the chip shows the weapon a swap brings in; with one weapon it is the wheel's handle
        const lo = st.d.loadout, other = lo[st.d.active ? 0 : 1];
        if (t.state === 'hidden' && this.layout.form !== 'desktop') { t.state = 'ready'; t.icon = 'more'; t.label = 'Quick wheel'; }
        else if (other && WEAPONS[other]) { t.icon = WEAPONS[other].kind; t.label = 'Swap to ' + WEAPONS[other].name; }
      }
      // the reload button carries the magazine; the fire button leaves it to the crosshair
      if (id === 'fire' || id === 'fire2') { t.count = undefined; t.mag = undefined; }
      if (!this.gate(t)) t.state = 'hidden';
      if (id === 'kit') {
        a.root.classList.toggle('rested', this.hpFrac >= 1);
        a.root.classList.toggle('urgent', this.hpFrac < .5 && !!t.count && t.state === 'ready');
      }
      this.applySlot(a, t, id === 'attack' || id === 'fire' ? odCharge : -1);
    }
    this.drawFan();
    this.drawCast();
  }
  private applySlot(a: ActBtn, s: ActionSlot, od: number) {
    const b = a.root;
    if (s.state !== a.state) {
      const was = a.state;
      // a cooldown that just ended flashes, so the eye catches it without watching the sweep; a button that arrives pops in
      if (was === 'cooldown' && (s.state === 'ready' || s.state === 'active')) { b.classList.remove('ready-flash'); void b.offsetWidth; b.classList.add('ready-flash'); }
      if (was === 'hidden' && this.actFrame > 30) { b.classList.remove('arrive'); void b.offsetWidth; b.classList.add('arrive'); }
      b.classList.remove('s-' + was); b.classList.add('s-' + s.state);
      a.state = s.state;
      b.style.display = s.state === 'hidden' ? 'none' : '';
    }
    if (s.state === 'hidden') return;
    if (s.icon !== a.icon) {
      a.icon = s.icon; a.ico.innerHTML = icon(s.icon, 24, 2);
      if (a.id === 'swap') b.classList.toggle('has-swap', s.icon !== 'more');
    }
    if (s.label !== a.label) {
      a.label = s.label;
      b.setAttribute('aria-label', s.label || a.id);
      a.useKey = 'use_' + a.id + '_' + s.label.toLowerCase().replace(/[^a-z0-9]+/g, '');
      a.uses = this.game.state.flag(a.useKey);
      b.querySelector('.tipn')!.textContent = s.label;
    }
    // One caption on the primary. The other thumb still gets the timer ring.
    const cap = STEERS.has(a.id) && s.state === 'active' && s.label === 'Counter' ? 'Counter' : '';
    if (cap !== a.capTxt) {
      a.capTxt = cap; a.cap.textContent = a.id === 'fire2' ? '' : cap; b.classList.toggle('counter', !!cap);
      // Counters fire on the press. Restore the heavy attack lesson afterwards.
      if (a.id === 'attack') b.querySelector('.lesson')!.textContent = cap ? 'TAP' : 'HOLD';
    }
    // a skill that is still running already shows the cooldown it started
    const cooling = s.state === 'cooldown' || (s.state === 'active' && !!s.cdSec);
    const cd = cooling ? clamp01(s.cd ?? 0) : 0, q = Math.round(cd * 60);
    if (q !== a.cdQ) { if ((q > 0) !== (a.cdQ > 0)) b.classList.toggle('has-cd', q > 0); a.cdQ = q; a.cd.style.setProperty('--cd', (cd * 100).toFixed(1) + '%'); }
    a.cdSec = cooling ? s.cdSec ?? 0 : 0;
    const txt = a.cdSec > 0.05 ? (a.cdSec >= 1 ? Math.ceil(a.cdSec).toString() : a.cdSec.toFixed(1)) : '';
    if (txt !== a.cdTxt) { a.cdTxt = txt; a.cdt.textContent = txt; }
    const ch = s.charge === undefined ? -1 : Math.round(clamp01(s.charge) * 100);
    if (ch !== a.chargeQ) {
      a.chargeQ = ch;
      b.classList.toggle('charging', ch > 0); b.classList.toggle('full', ch >= 100);
      a.ring.style.strokeDashoffset = String(100 - Math.max(0, ch));
      b.style.setProperty('--ch', Math.max(0, ch) + '%');
    }
    // the Overdrive meter, as an arc round the primary
    if (a.oda) {
      const oq = od < 0 ? -1 : Math.round(od * 100);
      if (oq !== a.odQ) { a.odQ = oq; b.classList.toggle('has-od', oq >= 0); b.classList.toggle('od-full', oq >= 100); a.oda.style.strokeDashoffset = String(100 - Math.max(0, oq)); }
    }
    const cnt = s.count === undefined ? '' : s.mag ? s.count + '/' + s.mag : String(s.count);
    if (cnt !== a.cnt_) {
      a.cnt_ = cnt; b.classList.toggle('none-left', s.count === 0);
      if (a.id === 'kit') b.setAttribute('aria-label', `Repair kit, ${s.count ?? 0} left`);
      if (s.mag && s.count !== undefined) a.cnt.innerHTML = `${s.count}<small>/${s.mag}</small>`; else a.cnt.textContent = cnt;
    }
  }
  /** Desktop: the charge of a held heavy or a draw, and a reload, as a bar above the unit frame. */
  private drawCast() {
    if (this.layout.form !== 'desktop') return;
    const p = this.actBase[this.stance === 'shooter' ? 'fire' : 'attack'];
    let v = -1, label = '';
    if (p && p.state !== 'hidden') {
      if (p.state === 'cooldown' && p.cd) { v = 1 - clamp01(p.cd); label = 'Reload'; }
      else if (p.charge !== undefined && p.charge > 0.02) { v = clamp01(p.charge); label = p.label; }
    }
    if (label === 'Counter') label += ' · ' + ACT.attack.key;
    const sig = v < 0 ? '' : label + Math.round(v * 100);
    if (sig === this.castSig) return;
    this.castSig = sig;
    this.castEl.classList.toggle('on', v >= 0);
    this.castEl.classList.toggle('counter', p?.label === 'Counter');
    if (v < 0) return;
    this.castEl.classList.toggle('full', v >= 0.995);
    this.castFill.style.transform = `scaleX(${v.toFixed(3)})`;
    if (this.castLbl.textContent !== label) this.castLbl.textContent = label;
  }

  /**
   * Target-frame extras from combat: a stagger bar under health, the broken state, effect icons.
   * They show on the target frame, and on the boss bar when that is up. What was last given stays
   * until the next call, so send it when the target changes as well as when its values do; pass
   * null (or never call it) and none of it shows.
   */
  setTargetState(s: TargetState | null) {
    this.reticleState = s;
    if (!this.pinned) this.paintTargetState(s);
  }
  private paintTargetState(s: TargetState | null) {
    // An effect can wrap the counter instruction. The stagger fill alone
    // cannot, so leave its icons and the cached row heights alone.
    const sig = s ? (s.broken ? 'B' : 'S') + s.effects.join(',') : '';
    const fill = s ? (s.broken ? 1 : clamp01(s.stagger)) : 0;
    const pct = Math.round(fill * 100), changed = sig !== this.tStateSig;
    if (!changed && pct === this.tStaggerPct) return;
    if (changed) this.laneKick();
    this.tStateSig = sig; this.tStaggerPct = pct; this.tBroken = !!s && s.broken;
    for (const [root, bar, fx] of [[this.tframe, this.tStg, this.tFx], [this.boss, this.bStg, this.bFx]] as const) {
      if (s) bar.style.transform = `scaleX(${fill})`;
      if (!changed) continue;
      root.classList.toggle('has-stg', !!s);
      root.classList.toggle('broken', !!s && s.broken);
      if (!s) { fx.innerHTML = ''; continue; }
      // the word BROKEN is the pop over the robot's head when it happens; here the state is the icon and the white bar
      const html = (s.broken ? `<span class="fx brk" aria-label="Broken">${icon('broken', 12, 2.2)}</span>` : '') + s.effects.map((e) => `<span class="fx ${e}">${icon(FX_ICON[e] ?? e, 13, 2.2)}</span>`).join('');
      if (fx.innerHTML !== html) fx.innerHTML = html;
    }
  }

  /** Course / event timer; call every frame while it should show. */
  /**
   * The timer slot's line: a label, the figure, a line under it. `ward` (0 to 1) adds the health of what the player
   * is keeping alive (an escort, a stack under attack) as an ally's bar: green, red under a third.
   */
  setTimer(label: string, time: string, sub = '', ward?: number, owner?: object, boarding?: boolean) {
    this.timerOwner = owner;
    const stop = boarding === undefined ? '' : boarding ? 'go' : 'wait';
    if ((this.timerEl.dataset.boarding ?? '') !== stop) {
      if (stop) this.timerEl.dataset.boarding = stop;
      else delete this.timerEl.dataset.boarding;
      this.keepAt = -Infinity;
    }
    const step = this.drillAction ?? '';
    if ((this.timerEl.dataset.drill ?? '') !== step) {
      if (step) this.timerEl.dataset.drill = step;
      else delete this.timerEl.dataset.drill;
    }
    this.timerT = stop ? .12 : .3;
    this.timerEl.classList.add('on');
    const w = ward === undefined ? -1 : Math.round(clamp(ward, 0, 1) * 100);
    if (w !== this.timerWard) {
      this.timerWard = w;
      const bar = this.timerEl.children[3] as HTMLElement;
      bar.classList.toggle('on', w >= 0); bar.classList.toggle('low', w >= 0 && w < 34);
      if (w >= 0) (bar.firstElementChild as HTMLElement).style.transform = `scaleX(${w / 100})`;
    }
    (this.timerEl.children[1] as HTMLElement).textContent = time;
    const sig = label + '|' + sub;
    if (sig !== this.timerSig) { this.timerSig = sig; (this.timerEl.children[0] as HTMLElement).textContent = label; (this.timerEl.children[2] as HTMLElement).textContent = sub; }
  }
  clearTimer(owner: object) {
    if (this.timerOwner !== owner) return;
    this.timerOwner = undefined;
    this.timerT = 0;
    this.timerEl.classList.remove('on');
  }
  setBoss(name: string | null, frac = 1, sub = '') {
    this.bossOn = !!name;
    this.boss.classList.toggle('on', !!name);
    this.hud.classList.toggle('boss-on', !!name);
    if (!name) return;
    if (this.bossName.textContent !== name) { this.bossName.textContent = name; this.laneKick(); }
    const s = `scaleX(${clamp01(frac)})`;
    this.bossFill.style.transform = s; this.bossLag.style.transform = s;
    // a boss with phases says which it is in, unless its own script already does (the Titan names its phases)
    const b = this.game.bossMob;
    const load = b?.kind === 'titan' ? String(b.phase) : '';
    if ((this.boss.dataset.load ?? '') !== load) {
      if (load) this.boss.dataset.load = load;
      else delete this.boss.dataset.load;
    }
    if (b && b.def.boss && b.kind !== 'foreman' && !/phase/i.test(sub)) sub = `Phase ${b.phase} of 3 · ${sub}`;
    if (this.bossSub.textContent !== sub) { this.bossSub.textContent = sub; this.laneKick(); }
  }
  private trkHtml = ''; private trkKeys = ''; private trkHold = 0; private trkPend: string | null = null;
  /** what a line of the quest column is about: its title, and for a bounty its words without the count */
  private static lineKey(q: Element) { return (q.querySelector('.qt')?.textContent ?? '') + (q.classList.contains('gr-bq') ? '|' + (q.querySelector('.qo')?.textContent ?? '').replace(/[\d/]+/g, '#') : ''); }
  /**
   * The quest column's lines (systems/quests.ts writes them). A count on a line that stays changes at once. A line
   * that becomes about something else cross-fades once. Debounce rotating
   * bounties, but hand the top line to a newly tracked quest immediately
   * so it agrees with the guide after a turn-in or tracking change.
   */
  setTracker(html: string) {
    if (html === this.trkHtml) { this.trkPend = null; return; }
    const tpl = document.createElement('div');
    tpl.innerHTML = html;
    const now = Array.from(tpl.children).map(Hud.lineKey), keys = now.join('\n');
    if (keys !== this.trkKeys && this.trkHold > 0) {
      const lead = '.q:not(.out):not(.gr-bq) .qt';
      if (tpl.querySelector(lead)?.textContent === this.tracker.querySelector(lead)?.textContent) {
        this.trkPend = html;
        return;
      }
    }
    const t = this.tracker, old = Array.from(t.children).filter((c) => !c.classList.contains('out')) as HTMLElement[], oldKeys = old.map(Hud.lineKey), tops = old.map((o) => o.offsetTop);
    this.trkHtml = html; this.trkPend = null;
    t.innerHTML = html;
    if (keys === this.trkKeys) return;
    const first = this.trkKeys === '' && !old.length;
    this.trkKeys = keys; this.trkHold = 2.5;
    if (first) return;
    Array.from(t.children).forEach((n, i) => {
      if (oldKeys.includes(now[i])) return;
      n.classList.add('in');
      // the line it replaces fades out in place, once
      const o = old[i];
      if (o && !now.includes(oldKeys[i])) {
        o.classList.add('out'); o.style.top = `${tops[i]}px`;
        o.addEventListener('animationend', () => o.remove(), { once: true });
        t.appendChild(o);
      }
    });
  }
  private mechSig = '';
  private mechAct?: HTMLElement;
  drillAction: 'wait' | 'dodge' | 'hit' | 'result' | null = null;
  private timingButton?: HTMLElement;

  /** Use the existing button in both layouts. No extra card over the fight. */
  private drawTiming() {
    const g = this.game;
    const action = this.drillAction === 'hit' ? (this.stance === 'shooter' ? 'fire' : 'attack')
      : this.drillAction === 'dodge' || g.combat.guardRoll ? 'dodge' : undefined;
    const button = action && !this.away && !this.veiled && !g.paused && !g.cameraRig.cine &&
      !g.input.uiCapture && !g.player.dead && !g.player.rolling ? this.acts[action].root : undefined;
    if (button === this.timingButton) return;
    this.timingButton?.classList.remove('on-beat');
    button?.classList.add('on-beat');
    this.timingButton = button;
  }
  /**
   * The signature mechanic of what the target frame or the boss bar shows (ui/mechRead.ts), as one row under the bar:
   * a chip for its state (a glyph and a word; a clock or pips when it counts), then the answer in a few words.
   */
  private drawMech() {
    const g = this.game, t = this.pinned ?? g.combat.target, boss = this.bossOn ? g.bossMob : null;
    const m = boss ?? (t && t.alive && t.cls !== 'boss' && this.tframe.classList.contains('on') ? t : null);
    const r = m && 'mech' in m ? readMech(g, m as Mob) : null;
    if (r && m && g.interact.current?.id === 'finisher' && g.mobs.finishers?.offer === m) {
      r.answer = this.touchUi ? 'Tap ' + (this.ibtnLabel.firstChild?.textContent ?? 'Finish') : 'Press ' + keyFor('interact');
      r.action = undefined;
    }
    const cue = r?.action === 'focus' ? this.slots.focus.firstElementChild as HTMLElement :
      r?.action ? this.acts[r.action as ActionId]?.root : undefined;
    if (cue !== this.mechAct) {
      this.mechAct?.classList.remove('counter-ready');
      cue?.classList.add('counter-ready');
      this.mechAct = cue;
    }
    this.drawPoint(r?.at ?? null);
    // (the bar and the seconds change in place: a rebuilt chip would start its pulse again several times a second)
    const sig = r ? (boss ? 'B' : 'T') + r.kind + '|' + r.word + '|' + (r.frac === undefined ? '' : 'f') + (r.secs === undefined ? '' : 's') + '|' + (r.pips ?? '') + '|' + (r.shake ? '!' : '') + r.answer : '';
    if (sig !== this.mechSig) {
      this.laneKick();
      this.mechSig = sig;
      let html = '';
      if (r) {
        if (r.word) {
          // A neutral mechanic can still carry a word. Keep its 'note' kind separate from HUD notice classes.
          html += `<span class="mc${r.shake ? ' shake' : ''}" data-kind="${r.kind}">${icon(r.ic, 11, 2.4)}<b>${r.word}</b>`;
          if (r.secs !== undefined) html += '<q></q>';
          if (r.frac !== undefined) html += '<i><u></u></i>';
          if (r.pips !== undefined) html += `<em>${'<s class="on"></s>'.repeat(r.pips)}${'<s></s>'.repeat(Math.max(0, 3 - r.pips))}</em>`;
          html += '</span>';
        }
        if (r.answer) html += `<span class="ma">${r.answer}</span>`;
      }
      const mine = boss ? this.boss : this.tframe, other = boss ? this.tframe : this.boss, tm = mine.querySelector('.tm') as HTMLElement;
      tm.innerHTML = html;
      (other.querySelector('.tm') as HTMLElement).innerHTML = '';
      this.mechU = tm.querySelector('u'); this.mechQ = tm.querySelector('q'); this.mechF = -1; this.mechS = -1;
    }
    if (!r) return;
    const f = Math.round(clamp01(r.frac ?? 0) * 100);
    if (this.mechU && f !== this.mechF) { this.mechF = f; this.mechU.style.transform = `scaleX(${f / 100})`; }
    if (this.mechQ && r.secs !== this.mechS) { this.mechS = r.secs ?? -1; this.mechQ.textContent = `${r.secs} s`; }
  }
  private mechU: HTMLElement | null = null; private mechQ: HTMLElement | null = null; private mechF = -1; private mechS = -1;
  private pointEl: HTMLElement | null = null; private pointOn = false;
  /**
   * A point in the world a mechanic's answer is at (the lamp the Warden asks for next), marked at the edge of the free
   * part of the view while it is out of sight. In view the world marks it itself, so the marker goes.
   */
  private drawPoint(at: { x: number; y: number; z: number } | null) {
    let on = false, sx = 0, sy = 0, rot = 0;
    if (at) {
      const cam = this.game.camera;
      _v.set(at.x, at.y, at.z).applyMatrix4(cam.matrixWorldInverse);
      const behind = _v.z > -0.3, w = this.w, h = this.h;
      if (!behind) { _v.applyMatrix4(cam.projectionMatrix); sx = (_v.x * 0.5 + 0.5) * w; sy = (-_v.y * 0.5 + 0.5) * h; }
      else { const l = Math.hypot(_v.x, _v.y) || 1; sx = w / 2 + (_v.x / l) * w; sy = h * 0.4 - (_v.y / l) * h; if (Math.abs(_v.x) < 0.5) sx = w / 2 + (_v.x >= 0 ? 1 : -1) * w; }
      on = behind || sx < 8 || sx > w - 8 || sy < this.safe.t + 8 || sy > h - 8;
      if (on) {
        const { x0, x1, y0: top, y1: bottom } = this.freeBand();
        // Recenter sits above the portrait skills. A radial marker needs its full arrow length above that button.
        const y1 = this.layout.form === 'portrait'
          ? Math.min(bottom, h - this.safe.b - (this.layout.slots.focus.y ?? 0) * this.kActs - 44 * Math.max(1, this.kActs) - 28)
          : bottom;
        const y0 = Math.min(top, y1 - 1), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const dx = sx - cx, dy = sy - cy, k = Math.min((x1 - cx) / Math.max(1e-3, Math.abs(dx)), (y1 - cy) / Math.max(1e-3, Math.abs(dy)), 1);
        sx = cx + dx * k; sy = cy + dy * k;
        if (sy > y1 - 1) sx = dx >= 0 ? x1 : x0;
        rot = Math.atan2(dx, -dy);
      }
    }
    if (on && !this.pointEl) { this.pointEl = el('div', 'mpoint', '<u></u>'); this.floatEl.appendChild(this.pointEl); }
    const p = this.pointEl;
    if (!p) return;
    if (on !== this.pointOn) { this.pointOn = on; p.classList.toggle('on', on); }
    if (on) { p.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`; (p.firstChild as HTMLElement).style.transform = `rotate(${rot.toFixed(3)}rad)`; }
  }
  setTarget(info: { name: string; level: number; frac: number; cls: string; sub: string } | null) {
    if (info && this.game.combat.safeGround) info = null;
    if (this.tframe.classList.contains('on') !== !!info) this.keepAt = -Infinity;
    this.tframe.classList.toggle('on', !!info);
    if (!info) { this.tLast = -1; return; }
    const sig = info.name + info.level + info.cls + threat(info.level, this.game.state.d.level);
    if (this.tName.dataset.sig !== sig) {
      this.laneKick();
      this.tName.dataset.sig = sig;
      this.tName.innerHTML = levelStamp(info.level, this.game.state.d.level) + info.name;
      this.tframe.className = 'tframe on ' + info.cls + (this.tStateSig ? ' has-stg' : '') + (this.tBroken ? ' broken' : '');
    }
    const drop = this.drop;
    const sub = drop?.focusGuard && drop.focusGuard === (this.pinned ?? this.game.combat.target)
      ? drop.guardsLeft() === 1 ? 'Last guard' : 'Supply guard'
      : info.sub;
    if (this.tSub.textContent !== sub) { this.tSub.textContent = sub; this.laneKick(); }
    const q = clamp01(info.frac);
    if (q !== this.tLast) {
      this.tLast = q;
      const s = `scaleX(${q})`; this.tFill.style.transform = s; this.tLag.style.transform = s;
      this.tName.dataset.hp = healthPercent(q) + '%';
    }
  }
  private get drop() { return (this.game as Game & { living?: Living }).living?.events; }
  /** Hold the encounter's vital signs in one place. The combat system
   * still owns the reticle and every action, including target cycling. */
  pinEncounter(): Mob | null {
    const g = this.game, f = g.mobs.finishers, old = this.pinned;
    const brood = this.brood = broodFrame(g, this.brood);
    const opening = f?.offer ?? f?.target ?? g.combat.skiddingRam;
    const pin = this.pinned = brood ?? (opening?.alive && !opening.isBoss && !g.bossMob ? opening : null);
    if (pin) this.paintTargetState({stagger:pin.staggerFrac, broken:pin.broken, effects:pin.effects()});
    else if (old) this.paintTargetState(this.reticleState);
    this.tframe.toggleAttribute('data-brood', !!brood);
    const outcome = f?.outcome;
    const message = outcome && !f?.offer ? finishResult(outcome.kind, outcome.mob.name) : '';
    if (this.result.textContent !== message) {
      this.result.textContent = message;
      this.result.classList.toggle('expired', outcome?.kind === 'expired');
    }
    const drop = this.drop?.localObjective;
    const fighting = !!brood?.aggro && (brood.pos.distanceToSquared(g.player.pos)<8**2 || this.showsAim(brood.center(_v)));
    this.localThreat = !!(fighting || opening || drop);
    this.hud.classList.toggle('in-brood', fighting);
    this.hud.classList.toggle('at-drop', !!drop);
    return pin;
  }
  /** A single bar for the selected add, compact marks for its siblings.
   * Supply guards use the same gold star as the live drop card. */
  encounterPlate(m: Mob, pos: THREE.Vector3) {
    if (m === this.pinned) return true;
    const focus = this.game.combat.target === m, zone = this.drop;
    const larva = this.brood && m.summoner === this.brood;
    const guard = zone?.focusGuard && zone.ev?.guards.includes(m);
    // The actor already carries a luminous socket while powering the
    // shell. A second shield over every socket would obscure the pack.
    if (larva && !focus) {
      if (m.hp < m.maxHp) this.plate('m'+m.id, pos, {name:'', hp:m.hpFrac, focus:false});
      return true;
    }
    if (!larva && !guard && !(this.pinned && focus)) {
      if (!this.localThreat || focus || m.cls !== 'night') return false;
      if (m.aggro || m.hp < m.maxHp) this.plate('m'+m.id, pos, {name:'', hp:m.hpFrac, focus:false});
      return true;
    }
    const last = guard && zone.guardsLeft() === 1;
    const title = larva ? 'Larva' : guard ? (last ? 'Last guard' : focus || m === zone.focusGuard ? 'Guard' : '') : m.name;
    const glyph = guard ? 'star' : 'target';
    this.plate('m'+m.id, pos, {
      name: icon(glyph, 12, 2.4) + title,
      cls: 'detail ' + (larva ? 'larva' : guard ? 'guard' : 'picked') + (last ? ' last' : '') + (!title ? ' minor' : ''),
      hp: focus || m.hp < m.maxHp ? m.hpFrac : undefined, body: true, focus,
    });
    return true;
  }
  private buffT = 0; private buffList: Array<{ icon: string; t?: number; bad?: boolean }> = [];
  /** The buff row: every timed effect and standing condition acting on the player right now. */
  private feedBuffs() {
    const g = this.game, c = g.combat, pl = g.player, L = this.buffList;
    L.length = 0;
    if (c.perfectT > 0) L.push({ icon: 'dodge', t: c.perfectT });                                // perfect-dodge window
    if (c.overchargeT > 0) L.push({ icon: 'charge', t: c.overchargeT });                         // next rifle shot x3
    if (pl.invuln > 0.45 && !pl.rolling && !pl.dead) L.push({ icon: 'shield', t: pl.invuln });   // arrival / respawn grace
    if (!g.interior) {
      if (g.state.flag('storm') === 1) L.push({ icon: 'storm', bad: true });                     // Storm Hour is on
      if (g.env.isNight() && pl.pos.x > BLAST_WALL.x1) L.push({ icon: 'moon', bad: true });      // night shift: tougher robots out east
    }
    this.setBuffs(L);
  }
  setBuffs(list: Array<{ icon: string; t?: number; bad?: boolean }>) {
    const sig = list.map((b) => b.icon + (b.t !== undefined ? Math.ceil(b.t) : '') + (b.bad ? '!' : '')).join(',');
    if (this.buffs.dataset.sig === sig) return;
    this.buffs.dataset.sig = sig;
    this.buffs.innerHTML = list.map((b) => `<div class="buff${b.bad ? ' bad' : ''}">${icon(b.icon, 12, 2.2)}${b.t !== undefined ? `<b>${Math.ceil(b.t)}</b>` : ''}</div>`).join('');
  }

  // ---- nameplates (immediate mode) ----
  /** A painted world readout has first claim to its pixels. Reserve
   * those before labels and floating damage choose their positions. */
  reserveReadout(x: number, bottom: number, width: number, height: number) {
    this.plateBoxes.push(x,bottom,width,height);
  }
  beginPlates() {
    this.plateBoxes.length = 0;
    for (const p of this.plates.values()) p.used = false;
    const g = this.game, goal = navigation(g).trail?.goal;
    this.safeGround = g.combat.safeGround;
    // The conversation offered by the button can differ from the tracked
    // destination. Use the winning interaction, even in a moving crowd.
    const id = g.interact.current?.id;
    const talk = this.lastInteract && !this.inFight && !this.localThreat && id?.startsWith('npc_') ? 'n' + id.slice(4) : '';
    if (this.talkNpc !== talk) { this.talkNpc = talk; this.keepAt = -Infinity; }
    this.keepOut(); // settle target-frame visibility before deciding which bars to draw
    this.readScore = Infinity;
    this.reading = null;
    this.nearNpc = '';
    if (!goal || g.interior) return;
    if (goal.plate) { this.nearNpc = goal.plate; return; }
    const who = g.town?.npcs?.find((n: { x:number; z:number }) => Math.hypot(goal.x-n.x, goal.z-n.z)<1.25);
    if (who) this.nearNpc = 'n' + who.id;
  }
  /** Prefer Rook's line of sight. A small bias keeps the badge from jumping
   * between neighbours as they walk. Mob.sees shares its cached world ray. */
  scout(m: Mob, pos: THREE.Vector3) {
    const g = this.game, s = this.scr;
    if (this.safeGround || g.mobs.inCombat > 0 || g.combat.target?.alive || !this.project(pos,s)) return;
    const off = Math.abs(s.x/this.w - .5);
    if (off > .34 || s.y < 35 || s.y > this.h * .74 || s.d > 34) return;
    const score = s.d + off * 40 - (m === this.reader ? 2 : 0);
    if (score >= this.readScore || !m.sees()) return;
    this.readScore = score;
    this.reading = m;
    this.readAt.copy(pos);
  }
  /** A visible person's name and quest punctuation replace the floating pin. */
  hasNPCPlate(id: string) {
    return this.hasPlate('n' + id);
  }
  hasPlate(key: string) {
    const p = this.plates.get(key);
    return !!(p?.shown && !p.thin && p.op > .15);
  }
  /** Project to screen. Returns false when behind the camera or off-screen. */
  project(pos: { x: number; y: number; z: number }, out: { x: number; y: number; d: number }): boolean {
    _v.set(pos.x, pos.y, pos.z).applyMatrix4(this.game.camera.matrixWorldInverse);
    const d = -_v.z;
    if (d < 0.3) return false;
    _v.applyMatrix4(this.game.camera.projectionMatrix);
    out.x = (_v.x * 0.5 + 0.5) * this.w; out.y = (-_v.y * 0.5 + 0.5) * (this.game.renderer.height || this.h); out.d = d;
    return _v.x > -1.15 && _v.x < 1.15 && _v.y > -1.15 && _v.y < 1.15;
  }
  private scr = { x: 0, y: 0, d: 0 };
  /** Let a passing swing play through. Offer the existing camera button
   * only after losing sight of the same target for most of a second. */
  private updateCenter(dt:number) {
    const g = this.game, c = g.combat, t = c.target;
    const lost = t?.alive && t.targetable && c.stance === 'melee' && !c.aiming &&
      g.mobs.inCombat && !this.away && !g.paused && !g.input.uiCapture && g.player.controllable &&
      !g.player.dead && !g.player.mode && !g.cameraRig.cine && !g.engage.disengaged &&
      !g.engage.travelling && !g.engage.flee && !this.showsAim(t.center(_v)) ? t : null;
    const turn = routeLook(g);
    const angle = turn ? Math.round(bearing(g.player.pos, turn, g.cameraRig.yaw) * 180 / Math.PI) : null;
    if (angle !== this.routeAngle) {
      const button = this.centerButton;
      if ((angle === null) !== (this.routeAngle === null)) {
        button.classList.toggle('route-look', !!turn);
        button.setAttribute('aria-label', turn ? 'Face the route' : 'Recenter camera');
        button.querySelector('.act-word')!.textContent = turn ? 'Route' : 'Center';
      }
      if (angle !== null) button.style.setProperty('--bearing', angle + 'deg');
      button.classList.toggle('turn-back', angle !== null && Math.abs(angle) > 112);
      this.routeAngle = angle;
    }
    const previous = this.needsCenter;
    this.lostTime = lost && lost === this.lostTarget ? this.lostTime + dt : 0;
    this.lostTarget = lost;
    if (previous !== this.needsCenter) this.centerButton.classList.toggle('find-target', this.needsCenter);
  }

  /** A projected name may be on screen when its owner is under the
   * camera. Only label an opponent with a visible aim point. */
  showsAim(pos: THREE.Vector3) {
    const s = this.scr, {l,r,t,b} = this.safe;
    return this.project(pos,s) && s.x >= l && s.x <= this.w-r && s.y >= t && s.y <= this.h-b;
  }
  plate(key: string, pos: { x: number; y: number; z: number }, info: PlateInfo) {
    const s = this.scr;
    if (this.safeGround && (info.focus !== undefined || key.startsWith('advf'))) return;
    if (this.localThreat && key.startsWith('n') && info.cls === 'npc') return;
    if (!this.project(pos, s)) return;
    const lead = key === this.nearNpc, actor = key.startsWith('adv'), pos0 = this.game.player.pos;
    const dist = actor || lead ? Math.hypot(pos.x-pos0.x,pos.z-pos0.z) : 0;
    const actorFade = actor ? (this.ctx === 'fight' ? clamp01(1 - dist / 8)*.55 : clamp01((23-dist)/13)*.78) : 1;
    if (actor && (actorFade < .09 || this.ctx === 'fight' && key.startsWith('advf'))) return;
    if (lead) {
      const goal = navigation(this.game).trail?.goal;
      const d = goal ? Math.hypot(goal.x-pos0.x, goal.z-pos0.z) : dist;
      // Courier range is a moving lead, so a person chasing it gets
      // the action instead of a number that never counts down.
      const caption = key === 'courier' ? 'Crate 412' :
        info.name + ' <small class="plate-distance">' + Math.round(d) + ' m</small>';
      info = { ...info, title: undefined, mark: info.mark || 'y', name: caption };
    }
    // one place per fact: the target's name, level, health and stagger are in the target frame while that is up
    if (info.focus && !info.body && (this.tfShown || !this.bossOn && this.tframe.classList.contains('on'))) return;
    // a robot that is neither the target nor an elite: a bar when it is hurt or hunting, else nothing
    const thin = info.focus === false && (info.cls ?? 'normal') === 'normal';
    if (thin && info.hp === undefined) return;
    let p = this.plates.get(key);
    if (!p) {
      const root = el('div', 'plate');
      this.floatEl.appendChild(root);
      p = { root, fill: null, marked: false, compact: false, canShift: false, used: true, key, sig: '', x: 0, y: 0, sc: 1, w: 64, h: 5, pri: 0, op: 1, thin: false, shown: true };
      this.plates.set(key, p);
    }
    p.used = true;
    const talk = key === this.talkNpc, callout = talk && !info.mark;
    const badge = info.level !== undefined && (info.focus !== undefined || key === 'scout');
    const rank = badge ? threat(info.level!, this.game.state.d.level) : '';
    const sig = rank + (thin ? '-' : '') + (info.focus ? '+' : '') + info.name + '|' + (info.level ?? '') + '|' + (info.cls ?? '') + '|' + (info.title ?? '') + '|' + (info.mark ?? '') + (info.markText ?? '') + (info.hp !== undefined ? 'h' : '') + (info.stagger !== undefined ? 's' : '') + (info.broken ? 'B' : '') + (info.fx?.join(',') ?? '') + (callout ? '|talk' : '');
    if (sig !== p.sig) {
      p.sig = sig; p.thin = thin;
      p.marked = info.cls === 'npc' && (info.mark === 'y' || info.mark === 't');
      p.canShift = p.marked || badge || !!info.body || callout;
      p.root.className = 'plate ' + (info.cls ?? '') + (thin ? ' thin' : '') + (info.focus ? ' focus' : '') + (lead ? ' lead' : '') + (callout ? ' callout' : '');
      let html = '';
      if (thin) html = `<div class="pb"><i></i></div>`;
      else {
        if (info.mark) html += `<div class="mark ${info.mark}">${info.markText ?? '!'}</div>`;
        const level = badge ? levelStamp(info.level!, this.game.state.d.level)
          : info.level !== undefined ? `<span class="pl">${info.level}</span>` : '';
        html += `<div class="pn">${level}${info.name}</div>`;
        if (info.title) html += `<div class="pt">${info.title}</div>`;
        if (info.hp !== undefined) html += `<div class="pb"><i></i></div>`;
        if (info.stagger !== undefined) html += `<div class="${info.broken ? 'broken' : ''}"><div class="stg ps" style="display:block;width:64px;margin:2px auto 0"><i></i></div></div>`;
        if (info.fx?.length || info.broken) html += `<div class="tfx" style="justify-content:center;margin-top:3px">${info.broken ? `<span class="fx brk">${icon('broken', 11, 2.2)}</span>` : ''}${(info.fx ?? []).map((e) => `<span class="fx ${e}">${icon(FX_ICON[e] ?? e, 11, 2.2)}</span>`).join('')}</div>`;
      }
      p.root.innerHTML = html;
      p.fill = p.root.querySelector('.pb:not(.ps) i'); p.stag = p.root.querySelector('.ps i');
      p.w = p.root.offsetWidth || 64; p.h = p.root.offsetHeight || 5;
    }
    // Tint a quest ticket in place without restarting the pin or measuring a folded row.
    if (info.mark) p.root.classList.toggle('addressed', talk);
    if (p.fill && info.hp !== undefined) p.fill.style.transform = `scaleX(${clamp01(info.hp)})`;
    if (p.stag && info.stagger !== undefined) p.stag.style.transform = `scaleX(${clamp01(info.stagger)})`;
    p.x = s.x; p.y = s.y;
    const person = key.startsWith('n') && info.cls === 'npc';
    p.sc = (person || lead
      ? clamp((this.layout.form === 'desktop' ? 16 : 12) / s.d, info.mark ? .88 : .73, this.layout.form === 'desktop' ? 1.15 : 1.04)
      : clamp(9 / s.d, 0.55, 1.1)) * (info.scale ?? 1);
    p.op = actorFade * (s.d > 42 ? clamp01(1 - (s.d - 42) / 12) : 1);
    if (badge && !thin || info.body) p.sc = Math.max(p.sc, this.layout.form === 'desktop' ? 1 : .9);
    if (this.nearNpc && !lead && !talk && info.cls === 'npc' && s.d>9) p.op *= .6;
    // who keeps its place when two meet: the target, an elite, someone with a job for you, the nearer one
    p.pri = (info.focus ? 500 : lead ? 480 : info.body ? 460 : thin ? 100 : info.focus === false ? 400 : info.mark ? 300 : talk ? 260 : 200) - Math.min(99, s.d);
    if (lead || talk) {
      // Keep other plates off the speaker, from their projected crown
      // to their feet, even for a camera high over the square.
      const c = p.speaker ??= {x:0,y:0,w:0,h:0};
      const px = (this.game.renderer.height || this.h)*this.game.camera.projectionMatrix.elements[5]/(2*s.d);
      this.project({ x:pos.x, y:pos.y-2.1, z:pos.z },s);
      c.x = (p.x+s.x)/2; c.y = Math.max(p.y,s.y)+3;
      c.w = Math.max(22,px*.94)+Math.abs(p.x-s.x);
      c.h = Math.abs(p.y-s.y)+6;
    } else p.speaker = undefined;
  }
  /** Give the most important actors the first choice of a readable space.
   * Damage numbers steer round the actual displayed rectangles. */
  endPlates() {
    this.reader = this.reading;
    if (this.reader) this.plate('scout', this.readAt, { name: '', level: this.reader.level, cls: 'scout' });
    const L = this.plateList, B = this.plateBoxes;
    L.length = 0;
    for (const [k, p] of this.plates) { if (!p.used) { p.root.remove(); this.plates.delete(k); } else L.push(p); }
    L.sort((a, b) => b.pri - a.pri);
    const speaker = this.plates.get(this.nearNpc);
    if (speaker) this.placePlate(speaker);
    const courier = this.nearNpc === 'courier';
    this.hud.classList.toggle('chasing', courier);
    // A tracked journey resumes immediately when a local encounter ends.
    // Leave any existing course or dungeon suppression untouched.
    const mark = this.guideMark ??= this.hud.querySelector<HTMLElement>('.gmark');
    const yieldRoute = mark && !mark.hidden && (this.localThreat || this.drillAction || courier && speaker?.shown);
    if (yieldRoute) mark.hidden = true;
    this.drawWaypoint?.(B);
    if (yieldRoute) mark.hidden = false;
    for (const p of L) if (p !== speaker) this.placePlate(p);
  }
  private placePlate(p: Plate) {
    const B = this.plateBoxes;
    const { l,t,r,b } = this.safe;
    const mode = p.op > .02 ? reservePlate(p,l,t,this.w-r,this.h-b,this.keep,B) : 0;
    if (!mode) {
      if (p.shown) { p.shown = false; p.root.style.opacity = '0'; }
      return;
    }
    const x = B[B.length-4], y = B[B.length-3];
    p.shown = true;
    if (p.marked) {
      p.compact = mode === 2;
      p.root.classList.toggle('single', p.compact);
      p.root.classList.toggle('flip', p.compact && p.x>(l+this.w-r)/2);
    }
    if (p.marked || p.key === this.talkNpc) {
      const reach = Math.max(0, p.w/2-(p.marked ? 15 : 8));
      p.root.style.setProperty('--pin', clamp((p.x-x)/p.sc,-reach,reach).toFixed(1)+'px');
    }
    const body = p.speaker;
    if (body) B.push(body.x,body.y,body.w,body.h);
    p.root.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${p.sc.toFixed(3)}) translate(-50%,-100%)`;
    p.root.style.opacity = p.op >= 1 ? '1' : p.op.toFixed(2);
  }
  /** Last measured HUD rectangles. Reuse without triggering layout. */
  get markerBounds(): readonly number[] { return this.keep; }
  private keep: number[] = []; private keepAt = -1; private tfShown = false;
  /**
   * Where the HUD is showing words right now (left, top, right, bottom for each): the left column's lines, the
   * notice lane, the timer, the target frame, the boss bar. Measured four times a second.
   */
  private keepOut(): number[] {
    const now = performance.now(), K = this.keep;
    if (now - this.keepAt < 250) return K;
    this.keepAt = now; K.length = 0;
    const add = (e: Element | null) => {
      if (!e) return;
      const r = e.getBoundingClientRect();
      if (r.width > 4 && r.height > 4 && getComputedStyle(e).opacity !== '0') K.push(r.left - 2, r.top - 2, r.right + 2, r.bottom + 2);
    };
    const col = this.slots.tracker.children;
    for (let i = 0; i < col.length; i++) {
      // the feed's box is the column's width: its lines are what must stay clear
      const c = col[i], lines = c === this.slots.log ? c.querySelectorAll('.lz-feed-lines > *') : null;
      if (lines && lines.length) lines.forEach(add); else add(c);
    }
    if (this.notices.lit) add(this.notices.el);
    add(this.mini);
    add(this.mini.parentElement?.querySelector('.zinfo') ?? null);
    if (this.ibtn.classList.contains('on')) {
      // Reserve the prompt as it fades in, including its 8 px rise.
      const r = this.ibtn.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) K.push(r.left - 2, r.top - 10, r.right + 2, r.bottom + 2);
    }
    if (this.layout.form !== 'desktop') {
      add(this.hub);
      add(this.slots.focus);
      for (const id of ACT_IDS) add(this.acts[id].root);
    }
    const ts = this.slots.timer.children;
    for (let i = 0; i < ts.length; i++) if (ts[i].classList.contains('on')) add(ts[i]);
    const n0 = K.length;
    if (this.tframe.classList.contains('on')) add(this.tframe);
    this.tfShown = K.length > n0;
    if (this.bossOn) add(this.boss);
    return K;
  }
  setReticle(pos: { x: number; y: number; z: number } | null, size = 1, picked?: boolean) {
    this.sightBox.half = 0;
    if (pos && this.game.combat.safeGround) pos = null;
    if (!pos || !this.project(pos, this.scr)) { this.reticle.classList.remove('on'); return; }
    this.reticle.classList.add('on');
    // Grapple hooks use the original round sight and anchor sizing.
    this.reticle.classList.toggle('blade', picked !== undefined);
    this.reticle.classList.toggle('picked', picked === true);
    const sc = picked === undefined ? clamp(7 / this.scr.d, 0.4, 1.6) * size :
      meleeScale(size, this.scr.d, this.game.camera.projectionMatrix.elements[5], this.w, this.game.renderer.height || this.h);
    if (picked !== undefined) {
      this.sightBox.x = this.scr.x; this.sightBox.y = this.scr.y;
      this.sightBox.half = 32 * sc;
    }
    this.reticle.style.transform = `translate(${this.scr.x.toFixed(1)}px,${this.scr.y.toFixed(1)}px) scale(${sc.toFixed(2)})`;
  }

  /**
   * What the moment is, and what is still news. The context goes on the HUD as data-ctx; each
   * fading element's slot carries `fresh` while its value has just changed. The stylesheet does
   * the rest.
   */
  private drawContext(dt: number) {
    const g = this.game, f = this.fresh;
    this.riding = (g.hooks.mountState?.() as string | undefined) ?? 'none';
    const t = g.combat.target;
    const fight = !g.combat.safeGround && (g.mobs.inCombat > 0 || this.bossOn || (!!t && t.alive && this.stance !== 'shooter'));
    this.calm = fight ? 0 : this.calm + dt;
    this.ctx = this.riding !== 'none' ? 'ride' : this.calm < 2.5 ? 'fight' : 'explore';
    for (const k in f) { const key = k as keyof typeof f; if (f[key] > 0) f[key] -= dt; }
    // health is shown while it matters: hurt, energy spent, in a fight, or just changed
    const st = g.state, need = this.ctx === 'fight' || this.hpFrac < 0.999 || st.d.energy < st.maxEnergy - 0.5 || f.status > 0 || !!this.streakSig;
    const sig = this.ctx + (this.aiming ? 'A' : '') + (need ? 'S' : '') + (f.xp > 0 ? 'X' : '') + (f.scrip > 0 ? 'C' : '') + (f.zone > 0 ? 'Z' : '') + (f.tracker > 0 ? 'T' : '') + (this.hpFrac < 0.999 ? 'H' : '');
    if (sig === this.freshSig) return;
    this.freshSig = sig;
    const S = this.slots;
    for (const e of [this.hud, this.root]) e.dataset.ctx = this.ctx;
    this.hud.classList.toggle('aiming', this.aiming);
    S.status.classList.toggle('fresh', need); S.status.classList.toggle('hurt', this.hpFrac < 0.999);
    S.xp.classList.toggle('fresh', f.xp > 0);
    S.scrip.classList.toggle('fresh', f.scrip > 0);
    S.mini.classList.toggle('fresh', f.zone > 0);
    S.tracker.classList.toggle('fresh', f.tracker > 0);
  }

  update(dt: number) {
    this.targetHold.update();
    this.updateCenter(dt);
    const g = this.game, st = g.state, d = st.d;
    if (this.recoveryBar) {
      this.recoveryBar.style.transform = `scaleX(${g.combat.respawnRemaining})`;
      if (!g.player.dead) {
        this.recoveryBar = this.downRoad = null;
        this.downEl!.classList.remove('on'); this.root.classList.remove('is-down');
      } else if (this.downRoad && !g.gateRecovery.returning) {
        // An arrow or a burn can still win the fight during the fall.
        this.downRoad.remove();
        this.downRoad = null;
      }
    }
    // bars
    const hp = Math.max(0, Math.round(d.hp)), mhp = st.maxHp;
    this.hpFrac = mhp > 0 ? hp / mhp : 1;
    if (hp !== this.lastHp) {
      if (this.lastHp >= 0) this.fresh.status = 3;
      this.lastHp = hp;
      const s = `scaleX(${clamp01(hp / mhp)})`;
      this.hpFill.style.transform = s; this.hpLag.style.transform = s;
      this.hpText.innerHTML = `${hp}<i> / ${mhp}</i>`;
      this.lowHp.classList.toggle('on', hp > 0 && hp / mhp < 0.28);
      this.unit.classList.toggle('low', hp > 0 && hp / mhp < 0.28);
    }
    const en = Math.round(d.energy);
    if (en !== this.lastEn) { this.lastEn = en; this.enFill.style.transform = `scaleX(${clamp01(en / st.maxEnergy)})`; }
    if (d.level !== this.lastLvl) { this.lastLvl = d.level; this.lvl.textContent = String(d.level); this.lastXp = -1; this.lastHp = -1; this.fresh.status = 4; }
    if (this.nameEl.textContent !== d.name) this.nameEl.textContent = d.name;
    if (d.xp !== this.lastXp) {
      if (this.lastXp >= 0) this.fresh.xp = 5;
      this.lastXp = d.xp;
      const max = st.xpNext;
      this.xpFill.style.transform = `scaleX(${isFinite(max) ? clamp01(d.xp / max) : 1})`;
      this.xpText.textContent = isFinite(max) ? `LV ${d.level} · ${fmtNum(d.xp)} / ${fmtNum(max)} XP` : 'LV 20 · MAX';
    }
    if (d.scrip !== this.lastScrip) { if (this.lastScrip >= 0) this.fresh.scrip = 4; this.lastScrip = d.scrip; this.scripEl.lastElementChild!.textContent = fmtNum(d.scrip); }
    this.drawActs(dt);
    this.drawContext(dt);
    // talking, or any full-screen panel on a phone: the HUD steps out (a desktop keeps it under its windows)
    const cur = g.panels?.current as string | null | undefined, veil = !!cur && (cur === 'talk' || this.layout.form !== 'desktop');
    if (veil !== this.veiled) { this.veiled = veil; this.hud.classList.toggle('veiled', veil); if (veil) { this.setTray(false); this.wheel.close(); this.releaseAll(); } }
    if (this.trayOpen) this.drawTray();
    this.drawMech();
    this.drawTiming();
    if (this.trkHold > 0 && (this.trkHold -= dt) <= 0 && this.trkPend !== null) this.setTracker(this.trkPend);
    if (this.capT > 0) { this.capT -= dt; if (this.capT <= 0) this.capEl.classList.remove('on'); }
    // stick
    const sk = g.input.stick;
    // Keep a lesson's highlight while the thumb moves.
    this.stick.classList.toggle('on', g.input.isTouch && sk.active);
    this.stick.classList.toggle('rest', g.input.isTouch && !sk.active);
    if (g.input.isTouch) {
      if (sk.active) {
        this.stick.style.transform = `translate(${sk.ox}px,${sk.oy}px) scale(${this.stickRest.scale})`;
        this.stickNub.style.transform = `translate(${sk.x * 40}px,${sk.y * 40}px)`;
        const strength = g.input.stickPower;
        this.stick.classList.toggle('moving', strength > 0);
        this.stick.classList.toggle('full', strength >= .999);
        if (strength > 0) this.stick.style.setProperty('--bearing', Math.atan2(sk.x, -sk.y).toFixed(3) + 'rad');
      } else {
        this.stick.style.transform = `translate(${this.stickRest.x.toFixed(1)}px,${this.stickRest.y.toFixed(1)}px) scale(${this.stickRest.scale})`;
        this.stickNub.style.transform = '';
      }
    }
    // clock + zone
    const ck = g.env.clockText();
    if (ck !== this.lastClock) { this.lastClock = ck; this.clockEl.innerHTML = icon(g.env.isNight() ? 'moon' : g.env.weather === 'storm' ? 'storm' : g.env.weather === 'rain' ? 'rain' : 'sun', 10, 2.2) + ck; }
    const place = this.placeName;
    if (place !== this.lastZone) { this.lastZone = place; this.zoneEl.textContent = place; this.fresh.zone = 5; }
    // minimap at 15 Hz
    this.miniT -= dt;
    if (this.miniT <= 0 && this.drawMini) { this.miniT = 1 / 15; this.drawMini(this.mini.getContext('2d')!, 208); }
    if (this.timerT > 0) { this.timerT -= dt; if (this.timerT <= 0) this.timerEl.classList.remove('on'); }
    if ((this.buffT -= dt) <= 0) { this.buffT = 0.1; this.feedBuffs(); }
    this.notices.update(dt);
    this.laneStep(dt);
    // damage numbers
    const s = this.scr, boxes = this.damageBoxes;
    boxes.length = 0;
    // Leave the centre of each fighter clear. The shared list also keeps
    // a flurry's subtotals off the other numbers without measuring the DOM.
    if (this.dmgs.length) {
      // The camera can be watching the mother while the player picks a
      // larva. Keep damage and XP off the actual sight in either case.
      const b = this.sightBox;
      if (b.half) boxes.push(b.x, b.y, b.half, b.half);
      const focal = (g.renderer.height || this.h) * g.camera.projectionMatrix.elements[5] * .5;
      if (!g.cameraRig.fp && this.project(g.player.center, s)) {
        const size = clamp(focal / s.d, 14, 90);
        boxes.push(s.x, s.y - size * .16, size * .31, size * .56);
      }
      const focus = g.engage.framed, next = g.engage.packThreat;
      for (let i = 0; i < 2; i++) {
        const m = i === 0 ? focus : next;
        if (!m?.alive || (i && m === focus) || !this.project(m.center(_v), s)) continue;
        const size = clamp(focal / s.d * m.height, 26, 156);
        boxes.push(s.x, s.y, size * .34, size * .30);
      }
    }
    // Let action feedback claim space before ordinary numbers and loot,
    // even when another machine dies a frame later.
    for (let pass = 0; pass < 2; pass++) for (let i = this.dmgs.length - 1; i >= 0; i--) {
      const m = this.dmgs[i];
      if ((m.badge || !!m.word) !== (pass === 0)) continue;
      m.t += dt;
      const k = m.t / m.life;
      if (k >= 1 || (m.relevant && !m.relevant())) { m.el.remove(); this.dmgPool.push(m.el); this.dmgs.splice(i, 1); continue; }
      if (!this.project(m, s)) { m.el.style.opacity = '0'; continue; }
      m.vy += 190 * dt;
      const x = s.x + m.vx*m.t;
      const y = s.y + (m.hits ? Math.min(-28, m.vy*m.t*.5 - 34) : m.vy*m.t*.5 - 20);
      const total = m.hits > 1;
      m.slot = reserveFloat(x, y, total ? Math.max(23,m.hw) : m.hw, m.badge ? 32 : m.crit ? 26 : total ? 21 : 15,this.w,this.h,boxes,this.plateBoxes,this.keep,m.slot);
      if (m.slot < 0) { m.el.style.opacity = '0'; continue; }
      const pop = m.badge || m.word ? (g.view?.still ? 1 : 1 + .1 * Math.sin(Math.min(1, m.t/.22)*Math.PI)) :
        m.t < 0.12 ? 0.6 + (m.t / 0.12) * (m.crit ? 0.9 : 0.6) : (m.crit ? 1.5 : 1.2) - Math.min(1, (m.t - 0.12) / 0.2) * (m.crit ? 0.5 : 0.2);
      m.el.style.transform = `translate(${boxes[boxes.length-4].toFixed(1)}px,${boxes[boxes.length-3].toFixed(1)}px) translate(-50%,-50%) scale(${pop.toFixed(2)})`;
      m.el.style.opacity = k > 0.7 ? String(1 - (k - 0.7) / 0.3) : '1';
    }
  }
}
