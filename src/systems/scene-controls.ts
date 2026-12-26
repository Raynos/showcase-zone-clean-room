import { clamp01 } from '../core/util';
import type { Game } from '../game';
import type { Reel, SceneId } from './scene-script';

export const HOLD_SECONDS = .72;

/** No input from the hand-in counts towards the hold. Losing a finger,
 * focus, orientation or the key resets it. Never consume a pre-existing up
 * event (the stick, an attack or a movement key may still need it). */
export class SceneControls {
  private host = document.createElement('div');
  private caption = document.createElement('div');
  private speaker = document.createElement('div');
  private words = document.createElement('div');
  private meter = document.createElement('div');
  private hint = document.createElement('button');
  private line = -1;
  private stopVoice?: () => void;
  private pressed: number | string | null = null;
  private since = 0;
  private listeners = new AbortController();
  private pausedHere = false;
  private completed = false;
  blurred = false;
  constructor(private game: Game) {
    const host = this.host, hint = this.hint;
    host.className = 'shift-film';
    host.style.cssText = 'position:fixed;inset:0;z-index:19;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:var(--font);color:var(--text);background:linear-gradient(0deg,rgba(4,7,11,.94),rgba(4,7,11,.42) 11%,transparent 26%)';
    this.caption.setAttribute('role', 'status');
    this.caption.setAttribute('aria-atomic', 'true');
    this.caption.style.cssText = 'position:absolute;bottom:max(4.2%,calc(var(--sab) + 7px));left:calc(var(--sal) + 14px);right:calc(var(--sar) + 14px);text-align:center;text-shadow:0 1px 3px #000,0 0 9px #000,0 0 18px #000;font-size:clamp(16px,min(4.65vw,3.9vh),24px);font-weight:600;line-height:1.22;text-wrap:balance';
    this.speaker.style.cssText = 'color:#ffdda2;font-size:clamp(11px,1.75vh,14px);font-weight:800;letter-spacing:.19em;text-transform:uppercase;margin-bottom:.29em';
    this.caption.append(this.speaker, this.words);
    hint.type = 'button';
    hint.style.cssText = 'position:absolute;right:calc(var(--sar) + 10px);top:calc(var(--sat) + 6px);min-height:44px;padding:0 14px;font:700 12px var(--font);letter-spacing:.06em;color:#fff7e6;background:rgba(10,13,16,.64);border:1px solid #ffe3ad52;border-radius:7px;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent';
    hint.textContent = game.input.isTouch ? 'Hold to skip' : 'Hold Space to skip';
    hint.setAttribute('aria-label', 'Hold to skip this scene');
    this.meter.style.cssText = 'position:absolute;bottom:0;left:0;height:4px;width:100%;background:#ffd28a;transform-origin:left;transform:scaleX(0)';
    hint.append(this.meter);
    host.append(this.caption, hint);
    document.body.append(host);

    const opts = { capture: true, signal: this.listeners.signal };
    const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); };
    const begin = (id: number | string) => {
      if (this.pressed !== null || this.blurred) return;
      this.pressed = id; this.since = performance.now();
    };
    window.addEventListener('pointerdown', e => {
      if (e.button === 0) begin(e.pointerId);
      stop(e);
    }, opts);
    const release = (e: PointerEvent) => {
      if (this.pressed !== e.pointerId) return;
      this.release(e.type === 'pointerup'); stop(e);
    };
    window.addEventListener('pointerup', release, opts);
    window.addEventListener('pointercancel', release, opts);
    window.addEventListener('contextmenu', stop, opts);
    window.addEventListener('wheel', stop, { ...opts, passive: false });
    window.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'F12') return;
      if (!e.repeat && (e.code === 'Space' || e.code === 'Enter')) begin(e.code);
      stop(e);
    }, opts);
    window.addEventListener('keyup', e => { if (this.pressed === e.code) this.release(true); }, opts);
    window.addEventListener('resize', () => this.release(false), opts);
    window.addEventListener('blur', () => this.pause(), opts);
    window.addEventListener('focus', () => { if (!document.hidden) this.resume(); }, opts);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause(); else this.resume();
    }, opts);
  }
  private pause() {
    // The arena advances on the simulation clock. Freeze that clock too.
    if (!this.game.paused) this.game.paused = this.pausedHere = true;
    this.blurred = true;
    this.release(false);
    this.silence();
  }
  private resume() {
    if (this.pausedHere) this.game.paused = this.pausedHere = false;
    this.blurred = false;
  }
  private release(check: boolean) {
    // On a slow phone the threshold can fall between the last frame and up.
    this.completed = check && this.held(performance.now());
    this.pressed = null;
    this.meter.style.transform = 'scaleX(0)';
  }
  private silence() {
    try { this.stopVoice?.(); } catch (error) { console.warn('Scene voice stopped', error); }
    this.stopVoice = undefined;
  }
  held(now: number) {
    if (this.completed) return true;
    if (this.pressed === null) return false;
    const k = clamp01((now - this.since) / (1000 * HOLD_SECONDS));
    this.meter.style.transform = 'scaleX(' + k + ')';
    return k >= 1;
  }
  show(id: SceneId, reel: Reel, t: number) {
    const i = reel.lines.findIndex(([a, b]) => a <= t && t < b);
    if (i === this.line) return;
    this.line = i;
    this.silence();
    this.caption.hidden = i < 0;
    if (i < 0) return;
    const [, end, name, text] = reel.lines[i];
    this.speaker.textContent = name;
    this.words.textContent = text;
    try {
      const stop = this.game.hooks.sceneVoice?.(id, i, name, text, end - t);
      if (typeof stop === 'function') this.stopVoice = stop;
    } catch (error) { console.warn('Scene voice unavailable', error); }
  }
  dispose() {
    this.listeners.abort();
    this.resume();
    this.host.remove();
    this.silence();
  }
}
