import type { Game } from '../game';
import type { CrateEvent } from '../systems/events';
import type { Living } from '../systems/living';
import type { Destination } from '../systems/navigation';

/** A detour belongs to one delivery in this world. A restored delivery
 * gets a new instance. Quest tracking and the saved route stay intact. */
export interface DropPoint extends Destination {
  delivery: string;
  resume: Destination | null;
}

export function liveDrop(game: Game) {
  const e = (game as Game & { living?: Living }).living?.events?.ev;
  if (!e || game.interior || !Number.isFinite(e.x) || !Number.isFinite(e.z)) return null;
  return e.phase === 'inbound' || e.phase === 'guarded' || e.phase === 'clear' || e.phase === 'opening' ? e : null;
}

export function dropName(e: CrateEvent) {
  return e.variant === 'gold' ? 'Gold drop' : e.variant === 'storm' ? 'Storm drop' : 'Supply drop';
}
export function dropTime(e: CrateEvent) {
  const seconds = Math.max(0, Math.ceil(e.phase === 'inbound' ? e.eta : e.left));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
export function dropHint(e: CrateEvent) {
  if (e.phase === 'inbound') return 'Lands in ' + dropTime(e);
  const left = Math.max(0, e.guardN - e.killed);
  const state = e.phase === 'guarded' ? left === 1 ? '1 guard' : left + ' guards'
    : e.phase === 'opening' ? 'Opening' : e.trapArmed ? 'Wired lid' : 'Ready to open';
  return state + ' · ' + dropTime(e) + ' left';
}
export function isDropPoint(p: Destination | null): p is DropPoint {
  return !!p && 'delivery' in p;
}
// Route points are spread into the breadcrumb trail. Keep the live
// guard models out of it, and distinguish a rebuilt traffic instance.
export function deliveryKey(e: CrateEvent | null) {
  return e ? e.serial + '/' + e.id : '';
}
export function dropPoint(e: CrateEvent, previous: Destination | null): DropPoint {
  return {
    delivery: deliveryKey(e), resume: isDropPoint(previous) ? previous.resume : previous,
    // A falling crate settles on its final terrain sample at touchdown.
    get x() { return e.x; }, get z() { return e.z; }, label: dropName(e),
  };
}

/** Allow only a current detour to resume a previous pin. A player
 * choosing a different destination has already replaced the detour. */
export function currentPin(g: Game, pin: Destination | null): Destination | null {
  if (!isDropPoint(pin)) return pin;
  const p = g.player.pos;
  return pin.delivery === deliveryKey(liveDrop(g)) && Math.hypot(p.x - pin.x, p.z - pin.z) > 2.2 ? pin : pin.resume;
}
