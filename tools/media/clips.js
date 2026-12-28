// The clip list for docs/media/clips. Same shape as shots.js, plus `secs` (length, at most 10) and
// `act(M, { G, g })`, which starts when recording starts and runs while tools/media/shoot.mjs steps the game
// two simulation frames per video frame (30 fps). `poster` is where in the clip the poster frame sits
// (0..1). Helpers come from shots.js (MS), which is loaded first.
const CPI = Math.PI;
const CL = {
  /** hold the stick in a direction relative to the camera for `secs` */
  async walk(G, g, x, y, secs, sprint = false) {
    g.input.stick = { active: true, ox: 86, oy: 724, x, y };
    if (sprint) g.input.press('sprint');
    await G.secs(secs);
    g.input.stick = { active: false, ox: 86, oy: 724, x: 0, y: 0 };
    if (sprint) g.input.release('sprint');
  },
  /** a robot kept where it stands, its attacks put off */
  pin(g, m, at) {
    m.gcd = 9; m.pos.x = at[0]; m.pos.z = at[1]; m.vx = m.vz = 0;
    if (m.state === 'windup' || m.state === 'active') { if (m.tele) { g.fx.endTelegraph(m.tele); m.tele = null; } m.atk = null; m.locked = false; m.lift = 0; m.state = 'chase'; m.stT = 0; }
  },
  trackSight(G,g,m,point) {
    if (!point || !m?.alive) return;
    const ray = m.center(point).sub(g.camera.position);
    G.cam(Math.atan2(ray.x,ray.z)-CPI,-Math.atan2(ray.y,Math.hypot(ray.x,ray.z)));
  },
  /** films keep wall-clock time (src/systems/scenes.ts): put it on the recorder's fixed clock */
  clock() { const H = window.__media; performance.now = () => H.now(); },
  /** a story film running, `skip` seconds in (the dev handle; no save is touched) */
  async film(G, g, id, skip = 0) {
    CL.clock(); G.camFree(); g.mobs.inCombat = 0;
    if (!g.interior) { G.noCamps(); G.clearMobs(); }
    await G.secs(0.5);
    if (!await G.until(() => g.hooks.previewScene(id), 600)) throw new Error('the film ' + id + ' did not start');
    if (skip) await G.secs(skip);
  },
  /** run or ride toward a world bearing (0 = +z), the camera easing round behind */
  steer(G, g, bearing, o = {}) {
    const h = G._hold, want = bearing + CPI + (o.off ?? 0);
    let yaw = h && !h.track ? h.yaw : want;
    yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (o.ease ?? 0.08);
    G._hold = { yaw, pitch: o.pitch ?? 0.14, zoom: o.zoom ?? 1.1, shoulder: 0 };
    const a = bearing + CPI - yaw;
    g.input.stick = { active: true, ox: 86, oy: 724, x: -Math.sin(a) * (o.k ?? 1), y: -Math.cos(a) * (o.k ?? 1) };
  },
  halt(g) { g.input.stick = { active: false, ox: 86, oy: 724, x: 0, y: 0 }; g.input.release('sprint'); },
  async taps(G, btn, n, gap = 0.3) { for (let i = 0; i < n; i++) { await G.tap(btn, 3); await G.secs(gap); } },
  async slagFight(G, g, d = 3.4) {
    MS.arm(G, g, 14, 'shop_blade');
    const e = MS.elite(g, 'slag_boss');
    G.place(e.x + Math.sin(0.25) * d, e.z + Math.cos(0.25) * d, 0.25 - CPI);
    const m = G.spawn(e.kind, e.x, e.z, { level: e.level, variant: e.variant, elite: e, hpMul: e.hpMul, aggro: true });
    G.camTrack(m, 0.1, 1.05, -0.35);
    await G.settleMobs(); g.combat.target = m;
    await G.secs(0.5); G.quiet();
    return m;
  },
};

const MEDIA_CLIPS = [
  { id: 'clips/pims-forge', views: ['d'], secs: 6, crf: 32, hour: 10.2, poster: 0.44,
    title: "Pim's forge",
    where: "The open working bay of Pim's workshop in Brasswick.",
    why: 'A masonry hearth gathers smoke into the roof stack. The hand-in bench and the smith share its street frontage.',
    async setup(M, { G, g }) {
      G.place(-39.7,8.3,-1.25);
      const eye = g.camera.position.clone(), aim = eye.clone().set(-46.5,1.9,7.7);
      g.cameraRig.startCine({ letterbox: false,
        pos: t => eye.set(-40.1-Math.min(t,8)*0.40,2.32,-0.7+Math.min(t,8)*0.09),
        look: () => aim, fov: 46,
      },true);
      await G.secs(0.6); G.quiet();
    },
    what: 'The forge bay of Pim\'s workshop from the street: the hearth alight, Pim at the anvil, a townsman walking past as the camera slides by.' },
  { id: 'clips/opening-shot', dev: false, marker: true, secs: 10, crf: 34, poster: 0.3, title: 'The arrival',
    where: 'A fresh save: Enter Brasswick on the title screen.',
    why: 'A new game opens on a 12 second film: the last freight in, the hero under it, the yardmaster asking for word from the company (src/systems/scene-script.ts, arrival).',
    async setup(M, { G, g }) {
      G.time(9.3); G.weather('clear'); G.settleEnv();
      await G.until(() => document.querySelector('.pn-title.on'), 900);
      await G.secs(1); CL.clock();
      const b = document.querySelector('.pn-title [data-t="go"]');
      b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      if (!await G.until(() => g.hooks.storyScene() === 'arrival', 900)) throw Error('no arrival film');
      await G.secs(2.6);
    },
    async act(M, { G, g }) { await G.until(() => !g.hooks.storyScene(), 640); }, what: 'A mail drone brings the last crate in over the hills. Rook says the papers read "Relief", Yardmaster Odell takes the spare hands, and the film ends behind Rook in Brasswick with Odell marked ahead.' },
  { id: 'clips/sword-string-finisher', secs: 4.6, crf: 35, shake: true, hour: 14, poster: 0.45, title: 'Sword string into a finisher',
    where: 'Shift Boss Slag outside the Rivet Row gate (185, -68), with a Shop Blade at level 14.',
    why: 'Lights chain a string, a breaker fills the stagger meter, Broken under a quarter health offers the finisher (docs/COMBAT.md).',
    async setup(M, { G, g }) { const m = await CL.slagFight(G, g); m.hp = m.maxHp * 0.2; m.mech && (m.mech.crackT = 9); this.m = m; },
    async act(M, { G, g }) {
      const m = this.m;
      await CL.taps(G, 'attack', 3, 0.28);
      await G.secs(0.5);
      m.breakImmune = 0; m.forceBreak(); await G.secs(0.7);
      G.camFree();
      const f = g.interact.list.find((i) => i.id === 'finisher'); if (!f?.enabled()) throw Error('Finish prompt did not open');
      f.onUse();
      await G.secs(2);
    }, what: 'Shift Boss Slag, plate cracked, takes a string of saber cuts until Finish comes up; the camera closes in, the last blow blows it apart, and Rook stands in the dust under the Rivet Row sign.' },
  { id: 'clips/rifle-first-person', secs: 5, crf: 32, hour: 12.5, poster: 0.4, title: 'A rifle, aimed in first person',
    where: 'The Crate Fields road, looking down it at a Pallet Jack.',
    why: 'A scoped round and its impact can be followed from the same view.',
    async setup(M, { G, g }) {
      MS.arm(G, g, 10, 'rivet_rifle');
      this.m = await MS.duel(G, g, 'pallet', { dist: 24, x: 55, z: 4, yaw: 1.35, hpMul: 20 });
      this.at = [this.m.pos.x, this.m.pos.z];
      g.view.apply('first', true); g.state.d.settings.view = 'first';
      G.camFree(); g.input.press('aim');
      this.aim = g.player.pos.clone();
      await G.secs(.45); G.quiet();
    },
    each(M, { G, g }) { if (this.at) CL.pin(g, this.m, this.at); CL.trackSight(G,g,this.m,this.aim); },
    async act(M, { G, g }) {
      const before = this.m.hp;
      await G.secs(.6);
      for (let i = 0; i < 4; i++) { await G.tap('attack', 3); await G.secs(.96); }
      g.input.release('aim'); this.aim = null;
      if (this.m.hp >= before) throw Error('Scoped shots missed the crawler');
      G.note('Scoped damage '+Math.round(before-this.m.hp));
    }, what: 'Four scoped shots into a Pallet Jack on the road: the round flashes on its eye, plates fly off, it breaks, and the reload runs down on the trigger button.' },
  { id: 'clips/dodge-counter', secs: 2.8, crf: 34, shake: true, hour: 12.5, poster: 0.55, title: 'A perfect dodge into a counter',
    where: 'Crate Fields road (55, 4), at the east approach to Brasswick.',
    why: 'A perfect dodge slows time; an attack within 0.6 s is a counter: a sure critical with x3 stagger (docs/COMBAT.md, Player moves).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 6, 'shop_blade'); g.player.invuln = 0; g.state.god = true;
      const m = await MS.duel(G, g, 'pallet', { dist: 4, level: 6, zoom: 1.12, x: 55, z: 4, yaw: 1.35 });
      this.m = m;
    },
    async act(M, { G, g }) {
      const m = this.m;
      await G.secs(0.3);
      const a = m.attacks.slice().sort((x, y) => (y.windup ?? 0) - (x.windup ?? 0))[0];
      m.gcd = 0; m.cds.clear(); m.forceAttack(a);
      await G.until(() => m.state === 'active', 200);
      await G.tap('dodge', 2);
      await G.secs(0.15);
      await G.tap('attack', 3);
      await G.secs(1.4);
    }, what: 'A Pallet Jack charges down its marked lane. Rook rolls late, Dodged comes up, the attack button offers the counter, and the blow lands as the machine runs past.' },
  { id: 'clips/elite-gatecrasher', secs: 8, crf: 36, shake: true, hour: 12, poster: 0.35, title: 'An elite mechanic and its answer: Gatecrasher',
    where: 'Gatecrasher at the band 1 gate (65, 74); level 6.',
    why: 'Gatecrasher is shelled (x0.2 damage) while two or more larvae live; the answer is a sweep that clears them (docs/COMBAT.md, Gate elites).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 10, 'shop_blade'); MS.skills(g, 'sword', ['whirlwind', 'arc_wave', 'rising_cut']);
      const e = MS.elite(g, 'gatecrasher');
      // Stand on the approach side. The closed band gate occupies the camera space south of the brood.
      G.place(e.x-1.4,e.z-6.4,.22);
      const m = G.spawn(e.kind, e.x, e.z, { level: e.level, variant: e.variant, elite: e, hpMul: e.hpMul * 4, aggro: true });
      G.camTrack(m,.27,1.28,-.15);
      await G.settleMobs(); g.combat.target = m; this.m = m;
      await G.secs(0.4); G.quiet();
    },
    async act(M, { G, g }) {
      const m = this.m, A = m.attacks.find((a) => a.id === 'unpack') || (m.mech && m.mech.extra.find((a) => a.id === 'unpack'));
      if (A) { m.gcd = 0; m.cds.clear(); m.forceAttack(A); } else G.note('no unpack');
      await G.until(() => g.mobs.countSummons(m) >= 3, 300);
      await G.secs(1.6);
      await G.tap('attack', 3); await G.secs(0.3);
      await G.tap('skill1', 3); await G.secs(1.4);
      await CL.taps(G, 'attack', 3, 0.3);
      await G.secs(1);
    }, what: 'The Gatecrasher opens and sets its larvae down, its shell shrugging off taps. Rook sweeps the brood away, the shell drops, and the first real blow goes in under the Pallet Docks sign.' },
  { id: 'clips/warden-exam', secs: 9, crf: 34, hour: 12, poster: 0.3, title: 'The Vault Warden\'s exam',
    where: 'The Training Vault, the Warden\'s hall; phase 3 below a third of its health.',
    why: 'Exam: Final. Three of eight pillar lamps light in order; strike them in that order to break the Warden (docs/COMBAT.md, Vault Warden phase 3).',
    async setup(M, { G, g }) {
      G.weapon('shop_blade');
      const m = this.m = await MS.warden(G, g, 1), x = g.vault.exam;
      for (let k = 2; k <= 3; k++) {
        m.hp = m.maxHp * (k === 2 ? 0.6 : 0.3);
        m.takeHit({ dmg: 1, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff });
        if (!await G.until(() => m.phase >= k, 600)) throw Error('the Warden is in phase ' + m.phase);
        await G.secs(1);
      }
      g.player.invuln = 900;
      if (!await G.until(() => x.state === 'show', 900)) throw Error('no exam: ' + x.state);
      g.player.teleport(m.pos.x, -54, m.pos.z + 6.5, CPI); G.camTrack(m, 0.16, 1.5, 0.25);
      this.at = [m.pos.x, m.pos.z];
      G.quiet();
    },
    each(M, { G, g }) { if (this.at) CL.pin(g, this.m, this.at); },
    async act(M, { G, g }) {
      const x = g.vault.exam;
      if (!await G.until(() => x.state === 'ask' && x.seq && x.seq.length >= 3, 400)) throw Error('never asked');
      await G.secs(0.5);
      for (let k = 0; k < 3; k++) {
        const p = x.pillars[x.seq[k]];
        G.face(p.pos.x, p.pos.z); p.takeHit({ dmg: 1, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'bow', color: 0xffffff });
        await G.secs(0.6);
      }
      this.at = null;
      const m = this.m, P = g.player.pos;
      for (let i = 0; i < 80 && Math.hypot(m.pos.x - P.x, m.pos.z - P.z) > 3; i++) { const k = Math.atan2(m.pos.x - P.x, m.pos.z - P.z) + CPI - g.cameraRig.yaw; g.input.stick = { active: true, ox: 86, oy: 724, x: -Math.sin(k), y: -Math.cos(k) }; await G.frames(1); }
      CL.halt(g);
      for (let i = 0; i < 9; i++) { g.combat.target = m; await G.tap('attack', 3); await G.secs(0.24); }
    }, what: 'The Warden asks its question: lamps light on the pillars, each right answer is called out, and the third breaks it. Rook runs in and cuts at it while Punish is on offer.' },
  { id: 'clips/titan-fist', secs: 5.6, crf: 34, shake: true, poster: 0.5, title: 'The Crate Titan\'s planted fist',
    where: 'The Titan\'s arena; phase 1.',
    why: 'A slipping ram plants the fist; hits on it break the grip and set the jack free (docs/COMBAT.md, Crate Titan phase 1).',
    async setup(M, { G, g }) {
      G.weapon('shop_blade');
      const t = this.m = await MS.titan(G, g, -116); g.player.teleport(75.5, -180, -116, CPI);
      G.camTrack(t, 0.02, 1.5, 0.16); await G.secs(0.8); G.quiet();
    },
    async act(M, { G, g }) {
      const t = this.m, A = t.attacks.find((a) => a.id === 'fist'), P = g.player.pos;
      g.arena.plantCd = 0; t.gcd = 0; t.cds && t.cds.clear(); t.forceAttack(A);
      if (!await G.until(() => g.arena.plantT > 0, 260)) throw Error('no planted fist');
      const f = g.arena.fist; G.note('fist ' + f.pos.toArray().map((v) => v.toFixed(1)) + ' hero ' + P.toArray().map((v) => v.toFixed(1)));
      g.combat.target = f; g.input.press('sprint');
      for (let i = 0; i < 90 && Math.hypot(f.pos.x - P.x, f.pos.z - P.z) > f.radius + 1.3; i++) {
        const h = G._hold, b = Math.atan2(f.pos.x - P.x, f.pos.z - P.z), a = b + CPI - (h.yaw ?? 0);
        g.input.stick = { active: true, ox: 86, oy: 724, x: -Math.sin(a), y: -Math.cos(a) }; await G.frames(1);
      }
      CL.halt(g);
      for (let i = 0; i < 6; i++) { g.combat.target = f; await G.tap('attack', 3); await G.secs(0.24); }
      f.takeHit({ dmg: 1, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: true, source: 'melee', color: 0xffc46a, poise: 999 });
      await G.secs(3);
    }, what: 'The Titan\'s ram slips and its fist comes down and stays down. Rook sprints to it, cuts at the grip, and the left lock lets go.' },
  { id: 'clips/riding', secs: 8, crf: 36, hour: 16.5, poster: 0.5, title: 'Riding the horse',
    where: 'The riding course by the lake (-172, 82), the loaner horse from the stable.',
    why: 'A mount with weight and a gallop camera (src/world/west/mounts.ts, src/world/west/riding.ts).',
    async setup(M, { G, g }) {
      const rings = this.rings = [];
      for (const o of g.scene.children) if (o.geometry && o.geometry.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - 2.3) < 0.01) rings.push(o.position);
      const h = G.interactable('horse_mount');
      G.place(h.pos.x + 1, h.pos.z + 1, -CPI / 2); await G.secs(0.3); h.onUse(); await G.secs(0.8);
      const sx = -172, sz = 82, to = rings[2];
      g.player.teleport(sx, g.groundY(sx, sz, 1e3) + 0.2, sz, Math.atan2(to.x - sx, to.z - sz));
      G._hold = null; this.k = 2; g.input.press('sprint'); this.go = true;
      await G.secs(0.7); G.quiet();
    },
    each(M, { G, g }) {
      if (!this.go) return; const P = g.player.pos, R = this.rings;
      const near = Math.hypot(R[this.k].x - P.x, R[this.k].z - P.z);
      if (near < 7 && this.jumped !== this.k) { this.jumped = this.k; g.input.press('jump'); setTimeout(() => g.input.release('jump'), 90); }
      if (near < 3 && this.k < R.length - 1) this.k++;
      CL.steer(G, g, Math.atan2(R[this.k].x - P.x, R[this.k].z - P.z), { zoom: 1.05, pitch: 0.12, off: 0.22, ease: 0.05 });
    },
    async act(M, { G, g }) { await G.secs(8); }, what: 'Along the lake shore at a gallop, through the hoops and over a row of bales, dust behind the hooves. Weak: the track is dark brown and fills the lower half.' },
  { id: 'clips/zipline-into-town', secs: 10, crf: 36, hour: 16.5, poster: 0.6, title: 'The zipline into town',
    where: 'The tower at (-52, 30 m up, -159) down into Brasswick.',
    why: 'Speed and a composed arrival over the town (golden frame 20).',
    async setup(M, { G, g }) {
      const z = G.interactable('zipline');
      G.place(z.pos.x, z.pos.z, 0, z.pos.y - 0.4); await G.secs(0.3);
      const L = g.town.ziplineLanding;
      this.z = z; this.yaw = Math.atan2(L.x - z.pos.x, L.z - z.pos.z);
      G.cam(this.yaw + 0.42 + CPI, 0.3, 1.0); await G.secs(0.4); G.quiet();
    },
    async act(M, { G, g }) { this.z.onUse(); await G.secs(10); }, what: 'Off the hill tower and down the wire into Brasswick: over the road and the weapon range, past the vista\'s name, to the landing by the Mainspring fountain.' },
  { id: 'clips/storm', secs: 7, crf: 36, hour: 19.4, weather: 'storm', poster: 0.5, title: 'Storm hour',
    where: 'Brasswick plaza in the storm; Storm Hour lasts until four beacons are lit.',
    why: 'Rain, lightning, wet ground and thunder across the zone (src/world/environment.ts, src/gfx/rain.ts).',
    async setup(M, { G, g }) { G.place(-14, 4, -CPI / 2 - 0.1); G.cam(CPI / 2 - 0.1, 0.06, 1.25); await G.secs(1.2); G.quiet(); },
    async act(M, { G, g }) { await CL.walk(G, g, 0, -1, 7.5); }, what: 'Rain on Brasswick\'s square: lamps and shop windows shine in the wet stones as Rook runs past Odell, down the main street and under the town arch.' },
  { id: 'clips/town-life', secs: 8, crf: 36, hour: 10.5, poster: 0.5, title: 'Town life in Brasswick',
    where: 'The main street west of the square, from (-41, 1) toward the west gate.',
    why: 'A town full of people: smiths and traders at their posts, townsfolk walking their rounds (src/systems/npcs.ts, src/systems/living.ts).',
    async setup(M, { G, g }) { G.place(-43, 0, -CPI / 2); G.cam(CPI / 2 - 0.14, 0.1, 1.15); await G.secs(3); G.quiet(); },
    each(M, { G, g }) { if (window.MEDIA.acting) CL.steer(G, g, -CPI / 2 - g.player.pos.z * 0.2, { off: -0.14, zoom: 1.15, pitch: 0.1, k: 0.6 }); },
    async act(M, { G, g }) { await G.secs(8); }, what: 'Rook walks the main street in the morning light, past Chief Engineer Ines and the townsfolk at their posts, under the winged arch to the west gate.' },
  { id: 'clips/hoverboard', secs: 7, crf: 36, hour: 14, poster: 0.4, title: 'The hoverboard',
    where: 'The hoverboard park (-67, 187); the board rack at (-40, 159).',
    why: 'Kickers, a halfpipe, rails and a bowl; dodge in the air is a flip (src/world/west/hover.ts).',
    async setup(M, { G, g }) {
      const h = G.interactable('board_rack');
      G.place(-31, 170, -CPI / 2); await G.secs(0.2); h.onUse(); await G.secs(0.3); G._hold = null; this.go = true;
      await G.until(() => g.player.pos.x < -36, 600); G.quiet();
    },
    each(M, { G, g }) { if (this.go) CL.steer(G, g, -CPI / 2 + Math.max(-0.6, Math.min(0.6, (170 - g.player.pos.z) * 0.3)), { zoom: 1.0, off: 0.3 }); },
    async act(M, { G, g }) {
      const P = g.player.pos;
      await G.until(() => P.x < -48.6, 600); g.input.press('dodge'); await G.secs(0.1); g.input.release('dodge');
      await G.secs(6);
    }, what: 'Off a kicker, over in a backflip that scores 800 points, and away down the course.' },
  { id: 'clips/bow-full-draw', secs: 5, crf: 32, shake: true, hour: 12.5, poster: 0.35, title: 'Bow: a full draw',
    where: 'The Crate Fields road, with a Trainer Bow and a Pallet Jack.',
    why: 'A full draw staggers a common robot. A bow in hand puts the view in first person, so the drawn bow and the impact share the frame.',
    async setup(M, { G, g }) {
      MS.arm(G, g, 10, 'trainer_bow');
      this.m = await MS.duel(G, g, 'pallet', { dist: 9, x: 55, z: 4, yaw: 1.35, hpMul: 18 });
      this.at = [this.m.pos.x, this.m.pos.z];
      this.aim = g.player.pos.clone();
      await G.secs(.4); G.quiet();
    },
    each(M, { G, g }) { if (this.at) CL.pin(g, this.m, this.at); CL.trackSight(G,g,this.m,this.aim); },
    async act(M, { G, g }) {
      const before = this.m.hp;
      for (let i=0; i<2; i++) {
        g.input.press('attack'); await G.secs(1.15);
        g.input.release('attack'); await G.secs(1.25);
      }
      if (this.m.hp >= before) throw Error('Arrows missed the crawler');
      G.note('Bow damage '+Math.round(before-this.m.hp));
    }, what: 'Two full draws from behind the bow: the limb bends, the arrow bursts on the Pallet Jack\'s eye, and gears spill out of it.' },
  { id: 'clips/meteor-drive', secs: 2.8, crf: 32, shake: true, hour: 12.5, poster: 0.4, title: 'Overdrive: Meteor Drive',
    where: 'Pallet Docks, the quay under the crane; Rebar Pike, level 12, Overdrive full.',
    why: 'Each weapon spends the shared Overdrive meter on its own ultimate (docs/COMBAT.md).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 12, 'rebar_pike');
      await MS.duel(G, g, 'pallet', { dist: 5, extra: 2, zoom: 1.45, pitch: 0.2, x: 50.5, z: 190.5, yaw: -2.0, hpMul: 1.2 });
      g.combat.od = 100; await G.secs(0.2); g.combat.od = 100;
    },
    async act(M, { G, g }) {
      await G.secs(0.3); g.combat.od = 100; await G.tap('overdrive', 3);
      if (!await G.until(() => g.combat.od < 50, 120)) throw Error('Overdrive did not fire');
      await G.secs(4);
    }, what: 'Overdrive with the pike: Rook leaps over the machines and comes down in a column of fire that takes the pack apart.' },
  { id: 'clips/bladestorm-crowd', secs: 3.4, crf: 35, shake: true, hour: 13, poster: 0.45, title: 'Bladestorm in a crowd',
    where: 'Gauntlet court I, a wave of mites; level 18, Shop Blade.',
    why: 'Crowd combat in the gauntlet; the sword\'s ultimate clears a ring (docs/COMBAT.md).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(18); G.weapon('shop_blade');
      G.place(90, -203, -CPI / 2);
      g.east.startGauntlet();
      await G.until(() => g.east.gState === 'fight', 600);
      const X = 84.5, Z = -203.5, y = g.player.pos.y;
      g.player.teleport(X, y, Z, -CPI / 2); G.cam(-0.35, 0.26, 1.3);
      g.player.invuln = 900; await G.settleMobs(); await G.secs(2.6); G.quiet();
    },
    async act(M, { G, g }) { await CL.taps(G, 'attack', 2, 0.28); g.combat.od = 100; await G.secs(0.1); await G.tap('overdrive', 3); await G.secs(4.5); }, what: 'Crate Mites close in from every side of the court and Rook spins through them, the blade drawing a ring of light and a number over each.' },
  { id: 'clips/night-shift', secs: 5.4, crf: 35, shake: true, hour: 23.5, poster: 0.5, title: 'The night shift',
    where: 'Crate Fields road (40, 6) at 23:30; night-shift robots.',
    why: 'Some robots only come out at night, a little tougher, and must read in the dark (ZONE-DESCRIPTION.md).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(4); G.weapon('shop_blade'); g.player.invuln = 900;
      G.place(40, 6, CPI / 2 + 0.3);
      const a = G.spawn('mite', 42.9, 3.4, { level: 3, variant: 'night', aggro: true });
      G.spawn('pallet', 45.4, 6.6, { level: 4, variant: 'night', aggro: true });
      G.spawn('mite', 47.5, 2.2, { level: 3, variant: 'night', aggro: true });
      await G.settleMobs(); g.combat.target = a;
      G.camTrack(a, 0.14, 1.1, 0.4); await G.secs(0.3); G.quiet();
    },
    async act(M, { G, g }) { for (let i = 0; i < 4; i++) { await CL.taps(G, 'attack', 3, 0.28); await G.secs(0.4); const t = g.mobs.list.find((m) => m.alive); if (t) g.combat.target = t; } }, what: 'Violet lamps and red warnings on the dark road: Rook breaks two Night-Shift Crate Mites, then a Night-Shift Pallet Jack.' },
  { id: 'clips/day-cycle', secs: 10, crf: 36, poster: 0.5, title: 'A day in ten seconds',
    where: 'Crate Fields road (30, 6) looking east; the clock run from 05:00 to 23:00.',
    why: 'Light, sky and fog follow the hour (src/world/environment.ts; docs/LOOK.md).',
    hour: 5,
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); this.h = 5; },
    each(M, { G, g }) { if (window.MEDIA.acting) { this.h = Math.min(23, (this.h ?? 5) + 18 / 600); G.time(this.h); } },
    async act(M, { G, g }) { await G.secs(10); }, what: 'One fixed view of the Crate Fields from before dawn through noon to night: the haze goes gold, then blue, then grey, and the gate lamps and the beacon come on.' },
  { id: 'clips/fight-landscape', views: ['l'], secs: 4.2, crf: 36, shake: true, hour: 12.5, poster: 0.5, title: 'A camp fight, phone on its side',
    where: 'The Crate Fields road (58, 4); Crate Mites; landscape 874x402.',
    why: 'Landscape is a first-class layout: the cluster in the thumb corner, the middle kept for the game (docs/HUD.md, Layouts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(3); G.weapon('shop_blade'); g.player.invuln = 900;
      G.place(58, 4, 2.1);
      const a = G.spawn('mite', 63.3, 3.0, { level: 2, aggro: true });
      G.spawn('mite', 59.5, -0.6, { level: 2, aggro: true });
      G.spawn('mite', 65.0, 0.9, { level: 2, aggro: true });
      await G.settleMobs(); g.combat.target = a;
      G.camTrack(a, 0.14, 1.35, 0.3); await G.secs(0.3); G.quiet();
    },
    async act(M, { G, g }) { for (let i = 0; i < 4; i++) { await CL.taps(G, 'attack', 3, 0.28); await G.tap('dodge', 2); await G.secs(0.4); const t = g.mobs.list.find((m) => m.alive); if (t) { g.combat.target = t; G.camTrack(t, 0.14, 1.35, 0.3); } } }, what: 'A pack of Crate Mites with the phone on its side: the action cluster sits under the right thumb and the road stays clear while Rook breaks them, one on a counter.' },
  // ---- V4: the opening hour's story and the two small dungeons
  { id: 'clips/theft-and-chase', marker: true, secs: 10, crf: 36, hour: 10, poster: 0.2, title: 'The theft and the chase',
    where: 'A fresh save, Odell\'s first job (Late Load): crate 412 goes, and the East Gate is open.',
    why: 'The first quest is a pursuit: a mite takes the last crate of the morning and runs for the gate (src/systems/courier.ts, scene-script.ts, theft).',
    async setup(M, { G, g }) {
      const at = [-35.6, 3.6]; G.place(...at, Math.atan2(-22 - at[0], 8 - at[1])); G.noCamps(); G.clearMobs();
      g.quests.accept('q_welcome'); await G.secs(0.6);
      await CL.film(G, g, 'theft', 4.0); G.quiet();
    },
    async act(M, { G, g }) {
      if (!await G.until(() => !g.hooks.storyScene(), 330)) throw Error('the film did not end');
      const P = g.player.pos, lane = (x) => { const u = Math.max(0, Math.min(1, (x + 21) / 21)); return 7.6 - 6.6 * u * u * (3 - 2 * u); };
      const b0 = Math.atan2(-22 - P.x, 8 - P.z); g.player.yaw = b0; g.cameraRig.snap(b0 - CPI, 0.21); G._hold = { yaw: b0 + CPI, pitch: 0.16, zoom: 1.15, shoulder: 0 };
      g.input.press('sprint');
      for (;;) { const x = P.x + 5; CL.steer(G, g, Math.atan2(5, lane(x) - P.z), { zoom: 1.15, pitch: 0.16, ease: 0.06 }); await G.frames(1); }
    }, what: 'Tally counts four hundred and eleven; crate 412 has grown legs and trots off across the square. The film hands over and Rook runs after it, through the East Gate and out onto the Crate Fields road.' },
  { id: 'clips/first-counter', secs: 3.4, crf: 35, shake: true, hour: 11, poster: 0.5, title: 'The first roll and counter',
    where: 'Crate Fields, one Crate Mite; level 1, the starting blade.',
    why: 'The first guard of the zone teaches one thing: roll as the ring closes, then strike back (docs/COMBAT.md, Player moves).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(1); g.state.god = true;
      this.m = await MS.duel(G, g, 'mite', { dist: 2.6, level: 1, hpMul: 1.7, zoom: 1.0, x: 40, z: 6, yaw: 1.4 });
    },
    async act(M, { G, g }) {
      const m = this.m; await G.secs(0.2);
      const a = m.attacks.slice().sort((x, y) => (y.windup ?? 0) - (x.windup ?? 0))[0];
      m.gcd = 0; m.cds.clear(); m.forceAttack(a);
      await G.until(() => m.state === 'active', 200); await G.tap('dodge', 2);
      await G.secs(0.18); await G.tap('attack', 3); await G.secs(0.35);
      await CL.taps(G, 'attack', 3, 0.26); await G.secs(2);
    }, what: 'A Crate Mite\'s ring closes, Rook rolls out of it, turns and cuts back until the machine breaks.' },
  { id: 'clips/conversation', marker: true, secs: 9, crf: 31, hour: 10, fastPump: false, poster: 0.5, title: 'A conversation with Odell',
    where: 'Yardmaster Odell in Brasswick (-36, 4), the first job of a fresh save.',
    why: 'A quest is taken in a scene: the camera on the speaker, each line spoken in the game and printed as it is said (docs/v4/CAST.md). The clip has no sound.',
    async setup(M, { G, g }) {
      const n = g.npcs.list.find((x) => x.id === 'quest1'), x = n.x + Math.sin(n.baseYaw) * 2.3, z = n.z + Math.cos(n.baseYaw) * 2.3;
      G.place(x, z, n.baseYaw + CPI); g.cameraRig.snap(n.baseYaw + CPI, 0.14); await G.secs(0.7);
      g.npcs.startTalk(n); await G.secs(2.2);
      const q = g.quests.forGiver('quest1').offer[0]; if (!q) throw Error('no job on offer');
      g.panels.view.act('offer', q.id);
    },
    async act(M, { G, g }) {
      await G.secs(3.3); g.panels.view.act('skip'); await G.secs(3.5); g.panels.view.act('skip'); await G.secs(4);
    }, what: 'Yardmaster Odell gives Rook the first job of the day, the camera on the speaker and each line printed under the picture.' },
  { id: 'clips/drowned-locks', secs: 8.4, crf: 33, shake: true, poster: 0.62, title: 'The Drowned Locks: Old Barnacle breaches',
    where: 'The Drowned Locks under the Pallet Docks, the graving dock; level 6.',
    why: 'The boss hides in the flood and comes up on a red ring. Landed on dry stone it lies on its back, its shell open (src/world/locks.ts).',
    async setup(M, { G, g }) {
      G.weapon('shop_blade');
      await MS.inside(G, g, 'locks', { dl_in: 1, dl_stage: 2 }, { level: 6, at: [98, -56.5, 178], look: [98, 200] });
      const L = g.locks; this.L = L;
      if (!await G.until(() => L.stage === 'boss' && L.boss && L.mode === 'land' && L.boss.aggro, 900)) throw Error('no boss: ' + L.stage + ' ' + L.mode);
      g.player.teleport(98, g.player.pos.y, 186, 0); g.player.invuln = 900; this.track = true;
      L.landT = 99; await G.until(() => L.mode === 'dive', 400); G.cam(CPI - 0.3, 0.12, 1.45); G.quiet();
    },
    async act(M, { G, g }) {
      const L = this.L, P = g.player.pos;
      if (!await G.until(() => L.mode === 'aim', 400)) throw Error('it never aimed');
      await G.secs(0.55); const h = G._hold; g.input.stick = { active: true, ox: 86, oy: 724, x: -1, y: 0.2 }; await G.tap('dodge', 3); await G.secs(0.45); CL.halt(g);
      if (!await G.until(() => L.mode === 'stranded', 300)) throw Error('it never landed');
      const m = L.boss; g.combat.target = m; G.camTrack(m, 0.14, 1.25, 0.35);
      for (let i = 0; i < 14; i++) { if (!m.alive) break; g.combat.target = m; await G.tap('attack', 3); await G.secs(0.24); }
    }, what: 'Rook waits on the red ring in the dry dock and rolls off it as Old Barnacle comes up through it; it lands on its back, shell open, and takes the blows.' },
  { id: 'clips/high-workings', secs: 7, crf: 36, shake: true, poster: 0.55, title: 'The High Workings: the load on the Counterweight',
    where: 'The High Workings above Plumb Heights, the crown; level 9.',
    why: 'The boss is plated; the hoisted block follows the hero, so the answer is to stand where it should fall, drop it and step away (src/world/workings.ts).',
    async setup(M, { G, g }) {
      G.weapon('shop_blade');
      await MS.inside(G, g, 'workings', { hw_in: 1, hw_stage: 2, hw_cage: 34 }, { level: 9, at: [128, 167.5, 27], look: [128, 10] });
      const W = g.workings; this.W = W;
      if (!await G.until(() => W.boss && W.boss.aggro, 900)) throw Error('no Counterweight');
      const m = W.boss; this.m = m; this.hold = true; g.player.invuln = 900;
      g.player.teleport(128, 167.5, 25, CPI); G.camTrack(m, 0.17, 1.45, 0.3);
      if (!await G.until(() => W.loadState === 'up', 900)) throw Error('the load never came up');
      await G.secs(1.5); G.quiet();
    },
    each(M, { G, g }) { const m = this.m; if (this.hold && m) { m.gcd = 9; m.pos.x = 128; m.pos.z = 13; m.vx = m.vz = 0; m.yaw = 0; } },
    async act(M, { G, g }) {
      const W = this.W, m = this.m, P = g.player.pos;
      g.combat.target = m; await G.secs(0.3);
      // it lines up its ram; he rolls aside as it starts, and the block he was standing under comes down on it
      const a = m.attacks.find((x) => x.id === 'charge'); this.hold = false; m.gcd = 0; m.cds.clear(); m.forceAttack(a);
      if (!await G.until(() => m.state === 'active', 200)) throw Error('it never charged');
      g.input.stick = { active: true, ox: 86, oy: 724, x: -1, y: 0 }; await G.tap('dodge', 2);
      if (!await G.until(() => Math.hypot(m.pos.x - 128 - W.cx, m.pos.z - W.cz) < 4.4, 90)) G.note('gap');
      G.interactable('hw_drop').onUse(); await G.secs(0.2); CL.halt(g);
      if (!await G.until(() => W.plateT > 0, 120)) throw Error('the load missed: ' + [m.pos.x - 128, m.pos.z, W.cx, W.cz].map((v) => v.toFixed(1)));
      for (let i = 0; i < 60 && Math.hypot(m.pos.x - P.x, m.pos.z - P.z) > 2.9; i++) { const b = Math.atan2(m.pos.x - P.x, m.pos.z - P.z), k = b + CPI - g.cameraRig.yaw; g.input.stick = { active: true, ox: 86, oy: 724, x: -Math.sin(k), y: -Math.cos(k) }; await G.frames(1); }
      CL.halt(g);
      for (let i = 0; i < 12; i++) { g.combat.target = m; await G.tap('attack', 3); await G.secs(0.24); }
    }, what: 'Rook stands where the block should fall, drops it and steps clear: it cracks the Counterweight\'s plating, and the opening lasts a few good blows.' },
  { id: 'clips/film-the-span', marker: true, secs: 8, crf: 35, hour: 11, poster: 0.62, title: 'A story film: the span comes down',
    where: 'The Pallet Docks, once Odell sends you to the fallen span (the quest The Big Pallet).',
    why: 'Short films carry the crew\'s story between jobs; this one puts a friend under the bridge you must hold up (src/systems/scene-script.ts, span).',
    async setup(M, { G, g }) { G.place(84, 150, 0); await CL.film(G, g, 'span', 0.5); G.quiet(); },
    async act(M, { G, g }) { await G.secs(8.4); }, what: '"That pin\'s walking out." The pin goes, the span drops at one end with Hob on it, and Hob calls for a wedge.' },
  { id: 'clips/film-roll-call', marker: true, secs: 8.4, crf: 33, hour: 17.5, poster: 0.8, title: 'A story film: roll call',
    where: 'The Foreman\'s yard in the Arc Field, before the last shift boss.',
    why: 'The film before the Foreman: the muster whistle, and one tag still on the board (src/systems/scene-script.ts, rollcall).',
    async setup(M, { G, g }) { G.place(66, -121, 0); await CL.film(G, g, 'rollcall', 0.5); G.quiet(); },
    async act(M, { G, g }) { await G.secs(8.4); }, what: 'The muster whistle sounds over the Arc Field. The board marked Below still carries one tag, and Captain Brask owns to it.' },
];
// a fresh save's marker points at the first job from everywhere: it is hidden, except where the clip is about it
for (const c of MEDIA_CLIPS) if (!c.marker && c.setup) {
  const setup = c.setup;
  c.setup = function (M, A) {
    const css = document.createElement('style');
    css.textContent = '.gmark{display:none!important}'; document.head.appendChild(css);
    return setup.call(this, M, A);
  };
}
if (typeof module !== 'undefined' && module.exports) module.exports = MEDIA_CLIPS;
