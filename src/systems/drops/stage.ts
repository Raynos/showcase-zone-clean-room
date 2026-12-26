import * as THREE from 'three';
import { angleDiff, clamp, clamp01, damp, smooth, TAU } from '../../core/util';
import { comfort } from '../../ui/panels/common';
import { salvageGeometry } from '../../entities/salvage';
import { Geo } from '../../gfx/geo';
import { worldMat } from '../../gfx/material';
import { T } from '../../gfx/textures';
import type { Game } from '../../game';
import type { CrateEvent, DropVariant } from '../events';

const iron = 0x36414a, edge = 0x89928b, brass = 0xd8a35a, bone = 0xffe6b7;
export const LIGHT = { normal: 0xffb43a, gold: 0xffe066, trapped: 0xff9636, storm: 0x83daff };
export const FEATURE = { normal: 'kit', gold: 'core', trapped: 'kit', storm: 'cell' };
export const BURST = 0.18, RISE = 0.54, PAY = 1.92;
export const REMAINS = 12;

// Progress during the interruptible pry, then seconds from the irreversible release.
// Two hard ratchet stops, a recoil at release, and the stops catching the lid's weight.
export function pose(pry: number, t: number) {
  const pawl = smooth(0, .27, pry) * .27 + smooth(.32, .61, pry) * .32 + smooth(.67, .93, pry) * .41;
  const catchT = Math.max(0, t - .63);
  return {
    latch: pawl * .32 + smooth(0, BURST, t) * .43,
    lid: .042 * pawl + 1.87 * smooth(BURST, .63, t) + .13 * Math.sin(catchT * 16) * Math.exp(-catchT * 7),
    lift: 1 - (1 - clamp01((t - RISE) / .61)) ** 3,
    collect: smooth(PAY - .39, PAY, t),
  };
}

/** Four matching lock plates so that an approach from the far side also reads. */
function shell(v: DropVariant) {
  const g = new Geo(), lock = new Geo(), lid = new Geo();
  const gold = v === 'gold', trim = gold ? brass : iron, lamp = LIGHT[v];
  const paint = gold ? 0xeeac3f : v === 'storm' ? 0x397389 : 0xc5612e;
  g.mat(iron, T.METAL).box(2.29, .38, 2.29, { at: [0, .02, 0], bevel: .05 });
  // A deep, lined well with the spring-loaded parcel tray at its bottom.
  g.mat(0x212327).box(2.1, .2, 2.1, { at: [0, .96, 0] });
  g.mat(brass, T.BRASS).cyl(.73, .79, .11, 12, { at: [0, 1.1, 0] });
  g.mat(iron, T.METAL).cyl(.67, .69, .09, 12, { at: [0, 1.19, 0] });
  g.mat(lamp, T.FLAT, 1.6).torus(.52, .027, 5, 24, { at: [0, 1.24, 0], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 4; ++i) {
    g.push().rotateY(i * Math.PI / 2);
    g.mat(0x483728, T.TIMBER).box(2.08, 1.55, .16, { at: [0, .92, 1] });
    for (let j = -2; j <= 2; ++j) {
      g.mat(j % 2 ? 0xb7895e : 0xc69d70, T.TIMBER).box(.387, 1.44, .06, { at: [j * .4, .91, 1.09], bevel: .012, grad: .67 });
    }
    g.mat(paint, T.METAL).box(2.28, .26, .08, { at: [0, .54, 1.12], bevel: .025 });
    g.mat(trim, T.METAL).box(.25, 1.84, .25, { at: [1.04, .85, 1.04], bevel: .044, grad: .65 });
    for (const y of [.21, 1.55]) {
      g.box(2.32, .15, .13, { at: [0, y, 1.1], bevel: .022 });
      for (const x of [-1.04, -.6, .6, 1.04]) g.cyl(.042, .042, .05, 6, { at: [x, y, 1.17], rot: [Math.PI / 2, 0, 0], color: edge });
    }
    for (const s of [-1, 1]) {
      g.mat(iron, T.METAL).box(.14, 1.34, .065, { at: [s * .56, .91, 1.13], rot: [0, 0, s * -.52], bevel: .012 });
      g.mat(edge, T.METAL).box(.055, .84, .07, { at: [s * .23, 1.14, 1.16] });
    }
    g.mat(iron, T.METAL).box(.51, 1.09, .1, { at: [0, 1.12, 1.117], bevel: .035 });
    for (let j = 0; j < 6; j++) g.box(.29, .044, .06, { at: [0, .74 + j * .15, 1.175], color: edge });
    g.mat(lamp, T.FLAT, 2).box(.083, .43, .04, { at: [1.04, 1.16, 1.17] });
    g.pop();
    lock.push().rotateY(i * Math.PI / 2);
    lock.mat(brass, T.BRASS).box(.48, .56, .16, { at: [0, 1.55, 1.235], bevel: .05 });
    lock.mat(iron, T.METAL).box(.32, .32, .077, { at: [0, 1.55, 1.31], rot: [0, 0, Math.PI / 4], bevel: .03 });
    lock.mat(lamp, T.FLAT, 2).box(.15, .15, .024, { at: [0, 1.55, 1.36], rot: [0, 0, Math.PI / 4] });
    lock.pop();
  }
  // Hinge line runs along Z at local X=0. Mirror the whole leaf around Y.
  lid.mat(trim, T.METAL).box(1.12, .24, 2.29, { at: [-.55, .12, 0], bevel: .046 });
  lid.mat(paint, T.METAL).box(.92, .1, 2.1, { at: [-.56, .246, 0], bevel: .03 });
  lid.mat(iron, T.METAL).box(.83, .06, 1.93, { at: [-.55, -.01, 0], bevel: .026 });
  for (const s of [-1, 1]) {
    lid.mat(edge, T.METAL).cyl(.094, .094, .49, 10, { at: [0, .02, s * .69], rot: [Math.PI / 2, 0, 0] });
    lid.mat(edge, T.METAL).box(1.05, .38, .13, { at: [-.55, .13, s * .78], bevel: .02 });
    lid.mat(bone, T.FLAT, .22).box(.11, .028, .54, { at: [-.58, .304, s * .21], rot: [0, s * -.6, 0] });
    lid.mat(lamp, T.FLAT, 2).box(.05, .02, .65, { at: [-.55, -.05, s * .4] });
  }
  lid.mat(lamp, T.FLAT, 2.3).box(.1, .1, 2.13, { at: [-1.064, .205, 0] });
  const root = new THREE.Group(), body = g.mesh(worldMat()), latch = lock.mesh(worldMat(), false), a = lid.mesh(worldMat()), b = a.clone();
  a.position.set(1.12, 1.7, 0); b.position.set(-1.12, 1.7, 0);
  b.rotation.order = 'YXZ'; b.rotation.y = Math.PI;
  const item = new THREE.Mesh(salvageGeometry(FEATURE[v]), worldMat());
  item.receiveShadow = true;
  root.name = 'freight-locker-' + v;
  const coins = new THREE.InstancedMesh(salvageGeometry('scrip'), worldMat(), gold ? 9 : 6);
  coins.frustumCulled = false;
  coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(body, latch, a, b, item, coins);
  return { root, latch, a, b, item, coins };
}

export class DropStage {
  private model?: ReturnType<typeof shell>;
  private yaw = 0;
  private age = 0;
  private to = new THREE.Vector3();
  private coin = new THREE.Object3D();
  private framing = false;
  constructor(private game: Game) {}

  land(e: CrateEvent, yaw: number, restored = false) {
    this.clear();
    this.yaw = yaw;
    this.age = restored ? 1 : 0;
    this.model = shell(e.variant);
    this.game.scene.add(this.model.root);
    this.draw(e, 0, false);
  }

  clear() {
    const m = this.model;
    if (!m) return;
    this.game.scene.remove(m.root);
    m.coins.dispose();
    // Both doors share one buffer. The world material belongs to the renderer.
    const seen = new Set<THREE.BufferGeometry>();
    m.root.traverse(o => { if (o instanceof THREE.Mesh) seen.add(o.geometry); });
    for (const geo of seen) geo.dispose();
    this.model = undefined;
  }

  beginPry() {
    const rig = this.game.cameraRig;
    this.framing = !comfort.still && rig.autoFollow && !rig.fp && !rig.steering;
  }

  /** Ease the normal orbit a little off Rook's shoulder so the latch and hero
   * read separately. One look or zoom input releases it for the rest of this pry. */
  private frame(e: CrateEvent, dt: number) {
    const g = this.game, rig = g.cameraRig, input = g.input;
    if (rig.cine || rig.fp || rig.steering || input.lookX || input.lookY || input.zoom ||
        !rig.autoFollow || g.combat.aiming || g.mobs.inCombat || g.player.dead) {
      this.framing = false;
      return;
    }
    const p = g.player.pos, yaw = Math.atan2(p.x - e.x, p.z - e.z);
    const side = angleDiff(yaw, rig.yaw) < 0 ? -1 : 1;
    const offset = g.camera.aspect < .85 ? .29 : .51;
    const turn = angleDiff(rig.yaw, yaw + side * offset);
    rig.yaw += clamp(turn * (1 - Math.exp(-4.5 * dt)), -2.35 * dt, 2.35 * dt);
    rig.pitch = damp(rig.pitch, .23, 3, dt);
  }

  draw(e: CrateEvent, dt: number, hidden: boolean) {
    const m = this.model;
    if (!m) return;
    const { root, latch, a, b, item, coins } = m;
    const paid = e.phase === 'opened', reveal = e.phase === 'revealing';
    const sink = paid ? smooth(REMAINS - 2.4, REMAINS, e.endT) : 0;
    root.visible = !hidden && !this.game.interior && sink < 1;
    if (!root.visible) return;
    if (this.framing && e.phase === 'opening') this.frame(e, dt);
    this.age += dt;
    const t = reveal ? e.endT : paid ? PAY : -1;
    const k = pose(e.trapArmed ? 0 : e.chan, t);
    const strain = e.phase === 'opening' ? e.chan : 0;
    const shake = comfort.still ? 0 : strain * Math.sin(this.age * 55);
    root.position.set(e.x, e.y - sink * 3.15 + .19 * (1 - smooth(0, .23, this.age)), e.z);
    root.rotation.y = this.yaw + .009 * shake;
    latch.position.y = -k.latch;
    a.rotation.z = b.rotation.z = -k.lid - .017 * shake;
    item.visible = reveal && t > RISE;
    coins.visible = !comfort.still && reveal && t > RISE + .35 && t < PAY;
    if (!item.visible) return;
    this.to.copy(this.game.player.pos).y += 1.22;
    root.worldToLocal(this.to);
    // Decorative only. All scrip is credited once, at the catch.
    if (coins.visible) {
      const o = this.coin;
      for (let i = 0; i < coins.count; i++) {
        const u = clamp01((t - RISE - .35 - i * .026) / .80);
        const angle = TAU * i / coins.count + u * .84;
        const r = Math.sin(u * Math.PI) * 1.18;
        o.position.set(r * Math.cos(angle), 1.83 + r * 1.18, r * Math.sin(angle));
        o.position.lerp(this.to, smooth(.44, 1, u));
        o.rotation.set(u * 9 + i, angle, .64);
        o.scale.setScalar(Math.max(.001, Math.min(1, 7 * u, 5 * (1 - u))));
        o.updateMatrix();
        coins.setMatrixAt(i, o.matrix);
      }
      coins.instanceMatrix.needsUpdate = true;
    }
    item.position.set(0, 1.57 + k.lift * 1.94 + .06 * Math.sin(t * 7), 0);
    if (k.collect) {
      item.position.lerp(this.to, k.collect);
      item.position.y += .58 * Math.sin(k.collect * Math.PI);
    }
    const spin = comfort.still ? 0 : (1 - k.lift) * TAU + .48 * Math.sin(t * 4);
    item.rotation.set(e.variant === 'gold' ? 1.05 : .23, Math.atan2(this.game.camera.position.x - e.x, this.game.camera.position.z - e.z) - this.yaw + spin, .1, 'YXZ');
    item.scale.setScalar((1 + k.lift * 1.85) * (1 - k.collect * .91));
  }
}
