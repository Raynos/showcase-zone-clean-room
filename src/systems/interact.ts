import * as THREE from 'three';
import type { Game } from '../game';

export interface Interactable {
  id: string;
  pos: THREE.Vector3;
  radius: number;
  label: string | (() => string);
  icon?: string;
  /** hidden / unusable when this returns false */
  enabled?: () => boolean;
  onUse: () => void;
  /** higher wins when several overlap */
  priority?: number;
  /** added to the priority while it returns more than 0 (a quest giver with work for the player beats the
   *  signal post and the bench beside them) */
  boost?: () => number;
  /** used from the saddle: the rider stays on the horse (a riding course's start). Anything else is done on foot,
   *  so using it from horseback steps the rider down first. */
  saddle?: boolean;
}

/** Proximity prompts: the nearest enabled interactable shows the context button. */
export class Interact {
  list: Interactable[] = [];
  current: Interactable | null = null;
  /** suppress prompts (cutscenes, the hoverboard in the park, a grapple swing). A horse and a board on open ground do not. */
  blocked = false;
  constructor(private game: Game) {}
  add(i: Interactable): Interactable { this.list.push(i); return i; }
  remove(i: Interactable | null | undefined) { if (!i) return; const k = this.list.indexOf(i); if (k >= 0) this.list.splice(k, 1); if (this.current === i) this.current = null; }
  removeById(id: string) { this.list = this.list.filter((i) => i.id !== id); }
  /** A pressed combat prompt can reserve its displayed recipient before
   * the next simulation tick advances the fight. */
  useCurrent(i: Interactable) {
    const g=this.game;
    if (this.current !== i || this.blocked || g.player.dead || !g.player.controllable || !g.input.consume('interact')) return;
    // What is done on foot steps the rider down first.
    if (!i.saddle && (g.hooks.mountState?.() ?? 'none') !== 'none') g.hooks.dismount?.();
    g.state.events.emit('interact', { id: i.id }); i.onUse();
  }
  update() {
    const g = this.game, p = g.player.pos;
    let best: Interactable | null = null, bs = 1e9;
    if (!this.blocked && !g.player.dead && g.player.controllable) {
      for (const i of this.list) {
        const dx = i.pos.x - p.x, dy = i.pos.y - p.y, dz = i.pos.z - p.z;
        if (Math.abs(dy) > 3.2) continue;
        const d = Math.hypot(dx, dz);
        if (d > i.radius) continue;
        if (i.enabled && !i.enabled()) continue;
        const s = d / i.radius - (i.priority ?? 0) - (i.boost?.() ?? 0);
        if (s < bs) { bs = s; best = i; }
      }
    }
    this.current = best;
    if (best) {
      g.hud.setInteract(typeof best.label === 'function' ? best.label() : best.label, best.icon ?? 'interact');
      this.useCurrent(best);
    } else g.hud.setInteract(null);
  }
}
