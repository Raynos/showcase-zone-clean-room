import * as THREE from 'three';

/**
 * The air, as one function. A single-scattering atmosphere (Rayleigh and Mie, with the ozone layer
 * that keeps a low sun's zenith blue) is integrated on the CPU for the sun's real elevation into a
 * small table: sky radiance by bearing from the sun (0..180 degrees across) and by elevation (up the
 * table, crowded toward the horizon where the colour turns fastest). The dome draws from the table,
 * one fetch a pixel in place of its old gradient, and the same table gives the fog its colour, the
 * sun-side haze its colour and the far land the blue it sinks into, so the sky, the fog and the
 * distance cannot disagree (bible law 8).
 *
 * The table is rebuilt only when the sun has climbed or sunk a third of a degree, four rows a frame
 * (under half a millisecond), into a back buffer that is swapped in when whole.
 *
 * Single scattering has no twilight to speak of (it is multiply scattered light) and no night at
 * all. A small isotropic term stands for the second bounce, and as the sun goes under, the colour
 * script's own gradient for the hour (twilight slate, then navy) takes over, by the sun's depth
 * below the horizon. By day the table is graded once, part of the way to the script's palette. The sun's halo and disc stay in the dome's shader: the table is too coarse for
 * them, and bible 3.1 wants them small and orange.
 */
export const ATMO_W = 48, ATMO_H = 32;
/** the lowest elevation the table holds (radians below the horizon), and its span */
export const ATMO_LO = 0.035, ATMO_SPAN = Math.PI / 2 + ATMO_LO;

const RG = 6360e3, RT = 6420e3;
const BR = [5.802e-6, 13.558e-6, 33.1e-6], HR = 8000;
const BM = 3.996e-6, BME = 4.44e-6, HM = 1200;
const BO = [0.65e-6, 1.881e-6, 0.085e-6];
const VIEW_STEPS = 12, SUN_STEPS = 4;

export const ATMO = {
  /** the sun's strength: set so a clear noon zenith sits where the colour script's did */
  sun: 14,
  /** haze: multiplies the Mie term (dust and water in the low air), and its forward lobe */
  haze: 0.5, g: 0.76,
  /** bible 3.1: a horizon over about 1.6 clips to cream. The table's brightest channel bends over from `knee` and never passes `knee + roll` */
  knee: 0.85, roll: 0.55,
  /** the second bounce, as a share of the first, spread evenly */
  multi: 0.22,
  /** how far the scattered light is graded to the colour script's zenith and horizon for the hour: 0 the physics alone, 1 the script's palette */
  art: 0.6,
  /** eye height above sea level, metres: a highland town */
  height: 900,
};

const _o = [0, 0, 0];
/** Optical depth (Rayleigh, Mie, ozone column) from height-above-centre r along a ray of sine `mu` to the top of the air. */
function depthToTop(r: number, mu: number, steps: number, out: number[]) {
  const disc = r * r * (mu * mu - 1) + RT * RT, len = -r * mu + Math.sqrt(Math.max(0, disc)), ds = len / steps;
  let dr = 0, dm = 0, dOz = 0;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) * ds, h = Math.sqrt(r * r + t * t + 2 * r * t * mu) - RG;
    dr += Math.exp(-h / HR); dm += Math.exp(-h / HM); dOz += Math.max(0, 1 - Math.abs(h - 25000) / 15000);
  }
  out[0] = dr * ds; out[1] = dm * ds; out[2] = dOz * ds;
}

export class Atmosphere {
  readonly texture: THREE.DataTexture;
  /** the table the dome is drawing from, linear rgb, 3 floats a texel */
  private front = new Float32Array(ATMO_W * ATMO_H * 3);
  private back = new Float32Array(ATMO_W * ATMO_H * 3);
  private half = new Uint16Array(ATMO_W * ATMO_H * 4);
  private row = ATMO_H;
  private builtFor = 99; private wantFor = 99;
  private night = [new THREE.Color(), new THREE.Color()];
  private builtNight = '';
  /** straight up; the horizon all round; the horizon under the sun; the horizon away from it (linear rgb, from the live table) */
  zenith = new THREE.Color(); horizon = new THREE.Color(); sunward = new THREE.Color(); antisun = new THREE.Color();
  /** the sun's own colour through the air at its elevation (its strength taken out): white high, amber low, red at the horizon */
  sunTint = new THREE.Color(1, 1, 1);
  /** ms the last rebuild cost in all */
  buildMs = 0; private acc = 0;

  constructor() {
    const t = (this.texture = new THREE.DataTexture(this.half, ATMO_W, ATMO_H, THREE.RGBAFormat, THREE.HalfFloatType));
    t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false;
  }

  /** elevation (radians) of table row j, and back */
  static el(j: number) { const v = (j + 0.5) / ATMO_H; return v * v * ATMO_SPAN - ATMO_LO; }

  /**
   * Once a frame. `sunY` is the sine of the sun's elevation; `nightZenith` and `nightHorizon` are the
   * colour script's zenith and horizon for the hour: the grade's aim by day, and the whole sky once the sun is
   * under. Pass `all` to build at once (the first frame).
   */
  update(sunY: number, nightZenith: THREE.Color, nightHorizon: THREE.Color, all = false) {
    const el = Math.asin(Math.min(1, Math.max(-1, sunY)));
    // (the script's colours drift all day: a rebuild per 1/32 step of any channel is plenty)
    const q = (c: THREE.Color) => `${Math.round(Math.sqrt(c.r) * 32)},${Math.round(Math.sqrt(c.g) * 32)},${Math.round(Math.sqrt(c.b) * 32)}`;
    const nk = q(nightZenith) + q(nightHorizon);
    if (this.row >= ATMO_H && (Math.abs(el - this.builtFor) > 0.006 || nk !== this.builtNight)) {
      // nothing changes once the sun is well under: the night gradient is all there is
      if (!(el < -0.42 && this.builtFor < -0.42 && nk === this.builtNight)) {
        this.row = 0; this.wantFor = el; this.acc = 0; this.builtNight = nk;
        this.night[0].copy(nightZenith); this.night[1].copy(nightHorizon);
      }
    }
    if (this.row >= ATMO_H) return;
    const t0 = performance.now();
    for (let n = all ? ATMO_H : 4; n > 0 && this.row < ATMO_H; n--) this.buildRow(this.row++, this.wantFor);
    this.acc += performance.now() - t0;
    if (this.row < ATMO_H) return;
    // whole: swap it in
    const f = this.back; this.back = this.front; this.front = f;
    this.builtFor = this.wantFor; this.buildMs = this.acc;
    this.grade(f, this.wantFor);
    const h = this.half, to = THREE.DataUtils.toHalfFloat;
    for (let i = 0, n = ATMO_W * ATMO_H; i < n; i++) {
      h[i * 4] = to(Math.min(f[i * 3], 60000)); h[i * 4 + 1] = to(Math.min(f[i * 3 + 1], 60000)); h[i * 4 + 2] = to(Math.min(f[i * 3 + 2], 60000)); h[i * 4 + 3] = to(1);
    }
    this.texture.needsUpdate = true;
    this.sample(Math.PI / 2, 0, this.zenith);
    const lowEl = 0.03;
    this.horizon.setRGB(0, 0, 0);
    const c = new THREE.Color();
    for (let i = 0; i < ATMO_W; i++) { this.sample(lowEl, ((i + 0.5) / ATMO_W) * Math.PI, c); this.horizon.add(c); }
    this.horizon.multiplyScalar(1 / ATMO_W);
    this.sample(lowEl, 0.12, this.sunward); this.sample(lowEl, Math.PI * 0.8, this.antisun);
    {
      // the sun through the air it crosses at this elevation, normalised to its brightest channel
      depthToTop(RG + ATMO.height, Math.sin(Math.max(this.wantFor, -0.02)), 16, _o);
      const r = Math.exp(-(BR[0] * _o[0] + BME * ATMO.haze * _o[1] + BO[0] * _o[2])), g = Math.exp(-(BR[1] * _o[0] + BME * ATMO.haze * _o[1] + BO[1] * _o[2])),
        b = Math.exp(-(BR[2] * _o[0] + BME * ATMO.haze * _o[1] + BO[2] * _o[2])), m = Math.max(r, g, b, 1e-6);
      this.sunTint.setRGB(r / m, g / m, b / m);
    }
  }

  /**
   * Grade the scattered light once, toward the colour script (bible law 3: light first, colour last). The table
   * keeps its structure (how the sky changes with height and with bearing from the sun) and is pulled part of the
   * way, in ratio, to the script's zenith and horizon for the hour, so a dawn stays peach under violet. As the sun
   * goes under, where single scattering has nothing left, the script's own gradient takes over entirely.
   */
  private grade(f: Float32Array, sunEl: number) {
    const kz = this.night[0], kh = this.night[1], w = ATMO.art;
    const sy = Math.sin(sunEl), dusk = Math.min(1, Math.max(0, (0.07 - sy) / 0.14)), nightK = dusk * dusk * (3 - 2 * dusk);
    // the raw table's own zenith and mean horizon
    const zo = ((ATMO_H - 1) * ATMO_W) * 3, jh = 6;
    let hr = 0, hg = 0, hb = 0;
    for (let i = 0; i < ATMO_W; i++) { const o = (jh * ATMO_W + i) * 3; hr += f[o]; hg += f[o + 1]; hb += f[o + 2]; }
    hr /= ATMO_W; hg /= ATMO_W; hb /= ATMO_W;
    const ratio = (key: number, raw: number) => Math.pow(Math.min(4, Math.max(0.25, key / Math.max(raw, 1e-5))), w);
    const rz = [ratio(kz.r, f[zo]), ratio(kz.g, f[zo + 1]), ratio(kz.b, f[zo + 2])], rh = [ratio(kh.r, hr), ratio(kh.g, hg), ratio(kh.b, hb)];
    for (let j = 0; j < ATMO_H; j++) {
      const se = Math.sin(Atmosphere.el(j));
      // the old dome's curve from horizon to zenith
      const gs = Math.min(1, Math.max(0, (se + 0.02) / 0.64)), gn = Math.pow(gs * gs * (3 - 2 * gs), 0.38);
      const kr = kh.r + (kz.r - kh.r) * gn, kg = kh.g + (kz.g - kh.g) * gn, kb = kh.b + (kz.b - kh.b) * gn;
      for (let i = 0; i < ATMO_W; i++) {
        const o = (j * ATMO_W + i) * 3;
        let R = f[o] * (rh[0] + (rz[0] - rh[0]) * gn), G = f[o + 1] * (rh[1] + (rz[1] - rh[1]) * gn), B = f[o + 2] * (rh[2] + (rz[2] - rh[2]) * gn);
        R += (kr - R) * nightK; G += (kg - G) * nightK; B += (kb - B) * nightK;
        // the glow round a low sun keeps its hue instead of burning out: the brightest channel bends over, the others follow
        const m = Math.max(R, G, B);
        if (m > ATMO.knee) { const x = m - ATMO.knee, k = (ATMO.knee + x / (1 + x / ATMO.roll)) / m; R *= k; G *= k; B *= k; }
        f[o] = R; f[o + 1] = G; f[o + 2] = B;
      }
    }
  }

  /** The live table at an elevation and a bearing from the sun (radians, 0..pi). */
  sample(el: number, phi: number, out: THREE.Color): THREE.Color {
    const v = Math.sqrt(Math.min(1, Math.max(0, (el + ATMO_LO) / ATMO_SPAN)));
    const j = Math.min(ATMO_H - 1, Math.floor(v * ATMO_H)), i = Math.min(ATMO_W - 1, Math.max(0, Math.floor((phi / Math.PI) * ATMO_W)));
    const o = (j * ATMO_W + i) * 3, f = this.front;
    return out.setRGB(f[o], f[o + 1], f[o + 2]);
  }

  private buildRow(j: number, sunEl: number) {
    const out = this.back, el = Atmosphere.el(j), ce = Math.cos(el), se = Math.sin(el);
    const sx = Math.cos(sunEl), sy = Math.sin(sunEl);
    const r0 = RG + ATMO.height, g = ATMO.g, g2 = g * g, bm = BM * ATMO.haze, bme = BME * ATMO.haze;
    const day = sunEl > -0.42;
    // the view ray: to the top of the air, or to the ground
    const discG = r0 * r0 * (se * se - 1) + RG * RG;
    let len = -r0 * se + Math.sqrt(Math.max(0, r0 * r0 * (se * se - 1) + RT * RT));
    if (se < 0 && discG > 0) len = -r0 * se - Math.sqrt(discG);
    for (let i = 0; i < ATMO_W; i++) {
      const phi = ((i + 0.5) / ATMO_W) * Math.PI, mu = ce * Math.cos(phi) * sx + se * sy;
      let R = 0, G = 0, B = 0;
      if (day) {
        const pr = (3 / (16 * Math.PI)) * (1 + mu * mu);
        const pm = ((3 / (8 * Math.PI)) * (1 - g2) * (1 + mu * mu)) / ((2 + g2) * Math.pow(1 + g2 - 2 * g * mu, 1.5));
        const iso = ATMO.multi / (4 * Math.PI);
        let tr = 0, tm = 0, tz = 0;
        for (let s = 0; s < VIEW_STEPS; s++) {
          // steps crowd toward the eye, where the air is thick
          const a = s / VIEW_STEPS, b = (s + 1) / VIEW_STEPS, t = len * (a * a + b * b) * 0.5, ds = len * (b * b - a * a);
          const r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * t * se), h = r - RG;
          const dR = Math.exp(-h / HR) * ds, dM = Math.exp(-h / HM) * ds;
          tr += dR * 0.5; tm += dM * 0.5; const dz = Math.max(0, 1 - Math.abs(h - 25000) / 15000) * ds; tz += dz * 0.5;
          // the sun from this point: its sine against the local up, and whether the planet is in the way
          const ms = (r0 * sy + t * mu) / r;
          const hidden = ms < 0 && r * r * (1 - ms * ms) < RG * RG;
          if (!hidden) {
            depthToTop(r, ms, SUN_STEPS, _o);
            const or = tr + _o[0], om = tm + _o[1], oz = tz + _o[2];
            const Tr = Math.exp(-(BR[0] * or + bme * om + BO[0] * oz)), Tg = Math.exp(-(BR[1] * or + bme * om + BO[1] * oz)), Tb = Math.exp(-(BR[2] * or + bme * om + BO[2] * oz));
            R += Tr * (BR[0] * dR * (pr + iso) + bm * dM * (pm + iso));
            G += Tg * (BR[1] * dR * (pr + iso) + bm * dM * (pm + iso));
            B += Tb * (BR[2] * dR * (pr + iso) + bm * dM * (pm + iso));
          }
          tr += dR * 0.5; tm += dM * 0.5; tz += dz * 0.5;
        }
      }
      const o = (j * ATMO_W + i) * 3;
      out[o] = R * ATMO.sun; out[o + 1] = G * ATMO.sun; out[o + 2] = B * ATMO.sun;
    }
  }
}
