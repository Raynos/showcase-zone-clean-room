import * as THREE from 'three';
import { GU } from './material';
import { PaintLoader } from './paint-stream';

/**
 * Sky dome: gradient atmosphere, sun, moon, stars, cirrus, the overcast deck, painted far ridgelines.
 *
 * Eight cumulus volumes share an atlas of optical coverage and six directional
 * light responses. The sun or moon relights these samples per pixel on a single
 * instanced draw. Overcast and storm close the dome's cloud deck over them.
 */
export class Sky {
  mesh: THREE.Mesh;
  u = {
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
    uZenith: { value: new THREE.Color(0x2f6fd0) },
    uHorizon: { value: new THREE.Color(0xbfd9f2) },
    uHaze: { value: new THREE.Color(0xd8cdb8) },
    uSunColor: { value: new THREE.Color(1, 0.9, 0.7) },
    uSunGlow: { value: 1 },
    uSunset: { value: 0 },
    uNight: { value: 0 },
    uCover: { value: 0.45 },
    uCloudLit: { value: new THREE.Color(1, 1, 1) },
    uCloudDark: { value: new THREE.Color(0.5, 0.55, 0.65) },
    uTime: GU.uTime,
    uNoise: GU.uNoise,
    uFlash: { value: 0 },
    /** horizontal direction from the camera to the latest lightning strike: the deck glows brightest there */
    uBoltDir: { value: new THREE.Vector2(1, 0) },
    uRidge: { value: new THREE.Color(0x6f7f95) },
    uAurora: { value: 0 },
    /** direction to the outdoor key, blended at twilight */
    uKey: { value: new THREE.Vector3(0.5, 0.6, 0.3) },
    /** 0 a plain overcast deck, 1 a storm's ragged rolls */
    uStorm: { value: 0 },
    /** high streaks of ice cloud, 0..1 */
    uCirrus: { value: 0.5 },
    /** the colour the low sun throws on the undersides of clouds */
    uUnder: { value: new THREE.Color(0, 0, 0) },
    /** the overcast deck: 0 fair weather, 1 closed in */
    uDeck: { value: 0 },
  };
  /** the cumulus cards: one instanced draw, straight after the dome */
  cards: THREE.Mesh;
  /** 1 fair weather, 0 under a closed deck */
  cardFade = { value: 1 };
  constructor() {
    this.cards = this.buildCards();

    const geo = new THREE.SphereGeometry(1, 48, 24);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u as any,
      // depth-tested at exactly the far plane (z = w): it shades only the pixels nothing else covered
      side: THREE.BackSide, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, fog: false, toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec3 vDir;
        uniform vec3 uSunDir, uMoonDir, uZenith, uHorizon, uHaze, uSunColor, uCloudLit, uCloudDark, uRidge, uUnder, uKey;
        uniform float uSunGlow, uSunset, uNight, uCover, uTime, uFlash, uAurora, uStorm, uCirrus, uDeck; uniform vec2 uBoltDir;
        uniform sampler2D uNoise;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        vec3 stars(vec2 sp, float bright) {
          vec2 cell = floor(sp), f = fract(sp);
          float r = hash(cell);
          vec2 c = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.66 + 0.17;
          // Conserve energy as a point dips below one pixel in a moving view.
          float mag = max(0.0, (r - 0.80) * 5.0);
          float radius = .046 + .086 * mag * mag;
          vec2 pix = fwidth(sp);
          float area = radius * radius;
          float blur = area + .25 * dot(pix, pix);
          float st = 1.0 - smoothstep(0.0, blur, dot(f-c,f-c));
          float tw = .82 + .18 * sin(uTime * (1.5 + r * 3.0) + r * 40.0);
          vec3 sc = mix(vec3(0.62, 0.79, 1.0), vec3(1.0, 0.8, 0.62), hash(cell + 1.3));
          return sc * st * tw * bright * mag * mag * area / blur;
        }
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          float sd = max(dot(d, uSunDir), 0.0);
          vec2 dh = normalize(d.xz + 1e-4);
          // --- atmosphere gradient
          float g = pow(smoothstep(-0.02, 0.62, h), 0.38);
          vec3 hz = mix(mix(uHorizon, uZenith, 0.5), uHorizon, pow(sd * 0.5 + 0.5, 2.0));
          vec3 col = mix(hz, uZenith, g);
          {
            // a warm horizon mixed straight into a blue zenith goes lilac half way up. When the horizon is
            // warm the gradient passes through a pale blue instead, and the warmth stays in the low band.
            float warm = clamp((uHorizon.r - uHorizon.b) * 2.2, 0.0, 1.0) * (1.0 - uNight);
            vec3 mid = mix(uZenith, vec3(dot(uHorizon, vec3(0.3, 0.5, 0.2))) * vec3(0.86, 0.95, 1.12), 0.5);
            vec3 three = mix(mix(hz, mid, smoothstep(0.0, 0.2, h)), uZenith, smoothstep(0.12, 0.7, h));
            col = mix(col, three, warm);
          }
          // Looking through several times more air just above a pass than
          // overhead. Keep a cool, light middle distance behind the peaks.
          float air = (1.0 - smoothstep(.19, .80, h)) * (1.0 - uDeck);
          col = mix(col, mix(hz, uZenith, .32), air * .28 * (1.0 - uSunset) * uSunGlow);
          // the horizon band: the last few degrees look through the most air and pale out
          col = mix(col, mix(hz, uHorizon, 0.6) * 1.06, exp(-max(h, 0.0) * 16.0) * 0.55 * (1.0 - uStorm));
          // warm sunset band hugging the horizon on the sun side
          float band = 1.0 - smoothstep(0.0, 0.42, abs(h));
          col += uSunColor * uSunset * band * (0.25 + 0.75 * pow(sd, 1.5)) * 0.55;
          // sun halo
          col += uSunColor * uSunGlow * (pow(sd, 6.0) * 0.07 + pow(sd, 48.0) * 0.28 + pow(sd, 500.0) * 1.6);
          // sun disc (HDR for bloom)
          col += uSunColor * smoothstep(0.99945, 0.99972, sd) * (20.0 + 8.0 * smoothstep(0.9997, 1.0, sd)) * uSunGlow;
          // low suns swell and redden into the haze
          col += uSunColor * vec3(1.0, 0.72, 0.5) * uSunset * uSunGlow * pow(sd, 90.0) * 0.5;
          float md = dot(d, uMoonDir);
          float moonGlow = pow(max(md, 0.0), 60.0);
          // --- stars: a few bright ones over a dust of faint ones
          if (uNight > 0.01 && h > -0.05) {
            // Project onto the polar disc, uninterrupted across west. A dusty
            // lane divides a broad diagonal field of unresolved stars.
            vec2 sp = d.xz / (1.0 + h);
            float up = smoothstep(.08, .40, h) * (1.0 - .91 * moonGlow);
            vec4 dust = texture2D(uNoise, sp * vec2(1.86, 3.95));
            float lat = dot(d, vec3(.55, .80, .24)) + .10 * (dust.r - .5);
            float way = (1.0 - smoothstep(.01, .19, abs(lat))) * (.3 + dust.g);
            float split = smoothstep(.0, .065, abs(lat + .07 * (dust.g - .5)));
            vec3 belt = mix(vec3(.013,.043,.09),vec3(.12,.094,.13),dust.r);
            col += (stars(sp * 123., 1.8) + stars(sp * 250. + 17., .24 + .85 * way)
              + belt * way * (.19 + .81 * split) * dust.r * (.67 + .59 * dust.a)) * uNight * up;
          }
          // The atmosphere veils both the light and the dark limb by day.
          // Only let the disc eclipse the sky as the moon comes up at dusk.
          if (uNight > 0.0 && md > 0.9989) {
            float disc = smoothstep(0.9989, 0.99915, md);
            vec3 mt = cross(uMoonDir, vec3(0.0, 1.0, 0.0));
            vec2 muv = vec2(dot(d, normalize(mt)), dot(d, cross(normalize(mt), uMoonDir))) * 18.0;
            float crater = texture2D(uNoise, muv * 0.5 + 0.5).g;
            // A soft terminator separates sunlit rock from earthshine.
            vec2 mp = muv / (18.0 * 0.0469);
            vec3 mn = vec3(mp, sqrt(max(0.0, 1.0 - dot(mp, mp))));
            float incidence = dot(mn, normalize(vec3(.68,.35,.54)));
            float lit = smoothstep(-.06, .19, incidence) * (.50 + .50 * max(0.,incidence));
            float seas = smoothstep(.40, .65, texture2D(uNoise, muv * .27 + .37).r + .21 * (crater - .5));
            col = mix(col, vec3(.03, .045, .09), disc * uNight);
            float albedo = (1.42 + crater) * (1. - .62 * seas);
            col += vec3(.86, .93, 1.) * disc * lit * albedo * uNight;
          }
          col += vec3(0.35, 0.55, 0.8) * moonGlow * 0.5 * uNight;
          // --- aurora (cyan ribbons, deep night only)
          if (uAurora > 0.01 && h > 0.05) {
            vec2 auv = d.xz / (h + 0.25);
            float rib = texture2D(uNoise, vec2(auv.x * 0.11 + uTime * 0.004, auv.y * 0.035)).r;
            float cur = smoothstep(0.52, 0.6, rib) * (1.0 - smoothstep(0.6, 0.75, rib));
            float fall = smoothstep(0.05, 0.3, h) * (1.0 - smoothstep(0.4, 0.95, h));
            float ray = 0.6 + 0.4 * texture2D(uNoise, vec2(auv.x * 1.3, uTime * 0.02)).a;
            col += mix(vec3(0.1, 0.9, 0.8), vec3(0.3, 0.5, 1.0), h) * cur * fall * ray * uAurora * 0.9;
          }
          if (h > -0.03) {
            float hc = max(h, 0.0);
            vec2 scroll = vec2(uTime * 0.0032, uTime * 0.0018);
            // --- cirrus: patches of wind-sheared ice high above the cumulus, the first thing the low sun colours
            if (uCirrus > 0.01) {
              vec2 cv = d.xz / (hc + 0.21);
              cv = vec2(cv.x * 0.8 + cv.y * 0.6, cv.y * 0.8 - cv.x * 0.6);
              // A broad humidity field carries several gently sheared strands. The
              // individual ice filaments thin to nothing at the edge of the field.
              vec2 patchUV = cv * .37 + scroll * .34;
              vec2 warp = texture2D(uNoise, patchUV).rg - .5;
              vec2 fil = cv * vec2(.48, 1.95) + vec2(warp.y * .29, warp.x * .86) + scroll;
              vec4 streak = texture2D(uNoise, fil);
              float strand = streak.g * .56 + streak.a * .10 +
                texture2D(uNoise, fil * vec2(2.34, 2.91) + warp.yx * .13).g * .34;
              vec2 cloud = texture2D(uNoise, patchUV + vec2(.56, .28)).rg;
              float humidity = dot(cloud, vec2(.59,.41));
              float ice = smoothstep(.405, .77, strand) * smoothstep(.414, .69, humidity);
              vec3 cic = mix(uCloudLit, uSunColor, .55 * uSunset)
                + vec3(.5, .65, .9) * moonGlow * uNight;
              col = mix(col, cic, ice * uCirrus * (.60 + .12 * uSunset) * smoothstep(.12, .36, h));
            }
            // --- the deck: overcast, rain and storm. Seen from underneath a cloud layer is dark where it
            // is thick and pale where it thins, and each roll of it catches the light along one edge.
            if (uDeck > 0.01) {
              vec2 sq = d.xz / (hc + 0.3) * 0.5 + scroll * 2.2;
              float n1 = texture2D(uNoise, sq).r;
              float n2 = texture2D(uNoise, sq * 2.6 + n1 * 0.35).g;
              float m = n1 * 0.62 + n2 * 0.38;
              vec2 lo = normalize(uKey.xz + 1e-4) * 0.03;
              float e = texture2D(uNoise, sq + lo).r * 0.62 + texture2D(uNoise, (sq + lo) * 2.6 + n1 * 0.35).g * 0.38;
              float thr = 0.47 - (uCover - 0.66) * 1.5;
              float a = smoothstep(thr, thr + 0.07, m) * uDeck;
              float mass = smoothstep(thr + 0.02, thr + 0.3, m);
              float edge = clamp((m - e) * 9.0, -1.0, 1.0);
              vec3 cc = mix(uCloudLit, uCloudDark, mass * 0.8 - edge * 0.3 + 0.1);
              cc += uUnder * (1.0 - mass) * 0.6;
              cc += uSunColor * pow(sd, 10.0) * (1.0 - mass) * 0.7 * uSunGlow;
              if (uStorm > 0.0) {
                // a storm deck hangs in ragged rolls: near-black hollows, slate bodies, a pale torn edge on each
                // (painted as shelves: each one darkens back from its lit lip to the hollow under the next)
                float roll = smoothstep(0.3, 0.62, m);
                float sf = fract((n1 * 0.78 + n2 * 0.22) * 5.0);
                float shelf = smoothstep(0.0, 0.8, sf) * (1.0 - smoothstep(0.8, 1.0, sf));
                float lip = pow(shelf, 4.0) * smoothstep(-0.15, 0.45, edge);
                vec3 st = mix(uCloudDark * 0.4, uCloudDark * 1.5, roll) * (0.7 + 0.6 * shelf);
                st = mix(st, uCloudLit * 1.35, lip * 0.75);
                st = mix(st, uCloudDark * 0.45, (1.0 - smoothstep(-0.6, 0.0, edge)) * 0.5);
                // sheet lightning: somewhere in the deck a hollow is always flickering
                float ph = uTime * 0.6, fl = fract(ph);
                float sheet = smoothstep(0.55, 0.72, texture2D(uNoise, sq * 0.23 + floor(ph) * 0.37).r)
                  * smoothstep(0.0, 0.06, fl) * (1.0 - smoothstep(0.1, 0.5, fl)) * (0.65 + 0.35 * sin(uTime * 47.0));
                st += vec3(0.46, 0.6, 1.0) * sheet * (1.0 - roll * 0.7) * 1.6 * smoothstep(0.8, 1.0, uStorm);
                cc = mix(cc, st, uStorm);
              }
              // lightning lights the deck from inside: brightest around the strike, in the hollows of the cloud
              float toward = pow(max(0.0, dot(dh, uBoltDir)), 14.0);
              cc += vec3(0.72, 0.74, 1.0) * uFlash * (0.22 + 1.3 * toward) * (1.0 - mass * 0.6);
              // far cloud sinks into the horizon haze
              cc = mix(hz, cc, 0.3 + 0.7 * smoothstep(0.0, 0.26, h));
              col = mix(col, cc, a * smoothstep(0.0, 0.1, h));
            }
          }
          // --- painted far ranges: three layers of atmospheric perspective behind the built mountains.
          // The furthest is the highest: jagged, snow on its tops, lit from the sun's side.
          if (h < 0.19) {
            float az = atan(d.z, d.x) / 6.28318;
            float sunSide = sign(sin(atan(uSunDir.z, uSunDir.x) - az * 6.28318));
            float dayL = 1.0 - uNight * 0.85;
            for (int i = 0; i < 3; i++) {
              float fi = float(2 - i);
              float f1 = 3.0 + fi * 2.0;
              vec2 pa = vec2(az * f1 + fi * 0.37, 0.2 + fi * 0.3);
              float n1 = texture2D(uNoise, pa).r, n1b = texture2D(uNoise, pa + vec2(0.014, 0.0)).r;
              float pk = 1.0 - abs(n1 * 2.0 - 1.0), pkb = 1.0 - abs(n1b * 2.0 - 1.0);
              float pk2 = 1.0 - abs(texture2D(uNoise, vec2(az * f1 * 3.3 + fi * 0.11, 0.55 + fi * 0.1)).r * 2.0 - 1.0);
              float rh = 0.006 + fi * 0.014 + (0.03 + fi * 0.036) * (pk * pk * 0.8 + pk2 * pk * 0.45)
                       + texture2D(uNoise, vec2(az * 17.0 + fi, 0.6)).g * 0.008;
              float m = 1.0 - smoothstep(rh - 0.0015, rh + 0.0025, h);
              vec3 rc = mix(uHorizon, uRidge, 0.74 - fi * 0.22);
              // faces turned to the sun take its colour, the others the sky's
              float lit = clamp(0.5 - sunSide * (pkb - pk) * 5.0, 0.0, 1.0);
              rc = mix(rc * mix(vec3(0.84, 0.88, 1.0), vec3(1.0), 0.3), rc + uSunColor * 0.16 * dayL, lit);
              // snow lies on the tops of the far range and thins out down its faces
              float snow = fi * 0.18 * smoothstep(0.112, 0.152, rh) * smoothstep(rh - 0.018, rh - 0.005, h) * pk2;
              // (under a closed deck no sun reaches it: it is the horizon's grey, a shade lighter)
              rc = mix(rc, mix(uHorizon, vec3(1.0), 0.6 * dayL * (1.0 - 0.9 * uDeck)) * (0.78 + 0.22 * lit) * (0.5 + 0.5 * dayL), snow);
              rc += uSunColor * uSunset * pow(sd, 3.0) * 0.2;
              // after dark the ranges are shapes a little darker than the sky behind them
              rc = mix(rc, mix(uZenith, uHorizon, 0.25) * 0.8, uNight * 0.75);
              // the foot of each range dissolves into the haze of the valley in front of it
              rc = mix(uHorizon, rc, 0.45 + 0.55 * smoothstep(0.0, rh * 0.7 + 0.01, h));
              col = mix(col, rc, m);
            }
          }
          // below-horizon haze
          col = mix(col, uHaze, 1.0 - smoothstep(-0.22, 0.0, h));
          col += vec3(0.7, 0.8, 1.0) * uFlash * 0.22;
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    // last of the opaque list, after the terrain (900); transparent effects still draw over it
    this.mesh.renderOrder = 1000;
  }

  private buildCards(): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    const cloud: number[] = [], misc: number[] = [];
    // Far to near. Place banks in loose families, with a low windward shelf
    // and tall isolated cells above it. Negative widths mirror the volume.
    // Bearing, elevation (degrees), signed width (tangent), aspect, atlas index.
    const bank = (speed: number, haze: number, cells: [az: number, el: number, w: number, aspect: number, tile: number][]) => {
      for (const [az, el, w, aspect, tile] of cells) {
        cloud.push(az * Math.PI / 180, el * Math.PI / 180, Math.abs(w), tile);
        misc.push(speed, haze, Math.sign(w), aspect);
      }
    };
    bank(.0010, .42, [
      [41, 13, .33, .40, 7], [118, 13, -.48, .34, 4],
      [184, 11, .43, .35, 0], [217, 14, -.48, .31, 6],
      [294, 12, .44, .31, 0], [330, 11, -.30, .39, 1],
    ]);
    bank(.0016, .25, [
      [344, 19, .59, .45, 5], [35, 16, -.48, .36, 0], [57, 15, .60, .37, 0],
      [95, 21, -.54, .43, 7], [131, 16, .39, .29, 4], [159, 15, -.51, .38, 6],
      [181, 17, .48, .43, 2], [216, 15, .54, .33, 3], [229, 19, -.58, .44, 0],
      [254, 15, .77, .33, 1], [301, 18, -.48, .42, 4], [310, 22, .35, .34, 7],
      [10, 14, .44, .41, 3],
    ]);
    bank(.0026, .04, [
      [38, 29, .58, .46, 2], [73, 23, .72, .50, 5], [146, 28, .73, .39, 0],
      [236, 25, -.67, .52, 7], [292, 30, .48, .41, 1], [327, 29, -.71, .43, 7],
    ]);
    g.setAttribute('aCloud', new THREE.InstancedBufferAttribute(new Float32Array(cloud), 4));
    g.setAttribute('aMisc', new THREE.InstancedBufferAttribute(new Float32Array(misc), 4));
    g.instanceCount = cloud.length / 4;
    const u = this.u;
    const loaded = { value: 0 };
    const atlas = new PaintLoader().load(new URL('tex/cumulus.webp', document.baseURI).href,
      () => { loaded.value = 1; });
    atlas.colorSpace = THREE.NoColorSpace;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlas }, uLoaded: loaded, uKey: u.uKey, uTime: u.uTime, uSunDir: u.uSunDir, uSunColor: u.uSunColor,
        uCloudLit: u.uCloudLit, uCloudDark: u.uCloudDark, uHorizon: u.uHorizon, uZenith: u.uZenith, uUnder: u.uUnder,
        uSunGlow: u.uSunGlow, uFlash: u.uFlash, uNight: u.uNight, uBoltDir: u.uBoltDir, uCardFade: this.cardFade,
      } as any,
      // blended, but in the opaque list: drawn straight after the dome and before every transparent effect
      transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, fog: false, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec4 aCloud; attribute vec4 aMisc;
        uniform float uTime, uLoaded, uCardFade; uniform vec3 uKey;
        varying vec2 vUv; varying vec3 vKey, vWp; varying float vHaze;
        void main() {
          if (uLoaded * uCardFade < .004) {
            gl_Position = vec4(2.,2.,2.,1.);
            return;
          }
          float az = aCloud.x + uTime * aMisc.x, el = aCloud.y;
          vec3 dir = vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az));
          vec3 right = vec3(-sin(az), 0.0, cos(az));
          vec3 up = cross(right, dir);
          // Tops move in faster air than the flat condensation base.
          float shear = .085 * (position.y - .1) * (.5 + .5 * sin(az * 3. + uTime * .029));
          vWp = dir + right * ((position.x + shear) * aCloud.z) + up * ((position.y - .1) * aCloud.z * aMisc.w);
          vec2 tile = vec2(mod(aCloud.w, 4.0), floor(aCloud.w * .25));
          float x = aMisc.z > 0.0 ? position.x + .5 : .5 - position.x;
          vUv = vec2((tile.x+x)*.25, 1.0-(tile.y+1.0-position.y)*.25);
          // Every fragment of the volume shares a light in atlas coordinates.
          vKey = vec3(dot(uKey,right) * aMisc.z, dot(uKey,up), -dot(uKey,dir));
          vHaze = aMisc.y;
          vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(vWp, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D uAtlas; uniform float uLoaded;
        uniform vec3 uSunDir, uSunColor, uCloudLit, uCloudDark, uHorizon, uZenith, uUnder;
        uniform float uSunGlow, uFlash, uCardFade, uNight; uniform vec2 uBoltDir;
        varying vec2 vUv; varying vec3 vKey, vWp; varying float vHaze;
        void main() {
          vec4 positive = texture2D(uAtlas,vUv);
          float a = positive.a*uCardFade*uLoaded;
          if (a < .004) discard;
          vec3 negative = texture2D(uAtlas,vUv-vec2(0.0,.5)).rgb;
          // Each axis stores integrated single and multiple scattering towards
          // that light. Radiance is premultiplied so thin edges filter into air.
          float inv = 1.0 / max(.006, positive.a);
          vec3 response = mix(negative, positive.rgb, step(vec3(0),vKey)) * inv;
          float light = dot(vKey*vKey,response);
          // Even in shadow the crown sees the blue vault while the dense
          // belly sees only bounced light. Use the vertical optical paths.
          float top = positive.g * inv, base = negative.g * inv;
          float sun = smoothstep(.055,.86,light) * (1.0 - .43 * uNight);
          vec3 fill = mix(uCloudDark * vec3(.63,.74,.84), uCloudLit, .27 * top);
          vec3 cc = mix(fill, uCloudLit, sun);
          vec3 d = normalize(vWp);
          float sd = max(dot(d, uSunDir),0.0);
          float thin = 1.0-positive.a;
          cc += uUnder * (.06 + .69 * base);
          cc += uSunColor * uSunGlow * pow(sd,10.0) * (.045 + 1.25 * thin * thin);
          if (uFlash > 0.) {
            float toward = pow(max(0.0, dot(normalize(d.xz + 1e-4), uBoltDir)), 14.0);
            cc += vec3(0.72, 0.74, 1.0) * uFlash * (0.2 + toward);
          }
          // far and low clouds sink into the colour of the air
          vec3 hz = mix(mix(uHorizon, uZenith, 0.5), uHorizon, pow(sd * 0.5 + 0.5, 2.0));
          cc = mix(cc, hz, clamp(vHaze + 0.4 * (1.0 - smoothstep(0.0, 0.26, d.y)), 0.0, 0.85));
          gl_FragColor = vec4(cc, a);
        }`,
    });
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false; m.renderOrder = 1001; m.name = 'cloud-cards';
    return m;
  }
}
