import * as THREE from 'three/webgpu';
import {
  Fn, select, attribute, vertexColor, uv, texture, uniform, float, vec2, vec3, vec4,
  positionView, positionLocal, normalView, normalViewGeometry, modelWorldMatrix,
  dFdx, dFdy, fwidth, cross, dot, normalize, mix, smoothstep, length, max, floor, sin, cos, mod, inverseSqrt,
} from 'three/tsl';
import { GU, WorldMaterial } from '../material';
import { T } from '../textures';
import { ensureDecals } from '../decals';
import { FOLIAGE, ensureFoliage } from '../foliage';
import { COLOR_MAX, EMIT_MAX } from '../../world/chunks';

/* The TSL typings do not follow swizzles and chained maths well; nodes are handled loosely here. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/**
 * The world material (gfx/material.ts) as nodes, for the static world on the WebGPURenderer: the
 * texture-array albedo and normal chosen per vertex, vertex colour, per-vertex emission and the
 * window response, the tone drift, edge wear, decals and fallen-leaf drifts, leaf cards and wind.
 *
 * Written as plain expressions: every branch of the WebGL shader is evaluated and chosen with
 * `select`, and its discards are one `maskNode`. Not here yet: the surface detail of
 * gfx/surface.ts, the near-lens dissolve and the hero hole in crowns, the hit flash, and
 * everything gfx/lighting.ts patches into three's lighting.
 */

/** Uniforms shared by every world node material, copied from the WebGL side each frame (`syncWorld`). */
export const WU = {
  wet: uniform(0),
  windowLight: uniform(0),
  emitBoost: uniform(3.2),
  time: uniform(0),
  wind: uniform(new THREE.Vector4(0.8, 0.6, 1, 0)),
};

/** Every texture node that reads one of the shared textures, so a swapped-in array (the staged download) reaches them all. */
const shared: Array<{ node: N; get: () => THREE.Texture | null }> = [];
function tex(get: () => THREE.Texture | null, at: N): N {
  const node: N = texture(get()!, at);
  shared.push({ node, get });
  return node;
}
export const albedoAt = (at: N, layer: N): N => tex(() => GU.uTexA.value, at).depth(layer);
export const normalAt = (at: N, layer: N): N => tex(() => GU.uTexN.value, at).depth(layer);
export const noiseAt = (at: N): N => tex(() => GU.uNoise.value, at);

/** Once a frame: shared uniforms and textures from the WebGL side. */
export function syncWorld() {
  WU.wet.value = GU.uWet.value; WU.windowLight.value = GU.uWindowLight.value; WU.emitBoost.value = GU.uEmitBoost.value;
  WU.time.value = GU.uTime.value; (WU.wind.value as THREE.Vector4).copy(GU.uWind.value);
  for (const s of shared) { const t = s.get(); if (t && s.node.value !== t) s.node.value = t; }
}

export interface WorldNodeOpts {
  /** the static world's packed chunks (aNL, aCE) rather than loose meshes (aLayer, colour, aEmit) */
  packed: boolean;
  wind: boolean;
  side: THREE.Side;
  roughness: number;
  metalness: number;
  flatShading: boolean;
}

export interface WorldNodeMaterial extends THREE.MeshStandardNodeMaterial { emitMul: { value: number } }

export function worldNodeMaterial(o: WorldNodeOpts): WorldNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ side: o.side, flatShading: o.flatShading }) as WorldNodeMaterial;
  const emitMul: N = uniform(1);
  m.emitMul = emitMul;
  const solid = !o.wind;

  // ---- per vertex
  let layerV: N, emitV: N, colourV: N;
  if (o.packed) {
    const nl: N = attribute('aNL', 'vec4'), ce: N = attribute('aCE', 'vec4');
    // a negative layer byte tags the window response and keeps the surface index (world/chunks.ts)
    const neg: N = nl.w.lessThan(0);
    layerV = select(neg, float(-1).sub(nl.w.mul(127)), nl.w.mul(127));
    emitV = select(neg, float(-1), float(1)).mul(ce.a).mul(ce.a).mul(EMIT_MAX);
    colourV = ce.rgb.mul(ce.rgb).mul(COLOR_MAX);
  } else {
    layerV = attribute('aLayer', 'float');
    emitV = attribute('aEmit', 'float');
    colourV = vertexColor().rgb;
  }
  const vLayer: N = layerV.toVarying('vLayer');
  const vEmit: N = emitV.toVarying('vEmit');
  const vColor: N = colourV.toVarying('vColor');
  // the scan covers more courses per tile than the four-course procedural base
  const vWUv: N = uv().mul(select(layerV.equal(T.BRICK), float(0.52), float(1))).toVarying('vWUv');

  if (o.wind) {
    m.positionNode = Fn(() => {
      const p: N = positionLocal;
      const wp: N = modelWorldMatrix.mul(vec4(p, 1));
      const ph: N = wp.x.mul(0.13).add(wp.z.mul(0.17)).add(WU.time.mul(1.25));
      const g: N = sin(ph).mul(0.6).add(sin(ph.mul(2.3).add(1.7)).mul(0.4));
      const w: N = WU.wind;
      const amt: N = attribute('aSway', 'float').mul(w.z);
      const xz: N = p.xz.add(w.xy.mul(g.mul(0.55).add(0.5).add(w.w)).mul(amt));
      const y: N = p.y.add(sin(ph.mul(3.3).add(p.x.mul(3)).add(p.y.mul(2))).mul(0.045).mul(amt));
      return vec3(xz.x, y, xz.y);
    })();
  }

  // ---- per pixel: the surface, as the WebGL material's map_fragment builds gTA and gTN
  const lay: N = floor(vLayer.add(0.5)).toVar('wLay');
  const dist: N = length(positionView);
  const flatN: N = vec4(0.5, 0.5, 0, 1);
  let ta: N = albedoAt(vWUv, lay), tn: N = normalAt(vWUv, lay);
  let keep: N = null;
  let leaf: N = null;
  if (o.wind) {
    // foliage cards (gfx/foliage.ts): a painted clump from the leaf atlas, cut out by its alpha
    ensureFoliage();
    const lf: N = texture(FOLIAGE.uLeaf.value!, vWUv);
    leaf = lay.greaterThan(99.5);
    ta = select(leaf, vec4(lf.rgb, 0.82), ta);
    tn = select(leaf, flatN, tn);
    keep = leaf.not().or(lf.a.greaterThanEqual(mix(0.5, 0.3, smoothstep(14, 60, dist))));
  }
  if (solid) {
    // decals (gfx/decals.ts): layers from 64 up are cells of the decal atlas, cut out by its alpha
    const decal: N = lay.greaterThan(63.5), di: N = lay.sub(64), drift: N = di.greaterThan(15.5);
    // a drift of fallen leaves: the painted litter tile, keeping only its leaves, thinning to the rim
    const lc: N = vWUv.sub(0.5);
    const a: N = di.sub(16).mul(1.7), ca: N = cos(a), sa: N = sin(a);
    const r: N = lc.mul(2.6);
    const luv: N = vec2(ca.mul(r.x).add(sa.mul(r.y)), sa.negate().mul(r.x).add(ca.mul(r.y))).add(di.sub(16).mul(0.37));
    const lt: N = albedoAt(luv, float(T.LITTER));
    const leafy: N = max(lt.r, lt.g).sub(lt.b.mul(0.5));
    const rim: N = length(lc).mul(2).add(noiseAt(vWUv.mul(0.9).add(di.mul(0.21))).r.sub(0.5).mul(0.7));
    const driftCut: N = leafy.lessThan(mix(0.3, 0.75, smoothstep(0.25, 1, rim))).or(rim.greaterThan(1));
    const cell: N = vec2(mod(di, 4), floor(di.mul(0.25)));
    const dk: N = texture(ensureDecals(), cell.add(vec2(vWUv.x, float(1).sub(vWUv.y))).mul(0.25));
    const cut: N = dist.greaterThan(95).or(select(drift, driftCut, dk.a.lessThan(0.5)));
    keep = decal.not().or(cut.not());
    ta = select(decal, select(drift, vec4(lt.rgb.mul(1.15), 0.9), vec4(dk.rgb, 0.86)), ta);
    tn = select(decal, flatN, tn);
    if (!o.flatShading) {
      // edge wear: where a surface turns sharply within a few centimetres the paint is rubbed pale
      const curv: N = length(fwidth(normalViewGeometry)).div(max(length(fwidth(positionView)), 1e-5));
      const worn: N = smoothstep(7, 22, curv).mul(float(1).sub(smoothstep(30, 70, dist)));
      ta = vec4((mix as N)(ta.rgb, ta.rgb.mul(1.3).add(0.09), worn.mul(0.75)), (mix as N)(ta.a, ta.a.mul(0.8), worn));
    }
  }
  // slow drift in tone and warmth, so a wall or a square is never one flat fill
  const mv: N = noiseAt(vWUv.mul(0.037)).rg;
  ta = vec4(ta.rgb.mul(mv.x.mul(0.44).add(0.78)).mul(mix(vec3(1.05, 1.0, 0.94), vec3(0.95, 1.0, 1.07), mv.y)), ta.a).toVar('gTA');
  tn = tn.toVar('gTN');

  if (keep) m.maskNode = keep;
  m.colorNode = vec4(vColor.mul(ta.rgb).mul(mix(1, 0.8, WU.wet)), 1);
  m.roughnessNode = ta.a.mul(o.roughness).mul(mix(1, 0.5, WU.wet));
  m.metalnessNode = tn.b.mul(o.metalness);
  m.emissiveNode = select(vEmit.lessThan(0),
    vec3(1, 0.53, 0.2).mul(vEmit.negate().mul(WU.windowLight)),
    vColor.mul(ta.rgb).mul(vEmit.mul(WU.emitBoost).mul(emitMul)));
  // the normal map on screen-space derivatives (no tangents in the vertex data); a leaf card keeps
  // the crown-shaped normal it was built with on both of its faces
  const n: N = leaf ? select(leaf, normalViewGeometry, normalView) : normalView;
  const q0: N = dFdx(positionView), q1: N = dFdy(positionView);
  const st0: N = dFdx(vWUv), st1: N = dFdy(vWUv);
  const q1p: N = cross(q1, n), q0p: N = cross(n, q0);
  const tt: N = q1p.mul(st0.x).add(q0p.mul(st1.x));
  const bb: N = q1p.mul(st0.y).add(q0p.mul(st1.y));
  const det: N = max(dot(tt, tt), dot(bb, bb));
  const sc: N = select(det.equal(0), float(0), inverseSqrt(det));
  const nxy: N = tn.xy.mul(2).sub(1);
  m.normalNode = normalize(n.add(tt.mul(nxy.x).add(bb.mul(nxy.y)).mul(sc)));
  return m;
}

/**
 * The GPU material for a WebGL world material: one per source material and vertex format. A
 * shader is built for the attribute types of the first geometry that wears it, so positions on the
 * chunks' grid (integers) and positions in float must not share one: the pipeline is rejected.
 */
const made = new Map<string, WorldNodeMaterial>();
export function worldNodeFor(src: WorldMaterial, geo: THREE.BufferGeometry): WorldNodeMaterial {
  const key = (src as unknown as { key: string }).key, packed = !!geo.attributes.aNL;
  const pos = (geo.attributes.position as THREE.BufferAttribute).array.constructor.name;
  const k = `${key}|${packed ? 'p' : 'l'}|${pos}|${src.side}|${src.roughness}|${src.metalness}|${src.flatShading ? 1 : 0}`;
  let m = made.get(k);
  if (!m) {
    m = worldNodeMaterial({ packed, wind: key.split('|')[1].includes('w'), side: src.side, roughness: src.roughness, metalness: src.metalness, flatShading: src.flatShading });
    // three keys a program by attribute names and sizes, not by their types: say which this is
    const base = m.customProgramCacheKey.bind(m);
    m.customProgramCacheKey = () => `${base()}|${pos}`;
    made.set(k, m);
  }
  return m;
}
