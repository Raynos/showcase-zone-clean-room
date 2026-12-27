import * as THREE from 'three';
import { clamp } from '../core/util';
import { SceneResolution } from '../core/cadence';
import { obscuranceShader, resolveObscurance } from './obscurance';
import { YARD } from './lighting';
import { SceneCopy } from './ssr';
import { ExposureMeter, gradeVertex, type EyeBounds } from './exposure';

export interface Quality {
  name: string;
  maxPixelRatio: number;
  /**
   * contrast-adaptive sharpening folded into the final pass: 0 off, 1 strongest. This is the
   * strength when the browser upscales the canvas 2× or more; it eases to half at native size.
   */
  sharpen: number;
  msaa: number;
  shadowSize: number;
  /** how far from the camera sun shadows reach, metres */
  shadowDist: number;
  /** the far shadow cascade is redrawn every n-th frame */
  shadowFarEvery: number;
  bloom: boolean;
  godrays: boolean;
  grass: number; // density multiplier
  /** detail distance: small props stop drawing at about two and a half pixels across at 600, sooner below it, later above */
  viewDist: number;
}
export const QUALITY: Record<string, Quality> = {
  low: { name: 'low', maxPixelRatio: 1.25, sharpen: 1, msaa: 0, shadowSize: 1024, shadowDist: 55, shadowFarEvery: 2, bloom: true, godrays: false, grass: 0.45, viewDist: 420 },
  medium: { name: 'medium', maxPixelRatio: 1.5, sharpen: 1, msaa: 2, shadowSize: 1536, shadowDist: 80, shadowFarEvery: 2, bloom: true, godrays: true, grass: 0.75, viewDist: 600 },
  high: { name: 'high', maxPixelRatio: 2.0, sharpen: 0.7, msaa: 4, shadowSize: 2048, shadowDist: 120, shadowFarEvery: 1, bloom: true, godrays: true, grass: 1, viewDist: 800 },
  ultra: { name: 'ultra', maxPixelRatio: 2.5, sharpen: 0.5, msaa: 4, shadowSize: 4096, shadowDist: 140, shadowFarEvery: 1, bloom: true, godrays: true, grass: 1.3, viewDist: 900 },
};

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

function fsMat(frag: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
}

/** Grading / lens state driven by gameplay each frame. */
export class PostState {
  exposure = 1.0;
  bloom = 0.32;
  /** share of each wider bloom octave that reaches the next sharper one: 1 is a wide veil, lower hugs the source */
  bloomSpread = 0.49;
  obscurance = .86;
  saturation = 1.12;
  contrast = 1.06;
  vignette = 0.42;
  /** red damage vignette 0..1 */
  hurt = 0;
  /** 0..1: the damage vignette keeps to the picture's corners and edges (first person, systems/view.ts) */
  hurtEdge = 0;
  /** low-health desaturation 0..1 */
  desat = 0;
  /** speed radial blur 0..1 */
  speed = 0;
  /** screen flash (rgb, amount) */
  flash = new THREE.Vector4(1, 1, 1, 0);
  /** fade to black 0..1 */
  fade = 0;
  /** cinematic letterbox 0..1 */
  letterbox = 0;
  /** Depth of a close performance in metres. Zero for normal play. */
  focus = 0;
  tint = new THREE.Color(1, 1, 1);
  shadowTint = new THREE.Color(0.9, 1.0, 1.08);
  highTint = new THREE.Color(1.06, 1.0, 0.92);
  /** the darkest values are lifted toward this colour (rgb) by this much (w): shade is navy or violet, never black */
  lift = new THREE.Vector4(0.5, 0.62, 1.0, 0.07);
  /** extra saturation for what is lit and still pale; already-rich colour and deep shade are left alone */
  vibrance = 0.35;
  chroma = 0.0;
  godrays = 0.7;
  sunScreen = new THREE.Vector3(); // xy uv, z visibility
  sunColor = new THREE.Color(1, 0.8, 0.5);
  /** the eye (gfx/exposure.ts): where the meter wants the frame and how far it may move exposure, set by the colour script */
  eye: EyeBounds = { key: 0.2, top: 0.6, lo: 0.75, hi: 1.5 };
  /** 0..1 in a talk shot or cutscene: the eye holds what it had */
  eyeHold = 0;
}

export class Renderer {
  gl: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  quality: Quality;
  post = new PostState();
  width = 1; height = 1; pixelRatio = 1;
  /** dynamic resolution scale */
  resScale = 1;
  private rtMain!: THREE.WebGLRenderTarget;
  private rtBloom: THREE.WebGLRenderTarget[] = [];
  private rtObscurance?: THREE.WebGLRenderTarget;
  private mObscurance = fsMat(obscuranceShader, {
    tDepth: { value: null }, uClip: { value: new THREE.Vector2() },
    uPixel: { value: new THREE.Vector2() }, uHalfFrustum: { value: new THREE.Vector2() }
  });
  private rtRays!: THREE.WebGLRenderTarget;
  private rtRays2!: THREE.WebGLRenderTarget;
  private fsScene = new THREE.Scene();
  private fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private fsMesh: THREE.Mesh;
  private mPre: THREE.ShaderMaterial; private mDown: THREE.ShaderMaterial; private mUp: THREE.ShaderMaterial;
  private mRaysMask: THREE.ShaderMaterial; private mRaysBlur: THREE.ShaderMaterial; private mFinal: THREE.ShaderMaterial;
  readonly pacing = new SceneResolution();
  time = 0;
  /** the half-size copy of the frame that wet ground and water read, and the water's own scene (gfx/ssr.ts) */
  frame = new SceneCopy();
  /** eye adaptation: `meter.eye` multiplies `post.exposure` */
  meter = new ExposureMeter();
  autoRes = true;

  constructor(canvas: HTMLCanvasElement, quality: Quality) {
    this.canvas = canvas;
    this.quality = quality;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.info.autoReset = false;
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.fsMesh = new THREE.Mesh(tri);
    this.fsMesh.frustumCulled = false;
    this.fsScene.add(this.fsMesh);

    this.mPre = fsMat(/* glsl */ `
      varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel;
      void main() {
        vec3 c = texture2D(tMap, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, -1.0)).rgb
               + texture2D(tMap, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, 1.0)).rgb;
        c *= 0.25;
        c = min(c, vec3(10.0));
        float br = max(c.r, max(c.g, c.b));
        float knee = 0.5, th = 1.0;
        float soft = clamp(br - th + knee, 0.0, 2.0 * knee);
        soft = soft * soft / (4.0 * knee + 1e-4);
        float w = max(soft, br - th) / max(br, 1e-4);
        gl_FragColor = vec4(c * w, 1.0);
      }`, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.mDown = fsMat(/* glsl */ `
      varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel;
      void main() {
        vec3 c = texture2D(tMap, vUv).rgb * 4.0;
        c += texture2D(tMap, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, -1.0)).rgb;
        c += texture2D(tMap, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, 1.0)).rgb;
        gl_FragColor = vec4(c / 8.0, 1.0);
      }`, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.mUp = fsMat(/* glsl */ `
      varying vec2 vUv; uniform sampler2D tMap; uniform sampler2D tAdd; uniform vec2 uTexel; uniform float uMix; uniform float uGain;
      void main() {
        vec3 c = texture2D(tMap, vUv + uTexel * vec2(-1.0, 0.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, 0.0)).rgb
               + texture2D(tMap, vUv + uTexel * vec2(0.0, -1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.0, 1.0)).rgb;
        c = c * 0.125 + texture2D(tMap, vUv).rgb * 0.5;
        gl_FragColor = vec4(mix(texture2D(tAdd, vUv).rgb, c, uMix) * uGain, 1.0);
      }`, { tMap: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uMix: { value: 0.6 }, uGain: { value: 1 } });
    this.mRaysMask = fsMat(/* glsl */ `
      varying vec2 vUv; uniform sampler2D tDepth; uniform sampler2D tMap; uniform vec3 uSun; uniform float uAspect;
      void main() {
        float d = texture2D(tDepth, vUv).x;
        float sky = step(0.99999, d);
        vec2 dv = (vUv - uSun.xy) * vec2(uAspect, 1.0);
        float glow = exp(-dot(dv, dv) * 5.0) + 0.25 * exp(-dot(dv, dv) * 0.8);
        vec3 c = texture2D(tMap, vUv).rgb;
        float lum = min(dot(c, vec3(0.3, 0.5, 0.2)), 4.0);
        gl_FragColor = vec4(vec3(sky * glow * (0.35 + lum * 0.4)), 1.0);
      }`, { tDepth: { value: null }, tMap: { value: null }, uSun: { value: new THREE.Vector3() }, uAspect: { value: 1 } });
    this.mRaysBlur = fsMat(/* glsl */ `
      varying vec2 vUv; uniform sampler2D tMap; uniform vec3 uSun; uniform float uStep; uniform float uSeed;
      void main() {
        vec2 dir = (uSun.xy - vUv);
        float n = fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453);
        vec3 acc = vec3(0.0);
        float wsum = 0.0;
        for (int i = 0; i < 8; i++) {
          float t = (float(i) + n) * uStep;
          float w = 1.0 - t * 0.9;
          acc += texture2D(tMap, vUv + dir * t).rgb * w; wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
      }`, { tMap: { value: null }, uSun: { value: new THREE.Vector3() }, uStep: { value: 0.1 }, uSeed: { value: 0 } });
    this.mFinal = fsMat(/* glsl */ `
      varying vec2 vUv;
      uniform sampler2D tMap; uniform sampler2D tBloom; uniform sampler2D tRays; uniform sampler2D tDepth; uniform float uNear;
      varying float uExposure; uniform float uBloom, uSat, uContrast, uVig, uHurt, uHurtEdge, uDesat, uSpeed, uFade, uLetter, uChroma, uRays, uTime, uAspect, uSharp, uFocus;
      uniform vec2 uTexel;
      uniform vec4 uFlash; uniform vec4 uLift; uniform float uVib; uniform vec3 uTint, uShadowTint, uHighTint, uSunCol; uniform vec3 uSun;
      ${resolveObscurance}
      vec3 aces(vec3 x) {
        // ACES fitted (Narkowicz), slightly lifted toe for a stylised look
        const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }
      // Contrast-adaptive sharpening (after AMD FidelityFX CAS) on the scene colour only, before
      // bloom is added. It works on a reversibly tone-mapped, gamma-like copy of the five taps so
      // the weights see what the eye sees: flat areas and already-hard edges are left alone, HDR
      // emitters get no halo, and the result goes back to linear for the rest of the grade.
      vec3 sEnc(vec3 c) { c *= uExposure; return sqrt(c / (1.0 + max(c.r, max(c.g, c.b)))); }
      vec3 sharpen(vec3 c0) {
        vec3 e = sEnc(c0);
        vec3 b = sEnc(texture2D(tMap, vUv + vec2(0.0, -uTexel.y)).rgb), h = sEnc(texture2D(tMap, vUv + vec2(0.0, uTexel.y)).rgb);
        vec3 d = sEnc(texture2D(tMap, vUv + vec2(-uTexel.x, 0.0)).rgb), f = sEnc(texture2D(tMap, vUv + vec2(uTexel.x, 0.0)).rgb);
        vec3 mn = min(e, min(min(b, h), min(d, f))), mx = max(e, max(max(b, h), max(d, f)));
        vec3 w = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, 1e-4), 0.0, 1.0)) * (-1.0 / mix(8.0, 5.0, uSharp));
        // never past the local range: edges get steeper but no pixel overshoots into a halo or sparkle
        vec3 s = min(clamp((e + (b + h + d + f) * w) / (1.0 + 4.0 * w), mn, mx), 0.999);
        s *= s;
        return s / (1.0 - max(s.r, max(s.g, s.b))) / max(uExposure, 1e-4);
      }
      // Small far-field disc in the existing linear colour pass. Reject
      // taps in front of the focal plane to protect hair, hands and hats.
      float beyondSubject(vec2 uv) {
        float z = uNear*uFar/mix(uFar,uNear,texture2D(tDepth,uv).r);
        return smoothstep(.48, 3.2, z-uFocus);
      }
      vec3 portraitColour(vec3 centre) {
        float soft = beyondSubject(vUv);
        if (soft < .01) return sharpen(centre);
        vec2 radius = uTexel * min(3.35, .0038/uTexel.y) * soft;
        vec3 sum = centre;
        float weight = 1.;
        // Staggered rings avoid outlining bright lamps with a second rim.
        vec2 dir = vec2(.92,.39);
        for (int i=0; i<8; ++i) {
          vec2 uv = vUv + radius * dir * sqrt((float(i)+.5)*.125);
          float w = beyondSubject(uv);
          sum += texture2D(tMap,uv).rgb * w;
          weight += w;
          dir = mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        return sum/weight * (1. - soft*.065);
      }
      void main() {
        vec2 uv = vUv;
        vec2 cc = uv - 0.5;
        vec3 col;
        if (uSpeed > 0.001) {
          col = vec3(0.0);
          // speed streaks what rushes past, not the horizon: the far distance and the sky stay sharp
          float z = uNear / max(1.0 - texture2D(tDepth, uv).x, 1e-6);
          float amt = uSpeed * 0.06 * dot(cc, cc) * 4.0 * (1.0 - smoothstep(22.0, 90.0, z));
          for (int i = 0; i < 6; i++) col += texture2D(tMap, uv - cc * amt * float(i) / 5.0).rgb;
          col /= 6.0;
        } else if (uFocus > 0.) {
          col = portraitColour(texture2D(tMap,uv).rgb);
        } else if (uChroma > 0.0005) {
          vec2 o = cc * uChroma * dot(cc, cc) * 4.0;
          col = vec3(texture2D(tMap, uv + o).r, texture2D(tMap, uv).g, texture2D(tMap, uv - o).b);
        } else { col = texture2D(tMap, uv).rgb; if (uSharp > 0.0) col = sharpen(col); }
        float radiance = max(col.r,max(col.g,col.b));
        col *= 1.-readObscurance(uv)*(1.-smoothstep(.55,2.5,radiance));
        vec3 bloom = texture2D(tBloom, uv).rgb;
        col += bloom * uBloom;
        col += texture2D(tRays, uv).rgb * uSunCol * uRays;
        col *= uExposure;
        {
          // tone map on the brightest channel so a strong warm light keeps its hue (per channel,
          // orange climbs to acid yellow), eased toward the per-channel curve so highlights still pale
          float m = max(col.r, max(col.g, col.b));
          col = mix(col * (aces(vec3(m)).r / max(m, 1e-4)), aces(col), 0.4 + 0.45 * smoothstep(2.5, 6.0, m)); // a light source itself still burns toward white
        }
        // grade
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b));
        // lit, pale colour is pushed toward its own hue; rich colour and deep shade are left as they are
        float vib = uVib * (1.0 - (mx - mn) / max(mx, 1e-3)) * smoothstep(0.02, 0.3, l);
        col = mix(vec3(l), col, (uSat + vib) * (1.0 - uDesat * 0.75));
        // Pivot contrast around diffuse grey. An offset in linear RGB clips the
        // separate channels of dark cloth and iron to zero before display encoding.
        float grey = 0.18;
        float value = clamp(l, 1e-5, 1.0 - 1e-5);
        float odds = pow(value * (1.0 - grey) / ((1.0 - value) * grey), uContrast);
        float graded = grey * odds / (1.0 - grey + grey * odds);
        col *= graded / value;
        col *= mix(uShadowTint, uHighTint, smoothstep(0.0, 0.8, l)) * uTint;
        // vignette
        float r2 = dot(cc * vec2(1.0, 1.0 / max(uAspect, 0.6)) , cc * vec2(1.0, 1.0 / max(uAspect, 0.6)));
        float vig = 1.0 - smoothstep(0.12, 0.75, r2 * 1.9);
        col *= mix(1.0, vig, uVig);
        // damage pulse
        // (from the eyes the fight is the middle of the picture: the pulse is a frame round it, not a wash over it)
        float edge = smoothstep(mix(0.08, 0.26, uHurtEdge), mix(0.5, 0.78, uHurtEdge), dot(cc, cc) * 1.4);
        col = mix(col, vec3(0.85, 0.05, 0.02), edge * uHurt * mix(0.75, 0.6, uHurtEdge));
        // a screen flash brightens toward its colour without flattening what is already on screen
        col += uFlash.rgb * uFlash.a * (1.0 - clamp(col, 0.0, 1.0)) * 0.6;
        col = linearToOutputTexel(vec4(max(col, 0.0), 1.0)).rgb;
        // the toe: the darkest values sit on a coloured floor, so shade keeps its detail and its hue
        { float lg = clamp(dot(col, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0); float k = 1.0 - lg; k *= k; col += uLift.rgb * (uLift.a * k * k); }
        // dither
        float n = fract(sin(dot(gl_FragCoord.xy + uTime * 60.0, vec2(12.9898, 78.233))) * 43758.5453);
        col += (n - 0.5) / 255.0 * 1.5;
        // letterbox + fade
        float lb = step(abs(cc.y), 0.5 - uLetter * 0.11);
        col *= lb * (1.0 - uFade);
        gl_FragColor = vec4(col, 1.0);
      }`, {
      tObscurance: { value: null }, uObscurance: { value: 0 }, uFar: { value: 1000 }, uFocus: { value: 0 },
      tMap: { value: null }, tBloom: { value: null }, tRays: { value: null }, tDepth: { value: null }, uNear: { value: 0.1 },
      tEye: { value: null }, uBase: { value: 1 }, uAdapt: { value: true }, uBloom: { value: 1 }, uSat: { value: 1 }, uContrast: { value: 1 }, uVig: { value: 0.4 },
      uHurt: { value: 0 }, uHurtEdge: { value: 0 }, uDesat: { value: 0 }, uSpeed: { value: 0 }, uFade: { value: 0 }, uLetter: { value: 0 }, uChroma: { value: 0 },
      uRays: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 }, uSharp: { value: 0 }, uTexel: { value: new THREE.Vector2() },
      uFlash: { value: new THREE.Vector4() }, uLift: { value: new THREE.Vector4() }, uVib: { value: 0 }, uTint: { value: new THREE.Color() }, uShadowTint: { value: new THREE.Color() },
      uHighTint: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() },
    });
    this.mFinal.vertexShader = gradeVertex;
    this.mUp.blending = THREE.AdditiveBlending;
    this.mUp.transparent = true;
    this.resize();
    this.compilePost();
  }

  /** Submit the fixed passes while the world is still being built. */
  private compilePost() {
    const gl = this.gl, previous = gl.getRenderTarget(), material = this.fsMesh.material;
    try {
      const passes = [this.meter.material, this.meter.adapt];
      if (this.rtObscurance) passes.push(this.mObscurance);
      if (this.quality.bloom) passes.push(this.mPre, this.mDown, this.mUp);
      if (this.quality.godrays) passes.push(this.mRaysMask, this.mRaysBlur);
      this.fsMesh.material = passes;
      gl.setRenderTarget(this.rtBloom.at(-1) ?? this.rtMain);
      gl.compile(this.fsScene, this.fsCam);
      if (this.quality.name !== 'low') this.frame.prepare(gl);
      // Room probes use a linear cube target. Compile without fetching an HDR.
      new THREE.PMREMGenerator(gl).compileEquirectangularShader();
      this.fsMesh.material = this.mFinal;
      gl.setRenderTarget(null);
      gl.compile(this.fsScene, this.fsCam);
    } finally {
      this.fsMesh.material = material;
      gl.setRenderTarget(previous);
    }
  }

  setQuality(q: Quality) { this.quality = q; this.pacing.reset(); this.resScale = 1; this.resize(true); }

  setAdaptive(enabled: boolean) {
    this.autoRes = enabled;
    this.pacing.reset();
    if (this.resScale !== 1) { this.resScale = 1; this.resize(); }
  }

  resize(force = false) {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth), h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, this.quality.maxPixelRatio) * this.resScale;
    if (!force && w === this.width && h === this.height && Math.abs(pr - this.pixelRatio) < 0.01) return;
    if (w !== this.width || h !== this.height) this.pacing.reset();
    this.width = w; this.height = h; this.pixelRatio = pr;
    this.gl.setPixelRatio(pr);
    this.gl.setSize(w, h, false);
    const pw = Math.max(2, Math.floor(w * pr)), ph = Math.max(2, Math.floor(h * pr));
    this.rtMain?.dispose();
    const depthTex = new THREE.DepthTexture(pw, ph);
    depthTex.type = THREE.UnsignedIntType;
    this.rtMain = new THREE.WebGLRenderTarget(pw, ph, {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat, samples: this.quality.msaa, depthBuffer: true, depthTexture: depthTex,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    });
    for (const rt of this.rtBloom) rt.dispose();
    this.rtBloom = [];
    let bw = Math.floor(pw / 2), bh = Math.floor(ph / 2);
    this.rtObscurance?.dispose();
    this.rtObscurance = undefined;
    if (this.quality.name !== 'low') {
      const ultra = this.quality.name === 'ultra', medium = this.quality.name === 'medium';
      const taps = ultra ? 12 : medium ? 7 : 9;
      if (this.mObscurance.defines.AO_TAPS !== taps) {
        this.mObscurance.defines.AO_TAPS = taps;
        this.mObscurance.needsUpdate = true;
      }
      // Keep a four-tap depth-aware resolve even on large Retina displays.
      const budget = ultra ? 360000 : medium ? 110000 : 190000;
      const scale = Math.min(ultra ? .5 : .42, Math.sqrt(budget/(pw*ph)));
      this.rtObscurance = new THREE.WebGLRenderTarget(Math.max(1,Math.round(pw*scale)), Math.max(1,Math.round(ph*scale)), {
        type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false,
        minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter
      });
    }
    for (let i = 0; i < 6 && bw > 4 && bh > 4; i++) {
      this.rtBloom.push(new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
      bw = Math.floor(bw / 2); bh = Math.floor(bh / 2);
    }
    this.rtRays?.dispose(); this.rtRays2?.dispose();
    const rw = Math.max(2, Math.floor(pw / 4)), rh = Math.max(2, Math.floor(ph / 4));
    const ro = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const;
    this.rtRays = new THREE.WebGLRenderTarget(rw, rh, ro);
    this.rtRays2 = new THREE.WebGLRenderTarget(rw, rh, ro);
  }

  private pendingPrograms = false;

  /** The world draws into a linear target. Compiling for the sRGB canvas would link
   * another set of programs on the first frame and again as the camera turns. */
  prepareWorld(scene: THREE.Scene, camera: THREE.PerspectiveCamera, variants?: () => void) {
    const gl = this.gl, previous = gl.getRenderTarget();
    try {
      gl.setRenderTarget(this.rtMain);
      variants?.();
      const materials = gl.compile(scene, camera);
      this.pendingPrograms = true;
      return materials;
    } finally {
      gl.setRenderTarget(previous);
    }
  }

  private pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.fsMesh.material = mat;
    this.gl.setRenderTarget(target);
    this.gl.render(this.fsScene, this.fsCam);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, dt: number) {
    this.time += dt;
    const gl = this.gl, p = this.post, q = this.quality;
    // Resolve Three's first-use diagnostics and reflection together, before
    // the first draw can queue uploads between blocking program lookups.
    if (this.pendingPrograms) {
      for (const program of gl.info.programs ?? []) program.getUniforms();
      this.pendingPrograms = false;
    }
    gl.info.reset();
    gl.setRenderTarget(this.rtMain);
    gl.render(scene, camera);
    const saveShadow = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    // copy the frame for reflections, then draw the water over it (before anything measures or grades the frame)
    this.frame.after(gl, this.rtMain, camera, q.name, YARD[16], YARD[22] > 0, this.time);
    this.meter.update(gl, (m, t) => this.pass(m, t), this.rtMain.texture, p.exposure, p.eye, p.eyeHold, dt);

    if (this.rtObscurance && p.obscurance > 0) {
      const u = this.mObscurance.uniforms;
      u.tDepth.value = this.rtMain.depthTexture;
      u.uClip.value.set(camera.near, camera.far);
      u.uPixel.value.set(1/this.rtMain.width, 1/this.rtMain.height);
      u.uHalfFrustum.value.set(1/camera.projectionMatrix.elements[0], 1/camera.projectionMatrix.elements[5]);
      this.pass(this.mObscurance, this.rtObscurance);
    }

    // bloom
    const B = this.rtBloom;
    if (q.bloom && B.length > 1) {
      this.mPre.uniforms.tMap.value = this.rtMain.texture;
      this.mPre.uniforms.uTexel.value.set(0.5 / B[0].width, 0.5 / B[0].height);
      this.pass(this.mPre, B[0]);
      for (let i = 1; i < B.length; i++) {
        this.mDown.uniforms.tMap.value = B[i - 1].texture;
        this.mDown.uniforms.uTexel.value.set(1 / B[i - 1].width, 1 / B[i - 1].height);
        this.pass(this.mDown, B[i]);
      }
      // upsample chain accumulates into the larger mips (additive blend of blurred lower mip)
      for (let i = B.length - 1; i > 0; i--) {
        this.mUp.uniforms.tMap.value = B[i].texture;
        this.mUp.uniforms.tAdd.value = B[i].texture;
        this.mUp.uniforms.uMix.value = 1;
        // each wider octave adds less: a glow hugs its source instead of fogging the frame
        this.mUp.uniforms.uGain.value = this.post.bloomSpread;
        this.mUp.uniforms.uTexel.value.set(1 / B[i].width, 1 / B[i].height);
        gl.autoClear = false;
        this.pass(this.mUp, B[i - 1]);
        gl.autoClear = true;
      }
    }
    // god rays
    let rays = 0;
    if (q.godrays && p.sunScreen.z > 0.01 && p.godrays > 0.01) {
      rays = p.godrays * p.sunScreen.z;
      this.mRaysMask.uniforms.tDepth.value = this.rtMain.depthTexture;
      this.mRaysMask.uniforms.tMap.value = this.rtMain.texture;
      this.mRaysMask.uniforms.uSun.value.copy(p.sunScreen);
      this.mRaysMask.uniforms.uAspect.value = this.width / this.height;
      this.pass(this.mRaysMask, this.rtRays);
      const steps = [0.085, 0.085 / 8, 0.085 / 64];
      let src = this.rtRays, dst = this.rtRays2;
      for (let i = 0; i < 2; i++) {
        this.mRaysBlur.uniforms.tMap.value = src.texture;
        this.mRaysBlur.uniforms.uSun.value.copy(p.sunScreen);
        this.mRaysBlur.uniforms.uStep.value = steps[i];
        this.mRaysBlur.uniforms.uSeed.value = i * 17.0;
        this.pass(this.mRaysBlur, dst);
        const t = src; src = dst; dst = t;
      }
      this.mFinal.uniforms.tRays.value = src.texture;
    }
    const u = this.mFinal.uniforms;
    u.tObscurance.value = this.rtObscurance?.texture ?? null;
    u.uObscurance.value = this.rtObscurance ? p.obscurance : 0;
    u.uFar.value = camera.far;
    u.uFocus.value = q.name === 'low' ? 0 : p.focus;
    u.tMap.value = this.rtMain.texture;
    u.tDepth.value = this.rtMain.depthTexture; u.uNear.value = camera.near;
    u.tBloom.value = B.length ? B[0].texture : null;
    u.uBase.value = p.exposure;
    u.uAdapt.value = this.meter.enabled;
    u.tEye.value = this.meter.enabled ? this.meter.texture : null;
    u.uBloom.value = q.bloom ? p.bloom : 0; u.uSat.value = p.saturation; u.uContrast.value = p.contrast;
    u.uVig.value = p.vignette; u.uHurt.value = p.hurt; u.uHurtEdge.value = p.hurtEdge; u.uDesat.value = p.desat; u.uSpeed.value = p.speed; u.uFade.value = p.fade;
    u.uLetter.value = p.letterbox; u.uChroma.value = p.chroma; u.uRays.value = rays; u.uTime.value = this.time % 100;
    u.uAspect.value = this.width / this.height;
    // the more the browser has to stretch the canvas to the screen, the more sharpening it needs
    const stretch = (window.devicePixelRatio || 1) / Math.max(this.pixelRatio, 0.01);
    u.uSharp.value = q.sharpen * (0.5 + 0.5 * clamp(stretch - 1, 0, 1));
    u.uTexel.value.set(1 / this.rtMain.width, 1 / this.rtMain.height);
    u.uFlash.value.copy(p.flash); u.uLift.value.copy(p.lift); u.uVib.value = p.vibrance; u.uTint.value.copy(p.tint); u.uShadowTint.value.copy(p.shadowTint); u.uHighTint.value.copy(p.highTint);
    u.uSunCol.value.copy(p.sunColor);
    this.pass(this.mFinal, null);
    if (this.autoRes) this.submission = (performance.now() - this.submissionStart) / 1000;
    gl.shadowMap.autoUpdate = saveShadow;
  }

  /** Feed frame time (s) for dynamic resolution. */
  private submissionStart = 0;
  private submission = Infinity;
  tickPerf(frameSec: number) {
    if (!this.autoRes) return;
    this.submissionStart = performance.now();
    const next = this.pacing.sample(frameSec, this.submissionStart, this.resScale, this.submission);
    if (next !== this.resScale) { this.resScale = next; this.resize(); }
  }
}
