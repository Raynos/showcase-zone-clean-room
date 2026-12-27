import * as THREE from 'three';

/**
 * The first pass keeps the original 16 x 32 log-luminance grid and byte
 * quantisation. Adapt on the GPU so no buffer copy has to wait behind a
 * world draw. Each reading starts affecting the following frame.
 */
// The integer reduction below also uses this grid shape and centre bounds.
const W = 16, H = 32, EVERY = 8;
const LOG_MIN = -10, LOG_SPAN = 14;

export interface EyeBounds {
  /** where the eye wants the frame's log-average luminance to land, after exposure (linear) */
  key: number;
  /** ...and its brightest eighth, at most */
  top: number;
  /** the multiplier's range */
  lo: number; hi: number;
}


const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Four RGBA8 texels hold the exact float bits of eye, mean, highlights,
// and target. Also works on phones with only half-float colour attachments.
const historyTexel = /* glsl */ `
  uniform highp sampler2D tEye;
  float history(int i) {
    uvec4 b = uvec4(round(texelFetch(tEye, ivec2(i,0), 0) * 255.0));
    return uintBitsToFloat(b.r | (b.g << 8) | (b.b << 16) | (b.a << 24));
  }`;

export const gradeVertex = /* glsl */ `
  ${historyTexel}
  varying vec2 vUv;
  varying float uExposure;
  uniform float uBase;
  uniform bool uAdapt;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    uExposure = uBase * (uAdapt ? history(0) : 1.0);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const resolve = /* glsl */ `
  ${historyTexel}
  uniform highp sampler2D tCells;
  uniform bool fresh, initial;
  uniform vec4 bounds;
  uniform float base, hold, stepSize, pinned;

  int cell(int i) {
    return int(round(texelFetch(tCells, ivec2(i & 15, i >> 4), 0).r * 255.0));
  }

  // Find the brightest eighth by the two digits of each byte. All bins
  // above the cutoff count in full. Only the boundary bin needs detail.
  vec2 measure() {
    ivec2 bins[16];
    for (int i=0; i<16; i++) bins[i] = ivec2(0);
    int sum = 0;
    for (int i=0; i<512; i++) {
      int n = cell(i);
      int x = i & 15;
      sum += n * ((x>=4 && x<12 && i>=128 && i<384) ? 2 : 1);
      bins[n >> 4] += ivec2(1,n);
    }
    int left=64, top=0, edge=0;
    for (int b=15; b>=0; b--) {
      if (bins[b].x >= left) { edge=b; break; }
      left -= bins[b].x;
      top += bins[b].y;
    }
    int low[16];
    for (int i=0; i<16; i++) low[i] = 0;
    for (int i=0; i<512; i++) {
      int n = cell(i);
      if ((n >> 4) == edge) low[n & 15]++;
    }
    for (int b=15; b>=0; b--) {
      int count = min(left,low[b]);
      top += count*(edge*16+b);
      left -= count;
    }
    return exp2(vec2(float(sum)/640.0, float(top)/64.0) * (${LOG_SPAN.toFixed(1)} / 255.0) + ${LOG_MIN.toFixed(1)});
  }

  void main() {
    float eye = initial ? 1.0 : history(0);
    vec2 light = initial ? vec2(0.0) : vec2(history(1),history(2));
    if (fresh) light = measure();
    float want = 1.0;
    if (light.x>0.0) {
      vec2 key = bounds.xy / (light * base);
      // Talk shots narrow the bounds around the room's existing light.
      vec2 limits = mix(bounds.zw,vec2(clamp(eye,.9,1.12)),hold);
      want = clamp(min(key.x,key.y),limits.x,limits.y);
    }
    eye = pinned >= 0.0 ? pinned : mix(eye,want,min(1.0,stepSize*(want<eye?1.5:1.0)));
    uint v = floatBitsToUint(vec4(eye,light,want)[int(gl_FragCoord.x)]);
    gl_FragColor = vec4(uvec4(v,v>>8,v>>16,v>>24) & 255u) / 255.0;
  }`;

function bytes(width: number, height: number) {
  return new THREE.WebGLRenderTarget(width,height,{
    type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false,
  });
}

export class ExposureMeter {
  enabled = true;
  /** Pin exposure for lighting comparisons. Scene measurement continues. */
  lock: number | null = null;
  time = .7;
  private rt = bytes(W,H);
  private prev = bytes(4,1);
  private next = bytes(4,1);
  private frame = 0;
  get texture() { return this.prev.texture; }

  readonly material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tMap: { value: null } },
    vertexShader: vertex,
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

  readonly adapt = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: resolve,
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      tEye:{value:null}, tCells:{value:this.rt.texture}, fresh:{value:false}, initial:{value:true},
      bounds:{value:new THREE.Vector4()}, base:{value:1}, hold:{value:0}, stepSize:{value:0}, pinned:{value:-1},
    },
  });

  update(gl: THREE.WebGLRenderer, draw: (m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget) => void,
    scene: THREE.Texture, exposure: number, b: EyeBounds, hold: number, dt: number) {
    if (!this.enabled) { this.frame = this.inspected = 0; return; }
    if (this.frame % EVERY === 0) {
      this.material.uniforms.tMap.value = scene;
      draw(this.material,this.rt);
    }
    const u = this.adapt.uniforms;
    u.tEye.value = this.frame ? this.prev.texture : null;
    u.initial.value = this.frame === 0;
    u.fresh.value = this.frame % EVERY === 1;
    u.stepSize.value = 1.05 * dt / Math.max(this.time, .05);
    u.pinned.value = this.lock ?? -1;
    u.bounds.value.set(b.key,b.top,b.lo,b.hi);
    u.base.value = Math.max(exposure,1e-3);
    u.hold.value = hold;
    draw(this.adapt,this.next);
    const old = this.prev;
    this.prev = this.next;
    this.next = old;
    this.frame++;
    this.gl = gl;
  }

  // Diagnostics are opt-in. Normal frames sample the texture in the
  // fullscreen triangle's vertex shader, never on the main thread.
  private gl?: THREE.WebGLRenderer;
  private sample = new Uint8Array(16);
  private values = new DataView(this.sample.buffer);
  private inspected = 0;
  private inspect(i: number) {
    if (!this.gl || !this.frame) return i===1 || i===2 ? 0 : 1;
    if (this.inspected !== this.frame) {
      this.gl.readRenderTargetPixels(this.prev,0,0,4,1,this.sample);
      this.inspected = this.frame;
    }
    return this.values.getFloat32(i*4, true);
  }
  get eye() { return this.inspect(0); }
  get seen() { return this.inspect(1); }
  get seenTop() { return this.inspect(2); }
  get target() { return this.inspect(3); }

  dispose() {
    this.rt.dispose(); this.prev.dispose(); this.next.dispose();
    this.material.dispose(); this.adapt.dispose();
  }
}
