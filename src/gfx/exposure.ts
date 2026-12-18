import * as THREE from 'three';

/**
 * The eye. A light meter reads the scene before exposure and tone mapping, and an exposure
 * multiplier (`eye`) eases toward whatever would put the frame's mean on the key, inside bounds the
 * colour script sets per hour and place. Walking out of the sun into an alley or under a roof, the
 * picture opens up over most of a second; walking back out it stops down again.
 *
 * The meter is a 16 x 32 target of mean log2 luminance (16 taps a cell over the whole frame), drawn
 * and read back every 8th frame: one small draw and one asynchronous 2 kB read, no stall. The centre
 * of the frame counts double. Two numbers come out of it: the frame's log-average, and the
 * log-average of its brightest eighth, which keeps a sunlit wall from burning when the rest of the
 * frame is in shade.
 *
 * Traps this handles: a talk shot is not a scene (a pale coat in close-up would stop the picture
 * down), so `hold` narrows the eye to a small band; and a darker albedo barely shows under an
 * adapting eye, so `lock` pins the multiplier for judging materials.
 */
const W = 16, H = 32, EVERY = 8;
/** log2 luminance range the 8-bit cells hold: 2^-10 (black) to 2^4 */
const LOG_MIN = -10, LOG_SPAN = 14;

export interface EyeBounds {
  /** where the eye wants the frame's log-average luminance to land, after exposure (linear) */
  key: number;
  /** ...and its brightest eighth, at most */
  top: number;
  /** the multiplier's range */
  lo: number; hi: number;
}

export class ExposureMeter {
  /** the multiplier on the colour script's exposure, eased */
  eye = 1;
  /** what the meter last saw, linear, before exposure: the frame's log-average and that of its brightest eighth (0: no read yet) */
  seen = 0; seenTop = 0;
  /** where the eye is heading */
  target = 1;
  enabled = true;
  /** dev: pin the multiplier (null: adapt). Judge albedo and light with this set to 1. */
  lock: number | null = null;
  /** seconds to cover about two thirds of a change */
  time = 0.7;
  private rt = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false,
  });
  private buf = new Uint8Array(W * H * 4);
  private logs = new Float32Array(W * H);
  private frame = 0;
  private busy = false;
  readonly material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tMap: { value: null } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform sampler2D tMap;
      void main() {
        float sum = 0.0;
        for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
          vec2 o = (vec2(float(i), float(j)) + 0.5) * 0.25 - 0.5;
          vec3 c = texture2D(tMap, vUv + o * vec2(${(1 / W).toFixed(6)}, ${(1 / H).toFixed(6)})).rgb;
          // (a lamp or the sun's disc is a point, not the scene: it counts as a bright wall, no more)
          sum += log2(clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), ${Math.pow(2, LOG_MIN).toFixed(6)}, 8.0));
        }
        gl_FragColor = vec4(vec3((sum / 16.0 - ${LOG_MIN.toFixed(1)}) / ${LOG_SPAN.toFixed(1)}), 1.0);
      }`,
  });

  /**
   * Call once a frame after the scene is drawn. `draw` runs a full-screen pass with the given
   * material into the given target; `exposure` is the colour script's own, `hold` is 0..1 for a talk shot.
   */
  update(gl: THREE.WebGLRenderer, draw: (m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget) => void,
    scene: THREE.Texture, exposure: number, b: EyeBounds, hold: number, dt: number) {
    if (!this.enabled) { this.eye = 1; return; }
    if (this.frame++ % EVERY === 0 && !this.busy) {
      this.material.uniforms.tMap.value = scene;
      draw(this.material, this.rt);
      this.busy = true;
      gl.readRenderTargetPixelsAsync(this.rt, 0, 0, W, H, this.buf)
        .then(() => { this.busy = false; this.read(); }, () => { this.busy = false; });
    }
    if (this.seen > 0) {
      const base = Math.max(exposure, 1e-3);
      let want = Math.min(b.key / (this.seen * base), b.top / (this.seenTop * base));
      // a talk shot holds the exposure the scene had: a face, a pale coat or a dark wall behind it is not the scene
      const lo = b.lo + (Math.min(Math.max(this.eye, 0.9), 1.12) - b.lo) * hold, hi = b.hi + (Math.min(Math.max(this.eye, 0.9), 1.12) - b.hi) * hold;
      want = Math.min(hi, Math.max(lo, want));
      this.target = want;
    }
    if (this.lock !== null) { this.eye = this.lock; return; }
    // the eye closes faster than it opens
    const rate = (this.target < this.eye ? 1.5 : 1) * (1.05 / Math.max(this.time, 0.05));
    this.eye += (this.target - this.eye) * Math.min(1, dt * rate);
  }

  private read() {
    const buf = this.buf, logs = this.logs;
    let sum = 0, wsum = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const l = (buf[(j * W + i) * 4] / 255) * LOG_SPAN + LOG_MIN;
      logs[j * W + i] = l;
      // the middle of the frame counts double
      const w = i >= W / 4 && i < (W * 3) / 4 && j >= H / 4 && j < (H * 3) / 4 ? 2 : 1;
      sum += l * w; wsum += w;
    }
    this.seen = Math.pow(2, sum / wsum);
    logs.sort();
    const n = (W * H) >> 3;
    let top = 0;
    for (let k = W * H - n; k < W * H; k++) top += logs[k];
    this.seenTop = Math.pow(2, top / n);
  }

  dispose() { this.rt.dispose(); this.material.dispose(); }
}
