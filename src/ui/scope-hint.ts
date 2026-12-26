import { Vector3 } from 'three';
import type { Game } from '../game';
import { viewKey } from './bindings';

/** Direction in the camera plane, clockwise from twelve o'clock. A target
 * behind the player calls for a turn, not an impossible vertical tilt. */
export function scopeBearing(x: number, y: number, z: number) {
  return z >= 0 ? (x < 0 ? -90 : 90) : Math.round(Math.atan2(x, y) * 180 / Math.PI);
}

/** Presentation only. The objective supplies a point, or its own validated
 * hold fraction. Never infer a successful scan from a projected marker. */
export class ScopeHint {
  private ring?: HTMLElement;
  private arrow?: SVGElement;
  private fill?: SVGElement;
  private trigger?: HTMLElement;
  private local = new Vector3();
  private visible = false;
  private last = '';
  constructor(private g: Game, private label: string) {}

  private mount() {
    const el = this.ring = document.createElement('div');
    el.className = 'scope-hint';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<svg viewBox="-40 -40 80 80" fill="none">
      <circle r="26" stroke="#0a151b" stroke-width="4.5"/>
      <circle r="26" stroke="#fff4cf" stroke-opacity=".65" stroke-width="1.5"/>
      <path d="M0 -30v8M0 22v8M-30 0h8M22 0h8" stroke="#fff4cf" stroke-width="2"/>
      <circle class="sh-dot" r="2.5" fill="#fff4cf" stroke="#0a151b"/>
      <circle class="sh-fill" r="26" stroke="#70ffdb" stroke-width="4" pathLength="100" stroke-dasharray="100" transform="rotate(-90)"/>
      <path class="sh-arrow" d="M0 -39L8 -29L0 -31L-8 -29Z" fill="#ffcf56" stroke="#161409" stroke-width="1.5"/>
    </svg>`;
    this.arrow = el.querySelector('.sh-arrow')!;
    this.fill = el.querySelector('.sh-fill')!;
    this.g.hud.hud.appendChild(el);
  }

  private highlight(next?: HTMLElement) {
    if (this.trigger === next) return;
    this.trigger?.classList.remove('scope-target');
    this.trigger = next;
    next?.classList.add('scope-target');
  }

  show(target: Vector3, progress = 0, blocked = false) {
    const g = this.g, hud = g.hud;
    if (g.player.dead || hud.away || g.cameraRig.cine || g.panels?.isOpen || hud.wheel?.isOpen) return this.hide();
    if (!this.visible) hud.slots.timer.dataset.scope = '';
    this.visible = true;
    const first = g.cameraRig.view === 'first';
    this.highlight(!first && hud.touchUi ? hud.wheelTrigger : undefined);
    if (!first) {
      if (this.ring && !this.ring.hidden) this.ring.hidden = true;
      hud.setTimer(this.label, hud.touchUi ? 'Hold ' + hud.wheelHandle : viewKey, '→ First person', undefined, this);
      return;
    }
    const pct = Math.min(100, Math.floor(progress * 100));
    hud.setTimer(this.label, progress > 0 ? pct + '%' : blocked ? 'Step aside' : 'Center target',
      progress > 0 ? 'Hold steady' : blocked ? 'View blocked' : 'No shot needed', undefined, this);
    if (!this.ring) this.mount();
    if (this.ring!.hidden) this.ring!.hidden = false;
    const v = this.local.copy(target).applyMatrix4(g.camera.matrixWorldInverse);
    const angle = progress || blocked ? null : scopeBearing(v.x, v.y, v.z);
    const sig = pct + ':' + angle;
    if (sig === this.last) return;
    this.last = sig;
    this.arrow!.style.display = angle === null ? 'none' : '';
    if (angle !== null) this.arrow!.setAttribute('transform', `rotate(${angle})`);
    this.fill!.setAttribute('stroke-dashoffset', String(100 - pct));
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.highlight();
    delete this.g.hud.slots.timer.dataset.scope;
    if (this.ring) this.ring.hidden = true;
    this.g.hud.clearTimer(this);
  }
  dispose() { this.hide(); this.ring?.remove(); }
}
