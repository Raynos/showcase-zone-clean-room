// In-page runner for the media library (docs/media). Injected by tools/media/shoot.mjs after
// tools/golden/lib.js, the scene sets it borrows (golden, hud-matrix states and panels) and
// tools/media/shots.js + clips.js. Runs on the golden harness: fixed 60 Hz clock, seeded RNG,
// fresh save (tools/golden/init.js).
//
//   MEDIA.start(id)    stage a still or a clip; MEDIA.status turns 'done' (frozen) or 'error'
//   MEDIA.view(v)      'p' portrait 402x874, 'l' landscape 874x402 (touch), 'd' desktop (mouse)
//   MEDIA.act()        start a clip's action (runs as frames are stepped)
//   MEDIA.step(n)      thaw for n simulation frames, then freeze again; resolves when frozen
//   MEDIA.v            the view being shot; MEDIA.lens(o) a lens resolved for it (below)
//
// Lenses per view. A still is shot in portrait, landscape and desktop, and a lens framed for a tall
// phone can show the map's edge, or lose its subject, on a wide screen. So the camera hold
// (G._hold, set by G.cam, G.camBehind and G.camTrack) may carry overrides under p, l and d, and a
// shot item may carry `lens: { l: {...}, d: {...} }`; both are resolved every frame for the view
// being shot, the item's last. Hold keys: yaw, dyaw (a turn added to the yaw, after tracking), pitch,
// zoom, off (a tracked hold's offset), shoulder and fov (the rig's base field of view, degrees).
// Staging helpers resolve their own options with G.per(o), which takes p, l and d keys too (a hero
// spot, a boom) but never the item's `lens`, so no key is applied twice. G.v is the view.
(() => {
  const G = window.GOLDEN, H = window.__golden;
  const SAFE = { p: '62,0,34,0', l: '0,62,21,62', d: '0,0,0,0' };
  const M = (window.MEDIA = {
    status: 'idle', error: '', notes: [], sets: {}, shots: [], clips: [], cur: null, acting: false, actDone: false, v: 'p',
    /** an options object resolved for the view: { a: 1, d: { a: 2 } } is { a: 2 } in desktop */
    per(o = {}) {
      if (!o || typeof o !== 'object') return o;
      const { p, l, d, ...base } = o;
      return { ...base, ...({ p, l, d }[M.v] || {}) };
    },
    /** the camera hold resolved for the view, with the shot item's own `lens` laid on last */
    lens(o = {}) { return { ...M.per(o), ...((M.cur && M.cur.lens && M.cur.lens[M.v]) || {}) }; },
    /** apply the held camera for this frame */
    hold() {
      const g = window.game, h = G._hold;
      if (!h || !g || !g.cameraRig) return null;
      const r = M.lens(h), p = g.player.pos, rig = g.cameraRig;
      let yaw = r.yaw;
      if (r.track) { const to = Math.atan2(p.x - r.track.pos.x, p.z - r.track.pos.z); h.yaw = to + (h.off || 0); yaw = to + (r.off || 0); }
      yaw += r.dyaw || 0;
      rig.yaw = yaw; rig.pitch = r.pitch; rig.zoom = r.zoom; rig.idleLook = 0;
      if (r.fov) rig.baseFov = r.fov;
      return r;
    },
    find(id) { return M.shots.find((s) => s.id === id) || M.clips.find((s) => s.id === id); },
    /** a borrowed scene: 'golden:03-town-square-morning', 'hm:shooter-rifle', 'pn:bag-items' */
    borrowed(ref) {
      const [set, name] = ref.split(':');
      const list = M.sets[set] || [];
      const s = list.find((x) => x.name === name || G.file(x) === name);
      if (!s) throw new Error('no borrowed scene ' + ref);
      return s;
    },
    view(v) {
      const g = window.game, root = document.documentElement.style;
      const s = (SAFE[v] || SAFE.p).split(',');
      ['--sat', '--sar', '--sab', '--sal'].forEach((k, i) => root.setProperty(k, (+s[i] || 0) + 'px'));
      g.input.isTouch = v !== 'd';
      document.body.classList.toggle('desktop', v === 'd');
      g.resize(); g.hud.applyLayout(true);
      if (window.HM_AFTER) window.HM_AFTER({ mouse: v === 'd' });
    },
    start(id, v) {
      M.status = 'running'; M.error = ''; M.notes = G.notes = [];
      M.run(id, v).then(
        () => { M.status = 'done'; },
        (e) => { M.status = 'error'; M.error = String((e && e.stack) || e); H.freeze(); },
      );
      return 'started';
    },
    async run(id, v) {
      const item = M.find(id);
      if (!item) throw new Error('no such media item: ' + id);
      const base = item.use ? M.borrowed(item.use) : null;
      M.cur = item; M.acting = false; M.actDone = false; M.v = v || 'p';
      G.v = M.v; G.per = M.per;
      let held = null;
      H.pre = () => {
        const g = window.game;
        if (!g || !g.cameraRig) return;
        held = M.hold();
        if (M.cur && M.cur.each) { try { M.cur.each(G, g); } catch (e) { /* per-frame hold */ } }
      };
      H.post = () => {
        if (G._hold && window.game) window.game.cameraRig.shoulder = (held || M.lens(G._hold)).shoulder;
        const w = G._waiters;
        for (let i = w.length - 1; i >= 0; i--) if (w[i]()) w.splice(i, 1);
        if (M._stopAt && H.frame >= M._stopAt) { M._stopAt = 0; H.freeze(); const r = M._stepped; M._stepped = null; if (r) r(); }
      };
      const dev = (item.dev ?? base?.dev) !== false;
      await G.until(() => window.game && window.game.hud && window.game.player && (!dev || document.getElementById('dev')), 3600);
      const g = window.game;
      M.view(v || 'p');
      G.hideDev();
      g.state.d.settings.autoFollow = false;
      if (item.shake !== true) { g.cameraRig.shake = () => {}; g.cameraRig.kick = () => {}; g.cameraRig.punch = () => {}; }
      if (!item.tips) {
        for (const t of ['move', 'quest', 'dodge', 'kit', 'night', 'elite', 'skills', 'mount', 'swap', 'aim', 'sprint', 'map']) g.state.d.flags['tip_' + t] = 1;
        if (g.coach?.queue) g.coach.queue.length = 0;
        const css = document.createElement('style');
        css.textContent = '.coach{display:none!important}';
        document.head.appendChild(css);
      }
      if (dev) {
        await G.until(() => g.started, 600);
        G.time(item.hour ?? base?.hour ?? 11);
        G.weather(item.weather ?? base?.weather ?? 'clear');
        G.settleEnv();
      }
      H.seed(1000 + (item.seed ?? 7));
      if (base) await base.setup(G, g);
      if (item.setup) await item.setup(G, g);
      // a borrowed HUD-matrix state that opens something a re-layout puts away (the tray, the wheel)
      if (base && window.HM_AFTER && !H.frozen) { window.HM_AFTER({ mouse: v === 'd' }); await G.frames(8); }
      if (!H.frozen) { await G.frames(2); H.freeze(); }
      M.pauseCss();
    },
    // CSS animations run on the wall clock; hold them while the frame is frozen so a stepped clip
    // keeps the HUD's fades in step with the game
    _css: [],
    pauseCss() { M._css = []; for (const a of document.getAnimations?.() ?? []) { if (a.playState === 'running') { try { a.pause(); M._css.push(a); } catch (e) { /* gone */ } } } },
    playCss() { for (const a of M._css) { try { a.play(); } catch (e) { /* gone */ } } M._css = []; },
    step(n = 2) {
      return new Promise((resolve) => {
        M._stepped = () => { M.pauseCss(); resolve(H.frame); };
        M._stopAt = H.frame + n;
        M.playCss();
        H.thaw();
      });
    },
    act() {
      const c = M.cur, g = window.game;
      M.acting = true; M.actDone = false;
      if (!c || !c.act) { M.actDone = true; return 'none'; }
      c.act(G, g).then(() => { M.actDone = true; }, (e) => { M.actDone = true; M.notes.push('act: ' + e); });
      return 'acting';
    },
    /** the shot list for node: ids, views and sizes */
    list() { return [...M.shots, ...M.clips].map((s) => { const clip = M.clips.includes(s); return { id: s.id, views: s.views || (clip ? ['p'] : ['p', 'l', 'd']), clip }; }); },
  });
})();
