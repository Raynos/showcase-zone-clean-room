import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Sky } from '../sky';
import { noiseAt } from './world';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
// (loosely typed: the TSL typings do not follow this much chained vector maths)
const {
  Fn, uniform, attribute, texture, vec2, vec3, vec4, float, mat3, positionLocal, positionGeometry, cameraProjectionMatrix, cameraViewMatrix,
  abs, asin, atan, clamp, cos, cross, dot, exp, floor, fract, length, max, mix, mod, normalize, pow, select, sign, sin, smoothstep, sqrt, step,
} = TSL as N;

/**
 * The sky (gfx/sky.ts) as nodes: the dome (gradient, sun and halo, stars, moon, aurora, cirrus, the
 * overcast and storm deck, the painted far ranges, haze) and the instanced cumulus cards lit from
 * their six-direction atlas. Both are drawn at the far plane from the camera's rotation alone, as
 * on WebGL. The WebGL shader's `if`s are gates here: each part is computed and kept or dropped
 * with `select`, so no gated part can leak a NaN or a stray value into the sky.
 */
export class GpuSky {
  readonly dome: THREE.Mesh;
  readonly cards: THREE.Mesh;
  /** one uniform per uniform of the WebGL sky, copied every frame (`sync`) */
  private u: Record<string, N> = {};
  private cardFade = uniform(1);
  private loaded = uniform(0);

  constructor(private src: Sky) {
    for (const [k, v] of Object.entries(src.u)) {
      const val = (v as { value: unknown }).value;
      if (typeof val === 'number') this.u[k] = uniform(val);
      else if (val instanceof THREE.Color) this.u[k] = uniform(val.clone());
      else if (val instanceof THREE.Vector3) this.u[k] = uniform(val.clone());
      else if (val instanceof THREE.Vector2) this.u[k] = uniform(val.clone());
    }
    this.dome = new THREE.Mesh(src.mesh.geometry, this.domeMaterial());
    this.dome.frustumCulled = false; this.dome.renderOrder = 1000;
    const cg = src.cards.geometry as THREE.InstancedBufferGeometry;
    this.cards = new THREE.Mesh(cg, this.cardMaterial());
    this.cards.frustumCulled = false; this.cards.renderOrder = 1001;
  }

  /** at the far plane, turned with the camera but never moved by it */
  private static farVertex(p: N): N {
    return Fn(() => {
      const c: N = cameraProjectionMatrix.mul(vec4(mat3(cameraViewMatrix).mul(p), 1));
      return vec4(c.x, c.y, c.w, c.w);
    })();
  }

  private domeMaterial(): THREE.MeshBasicNodeMaterial {
    const u = this.u;
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false });
    m.depthFunc = THREE.LessEqualDepth;
    m.vertexNode = GpuSky.farVertex(positionLocal);
    const vDir: N = positionLocal.toVarying('vSkyDir');
    const hash = (p: N): N => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
    const stars = (sp: N, bright: number): N => {
      const cell: N = floor(sp), f: N = fract(sp);
      const r: N = hash(cell);
      const c: N = vec2(hash(cell.add(3.1)), hash(cell.add(7.7))).mul(0.8).add(0.1);
      const st: N = smoothstep(r.add(0.5).mul(0.09), 0, length(f.sub(c))).mul(step(0.8, r));
      const tw: N = sin(u.uTime.mul(r.mul(5).add(2)).add(r.mul(40))).mul(0.35).add(0.65);
      const sc: N = mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.86, 0.7), hash(cell.add(1.3)));
      const mag: N = r.sub(0.8).mul(5);
      return sc.mul(st).mul(tw).mul(bright).mul(mag.mul(mag).mul(0.7).add(0.3));
    };
    m.colorNode = Fn(() => {
      const d: N = normalize(vDir);
      const h: N = d.y;
      const sd: N = max(dot(d, u.uSunDir), 0);
      const dh: N = normalize(d.xz.add(1e-4));
      // the atmosphere gradient
      const g: N = pow(smoothstep(-0.02, 0.62, h), 0.38);
      const hz: N = mix(mix(u.uHorizon, u.uZenith, 0.5), u.uHorizon, pow(sd.mul(0.5).add(0.5), 2));
      let col: N = mix(hz, u.uZenith, g);
      {
        // a warm horizon passes through a pale blue on its way to the zenith, not lilac
        const warm: N = clamp(u.uHorizon.r.sub(u.uHorizon.b).mul(2.2), 0, 1).mul(float(1).sub(u.uNight));
        const mid: N = mix(u.uZenith, vec3(dot(u.uHorizon, vec3(0.3, 0.5, 0.2))).mul(vec3(0.86, 0.95, 1.12)), 0.5);
        const three: N = mix(mix(hz, mid, smoothstep(0, 0.2, h)), u.uZenith, smoothstep(0.12, 0.7, h));
        col = mix(col, three, warm);
      }
      // the horizon band pales out; the warm sunset band hugs it on the sun side
      col = mix(col, mix(hz, u.uHorizon, 0.6).mul(1.06), exp(max(h, 0).mul(-16)).mul(0.55).mul(float(1).sub(u.uStorm)));
      const band: N = smoothstep(0.42, 0, abs(h));
      col = col.add(u.uSunColor.mul(u.uSunset).mul(band).mul(pow(sd, 1.5).mul(0.75).add(0.25)).mul(0.55));
      // sun halo, disc (HDR for bloom), and a low sun swelling into the haze
      col = col.add(u.uSunColor.mul(u.uSunGlow).mul(pow(sd, 6).mul(0.07).add(pow(sd, 48).mul(0.28)).add(pow(sd, 500).mul(1.6))));
      col = col.add(u.uSunColor.mul(smoothstep(0.99945, 0.99972, sd)).mul(smoothstep(0.9997, 1, sd).mul(8).add(20)).mul(u.uSunGlow));
      col = col.add(u.uSunColor.mul(vec3(1, 0.72, 0.5)).mul(u.uSunset).mul(u.uSunGlow).mul(pow(sd, 90)).mul(0.5));
      // stars: a few bright ones over a dust of faint ones, and a faint galactic band
      {
        const sp: N = vec2(atan(d.z, d.x).mul(80), asin(clamp(d.y, -1, 1)).mul(120));
        const up: N = smoothstep(-0.05, 0.15, h);
        const mw: N = noiseAt(vec2(sp.x.mul(0.004), sp.y.mul(0.004).add(sp.x.mul(0.002)))).r;
        const add: N = stars(sp, 4.6).add(stars(sp.mul(2.3).add(17), 1.7)).mul(u.uNight).mul(up)
          .add(vec3(0.16, 0.22, 0.38).mul(pow(mw, 3)).mul(u.uNight).mul(0.55));
        col = col.add(select(u.uNight.greaterThan(0.01).and(h.greaterThan(-0.05)), add, vec3(0)));
      }
      // the moon: a ball lit from one side, its far limb falling into earthshine
      const md: N = dot(d, u.uMoonDir);
      {
        const disc: N = smoothstep(0.9989, 0.99915, md);
        const mt: N = normalize(cross(u.uMoonDir, vec3(0, 1, 0)).add(vec3(1e-6, 0, 0)));
        const muv: N = vec2(dot(d, mt), dot(d, cross(mt, u.uMoonDir))).mul(18);
        const crater: N = noiseAt(muv.mul(0.5).add(0.5)).g;
        const mp: N = muv.div(18 * 0.0469);
        const mn: N = vec3(mp, sqrt(max(0, float(1).sub(dot(mp, mp)))));
        const lit: N = smoothstep(-0.12, 0.3, dot(mn, normalize(vec3(0.55, 0.3, 0.62))));
        const seas: N = smoothstep(0.35, 0.6, noiseAt(muv.mul(0.16).add(0.37)).r);
        const lunar: N = mix(col, vec3(0.03, 0.045, 0.09).mul(u.uNight), disc.mul(0.85))
          .add(vec3(0.86, 0.93, 1.0).mul(disc).mul(lit.mul(crater.mul(1.5).add(1.9)).mul(float(1).sub(seas.mul(0.38))).add(0.07)).mul(u.uNight).mul(mn.z.mul(0.25).add(0.75)));
        col = select(md.greaterThan(0.99), lunar, col);
      }
      const moonGlow: N = pow(max(md, 0), 60);
      col = col.add(vec3(0.35, 0.55, 0.8).mul(moonGlow).mul(0.5).mul(u.uNight));
      // aurora: cyan ribbons, deep night only
      {
        const auv: N = d.xz.div(h.add(0.25));
        const rib: N = noiseAt(vec2(auv.x.mul(0.11).add(u.uTime.mul(0.004)), auv.y.mul(0.035))).r;
        const cur: N = smoothstep(0.52, 0.6, rib).mul(smoothstep(0.75, 0.6, rib));
        const fall: N = smoothstep(0.05, 0.3, h).mul(smoothstep(0.95, 0.4, h));
        const ray: N = noiseAt(vec2(auv.x.mul(1.3), u.uTime.mul(0.02))).a.mul(0.4).add(0.6);
        const add: N = mix(vec3(0.1, 0.9, 0.8), vec3(0.3, 0.5, 1.0), h).mul(cur).mul(fall).mul(ray).mul(u.uAurora).mul(0.9);
        col = col.add(select(u.uAurora.greaterThan(0.01).and(h.greaterThan(0.05)), add, vec3(0)));
      }
      {
        const hc: N = max(h, 0);
        const scroll: N = vec2(u.uTime.mul(0.0032), u.uTime.mul(0.0018));
        // cirrus: wind-sheared ice high above the cumulus, the first thing the low sun colours
        {
          let cv: N = d.xz.div(hc.add(0.21));
          cv = vec2(cv.x.mul(0.8).add(cv.y.mul(0.6)), cv.y.mul(0.8).sub(cv.x.mul(0.6)));
          const patchUV: N = cv.mul(0.39).add(scroll.mul(0.4));
          const warp: N = noiseAt(patchUV).rg.sub(0.5);
          const fil: N = cv.mul(vec2(0.53, 1.75)).add(vec2(warp.y.mul(0.42), warp.x.mul(1.16))).add(scroll);
          const strands: N = noiseAt(fil).g.mul(0.64).add(noiseAt(fil.mul(vec2(1.8, 2.7)).add(warp.yx.mul(0.13))).g.mul(0.36));
          const humidity: N = noiseAt(patchUV.add(vec2(0.56, 0.28))).r;
          const ice: N = smoothstep(0.41, 0.8, strands).mul(smoothstep(0.49, 0.74, humidity));
          const cic: N = mix(u.uCloudLit, u.uSunColor, u.uSunset.mul(0.44)).add(vec3(0.5, 0.65, 0.9).mul(moonGlow).mul(u.uNight));
          const k: N = ice.mul(u.uCirrus).mul(mix(0.12, 0.23, u.uSunset)).mul(smoothstep(0.045, 0.28, h));
          col = select(u.uCirrus.greaterThan(0.01).and(h.greaterThan(-0.03)), mix(col, cic, k), col);
        }
        // the deck: overcast, rain and storm, dark where thick, pale where it thins, a lit edge on each roll
        {
          const sq: N = d.xz.div(hc.add(0.3)).mul(0.5).add(scroll.mul(2.2));
          const n1: N = noiseAt(sq).r;
          const n2: N = noiseAt(sq.mul(2.6).add(n1.mul(0.35))).g;
          const mm: N = n1.mul(0.62).add(n2.mul(0.38));
          const lo: N = normalize(u.uKey.xz.add(1e-4)).mul(0.03);
          const e: N = noiseAt(sq.add(lo)).r.mul(0.62).add(noiseAt(sq.add(lo).mul(2.6).add(n1.mul(0.35))).g.mul(0.38));
          const thr: N = float(0.47).sub(u.uCover.sub(0.66).mul(1.5));
          const a: N = smoothstep(thr, thr.add(0.07), mm).mul(u.uDeck);
          const mass: N = smoothstep(thr.add(0.02), thr.add(0.3), mm);
          const edge: N = clamp(mm.sub(e).mul(9), -1, 1);
          let cc: N = mix(u.uCloudLit, u.uCloudDark, mass.mul(0.8).sub(edge.mul(0.3)).add(0.1));
          cc = cc.add(u.uUnder.mul(float(1).sub(mass)).mul(0.6));
          cc = cc.add(u.uSunColor.mul(pow(sd, 10)).mul(float(1).sub(mass)).mul(0.7).mul(u.uSunGlow));
          {
            // a storm deck hangs in ragged rolls, with sheet lightning flickering in a hollow
            const roll: N = smoothstep(0.3, 0.62, mm);
            const sf: N = fract(n1.mul(0.78).add(n2.mul(0.22)).mul(5));
            const shelf: N = smoothstep(0, 0.8, sf).mul(float(1).sub(smoothstep(0.8, 1, sf)));
            const lip: N = pow(shelf, 4).mul(smoothstep(-0.15, 0.45, edge));
            let st: N = mix(u.uCloudDark.mul(0.4), u.uCloudDark.mul(1.5), roll).mul(shelf.mul(0.6).add(0.7));
            st = mix(st, u.uCloudLit.mul(1.35), lip.mul(0.75));
            st = mix(st, u.uCloudDark.mul(0.45), smoothstep(0, -0.6, edge).mul(0.5));
            const ph: N = u.uTime.mul(0.6), fl: N = fract(ph);
            const sheet: N = smoothstep(0.55, 0.72, noiseAt(sq.mul(0.23).add(floor(ph).mul(0.37))).r)
              .mul(smoothstep(0, 0.06, fl)).mul(smoothstep(0.5, 0.1, fl)).mul(sin(u.uTime.mul(47)).mul(0.35).add(0.65));
            st = st.add(vec3(0.46, 0.6, 1.0).mul(sheet).mul(float(1).sub(roll.mul(0.7))).mul(1.6).mul(smoothstep(0.8, 1, u.uStorm)));
            cc = select(u.uStorm.greaterThan(0), mix(cc, st, u.uStorm), cc);
          }
          // lightning lights the deck from inside, brightest round the strike
          const toward: N = pow(max(0, dot(dh, u.uBoltDir)), 14);
          cc = cc.add(vec3(0.72, 0.74, 1.0).mul(u.uFlash).mul(toward.mul(1.3).add(0.22)).mul(float(1).sub(mass.mul(0.6))));
          cc = mix(hz, cc, smoothstep(0, 0.26, h).mul(0.7).add(0.3));
          col = select(u.uDeck.greaterThan(0.01).and(h.greaterThan(-0.03)), mix(col, cc, a.mul(smoothstep(0, 0.1, h))), col);
        }
      }
      // painted far ranges: three layers of atmospheric perspective behind the built mountains
      {
        const az: N = atan(d.z, d.x).div(6.28318);
        const sunSide: N = sign(sin(atan(u.uSunDir.z, u.uSunDir.x).sub(az.mul(6.28318))));
        const dayL: N = float(1).sub(u.uNight.mul(0.85));
        let ranges: N = col;
        for (let i = 0; i < 3; i++) {
          const fi = 2 - i, f1 = 3 + fi * 2;
          const pa: N = vec2(az.mul(f1).add(fi * 0.37), 0.2 + fi * 0.3);
          const n1: N = noiseAt(pa).r, n1b: N = noiseAt(pa.add(vec2(0.014, 0))).r;
          const pk: N = float(1).sub(abs(n1.mul(2).sub(1))), pkb: N = float(1).sub(abs(n1b.mul(2).sub(1)));
          const pk2: N = float(1).sub(abs(noiseAt(vec2(az.mul(f1 * 3.3).add(fi * 0.11), 0.55 + fi * 0.1)).r.mul(2).sub(1)));
          const rh: N = float(0.006 + fi * 0.014).add(pk.mul(pk).mul(0.8).add(pk2.mul(pk).mul(0.45)).mul(0.03 + fi * 0.036))
            .add(noiseAt(vec2(az.mul(17).add(fi), 0.6)).g.mul(0.008));
          const mk: N = smoothstep(rh.add(0.0025), rh.sub(0.0015), h);
          let rc: N = mix(u.uHorizon, u.uRidge, 0.74 - fi * 0.22);
          // faces turned to the sun take its colour, the others the sky's; snow on the far tops
          const lit: N = clamp(float(0.5).sub(sunSide.mul(pkb.sub(pk)).mul(5)), 0, 1);
          rc = mix(rc.mul(mix(vec3(0.84, 0.88, 1.0), vec3(1), 0.3)), rc.add(u.uSunColor.mul(0.16).mul(dayL)), lit);
          const snow: N = smoothstep(0.112, 0.152, rh).mul(smoothstep(rh.sub(0.018), rh.sub(0.005), h)).mul(pk2).mul(fi * 0.18);
          rc = mix(rc, mix(u.uHorizon, vec3(1), dayL.mul(0.6).mul(float(1).sub(u.uDeck.mul(0.9)))).mul(lit.mul(0.22).add(0.78)).mul(dayL.mul(0.5).add(0.5)), snow);
          rc = rc.add(u.uSunColor.mul(u.uSunset).mul(pow(sd, 3)).mul(0.2));
          rc = mix(rc, mix(u.uZenith, u.uHorizon, 0.25).mul(0.8), u.uNight.mul(0.75));
          rc = mix(u.uHorizon, rc, smoothstep(0, rh.mul(0.7).add(0.01), h).mul(0.55).add(0.45));
          ranges = mix(ranges, rc, mk);
        }
        col = select(h.lessThan(0.19), ranges, col);
      }
      // below-horizon haze, and the lightning's flash over everything
      col = mix(col, u.uHaze, smoothstep(0, -0.22, h));
      col = col.add(vec3(0.7, 0.8, 1.0).mul(u.uFlash).mul(0.22));
      return vec4(col, 1);
    })();
    return m;
  }

  private cardMaterial(): THREE.MeshBasicNodeMaterial {
    const u = this.u;
    const src = this.src.cards.material as THREE.ShaderMaterial;
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthWrite: false, depthTest: true, fog: false, transparent: false });
    m.depthFunc = THREE.LessEqualDepth;
    // blended, but in the opaque list: straight after the dome, before every transparent effect
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    const aCloud: N = attribute('aCloud', 'vec4'), aMisc: N = attribute('aMisc', 'vec3');
    const p: N = positionGeometry;
    const az: N = aCloud.x.add(u.uTime.mul(aMisc.x)), el: N = aCloud.y;
    const dir: N = vec3(cos(el).mul(cos(az)), sin(el), cos(el).mul(sin(az)));
    const right: N = vec3(sin(az).negate(), 0, cos(az));
    const up: N = cross(right, dir);
    const wp: N = dir.add(right.mul(p.x.mul(aCloud.z))).add(up.mul(p.y.sub(0.1).mul(aCloud.z).mul(0.5)));
    const tile: N = vec2(mod(aCloud.w, 4), floor(aCloud.w.mul(0.25)));
    const x: N = select(aMisc.z.greaterThan(0), p.x.add(0.5), float(0.5).sub(p.x));
    const vUv: N = vec2(tile.x.add(x).mul(0.25), float(1).sub(tile.y.add(1).sub(p.y).mul(0.25))).toVarying('vCardUv');
    const vRight: N = right.mul(aMisc.z).toVarying('vCardRight'), vUp: N = up.toVarying('vCardUp'), vDir: N = dir.toVarying('vCardDir');
    const vWp: N = wp.toVarying('vCardWp'), vHaze: N = aMisc.y.toVarying('vCardHaze');
    m.vertexNode = GpuSky.farVertex(wp);
    const atlas = src.uniforms.uAtlas.value as THREE.Texture;
    const positive: N = texture(atlas, vUv);
    const a: N = positive.a.mul(this.cardFade).mul(this.loaded);
    m.maskNode = a.greaterThanEqual(0.004);
    m.colorNode = Fn(() => {
      const negative: N = texture(atlas, vUv.sub(vec2(0, 0.5))).rgb;
      const key: N = vec3(dot(u.uKey, vRight), dot(u.uKey, vUp), dot(u.uKey, vDir).negate());
      // each axis stores integrated single and multiple scattering towards that light, premultiplied
      const response: N = mix(negative, positive.rgb, step(vec3(0), key)).div(max(0.006, positive.a));
      const light: N = clamp(dot(key.mul(key), response), 0, 1);
      let cc: N = mix(u.uCloudDark, u.uCloudLit, smoothstep(0.055, 0.88, light).mul(float(1).sub(u.uNight.mul(0.43))));
      const d: N = normalize(vWp);
      const sd: N = max(dot(d, u.uSunDir), 0);
      const thin: N = float(1).sub(positive.a);
      cc = cc.add(u.uUnder.mul(negative.g.mul(0.55).div(max(0.006, positive.a)).add(0.1)));
      cc = cc.add(u.uSunColor.mul(u.uSunGlow).mul(pow(sd, 10)).mul(thin.mul(thin).mul(0.85).add(0.06)));
      const toward: N = pow(max(0, dot(normalize(d.xz.add(1e-4)), u.uBoltDir)), 14);
      cc = cc.add(vec3(0.72, 0.74, 1.0).mul(u.uFlash).mul(toward.add(0.2)));
      // far and low clouds sink into the colour of the air
      const hz: N = mix(mix(u.uHorizon, u.uZenith, 0.5), u.uHorizon, pow(sd.mul(0.5).add(0.5), 2));
      cc = mix(cc, hz, clamp(vHaze.add(float(1).sub(smoothstep(0, 0.26, d.y)).mul(0.4)), 0, 0.85));
      return vec4(cc, a);
    })();
    return m;
  }

  /** Copy the WebGL sky's uniforms; `glow` scales the sun (the light probe is taken without a blown-out disc). */
  sync(glow = 1) {
    for (const [k, node] of Object.entries(this.u)) {
      const v = (this.src.u as Record<string, { value: unknown }>)[k].value;
      if (typeof v === 'number') node.value = v;
      else (node.value as THREE.Color | THREE.Vector3 | THREE.Vector2).copy(v as never);
    }
    this.u.uSunGlow.value *= glow;
    this.cardFade.value = this.src.cardFade.value;
    this.loaded.value = ((this.src.cards.material as THREE.ShaderMaterial).uniforms.uLoaded.value as number);
  }
}
