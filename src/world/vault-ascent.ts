import * as THREE from 'three';
import type { Game } from '../game';
import type { Mover } from '../systems/world';
import { VAULT } from './layout';

/** All dimensions are local to the pit. The same rectangles build the solid
 * steps and decide when a retry has really been earned. */
export const EAST_LANDING = [5, 9.5, -27, -22, 2.9] as const;
export const LIFT_STEP = [5, 9.5, -33.5, -29, 4.2] as const;
export const NORTH_GALLERY = [-9.5, 5.5, -41.5, -37.5, 9] as const;
const NORTH_RETURN = [5.5, 6.34, -41.5, -38.16, 9] as const;
export const SOUTH_BALCONY = [-9.5, 9.5, -16, -12.5, 12.6] as const;
export const GALLERY_LIFT = { x: 7.2, z: -36.2, low: LIFT_STEP[4], high: NORTH_GALLERY[4], half: 1.6 };

const stops = [
  { deck: EAST_LANDING, label: 'East landing', x: GALLERY_LIFT.x, z: -24.5 },
  { deck: LIFT_STEP, label: 'Lift steps', x: GALLERY_LIFT.x, z: -32.94 },
  { deck: SOUTH_BALCONY, label: 'South balcony', x: 5.5, z: -14.3 },
] as const;
function onLanding(x: number, y: number, z: number, [x0,x1,z0,z1,h]: readonly [number,number,number,number,number]) {
  return Math.abs(y-h) < .13 && x >= x0 && x <= x1 && z >= z0 && z <= z1;
}
/** The rising deck can be as high as the gallery. Only the floor beyond
 * the gap (including its short brass return) earns the session shortcut. */
export function onGallery(pl: Game['player']) {
  const { x, y, z } = pl.pos;
  return pl.grounded && !pl.dead && (onLanding(x-VAULT.x,y-VAULT.y,z,NORTH_GALLERY)
    || onLanding(x-VAULT.x,y-VAULT.y,z,NORTH_RETURN));
}

// A quarter cycle stationary at each end. The takeoff signal goes dark
// before the brake releases, leaving the final jump time to land.
const CYCLE = 9, HOLD = CYCLE / 4;
export function dockTime(t: number) { return (t + 1.5 + HOLD / 2) % CYCLE; }
export function boarding(t: number) { return dockTime(t) < HOLD - .6; }
export function galleryPath(t: number, out: THREE.Vector3) {
  const p = dockTime(t);
  const f = Math.max(0, Math.min(1, Math.min(p - HOLD, CYCLE - p) / HOLD));
  const { x, z, low, high } = GALLERY_LIFT;
  out.set(VAULT.x + x, VAULT.y + low + (high - low) * f * f * (3 - 2 * f), z);
}

/** Local to one ascent. No stage, save, combat checkpoint or prize is
 * advanced by a fall. The player can also walk away and try again unaided. */
export class Ascent {
  private stop = -1;
  private rang = false;
  constructor(private game: Game, private lift: Mover, private signal: THREE.Mesh,
              private active: (height: number) => boolean) {
    game.interact.add({
      id: 'vault_retry', icon: 'rise', pos: new THREE.Vector3(VAULT.x, VAULT.y, -27), radius: 19,
      label: () => this.stop >= 0 ? 'Retry · ' + stops[this.stop].label : 'Retry',
      enabled: () => this.canRetry(),
      onUse: () => {
        if (!this.canRetry()) return;
        const { deck, x, z } = stops[this.stop];
        game.player.teleport(VAULT.x + x, VAULT.y + deck[4] + .08, z, Math.PI);
        game.cameraRig.snap(0, .29);
        game.sfx('lift_start', { vol: .64 });
      },
    });
  }
  reset() {
    this.stop = -1;
    this.rang = false;
    this.signal.visible = false;
  }
  private canRetry() {
    const g = this.game, pl = g.player, p = pl.pos;
    return this.stop >= 0 && this.active(stops[this.stop].deck[4]) && g.interior === 'vault' && !g.travelling
      && !pl.dead && pl.grounded && pl.controllable && !pl.mode && !pl.rolling
      && p.z < -12 && p.z > -42 && Math.abs(p.x - VAULT.x) < 10 && Math.abs(p.y - VAULT.y) < .2;
  }
  update() {
    const g = this.game, pl = g.player, p = pl.pos, x = p.x - VAULT.x, y = p.y - VAULT.y;
    const ready = boarding(this.lift.t);
    this.signal.visible = ready;
    if (!ready) this.rang = false;
    if (!pl.grounded || pl.dead || !pl.controllable || pl.mode || g.travelling) return;
    for (let i = this.stop + 1; i < stops.length; i++) {
      if (onLanding(x,y,p.z,stops[i].deck)) this.stop = i;
    }
    if (onLanding(x,y,p.z,LIFT_STEP)) {
      if (ready && !this.rang) {
        g.sfx('lift_start', { pos: this.lift.obj.position, vol: .72, pitch: 1.18 });
        g.haptic?.(22);
        this.rang = true;
      }
      const phase = dockTime(this.lift.t);
      const call = ready ? 'Jump aboard' : phase < HOLD ? 'Departing' : 'Docks in ' + Math.ceil(CYCLE - phase) + 's';
      g.hud.setTimer('Gallery lift', call, ready ? 'From the gold edge' : 'Line up at the edge');
    } else if (Math.abs(x-GALLERY_LIFT.x) <= GALLERY_LIFT.half && Math.abs(p.z-GALLERY_LIFT.z) <= GALLERY_LIFT.half
        && Math.abs(p.y-this.lift.obj.position.y) < .13) {
      g.hud.setTimer('North gallery', y > GALLERY_LIFT.high-.08 ? 'Jump across' : 'Ride up', 'Follow the deck arrow');
    }
  }
}
