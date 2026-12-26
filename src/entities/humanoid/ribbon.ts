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
  /** A gathered neckcloth opens out below its knot and ends in an oblique, worn hem. */
  gathered?: boolean;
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

export const ROOK_NECKCLOTH = {
  n: 14, segLen: .070, w0: .0226, w1: .141, gathered: true,
  anchor: [.081,.235,-.146], heavy: .50, stiff: .20,
} satisfies Omit<RibbonSpec, 'color'>;

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3(), _n = new THREE.Vector3();
const _frameSide = new THREE.Vector3(), _frameTangent = new THREE.Vector3(), _turn = new THREE.Quaternion();
const _guard = new THREE.Vector3();
const _exit = new THREE.Vector3(), _up = new THREE.Vector3();
const _basis = new THREE.Matrix4(), _rotation = new THREE.Quaternion();
const _carry = new THREE.Vector3(), _shift = new THREE.Vector3();
const _pin = new THREE.Vector3(), _hip = new THREE.Vector3(), _chest = new THREE.Vector3();
const _across = new THREE.Vector3();
const _seg = new THREE.Vector3(), _d = new THREE.Vector3();
const _inBlade = new THREE.Vector3(), _surface = new THREE.Vector3();
const _worldToBlade = new THREE.Matrix4(), _bodyToBlade = new THREE.Matrix4(), _bladeToBody = new THREE.Matrix4();

// The stowed sword's local negative X faces away from the coat. Let the
// gathered cloth drape over that face and fall away at either edge.
interface CarriedSword { object: THREE.Object3D; base: THREE.Object3D; tip: THREE.Object3D }
function drapeOverBlade(point: THREE.Vector3, toBlade: THREE.Matrix4, fromBlade: THREE.Matrix4, sword: CarriedSword) {
  _inBlade.copy(point).applyMatrix4(toBlade);
  const { x, y, z } = _inBlade, tip = sword.tip.position, base = sword.base.position;
  if (x <= -.039 || y < .015 || y > tip.y+.07) return;
  const t = THREE.MathUtils.clamp((y - base.y) / (tip.y - base.y), 0, 1);
  const offset = Math.abs(z - THREE.MathUtils.lerp(base.z, tip.z, t));
  const width = y < base.y ? .109 : .080 - .022*t;
  const across = 1 - THREE.MathUtils.smoothstep(offset, width, width+.092);
  const length = THREE.MathUtils.smoothstep(y, .015, .065) * (1 - THREE.MathUtils.smoothstep(y, tip.y, tip.y+.07));
  if (across * length === 0) return;
  _inBlade.x -= (.039+x)*across*length;
  point.copy(_inBlade).applyMatrix4(fromBlade);
}

// The same capsule is used in world space for the spine and in body space
// for the pleats. A wide fold can bury an edge even when its centre is clear.
function clearTorso(point: THREE.Vector3, lenSq: number, radius: number, floor = -Infinity) {
  _d.subVectors(point, _hip);
  _d.addScaledVector(_seg, -THREE.MathUtils.clamp(_d.dot(_seg) / lenSq, 0, 1));
  const d2 = _d.lengthSq();
  if (d2 >= radius * radius || d2 < 1e-10) return;
  const push = radius / Math.sqrt(d2) - 1;
  if (point.y + push * _d.y >= floor) {
    point.addScaledVector(_d, push);
  } else {
    // Pinned between a rolling shoulder and the floor, slide out sideways.
    // This direction is horizontal and perpendicular to the capsule axis.
    const k = _d.dot(_across);
    point.addScaledVector(_across, (k < 0 ? -1 : 1) * Math.sqrt(k*k + radius*radius - d2) - k);
  }
}

export class Ribbon {
  mesh: THREE.Mesh;
  private readonly columns: number;
  private p: THREE.Vector3[] = [];
  private q: THREE.Vector3[] = [];
  private loc: THREE.Vector3[] = [];
  private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute;
  private started = false;
  private previousStep = 0;
  private lastAnchor = new THREE.Vector3();
  private lastHip = new THREE.Vector3();
  private lastChest = new THREE.Vector3();
  private readonly orientation = new THREE.Quaternion();
  private travel = 0;
  private vel = new THREE.Vector3();

  constructor(public spec: RibbonSpec, mat: THREE.Material) {
    const n = spec.n, rings = n + 1;
    for (let i = 0; i < rings; i++) { this.p.push(new THREE.Vector3()); this.q.push(new THREE.Vector3()); this.loc.push(new THREE.Vector3()); }
    const g = new THREE.BufferGeometry();
    const columns = this.columns = spec.gathered ? 13 : 5, stride = columns * 2;
    const vc = rings * stride;
    const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), col = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
    const lay = new Float32Array(vc).fill(T.CANVAS), emi = new Float32Array(vc);
    const c = new THREE.Color(spec.color), cs = new THREE.Color(spec.stripe || spec.color);
    // Undyed weft shows through the madder-coloured face of the neckcloth.
    if (spec.gathered) {
      const weft = new THREE.Color(0xc8a58b);
      c.lerp(weft, .11);
      cs.lerp(weft, .14);
    }
    const trim = new THREE.Color(0xc08d55);
    const cutPattern = spec.gathered ? new Float32Array(vc * 2) : null;
    const idx: number[] = [];
    for (let i = 0; i < rings; i++) {
      const u = i / n;
      // The woven selvedge darkens at the hem.
      const striped = !!spec.stripe && i === n;
      const k = 0.82 + 0.18 * u;
      for (let j = 0; j < stride; j++) {
        const o = i * stride + j, cross = (j % columns) / (columns - 1);
        const edge = spec.gathered && (cross === 0 || cross === 1);
        const hem = spec.gathered && i === n-1;
        const cc = hem || edge ? trim : striped ? cs : c, back = j >= columns ? .81 : 1;
        const dye = spec.gathered ? .94 + .10*Math.sin(14*cross+u*1.6) : 1;
        const tone = k * back * dye * (edge ? .63 : hem ? .79 : 1);
        col[o * 3] = cc.r * tone; col[o * 3 + 1] = cc.g * tone; col[o * 3 + 2] = cc.b * tone;
        if (cutPattern) { cutPattern[o*2] = cross; cutPattern[o*2+1] = 1-u; }
        uv[o * 2] = cross * (spec.gathered ? spec.w1 * 8 : .224);
        uv[o * 2 + 1] = u * n * spec.segLen * 4;
      }
      if (i < n) {
        for (let j = 0; j < columns-1; j++) {
          const a = i * stride + j, b = a + stride;
          idx.push(a, a + 1, b + 1, a, b + 1, b);
          idx.push(a + columns, b + columns + 1, a + columns + 1, a + columns, b + columns, b + columns + 1);
        }
      }
    }
    this.pos = new THREE.BufferAttribute(pos, 3); this.pos.setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(nor, 3); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aLayer', new THREE.BufferAttribute(lay, 1)); g.setAttribute('aEmit', new THREE.BufferAttribute(emi, 1));
    if (cutPattern) g.setAttribute('uv1', new THREE.BufferAttribute(cutPattern, 2));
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
  update(dt: number, time: number, anchor: THREE.Vector3, side: THREE.Vector3, back: THREE.Vector3, c0: THREE.Vector3, c1: THREE.Vector3, r: number, floorY: number, inv: THREE.Matrix4, scale: number, sword?: CarriedSword, riding = false) {
    const s = this.spec, n = s.n, L = s.segLen * scale, heavy = s.heavy ?? 0, ph = s.phase ?? 0;
    const p = this.p, q = this.q;
    if (sword) {
      _worldToBlade.copy(sword.object.matrixWorld).invert();
      _bladeToBody.multiplyMatrices(inv,sword.object.matrixWorld);
      _bodyToBlade.copy(_bladeToBody).invert();
    }
    const elapsed = Math.min(Math.max(dt, 0), .1);
    // Round off tiny clock errors before choosing between two and three substeps at 60 Hz.
    const steps = Math.ceil(elapsed * 120 - (s.gathered ? 1e-8 : 0));
    const h = steps ? elapsed / steps : 0;
    let upright = 0;
    _exit.copy(back);
    if (s.gathered) {
      _up.crossVectors(side, back);
      _rotation.setFromRotationMatrix(_basis.makeBasis(side, _up, _d.copy(back).negate()));
      // The binding opens down over the outside shoulder. Let it rotate freely
      // with a tumbling chest instead of fighting the ground as the wearer rolls.
      upright = THREE.MathUtils.smoothstep(_up.y, .4, .68);
      // On a roll the back can be pressed flush with the floor. Let the
      // cloth slip around the free shoulder rather than into the ground.
      _guard.lerpVectors(side, back, THREE.MathUtils.smoothstep(_up.y, .25, .92)).normalize();
      _exit.copy(_guard).addScaledVector(side, .28);
      _exit.y -= upright * (Math.max(0, back.y) + .44);
      _exit.normalize();
    }
    // Moving onto a saddle or through a cut can relocate the knot by a cloth
    // length in one tick. Allow continuous high speed motion at lower frame rates.
    const resetDistance = s.gathered && steps ? Math.max(.8, elapsed * 34) * scale : 3;
    if (!this.started || anchor.distanceToSquared(this.lastAnchor) > resetDistance * resetDistance) {
      if (s.gathered) this.orientation.copy(_rotation);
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
    const fast = THREE.MathUtils.smoothstep(sp, 7, 14);
    if (s.gathered) {
      // Carry part of a turn with the yoke. Rotate both Verlet samples together
      // so a sudden pivot doesn't launch the hem through the wearer.
      _turn.copy(this.orientation).invert().premultiply(_rotation);
      this.orientation.copy(_rotation);
      _rotation.identity().slerp(_turn, steps ? .30 + .15 * upright : 1);
      for (let i = 1; i <= n; i++) {
        p[i].sub(this.lastAnchor).applyQuaternion(_rotation).add(this.lastAnchor);
        q[i].sub(this.lastAnchor).applyQuaternion(_rotation).add(this.lastAnchor);
      }
      // Integrate only the residual motion in the moving frame. The yoke
      // carries the vertical bounce, but the hem still lags on starts and stops.
      _carry.subVectors(anchor, this.lastAnchor).multiplyScalar(steps ? 1 / steps : 0);
      const carry = .54 + (riding ? .14 : .35) * fast;
      _carry.x *= carry; _carry.z *= carry; _carry.y *= .48 + .40 * upright;
    }
    const wind = GU.uWind.value as THREE.Vector4;
    const wx = wind ? wind.x * (wind.z ?? 1) : 0, wz = wind ? wind.y * (wind.z ?? 1) : 0;
    // A broad piece of cloth takes a higher load in a gust. Cap the
    // pressure for severe weather, so the tip can still settle under gravity.
    const speed = Math.hypot(wx, wz);
    const windPressure = Math.min(speed * speed, 4.84) * (3.4 + 6.4 * (1 - heavy)) / Math.max(speed, 1e-5);
    // Strong drag damps motion relative to the binding. Reduce the carrier's
    // wind shadow as the scarf streams away from the coat at running speed.
    const drag = s.gathered ? 5.6 : 3.2 + 1.8 * heavy;
    const shelter = riding ? 0 : s.gathered ? 1.12 * (1 - fast) : drag - (1.25 - .35 * heavy);
    const gravity = riding ? (s.gathered ? 17 : 22) : 9.8;
    const rideSpeed = riding && !s.gathered ? Math.hypot(this.vel.x, this.vel.z) : 0;
    const slipstream = THREE.MathUtils.smoothstep(rideSpeed,4,11);
    const trailX = -this.vel.x/Math.max(rideSpeed,.1), trailZ = -this.vel.z/Math.max(rideSpeed,.1);
    const bend = s.gathered ? 1 - Math.exp(-5.5 * h) : 0;
    const maxTravel = 6 * scale * h;
    const stiff = 1 - Math.pow(1 - (s.stiff ?? .25), h * 60);
    for (let st = 0; st < steps; st++) {
      const fraction = (st+1)/steps;
      _pin.lerpVectors(this.lastAnchor,anchor,fraction);
      // Sample the stowed blade at the same translation as the substep's pin.
      if (sword) _shift.subVectors(anchor, _pin);
      _hip.lerpVectors(this.lastHip,c0,fraction);
      _chest.lerpVectors(this.lastChest,c1,fraction);
      _seg.subVectors(_chest,_hip);
      const capsuleLenSq = Math.max(1e-8,_seg.lengthSq());
      const now = time - elapsed + (st + 1) * h;
      // Verlet stores displacement over the preceding substep. Convert it to
      // the new duration before damping, including across variable frame times.
      const damp = this.previousStep ? h / this.previousStep * Math.exp(-h * drag) : 0;
      // Integrating speed avoids a phase jump on every speed change late in a session.
      if (s.gathered) this.travel += sp * h;
      const travel = s.gathered ? this.travel : now * sp;
      this.previousStep = h;
      p[0].copy(_pin);
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        _a.copy(p[i]).sub(q[i]).multiplyScalar(damp);
        if (s.gathered) {
          // Bound the velocity left behind by a deep contact correction.
          if (_a.lengthSq() > maxTravel * maxTravel) _a.multiplyScalar(maxTravel / _a.length());
          p[i].add(_carry);
        }
        q[i].copy(p[i]);
        // gravity, breeze, and speed-driven flutter
        const fl = (0.35 + sp * 0.75) * (1 - .7 * heavy) * (0.25 + 0.75 * u);
        const f1 = Math.sin(now * 9 + travel * .5 - i * 1.25 + ph), f2 = Math.sin(now * 6.3 + travel * .35 - i * .9 + ph * 2.1 + 1.7);
        const gust = .74 + .22 * Math.sin(now * .9 + ph - u * .85) + .10 * Math.sin(now * 1.71 + anchor.x * .08 + anchor.z * .07);
        _b.set(wx * windPressure * gust, -gravity * (.82 + .33 * heavy), wz * windPressure * gust);
        _b.addScaledVector(side, f1 * fl * (s.gathered ? 3 : 6.5)).y += f2 * fl * (s.gathered ? 1.65 : 4);
        _b.x += this.vel.x * shelter; _b.z += this.vel.z * shelter;
        if (riding && !s.gathered) _b.y += this.vel.y * drag;
        p[i].add(_a).addScaledVector(_b, h * h);
      }
      for (let it = 0; it < 5; it++) {
        // keep the root of the cloth pointing away from the body
        if (stiff > 0) {
          _b.copy(_pin).addScaledVector(_exit, L);
          p[1].lerp(_b, stiff);
          if (n > 2) {
            _b.copy(_pin).addScaledVector(_exit, L * 2);
            _b.y -= L * .4;
            p[2].lerp(_b, stiff * .3);
          }
        }
        for (let i = 1; i <= n; i++) {
          _d.copy(p[i]).sub(p[i - 1]);
          const d = _d.length() || 1e-5;
          const correction = (L - d) / d * (i === 1 ? 1 : .5);
          p[i].addScaledVector(_d, correction);
          if (i > 1) p[i-1].addScaledVector(_d, -correction);
          if (bend && i > 2) {
            // A little bending resistance keeps sharp kinks out of the broad folds.
            _d.lerpVectors(p[i-2], p[i], .5);
            p[i-1].lerp(_d, bend);
          }
          clearTorso(p[i], capsuleLenSq, r);
          // Ungathered strips retain their looser slipstream response.
          if (slipstream > 0 && i > 1) {
            const lift = p[i].y - _pin.y - (.065 + .095*i/n)*scale;
            if (lift > 0) {
              const blown = lift*slipstream*.62;
              p[i].x += trailX*blown*.65; p[i].z += trailZ*blown*.65; p[i].y -= blown;
            }
          }
          if (s.gathered) {
            // The knot sits above the torso capsule. As the scarf swings over
            // the outside shoulder, give the offhand room to swing under it.
            // Release that extra clearance below the elbow.
            _d.subVectors(p[i], _pin);
            const shoulder = THREE.MathUtils.smoothstep(_d.dot(side) / scale, -.09, .115);
            const wrap = .12 * upright * shoulder * (1 - THREE.MathUtils.smoothstep(i / n, .4, .72));
            const push = Math.min(i * .06, .105 + wrap) * scale - _d.dot(_guard);
            if (push > 0) p[i].addScaledVector(_guard, push);
            // Limit lift progressively down the spine. A chase view can lose
            // the whole head to a trailing hem that never touches the hair.
            const excess = p[i].y - _pin.y + (.26 * i/n) * scale;
            if (excess > 0) p[i].y -= Math.min(excess * .65, h * 2.8 * scale) * upright;
          }
          if (sword && i > 1) {
            p[i].add(_shift);
            drapeOverBlade(p[i],_worldToBlade,sword.object.matrixWorld,sword);
            p[i].sub(_shift);
          }
          if (p[i].y < floorY + .02) {
            // An inverted pin may itself be under the floor.
            p[i].y = s.gathered ? Math.min(_pin.y + i * L * .75, floorY + .02) : floorY + .02;
          }
        }
      }
      if (s.gathered) {
        // A final outward pass bounds accumulated stretch during a whip turn.
        const limit = L * 1.045;
        for (let i = 1; i <= n; i++) {
          _d.subVectors(p[i], p[i-1]);
          if (_d.lengthSq() > limit * limit) p[i].copy(p[i-1]).addScaledVector(_d, limit / _d.length());
        }
      }
    }
    this.lastAnchor.copy(anchor);
    this.lastHip.copy(c0); this.lastChest.copy(c1);
    // skin
    const loc = this.loc;
    for (let i = 0; i <= n; i++) loc[i].copy(p[i]).applyMatrix4(inv);
    _w.copy(side).transformDirection(inv);
    if (s.gathered) {
      _hip.copy(c0).applyMatrix4(inv);
      _chest.copy(c1).applyMatrix4(inv);
      _seg.subVectors(_chest, _hip);
      _across.set(_seg.z, 0, -_seg.x).normalize();
      if (_across.lengthSq() === 0) _across.set(1, 0, 0);
    }
    const bodyLenSq = Math.max(1e-8,_seg.lengthSq()), radius = r / scale;
    const floor = (floorY + .006 - anchor.y) / scale + loc[0].y;
    const flow = THREE.MathUtils.smoothstep(sp + Math.min(speed, 2.2) * (1 + (wind?.w ?? 0)), 1, 10);
    const P = this.pos.array as Float32Array, N = this.nor.array as Float32Array;
    const columns = this.columns, stride = columns * 2;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      _t.copy(loc[Math.min(n, i + 1)]).sub(loc[Math.max(0, i - 1)]).normalize();
      // Transport one material frame from the binding to the hem. Continually
      // projecting the shoulder axis folds the sheet inside out in a crosswind.
      if (s.gathered && i > 0) {
        _turn.setFromUnitVectors(_frameTangent,_t);
        _b.copy(_frameSide).applyQuaternion(_turn).normalize();
      } else {
        _b.copy(_w).addScaledVector(_t,-_w.dot(_t));
        if (_b.lengthSq() < 1e-4) {
          _b.set(0,0,1);
          if (Math.abs(_t.z) > .9) _b.set(0,1,0);
          _b.addScaledVector(_t,-_b.dot(_t));
        }
        _b.normalize();
      }
      _frameSide.copy(_b); _frameTangent.copy(_t);
      // The loose hem takes a small travelling ripple, dying out at the binding.
      const ripple = s.gathered ? flow*u*u*Math.sin(time*4 + this.travel*1.2 - 8*u + ph) : 0;
      const tw = s.gathered ? .24*u*Math.sin(time*2.4 + 3*u + ph) + .12*ripple
        : Math.sin(time * 4.2 + i * .8 + ph) * .55 * u * (1 - .75 * heavy);
      _n.crossVectors(_b, _t).normalize();
      _b.multiplyScalar(Math.cos(tw)).addScaledVector(_n, Math.sin(tw));
      _n.crossVectors(_b, _t).normalize();
      // Spread the gather over four rings so the first folds clear the neck.
      const unfold = THREE.MathUtils.smoothstep(u, 0, .28);
      const cut = THREE.MathUtils.smoothstep(u,.68,1);
      const widthProfile = s.gathered ? unfold*(1-.28*cut) : Math.sqrt(u);
      const hw = s.w0 + (s.w1 - s.w0) * widthProfile;
      // The keeper compresses the fabric. The first free pleats can reach
      // full depth without pulling the selvedges out of the binding.
      const pleat = !s.gathered ? 0 : i === 0 ? .20 : .19 + .10*(1-unfold) - .066*cut;
      // A shallow bias fold runs down the cloth. The hem moves furthest in the breeze.
      const c = loc[i], phase = 0.52 * i + 0.26 * Math.sin(time * 2.1 + u * 3 + ph) + .34*ripple;
      const bias = 1.6*Math.sin(u*3.1) + u*.32*Math.sin(time*1.2+ph);
      for (let j = 0; j < stride; j++) {
        const v = 2*(j % columns)/(columns-1) - 1, top = j < columns ? 1 : -1;
        const angle = 2.7 * v + phase;
        // Tight pleats emerge from the binding. Their amplitude falls as the
        // bias-cut cloth opens, leaving a shallow lengthwise fold in the tail.
        const foldAngle = 7.4*v + bias;
        const depth = hw*(.23*Math.sin(angle)+pleat*Math.sin(foldAngle))+.0018*top;
        const nick = Math.max(0,1-Math.abs(v+.33)*6)*.041 + Math.max(0,1-Math.abs(v-.66)*7)*.019;
        const hem = s.gathered ? -cut*(.043*(v+1)+nick) : 0;
        const o = (i * stride + j) * 3;
        P[o] = c.x + _b.x*hw*v + _n.x*depth + _t.x*hem;
        P[o+1] = c.y + _b.y*hw*v + _n.y*depth + _t.y*hem;
        P[o+2] = c.z + _b.z*hw*v + _n.z*depth + _t.z*hem;
        if (s.gathered) {
          if (i > 0) {
            _surface.fromArray(P, o);
            if (_surface.y < floor) _surface.y = floor;
            clearTorso(_surface, bodyLenSq, radius, floor);
            if (sword) drapeOverBlade(_surface, _bodyToBlade, _bladeToBody, sword);
            _surface.toArray(P, o);
          }
          continue;
        }
        const slope = .621*Math.cos(angle) + pleat*7.4*Math.cos(foldAngle);
        _a.copy(_n).addScaledVector(_b,-slope).normalize().multiplyScalar(top);
        N[o] = _a.x; N[o+1] = _a.y; N[o+2] = _a.z;
      }
    }
    if (s.gathered) {
      // Differentiate the deformed grid once, after contact. The two faces
      // have separate positions and the derivatives stop at each selvedge.
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j < stride; j++) {
          const v = (i*stride+j)*3, col = j%columns;
          const left = col ? v-3 : v, right = col < columns-1 ? v+3 : v;
          const above = i ? v-3*stride : v, below = i < n ? v+3*stride : v;
          _a.set(P[right]-P[left], P[right+1]-P[left+1], P[right+2]-P[left+2]);
          _c.set(P[below]-P[above], P[below+1]-P[above+1], P[below+2]-P[above+2]);
          _a.cross(_c).normalize().multiplyScalar(j < columns ? 1 : -1).toArray(N,v);
        }
      }
    }
    this.pos.needsUpdate = true; this.nor.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); }
}
