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
      T30.air(o.air ?? 1);
      // the freight drones overhead, for a framing whose top edge would cut one in half
      gm.scene.traverse((q) => { if (q.name === 'traffic-drones') q.layers.set(o.drones === false ? 31 : 0); });
      // the marks mesh sets its own visibility each frame: a layer the lens never draws hides it
      // and the brass stun gauges over robots are ribbon strips of their own row (RB.GAUGE, 8): drop just those
      if (o.tells === false) {
        gm.fx.marks.mesh.layers.set(31); gm.fx.spot = () => {};
        const rb = gm.fx.ribbons, ip = rb.imPoint.bind(rb);
        rb.imPoint = (...a) => { if (a[11] !== 8) ip(...a); };
      }
    },
    /** guide marks off (adapter.js: the plaza's lit inlay, the beads on the wire, the grapple hook rings) */
    unmark() { return window.MEDIA_ADAPTER.trailer.unmark(G, g()); },
    /** less flying about: robots shed `n` times as many pieces at `size` times the size, and drop no coins */
    litter(n, size) {
      const fx = g().fx, ch = fx.chunks.bind(fx); fx.chunks = (p, count, col, pow, sz, ...r) => ch(p, Math.max(1, Math.round(count * n)), col, pow, (sz ?? 0.18) * size, ...r);
      const L = g().loot; if (L) L.push = () => {};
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
      const gm = g(); T30.air(1); G.level(20); G.weapon('arc_cutter');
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
    /** thin the air for a long view: the haze times `k` for this shot (the scene sets its own every frame) */
    air(k) {
      const F = g().scene.fog;
      if (F.__k === undefined) { let d = F.density; F.__k = 1; Object.defineProperty(F, 'density', { configurable: true, get: () => d * F.__k, set: (v) => { d = v; } }); }
      F.__k = k;
    },
    /** the weapon's edge in the world: fist and point */
    blade() {
      const w = g().player.weaponModel; if (!w || !w.base) return null;
      const V = g().player.pos.constructor; return [w.base.getWorldPosition(new V()), w.tip.getWorldPosition(new V())];
    },
    /** how near the weapon is to a robot's body (its upright axis, lo to hi metres up), in metres */
    reach(m, lo = 0.1, hi = 1.6) {
      const b = T30.blade(); let near = 9; if (!b) return near;
      for (let i = 0; i <= 6; i++) { const q = b[0].clone().lerp(b[1], i / 6), up = q.y - m.pos.y; near = Math.min(near, Math.hypot(q.x - m.pos.x, q.z - m.pos.z, up < lo ? lo - up : up > hi ? up - hi : 0)); }
      return near;
    },
    /** one sim frame of a staged exchange: the swing strikes only once the weapon is within `r` of the target */
    contact(m, r = 0.6) {
      const c = g().combat; if (!c.swing) { c.__hit = false; return; }
      if (c.__sw !== c.swing || c.swingT < (c.__t ?? 0)) { c.__hit = false; c.__sw = c.swing; }
      c.__t = c.swingT;
      if (c.__hit) return;
      if (c.swingT >= c.swing.hitAt - 0.12 && T30.reach(m) < r) { c.__hit = true; c.swingHit = false; if (c.swingT < c.swing.hitAt) c.swingT = c.swing.hitAt; } else c.swingHit = true;
    },
    /** hold one frame of a melee move as a pose (the combat system would end it) */
    pose(move, t) { const c = g().combat; c.target = null; c.swing = c.melee[move]; c.swingHit = true; c.swingT = t; },
    /** a robot's warning off: no ring on the floor, no red on its rim */
    untell(m) { if (m.tele) { g().fx.endTelegraph(m.tele); m.tele = null; } },
    ease(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); },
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
      T30.field(6); T30.clean({ drones: false }); T30.unmark();
      G.place(-46, 30, 0);
      // low over the basin's rim (the plaza's inlaid compass lines stay under the frame), an arc round the wheel
      g.trailer.path({ pts: [[-10.5, 1.3, 5.6], [-9.9, 1.5, 2.4], [-10.4, 1.9, -0.8]], look: [[-29.6, 9.2, -2.6], [-29.6, 9.2, -2.2], [-29.4, 9.3, -1.6]], dur: 3.0, fov: 55, ease: false });
      await G.secs(0.05);
    } },

    // The zipline home: the one shot from behind, on purpose. Over Rook's shoulder, the town opens out
    // under his boots as the wire carries him over the wall.
    { name: 't30-zip', hour: 10.4, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(6); T30.clean({ air: 0.6 }); T30.unmark();
      const z = G.interactable('zipline');
      G.place(z.pos.x, z.pos.z, 0, z.pos.y - 0.4); await G.secs(0.3);
      z.onUse(); await G.secs(1.6);
      const P = g.player.pos, L = g.town.ziplineLanding, V = P.constructor, cp = new V(), lk = new V();
      const u = () => { const dx = L.x - P.x, dz = L.z - P.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
      // ahead of him and to the side: his face, his hands and the trolley in frame, swinging from front to flank
      let t = 0;
      g.cameraRig.startCine({ letterbox: false, fov: 52,
        pos: () => { const [ux, uz] = u(), k = Math.min(1, t / 170); t++; const f = 4.6 - 2.6 * k, r = 2.2 + 2.0 * k; return cp.set(P.x + ux * f - uz * r, P.y + 1.0 + 0.5 * k, P.z + uz * f + ux * r); },
        look: () => lk.set(P.x, P.y + 1.55, P.z) }, true);
      await G.frames(1);
    } },

    // The whole zone from the west in the afternoon: the windmill, Brasswick in its walls, the Blast
    // Wall, the six bands climbing east to the quarry and the peaks. A slow crane forward and down.
    { name: 't30-zone', hour: 17.0, dur: 3.0, async setup(M, { G, g }) {
      T30.field(6); T30.clean({ air: 0.25 });
      G.place(-60, 30, 0);
      g.trailer.path({ pts: [[-176, 26, -158], [-158, 42, -152], [-138, 56, -144]], look: [[30, 6, 30], [30, 0, 36], [26, -4, 40]], dur: 3.0, fov: 55, ease: false });
      await G.secs(0.05);
    } },

    // The Arc Field at dusk: an orbit round the Great Coil, its cyan rings lit, the gauntlet's courts
    // and the quarry wall behind.
    { name: 't30-coil', hour: 19.8, dur: 3.0, async setup(M, { G, g }) {
      T30.field(6); T30.clean({ air: 0.5 });
      G.place(-60, 30, 0);
      g.trailer.path({ pts: [[36, 1.6, -126], [42, 4.5, -127], [50, 9.5, -129]], look: [[61, 13, -154], [61, 14, -154], [61, 15, -154]], dur: 3.0, fov: 56, ease: false });
      await G.secs(0.05);
    } },

    // ================================================================ act 2: the play (gauntlet score)
    // The hit on 8 s: a saber string through a Crate Mite pack, from the mites' side, Rook's face to
    // the lens. The cut's in-point is a hit landing.
    { name: 't30-mites', hour: 15.2, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(8, 'bandsaw'); T30.clean({ tells: false });
      G.place(78, 4, 0);
      const P = g.player.pos, b = 2.2, at = [[0.0, 1.9], [-0.6, 2.2], [0.45, 2.2]];
      c.ms = at.map(([a, r]) => G.spawn('mite', P.x + Math.sin(b + a) * r, P.z + Math.cos(b + a) * r, { level: 3, aggro: true }));
      await G.settleMobs();
      const home = c.ms.map((m) => m.pos.clone()), V = P.constructor, mid = new V(); c.i = 0;
      // three mites in front of him, one blow each: the blow lands when the saw does, and the mite comes apart
      // (the third scurries in from the side and meets the saw as it arrives)
      const in0 = [P.x + Math.sin(b + 1.25) * 5.2, P.z + Math.cos(b + 1.25) * 5.2], in1 = home[2].clone(); let n = 0;
      T.pre = () => {
        g.player.iframes = 0.2;
        { const k = Math.max(0, Math.min(1, (++n - 20) / 56)); home[2].x = in0[0] + (in1.x - in0[0]) * k; home[2].z = in0[1] + (in1.z - in0[1]) * k; c.ms[2].vx = (in1.x - in0[0]) / 0.93 * (k < 1 ? 1 : 0); c.ms[2].vz = (in1.z - in0[1]) / 0.93 * (k < 1 ? 1 : 0); }
        c.ms.forEach((m, i) => { if (m.alive) { calm(m); m.pos.x = home[i].x; m.pos.z = home[i].z; m.gcd = 9; m.hp = i === c.i ? Math.min(m.hp, 2) : m.maxHp; } });
        while (c.i < 3 && !c.ms[c.i].alive) c.i++;
        const t = c.ms[Math.min(c.i, 2)]; g.combat.target = t.alive ? t : null; if (t.alive) T30.contact(t, 0.7);
      };
      face(c.ms[0]);
      T30.litter(0.4, 0.55);
      g.trailer.orbit({ at: () => mid.set(P.x + Math.sin(b) * 0.8, P.y, P.z + Math.cos(b) * 0.8), r: 4.0, h: 1.2, yaw: b + 0.85, rate: -0.2, look: 0.95, fov: 46, k: 3 });
      await G.secs(0.3);
    }, async action(M, { G, g }) { await T30.flurry(3.0, 0.34); } },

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
      T30.softLook([-61.5, 1.9, 173.6], [-0.6, 0.9, 0], 37, 0.15);
      await G.frames(1);
    }, async action(M, { G, g }) {
      const P = g.player.pos;
      await G.until(() => P.x < -48.6, 600); g.input.press('dodge'); await G.secs(0.1); g.input.release('dodge');
    } },

    // The Big Pallet's charge on the bare deck of the Plumb Heights: it tears past toward the lens, Rook comes
    // up out of his roll facing it (and the lens) and the cut into its flank throws it up on one track.
    { name: 't30-counter', hour: 12.8, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(6, 'shop_blade'); T30.clean({ tells: false, air: 0.6, drones: false });
      const X0 = 197.8, Z0 = 176.0, X1 = 194.7, Z1 = 177.0, MX = 197.4, MZ = 178.5, y = g.groundY(X1, Z1, 1e3);
      G.place(X0, Z0, -PI / 2);
      const e = def('big_pallet'), m = G.spawn(e.kind, MX, 165, { level: e.level, variant: e.variant, elite: e, hpMul: 30, aggro: true });
      c.m = m; await G.settleMobs(); calm(m);
      const pl = g.player, P = pl.pos, V = P.constructor, cp = new V(), lk = new V(), tip = new V();
      const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
      const ROLL = 38, UP = 64, HIT = 90; let n = 0;
      const PLATES = [0x565950, 0xc7a23a, 0x8a8f96];
      T.pre = () => {
        n++; pl.invuln = 900; g.combat.target = null; m.gcd = 9;
        if (n < HIT) calm(m);
        // the machine: flat out, then skidding to a stop past him
        const k = Math.max(0, Math.min(1, (n - 18) / 52)), z = 162 + (MZ - 162) * (1 - Math.pow(1 - k, 1.7)), hit = Math.max(0, n - HIT), shove = 0.9 * (1 - Math.exp(-hit / 9));
        m.vz = (z - m.pos.z) * 60; m.vx = 0; m.pos.x = MX + shove; m.pos.z = z; m.yaw = 0.10 * ease((n - 44) / 26);
        if (n > 18 && n < 74 && n % 3 === 0) g.fx.dust(new V(m.pos.x + (n % 2 ? 0.8 : -0.8), y + 0.1, z - 0.9), 3, n > 44 ? 1.5 : 1.0, 0xb08d68);
        // struck: thrown up onto its far track, hanging there, then down again
        const r = hit ? 0.62 * Math.min(1, hit / 7) * (1 - ease((hit - 24) / 22)) : 0;
        m.rig.root.rotation.z = -r; m.lift = Math.sin(r) * 0.95;
        // Rook: the last of the roll, up on his feet, the blade low, and a rising cut that lifts it
        if (n === ROLL) { T30.steer(-PI / 2); g.input.press('dodge'); } if (n === ROLL + 3) { g.input.release('dodge'); T30.stop(); }
        const q = ease((n - ROLL) / (UP - ROLL)), w = ease((n - 74) / 14), at = Math.atan2(m.pos.x - P.x, m.pos.z - P.z);
        if (n >= ROLL) { P.x = X0 + (X1 - X0) * q + 0.55 * w; P.z = Z0 + (Z1 - Z0) * q + 0.4 * w; P.y = g.groundY(P.x, P.z, y + 3); pl.vel.set(0, 0, 0); pl.grounded = true; }
        if (n > UP - 6) { const t = ease((n - UP + 6) / 12); pl.yaw = -PI / 2 + (at + PI / 2) * t; pl.root.rotation.y = pl.yaw; }
        if (n > UP) T30.pose('counter', n <= HIT ? 0.02 + 0.16 * Math.min(1, (n - UP) / 20) + 0.13 * T30.ease((n - 81) / 9) : Math.min(0.62, 0.31 + (n - HIT) * 0.02));
        if (n === HIT) {
          tip.set(MX - 1.35, y + 1.0, P.z + 0.35); // the top of its near track, where the blade meets it
          g.fx.explosion(tip, 0.55, 0xffd08a); g.fx.flash(tip, 0xfff0c8, 60, 12, 0.25); g.fx.ring(tip, 1.8, 0xfff0c8, 0.25, 2.5);
          g.fx.emit(tip, { count: 70, speed: [7, 17], up: 5, life: [0.3, 0.75], size: [0.05, 0.12], color: 0xffc46a, glow: 6, gravity: 22, stretch: 0.07 });
          g.fx.chunks(tip, 14, PLATES, 8, 0.15, undefined, 'plate'); g.cameraRig.shake(0.9);
          m.breakImmune = 0; m.forceBreak();
        }
        if (n === HIT + 46) { g.fx.dust(new V(m.pos.x, y + 0.1, MZ), 10, 1.8, 0xb08d68); g.cameraRig.shake(0.4); }
      };
      let t = 0;
      g.cameraRig.startCine({ letterbox: false, fov: 50,
        pos: () => { t++; const k = ease((t - 20) / 100); return cp.set(194.2 + 1.0 * k, y + 1.1, 182.7 - 1.0 * k); },
        look: () => lk.set(195.8, y + 1.4, 177.0) }, true);
      await G.frames(1);
    } },

    // Meteor Drive: the pike's Overdrive, the leap and the crater, robots thrown.
    { name: 't30-meteor', hour: 14.2, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(12, 'rebar_pike'); T30.clean({ tells: false, air: 0.6 });
      // the Pallet Docks: the crane with its container and the boat in dry dock behind
      const X = 50.5, Z = 190.5, L = -1.07, k = { level: 8, aggro: true };
      G.place(X, Z, 0);
      const at = (b, r) => [X + Math.sin(b) * r, Z + Math.cos(b) * r];
      c.ms = [['pallet', 0.1, 4.0], ['mite', -2.0, 2.9], ['mite', -2.7, 3.6]].map(([kind, b, r]) => G.spawn(kind, ...at(b, r), k));
      await G.settleMobs(); g.combat.target = c.ms[0]; face(c.ms[0]); g.combat.od = 100;
      // they close round him; the landing takes every one of them apart
      const home = c.ms.map((m) => [m, m.pos.x, m.pos.z]), P = g.player.pos, mid = P.clone();
      T.pre = () => { g.player.iframes = 0.2; for (const [m, x, z] of home) if (m.alive) { calm(m); m.pos.x = x; m.pos.z = z; m.yaw = Math.atan2(P.x - x, P.z - z); m.gcd = 9; } };
      g.trailer.orbit({ at: () => mid, r: 7.4, h: 1.5, yaw: L, rate: 0.14, look: 1.6, fov: 54, k: 2 });
      await G.secs(0.3);
    }, async action(M, { G, g }, T, c) {
      const P = g.player.pos, y = P.y;
      await G.secs(0.2); await G.tap('overdrive', 3);
      await G.until(() => P.y > y + 1.2, 60); await G.until(() => P.y < y + 0.25, 120);
      T.pre = null;
      for (const m of c.ms) if (m.alive) { const d = Math.hypot(m.pos.x - P.x, m.pos.z - P.z) || 1; m.takeHit({ dmg: 9999, crit: true, dirX: (m.pos.x - P.x) / d, dirZ: (m.pos.z - P.z) / d, knock: 14, heavy: true, source: 'skill', color: 0xffb060 }); }
      g.cameraRig.shake(0.8);
    } },

    // The night shift: headlamps on the wet field road, Rook in the lamp light.
    { name: 't30-night', hour: 23.4, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(4, 'shop_blade'); T30.clean({ tells: false, beams: true });
      // in Rivet Row's wet steel yard, the ribs and the cliff behind (not the Crate Fields yard the mites use)
      const X = 172, Z = -150;
      G.place(X, Z, 0);
      const k = { level: 3, variant: 'night', aggro: true, hpMul: 6 };
      c.ms = [[2.0, -1.0], [1.5, 1.6]].map(([x, z]) => G.spawn('mite', X + x, Z + z, k)); c.a = c.ms[0];
      const jack = G.spawn('pallet', X + 4.9, Z + 0.4, { ...k, level: 4 });
      await G.settleMobs(); g.combat.target = c.a; face(c.a);
      const home = c.ms.map((m) => m.pos.clone()); let i = 0;
      T.pre = () => {
        g.player.iframes = 0.2; calm(jack); jack.pos.x = X + 4.9; jack.pos.z = Z + 0.4;
        c.ms.forEach((m, j) => { if (m.alive) { calm(m); m.pos.x = home[j].x; m.pos.z = home[j].z; m.gcd = 9; m.hp = j === i ? Math.min(m.hp, 2) : m.maxHp; } });
        while (i < 2 && !c.ms[i].alive) i++;
        const t = c.ms[i] || jack; g.combat.target = t; T30.contact(t, t === jack ? 1.5 : 0.7);
      };
      const b = Math.atan2(c.a.pos.x - g.player.pos.x, c.a.pos.z - g.player.pos.z);
      g.trailer.orbit({ at: () => g.player.pos.clone().lerp(c.a.pos, 0.4), r: 4.6, h: 1.0, yaw: b + 0.8, rate: 0.14, look: 1.0, fov: 48, k: 3 });
      await G.secs(0.3);
    }, async action(M, { G, g }) { await T30.flurry(3.0, 0.34); } },

    // Storm Hour: the beacon on the north causeway lit, rain, lightning over the ridge; Rook stands
    // under it, three-quarter to the lens.
    { name: 't30-storm', hour: 19.4, weather: 'storm', dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(9); T30.clean({ beams: true });
      g.east.lightBeacon(1, true);
      G.place(-6.6, 148, 0);
      const P = g.player.pos, V = P.constructor, cp = new V(), lk = new V();
      T.pre = () => T30.steer(Math.max(-0.4, Math.min(0.4, (-6.9 - P.x) * 0.4)));
      g.input.press('sprint');
      await G.secs(0.5);
      // he runs at the lens down the wet deck, whole in frame, the lit beacon standing over him
      let h = 0;
      g.cameraRig.startCine({ letterbox: false, fov: 60,
        pos: () => { h = Math.min(1, h + 1 / 180); return cp.set(-8.4 - 0.8 * h, P.y + 0.7 + 0.5 * h, P.z + 4.9); },
        look: () => lk.set(-8.3, P.y + 2.9 + 0.5 * h, P.z - 4) }, true);
      await G.frames(1);
    }, async action(M, { G, g }) { await G.secs(0.45); g.env.strike(-30, 100); await G.secs(1.35); g.env.strike(10, 92); } },

    // The Training Vault: Rook against the Vault Warden in front of its lamps, his face to the lens, and the
    // blow that breaks it.
    { name: 't30-warden', dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(14, 'arc_cutter'); T30.clean({ tells: false });
      g.hooks.enterVault();
      await G.until(() => g.interior === 'vault' && !g.travelling, 600);
      await G.secs(0.5);
      g.player.teleport(200, -54, -58, PI);
      g.vault.startBoss();
      await G.until(() => g.vault.stage === 'boss', 900);
      const m = g.vault.warden; c.m = m; g.player.invuln = 900;
      m.takeHit({ dmg: m.maxHp * 0.3, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff }); await G.secs(1.2);
      const x = g.vault.exam; x.lanes.length = 0; x.laneT = 99; calm(m); x.state = 'rest'; x.t = 0;
      const mx = m.pos.x, mz = m.pos.z, hp = m.hp;
      g.player.teleport(mx + 0.3, -54, mz + 2.3, PI); face(m); g.combat.target = m;
      T.pre = () => { x.state = 'rest'; x.t = 0; x.laneT = 99; m.hp = hp; g.combat.target = m; if (!c.done) { calm(m); m.pos.x = mx; m.pos.z = mz; m.yaw = 0; P.x = mx + 0.3; P.z = Math.max(P.z, mz + 2.1); } T30.contact(m, 1.1); };
      const P = g.player.pos;
      g.trailer.orbit({ at: () => P.clone().lerp(m.pos, 0.5), r: 5.8, h: 0.8, yaw: PI / 2 + 0.55, rate: -0.22, look: 1.9, fov: 56, k: 3 });
      await G.secs(0.4);
    }, async action(M, { G, g }, T, c) {
      await T30.flurry(0.8, 0.4);
      await G.tap('attack', 3); await G.until(() => g.combat.__hit, 40);
      const t = T30.blade()[1]; t.y = Math.max(t.y, -52.9); t.z = Math.min(t.z, c.m.pos.z + 1.2);
      g.fx.explosion(t, 0.9, 0x7ff0ff); g.fx.ring(t, 2.6, 0x9ff3ff, 0.35, 2); g.fx.chunks(t, 16, [0x565950, 0xc7a23a, 0x8a8f96], 8, 0.24, undefined, 'plate');
      c.done = 1; c.m.breakImmune = 0; c.m.forceBreak(); g.cameraRig.shake(0.8);
      await G.secs(0.5); await T30.flurry(0.8, 0.4);
    } },

    // Shift Boss Slag, a gate elite, broken and finished.
    { name: 't30-slag', hour: 17.0, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(14, 'shop_blade'); T30.clean({ tells: false });
      const e = def('slag_boss');
      G.place(e.x + Math.sin(0.25) * 3.4, e.z + Math.cos(0.25) * 3.4, 0.25 - PI);
      const m = G.spawn(e.kind, e.x, e.z, { level: e.level, variant: e.variant, elite: e, hpMul: e.hpMul, aggro: true });
      c.m = m; await G.settleMobs(); g.combat.target = m; face(m);
      m.hp = m.maxHp * 0.2; if (m.mech) m.mech.crackT = 9;
      // one great sweep across its front: a burst on its chest, it staggers back and goes down, and Rook steps clear
      const pl = g.player, P = pl.pos, V = P.constructor, p0 = P.clone(), m0 = m.pos.clone(), d = new V(m0.x - p0.x, 0, m0.z - p0.z).normalize(), tip = new V();
      const mid = p0.clone().lerp(m0, 0.5), HIT = 60; let n = 0;
      T.pre = () => {
        n++; pl.invuln = 900; m.gcd = 9; if (n < HIT) calm(m); T30.untell(m);
        const a = T30.ease((n - 42) / 16), b = T30.ease((n - HIT - 8) / 22), k = T30.ease((n - HIT) / 20);
        P.x = p0.x + d.x * (1.2 * a - 1.5 * b); P.z = p0.z + d.z * (1.2 * a - 1.5 * b); pl.vel.x = pl.vel.z = 0;
        m.pos.x = m0.x + d.x * 0.9 * k; m.pos.z = m0.z + d.z * 0.9 * k; m.vx = m.vz = 0;
        pl.yaw = Math.atan2(d.x, d.z); pl.root.rotation.y = pl.yaw;
        T30.pose('sweep', n <= HIT ? 0.28 * T30.ease((n - 18) / 24) + 0.15 * T30.ease((n - 50) / 10) : Math.min(0.8, 0.43 + (n - HIT) * 0.011));
        if (n === HIT) {
          const B = T30.blade(); tip.copy(B[0]).lerp(B[1], 0.7); tip.lerp(new V(m.pos.x - d.x * 0.6, m.pos.y + 1.7, m.pos.z - d.z * 0.6), 0.5);
          g.fx.explosion(tip, 0.8, 0xffc070); g.fx.flash(tip, 0xffe8c0, 80, 14, 0.28); g.fx.ring(tip, 2.4, 0xffe8c0, 0.3, 2.5);
          g.fx.emit(tip, { count: 80, speed: [7, 18], up: 5, life: [0.3, 0.8], size: [0.05, 0.13], color: 0xffb45a, glow: 6, gravity: 22, stretch: 0.07 });
          g.fx.chunks(tip, 12, [0xc7a23a, 0x565950, 0xb0603a], 8, 0.16, undefined, 'plate'); g.cameraRig.shake(0.8);
          m.breakImmune = 0; m.forceBreak();
        }
      };
      g.trailer.orbit({ at: () => mid, r: 5.7, h: 1.0, yaw: 0.25 + 0.95, rate: 0.12, look: 1.5, fov: 52, k: 3 });
      await G.frames(2);
    } },

    // The gauntlet: a court full of machines, the Arc Cutter's skill through the pack.
    { name: 't30-blade', hour: 16.6, dur: 3.0, async setup(M, { G, g }, T, c) {
      T30.field(18, 'arc_cutter'); T30.clean({ tells: false });
      G.place(90, -203, -PI / 2);
      g.east.startGauntlet();
      await G.until(() => g.east.gState === 'fight', 600);
      g.player.invuln = 900; await G.settleMobs(); await G.secs(3.0);
      g.combat.od = 100;
      // four of the court's machines round him, clear of the bell post; the spin takes them all
      const P = g.player.pos, X = 84.5, Z = -203.5;
      G.clearMobs(); g.player.teleport(X, P.y, Z, 0.9);
      c.ms = [1.5, 3.3, -1.2, 2.5].map((a, i) => G.spawn(i === 1 ? 'pallet' : 'mite', X + Math.sin(a) * (i === 1 ? 3.6 : 2.4), Z + Math.cos(a) * (i === 1 ? 3.6 : 2.4), { level: 16, aggro: true }));
      await G.settleMobs(); g.player.teleport(X, P.y, Z, 0.9);
      const home = c.ms.map((m) => [m.pos.x, m.pos.z]);
      T.pre = () => { g.player.iframes = 0.2; c.ms.forEach((m, i) => { if (m.alive) { calm(m); m.pos.x = home[i][0]; m.pos.z = home[i][1]; m.yaw = Math.atan2(P.x - m.pos.x, P.z - m.pos.z); m.gcd = 9; m.hp = c.go ? Math.min(m.hp, 2) : m.maxHp; } }); };
      g.trailer.orbit({ at: () => new P.constructor(X, P.y, Z), r: 5.0, h: 1.2, yaw: 0.1, rate: 0.34, look: 1.2, fov: 52 });
      await G.secs(0.1);
    }, async action(M, { G, g }, T, c) { c.go = 1; await G.tap('skill1', 3); await G.secs(1.0); await T30.flurry(1.2, 0.34); } },

    // ================================================================ act 3: the spectacle (boss score)
    // The Titan wakes: crates fly into a 15 m body; low beside Rook, who looks up at it in profile.
    { name: 't30-wake', dur: 3.6, async setup(M, { G, g }, T) {
      await T30.arena('assemble');
      g.player.teleport(78.6, -180, -117.6, PI);
      await G.until(() => g.arena.stage === 'assemble', 900);
      // Rook in the foreground, three-quarter to the lens, the crates rising into the Titan behind him
      const cam = [81.9, -179.4, -113.6];
      T30.faceCam(cam, -0.45);
      // he turns to it as it rises, and the blade comes round to guard
      const pl = g.player, y0 = pl.yaw; let n = 0;
      T.pre = () => {
        n++; pl.yaw = y0 + 1.75 * T30.ease((n - 44) / 34); pl.root.rotation.y = pl.yaw;
        pl.pose.lookYaw = 0.5 * T30.ease((n - 36) / 20) * (1 - T30.ease((n - 60) / 24)); pl.pose.lookPitch = -0.25 * T30.ease((n - 60) / 20);
        if (n > 58) T30.pose('sweep', 0.26 * T30.ease((n - 58) / 22));
      };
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
      const P = g.player.pos, V = P.constructor, cp = new V(), lk = new V(), src = new V(), F = new V();
      g.player.teleport(80, -180, -129.5, 0); g.player.invuln = 900;
      const tp = m.pos.clone(); g.fx.beam = () => {};
      force(m, atk(m, 'corebeam'));
      // Rook runs at the lens; the beam comes down behind him and rips along the floor after him, faster than
      // he runs; he dives aside and it tears through where he was
      let n = 0; const ON = 40, MEET = 74, OFF = 94;
      let mx = 80, mz = 0;
      T.pre = () => {
        n++;
        m.pos.x = tp.x; m.pos.z = tp.z; m.yaw = Math.atan2(80 - tp.x, 10);
        if (n < MEET) { T30.steer(Math.max(-0.4, Math.min(0.4, (80 - P.x) * 0.4))); mx = P.x; mz = P.z; }
        else if (n === MEET) { T30.steer(PI / 2 - 0.5); g.input.press('dodge'); }
        else if (n === MEET + 3) g.input.release('dodge');
        else if (n > MEET + 18) T30.steer(-0.1);
        if (n >= ON && n < OFF) {
          const k = (n - ON) / (MEET + 4 - ON);
          (m.rig.sockets.muzzle ?? m.rig.sockets.core).getWorldPosition(src);
          F.set(mx - 3.0 * (1 - Math.min(1, k)), -179.9, mz - 7.5 * Math.max(0, 1 - k) + Math.max(0, k - 1) * 7);
          g.fx.laser(src, F, 0x7ff0ff, 1.5, true);
          if (n % 5 === 0) { g.fx.explosion(F, k > 0.9 ? 1.7 : 1.1, 0x7ff0ff); g.cameraRig.shake(0.3); }
          g.fx.emit(F, { count: 4, speed: [4, 11], up: 7, life: [0.25, 0.6], size: [0.05, 0.13], color: 0x9ff3ff, glow: 4, gravity: 20, stretch: 0.06 });
        }
      };
      g.input.press('sprint');
      let z = P.z;
      g.cameraRig.startCine({ letterbox: false, fov: 62,
        pos: () => { z = Math.max(z, P.z * 0.4 + z * 0.6); return cp.set(81.6, -179.2, z + 4.7); },
        look: () => lk.set(80.5, -176.6, z - 4) }, true);
      await G.frames(1);
    } },

    // The heroic shot: Rook square to the lens, the risen Titan behind him, its core lit.
    { name: 't30-hero', dur: 3.0, async setup(M, { G, g }, T, c) {
      const t = await T30.arena('fight'); c.t = t;
      g.player.teleport(78.6, -180, -117.6, PI);
      await G.secs(0.3);
      T30.clean({ tells: false }); calm(t);
      // close and low: Rook's head and shoulders, turned to the Titan over his shoulder, the blade coming up
      const cam = [80.6, -178.9, -115.2], pl = g.player, V = pl.pos.constructor, f = new V(), tp = t.pos.clone();
      const yaw0 = Math.atan2(cam[0] - 78.6, cam[2] + 117.6); let n = 0;
      const FORCE = 66, SLAM = 134;
      T.pre = () => {
        n++; pl.invuln = 900; t.pos.x = tp.x; t.pos.z = tp.z; t.yaw = 0;
        if (n < FORCE) { calm(t); t.gcd = 9; } else if (n === FORCE) force(t, atk(t, 'fist'));
        T30.untell(t);
        pl.yaw = yaw0 + 0.35 + 0.6 * T30.ease((n - 74) / 26); pl.root.rotation.y = pl.yaw;
        pl.pose.lookYaw = 0.4 * T30.ease((n - 70) / 22); pl.pose.lookPitch = -0.2;
        T30.pose('counter', 0.16 + 0.44 * T30.ease((n - 78) / 30));
        // the fist comes down: the deck jumps and throws dust
        if (n === SLAM) {
          const h = ['handL', 'handR'].map((k) => t.rig.sockets[k].getWorldPosition(new V())).sort((p, q) => p.y - q.y)[0];
          f.set(h.x, -179.7, h.z + 1.2);
          for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; g.fx.dust(new V(f.x + Math.sin(a) * 2.2, f.y, f.z + Math.cos(a) * 2.2), 8, 5.5, 0xc2b196); g.fx.smoke(new V(f.x + Math.sin(a) * 2.6, f.y + 0.8, f.z + Math.cos(a) * 2.0), 2, 4.0, 0xb5a68e, 0.6); }
          g.fx.ring(f, 9, 0xf0dcb8, 0.45, 1.8);
          g.fx.emit(f, { count: 50, speed: [6, 16], up: 8, life: [0.3, 0.7], size: [0.07, 0.16], color: 0xffc46a, glow: 5, gravity: 22, stretch: 0.06 });
          g.fx.chunks(f, 22, [0x565950, 0x816b4e, 0x8a8f96], 10, 0.34, undefined, 'plate'); g.cameraRig.shake(1.3);
        }
      };
      const cp = new V(), lk = new V(); let u = 0;
      g.cameraRig.startCine({ letterbox: false, fov: 44,
        // (the same slow push, and the slam goes through the lens)
        pos: () => { u++; const k = Math.min(1, u / 180), q = u >= SLAM ? 0.11 * Math.exp(-(u - SLAM) / 11) : 0; return cp.set(cam[0] - 0.3 * k + q * Math.sin(u * 2.3), cam[1] - 0.05 * k + q * Math.sin(u * 2.9 + 1), cam[2] - 0.8 * k); },
        look: () => { const k = Math.min(1, u / 180), q = u >= SLAM ? 0.2 * Math.exp(-(u - SLAM) / 11) : 0; return lk.set(78.9 - 0.1 * k + q * Math.sin(u * 2.1), -177.9 + 0.1 * k + q * Math.sin(u * 2.6 + 2), -119.5 - 0.1 * k); } }, true);
      await G.frames(1);
    } },

    // The finisher: Rook leaps at the Titan and drives the Arc Cutter into its core; it reels, its light goes
    // out and it comes down in crates behind him as the lens pulls back.
    { name: 't30-ult', dur: 3.0, async setup(M, { G, g }, T, c) {
      const m = await T30.arena('fight'); c.m = m;
      T30.clean({ tells: false });
      g.player.teleport(80, -180, -118, PI);
      await G.secs(0.3);
      m.takeHit({ dmg: m.maxHp * 0.7, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff });
      await G.until(() => m.phase >= 3 && g.arena.transT <= 0.01, 900);
      await G.secs(0.6); calm(m);
      const pl = g.player, P = pl.pos, V = P.constructor, cp = new V(), lk = new V(), K = new V(), tp = m.pos.clone();
      T.pre = () => { calm(m); m.pos.x = tp.x; m.pos.z = tp.z; m.yaw = 0; };
      await G.frames(40);
      m.rig.sockets.muzzle.getWorldPosition(K); K.z += 1.1;
      pl.invuln = 900;
      const s = g.combat.melee.breaker, HIT = 26, LAND = 60; let n = 0;
      const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
      const PLATES = [0x565950, 0x816b4e, 0xc77a3a];
      T.pre = () => {
        n++; m.pos.x = tp.x; m.pos.z = tp.z; m.yaw = 0; calm(m); g.combat.target = null;
        if (n <= LAND) {
          // up from the floor to the core, then thrown back off it to the deck
          let x, y, z;
          if (n <= HIT) { const k = n / HIT; x = K.x + 0.5; z = K.z + 1.1 + 9.5 * (1 - k); y = -180 + (K.y - 1.3 + 180) * Math.sin(Math.min(1, 0.35 + 0.65 * k) * PI / 2); }
          else { const k = (n - HIT) / (LAND - HIT); x = K.x + 0.5 + 2.2 * k; z = K.z + 1.1 + 6.6 * k; y = -180 + (K.y - 1.3 + 180) * (1 - k * k) + 1.2 * Math.sin(k * PI); }
          P.set(x, y, z); pl.vel.set(0, 0, 0); pl.grounded = false; pl.yaw = PI; pl.root.rotation.y = PI;
          if (n <= HIT + 16) { g.combat.swing = s; g.combat.swingHit = true; g.combat.swingT = n <= HIT ? s.holdAt * Math.min(1, n / 12) + (s.hitAt + 0.03 - s.holdAt) * ease((n - 15) / (HIT - 15)) : s.hitAt + 0.03 + (n - HIT) * 0.006; }
        } else { T30.stop(); T30.faceCam([cp.x, cp.y, cp.z], 0.5);
          // (no shed plate between the lens and him)
          const A = [P.x, P.y + 1.2, P.z], D = [cp.x - A[0], cp.y - A[1], cp.z - A[2]], L = D[0] ** 2 + D[1] ** 2 + D[2] ** 2;
          for (const d of g.fx.debris) { const k = Math.max(0, Math.min(1, ((d.x - A[0]) * D[0] + (d.y - A[1]) * D[1] + (d.z - A[2]) * D[2]) / L)); if (Math.hypot(d.x - A[0] - D[0] * k, d.y - A[1] - D[1] * k, d.z - A[2] - D[2] * k) < 1.5 - 0.7 * k) d.life = 0; }
        }
        if (n === HIT) {
          g.fx.explosion(K, 2.4, 0x7ff0ff); g.fx.explosion(K, 1.6, 0xffb060); g.fx.flash(K, 0x9ff3ff, 90, 26, 0.35); g.fx.ring(K, 7, 0x9ff3ff, 0.45, 2);
          g.fx.chunks(K, 26, PLATES, 9, 0.3, undefined, 'plate'); g.cameraRig.shake(1.0);
        }
        // struck: rocked back on its heels, then the crates let go from the top down
        if (n >= HIT) g.arena.poseOv = { action: 'death', t: Math.min(0.95, 0.10 + (n - HIT) * 0.0115) };
        if (n > HIT && (n - HIT) % 11 === 0) {
          const q = new V(tp.x + Math.sin(n) * 4, -180 + Math.max(1, 12 - (n - HIT) * 0.13), tp.z + 2);
          if (n < 56) g.fx.chunks(q, 8, PLATES, 5, 0.2, undefined, 'plate'); // (none over his face once he is down)
          g.fx.smoke(q, 2, 1.8, 0x81786c, 0.3); g.fx.dust(new V(q.x, -179.8, tp.z + 4), 6, 2.2, 0x837967); g.cameraRig.shake(0.35);
        }
      };
      let t = 0;
      g.cameraRig.startCine({ letterbox: false, fov: 56,
        // (and, once it is down, in on Rook and the wreck)
        pos: () => { t++; const k = ease((t - 14) / 84), q = 0.66 * ease((t - 62) / 42); cp.set(K.x + 8 + 0.6 * k, K.y - 1.0 - 6.2 * k, K.z + 6.5 + 8.4 * k); return cp.set(cp.x + (P.x + 1.8 - cp.x) * q, cp.y + (-178.9 - cp.y) * q, cp.z + (P.z + 4.2 - cp.z) * q); },
        look: () => { const k = ease((t - 14) / 84); return lk.set(K.x + 0.2 + 2.4 * k, K.y - 0.4 - 5.0 * Math.min(1, k * 1.5), K.z + 2.6 - 0.6 * k); } }, true);
    } },
  );
})();
