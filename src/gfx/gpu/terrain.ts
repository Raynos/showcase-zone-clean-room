import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { T } from '../textures';
import { HALF } from '../../world/layout';
import { GAUGE, SHOES_PER_CYCLE, STORIES, STORY_U, TM, TRACK_R } from '../../world/stories';
import type { Terrain } from '../../world/terrain';
import { albedoAt, normalAt, noiseAt, WU } from './world';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
// (loosely typed: the TSL typings do not follow this much chained vector maths)
const {
  texture, vec2, vec3, vec4, float, positionWorld, normalLocal, cameraPosition, cameraViewMatrix,
  abs, atan, clamp, cos, cross, dFdx, dFdy, dot, fract, fwidth, length, max, min, mix, normalize, sign, sin, smoothstep, sqrt, step,
} = TSL as N;

/**
 * The tyre-track map is three bytes a texel, a format WebGPU does not have: the GPU path reads an
 * RGBA copy, refreshed whenever the story map is flushed (`syncTerrain`).
 */
const trackData = new Uint8Array(TM * TM * 4);
const trackTex = new THREE.DataTexture(trackData, TM, TM, THREE.RGBAFormat);
trackTex.colorSpace = THREE.NoColorSpace; trackTex.wrapS = trackTex.wrapT = THREE.ClampToEdgeWrapping;
trackTex.minFilter = THREE.LinearMipmapLinearFilter; trackTex.magFilter = THREE.LinearFilter; trackTex.generateMipmaps = true;
let trackVersion = -1;
export function syncTerrain() {
  const src = STORIES.trackTex;
  if (src.version === trackVersion) return;
  trackVersion = src.version;
  const d = STORIES.track;
  for (let i = 0, j = 0, n = TM * TM; i < n; i++, j += 3) { trackData[i * 4] = d[j]; trackData[i * 4 + 1] = d[j + 1]; trackData[i * 4 + 2] = d[j + 2]; trackData[i * 4 + 3] = 255; }
  trackTex.needsUpdate = true;
}

/**
 * The terrain material (world/terrain.ts) as nodes: the colour and splat maps, grass, dirt, gravel
 * and sand from the texture arrays on their own rotated grids, ragged edges between them, far
 * re-tiling, biplanar rock with painted beds and the survey basin's strata, leaf litter, the Arc
 * Field's fused glass, ground stories (wear, oil, scorch, tyre ruts with tread) and the normal built
 * from all of them, faceted on near rock. The WebGL shader's branches are weights here: each effect
 * is applied scaled by how much of it there is, which is zero where the branch was skipped.
 * Not here: the scanned cliff exposures (world/escarpment.ts) and the ground contact map and wet
 * soil response of gfx/lighting.ts.
 */
export function terrainNodeMaterial(terrain: Terrain): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const wp: N = positionWorld, xz: N = wp.xz;
  const camD: N = length(wp.sub(cameraPosition));
  const muv: N = xz.add(HALF).div(HALF * 2);
  const A = (at: N, layer: number): N => albedoAt(at, float(layer));
  const Nm = (at: N, layer: number): N => normalAt(at, float(layer));
  const st: N = texture(STORY_U.uStory.value, muv);
  const trackSample = (p: N): N => texture(trackTex, p.add(HALF).div(HALF * 2)).rgb;
  syncTerrain();
  const trackDistance = (r: N): N => sqrt(r.mul(255 / 254)).mul(TRACK_R);

  // ground stories: trodden ground is bare packed earth with the grass's shade gone
  const wearN: N = smoothstep(0.22, 0.55, st.r.add(noiseAt(xz.mul(0.15)).b.sub(0.5).mul(0.4)));
  const sp0: N = texture(terrain.splatMap, muv), cm0: N = texture(terrain.colorMap, muv);
  const sp: N = vec4(max(sp0.r, wearN), sp0.g, sp0.b.mul(float(1).sub(wearN.mul(0.6))), sp0.a);
  const cm: N = vec4(mix(cm0.rgb, cm0.rgb.mul(vec3(0.95, 0.88, 0.8)), wearN.mul(0.6)), cm0.a.mul(float(1).sub(wearN)));
  const wn: N = normalize(normalLocal);
  const slope: N = float(1).sub(wn.y);
  const rockW: N = clamp(max(sp.g, smoothstep(0.24, 0.46, slope)), 0, 1);
  const macro: N = noiseAt(xz.mul(0.011)).r;
  const macro2: N = noiseAt(xz.mul(0.063).add(0.4)).g;
  // each layer has its own scale and heading so no two repeat on the same grid (GLSL mat2 is by columns)
  const uvG: N = vec2(xz.x.mul(0.92).sub(xz.y.mul(0.39)), xz.x.mul(0.39).add(xz.y.mul(0.92))).mul(0.39);
  const uvD: N = vec2(xz.x.mul(0.8).add(xz.y.mul(0.6)), xz.x.mul(-0.6).add(xz.y.mul(0.8))).mul(0.7);
  const uvV: N = vec2(xz.x.mul(0.97).sub(xz.y.mul(0.26)), xz.x.mul(0.26).add(xz.y.mul(0.97))).mul(0.47);
  let gA: N = A(uvG, T.GRASS), dA: N = A(uvD, T.DIRT);
  const vA: N = A(uvV, T.GRAVEL);
  const gN0: N = Nm(uvG, T.GRASS), dN0: N = Nm(uvD, T.DIRT), vN0: N = Nm(uvV, T.GRAVEL);
  // each ground normal back from its tile's rotated grid to world xz (row vector times the matrix)
  const back = (n: N, a: number, b: number, c: number, d: number): N => {
    const v: N = n.xy.sub(0.5);
    return vec4(vec2(v.x.mul(a).add(v.y.mul(b)), v.x.mul(c).add(v.y.mul(d))).add(0.5), n.z, n.w);
  };
  const gN: N = back(gN0, 0.92, 0.39, -0.39, 0.92), dN: N = back(dN0, 0.8, -0.6, 0.6, 0.8), vN: N = back(vN0, 0.97, 0.26, -0.26, 0.97);
  const nA: N = A(uvD.yx.mul(0.9), T.SAND);
  // ragged edges: who wins near a boundary is decided by a mid-scale noise and each layer's own light and dark
  const fray: N = noiseAt(xz.mul(0.19)).gb;
  const edge: N = fray.x.sub(0.5).mul(0.9).add(fray.y.sub(0.5).mul(0.35));
  const dW: N = smoothstep(0.38, 0.62, sp.r.add(edge.add(dA.r.sub(gA.r).mul(0.6)).mul(step(0.02, sp.r)).mul(float(1).sub(smoothstep(0.85, 1, sp.r)))));
  // drifts of small stones lying on bare earth
  const stones: N = smoothstep(0.6, 0.72, noiseAt(xz.mul(0.047).add(0.71)).r.add(vA.r.sub(0.5).mul(0.25)));
  let eA: N = mix(dA, vec4(vA.rgb.mul(1.05), vA.a), stones.mul(0.85));
  const eN: N = mix(dN, vN, stones.mul(0.85));
  // far away the tiles blur to one tone; the same paintings at a tenth the scale keep the fields mottled
  const farK: N = smoothstep(25, 110, camD);
  gA = vec4(mix(gA.rgb, A(uvG.mul(0.13), T.GRASS).rgb.mul(1.04), farK.mul(0.75)), gA.a);
  eA = vec4(mix(eA.rgb, A(uvD.mul(0.11), T.DIRT).rgb, farK.mul(0.75)), eA.a);
  let sA: N = mix(gA, eA, dW), sN: N = mix(gN, eN, dW);
  const vW: N = smoothstep(0.38, 0.62, sp.b.add(edge.add(vA.r.sub(0.5).mul(0.5)).mul(step(0.02, sp.b)).mul(float(1).sub(smoothstep(0.85, 1, sp.b)))));
  sA = mix(sA, vA, vW); sN = mix(sN, vN, vW);
  const nW: N = smoothstep(0.15, 0.35, sp.a.add(edge.mul(0.5).mul(step(0.01, sp.a)).mul(float(1).sub(smoothstep(0.42, 0.5, sp.a)))));
  sA = mix(sA, nA, nW); sN = mix(sN, vec4(0.5, 0.5, sN.b, 1), nW.mul(0.7));
  // rock: biplanar on the steep axis
  const an: N = abs(wn);
  const bx: N = smoothstep(0.35, 0.65, an.x.div(an.x.add(an.z).add(1e-4)));
  const uvX: N = wp.zy.mul(0.09), uvZ: N = wp.xy.mul(0.09);
  let rA: N = mix(A(uvZ, T.ROCK), A(uvX, T.ROCK), bx);
  const rN: N = mix(Nm(uvZ, T.ROCK), Nm(uvX, T.ROCK), bx);
  const rw: N = clamp(rockW.sub(0.5).add(rA.r.sub(0.5).mul(0.6)).mul(3).add(0.5), 0, 1).mul(step(0.01, rockW));
  // painted beds: broad bands of lighter, darker and warmer stone that follow height, gently folded
  const fold: N = macro2.sub(0.5).mul(5).add(macro.sub(0.5).mul(9));
  const bed: N = noiseAt(vec2(wp.y.add(fold).mul(0.021), 0.37)).rg;
  const bedT: N = smoothstep(0.3, 0.7, bed.x);
  const seam: N = float(1).sub(smoothstep(0, 0.035, abs(bed.x.sub(0.5))));
  const topP: N = smoothstep(0.62, 0.8, wn.y);
  let rock: N = rA.rgb.mul(mix(0.86, 1.07, bedT)).mul(mix(vec3(1), vec3(1.14, 0.98, 0.84), smoothstep(0.6, 0.64, bed.y)))
    .mul(float(1).sub(seam.mul(0.16).mul(float(1).sub(topP))));
  rock = mix(rock, rock.mul(vec3(1.13, 1.1, 1.04)).add(0.01), topP);
  // the survey basin: alternating shale and resistant sandstone, its dip mapped in world space
  const survey: N = smoothstep(120, 140, wp.x).mul(smoothstep(80, 101, wp.z)).mul(rw);
  const strike: N = wp.y.add(wp.z.mul(0.048)).add(sin(wp.z.mul(0.064)).mul(1.5)).add(macro2.mul(0.65));
  const cycle: N = fract(strike.div(6.8)), split: N = fract(strike.div(2.25).add(macro.mul(0.16)));
  const cap: N = smoothstep(0.55, 0.62, cycle).mul(float(1).sub(smoothstep(0.91, 0.96, cycle)));
  const shale: N = float(1).sub(smoothstep(0.08, 0.25, cycle));
  const sediment: N = mix(vec3(0.77, 0.77, 0.82), vec3(1.31, 1.18, 1.01), cap).mul(float(1).sub(shale.mul(0.32))).mul(smoothstep(0.03, 0.16, split).mul(0.17).add(0.83));
  rock = rock.mul(mix(vec3(1), sediment, survey));
  rA = vec4(rock, rA.a);

  let alb: N = cm.rgb.mul(mix(sA.rgb.mul(1.25), rA.rgb.mul(1.2), rw));
  alb = alb.mul(macro.mul(0.3).add(0.86).add(macro2.mul(0.1))).mul(mix(1, 0.62, cm.a.mul(float(1).sub(rw))));
  // earth takes its hue from the soil map; exposed loam loses the meadow's green as freight wears through it
  const soilLuma: N = dot(alb, vec3(0.27, 0.56, 0.17));
  alb = mix(alb, mix(vec3(soilLuma), alb, 0.85), dW.mul(float(1).sub(rw)));
  alb = mix(alb, vec3(0.84, 0.65, 0.47).mul(soilLuma), wearN.mul(dW).mul(float(1).sub(rw)).mul(0.74));
  let rough: N = mix(sA.a, rA.a, rw);
  // leaf litter under the crowns: the painted litter tile, keeping only its leaves, thinning to the rim
  {
    const lt: N = A(uvG.mul(0.7), T.LITTER);
    const leafy: N = max(lt.r, lt.g).sub(lt.b.mul(0.5)).add(macro2.sub(0.5).mul(0.2));
    const lm: N = smoothstep(0, 0.08, leafy.sub(mix(0.8, 0.22, st.a))).mul(float(1).sub(rw)).mul(step(0.02, st.a));
    alb = mix(alb, lt.rgb.mul(1.1), lm); rough = mix(rough, 0.85, lm);
  }
  // the Arc Field: sand the coils have fused to slate glass, cracked in plates, veined by strikes
  let snXY: N = sN.xy;
  {
    const glass: N = smoothstep(0.6, 0.9, sp.a).mul(float(1).sub(rw));
    const ripple: N = A(uvD.yx.mul(0.45), T.SAND).r;
    const c1: N = noiseAt(xz.mul(0.043).add(0.2)).rg, c2: N = noiseAt(wp.zx.mul(0.071).add(0.7)).gb;
    const crack: N = float(1).sub(smoothstep(0.005, 0.017, min(abs(c1.x.sub(0.5)), abs(c2.x.sub(0.5))))).mul(float(1).sub(smoothstep(28, 60, camD)));
    const plate: N = mix(0.84, 1.16, step(0.5, c1.x)).mul(mix(0.92, 1.08, step(0.5, c2.x)));
    const drift: N = smoothstep(0.45, 0.51, macro2.mul(0.75).add(macro.mul(0.45)).sub(0.12).add(c1.y.sub(0.5).mul(0.1)));
    const vq: N = noiseAt(xz.mul(0.019).add(0.61)).b.add(c2.y.sub(0.5).mul(0.04));
    const vein: N = float(1).sub(smoothstep(0.005, 0.02, abs(vq.sub(0.5)))).mul(smoothstep(0.3, 0.5, macro));
    let ga: N = mix(vec3(0.125, 0.17, 0.225), vec3(0.045, 0.05, 0.065), drift.mul(0.9)).mul(ripple.mul(0.6).add(0.7)).mul(plate);
    ga = ga.mul(float(1).sub(crack.mul(0.6)));
    ga = mix(ga, vec3(0.36, 0.49, 0.51), vein.mul(0.62));
    const fused: N = smoothstep(0.51, 0.67, macro2.mul(0.64).add(c1.y.mul(0.36)));
    const ballast: N = vA.rgb.mul(vec3(0.24, 0.225, 0.19)).mul(macro.mul(0.5).add(0.69));
    ga = mix(ballast, ga.mul(vec3(0.76, 0.83, 0.81)), fused);
    alb = mix(alb, ga, glass);
    rough = mix(rough, mix(0.92, mix(0.38, 0.76, crack), fused), glass);
    snXY = mix(snXY, vN.xy, glass.mul(float(1).sub(fused)));
  }
  // ground stories (world/stories.ts `storyGround`): oil, scorch, tyre ruts
  let tilt: N = vec2(0);
  {
    const ruts: N = float(1).sub(rw);
    const nz: N = noiseAt(xz.mul(0.21)), nz2: N = noiseAt(xz.mul(0.9).add(0.37));
    // oil and coolant: a dark pool with a darker rim and a brown halo soaked into the ground
    {
      const g: N = step(0.0100001, st.g);
      const s: N = st.g.add(nz.r.sub(0.5).mul(0.55)).add(nz2.g.sub(0.5).mul(0.18));
      const pool0: N = smoothstep(0.5, 0.56, s);
      const halo: N = smoothstep(0.3, 0.5, s).mul(float(1).sub(pool0)).mul(g), pool: N = pool0.mul(g);
      const rim: N = pool0.mul(float(1).sub(smoothstep(0.56, 0.66, s)));
      const cool: N = smoothstep(0.62, 0.7, noiseAt(xz.mul(0.013).add(0.5)).g);
      const oil: N = mix(vec3(0.045, 0.036, 0.03), vec3(0.03, 0.075, 0.065), cool);
      alb = mix(alb, alb.mul(vec3(0.62, 0.54, 0.46)), halo.mul(0.85));
      alb = mix(alb, oil.mul(nz2.b.mul(0.4).add(0.8)).mul(float(1).sub(rim.mul(0.35))), pool.mul(0.92));
      rough = mix(rough, 0.75, pool);
    }
    // scorch: burnt black at the heart, brown-singed beyond, flecked with ash
    {
      const g: N = step(0.0100001, st.b);
      const s: N = st.b.add(nz.g.sub(0.5).mul(0.5)).add(nz2.r.sub(0.5).mul(0.22));
      const burn: N = smoothstep(0.42, 0.62, s).mul(g), singe: N = smoothstep(0.18, 0.42, s).mul(g);
      alb = mix(alb, alb.mul(vec3(0.62, 0.5, 0.4)), singe.mul(0.85));
      alb = mix(alb, vec3(0.035, 0.032, 0.032).add(nz2.b.mul(0.03)), burn.mul(0.9));
      alb = alb.add(vec3(0.12, 0.115, 0.11).mul(burn).mul(smoothstep(0.72, 0.8, nz2.a)));
      rough = mix(rough, 1, burn);
    }
    // tyre ruts: two pressed grooves either side of the line, a raised lip, tread across them
    {
      const track: N = trackSample(xz);
      const d: N = trackDistance(track.r);
      const e: N = abs(d.sub(GAUGE));
      const tPatch: N = mix(0.38, 1, smoothstep(0.24, 0.62, noiseAt(xz.mul(0.045).add(0.13)).r.add(nz.b.sub(0.5).mul(0.3))));
      const inside: N = step(0, float(TRACK_R - 0.3).sub(d)).mul(step(camD, 70)).mul(step(1e-6, ruts));
      const vis: N = ruts.mul(tPatch).mul(float(1).sub(smoothstep(0.16, 0.45, fwidth(d)))).mul(float(1).sub(smoothstep(45, 70, camD))).mul(inside);
      const abrasion: N = e.add(nz2.r.sub(0.5).mul(0.14)).add(nz.g.sub(0.5).mul(0.065));
      const rut: N = float(1).sub(smoothstep(0.09, 0.22, abrasion)).mul(mix(0.5, 1, nz2.a));
      const lip: N = smoothstep(0.15, 0.2, e).mul(float(1).sub(smoothstep(0.22, 0.4, e)));
      // arc length follows the road round a bend
      const grad: N = vec2(trackDistance(trackSample(xz.add(vec2(0.25, 0))).r).sub(d), trackDistance(trackSample(xz.add(vec2(0, 0.25))).r).sub(d));
      const across: N = grad.div(max(length(grad), 0.001));
      const phase: N = track.gb.mul(2).sub(1);
      const pitch: N = atan(phase.y, phase.x).mul(SHOES_PER_CYCLE / (2 * Math.PI));
      const wob: N = pitch.add(e.mul(0.88)).add(nz2.g.sub(0.5).mul(0.15));
      const groove: N = cos(wob.mul(6.28318));
      const detail: N = vis.mul(float(1).sub(smoothstep(12, 32, camD)));
      const shoe: N = smoothstep(-0.16, 0.54, groove).mul(detail);
      // compression breaks the dry crust and brings up darker mineral soil
      const crust: N = alb;
      const loam: N = dot(crust, vec3(0.27, 0.56, 0.17));
      alb = mix(crust, vec3(0.49, 0.32, 0.21).mul(loam), rut.mul(vis));
      alb = alb.mul(float(1).sub(shoe.mul(rut).mul(0.39)));
      const spoil: N = lip.mul(vis).mul(smoothstep(0.16, 0.72, nz2.g.add(nz.r.sub(0.5).mul(0.24))));
      alb = mix(alb, crust.mul(vec3(1.16, 0.98, 0.75)), spoil);
      rough = mix(rough, max(0.47, rough.sub(0.14)), rut.mul(vis));
      const wall: N = smoothstep(0.06, 0.17, e).mul(float(1).sub(smoothstep(0.17, 0.24, e)));
      tilt = across.mul(sign(d.sub(GAUGE))).mul(spoil.mul(0.37).sub(wall.mul(0.65))).mul(vis);
      // raised soil at each shoe's trailing edge catches low sunlight
      const tangent: N = vec2(across.y.negate(), across.x);
      const ahead: N = trackSample(xz.add(tangent.mul(0.22))).gb.mul(2).sub(1);
      const handed: N = sign(phase.x.mul(ahead.y).sub(phase.y.mul(ahead.x)));
      tilt = tilt.add(tangent.mul(handed).mul(sin(wob.mul(6.28318))).mul(0.46).mul(rut).mul(detail));
    }
  }

  m.colorNode = vec4(alb.mul(mix(1, 0.78, WU.wet)), 1);
  m.roughnessNode = rough.mul(mix(1, 0.55, WU.wet));
  // tangent-ish normal perturbation in world space, faceted on near rock, then to view space
  const nxy: N = mix(snXY, rN.xy, rw).mul(2).sub(1);
  const tx: N = normalize(cross(wn, vec3(0, 0, 1)).add(vec3(1e-4, 0, 0)));
  const tz: N = cross(tx, wn);
  const soft: N = normalize(wn.add(tx.mul(nxy.x).add(tz.mul(nxy.y)).mul(mix(0.75, 0.25, cm.a))));
  const rtx: N = mix(vec3(1, 0, 0), vec3(0, 0, 1), bx);
  let hard: N = normalize(wn.add(rtx.mul(nxy.x).add(vec3(0, 1, 0).mul(nxy.y)).mul(0.9)));
  const f0: N = normalize(cross(dFdx(wp), dFdy(wp)));
  const facet: N = f0.mul(sign(dot(f0, wn)));
  hard = normalize(mix(hard, facet.add(hard.sub(wn).mul(0.5)), float(1).sub(smoothstep(40, 90, camD)).mul(0.75)));
  const nW2: N = normalize(mix(soft, hard, rw).add(vec3(tilt.x, 0, tilt.y)));
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(nW2, 0)).xyz);
  return m;
}
