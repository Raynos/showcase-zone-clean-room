// The trailer's shots, as data: where each is staged, what happens, where the camera goes. Runs in
// the page after runner.js, the adapter (with tools/golden/lib.js) and trailer/capture.js; its shot
// names are also read by node (trailer/jobs.mjs).
//
// A shot: { name, hour (default 12.5, adapter.defaults), weather, dur (seconds recorded),
// setup(M, A, T, c) (staged, not recorded), action(M, A, T, c) (runs while recording) }; A.G is the
// golden harness and A.g the game, so a setup reads `async setup(M, { G, g }, T, c)`. Cameras are
// trailer mode's (src/systems/trailer.ts); `A(l, p)` here picks the landscape or the portrait value,
// since every shot is recorded in both.
(() => {
  const PI = Math.PI, T = window.TRAILER, G = window.GOLDEN;
  const A = (l, p) => (innerWidth > innerHeight ? l : p);
  const g = () => window.game;

  // ---- staging helpers (as tools/vfx/mech.js) -------------------------------------------------------
  const def = (id) => g().mobs.elites.map((x) => x.def).find((d) => d.id === id);
  const atk = (m, id) => m.attacks.find((a) => a.id === id) || (m.mech && m.mech.extra.find((a) => a.id === id));
  const force = (m, a) => { m.gcd = 0; m.cds.clear(); if (['stun', 'recover', 'windup', 'active'].includes(m.state)) { m.atk = null; m.state = 'chase'; m.stT = 0; } return m.forceAttack(a); };
  const calm = (m) => { if (m.state !== 'chase' && m.state !== 'idle' && m.alive) { if (m.tele) { g().fx.endTelegraph(m.tele); m.tele = null; } m.atk = null; m.locked = false; m.lift = 0; m.state = 'chase'; m.stT = 0; } };
  const windup = (m, t = 0.7) => G.until(() => m.state === 'windup' && m.pose.t >= t, 400);
  const strong = () => { const st = g().state; st.god = true; st.d.hp = st.maxHp; st.d.energy = st.maxEnergy; };
  /** a fresh field: no camps, no robots, the hero at a level with a weapon in hand */
  const field = (level, weapon) => { G.noCamps(); G.clearMobs(); G.level(level); if (weapon) G.weapon(weapon); strong(); g().player.setMode?.(null); };
  /** the stick toward a world bearing (0 = +z), at a strength */
  const run = (bearing, k = 1) => {
    const r = g().cameraRig; G.cam(bearing + PI, r.pitch, 1);
    g().input.stick = { active: true, ox: 80, oy: 700, x: 0, y: -k };
  };
  const stopRun = () => { g().input.stick = { active: false, ox: 0, oy: 0, x: 0, y: 0 }; G.camFree(); };
  const tap = (b, f = 3) => G.tap(b, f);
  /** light attacks on a beat for `secs` */
  const flurry = async (secs, every = 0.26) => { const n = Math.round(secs / every); for (let i = 0; i < n; i++) { await tap('attack', 3); await G.secs(every - 0.05); } };
  const ring = (kind, cx, cz, n, r, o = {}) => { const out = []; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + 0.3; out.push(G.spawn(kind, cx + Math.sin(a) * r, cz + Math.cos(a) * r, { aggro: true, ...o })); } return out; };
  const face = (m) => G.face(m.pos.x, m.pos.z);

  T.shots.push(
    // ---------------------------------------------------------------- establishing
    { name: 'town', hour: 9.6, dur: 3.4, async setup(M, { G, g }, T) {
      field(6);
      G.place(-30, 0, PI / 2);
      g.trailer.path({ pts: [[-92, 34, 46], [-66, 26, 22], [-38, 20, 6]], look: [[-40, 4, 0], [-22, 3, -2], [-4, 6, 0]], dur: 3.4, fov: A(50, 62), ease: false });
      await G.secs(0.1);
    } },
    // ---------------------------------------------------------------- fights
    { name: 'mites', hour: 12.5, dur: 3.2, async setup(M, { G, g }, T, c) {
      field(8, 'bandsaw');
      G.place(80, 0, 2.1);
      c.a = G.spawn('mite', 82.2, -1.2, { level: 3, aggro: true, hpMul: 3 });
      G.spawn('mite', 81.0, -2.8, { level: 3, aggro: true, hpMul: 3 });
      G.spawn('mite', 83.4, 0.6, { level: 3, aggro: true, hpMul: 3 });
      G.spawn('pallet', 85.5, -0.5, { level: 4, aggro: true, hpMul: 3 });
      await G.settleMobs();
      g.combat.target = c.a; face(c.a);
      g.trailer.orbit({ at: g.player, r: A(3.9, 4.8), h: 1.1, yaw: 2.1 + PI + 0.55, rate: -0.15, look: 0.9, fov: A(46, 58) });
      await G.secs(0.6);
    }, async action(M, { G, g }, T, c) { await flurry(3.2); } },

    { name: 'pallet', hour: 15.5, dur: 3.4, async setup(M, { G, g }, T, c) {
      field(8, 'bandsaw');
      const e = def('big_pallet');
      const m = G.spawn(e.kind, 37.1, -14.0, { level: e.level, variant: e.variant, elite: e, hpMul: 30, aggro: true });
      c.m = m;
      G.place(44.5, -16.9, -1.20);
      await G.settleMobs();
      calm(m);
      m.pos.copy(m.home); m.vx = m.vz = 0;
      m.yaw = Math.atan2(g.player.pos.x - m.pos.x, g.player.pos.z - m.pos.z);
      g.combat.target = m; m.gcd = 9; face(m);
      // Pan from one spot on the roadside. Translating with the charge puts a lamppost across the action.
      const centre = g.player.pos.clone().lerp(m.pos, 0.49), r = A(7.9, 10.0), yaw = 2.30;
      const eye = [centre.x + Math.sin(yaw) * r, centre.y + 2.15, centre.z + Math.cos(yaw) * r];
      // The combatants split at the dodge. Follow the hero out of the tell in the narrow phone frame.
      g.trailer.fixed(eye, (t) => {
        const enemyWeight = 0.49 * Math.max(0, 1 - Math.max(0, t - 0.55) / 0.38);
        return centre.copy(g.player.pos).lerp(m.pos, enemyWeight).setY(g.player.pos.y + 1.18);
      }, A(52, 65));
      await G.frames(1);
    }, async action(M, { G, g }, T, c) {
      const m = c.m; force(m, atk(m, 'ram'));
      await windup(m, 0.82);
      // roll aside through the ram, then punish the skid
      g.input.stick = { active: true, ox: 80, oy: 700, x: 1, y: 0 }; G.cam(Math.atan2(g.player.pos.x - m.pos.x, g.player.pos.z - m.pos.z), 0.2, 1);
      await tap('dodge', 3); await G.secs(0.25); stopRun();
      await G.until(() => m.state === 'recover', 120);
      face(m); g.combat.target = m;
      await tap('attack'); await G.secs(0.25); await tap('attack'); await G.secs(0.25);
      g.input.press('attack'); await G.secs(0.7); g.input.release('attack');
    } },

    { name: 'laser', hour: 16, dur: 3.0, async setup(M, { G, g }, T, c) {
      field(10, 'rivet_rifle');
      const e = def('plumb_prime');
      const m = G.spawn(e.kind, e.x, e.z, { level: e.level, variant: e.variant, elite: e, hpMul: 30, aggro: true });
      c.m = m;
      G.place(e.x + Math.sin(2.4) * 11, e.z + Math.cos(2.4) * 11, 2.4 - PI);
      await G.settleMobs(); await G.secs(0.4);
      g.combat.target = m; face(m); m.gcd = 9;
      // behind the hero's shoulder, the drone up ahead: the lock runs toward the lens
      g.trailer.orbit({ at: g.player, r: A(4.2, 5.2), h: 1.4, yaw: 2.4 - 0.45, rate: 0.04, look: 1.6, fov: A(52, 64) });
      force(m, atk(m, 'plumbline'));
      await windup(m, 0.2);
    }, async action(M, { G, g }, T, c) {
      await G.until(() => c.m.state === 'active', 300); await G.secs(0.9);
      face(c.m); await tap('attack');
    } },

    { name: 'horse', hour: 16.8, dur: 3.2, async setup(M, { G, g }, T, c) {
      field(6);
      const h = G.interactable('horse_mount');
      G.place(h.pos.x + 1, h.pos.z + 1, -PI / 2);
      await G.secs(0.3);
      h.onUse();
      await G.secs(0.8);
      const b = Math.atan2(-176 + 140, 84 - 78);
      g.player.teleport(-124, g.groundY(-124, 81, 1e3) + 0.2, 81, b);
      run(b); g.input.press('sprint');
      await G.secs(1.4);
      g.trailer.follow({ off: [A(-6.2, -6.8), 1.3, A(1.2, 0.6)], look: [0, 1.5, 1.4], fov: A(48, 60), k: 3 });
      await G.secs(0.2);
    } },

    { name: 'zip', hour: 16.5, dur: 3.0, async setup(M, { G, g }, T, c) {
      field(6);
      const z = G.interactable('zipline');
      G.place(z.pos.x, z.pos.z, 0, z.pos.y - 0.4);
      await G.secs(0.3);
      z.onUse();
      await G.secs(1.2);
      const L = g.town.ziplineLanding, P = g.player.pos;
      // behind and above the rider, looking down the line to the landing
      const back = () => { const dx = L.x - P.x, dz = L.z - P.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
      const V = P.constructor, cp = new V(), lk = new V();
      g.cameraRig.startCine({ letterbox: false, fov: A(56, 66),
        pos: () => { const [ux, uz] = back(); return cp.set(P.x - ux * 4.6 + uz * 1.3, P.y + 0.9, P.z - uz * 4.6 - ux * 1.3); },
        look: () => { const [ux, uz] = back(); return lk.set(P.x + ux * 9, P.y - 2.6, P.z + uz * 9); } }, true);
      await G.secs(0.2);
    } },

    { name: 'storm', hour: 19.4, weather: 'storm', dur: 3.2, async setup(M, { G, g }, T, c) {
      field(9);
      g.east.lightBeacon(1, true);
      G.place(-11, 158, PI);
      g.trailer.path({ pts: [[-15, 1.2, 168], [-13, 1.6, 163]], look: [[-11, 6, 146], [-11, 6.5, 146]], dur: 3.2, fov: A(46, 58), ease: false });
      run(PI, 0.55);
      await G.secs(0.3);
    }, async action(M, { G, g }) { await G.secs(0.5); g.env.strike(-30, 120); await G.secs(1.6); g.env.strike(10, 110); } },

    { name: 'nibbles', hour: 23.4, dur: 3.0, async setup(M, { G, g }, T, c) {
      field(6, 'rebar_pike');
      const e = def('sir_nibbles');
      const m = G.spawn(e.kind, e.x, e.z, { level: e.level, variant: e.variant, elite: e, hpMul: 30, aggro: true });
      c.m = m;
      G.place(e.x + Math.sin(0.9) * 11, e.z + Math.cos(0.9) * 11, 0.9 - PI);
      await G.settleMobs(); await G.secs(0.3);
      g.combat.target = m; face(m); m.gcd = 9;
      g.trailer.orbit({ at: () => g.player.pos.clone().lerp(m.pos, 0.5), r: A(9, 11), h: 1.3, yaw: 0.9 + PI / 2, rate: 0.04, look: 1.0, fov: A(48, 60), k: 2 });
      const trick = m.mech && m.mech.trick('joust');
      force(m, trick.attacks[0]);
      await windup(m, 0.35);
    }, async action(M, { G, g }, T, c) {
      await windup(c.m, 0.85);
      g.input.stick = { active: true, ox: 80, oy: 700, x: 1, y: 0 }; G.cam(Math.atan2(g.player.pos.x - c.m.pos.x, g.player.pos.z - c.m.pos.z), 0.2, 1);
      await tap('dodge', 3); await G.secs(0.3); stopRun();
      await G.secs(0.5); face(c.m); g.combat.target = c.m; await flurry(1.0);
    } },

    { name: 'gauntlet', hour: 13, dur: 3.2, async setup(M, { G, g }, T, c) {
      field(18, 'arc_cutter');
      G.place(90, -203, -PI / 2);
      g.east.startGauntlet();
      await G.until(() => g.east.gState === 'fight', 600);
      await G.settleMobs();
      await G.secs(2.6);
      g.combat.od = 100;
      g.trailer.orbit({ at: g.player, r: A(4.8, 6), h: 1.6, yaw: PI / 2, rate: 0.35, look: 0.8, fov: A(52, 64) });
      await G.secs(0.1);
    }, async action(M, { G, g }) { await tap('skill1', 4); await G.secs(1.0); await tap('overdrive', 4); await G.secs(1.2); await flurry(0.8); } },

    // ---------------------------------------------------------------- bosses
    { name: 'warden', dur: 3.6, async setup(M, { G, g }, T, c) {
      G.level(14); G.weapon('arc_cutter'); strong();
      g.hooks.enterVault();
      await G.until(() => g.interior === 'vault' && !g.travelling, 600);
      await G.secs(0.5);
      g.player.teleport(200, -54, -58, PI);
      g.vault.startBoss();
      await G.until(() => g.vault.stage === 'boss', 900);
      const m = g.vault.warden; c.m = m;
      m.takeHit({ dmg: m.maxHp * 0.4, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff }); await G.secs(1.2);
      m.takeHit({ dmg: m.maxHp * 0.3, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff }); await G.secs(1.0);
      const x = g.vault.exam; x.lanes.length = 0; x.laneT = 99; calm(m); x.state = 'rest'; x.t = 0;
      for (const p of x.pillars) { p.lamp.visible = false; p.targetable = false; }
      g.player.teleport(m.pos.x + 0.6, -54, m.pos.z + 3.4, PI); face(m); g.combat.target = m;
      // inside the ring of pillars, low, the hero and the Warden in front of the far lamps
      g.trailer.orbit({ at: () => g.player.pos.clone().lerp(m.pos, 0.5), r: A(6.2, 7.2), h: 0.9, yaw: 0.35, rate: 0.16, look: 1.9, fov: A(56, 68), k: 3 });
      await G.until(() => x.state === 'show', 300);
    }, async action(M, { G, g }, T, c) {
      const x = g.vault.exam;
      void flurry(1.6, 0.3);
      await G.until(() => x.state === 'ask', 400); await G.secs(0.15);
      for (const i of x.seq.slice()) { x.pillars[i].takeHit({ dmg: 1, crit: false, dirX: 0, dirZ: 1, knock: 0, heavy: false, source: 'melee', color: 0 }); await G.secs(0.3); }
      await G.secs(0.3); face(c.m); await flurry(0.8);
    } },

    { name: 'assemble', dur: 3.4, async setup(M, { G, g }, T, c) {
      G.level(20); G.weapon('arc_cutter'); strong();
      g.hooks.enterArena();
      await G.until(() => g.interior === 'arena' && !g.travelling && g.arena.titan, 600);
      await G.secs(0.5);
      g.arena.retry = true;
      g.player.teleport(80, -180, -100, PI);
      g.trailer.path({ pts: [[84.5, -179.2, -111], [83.2, -178.4, -116]], look: [[80, -172, -140], [80, -171, -140]], dur: 3.4, fov: A(56, 70), ease: false });
      run(PI, 0.6);
      await G.until(() => g.arena.stage === 'assemble', 900);
    }, async action(M, { G, g }) { await G.secs(1.0); stopRun(); } },

    { name: 'titan2', dur: 3.6, async setup(M, { G, g }, T, c) {
      G.level(20); G.weapon('arc_cutter'); strong();
      g.hooks.enterArena();
      await G.until(() => g.interior === 'arena' && !g.travelling && g.arena.titan, 600);
      await G.secs(0.5);
      g.arena.retry = true;
      g.player.teleport(80, -180, -100, PI);
      await G.until(() => g.arena.stage === 'fight', 900);
      const t = g.arena.titan; c.t = t;
      g.player.teleport(79, -180, -121, PI);
      // over the hero's shoulder, up at the Titan
      g.trailer.path({ pts: [[A(80.6, 79.4), -178.9, -114.6], [A(80.2, 79.2), -178.7, -116.4]], look: [[A(79.5, 79.8), -171.5, -138], [A(79.5, 79.8), -170.5, -138]], dur: 3.6, fov: A(60, 72), ease: false });
      await G.secs(0.3);
      t.takeHit({ dmg: t.maxHp * 0.42, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff });
      await G.secs(0.2);
    } },

    { name: 'fist', dur: 3.6, async setup(M, { G, g }, T, c) {
      G.level(20); G.weapon('arc_cutter'); strong();
      g.hooks.enterArena();
      await G.until(() => g.interior === 'arena' && !g.travelling && g.arena.titan, 600);
      await G.secs(0.5);
      g.arena.retry = true;
      g.player.teleport(80, -180, -100, PI);
      await G.until(() => g.arena.stage === 'fight', 900);
      const m = g.arena.titan; c.m = m;
      g.player.teleport(80, -180, -127, PI);
      await G.secs(1.4);
      g.arena.plantCd = 0; g.arena.plantT = 0; calm(m); await G.frames(6);
      // where the right fist comes down (beside the Titan, a step ahead): the lens low beside it
      const s = Math.sin(m.yaw), co = Math.cos(m.yaw), fx = m.pos.x - co * 6 + s * 1, fz = m.pos.z + s * 6 + co * 1;
      c.f = [fx, fz];
      g.player.teleport(fx + co * 4 + s * 3, -180, fz - s * 4 + co * 3, PI);
      face({ pos: { x: fx, z: fz } });
      g.trailer.fixed([fx - co * A(9, 10) + s * A(7, 8), -178.4, fz + s * A(9, 10) + co * A(7, 8)], [fx + co * 1.5, -175.5, fz - s * 1.5], A(58, 70));
      force(m, atk(m, 'fist'));
      await windup(m, 0.3);
    }, async action(M, { G, g }, T, c) {
      const a = g.arena, m = c.m;
      await G.until(() => a.plantT > 0, 400);
      await G.secs(0.3);
      const f = a.fist.pos;
      face(a.fist); g.combat.target = a.fist;
      run(Math.atan2(f.x - g.player.pos.x, f.z - g.player.pos.z), 1);
      await G.until(() => Math.hypot(g.player.pos.x - f.x, g.player.pos.z - f.z) < 3.0, 50); stopRun();
      face(a.fist);
      for (let i = 0; i < 4; i++) { await tap('attack'); await G.secs(0.22); a.fist.takeHit({ dmg: 1, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: true, source: 'melee', color: 0xffc46a }); }
      m.breakImmune = 0; m.forceBreak();
    } },

    { name: 'ult', dur: 3.0, async setup(M, { G, g }, T, c) {
      G.level(20); G.weapon('arc_cutter'); strong();
      g.hooks.enterArena();
      await G.until(() => g.interior === 'arena' && !g.travelling && g.arena.titan, 600);
      await G.secs(0.5);
      g.arena.retry = true;
      g.player.teleport(80, -180, -100, PI);
      await G.until(() => g.arena.stage === 'fight', 900);
      const m = g.arena.titan; c.m = m;
      g.player.teleport(80, -180, -128, PI);
      await G.secs(0.8);
      m.breakImmune = 0; m.forceBreak(); m.holdBroken && m.holdBroken(9);
      g.combat.target = m; face(m); g.combat.od = 100;
      g.trailer.orbit({ at: g.player, r: A(8, 9.5), h: 1.0, yaw: PI * 0.12, rate: 0.12, look: 4.5, fov: A(60, 72) });
      await G.secs(0.3);
    }, async action(M, { G, g }) { await G.secs(0.2); await tap('overdrive', 4); await G.secs(1.6); await flurry(1.0); } },
  );
})();

// ==================================================================================================
// The 30 s polished trailer (edit "trailer-30", docs/media/trailer/TRAILER-30.md): every shot is named
// t30-*. Landscape only. The rules these shots keep (TRAILER-BAR.md): the hero faces the lens when he is
// the subject (T30.faceCam), a moving hero is led or flanked, never chased (the zipline into town is the
// one shot from behind, on purpose), and nothing that reads as HUD is drawn in the world (T30.clean).
(() => {
  const PI = Math.PI, T = window.TRAILER, G = window.GOLDEN;
  const g = () => window.game;
  const T30 = (window.T30 = {
    /**
     * Hide what reads as HUD in the canvas, for one shot: the lantern beams on the skyline (by day they
     * draw as white bars in the sky), and with `tells: false` the ground telegraphs and the held marks
     * over robots (aim brackets, stun arcs). The game's own effects (hits, sparks, trails) stay.
     */
    clean(o = {}) {
      const gm = g(), b = gm.scene.getObjectByName('skyline-beams');
      if (b) b.visible = !!o.beams;
      // the marks mesh sets its own visibility each frame: a layer the lens never draws hides it
      // and the brass stun gauges over robots are ribbon strips of their own row (RB.GAUGE, 8): drop just those
      if (o.tells === false) {
        gm.fx.marks.mesh.layers.set(31); gm.fx.spot = () => {};
        const rb = gm.fx.ribbons, ip = rb.imPoint.bind(rb);
        rb.imPoint = (...a) => { if (a[11] !== 8) ip(...a); };
      }
    },
    /** a fresh field: no camps, no robots, the hero strong at a level with a weapon in hand */
    field(level, weapon) {
      const gm = g(); G.noCamps(); G.clearMobs(); G.level(level); if (weapon) G.weapon(weapon);
      const st = gm.state; st.god = true; st.d.hp = st.maxHp; st.d.energy = st.maxEnergy; gm.player.setMode?.(null);
    },
    /** turn the hero toward the lens at [x, y, z], `off` radians off it (three-quarter is about 0.6) */
    faceCam(cam, off = 0) {
      const p = g().player;
      p.yaw = Math.atan2(cam[0] - p.pos.x, cam[2] - p.pos.z) + off; p.root.rotation.y = p.yaw;
    },
    /** the stick held toward a world bearing (0 = +z), at a strength, steering every frame */
    steer(bearing, k = 1) {
      G._hold = { yaw: bearing + PI, pitch: 0.15, zoom: 1, shoulder: 0 };
      g().input.stick = { active: true, ox: 80, oy: 700, x: 0, y: -k };
    },
    stop() { g().input.stick = { active: false, ox: 0, oy: 0, x: 0, y: 0 }; G._hold = null; },
    async tap(b, f = 3) { await G.tap(b, f); },
    /** light attacks on a beat for `secs` */
    async flurry(secs, every = 0.26) { const n = Math.round(secs / every); for (let i = 0; i < n; i++) { await G.tap('attack', 3); await G.secs(every - 0.05); } },
    /** the Titan's arena, staged up to the fight (stage 'fight') or the assembly */
    async arena(stage = 'fight') {
      const gm = g(); G.level(20); G.weapon('arc_cutter');
      const st = gm.state; st.god = true; st.d.hp = st.maxHp; st.d.energy = st.maxEnergy;
      gm.hooks.enterArena();
      await G.until(() => gm.interior === 'arena' && !gm.travelling && gm.arena.titan, 600);
      await G.secs(0.5);
      gm.arena.retry = true;
      gm.player.teleport(80, -180, -100, PI);
      if (stage === 'fight') await G.until(() => gm.arena.stage === 'fight', 900);
      return gm.arena.titan;
    },
    /** a lens that looks at the hero softly (a lagged look point), from a fixed spot */
    softLook(pos, lookOff, fov, k = 0.12, target) {
      const gm = g(), P = target || gm.player.pos, V = gm.player.pos.constructor, lk = new V(), sm = new V();
      let init = false;
      gm.trailer.fixed(pos, () => {
        lk.set(P.x + lookOff[0], P.y + lookOff[1], P.z + lookOff[2]);
        if (!init) { sm.copy(lk); init = true; } else sm.lerp(lk, k);
        return sm;
      }, fov);
    },
    /** a camera that rides along a straight line at constant speed, looking at a (soft) point */
    dolly(from, to, dur, look, fov) {
      const gm = g();
      gm.trailer.path({ pts: [from, to], look, dur, fov, ease: false });
    },
  });
  const atk = (m, id) => m.attacks.find((a) => a.id === id) || (m.mech && m.mech.extra.find((a) => a.id === id));
  const force = (m, a) => { m.gcd = 0; m.cds.clear(); if (['stun', 'recover', 'windup', 'active'].includes(m.state)) { m.atk = null; m.state = 'chase'; m.stT = 0; } return m.forceAttack(a); };
  const calm = (m) => { if (m.state !== 'chase' && m.state !== 'idle' && m.alive) { if (m.tele) { g().fx.endTelegraph(m.tele); m.tele = null; } m.atk = null; m.locked = false; m.lift = 0; m.state = 'chase'; m.stT = 0; } };
  const def = (id) => g().mobs.elites.map((x) => x.def).find((d) => d.id === id);
  const face = (m) => G.face(m.pos.x, m.pos.z);

  T.shots.push(
    // ================================================================ act 1: the world (title score)
    // Brasswick in the morning: a rising push over the square, the Mainspring turning in its fountain,
    // the clock tower and the snow ridge behind. Frame 0 is the cover.
    { name: 't30-town', hour: 9.4, dur: 3.0, async setup(M, { G, g }) {
      T30.field(6); T30.clean();
      G.place(-46, 30, 0);
      g.trailer.path({ pts: [[-1.6, 5.6, 7.6], [-4.2, 8.2, 5.6], [-7.0, 10.8, 3.8]], look: [[-26.4, 6.8, -1.2], [-27.3, 8.5, -1.2], [-28.2, 10.0, -1.2]], dur: 3.0, fov: 50, ease: false });
      await G.secs(0.05);
    } },

    // The zipline home: the one shot from behind, on purpose. Over Rook's shoulder, the town opens out
    // under his boots as the wire carries him over the wall.
    { name: 't30-zip', hour: 10.4, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(6); T30.clean();
      const z = G.interactable('zipline');
      G.place(z.pos.x, z.pos.z, 0, z.pos.y - 0.4); await G.secs(0.3);
      z.onUse(); await G.secs(2.4);
      const P = g.player.pos, L = g.town.ziplineLanding, V = P.constructor, cp = new V(), lk = new V();
      const u = () => { const dx = L.x - P.x, dz = L.z - P.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
      g.cameraRig.startCine({ letterbox: false, fov: 58,
        pos: () => { const [ux, uz] = u(); return cp.set(P.x - ux * 3.2 - uz * 2.5, P.y + 1.5, P.z - uz * 3.2 + ux * 2.5); },
        look: () => { const [ux, uz] = u(); return lk.set(P.x + ux * 8, P.y - 2.6, P.z + uz * 8); } }, true);
      await G.frames(1);
    } },

    // The whole zone from the west in the afternoon: the windmill, Brasswick in its walls, the Blast
    // Wall, the six bands climbing east to the quarry and the peaks. A slow crane forward and down.
    { name: 't30-zone', hour: 16.0, dur: 3.0, async setup(M, { G, g }) {
      T30.field(6); T30.clean();
      G.place(-60, 30, 0);
      g.trailer.path({ pts: [[-236, 80, 64], [-214, 70, 56]], look: [[80, 0, -30], [72, -2, -28]], dur: 3.0, fov: 55, ease: false });
      await G.secs(0.05);
    } },

    // The Arc Field at dusk: an orbit round the Great Coil, its cyan rings lit, the gauntlet's courts
    // and the quarry wall behind.
    { name: 't30-coil', hour: 18.8, dur: 3.0, async setup(M, { G, g }) {
      T30.field(6); T30.clean();
      G.place(-60, 30, 0);
      g.trailer.orbit({ at: [62, 0, -154], r: 30, h: 9, yaw: -0.85, rate: 0.07, look: 13, fov: 52 });
      await G.secs(0.05);
    } },

    // ================================================================ act 2: the play (gauntlet score)
    // The hit on 8 s: a saber string through a Crate Mite pack, from the mites' side, Rook's face to
    // the lens. The cut's in-point is a hit landing.
    { name: 't30-mites', hour: 15.2, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(8, 'bandsaw'); T30.clean({ tells: false });
      G.place(78, 4, 0);
      const k = { level: 3, aggro: true, hpMul: 6 };
      c.a = G.spawn('mite', 79.6, 1.6, k);
      G.spawn('mite', 77.6, 1.2, k);
      G.spawn('mite', 80.8, 3.4, k);
      await G.settleMobs();
      g.combat.target = c.a; face(c.a);
      const b = Math.atan2(c.a.pos.x - g.player.pos.x, c.a.pos.z - g.player.pos.z);
      g.trailer.orbit({ at: () => g.player.pos.clone().lerp(c.a.pos, 0.4), r: 5.6, h: 1.2, yaw: b + 0.75, rate: -0.12, look: 0.9, fov: 46, k: 3 });
      await G.secs(0.3);
    }, async action(M, { G, g }) { await T30.flurry(3.0, 0.27); } },

    // The horse at golden hour, galloping the lakeshore track through the hoops: the lens leads,
    // ahead and to the outside, so the lake and the hoops are behind the rider.
    { name: 't30-horse', hour: 17.3, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(6); T30.clean();
      const rings = []; for (const o of g.scene.children) if (o.geometry && o.geometry.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - 2.3) < 0.01) rings.push(o.position);
      const h = G.interactable('horse_mount');
      G.place(h.pos.x + 1, h.pos.z + 1, -PI / 2);
      await G.secs(0.3); h.onUse(); await G.secs(0.8);
      let k = 2; const P = g.player.pos, sx = -172, sz = 82;
      g.player.teleport(sx, g.groundY(sx, sz, 1e3) + 0.2, sz, Math.atan2(rings[2].x - sx, rings[2].z - sz));
      T.pre = () => {
        let t = rings[k]; if (Math.hypot(t.x - P.x, t.z - P.z) < 3 && k < rings.length - 1) { k++; t = rings[k]; }
        T30.steer(Math.atan2(t.x - P.x, t.z - P.z));
      };
      g.input.press('sprint');
      await G.secs(1.0);
      g.trailer.follow({ off: [3.4, 1.0, 5.5], look: [0, 1.8, 0.5], fov: 50, k: 3 });
      await G.frames(1);
    } },

    // The hoverboard park: off the first kicker into a backflip, the lens beside the lander, ahead of
    // the rider.
    { name: 't30-board', hour: 15.6, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(6); T30.clean();
      const h = G.interactable('board_rack');
      G.place(-31, 170, -PI / 2); await G.secs(0.2); h.onUse(); await G.secs(0.3);
      const P = g.player.pos;
      T.pre = () => T30.steer(-PI / 2 + Math.max(-0.6, Math.min(0.6, (170 - P.z) * 0.3)));
      await G.until(() => P.x < -38.5, 600);
      T30.softLook([-56, 3.2, 175], [-1.0, 0.9, 0], 46, 0.15);
      await G.frames(1);
    }, async action(M, { G, g }) {
      const P = g.player.pos;
      await G.until(() => P.x < -48.6, 600); g.input.press('dodge'); await G.secs(0.1); g.input.release('dodge');
    } },

    // A perfect dodge through a Pallet Jack's charge into the counter: the slow-motion beat.
    { name: 't30-counter', hour: 12.8, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(6, 'shop_blade'); T30.clean({ tells: false });
      g.player.invuln = 0;
      // on the Plumb Heights' dry bank, the survey tripod and the red escarpment behind (not the yard the mites use)
      G.place(162, 156, 0);
      const m = G.spawn('pallet', 162 + Math.sin(-1.8) * 5, 156 + Math.cos(-1.8) * 5, { level: 6, aggro: true, hpMul: 6 });
      c.m = m; await G.settleMobs(); g.combat.target = m; face(m);
      const b = Math.atan2(m.pos.x - g.player.pos.x, m.pos.z - g.player.pos.z);
      g.trailer.orbit({ at: g.player, r: 4.2, h: 0.9, yaw: b + 1.25, rate: 0.06, look: 1.1, fov: 50, k: 4 });
      await G.secs(0.3);
    }, async action(M, { G, g }, T, c) {
      const m = c.m;
      await G.secs(0.2);
      const a = m.attacks.slice().sort((x, y) => (y.windup ?? 0) - (x.windup ?? 0))[0];
      force(m, a);
      await G.until(() => m.state === 'active', 200);
      await G.tap('dodge', 2); await G.secs(0.15); await G.tap('attack', 3); await G.secs(0.4); await G.tap('attack', 3);
    } },

    // Meteor Drive: the pike's Overdrive, the leap and the crater, robots thrown.
    { name: 't30-meteor', hour: 14.2, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(12, 'rebar_pike'); T30.clean({ tells: false });
      G.place(46, 186, PI);
      const k = { level: 8, aggro: true, hpMul: 8 };
      c.a = G.spawn('pallet', 46.2, 180.6, k); G.spawn('mite', 44.0, 181.4, k); G.spawn('mite', 48.4, 181.2, k);
      await G.settleMobs(); g.combat.target = c.a; face(c.a); g.combat.od = 100;
      const b = Math.atan2(c.a.pos.x - g.player.pos.x, c.a.pos.z - g.player.pos.z);
      g.trailer.orbit({ at: () => g.player.pos.clone().lerp(c.a.pos, 0.5), r: 7.2, h: 2.0, yaw: b + PI / 2 - 0.35, rate: 0.08, look: 1.0, fov: 50, k: 2 });
      await G.secs(0.3);
    }, async action(M, { G, g }) { await G.secs(0.3); await G.tap('overdrive', 3); } },

    // The night shift: headlamps on the wet field road, Rook in the lamp light.
    { name: 't30-night', hour: 23.4, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(4, 'shop_blade'); T30.clean({ tells: false, beams: true });
      // in Rivet Row's wet steel yard, the ribs and the cliff behind (not the Crate Fields yard the mites use)
      const X = 172, Z = -150;
      G.place(X, Z, 0);
      const k = { level: 3, variant: 'night', aggro: true, hpMul: 6 };
      c.a = G.spawn('mite', X + 2.6, Z - 1.8, k); G.spawn('pallet', X + 4.6, Z + 0.8, { ...k, level: 4 }); G.spawn('mite', X + 3.4, Z + 2.2, k);
      await G.settleMobs(); g.combat.target = c.a; face(c.a);
      const b = Math.atan2(c.a.pos.x - g.player.pos.x, c.a.pos.z - g.player.pos.z);
      g.trailer.orbit({ at: () => g.player.pos.clone().lerp(c.a.pos, 0.4), r: 4.8, h: 1.0, yaw: b + 0.8, rate: 0.1, look: 1.0, fov: 48, k: 3 });
      await G.secs(0.3);
    }, async action(M, { G, g }) { await T30.flurry(3.0, 0.28); } },

    // Storm Hour: the beacon on the north causeway lit, rain, lightning over the ridge; Rook stands
    // under it, three-quarter to the lens.
    { name: 't30-storm', hour: 19.4, weather: 'storm', dur: 3.0, async setup(M, { G, g }) {
      T30.field(9); T30.clean({ beams: true });
      g.east.lightBeacon(1, true);
      G.place(-10.2, 155.6, 0);
      const cam = [-7.2, 1.3, 159.6];
      T30.faceCam(cam, 0.55);
      g.trailer.path({ pts: [cam, [-6.8, 2.2, 159.0]], look: [[-10.6, 4.2, 150], [-10.8, 6.6, 148]], dur: 3.0, fov: 56, ease: false });
      await G.secs(0.1);
    }, async action(M, { G, g }) { await G.secs(0.35); g.env.strike(-30, 120); await G.secs(1.5); g.env.strike(14, 112); } },

    // The supply drop: a crate off the freighter comes down beside Rook in the Crate Fields.
    { name: 't30-drop', hour: 16.4, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(3); T30.clean();
      G.place(36, 8, 0);
      g.state.setFlag('left_town'); await G.frames(12);
      g.cratefall.callPass({ x: 44, z: 4 });
      // the drop aimed at the point (a pass can carry others, elsewhere in the zone)
      const mine = () => g.cratefall.schedule().slice().sort((a, b) => Math.hypot(a.x - 44, a.z - 4) - Math.hypot(b.x - 44, b.z - 4))[0];
      await G.until(() => { const d = mine(); return d && d.eta < 1.6; }, 6000);
      const d = mine(); c.d = d;
      G.place(d.x - 3.2, d.z + 5.4, 0);
      const gy = (x, z) => g.groundY(x, z, 1e3), cam = [d.x + 0.6, gy(d.x + 0.6, d.z + 9.6) + 1.4, d.z + 9.6];
      T30.faceCam(cam, -0.3);
      g.trailer.path({ pts: [cam, [d.x + 1.4, gy(d.x + 1.4, d.z + 10.4) + 1.5, d.z + 10.4]], look: [[d.x - 1, d.y + 5, d.z], [d.x - 1.2, d.y + 1.6, d.z]], dur: 3.0, fov: 54 });
      await G.frames(1);
    } },

    // Shift Boss Slag, a gate elite, broken and finished.
    { name: 't30-slag', hour: 17.0, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(14, 'shop_blade'); T30.clean({ tells: false });
      const e = def('slag_boss');
      G.place(e.x + Math.sin(0.25) * 3.4, e.z + Math.cos(0.25) * 3.4, 0.25 - PI);
      const m = G.spawn(e.kind, e.x, e.z, { level: e.level, variant: e.variant, elite: e, hpMul: e.hpMul, aggro: true });
      c.m = m; await G.settleMobs(); g.combat.target = m; face(m);
      m.hp = m.maxHp * 0.2; if (m.mech) m.mech.crackT = 9;
      g.trailer.orbit({ at: () => g.player.pos.clone().lerp(m.pos, 0.45), r: 6.2, h: 1.1, yaw: 0.25 + 1.0, rate: 0.1, look: 1.4, fov: 50, k: 3 });
      await G.secs(0.3);
    }, async action(M, { G, g }, T, c) { await T30.flurry(1.0, 0.28); c.m.breakImmune = 0; c.m.forceBreak(); await T30.flurry(1.8, 0.28); } },

    // The gauntlet: a court full of machines, the Arc Cutter's skill through the pack.
    { name: 't30-blade', hour: 13.2, dur: 3.0, async setup(M, { G, g }) {
      T30.field(18, 'arc_cutter'); T30.clean({ tells: false });
      G.place(90, -203, -PI / 2);
      g.east.startGauntlet();
      await G.until(() => g.east.gState === 'fight', 600);
      g.player.invuln = 900; await G.settleMobs(); await G.secs(3.0);
      g.combat.od = 100;
      g.trailer.orbit({ at: g.player, r: 6.2, h: 2.8, yaw: PI / 2 + 0.4, rate: 0.24, look: 0.8, fov: 56 });
      await G.secs(0.1);
    }, async action(M, { G, g }) { await T30.flurry(0.5, 0.25); await G.tap('skill1', 3); await G.secs(1.0); await T30.flurry(1.2, 0.27); } },

    // ================================================================ act 3: the spectacle (boss score)
    // The Titan wakes: crates fly into a 15 m body; low beside Rook, who looks up at it in profile.
    { name: 't30-wake', dur: 3.6, async setup(M, { G, g }) {
      await T30.arena('assemble');
      g.player.teleport(78.6, -180, -117.6, PI);
      await G.until(() => g.arena.stage === 'assemble', 900);
      // Rook in the foreground, three-quarter to the lens, the crates rising into the Titan behind him
      const cam = [81.9, -179.4, -113.6];
      T30.faceCam(cam, -0.45);
      g.trailer.path({ pts: [cam, [81.4, -179.2, -115.0]], look: [[79.6, -174.2, -127], [79.4, -173.4, -127]], dur: 3.6, fov: 64, ease: false });
      await G.secs(0.2);
    } },

    // Phase three: the alarm lamps red, the Titan's core beam blasts across the hall and Rook dives
    // out of it, then comes on at the lens. A low lens off his flank, the whole Titan across the frame.
    { name: 't30-beam', dur: 3.4, async setup(M, { G, g }, T, c) {
      const m = await T30.arena('fight'); c.m = m;
      T30.clean({ tells: false });
      g.player.teleport(80, -180, -118, PI);
      await G.secs(0.3);
      m.takeHit({ dmg: m.maxHp * 0.7, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff });
      await G.until(() => m.phase >= 3 && g.arena.transT <= 0.01, 900);
      await G.secs(0.5);
      calm(m); await G.frames(4);
      g.trailer.path({ pts: [[93.5, -178.8, -116.5], [92.6, -178.7, -118.2]], look: [[78.5, -175.2, -126], [78.5, -175.0, -126.5]], dur: 3.4, fov: 58, ease: false });
      // the beam is forced, never left to the Titan's pick, so every take has it at the same moment
      force(m, atk(m, 'corebeam'));
    }, async action(M, { G, g }, T, c) {
      const m = c.m, cam = [93.2, -178.8, -117.2];
      await G.until(() => m.state === 'active', 300);
      T30.steer(PI / 2 + 0.2); await G.tap('dodge', 2); await G.secs(0.55); T30.stop();
      // up from the roll he turns to the lens, three-quarter, and holds there
      T.pre = () => T30.faceCam(cam, 0.5);
    } },

    // The heroic shot: Rook square to the lens, the risen Titan behind him, its core lit.
    { name: 't30-hero', dur: 3.0, async setup(M, { G, g }, T, c) {
      const t = await T30.arena('fight'); c.t = t;
      g.player.teleport(78.6, -180, -117.6, PI);
      await G.secs(0.3);
      // close and low: Rook's head and shoulders three-quarter to the lens, the Titan's core over his shoulder
      const cam = [80.6, -178.9, -115.2];
      T30.faceCam(cam, -0.5);
      g.trailer.path({ pts: [cam, [80.3, -178.95, -116.0]], look: [[78.9, -177.9, -119.5], [78.8, -177.8, -119.6]], dur: 3.0, fov: 44, ease: false });
      await G.frames(1);
    } },

    // Overdrive on the broken Titan: Bladestorm at its feet, the whole Titan over it, the lens low and pushing in.
    { name: 't30-ult', dur: 3.0, async setup(M, { G, g }, T, c) {
      const m = await T30.arena('fight'); c.m = m;
      g.player.teleport(80, -180, -128, PI);
      await G.secs(0.8);
      m.breakImmune = 0; m.forceBreak(); m.holdBroken && m.holdBroken(9);
      g.combat.target = m; face(m); g.combat.od = 100;
      await G.secs(0.5);
      { const H = g.player.pos; let ux = m.pos.x - H.x, uz = m.pos.z - H.z; const l = Math.hypot(ux, uz); ux /= l; uz /= l;
        const a = -1.25, dx = ux * Math.cos(a) - uz * Math.sin(a), dz = ux * Math.sin(a) + uz * Math.cos(a);
        // low and front-quarter, eighteen metres out: Rook's spin at the Titan's feet and the whole broken Titan over it
        g.trailer.path({ pts: [[H.x + dx * 18, -178.8, H.z + dz * 18], [H.x + dx * 16, -178.8, H.z + dz * 16]], look: [[H.x + ux * 4, -173.0, H.z + uz * 4], [H.x + ux * 4, -173.2, H.z + uz * 4]], dur: 3.0, fov: 58, ease: false }); }
      await G.frames(1);
    }, async action(M, { G, g }) { await G.secs(0.15); await G.tap('overdrive', 4); await G.secs(1.6); await T30.flurry(1.0); } },
  );
})();
