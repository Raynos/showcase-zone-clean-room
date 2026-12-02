/**
 * Cheap cloth strip (scarf tail, cape): a verlet chain simulated in world space and skinned
 * into a two-faced ribbon mesh that lives in the owner's local space.
 */
import * as THREE from 'three';
import { GU } from '../../gfx/material';
import { T } from '../../gfx/textures';

export interface RibbonSpec {
  /** number of segments */
  n: number;
  segLen: number;
  /** half-width at the anchor and at the free end */
  w0: number; w1: number;
  color: number;
  /** colour of the stripes near the free end (0 = none) */
  stripe?: number;
  /** anchor in chest-joint space */
  anchor: [number, number, number];
  /** 0 = limp scarf, 1 = heavy cape that mostly hangs */
  heavy?: number;
  /** how strongly the first segments keep the rest direction */
  stiff?: number;
  phase?: number;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3(), _n = new THREE.Vector3();
const _pin = new THREE.Vector3(), _hip = new THREE.Vector3(), _chest = new THREE.Vector3();
const _seg = new THREE.Vector3(), _d = new THREE.Vector3();

export class Ribbon {
  mesh: THREE.Mesh;
  private p: THREE.Vector3[] = [];
  private q: THREE.Vector3[] = [];
  private loc: THREE.Vector3[] = [];
  private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute;
  private started = false;
  private previousStep = 0;
  private lastAnchor = new THREE.Vector3();
  private lastHip = new THREE.Vector3();
  private lastChest = new THREE.Vector3();
  private vel = new THREE.Vector3();

  constructor(public spec: RibbonSpec, mat: THREE.Material) {
    const n = spec.n, rings = n + 1;
    for (let i = 0; i < rings; i++) { this.p.push(new THREE.Vector3()); this.q.push(new THREE.Vector3()); this.loc.push(new THREE.Vector3()); }
    const g = new THREE.BufferGeometry();
    const vc = rings * 10;
    const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), col = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
    const lay = new Float32Array(vc).fill(T.CANVAS), emi = new Float32Array(vc);
    const c = new THREE.Color(spec.color), cs = new THREE.Color(spec.stripe || spec.color);
    const idx: number[] = [];
    for (let i = 0; i < rings; i++) {
      const u = i / n;
      // The woven selvedge darkens at the hem.
      const striped = !!spec.stripe && i === n;
      const k = 0.82 + 0.18 * u;
      for (let j = 0; j < 10; j++) {
        const o = i * 10 + j, cc = striped ? cs : c, back = j >= 5 ? 0.83 : 1;
        col[o * 3] = cc.r * k * back; col[o * 3 + 1] = cc.g * k * back; col[o * 3 + 2] = cc.b * k * back;
        uv[o * 2] = (j % 5) * 0.056; uv[o * 2 + 1] = u * n * spec.segLen * 4;
      }
      if (i < n) {
        for (let j = 0; j < 4; j++) {
          const a = i * 10 + j, b = a + 10;
          idx.push(a, a + 1, b + 1, a, b + 1, b);
          idx.push(a + 5, b + 6, a + 6, a + 5, b + 5, b + 6);
        }
      }
    }
    this.pos = new THREE.BufferAttribute(pos, 3); this.pos.setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(nor, 3); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aLayer', new THREE.BufferAttribute(lay, 1)); g.setAttribute('aEmit', new THREE.BufferAttribute(emi, 1));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
  }

  /**
   * @param anchor world-space attachment point
   * @param side   world-space unit vector across the cloth at the anchor
   * @param back   world-space unit rest direction (away from the body)
   * @param c0,c1  body collision capsule (world), radius r
   * @param inv    world -> mesh-parent matrix
   */
  update(dt: number, time: number, anchor: THREE.Vector3, side: THREE.Vector3, back: THREE.Vector3, c0: THREE.Vector3, c1: THREE.Vector3, r: number, floorY: number, inv: THREE.Matrix4, scale: number) {
    const s = this.spec, n = s.n, L = s.segLen * scale, heavy = s.heavy ?? 0, ph = s.phase ?? 0;
    const p = this.p, q = this.q;
    if (!this.started || anchor.distanceToSquared(this.lastAnchor) > 9) {
      this.lastAnchor.copy(anchor);
      this.previousStep = 0;
      this.lastHip.copy(c0); this.lastChest.copy(c1);
      this.started = true;
      for (let i = 0; i <= n; i++) { p[i].copy(anchor).addScaledVector(back, L * i * 0.5); p[i].y -= L * i * 0.8; q[i].copy(p[i]); }
      this.vel.set(0, 0, 0);
    } else if (dt > 1e-5) {
      _a.copy(anchor).sub(this.lastAnchor).divideScalar(dt);
      this.vel.lerp(_a, 1 - Math.exp(-26 * dt));
    } else {
      // A paused pose can still be repositioned by the editor or review camera.
      _a.subVectors(anchor, this.lastAnchor);
      for (let i = 0; i <= n; i++) { p[i].add(_a); q[i].add(_a); }
    }
    const sp = Math.min(14, this.vel.length());
    const elapsed = Math.min(Math.max(dt, 0), .1);
    const steps = Math.ceil(elapsed * 120);
    const h = steps ? elapsed / steps : 0;
    const wind = GU.uWind.value as THREE.Vector4;
    const wx = wind ? wind.x * (wind.z ?? 1) : 0, wz = wind ? wind.y * (wind.z ?? 1) : 0;
    // A broad piece of cloth takes a higher load in a gust. Cap the
    // pressure for severe weather, so the tip can still settle under gravity.
    const speed = Math.hypot(wx, wz);
    const windPressure = Math.min(speed * speed, 4.84) * (3.4 + 6.4 * (1 - heavy)) / Math.max(speed, 1e-5);
    const drag = 3.2 + 1.8 * heavy;
    const comp = drag - (1.25 - .35 * heavy);
    const stiff = 1 - Math.pow(1 - (s.stiff ?? .25), h * 60);
    for (let st = 0; st < steps; st++) {
      const fraction = (st+1)/steps;
      _pin.lerpVectors(this.lastAnchor,anchor,fraction);
      _hip.lerpVectors(this.lastHip,c0,fraction);
      _chest.lerpVectors(this.lastChest,c1,fraction);
      _seg.subVectors(_chest,_hip);
      const capsuleLenSq = Math.max(1e-8,_seg.lengthSq());
      const now = time - elapsed + (st + 1) * h;
      // Verlet stores displacement over the preceding substep. Convert it to
      // the new duration before damping, including across variable frame times.
      const damp = this.previousStep ? h / this.previousStep * Math.exp(-h * drag) : 0;
      this.previousStep = h;
      p[0].copy(_pin);
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        _a.copy(p[i]).sub(q[i]).multiplyScalar(damp);
        q[i].copy(p[i]);
        // gravity, breeze, and speed-driven flutter
        const fl = (0.35 + sp * 0.75) * (1 - .7 * heavy) * (0.25 + 0.75 * u);
        const f1 = Math.sin(now * (9 + sp * 0.5) - i * 1.25 + ph), f2 = Math.sin(now * (6.3 + sp * 0.35) - i * 0.9 + ph * 2.1 + 1.7);
        const gust = .74 + .22 * Math.sin(now * .9 + ph - u * .85) + .10 * Math.sin(now * 1.71 + anchor.x * .08 + anchor.z * .07);
        _b.set(wx * windPressure * gust, -9.8 * (.82 + .33 * heavy), wz * windPressure * gust);
        _b.addScaledVector(side, f1 * fl * 6.5).y += f2 * fl * 4;
        _b.x += this.vel.x * comp; _b.z += this.vel.z * comp;
        p[i].add(_a).addScaledVector(_b, h * h);
      }
      for (let it = 0; it < 5; it++) {
        // keep the root of the cloth pointing away from the body
        if (stiff > 0) { _b.copy(_pin).addScaledVector(back, L); p[1].lerp(_b, stiff); if (n > 2) { _b.copy(_pin).addScaledVector(back, L * 2); _b.y -= L * 0.4; p[2].lerp(_b, stiff * 0.3); } }
        for (let i = 1; i <= n; i++) {
          _d.copy(p[i]).sub(p[i - 1]);
          const d = _d.length() || 1e-5;
          const correction = (L - d) / d * (i === 1 ? 1 : .5);
          p[i].addScaledVector(_d, correction);
          if (i > 1) p[i-1].addScaledVector(_d, -correction);
          // body capsule
          const t = Math.max(0, Math.min(1, _d.copy(p[i]).sub(_hip).dot(_seg) / capsuleLenSq));
          _c.copy(_hip).addScaledVector(_seg, t);
          _d.copy(p[i]).sub(_c);
          const dd = _d.length();
          if (dd < r && dd > 1e-5) p[i].addScaledVector(_d, (r - dd) / dd);
          if (p[i].y < floorY + 0.02) p[i].y = floorY + 0.02;
        }
      }
    }
    this.lastAnchor.copy(anchor);
    this.lastHip.copy(c0); this.lastChest.copy(c1);
    // skin
    const loc = this.loc;
    for (let i = 0; i <= n; i++) loc[i].copy(p[i]).applyMatrix4(inv);
    _w.copy(side).transformDirection(inv);
    const P = this.pos.array as Float32Array, N = this.nor.array as Float32Array;
    const is = 1 / scale;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      _t.copy(loc[Math.min(n, i + 1)]).sub(loc[Math.max(0, i - 1)]).normalize();
      _b.copy(_w).addScaledVector(_t, -_w.dot(_t));
      if (_b.lengthSq() < 1e-4) _b.set(1, 0, 0);
      _b.normalize();
      // a little twist toward the tail so it catches light
      const tw = Math.sin(time * 4.2 + i * 0.8 + ph) * 0.55 * u * (1 - .75 * heavy);
      _n.crossVectors(_b, _t).normalize();
      _b.multiplyScalar(Math.cos(tw)).addScaledVector(_n, Math.sin(tw));
      _n.crossVectors(_b, _t).normalize();
      const hw = (s.w0 + (s.w1 - s.w0) * Math.sqrt(u)) * scale * is;
      // A shallow bias fold runs down the cloth. The hem moves furthest in the breeze.
      const c = loc[i], phase = 0.52 * i + 0.26 * Math.sin(time * 2.1 + u * 3 + ph);
      for (let j = 0; j < 10; j++) {
        const v = (j % 5) / 2 - 1, top = j < 5 ? 1 : -1;
        const angle = 2.7 * v + phase;
        const depth = hw * 0.23 * Math.sin(angle) + 0.002 * top;
        const o = (i * 10 + j) * 3;
        P[o] = c.x + _b.x * hw * v + _n.x * depth;
        P[o+1] = c.y + _b.y * hw * v + _n.y * depth;
        P[o+2] = c.z + _b.z * hw * v + _n.z * depth;
        _a.copy(_n).addScaledVector(_b,-0.621 * Math.cos(angle)).normalize().multiplyScalar(top);
        N[o] = _a.x; N[o+1] = _a.y; N[o+2] = _a.z;
      }
    }
    this.pos.needsUpdate = true; this.nor.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); }
}
