import * as THREE from 'three';
import { WEAK, type WeakDef } from '../data/weakpoints';
import type { Game } from '../game';
import type { Mob } from './mobs';

/** One weak point on one robot: an anchor riding a bone. */
export interface WeakZone {
  def: WeakDef;
  mob: Mob;
  anchor: THREE.Object3D;
}
const _s = new THREE.Vector3(), _p = new THREE.Vector3(), _dir = new THREE.Vector3();
const NONE: WeakZone[] = [];

/**
 * Weak points on every robot (data/weakpoints.ts). Built the first time a robot is looked at,
 * attached to its bones so they follow the animation, and lit only in the shooter stance: in melee
 * nothing about the robots changes.
 */
export class WeakPoints {
  private map = new WeakMap<Mob, WeakZone[]>();
  constructor(private game: Game) {}

  /** The weak points of a robot (empty for a body that has none). */
  zones(m: Mob): WeakZone[] {
    let z = this.map.get(m);
    if (z) return z;
    const defs = WEAK[m.kind];
    if (!defs) { this.map.set(m, NONE); return NONE; }
    z = defs.map((d) => this.build(m, d));
    this.map.set(m, z);
    return z;
  }
  private build(m: Mob, d: WeakDef): WeakZone {
    const root = m.rig.root;
    const bone = root.getObjectByName(d.bone) ?? m.rig.sockets.core?.parent ?? root;
    const anchor = new THREE.Object3D();
    anchor.position.set(d.off[0], d.off[1], d.off[2]);
    bone.add(anchor);
    anchor.updateWorldMatrix(true, false);
    return { def: d, mob: m, anchor };
  }

  /** World centre and radius of a zone (as last drawn: what the player aimed at). */
  centre(z: WeakZone, out: THREE.Vector3) { return z.anchor.getWorldPosition(out); }
  radius(z: WeakZone) { _s.setFromMatrixScale(z.anchor.matrixWorld); return z.def.r * _s.x; }

  /** The shooter sights share one instanced draw in gfx/vfx/glints.ts. */
  update() {
    const g = this.game;
    if (g.combat.stance !== 'shooter') return;
    const cam = g.camera;
    cam.updateMatrixWorld();
    const half = Math.tan(cam.fov * Math.PI / 360);
    for (const m of g.mobs.list) {
      if (!m.rig.root.visible || !m.alive || !m.targetable) continue;
      // Only pay for poses and cover rays near the picture. Leave room
      // for a raised arm, the glint itself and the edges of the barrel.
      _p.copy(m.rig.root.position).applyMatrix4(cam.matrixWorldInverse);
      const pad = m.height + 2 * m.radius, extent = Math.max(0, pad - _p.z) * half;
      if (_p.z > pad || Math.abs(_p.y) > extent + pad || Math.abs(_p.x) > extent * cam.aspect + pad) continue;
      // Mob poses have advanced, but the renderer hasn't propagated them
      // yet. Use the same matrices for the glints and the body ray.
      m.rig.root.updateMatrixWorld();
      for (const z of this.zones(m)) {
        _p.setFromMatrixPosition(z.anchor.matrixWorld);
        const dist = _dir.subVectors(_p, cam.position).length();
        const radius = this.radius(z);
        // Glints can hint at the far side of a casing, never through a wall.
        if (dist >= 100 || (dist > radius && g.physics.raycast(cam.position, _dir.divideScalar(dist), dist - radius))) continue;
        g.fx.weakMark(_p, radius, z.def.color, m.pos, m.radius);
      }
    }
  }
}
