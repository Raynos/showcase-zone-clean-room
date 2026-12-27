import { clamp } from './util';

export type Btn =
  | 'attack' | 'skill1' | 'skill2' | 'dodge' | 'jump' | 'interact' | 'swap' | 'sprint' | 'mount' | 'board'
  | 'potion' | 'target' | 'releaseTarget' | 'menu' | 'map' | 'bag' | 'quests' | 'char' | 'tally'
  | 'skill3' | 'overdrive' | 'fire2' | 'aim' | 'reload' | 'holster' | 'grapple';

interface BtnState { down: boolean; pressed: boolean; released: boolean; heldFor: number; order: number }

export const KEYMAP: Readonly<Record<string, Btn>> = {
  Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyE: 'interact', KeyQ: 'skill1', KeyR: 'skill2',
  KeyF: 'swap', Tab: 'target', Backquote: 'releaseTarget', KeyX: 'mount', KeyZ: 'board', KeyH: 'potion', ControlLeft: 'dodge', KeyC: 'dodge',
  KeyM: 'map', KeyI: 'bag', KeyB: 'bag', KeyL: 'quests', KeyJ: 'quests', KeyP: 'char', KeyK: 'tally', Escape: 'menu',
  Digit1: 'skill1', Digit2: 'skill2', Digit3: 'potion', Digit4: 'swap',
  KeyT: 'skill3', KeyG: 'overdrive', KeyU: 'holster', KeyY: 'grapple',
};

/** Both keyboard dispatch and the displayed shortcuts use the stance at key-down. */
export function keyAction(code: string, shooter: boolean): Btn | undefined {
  return shooter && code === 'KeyR' ? 'reload' : KEYMAP[code];
}

/** Some external keyboards and accessibility clients deliver a key but
 * no physical code. Prefer the physical position whenever it exists. */
export function inputCode(e: Pick<KeyboardEvent,'code'|'key'>) {
  if (e.code && e.code!=='Unidentified') return e.code;
  if (/^[a-z]$/i.test(e.key)) return 'Key'+e.key.toUpperCase();
  if (/^\d$/.test(e.key)) return 'Digit'+e.key;
  if (e.key===' ') return 'Space';
  if (e.key==='`' || e.key==='~') return 'Backquote';
  if (e.key==='Shift' || e.key==='Control') return e.key+'Left';
  return e.key;
}

// CSS pixels. Quiet stick taps also inspect friendlies (living.ts).
const DEAD = 8;
const TOUCH_OPTIONS = {
  travel: { short: 40, normal: 58, long: 72 },
  guard: { quick: 4, normal: 8, steady: 14 },
} as const;
type TouchOption = keyof typeof TOUCH_OPTIONS;
function touchOption<K extends TouchOption>(key: K, value?: string) {
  // Hand size and screen size belong to this device. Do not dirty a
  // character save or make a storage refusal disable the controls.
  const id = 'cratefall.touch.' + key;
  if (value === undefined) {
    try { value = localStorage.getItem(id) ?? undefined; } catch { /* private browsing */ }
  } else {
    try {
      if (value === 'normal' || !Object.hasOwn(TOUCH_OPTIONS[key], value)) localStorage.removeItem(id);
      else localStorage.setItem(id, value);
    } catch { /* this session only */ }
  }
  return (value && Object.hasOwn(TOUCH_OPTIONS[key], value) ? value : 'normal') as keyof typeof TOUCH_OPTIONS[K];
}

/** Radial response shared by the floating stick and the settings trial.
 * The quiet inspection disc stays 8 px even on the shortest throw. */
export function stickStrength(distance: number, travel: number) {
  const t = clamp((distance - DEAD) / (travel - DEAD), 0, 1);
  return t * (1 + (1 - t) ** 2);
}
const TOUCH_DRAG = 3, MOUSE_DRAG = 1;
interface Tap { x: number; y: number; pick?: () => void }
interface Drag extends Tap { t: number; active: boolean }
function contact(e: PointerEvent): Drag {
  return { x: e.clientX, y: e.clientY, t: e.timeStamp, active: false };
}

const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
// Menus still need their own navigation, interaction and close bindings.
const FIELD_ACTIONS = new Set<Btn>(['attack','fire2','aim','reload','skill1','skill2','skill3','overdrive','holster',
  'swap','potion','dodge','target','releaseTarget','grapple','jump','sprint','mount','board']);

/**
 * One input surface for touch and desktop. Gameplay reads: move (camera-relative stick), look
 * deltas, and edge-triggered buttons. Touch: floating stick bottom-left, drag elsewhere to look,
 * DOM buttons call press()/release().
 */
export class Input {
  /** stick: x right, y forward; magnitude 0..1 */
  moveX = 0; moveY = 0;
  /** accumulated look delta in radians since last frame */
  lookX = 0; lookY = 0;
  /** pinch / wheel zoom delta */
  zoom = 0;
  isTouch = false;
  /** true while UI wants the pointer (panels open): gameplay input is suppressed */
  private captured = false;
  get uiCapture() { return this.captured; }
  set uiCapture(v: boolean) {
    if (v === this.captured) return;
    this.captured = v;
    if (v) {
      this.discardActions();
      this.cancelTouches();
      this.lookX = this.lookY = this.zoom = this.moveX = this.moveY = 0;
    }
  }
  onDiscardActions?: () => void;
  /** screen-space taps on the 3D view this frame (for target selection) */
  taps: Tap[] = [];
  /** Capture what was under the finger before the view moves. Only a
   * completed tap delivers the pick to the gameplay tick. */
  prepareTap?: (x: number, y: number) => (() => void) | undefined;
  /** live joystick visual state for the HUD */
  stick = { active: false, ox: 0, oy: 0, x: 0, y: 0 };
  travel = touchOption('travel');
  guard = touchOption('guard');
  get stickTravel() { return TOUCH_OPTIONS.travel[this.travel]; }
  get stickPower() { return stickStrength(Math.hypot(this.stick.x, this.stick.y) * this.stickTravel, this.stickTravel); }
  get buttonGuard() { return TOUCH_OPTIONS.guard[this.guard]; }
  setTouchOption(key: TouchOption, value: string) {
    if (key === 'travel') this.travel = touchOption('travel', value);
    else this.guard = touchOption('guard', value);
  }
  /** The first committed button drag steers until that finger lifts. */
  steeringButton: Btn | null = null;
  lookSensitivity = 1;
  invertY = false;
  /** left-handed layout: the stick lives on the right half of the screen and the buttons on the left */
  mirror = false;
  /**
   * Where a touch takes the stick, set by the HUD layout: the stick-side `x` fraction of the width,
   * below the `y` fraction of the height. Null: no stick (desktop).
   */
  stickZone: { x: number; y: number; nearAction?: (x: number, y: number) => boolean } | null = { x: 0.5, y: 0.42 };
  /** the shooter stance (systems/stance.ts): R reloads, the left mouse button fires, the right one aims */
  shooter = false;
  private btn = new Map<Btn, BtnState>();
  private edge = 0;
  private keys = new Set<string>();
  private unsampled = new Set<string>();
  // Key-up belongs to the action pressed, even across a weapon swap.
  private bindings = new Map<string,Btn>();
  /** Include fingers on the HUD. Changing layout in the middle of an
   * attack or a two-thumb aim would release those controls. */
  private touches = new Set<number>();
  // WebKit can issue negative pointer IDs. Only null means nobody owns the stick.
  private stickId: number | null = null;
  private stickTapAt = -Infinity;
  private stickPick?: () => void;
  /** the thumb that was on the stick when a menu took the screen: it takes the stick up again if it is still down when the menu goes */
  private heldStick: { id: number; mirror: boolean; portrait: boolean } | null = null;
  // A roll can be pressed and the movement thumb lifted between two
  // ticks. Keep its direction for that press only, without another step.
  private rollAtPress: { x: number; y: number } | null = null;
  get rollStick() { return this.pressed('dodge') ? this.rollAtPress : null; }
  private lookIds = new Map<number, Drag>();
  // Desktop has no stick zone until HUD.beginFrame installs the touch layout.
  private pending = new Map<number, { down: PointerEvent; move?: PointerEvent; up?: PointerEvent; multi?: boolean }>();
  private mouseId: number | null = null;
  private mouseDrag: Drag | null = null;
  pointerLocked = false;
  private el: HTMLElement;
  /** fires on the very first user gesture (audio unlock etc.) */
  onFirstGesture: (() => void) | null = null;
  private gestured = false;

  constructor(el: HTMLElement) {
    this.el = el;
    this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    const reset = () => {
      this.keys.clear(); this.bindings.clear(); this.touches.clear();
      this.discardActions();
      for (const b of this.btn.values()) b.down = b.pressed = b.released = false;
      this.cancelTouches(); this.heldStick = null;
      this.lookX = this.lookY = this.zoom = this.moveX = this.moveY = 0;
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
    window.addEventListener('pointerdown', e => {
      if (e.pointerType==='touch' || e.pointerType==='pen') {
        if (this.stickId !== null) this.stickTapAt = -Infinity;
        this.touches.add(e.pointerId);
        this.isTouch=true; // includes a first touch on a HUD action
      }
    }, true);
    const lift=(e:PointerEvent)=>{ this.touches.delete(e.pointerId); };
    window.addEventListener('pointerup',lift,true);
    window.addEventListener('pointercancel',lift,true);
    // A captured HUD button can disappear before its up reaches us.
    // A stale touch would veto every later switch back to keys or mouse.
    window.addEventListener('lostpointercapture',lift,true);
    el.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', (e) => this.onUp(e));
    el.addEventListener('lostpointercapture', e => {
      // Pointer lock supersedes capture on a successful grant.
      if (e.pointerType === 'mouse' && document.pointerLockElement === el) return;
      lift(e);
      this.onUp(e);
    });
    el.addEventListener('wheel', (e) => { if (!this.uiCapture) this.zoom += e.deltaY * 0.002; e.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.el;
      this.mouseDrag = null;
      if (!this.pointerLocked) this.endMouse(true);
      else if (this.uiCapture) this.exitPointerLock();
    });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
  }

  private first() { if (!this.gestured) { this.gestured = true; this.onFirstGesture?.(); } }

  private st(b: Btn): BtnState {
    let s = this.btn.get(b);
    if (!s) this.btn.set(b, (s = { down: false, pressed: false, released: false, heldFor: 0, order: 0 }));
    return s;
  }
  /** Programmatic press (HUD buttons). */
  press(b: Btn) { this.bind(b, b); }
  release(b: Btn) { this.unbind(b); }
  cancel(b: Btn) { this.unbind(b, true); }

  // Releasing one source must not drop another (both Shifts, or HUD + mouse).
  private bind(source: string, b: Btn) {
    if (this.captured && FIELD_ACTIONS.has(b)) return;
    this.first();
    this.bindings.set(source, b);
    const s = this.st(b);
    if (!s.down) {
      s.down = true; s.pressed = true; s.heldFor = 0; s.order = ++this.edge;
      if (b === 'dodge') this.rollAtPress = this.stick.active && this.stickPower >= .1
        ? { x: this.stick.x, y: -this.stick.y } : null;
    }
  }
  private unbind(source: string, cancel = false) {
    if (this.steeringButton === source) this.steeringButton = null;
    const b = this.bindings.get(source);
    if (!b) return;
    this.bindings.delete(source);
    for (const held of this.bindings.values()) if (held === b) return;
    const s = this.st(b);
    s.down = false;
    if (cancel) {
      s.pressed = s.released = false;
      // The other trigger can still be holding the same drawn bow.
      if ((b === 'attack' || b === 'fire2') && !this.down(b === 'attack' ? 'fire2' : 'attack')) this.onDiscardActions?.();
    } else s.released = true;
  }
  /** Monotonic even when several events share a browser timestamp. */
  pressOrder(b: Btn) { const s = this.st(b); return s.pressed ? s.order : 0; }
  /** Drop field commands without manufacturing a release shot or losing a held direction. */
  discardActions() {
    this.steeringButton = null;
    this.unsampled.clear();
    this.pending.clear();
    this.mouseId = this.mouseDrag = null;
    for (const [source, b] of this.bindings) if (FIELD_ACTIONS.has(b)) this.bindings.delete(source);
    for (const [b,s] of this.btn) if (FIELD_ACTIONS.has(b)) {
      s.down = s.pressed = s.released = false;
      s.heldFor = 0;
    }
    this.taps.length = 0;
    this.onDiscardActions?.();
  }
  down(b: Btn) { return this.st(b).down; }
  pressed(b: Btn) { return this.st(b).pressed; }
  released(b: Btn) { return this.st(b).released; }
  heldFor(b: Btn) { return this.st(b).heldFor; }
  /** Consume a press so nothing else reacts to it this frame. */
  consume(b: Btn) { const s = this.st(b); const p = s.pressed; s.pressed = false; return p; }

  private onKey(e: KeyboardEvent, down: boolean) {
    const code=inputCode(e);
    if (!down) {
      this.keys.delete(code);
      if (this.bindings.has(code)) {
        this.unbind(code);
        e.preventDefault();
      }
      return;
    }
    const tag = (e.target as HTMLElement)?.tagName;
    if (code === 'Backquote' && (this.uiCapture || e.metaKey || e.ctrlKey || e.altKey)) return;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement)?.isContentEditable || e.isComposing) return;
    // Movement has no Btn entry. Claim its first edge and repeats in the
    // world, but leave panel scrolling and browser shortcuts to their owners.
    const move = MOVE_KEYS.includes(code);
    if (move) {
      if (e.metaKey || e.altKey || this.uiCapture) return;
      if (!e.ctrlKey) e.preventDefault();
    }
    if (e.repeat) { if (KEYMAP[code]) e.preventDefault(); return; }
    if (this.isTouch && e.isTrusted && !e.metaKey && !e.altKey && !this.touches.size &&
        (move || KEYMAP[code] || code==='KeyN' || code==='KeyV')) this.isTouch=false;
    this.first();
    if (move && !this.keys.has(code)) this.unsampled.add(code);
    this.keys.add(code);
    const b = keyAction(code, this.shooter);
    if (b) { this.bind(code, b); e.preventDefault(); }
  }

  private onDown(e: PointerEvent) {
    this.first();
    if (this.uiCapture) return;
    if (e.pointerType === 'mouse') {
      // Drop a melee lock without giving up mouse look or generating
      // a tap on the same robot under the crosshair.
      if (e.button === 1 && !this.shooter) {
        e.preventDefault();
        if (!this.touches.size) this.isTouch = false;
        this.press('releaseTarget'); this.release('releaseTarget');
        return;
      }
      if (e.button !== 0 && e.button !== 2) return;
      if (!this.touches.size) this.isTouch = false;
      this.mouseId = e.pointerId;
      this.mousePress(e);
      if (this.pointerLocked) return;
      if (!this.touches.size) this.takeMouse();
    } else {
      this.isTouch = true;
      if (!this.stickZone) this.pending.set(e.pointerId, { down: e });
      else this.touchDown(e);
    }
    try { this.el.setPointerCapture(e.pointerId); } catch { /* synthetic or already released */ }
  }

  private touchDown(e: PointerEvent, multi = false) {
    const z = this.stickZone;
    const pick = !multi && !this.lookIds.size ? this.prepareTap?.(e.clientX,e.clientY) : undefined;
    const x = this.mirror ? window.innerWidth - e.clientX : e.clientX;
    if (z && this.stickId === null && x < window.innerWidth * z.x && e.clientY > window.innerHeight * z.y &&
        !z.nearAction?.(e.clientX, e.clientY)) {
      this.heldStick = null;
      this.stickId = e.pointerId;
      this.stickPick = pick;
      this.stickTapAt = !multi && this.touches.size === 1 ? e.timeStamp : -Infinity;
      this.stick.active = true;
      this.stick.ox = e.clientX; this.stick.oy = e.clientY;
      this.stick.x = this.stick.y = 0;
    } else {
      const look = contact(e);
      look.pick = pick;
      this.lookIds.set(e.pointerId, look);
      // A pinch commits every participant. Even the stationary anchor
      // must never become a tap, and can steer as soon as its partner lifts.
      if (multi || this.lookIds.size > 1) for (const p of this.lookIds.values()) p.active = true;
    }
  }

  private mousePress(e: PointerEvent) {
    if (e.button === 0) {
      this.bind('MouseLeft', 'attack');
      if (!this.pointerLocked) this.mouseDrag = contact(e);
    } else if (this.shooter) this.bind('MouseRight', 'aim');
    else if (this.pointerLocked) this.bind('MouseRight', 'dodge');
  }

  private endMouse(cancel: boolean) {
    this.mouseId = this.mouseDrag = null;
    this.unbind('MouseLeft', cancel);
    this.unbind('MouseRight', cancel);
  }

  private mouseMove(e: PointerEvent) {
    if (this.mouseId === e.pointerId) {
      // A change to the second button is a pointermove, even without lock.
      if (!e.buttons) this.endMouse(true);
      else {
        if (!(e.buttons & 1)) { this.mouseDrag = null; this.unbind('MouseLeft'); }
        else if (this.shooter && e.button === 0 && !this.bindings.has('MouseLeft')) this.mousePress(e);
        if (!(e.buttons & 2)) this.unbind('MouseRight');
        else if (this.shooter && e.button === 2 && !this.bindings.has('MouseRight')) this.mousePress(e);
      }
      if (this.mouseDrag) this.drag(this.mouseDrag, e);
    }
    if (this.pointerLocked) this.turn(e.movementX, e.movementY, .0024);
  }

  private onMove(e: PointerEvent) {
    if (this.uiCapture) return;
    if (e.pointerType === 'mouse') { this.mouseMove(e); return; }
    const queued = this.pending.get(e.pointerId);
    if (queued) { queued.move = e; return; }
    const held = this.heldStick;
    if (held && e.pointerId === held.id && this.stickId === null) {
      this.heldStick = null;
      // The panel may have changed hands or rotated. A contact from
      // the old grip must never resume with a different screen origin.
      if (held.mirror !== this.mirror || held.portrait !== (window.innerHeight > window.innerWidth) || !this.stickZone) return;
      this.stickId = e.pointerId; this.stick.active = true;
    }
    if (e.pointerId === this.stickId) {
      // Clamp the knob, keeping the touchdown origin. Returning home always
      // stops, regardless of how far the thumb travelled outside the ring.
      const dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy;
      const length = Math.hypot(dx,dy);
      if (length > DEAD) this.stickTapAt = -Infinity;
      const d = Math.max(this.stickTravel, length);
      this.stick.x = dx / d; this.stick.y = dy / d;
      return;
    }
    const p = this.lookIds.get(e.pointerId);
    if (!p) return;
    if (this.lookIds.size === 1) { this.drag(p, e); return; }
    // Measure from the current pair, so adding/removing a third finger
    // never resets the scale or jumps to an obsolete distance.
    const [a, b] = this.lookIds.values();
    const before = Math.hypot(a.x - b.x, a.y - b.y);
    p.x = e.clientX; p.y = e.clientY;
    this.zoom -= (Math.hypot(a.x - b.x, a.y - b.y) - before) * .006;
  }

  private drag(p: Drag, e: PointerEvent) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    // Ignore jitter around touchdown, then apply the full displacement
    // once. There is no dead zone for fine corrections during a drag.
    const mouse = e.pointerType === 'mouse';
    if (!p.active && Math.hypot(dx, dy) < (mouse ? MOUSE_DRAG : TOUCH_DRAG)) return;
    p.active = true;
    p.x = e.clientX; p.y = e.clientY;
    this.turn(dx, dy, mouse ? .0042 : .0052);
  }

  private turn(dx: number, dy: number, scale: number) {
    const k = scale * this.lookSensitivity;
    this.lookX -= dx * k;
    this.lookY -= dy * k * (this.invertY ? -1 : 1);
  }

  private tap({ clientX:x, clientY:y }: PointerEvent, pick?: () => void) {
    this.taps.push(pick ? { x,y,pick } : { x,y });
  }

  private onUp(e: PointerEvent) {
    const cancel = e.type !== 'pointerup';
    const id = e.pointerId;
    const mouse = e.pointerType === 'mouse';
    if (mouse && id !== this.mouseId) return;
    if (id === this.heldStick?.id) this.heldStick = null;
    if (id === this.stickId) {
      // A robot can be standing in the floating stick's half of the
      // view. A short, single-finger tap still picks it. Movement owns
      // the entire gesture once it has left the quiet disc.
      if (!cancel && !e.defaultPrevented && !this.uiCapture && e.timeStamp-this.stickTapAt < 320 &&
          Math.hypot(e.clientX-this.stick.ox,e.clientY-this.stick.oy) <= DEAD)
        this.tap(e,this.stickPick);
      this.endStick();
      return;
    }
    const pending = this.pending.get(id);
    // A normal release can be followed by lostpointercapture before
    // the HUD installs its first layout. Keep that completed swipe.
    if (pending?.up) return;
    // A partner lifted before we could distinguish a pinch from stick + look.
    // Suppress targeting for that ambiguous gesture, including the survivor.
    if (pending && this.pending.size > 1) for (const q of this.pending.values()) q.multi = true;
    const p = mouse ? this.mouseDrag : pending ? contact(pending.down) : this.lookIds.get(id);
    // Under load the lift may carry the only movement in a swipe.
    // Apply its remaining delta once. An inspection owns a prevented up.
    if (p && !cancel && !e.defaultPrevented && !this.uiCapture) {
      if (pending) {
        if (!pending.multi && (pending.move || Math.hypot(e.clientX-p.x,e.clientY-p.y)>=TOUCH_DRAG)) {
          pending.up = e;
          return;
        }
      } else if (!mouse && this.lookIds.size > 1) this.onMove(e);
      else this.drag(p,e);
    }
    if (p && !p.active && !pending?.multi && !pending?.move && !cancel && !e.defaultPrevented && !this.uiCapture &&
        e.timeStamp - p.t < 320 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < (mouse ? MOUSE_DRAG : TOUCH_DRAG)) {
      this.tap(e,p.pick);
    }
    if (mouse) this.endMouse(cancel);
    else { this.pending.delete(id); this.lookIds.delete(id); }
  }
  /**
   * Look by a drag that began on a HUD button (steering the aim with the finger that holds the
   * attack button). Same scale as a look-drag on the view.
   */
  dragLook(dx: number, dy: number) {
    if (!this.uiCapture) this.turn(dx, dy, .0052);
  }
  /** true while a finger rests on the stick or a movement key is down (a scripted `stick` does not count) */
  get holdingMove() {
    if (this.stickId !== null) return true;
    for (const k of MOVE_KEYS) if (this.keys.has(k)) return true;
    return false;
  }
  /** Pausing a look drag to inspect a threat is still manual control.
   * Captured mouse clicks and stationary taps are attacks, not a drag. */
  get holdingLook() {
    if (this.steeringButton !== null || this.mouseDrag?.active) return true;
    for (const p of this.lookIds.values()) if (p.active) return true;
    return false;
  }
  /** Only a panel can suspend the current stick. A layout change or film
   * ends it. The mouse and touches awaiting their first layout are separate. */
  cancelTouches() {
    if (!this.uiCapture) this.heldStick = null;
    else if (this.stickId !== null) this.heldStick = {
      id: this.stickId, mirror: this.mirror, portrait: window.innerHeight > window.innerWidth,
    };
    this.endStick();
    this.lookIds.clear();
  }
  private endStick() {
    this.stickTapAt = -Infinity; this.stickPick = undefined; this.stickId = null;
    this.stick.active = false; this.stick.x = 0; this.stick.y = 0;
  }

  private axis(positive: string, plusArrow: string, negative: string, minusArrow: string) {
    const pos = this.keys.has(positive) || this.keys.has(plusArrow);
    const neg = this.keys.has(negative) || this.keys.has(minusArrow);
    if (pos || neg) return Number(pos) - Number(neg);
    return Number(this.unsampled.has(positive) || this.unsampled.has(plusArrow))
      - Number(this.unsampled.has(negative) || this.unsampled.has(minusArrow));
  }

  /** Call at the start of each frame, after reading the previous frame's edges is done. */
  update(dt: number) {
    if (this.pending.size) {
      for (const { down, multi } of this.pending.values()) this.touchDown(down, multi);
      for (const [id, { move, up }] of this.pending) {
        this.pending.delete(id);
        if (move) this.onMove(move);
        if (up) this.onUp(up);
      }
    }
    // A direction pressed and released between frames gets one sample.
    // An actual hold on the same axis always has priority.
    const kx = this.axis('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft');
    const ky = this.axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown');
    this.unsampled.clear();
    if (kx || ky) { const l = Math.hypot(kx, ky); this.moveX = kx / l; this.moveY = ky / l; }
    else if (this.stick.active) {
      const { x, y } = this.stick;
      const m = Math.hypot(x, y);
      const gain = m ? stickStrength(m * this.stickTravel, this.stickTravel) / m : 0;
      this.moveX = gain ? x * gain : 0;
      this.moveY = gain ? -y * gain : 0;
    } else { this.moveX = 0; this.moveY = 0; }
    if (this.uiCapture) { this.moveX = 0; this.moveY = 0; this.lookX = 0; this.lookY = 0; }
    for (const s of this.btn.values()) if (s.down) s.heldFor += dt;
  }
  /** Call at the very end of the frame: clears edge flags and per-frame deltas. */
  endFrame() {
    for (const s of this.btn.values()) { s.pressed = false; s.released = false; }
    this.lookX = 0; this.lookY = 0; this.zoom = 0; this.taps.length = 0;
  }
  exitPointerLock() { if (this.pointerLocked) document.exitPointerLock?.(); }
  /** Ask the browser for the mouse (Esc gives it back). A refusal is not an error: a drag still looks. */
  private takeMouse() {
    try { const p = this.el.requestPointerLock?.() as unknown as Promise<void> | undefined; p?.catch?.(() => { /* refused: too soon after Esc, or not allowed here */ }); } catch { /* ignore */ }
  }
}
