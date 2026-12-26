import type { Game } from '../game';
import { clamp01, damp, smooth } from '../core/util';
import type { WorldMaterial } from '../gfx/material';
import type { Living } from './living';
import type { Npc } from './npcs';

interface Point { x: number; y: number; z: number }

/** Project a bystander's cross section onto the line from the camera to
 * Rook. At fraction t along the sight line the hero's silhouette occupies
 * only t times its normal width. Close figures crossing the side of the
 * screen must remain solid, even when they're within reach of the lens. */
export class HeroSightLine {
  private x = 0; private y = 0; private z = 0;
  private dx = 0; private dy = 0; private dz = 0;
  private length = 0; private inv = 0;
  private ux = 0; private uy = 0; private uz = 0;
  reset(camera: Point, feet: Point) {
    this.x = camera.x; this.y = camera.y; this.z = camera.z;
    const dx = this.dx = feet.x - camera.x, dy = this.dy = feet.y + 1.27 - camera.y, dz = this.dz = feet.z - camera.z;
    const dd = dx * dx + dy * dy + dz * dz;
    this.length = Math.sqrt(dd);
    this.inv = 1 / Math.max(.0001, dd);
    // World up projected onto the plane perpendicular to the sight line.
    this.ux = -dx * dy * this.inv;
    this.uy = 1 - dy * dy * this.inv;
    this.uz = -dz * dy * this.inv;
  }
  private cover(x: number, y: number, z: number, r: number) {
    const t = (x * this.dx + y * this.dy + z * this.dz) * this.inv;
    if (t <= 0 || t >= 1) return 0;
    const px = x - this.dx * t, py = y - this.dy * t, pz = z - this.dz * t;
    const h = Math.max(-.51 * t, Math.min(.35 * t, py / Math.max(.001, this.uy)));
    const ex = px - this.ux * h, ey = py - this.uy * h, ez = pz - this.uz * h;
    const gap = Math.sqrt(ex * ex + ey * ey + ez * ez);
    const overlap = r + .24 * t - gap;
    if (overlap <= 0) return 0;
    // Do not ghost somebody standing shoulder to shoulder with the hero.
    return smooth(0, Math.min(.31, r * .9), overlap) * smooth(.12, .72, (1 - t) * this.length);
  }
  amount(x: number, y: number, z: number, radius: number, height: number) {
    const px = x - this.x, py = y - this.y, pz = z - this.z;
    const reach = this.length + radius + .6;
    if (px * px + pz * pz > reach * reach) return 0;
    // Wide at the shoulders, narrow at the head and knees. Sample in
    // world units so tall and short people clear the camera differently.
    return Math.max(this.cover(px, py + height * .26, pz, radius * .76),
      this.cover(px, py + height * .63, pz, radius),
      this.cover(px, py + height * .89, pz, radius * .65));
  }

  /** A brim can reach the lens after the body has cleared the centre
   * line. Keep the entire person faint until the lens clears their hat
   * and pack, including the instant they step behind the camera. */
  lensClearance(x: number, y: number, z: number, height: number) {
    const dx = x - this.x, dz = z - this.z;
    const dy = Math.max(y + .2 - this.y, this.y - (y + height - .1), 0);
    const d2 = dx * dx + dy * dy + dz * dz;
    return d2 >= .68 * .68 ? 1 : smooth(.35, .68, Math.sqrt(d2));
  }
}

interface Blend { opacity: number; target: number }

/** The camera solves architecture and foliage separately. For crossing
 * actors only, blend their private materials as a whole. This avoids a
 * pattern of alpha-hashed holes following the pedestrian's skin and clothes.
 * The existing first-person, cinema and schedule fades own their own shots. */
export function startCamFade(g: Game) {
  const active = new Map<WorldMaterial[], Blend>(), sight = new HeroSightLine();
  const consider = (mats: WorldMaterial[], x: number, y: number, z: number, r: number, h: number, keep: number) => {
    let target = 1 - (1 - keep) * sight.amount(x, y, z, r, h);
    if (mats[0]?.wholeBodyFade) target = Math.min(target, sight.lensClearance(x, y, z, h));
    if (target >= 1) return;
    let b = active.get(mats);
    if (!b) { b = { opacity: 1, target: 1 }; active.set(mats, b); }
    b.target = target;
  };
  // Run after the camera sweep. Using last frame's lens leaves a visible
  // wake of dissolving actors at the outside edge of a fast pan.
  g.hooks.camFade = (dt: number) => {
    const rig = g.cameraRig;
    const live = rig.eyeAmount < .5 && rig.cineAmount < .5 && !g.player.dead;
    if (live) {
      sight.reset(g.camera.position, g.player.pos);
      for (const n of (g.npcs?.list ?? []) as Npc[]) {
        if (n.rig && !n.hidden && n.fade >= 1 && n.lod === 0 && !n.shotK) {
          consider(n.rig.materials, n.x, n.y, n.z, .27, n.height || 1.8, .22);
        }
      }
      for (const a of (g as Game & { living?: Living }).living?.advs.list ?? []) {
        if (a.rig && a.lod === 0) consider(a.rig.materials, a.x, a.y, a.z, a.mounted ? .84 : .27, a.mounted ? 2.6 : 1.8, .22);
      }
      for (const m of g.mobs.list) {
        if (m.alive && m.rig.root.visible) consider(m.rig.materials, m.pos.x, m.pos.y + m.fly + m.lift, m.pos.z, m.radius, m.height, .45);
      }
    }
    for (const [mats, b] of active) {
      b.opacity = live ? clamp01(damp(b.opacity, b.target, 22, Math.min(.05, dt))) : 1;
      const on = b.opacity < .995;
      for (const m of mats) {
        // A conversation or the worker going indoors can take ownership
        // during a crossing. Preserve that system's opacity and alpha hash.
        const blend = on && !m.alphaHash;
        if (m.transparent !== blend) { m.transparent = blend; m.needsUpdate = true; }
        if (!m.alphaHash) m.opacity = on ? b.opacity : 1;
      }
      if (!on) active.delete(mats);
      b.target = 1;
    }
  };
}
