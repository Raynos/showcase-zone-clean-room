// The media adapter for CRATEFALL: the one file in tools/media that knows this
// game. shoot.mjs and trailer/shoot.mjs read its plain fields in node; the page
// gets it after runner.js.
//
// It stands on the golden harness the game already has: tools/golden/lib.js
// (window.GOLDEN, "G") and the scene sets the library borrows from
// (tools/golden/scenes.js, tools/hud-matrix/states.js and panels.js). Those
// files were written for tools/golden/init.js, whose clock is window.__golden;
// the kit's init.js gives the same fixed 60 Hz clock, seeded RNG and fresh save
// as window.__media, so the adapter points __golden at it before they load.
//
// Conventions for shots.js and clips.js:
//   - Coordinates are game metres: x runs east, z runs south, y is up. The
//     town is near (-30, 0); x > 0 is the combat half, past the Blast Wall.
//   - yaw 0 faces +z. G.cam(yaw, pitch, zoom, shoulder) holds the orbit camera
//     at bearing `yaw` from the hero (camera at hero + (sin yaw, ., cos yaw) *
//     dist); G.camBehind(x, z) looks from behind the hero toward (x, z);
//     G.camTrack(mob) keeps it behind the hero on a robot.
//   - The hold is G._hold. Every frame the adapter lays it on the rig resolved
//     for the view being shot (M.lens: p, l and d keys, then the item's own
//     `lens`). Hold keys: yaw, dyaw (a turn added after tracking), pitch, zoom,
//     off (a tracked hold's offset), shoulder, fov (the rig's base field of
//     view, degrees), track (a robot). M.cam(hold) sets the same hold.
//   - A shot's setup, act and each get (M, A); A.G is the harness and A.g the
//     game, so a setup reads `async setup(M, { G, g })`. Staging helpers take
//     per-view options through G.per(o) (p, l and d keys, never the item's
//     `lens`, so no key is applied twice); G.v is the view.
//   - An item with `dev: false` loads without ?dev (no dev handles, no #dev
//     drawer) and skips the hour, weather and settle: the title screen and the
//     opening. Every other item runs with ?dev, the game's own dev handles;
//     no flag here changes play.
if (window.__media && !window.__golden) window.__golden = window.__media;

window.MEDIA_ADAPTER = {
  // ======================================================== node side (data)

  /** the phone tier with the dev handles; the trailer at the high tier, in trailer mode, with no service worker */
  query(item, view) {
    if (item && item.trailer) return 'dev&trailer&nosw&q=high';
    if (item && (item.loading || item.dev === false)) return 'q=medium';
    return 'dev&q=medium';
  },

  views: { p: [402, 874, 2], l: [874, 402, 2], d: [1440, 900, 1] },

  // the game steps on the requestAnimationFrame timestamp; its HUD timers are
  // CSS and setTimeout, which the captions say run on the browser clock
  init: { touch: true },

  // staging frames pumped back to back (the kit README, "Faster takes"): this
  // also puts CSS and delayed timers on the fixed clock. Checked 2026-12-05 on
  // 34 stills from every section, three views, against two plain runs and the
  // library: mean pixel difference max 36.0 (plain against plain 36.3, the
  // fights, which move run to run); staging 4.9 s to 1.8 s a take. The two
  // dialogue shots, hud/conversation and hud/conversation-offer, frame the
  // speaker closer under it every time, so they set fastPump: false.
  fastPump: true,

  inject: [
    { file: 'tools/golden/lib.js' },
    { file: 'tools/golden/scenes.js', after: 'MEDIA.sets.golden = MEDIA_ADAPTER.borrow(GOLDEN_SCENES);' },
    { file: 'tools/hud-matrix/states.js', after: 'MEDIA.sets.hm = MEDIA_ADAPTER.borrow(HM_STATES);' },
    { file: 'tools/hud-matrix/panels.js', after: 'MEDIA.sets.pn = MEDIA_ADAPTER.borrow(PN_STATES);' },
  ],

  // ====================================================== page side (verbs)

  get G() { return window.GOLDEN; },
  get g() { return window.game; },

  /** the stills' default hour is 11; the trailer's 12.5 */
  get defaults() { return { hour: window.TRAILER ? 12.5 : 11, weather: 'clear' }; },

  /**
   * A scene set for MEDIA.sets: each scene's setup(G, g) called as the kit's
   * setup(M, A), and found by its name or its file name ('01-title-screen').
   */
  borrow(list) {
    return list.map((s) => ({ ...s, id: this.G.file(s), setup: (M, A) => s.setup.call(s, A.G, A.g) }));
  },

  /** the item and the scene it borrows: does it run with ?dev? */
  _dev(item) {
    if (!item || window.TRAILER) return true;
    if (item._dev === undefined) {
      const base = item.use ? window.MEDIA.borrowed(item.use) : null;
      item._dev = (item.dev ?? base?.dev) !== false;
    }
    return item._dev;
  },

  /** per-view options: { a: 1, d: { a: 2 } } is { a: 2 } in desktop */
  per(o, v) {
    if (!o || typeof o !== 'object') return o;
    const { p, l, d, ...base } = o;
    return { ...base, ...({ p, l, d }[v] || {}) };
  },

  ready(item) {
    const g = window.game;
    if (!g || !g.hud || !g.player) return false;
    if (window.TRAILER && !g.trailer) return false;
    return !this._dev(item) || !!document.getElementById('dev');
  },

  async freshStart(item, view, M) {
    const g = this.g, G = this.G, trailer = !!window.TRAILER;
    this._dyn = !!this._dev(item);
    G.v = M.v; G.per = (o) => this.per(o, M.v); G.notes = M.notes;
    G.hideDev();
    if (trailer) g.renderer.autoRes = false;
    g.state.d.settings.autoFollow = false;
    // a steady camera: no shake, kick or punch (the trailer keeps them, as an item with shake: true does)
    if (!trailer && item.shake !== true) { g.cameraRig.shake = () => {}; g.cameraRig.kick = () => {}; g.cameraRig.punch = () => {}; }
    // coach cards are timed tutorials; they would cover the frame at random
    if (!item.tips) {
      for (const t of ['move', 'quest', 'dodge', 'kit', 'night', 'elite', 'skills', 'mount', 'swap', 'aim', 'sprint', 'map']) g.state.d.flags['tip_' + t] = 1;
      if (g.coach?.queue) g.coach.queue.length = 0;
      const css = document.createElement('style');
      css.textContent = '.coach{display:none!important}';
      document.head.appendChild(css);
    }
    if (this._dyn) await G.until(() => g.started, 600);
  },

  /** p portrait touch, l landscape touch, d desktop mouse: safe-area insets, the touch flag, the HUD's layout */
  layout(view) {
    const g = this.g;
    if (window.TRAILER) { g.input.isTouch = true; document.body.classList.remove('desktop'); return; }
    const SAFE = { p: '62,0,34,0', l: '0,62,21,62', d: '0,0,0,0' };
    const root = document.documentElement.style, s = (SAFE[view] || SAFE.p).split(',');
    ['--sat', '--sar', '--sab', '--sal'].forEach((k, i) => root.setProperty(k, (+s[i] || 0) + 'px'));
    g.input.isTouch = view !== 'd';
    document.body.classList.toggle('desktop', view === 'd');
    g.resize(); g.hud.applyLayout(true);
    if (window.HM_AFTER) window.HM_AFTER({ mouse: view === 'd' });
  },

  // an item with dev: false (the title, the opening) keeps the game's own clock and weather
  hour(h) { if (this._dyn !== false) this.G.time(h); },
  weather(kind) { if (this._dyn !== false) this.G.weather(kind); },
  settle() { if (this._dyn !== false) this.G.settleEnv(); },

  /** M.cam(hold): the same hold G.cam sets; it is laid on the rig every frame in pre() */
  camera(hold, snap) {
    if (!snap) return;
    const rig = this.g.cameraRig;
    this.G._hold = { shoulder: 0, ...hold };
    rig.snap(hold.yaw ?? rig.yaw, hold.pitch ?? rig.pitch);
    if (hold.zoom !== undefined) rig.zoom = hold.zoom;
  },
  cameraFree() { this.G.camFree(); },

  /** before the game's frame: the held camera, resolved for the view */
  pre() {
    const g = window.game, h = this.G._hold, M = window.MEDIA;
    this._held = null;
    if (!h || !g || !g.cameraRig) return;
    const r = M.lens(h), p = g.player.pos, rig = g.cameraRig;
    let yaw = r.yaw;
    if (r.track) { const to = Math.atan2(p.x - r.track.pos.x, p.z - r.track.pos.z); h.yaw = to + (h.off || 0); yaw = to + (r.off || 0); }
    yaw += r.dyaw || 0;
    rig.yaw = yaw; rig.pitch = r.pitch; rig.zoom = r.zoom; rig.idleLook = 0;
    if (r.fov) rig.baseFov = r.fov;
    this._held = r;
  },
  /** after the game's frame: the hold's shoulder, then the harness's own waits (G.frames, G.until) */
  post() {
    const G = this.G;
    if (G._hold && window.game) window.game.cameraRig.shoulder = (this._held || window.MEDIA.lens(G._hold)).shoulder;
    const w = G._waiters;
    for (let i = w.length - 1; i >= 0; i--) if (w[i]()) w.splice(i, 1);
  },

  god(on = true) { this.G.god(on); },
  place(x, z, yaw = 0, y = null) { this.G.place(x, z, yaw, y); },
  spawn(kind, x, z, opts = {}) { return this.G.spawn(kind, x, z, opts); },
  clear() { this.G.noCamps(); this.G.clearMobs(); },

  openPanel(name, arg) { this.g.panels.open(name, arg); },
  closePanels() { this.g.panels.close(true); },
  hideClutter() { this.G.quiet(); },

  /** a borrowed HUD-matrix state that opens something a re-layout puts away (the tray, the wheel) */
  async afterSetup(item, view, M) {
    if (item.use && window.HM_AFTER && !window.__media.frozen) {
      window.HM_AFTER({ mouse: view === 'd' });
      await M.frames(8);
    }
  },

  // ============================================================== trailer
  trailer: {
    canvas() { return window.game.renderer.gl.domElement; },
    hud(on) { window.game.trailer.hud(on); },
    reset() { window.game.trailer.stop(); },
    card: { title: 'CRATEFALL', sub: 'Highland Foundry', end: 'Level 1 in Brasswick to the Crate Titan' },
    /** the 30 s polished cut's card (shot as `card30`): the same words, no white flash, over Brasswick at golden hour */
    card30: { title: 'CRATEFALL', sub: 'Highland Foundry', end: 'Level 1 in Brasswick to the Crate Titan', flash: false },
    /**
     * Guide marks off, for this page: the glowing inlay in the plaza's paving, the coloured beads on the
     * Brasswick wire (both merged into the world's chunk meshes, whose arrays are gone once uploaded: the
     * world shader folds those lit vertices away) and the grapple hook rings.
     */
    unmark(G, gm) {
      const mats = new Set();
      gm.scene.traverse((o) => {
        if (!o.isMesh) return;
        if (o.name === 'grapple hook rings' || (o.geometry.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - 0.62) < 0.01)) { o.traverse((c) => c.layers.set(31)); return; }
        if (o.geometry.attributes.aCE) for (const m of [].concat(o.material)) mats.add(m);
      });
      const z = G.interactable('zipline').pos, L = gm.town.ziplineLanding, f = (v) => v.toFixed(2);
      for (const m of mats) {
        if (m.__unmark || !m.isMeshStandardMaterial) continue;
        m.__unmark = true;
        const was = m.onBeforeCompile, key = m.customProgramCacheKey();
        m.onBeforeCompile = (sh, r) => {
          was.call(m, sh, r);
          sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
            if (aEmit > 0.3) {
              vec3 uw = (modelMatrix * vec4(transformed, 1.0)).xyz; float ur = length(uw.xz - vec2(-22.0, 0.0));
              vec2 ua = vec2(${f(z.x)}, ${f(z.z)}), ub = vec2(${f(L.x)}, ${f(L.z)}) - ua; float uk = dot(uw.xz - ua, ub) / dot(ub, ub);
              bool inlay = ur > 5.0 && ur < 17.0 && uw.y > 0.02 && uw.y < 0.13;
              bool bead = uk > 0.03 && uk < 0.97 && uw.y > 4.0 && length(uw.xz - ua - ub * uk) < 1.0;
              if (inlay || bead) gl_Position = vec4(0.0, 0.0, -9.0, 1.0);
            }`);
        };
        m.customProgramCacheKey = () => key + '|unmark'; m.needsUpdate = true;
      }
      return mats.size;
    },
    /** the title screen's drift across the Brasswick ridge, at dusk */
    async cardScene(M, A) {
      const G = A.G, g = A.g;
      G.time(18.4); G.weather('clear'); G.settleEnv();
      G.noCamps(); G.clearMobs();
      G.place(-30, 0, Math.PI / 2);
      const V = g.player.pos.constructor, pos = new V(), look = new V(-50, 8, 0);
      g.cameraRig.startCine({ letterbox: false, fov: innerWidth > innerHeight ? 44 : 58,
        pos: (t) => { const a = 0.55 + t * 0.03; return pos.set(-50 + Math.cos(a) * 58, 19 + t * 0.4, Math.sin(a) * 58); },
        look: () => look }, true);
      // only the canvas and the card: no perf readout, no dev badge, no HUD
      const css = document.createElement('style');
      css.textContent = '#perf,#dev,.hud,.coach,.notes,.note{display:none!important}';
      document.head.appendChild(css);
    },
    /** the card30 vista: a slow crane up past the Mainspring, the clock tower and the snow ridge in the low sun */
    async cardScene30(M, A) {
      const G = A.G, g = A.g;
      G.time(17.7); G.weather('clear'); G.settleEnv();
      G.noCamps(); G.clearMobs();
      G.place(-46, 30, 0);
      const b = g.scene.getObjectByName('skyline-beams'); if (b) b.visible = false;
      // no freight drone hangs its crate in the top edge, no lit guide line in the paving
      g.scene.traverse((q) => { if (q.name.startsWith('traffic-')) q.layers.set(31); });
      this.unmark(G, g);
      const V = g.player.pos.constructor, pos = new V(), look = new V();
      g.cameraRig.startCine({ letterbox: false, fov: 50,
        pos: (t) => pos.set(-6.0 - t * 0.7, 12.0 + t * 0.6, 7.8 - t * 0.3),
        look: (t) => look.set(-29 - t * 0.2, 12.5 + t * 0.45, -1.5) }, true);
      const css = document.createElement('style');
      css.textContent = '#perf,#dev,.hud,.coach,.notes,.note{display:none!important}';
      document.head.appendChild(css);
    },
  },
};
