import type { Game } from '../game';
import type { Hittable } from '../systems/combat';
import type { Mob } from '../systems/mobs';

const HINT_MS = 450;
const RELEASE_MS = HINT_MS + 750;
type Read = () => Hittable | null;

interface Press {
  bar: HTMLElement;
  read: Read;
  shown: Hittable;
  selected: Hittable | null;
  hint: string;
  melee: boolean;
  id: number;
  start: number;
  told: boolean;
}

/** One finger owns the target and boss bars together. Resolve against the
 * machine on screen at contact, including when it differs from the selection. */
export class TargetHold {
  private press: Press | null = null;
  constructor(private g: Game) {}

  bind(bar: HTMLElement, read: Read) {
    bar.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();
      const shown = read();
      if (this.press || !shown?.alive || !this.active(bar)) return;
      const hint = (shown as Mob).mech?.hint ?? '', melee = this.g.combat.stance === 'melee';
      if (!melee && !hint) return;
      this.press = { bar, read, shown, selected: this.g.combat.target,
        hint, melee, id:e.pointerId, start:performance.now(), told:false };
      try { bar.setPointerCapture(e.pointerId); } catch { this.cancel(); return; }
      bar.dataset.targetHold = hint && melee ? 'hint' : melee ? 'release' : 'read';
      this.g.haptic(8);
    });
    // Sliding off cancels, even under implicit mobile pointer capture.
    const motion = (e: PointerEvent) => {
      const p = this.press;
      if (!p || p.id !== e.pointerId || p.bar !== bar) return;
      const r = bar.getBoundingClientRect(), slop = 12;
      if (e.clientX < r.left-slop || e.clientX > r.right+slop ||
          e.clientY < r.top-slop || e.clientY > r.bottom+slop) {
        this.cancel();
        return;
      }
      if (e.type !== 'pointerup') return;
      this.update();
      const tap = this.press === p && !p.told;
      this.cancel();
      if (tap && this.g.combat.stance === 'melee') {
        this.g.sfx('ui_click', { vol:.5 });
        this.g.input.press('target');
        this.g.input.release('target');
      }
    };
    const lost = (e: PointerEvent) => {
      if (this.press?.bar === bar && this.press.id === e.pointerId) this.cancel();
    };
    bar.addEventListener('pointermove', motion);
    bar.addEventListener('pointerup', motion);
    bar.addEventListener('pointercancel', lost);
    bar.addEventListener('lostpointercapture', lost);
  }

  private active(bar: HTMLElement) {
    const g = this.g;
    return bar.classList.contains('on') && !g.paused && !g.hideHud && !g.input.uiCapture && !g.player.dead;
  }

  cancel() {
    const p = this.press;
    if (!p) return;
    this.press = null;
    delete p.bar.dataset.targetHold;
    try { p.bar.releasePointerCapture(p.id); } catch { /* already lifted */ }
  }

  /** No wall timer can fire into a cutscene, a pause, or a different fight. */
  update(now?: number) {
    const p = this.press;
    if (!p) return;
    const g = this.g;
    if (p.melee !== (g.combat.stance === 'melee') || !this.active(p.bar) || !p.shown.alive || p.shown !== p.read() || p.selected !== g.combat.target) {
      this.cancel();
      return;
    }
    const age = (now ?? performance.now()) - p.start;
    if (age < HINT_MS) return;
    if (p.hint) {
      if (!p.told) {
        p.told = true;
        g.hud.toast(p.shown.name, 'warn', p.hint);
        g.haptic(12);
      }
      if (p.melee && age < RELEASE_MS) return;
    }
    this.cancel();
    if (g.combat.stance !== 'melee') return;
    g.engage.clearTarget();
    g.sfx('ui_click', { vol:.7, pitch:.75 });
    g.haptic(20);
  }
}
