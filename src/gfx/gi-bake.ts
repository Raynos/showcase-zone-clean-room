import * as THREE from 'three';
import { TOWN } from '../world/layout';
import { installLighting, lampList } from './lighting';

/**
 * Bounce light. A place's own geometry is voxelised at load (one cell a metre), and the light its
 * surfaces throw back (the sun's, the sky's and the fixed lamps') is solved in that grid on the CPU,
 * a few milliseconds a frame, and handed to every lit material as one small 3D texture. No pass, no
 * draw, one fetch per fragment.
 *
 * What a fragment reads at its own position, a little out along its normal:
 *  - rgb: the irradiance of the light that has bounced at least once. A sunlit yard warms the wall
 *    beside it; an alley's far wall is lit by the one the sun reaches; a lamp's pool climbs the wall
 *    behind it and takes that wall's colour.
 *  - a: how much of the sky the spot can see (bible 2.6: ten rays out 15 m). The hemisphere light
 *    and the sky probe are turned down by it, so a roofed passage or a deep alley is no longer lit
 *    as if it stood in a field. Outside the grid both fade to "open sky, no bounce".
 *
 * The solve is a diffusion with coloured, reflecting walls: every lit face puts its radiosity
 * (albedo x direct light, with the direct light's visibility traced through the voxels) into the air
 * cell in front of it, and the air relaxes with a small loss per metre. Each solid neighbour hands
 * back its albedo's share, which is every further bounce at once. Light does not cross a solid cell,
 * so nothing leaks through a wall; solid cells themselves take the darkest of their open neighbours,
 * so what little a thin wall mixes is shade, never light.
 *
 * Three fields are kept apart for the place the player is in: sky bounce and lamp bounce (solved once)
 * and key-light bounce (solved again whenever the sun or moon has moved a few degrees). The texture is
 * their sum under the hour's colours, recomposed when those drift.
 */
export const GI = {
  /** strength of the bounce, and how far the hemisphere and the sky probe go down where no sky shows */
  gain: 2.2, gate: 0.5,
  /** the same for an interior: its hemisphere is the room's own fill and keeps its level */
  gainIn: 2.0,
  /** a lamp's pool is a small source: the relaxation, scaled for a lit wall or yard, gives it back this much too weak */
  lampK: 4,
  /** how far along its normal a fragment reads the grid, in cells */
  offset: 0.8,
  /** cells a place may have; a bigger place gets bigger cells */
  maxCells: 460000,
  /** milliseconds a frame the solve may take once the first one is done */
  budget: 1.5,
  on: true,
  /** dev: 0 the picture, 1 the bounce alone (x3) in place of the hemisphere, 2 the sky each spot sees */
  view: 0,
  /** costs, ms of CPU: voxelising every place at load; the fixed solve of the place entered (in one go); the last key-light solve and compose (sliced) */
  stats: { voxelMs: 0, solveMs: 0, relightMs: 0, cells: 0, lamps: 0, place: '', jobs: 0 },
};

/** largest irradiance the texture holds (stored as a square root) */
const GI_MAX = 4;
/** loss per relaxation step, and the share of a face's radiosity that enters the air cell in front of it */
const DECAY = 0.99, INJECT = 1 / 24;
const SWEEPS = 12;
const SKY_REACH = 15;

const GIBOX = new Float32Array(12);
const blank = new THREE.Data3DTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, 1);
blank.needsUpdate = true;
/** (see gfx/lighting.ts: three clones a texture uniform, but hands an array-like over by reference) */
const slot: { [i: number]: THREE.Texture; length: number } = { 0: blank, length: 1 };

let installed = false;
/** Patch the bounce read into three's lighting chunks, after the zone lighting. Call before any material is created. */
export function installGi() {
  if (installed) return;
  installed = true;
  installLighting();
  const C = THREE.ShaderChunk as Record<string, string>;
  C.lights_pars_begin += /* glsl */ `
uniform vec4 uGiBox[3];
uniform highp sampler3D uGiTex[1];
float gGiSky;`;
  const block = /* glsl */ `
gGiSky = 1.0;
#if defined( RE_IndirectDiffuse )
if ( uGiBox[2].z > 0.0 ) {
  vec3 yGq = ( gYardW + gYardN * uGiBox[1].w - uGiBox[0].xyz ) * uGiBox[1].xyz;
  vec3 yGe = min( yGq, 1.0 - yGq ) / uGiBox[1].xyz;
  // (bible 2.6: outside the grid it is open sky and no bounce, never black)
  float yGin = saturate( min( yGe.x, min( yGe.y, yGe.z ) ) / uGiBox[2].w );
  if ( yGin > 0.0 ) {
    vec4 yGi = texture( uGiTex[0], yGq );
    gGiSky = mix( 1.0, mix( 1.0 - uGiBox[2].y, 1.0, yGi.a ), yGin );
    // (in the open the hemisphere's ground colour already stands for the ground's bounce: the grid adds most where the sky is hidden)
    irradiance = irradiance * gGiSky + yGi.rgb * yGi.rgb * ( ${GI_MAX.toFixed(1)} * uGiBox[2].x * yGin * ( 1.0 - uGiBox[2].y * 1.1 * yGi.a ) );
    // dev views (GI.view): the bounce alone, or the sky each spot sees
    if ( uGiBox[0].w > 0.5 ) irradiance = uGiBox[0].w > 1.5 ? vec3( yGi.a * 2.0 ) : yGi.rgb * yGi.rgb * ${(GI_MAX * 3).toFixed(1)};
  }
}
#endif
`;
  const anchor = '#if defined( RE_IndirectDiffuse )\n  irradiance *= gYardAO;\n#endif';
  if (C.lights_fragment_begin.includes(anchor)) C.lights_fragment_begin = C.lights_fragment_begin.replace(anchor, block + anchor);
  else { console.error('gi: the zone lighting chunk changed, bounce light is appended after its occlusion'); C.lights_fragment_begin += block; }
  C.lights_fragment_maps += /* glsl */ `
#if defined( RE_IndirectDiffuse )
  iblIrradiance *= gGiSky;
#endif
#if defined( RE_IndirectSpecular )
  radiance *= 0.35 + 0.65 * gGiSky;
#endif`;
  for (const k in THREE.ShaderLib) {
    const lib = (THREE.ShaderLib as any)[k];
    if (lib.uniforms && lib.uniforms.ambientLightColor) { lib.uniforms.uGiBox = { value: GIBOX }; lib.uniforms.uGiTex = { value: slot }; }
  }
  const L = THREE.UniformsLib.lights as any;
  L.uGiBox = { value: GIBOX }; L.uGiTex = { value: slot };
}

// ---------------------------------------------------------------------------------------------
// Voxels
// ---------------------------------------------------------------------------------------------
/** one place: a box of cells with a one-cell border that stands for "outside" (open: light leaves, sky shows) */
class Vol {
  readonly nx: number; readonly ny: number; readonly nz: number; readonly n: number;
  /** 0 air, 1 solid, 2 the border */
  solid: Uint8Array;
  /** albedo of solid cells, 0..255 per channel */
  alb: Uint8Array;
  private sum: Float32Array | null; private cnt: Uint16Array | null;
  /** air cells, and those of them with a solid face beside them */
  air = new Uint32Array(0); near = new Uint32Array(0);
  vis: Uint8Array | null = null;
  skyB: Float32Array | null = null; lampB: Float32Array | null = null; keyB: Float32Array | null = null;
  data: Uint8Array; tex: THREE.Data3DTexture;
  constructor(readonly name: string, readonly x0: number, readonly y0: number, readonly z0: number,
    sx: number, sy: number, sz: number, readonly cell: number) {
    this.nx = Math.ceil(sx / cell) + 2; this.ny = Math.ceil(sy / cell) + 2; this.nz = Math.ceil(sz / cell) + 2;
    const n = (this.n = this.nx * this.ny * this.nz);
    this.solid = new Uint8Array(n); this.alb = new Uint8Array(n * 3);
    this.sum = new Float32Array(n * 3); this.cnt = new Uint16Array(n);
    this.data = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) this.data[i * 4 + 3] = 255;
    const t = (this.tex = new THREE.Data3DTexture(this.data, this.nx, this.ny, this.nz));
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
    t.unpackAlignment = 1; t.needsUpdate = true;
  }
  /** world position of the grid's low corner (the border's) */
  get ox() { return this.x0 - this.cell; } get oy() { return this.y0 - this.cell; } get oz() { return this.z0 - this.cell; }
  mark(x: number, y: number, z: number, r: number, g: number, b: number) {
    const c = this.cell, i = Math.floor((x - this.ox) / c), j = Math.floor((y - this.oy) / c), k = Math.floor((z - this.oz) / c);
    if (i < 1 || j < 1 || k < 1 || i > this.nx - 2 || j > this.ny - 2 || k > this.nz - 2) return;
    const o = i + this.nx * (j + this.ny * k);
    this.solid[o] = 1;
    const cnt = this.cnt!, sum = this.sum!;
    if (cnt[o] < 65535) { cnt[o]++; sum[o * 3] += r; sum[o * 3 + 1] += g; sum[o * 3 + 2] += b; }
  }
  /** Close the voxelisation: the ground under a surface place, the border, albedo, the lists of air cells. */
  seal(ground: ((x: number, z: number) => number) | null) {
    const { nx, ny, nz, cell, solid, alb } = this, sum = this.sum!, cnt = this.cnt!;
    if (ground) for (let k = 1; k < nz - 1; k++) for (let i = 1; i < nx - 1; i++) {
      const h = ground(this.ox + (i + 0.5) * cell, this.oz + (k + 0.5) * cell);
      for (let j = 1; j < ny - 1; j++) {
        if (this.oy + (j + 0.5) * cell >= h) break;
        solid[i + nx * (j + ny * k)] = 1;
      }
    }
    let nAir = 0, nNear = 0;
    const sxy = nx * ny;
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const o = i + nx * (j + ny * k);
      if (i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1) { solid[o] = 2; continue; }
      if (solid[o]) {
        const c = cnt[o];
        // (vertex colour is a tint over a texture: paving and stone give back about three quarters of it; bare ground is pale stone and earth)
        const r = c ? (sum[o * 3] / c) * 0.78 : 0.4, g = c ? (sum[o * 3 + 1] / c) * 0.78 : 0.36, b = c ? (sum[o * 3 + 2] / c) * 0.78 : 0.3;
        alb[o * 3] = Math.round(Math.min(0.75, Math.max(0.03, r)) * 255);
        alb[o * 3 + 1] = Math.round(Math.min(0.75, Math.max(0.03, g)) * 255);
        alb[o * 3 + 2] = Math.round(Math.min(0.75, Math.max(0.03, b)) * 255);
      } else nAir++;
    }
    this.sum = null; this.cnt = null;
    const air = (this.air = new Uint32Array(nAir));
    nAir = 0;
    for (let o = 0; o < this.n; o++) if (!solid[o]) air[nAir++] = o;
    const near = new Uint32Array(nAir);
    for (let a = 0; a < nAir; a++) {
      const o = air[a];
      if (solid[o - 1] === 1 || solid[o + 1] === 1 || solid[o - nx] === 1 || solid[o + nx] === 1 || solid[o - sxy] === 1 || solid[o + sxy] === 1) near[nNear++] = o;
    }
    this.near = near.slice(0, nNear);
  }
  /** Is there a solid cell within `maxT` cells of (px, py, pz) (in cells) along (dx, dy, dz)? The border is open. */
  blocked(px: number, py: number, pz: number, dx: number, dy: number, dz: number, maxT: number): boolean {
    const nx = this.nx, sxy = nx * this.ny, solid = this.solid;
    const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
    let o = ix + nx * iy + sxy * iz;
    const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? nx : -nx, stepZ = dz > 0 ? sxy : -sxy;
    const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity, tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity, tdz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
    let tx = dx !== 0 ? (dx > 0 ? ix + 1 - px : px - ix) * tdx : Infinity;
    let ty = dy !== 0 ? (dy > 0 ? iy + 1 - py : py - iy) * tdy : Infinity;
    let tz = dz !== 0 ? (dz > 0 ? iz + 1 - pz : pz - iz) * tdz : Infinity;
    for (;;) {
      let t: number;
      if (tx < ty && tx < tz) { t = tx; tx += tdx; o += stepX; }
      else if (ty < tz) { t = ty; ty += tdy; o += stepY; }
      else { t = tz; tz += tdz; o += stepZ; }
      if (t > maxT) return false;
      const s = solid[o];
      if (s === 1) return true;
      if (s === 2) return false;
    }
  }
}

const vols = new Map<string, Vol>();

/**
 * Takes the static world's triangles as the chunk builder packs them (world/chunks.ts) and voxelises the
 * places that get bounce light: the town on the surface, and each interior by the box of its own geometry.
 */
export class GiCollector {
  private boxes = new Map<string, number[]>();
  private t0 = performance.now();
  constructor(private ground: ((x: number, z: number) => number) | null, private colorMax: number) {}
  /** First pass: an interior primitive's box (x0 y0 z0 x1 y1 z1 at `o` of `B`), by its group's name. */
  bounds(group: string, B: ArrayLike<number>, o: number) {
    const id = group.split('_')[0];
    let b = this.boxes.get(id);
    if (!b) { b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; this.boxes.set(id, b); }
    for (let k = 0; k < 3; k++) { if (B[o + k] < b[k]) b[k] = B[o + k]; if (B[o + 3 + k] > b[3 + k]) b[3 + k] = B[o + 3 + k]; }
  }
  /** Between the passes: lay out the grids. */
  begin() {
    const fit = (name: string, x0: number, y0: number, z0: number, sx: number, sy: number, sz: number) => {
      let cell = 1;
      while ((sx / cell + 2) * (sy / cell + 2) * (sz / cell + 2) > GI.maxCells) cell += 0.25;
      vols.set(name, new Vol(name, x0, y0, z0, sx, sy, sz, cell));
    };
    if (this.ground) {
      const x0 = TOWN.x0 - 8, x1 = TOWN.x1 + 10, z0 = TOWN.z0 - 6, z1 = TOWN.z1 + 6;
      let lo = Infinity;
      for (let z = z0; z <= z1; z += 4) for (let x = x0; x <= x1; x += 4) lo = Math.min(lo, this.ground(x, z));
      fit('', x0, Math.floor(lo) - 1, z0, x1 - x0, 24, z1 - z0);
    }
    for (const [id, b] of this.boxes) {
      if (!(b[3] > b[0])) continue;
      fit(id, b[0] - 0.5, b[1] - 0.5, b[2] - 0.5, b[3] - b[0] + 1, Math.min(b[4] - b[1] + 1, 60), b[5] - b[2] + 1);
    }
  }
  /** Second pass: the triangles `I[i0 .. i0 + n)` of a solid primitive, positions `P`, packed colours `CE`. */
  prim(group: string, P: ArrayLike<number>, CE: ArrayLike<number>, I: ArrayLike<number>, i0: number, n: number) {
    const V = vols.get(group.split('_')[0]);
    if (!V) return;
    const cm = this.colorMax / (255 * 255), step = V.cell * 0.4;
    const X0 = V.x0, Y0 = V.y0, Z0 = V.z0, X1 = V.ox + (V.nx - 1) * V.cell, Y1 = V.oy + (V.ny - 1) * V.cell, Z1 = V.oz + (V.nz - 1) * V.cell;
    for (let i = i0, e = i0 + n; i < e; i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2], a3 = a * 3, b3 = b * 3, c3 = c * 3;
      const ax = P[a3], ay = P[a3 + 1], az = P[a3 + 2], bx = P[b3], by = P[b3 + 1], bz = P[b3 + 2], cx = P[c3], cy = P[c3 + 1], cz = P[c3 + 2];
      if (Math.max(ax, bx, cx) < X0 || Math.min(ax, bx, cx) > X1 || Math.max(az, bz, cz) < Z0 || Math.min(az, bz, cz) > Z1
        || Math.max(ay, by, cy) < Y0 || Math.min(ay, by, cy) > Y1) continue;
      const a4 = a * 4, b4 = b * 4, c4 = c * 4;
      const r = (CE[a4] * CE[a4] + CE[b4] * CE[b4] + CE[c4] * CE[c4]) * cm / 3;
      const g = (CE[a4 + 1] * CE[a4 + 1] + CE[b4 + 1] * CE[b4 + 1] + CE[c4 + 1] * CE[c4 + 1]) * cm / 3;
      const bl = (CE[a4 + 2] * CE[a4 + 2] + CE[b4 + 2] * CE[b4 + 2] + CE[c4 + 2] * CE[c4 + 2]) * cm / 3;
      const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az;
      const len = Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz), Math.hypot(wx - ux, wy - uy, wz - uz));
      const nu = Math.min(160, Math.max(1, Math.ceil(len / step)));
      for (let u = 0; u <= nu; u++) for (let w = 0, we = nu - u; w <= we; w++) {
        const s = u / nu, t = w / nu;
        V.mark(ax + ux * s + wx * t, ay + uy * s + wy * t, az + uz * s + wz * t, r, g, bl);
      }
    }
  }
  finish() {
    let cells = 0;
    for (const V of vols.values()) { V.seal(V.name === '' ? this.ground : null); cells += V.n; }
    GI.stats.voxelMs = Math.round(performance.now() - this.t0);
    GI.stats.cells = cells;
    giShow(null);
  }
}

// ---------------------------------------------------------------------------------------------
// The solve
// ---------------------------------------------------------------------------------------------
/** ten directions over the upper hemisphere (x, y, z, weight): the zenith, four high, five low */
const SKY_RAYS: number[] = [];
{
  const add = (az: number, el: number) => SKY_RAYS.push(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az), Math.sin(el));
  add(0, Math.PI / 2);
  for (let k = 0; k < 4; k++) add(0.6 + (k * Math.PI) / 2, 1.0);
  for (let k = 0; k < 5; k++) add(0.2 + (k * Math.PI * 2) / 5, 0.45);
  let w = 0;
  for (let k = 3; k < SKY_RAYS.length; k += 4) w += SKY_RAYS[k];
  for (let k = 3; k < SKY_RAYS.length; k += 4) SKY_RAYS[k] /= w;
}
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** How much sky each air cell sees. A cell above everything within reach sees all of it and casts no rays. */
function* skyVis(V: Vol): Generator<void> {
  const { nx, ny, nz, solid, air } = V, sxy = nx * ny, reach = SKY_REACH / V.cell;
  const vis = (V.vis = new Uint8Array(V.n).fill(255));
  if (V.name !== '') return;
  // the highest solid cell of each column, then of everything within reach of the column
  const top = new Int16Array(nx * nz), roof = new Int16Array(nx * nz), tmp = new Int16Array(nx * nz);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    let t = 0;
    for (let j = ny - 2; j >= 1; j--) if (solid[i + nx * j + sxy * k] === 1) { t = j; break; }
    top[k * nx + i] = t;
  }
  const R = Math.ceil(reach);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let m = 0; for (let d = Math.max(0, i - R), e = Math.min(nx - 1, i + R); d <= e; d++) m = Math.max(m, top[k * nx + d]); tmp[k * nx + i] = m; }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let m = 0; for (let d = Math.max(0, k - R), e = Math.min(nz - 1, k + R); d <= e; d++) m = Math.max(m, tmp[d * nx + i]); roof[k * nx + i] = m; }
  yield;
  for (let a = 0; a < air.length; a++) {
    const o = air[a], i = o % nx, j = ((o / nx) | 0) % ny, k = (o / sxy) | 0;
    if (j > roof[k * nx + i]) continue;
    let v = 0;
    for (let r = 0; r < SKY_RAYS.length; r += 4) if (!V.blocked(i + 0.5, j + 0.5, k + 0.5, SKY_RAYS[r], SKY_RAYS[r + 1], SKY_RAYS[r + 2], reach)) v += SKY_RAYS[r + 3];
    vis[o] = Math.round(v * 255);
    if ((a & 4095) === 0) yield;
  }
}

/** Relax a field of injected radiosity `F` (rgb per cell) through the air, in place. */
function* relax(V: Vol, F: Float32Array): Generator<void> {
  const { nx, solid, alb, air } = V, sxy = nx * V.ny, S = F.slice(), k6 = DECAY / 6, a255 = 1 / 255;
  const nb = [1, -1, nx, -nx, sxy, -sxy];
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    const back = sweep & 1;
    for (let a = 0, n = air.length; a < n; a++) {
      const o = air[back ? n - 1 - a : a], o3 = o * 3;
      const fr = F[o3], fg = F[o3 + 1], fb = F[o3 + 2];
      let r = 0, g = 0, b = 0;
      for (let q = 0; q < 6; q++) {
        const u = o + nb[q], s = solid[u];
        if (s === 0) { const u3 = u * 3; r += F[u3]; g += F[u3 + 1]; b += F[u3 + 2]; }
        // a wall hands back its albedo's share of what reached it: every further bounce at once
        else if (s === 1) { const u3 = u * 3; r += fr * alb[u3] * a255; g += fg * alb[u3 + 1] * a255; b += fb * alb[u3 + 2] * a255; }
      }
      F[o3] = S[o3] + r * k6; F[o3 + 1] = S[o3 + 1] + g * k6; F[o3 + 2] = S[o3 + 2] + b * k6;
      if ((a & 32767) === 0) yield;
    }
  }
}

/** The sky's light on every face that sees sky, thrown back. */
function* skyBounce(V: Vol): Generator<void> {
  const F = new Float32Array(V.n * 3);
  if (V.name === '') {
    const { nx, solid, alb, near } = V, sxy = nx * V.ny, vis = V.vis!, nb = [1, -1, nx, -nx, sxy, -sxy], a255 = INJECT / 255;
    for (let a = 0; a < near.length; a++) {
      const o = near[a], v = vis[o] / 255;
      if (v <= 0) continue;
      for (let q = 0; q < 6; q++) {
        const u = o - nb[q];
        if (solid[u] !== 1) continue;
        // (a face that looks up sees the whole of the sky its cell does, a wall half of it)
        const e = v * (0.5 + 0.5 * FACES[q][1]), u3 = u * 3;
        F[o * 3] += alb[u3] * a255 * e; F[o * 3 + 1] += alb[u3 + 1] * a255 * e; F[o * 3 + 2] += alb[u3 + 2] * a255 * e;
      }
    }
    yield;
    yield* relax(V, F);
  }
  V.skyB = F;
}

/** The fixed lamps' light on every face that sees them, thrown back: seven numbers a lamp (gfx/lighting.ts). */
function* lampBounce(V: Vol): Generator<void> {
  const F = new Float32Array(V.n * 3);
  const { nx, ny, nz, cell, solid, alb } = V, sxy = nx * ny, nb = [1, -1, nx, -nx, sxy, -sxy], a255 = INJECT / 255;
  const L = lampList();
  let used = 0;
  for (let l = 0; l < L.length; l += 7) {
    const lx = (L[l] - V.ox) / cell, ly = (L[l + 1] - V.oy) / cell, lz = (L[l + 2] - V.oz) / cell, reach = L[l + 6] / cell;
    if (lx < 1 || ly < 1 || lz < 1 || lx > nx - 1 || ly > ny - 1 || lz > nz - 1) continue;
    used++;
    const cr = L[l + 3], cg = L[l + 4], cb = L[l + 5];
    const i0 = Math.max(1, Math.floor(lx - reach)), i1 = Math.min(nx - 2, Math.ceil(lx + reach));
    const j0 = Math.max(1, Math.floor(ly - reach)), j1 = Math.min(ny - 2, Math.ceil(ly + reach));
    const k0 = Math.max(1, Math.floor(lz - reach)), k1 = Math.min(nz - 2, Math.ceil(lz + reach));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const o = i + nx * j + sxy * k;
      if (solid[o]) continue;
      if (solid[o - 1] !== 1 && solid[o + 1] !== 1 && solid[o - nx] !== 1 && solid[o + nx] !== 1 && solid[o - sxy] !== 1 && solid[o + sxy] !== 1) continue;
      const dx = lx - (i + 0.5), dy = ly - (j + 0.5), dz = lz - (k + 0.5), d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= reach * reach) continue;
      const d = Math.sqrt(d2), win = 1 - d2 / (reach * reach);
      // a lamp bolted to a wall is not hidden by that wall: the ray stops a cell short of it
      if (d > 1.5 && V.blocked(i + 0.5, j + 0.5, k + 0.5, dx / d, dy / d, dz / d, d - 1.2)) continue;
      const m2 = d2 * cell * cell, f = (13 * win * win) / (m2 + 3), inv = 1 / Math.max(d, 1e-3);
      for (let q = 0; q < 6; q++) {
        const u = o - nb[q];
        if (solid[u] !== 1) continue;
        const ndl = (FACES[q][0] * dx + FACES[q][1] * dy + FACES[q][2] * dz) * inv;
        if (ndl <= 0) continue;
        const e = f * ndl * a255, u3 = u * 3;
        F[o * 3] += alb[u3] * cr * e; F[o * 3 + 1] += alb[u3 + 1] * cg * e; F[o * 3 + 2] += alb[u3 + 2] * cb * e;
      }
    }
    if ((used & 7) === 0) yield;
  }
  GI.stats.lamps = used;
  yield* relax(V, F);
  V.lampB = F;
}

/** The key light's (sun or moon, white, unit strength) on every face it reaches, thrown back. */
function* keyBounce(V: Vol, dir: THREE.Vector3): Generator<void> {
  const F = new Float32Array(V.n * 3);
  if (V.name === '' && dir.y > 0.02) {
    const { nx, ny, solid, alb, near } = V, sxy = nx * ny, nb = [1, -1, nx, -nx, sxy, -sxy], a255 = INJECT / 255;
    const far = 90 / V.cell;
    for (let a = 0; a < near.length; a++) {
      const o = near[a], i = o % nx, j = ((o / nx) | 0) % ny, k = (o / sxy) | 0;
      if (!V.blocked(i + 0.5, j + 0.5, k + 0.5, dir.x, dir.y, dir.z, far)) {
        for (let q = 0; q < 6; q++) {
          const u = o - nb[q];
          if (solid[u] !== 1) continue;
          const ndl = FACES[q][0] * dir.x + FACES[q][1] * dir.y + FACES[q][2] * dir.z;
          if (ndl <= 0) continue;
          const e = ndl * a255, u3 = u * 3;
          F[o * 3] += alb[u3] * e; F[o * 3 + 1] += alb[u3 + 1] * e; F[o * 3 + 2] += alb[u3 + 2] * e;
        }
      }
      if ((a & 2047) === 0) yield;
    }
    yield* relax(V, F);
  }
  V.keyB = F;
}

/** What the hour makes of the three fields. */
export interface GiLight {
  /** direction to the key light, its colour x intensity */
  keyDir: THREE.Vector3; key: THREE.Color;
  /** the sky's colour x the hemisphere's intensity, and the baked lamps' gain */
  sky: THREE.Color; lamp: number;
  interior: boolean;
}
const now: GiLight = { keyDir: new THREE.Vector3(0, 1, 0), key: new THREE.Color(), sky: new THREE.Color(), lamp: 0, interior: false };
const done = { keyDir: new THREE.Vector3(), key: new THREE.Color(), sky: new THREE.Color(), lamp: -1 };

/** Sum the fields under the hour's colours into the texture; solid cells take their darkest open neighbour. */
function* compose(V: Vol): Generator<void> {
  const { nx, solid, air, data } = V, sxy = nx * V.ny, vis = V.vis!, sB = V.skyB!, lB = V.lampB!, kB = V.keyB!;
  const kr = now.key.r, kg = now.key.g, kb = now.key.b, sr = now.sky.r, sg = now.sky.g, sb = now.sky.b, lk = now.lamp * GI.lampK;
  done.key.copy(now.key); done.sky.copy(now.sky); done.lamp = now.lamp;
  const enc = (v: number) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v) / GI_MAX)) * 255);
  for (let a = 0; a < air.length; a++) {
    const o = air[a], o3 = o * 3, o4 = o * 4;
    data[o4] = enc(sB[o3] * sr + kB[o3] * kr + lB[o3] * lk);
    data[o4 + 1] = enc(sB[o3 + 1] * sg + kB[o3 + 1] * kg + lB[o3 + 1] * lk);
    data[o4 + 2] = enc(sB[o3 + 2] * sb + kB[o3 + 2] * kb + lB[o3 + 2] * lk);
    data[o4 + 3] = vis[o];
    if ((a & 65535) === 0) yield;
  }
  const nb = [1, -1, nx, -nx, sxy, -sxy];
  for (let o = sxy; o < V.n - sxy; o++) {
    if (solid[o] !== 1) continue;
    let best = -1, lum = Infinity, v = 255;
    for (let q = 0; q < 6; q++) {
      const u = o + nb[q];
      if (solid[u] !== 0) continue;
      const u4 = u * 4, l = data[u4] + data[u4 + 1] * 2 + data[u4 + 2];
      if (l < lum) { lum = l; best = u4; }
      if (data[u4 + 3] < v) v = data[u4 + 3];
    }
    const o4 = o * 4;
    if (best < 0) { data[o4] = data[o4 + 1] = data[o4 + 2] = 0; data[o4 + 3] = 128; continue; }
    data[o4] = data[best]; data[o4 + 1] = data[best + 1]; data[o4 + 2] = data[best + 2]; data[o4 + 3] = v;
    if ((o & 65535) === 0) yield;
  }
  V.tex.needsUpdate = true;
}

let active: Vol | null = null;
let job: Generator<void> | null = null;
let jobMs = 0, jobFirst = false;
/** a first solve has landed: the texture may be read */
let ready = false;

/** What does not change with the hour: solved in one go when a place is entered, behind the loading screen or a travel fade. */
function* fixed(V: Vol): Generator<void> {
  yield* skyVis(V);
  yield* skyBounce(V);
  yield* lampBounce(V);
}
function* relight(V: Vol, key: boolean): Generator<void> {
  if (key) { done.keyDir.copy(now.keyDir); yield* keyBounce(V, now.keyDir); }
  yield* compose(V);
}

/** The place the player is in: null for the surface, or an interior's id. Its light is solved over the next frames. */
export function giShow(place: string | null) {
  const V = vols.get(place ?? '') ?? null;
  if (V === active) return;
  // only the place in view keeps its fields; its texture stays as it was for the next visit
  if (active) { active.skyB = active.lampB = active.keyB = null; active.vis = null; }
  active = V;
  job = null;
  slot[0] = V ? V.tex : blank;
  if (!V) { GIBOX[10] = 0; ready = false; return; }
  const c = V.cell;
  GIBOX[0] = V.ox; GIBOX[1] = V.oy; GIBOX[2] = V.oz;
  GIBOX[4] = 1 / (V.nx * c); GIBOX[5] = 1 / (V.ny * c); GIBOX[6] = 1 / (V.nz * c); GIBOX[7] = GI.offset * c;
  GIBOX[11] = 2.5 * c;
  const t0 = performance.now();
  for (const it = fixed(V); !it.next().done;);
  GI.stats.solveMs = Math.round(performance.now() - t0);
  GI.stats.place = V.name || 'town';
}

/** Once a frame: the hour's light, and a few milliseconds of whatever solve is running. */
export function giUpdate(light: (out: GiLight) => void) {
  const V = active;
  if (!V) return;
  light(now);
  const inside = V.name !== '';
  GIBOX[3] = GI.view;
  // (off: no fetch at all)
  GIBOX[10] = GI.on && ready ? 1 : 0;
  GIBOX[8] = GI.on ? (inside ? GI.gainIn : GI.gain) : 0; GIBOX[9] = GI.on && !inside ? GI.gate : 0;
  // the key light's bounce waits for the first frame, when the hour is known
  if (!job && V.skyB && !V.keyB) { job = relight(V, true); jobMs = 0; jobFirst = true; }
  else if (!job && V.skyB) {
    const key = !inside && now.keyDir.dot(done.keyDir) < 0.9986;
    const d = (a: THREE.Color, b: THREE.Color) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
    const drift = d(now.key, done.key) > 0.04 * (now.key.r + now.key.g + now.key.b + 0.2) || d(now.sky, done.sky) > 0.04 * (now.sky.r + now.sky.g + now.sky.b + 0.1)
      || Math.abs(now.lamp - done.lamp) > 0.04;
    if (key || drift) { job = relight(V, key); jobMs = 0; jobFirst = false; }
  }
  if (!job) return;
  // (a place's first key light arrives in a quarter of a second; after that the solve keeps to its budget)
  const budget = jobFirst ? GI.budget * 2.5 : GI.budget, t0 = performance.now();
  let fin = false;
  while (performance.now() - t0 < budget) { if (job.next().done) { fin = true; break; } }
  jobMs += performance.now() - t0;
  if (fin) {
    job = null; GI.stats.jobs++;
    GI.stats.relightMs = Math.round(jobMs); ready = true;
  }
}

/** Dev: how much sky and bounce the grid holds at a point (null outside it). */
export function giAt(x: number, y: number, z: number): { sky: number; rgb: [number, number, number] } | null {
  const V = active;
  if (!V) return null;
  const i = Math.floor((x - V.ox) / V.cell), j = Math.floor((y - V.oy) / V.cell), k = Math.floor((z - V.oz) / V.cell);
  if (i < 0 || j < 0 || k < 0 || i >= V.nx || j >= V.ny || k >= V.nz) return null;
  const o = (i + V.nx * (j + V.ny * k)) * 4, d = V.data, f = (v: number) => (v / 255) * (v / 255) * GI_MAX;
  return { sky: d[o + 3] / 255, rgb: [f(d[o]), f(d[o + 1]), f(d[o + 2])] };
}
