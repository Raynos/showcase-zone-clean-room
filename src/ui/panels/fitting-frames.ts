import type { Keepsake } from '../../data/economy';
import type { WeaponId } from '../../entities/humanoid/types';

export interface Preview {
  weapon?: WeaponId;
  armor?: number;
  boots?: number;
  forge?: number;
  hat?: Keepsake;
  close?: boolean;
}

interface Loadout { weapon: WeaponId; armor: number; boots: number; forge: number; hat?: Keepsake }
interface Angle { step: number; back: boolean }

// An explicit fitting changes framing even if the item already matches
// the equipped one. Include the source of each override as well as tier.
export function poseKey(gear: Loadout, o: Preview, v: Angle, paint: number, surfaces: number, cloth: number) {
  return [paint, surfaces, cloth, gear.weapon, gear.armor, gear.boots, gear.forge, gear.hat?.slot,
    o.weapon, o.armor, o.boots, o.forge, !!o.close, v.back, v.step].join('/');
}

/** Four recent turns, enough for both sides of a paired fitting. Keep
 * pixel data only. Closed windows and canvases must be collectible. */
export class FittingFrames {
  private recent = new Map<string, ImageData>();

  take(canvas: HTMLCanvasElement, key: string) {
    const frame = this.recent.get(key);
    if (!frame) return false;
    this.recent.delete(key);
    this.recent.set(key, frame);
    canvas.getContext('2d')!.putImageData(frame,0,0);
    return true;
  }

  paint(canvas: HTMLCanvasElement, key: string, data: Uint8Array) {
    const ctx = canvas.getContext('2d')!;
    let frame = this.recent.get(key);
    if (!frame && this.recent.size === 4) {
      const first = this.recent.keys().next().value!;
      frame = this.recent.get(first);
      this.recent.delete(first);
    }
    frame ??= ctx.createImageData(canvas.width, canvas.height);
    frame.data.set(data);
    ctx.putImageData(frame,0,0);
    this.recent.set(key,frame);
  }
}
