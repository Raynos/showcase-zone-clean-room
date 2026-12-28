// The still shot list for docs/media. Data for tools/media/shoot.mjs (shooting) and
// tools/media/readme.mjs (the section READMEs). Runs in the page after runner.js and adapter.js
// (which loads tools/golden/lib.js and the scene sets); also read by node, so nothing at the top
// level may touch the page.
//
// An item: { id: '<section>/<name>', views?: ['p'|'l'|'d'], single?, detail?, hour?, weather?,
//   dev? (false: no ?dev, no hour or weather; adapter.js), seed?, q?, shake?, tips?, lens?,
//   loading? ({ selector, at }: the loading screen on a first visit),
//   use?: 'golden:<scene>' | 'hm:<state>' | 'pn:<panel>'  (a borrowed setup, run first),
//   setup?(M, { G, g }), title, where, why, what }
// `what` is the caption: what is really in the picture. `where` says how to reach it in the game,
// `why` the design reason and the doc or code that holds it. A setup gets the kit's runner M and
// the adapter A; A.G is the golden harness (tools/golden/lib.js) and A.g the game.
// Conventions (adapter.js, tools/golden/scenes.js): x east, z south, yaw 0 faces +z; G.cam(yaw) puts
// the camera at bearing yaw from the hero; G.camBehind(x, z) looks from behind the hero toward (x, z).
// Three views: every still is shot in portrait, landscape and desktop unless it carries
// `views` and `single: '<reason>'`. A take that frames badly gets a lens: `lens: { l: {...}, d: {...} }`
// on the item is laid over the camera hold for that view (keys yaw, dyaw, pitch, zoom, off, shoulder,
// fov; adapter.js), and the helpers below take p, l and d keys in their options (vista: at, pitch, zoom,
// off; camp: turn, d, pitch, zoom, off; duel and robot: their own keys).
const MPI = Math.PI;
/** a helper's options for the view being shot: p, l and d keys override the rest (adapter.js, G.per) */
const per = (G, o) => (G.per ? G.per(o) : o);
const MS = {
  /** hero at (x, z) looking toward (tx, tz), camera behind, no robots */
  async vista(G, g, x, z, tx, tz, o = {}) {
    o = per(G, o);
    if (o.at) [x, z] = o.at;
    G.noCamps(); G.clearMobs(); if (o.level) G.level(o.level);
    G.place(x, z, Math.atan2(tx - x, tz - z), o.y ?? null);
    G.camBehind(tx, tz, o.pitch ?? 0.1, o.zoom ?? 1.25, o.off ?? 0);
    await G.secs(o.secs ?? 1.5); G.quiet();
  },
  /** a field outpost seen from `d` metres on bearing `from`, the mast in frame */
  async camp(G, g, px, pz, from, o = {}) {
    o = per(G, o); from += o.turn ?? 0;
    G.noCamps(); G.clearMobs(); G.level(o.level ?? 6);
    const x = px + Math.sin(from) * (o.d ?? 18), z = pz + Math.cos(from) * (o.d ?? 18);
    G.place(x, z, from + MPI);
    // a turn off the giver, whose name would lie on the hero's back
    G.camBehind(px, pz, o.pitch ?? -0.13, o.zoom ?? 1.4, o.off ?? 0.17);
    await G.secs(1.5); G.quiet();
  },
  arm(G, g, lvl, weapon) { G.noCamps(); G.clearMobs(); G.level(lvl); G.weapon(weapon); g.player.invuln = 600; },
  /**
   * hero at (40, 24), open meadow past Tallyline Post's safe ground, facing a hostile robot `dist` m away,
   * camera behind and to one side; `hold` keeps the robot where it stands, for a ranged shot
   */
  async duel(G, g, kind, o = {}) {
    o = per(G, o);
    const yaw = o.yaw ?? 1.2, d = o.dist ?? 3.2, cx = o.x ?? 40, cz = o.z ?? 24;
    G.place(cx, cz, yaw);
    const m = G.spawn(kind, cx + Math.sin(yaw) * d, cz + Math.cos(yaw) * d, { level: o.level ?? 3, hpMul: o.hpMul ?? 30, aggro: true, ...(o.opts || {}) });
    const pin = (x) => { if (o.hold) { x.def = { ...x.def, speed: 0 }; x.attacks = []; } };
    pin(m);
    if (o.extra) for (let i = 0; i < o.extra; i++) pin(G.spawn(o.extraKind ?? 'mite', cx + Math.sin(yaw + 0.5 - i * 0.5) * (d + 1.5), cz + Math.cos(yaw + 0.5 - i * 0.5) * (d + 1.5), { level: 2, hpMul: o.hpMul ?? 30, aggro: true }));
    G.camTrack(m, o.pitch ?? 0.16, o.zoom ?? 0.95, o.off ?? 0.35);
    await G.settleMobs();
    g.combat.target = m;
    await G.secs(0.6); G.quiet();
    return m;
  },
  async scopeMachine(G, g, spendRounds = false) {
    MS.arm(G, g, 10, 'rivet_rifle');
    const pallet = await MS.duel(G, g, 'pallet', { dist: 12, x: 46, z: 184, yaw: MPI });
    pallet.update = () => {};
    if (spendRounds) {
      await G.tap('attack', 3); await G.secs(0.5);
      await G.tap('attack', 3); await G.secs(0.5);
    }
    g.view.apply('first', true); G.camFree(); g.input.press('aim'); await G.secs(0.45);
    const aim = pallet.center(g.player.pos.clone()).sub(g.camera.position);
    G.cam(Math.atan2(aim.x,aim.z)-MPI, -Math.atan2(aim.y,Math.hypot(aim.x,aim.z)));
    await G.frames(8); G.quiet();
  },
  skills(g, kind, ids) { g.state.d.skills = g.state.d.skills || {}; g.state.d.skills[kind] = ids; },
  /** a robot of `kind` posed for a portrait: idle, facing the camera */
  async robot(G, g, kind, o = {}) {
    o = per(G, o);
    G.noCamps(); G.clearMobs(); G.level(o.heroLevel ?? 20); g.player.invuln = 600; g.mobs.playerHostile = false;
    const positions = {
      mite: [50, -15, 1.18], pallet: [80, 141, 2.25],
      drone: [154, 190, 1.87], welder: [146, -3, MPI/2],
      riveter: [173.6, -143.6, 1.06], sentry: [80.3, -177.7, -0.94]
    };
    const [x, z, yaw] = positions[kind], d = o.dist ?? 3.6;
    G.place(x, z, yaw);
    // Put the machine on an open patch of its own yard. The dock approach has
    // cargo on both sides, and world dressing can move between art revisions.
    const point = g.player.pos.clone(), down = point.clone().set(0,-1,0);
    let mx = x + Math.sin(yaw)*d, mz = z + Math.cos(yaw)*d;
    for (const angle of [0,0.65,-0.65,1.22,-1.22,2.1,-2.1,MPI]) {
      const px = x + Math.sin(yaw+angle)*d, pz = z + Math.cos(yaw+angle)*d;
      const ground = g.terrain.h(px,pz);
      point.set(px,ground+4,pz);
      const hit = g.physics.raycast(point,down,4.3);
      if (!hit || hit.point.y < ground+0.28) { mx=px; mz=pz; break; }
    }
    const m = G.spawn(kind, mx,mz, { level: o.level ?? 3, hpMul: 30, ...(o.opts || {}) });
    await G.settleMobs();
    const look = m.center(point.clone()), lens = look.clone(), ray = point.clone();
    const distance = Math.max(4.6,m.radius*10,m.height*2.8);
    const towardsRook = Math.atan2(x-m.pos.x,z-m.pos.z);
    for (const angle of [0.36,-0.36,0.85,-0.85,1.55,-1.55,MPI]) {
      const a = towardsRook+angle;
      lens.set(look.x+Math.sin(a)*distance,look.y+distance*0.10,look.z+Math.cos(a)*distance);
      lens.y = Math.max(lens.y,g.terrain.h(lens.x,lens.z)+0.72);
      ray.subVectors(lens,look);
      const length = ray.length();
      if (g.physics.raycast(look,ray.normalize(),length)) continue;
      const foot = look.clone().setY(m.pos.y+m.lift+m.fly+0.16);
      ray.subVectors(lens,foot);
      const footDistance=ray.length();
      if (!g.physics.raycast(foot,ray.normalize(),footDistance)) break;
    }
    m.yaw = towardsRook; m.rig.root.rotation.y = m.yaw; m.update = () => {};
    const away = lens.clone().sub(look).normalize();
    G.place(lens.x + away.x*3, lens.z + away.z*3, yaw);
    g.cameraRig.startCine({pos:()=>lens,look:()=>look,fov:42,letterbox:false},true);
    await G.secs(0.8); G.quiet();
    return m;
  },
  elite(g, id) { return g.mobs.elites.map((x) => x.def).find((d) => d.id === id); },
  /** a story film held at `t` seconds, with its caption (src/systems/scenes.ts, the dev handle) */
  async film(G, g, id, t) {
    G.camFree(); g.mobs.inCombat = 0;
    if (g.interior !== 'vault') { G.noCamps(); G.clearMobs(); }
    await G.secs(0.5);
    if (!await G.until(() => g.hooks.previewScene(id, t), 600)) throw new Error('the film ' + id + ' did not start');
    await G.secs(2);
  },
  /** inside a dungeon at one of its saved stages: hero at (x, y, z) in game metres, looking toward (tx, tz) */
  async inside(G, g, name, flags, o = {}) {
    o = per(G, o);
    G.noCamps(); G.clearMobs(); G.level(o.level ?? 8); g.player.invuln = 600;
    for (const k in flags) g.state.setFlag(k, flags[k]);
    if (name === 'vault') g.hooks.enterVault(); else g[name].enter();
    if (!await G.until(() => g.interior === name && !g.travelling && !g.fadeHold, 900)) throw new Error('no way into ' + name);
    await G.secs(0.6);
    if (o.at) {
      const [x, y, z] = o.at, [tx, tz] = o.look;
      g.player.teleport(x, y, z, Math.atan2(tx - x, tz - z));
      G.camBehind(tx, tz, o.pitch ?? 0.1, o.zoom ?? 1.25, o.off ?? 0);
    }
    g.player.invuln = 600;
    await G.secs(o.secs ?? 1.6); G.quiet();
  },
  /** First Day at the first camp past the east gate, held at the beat where Roll lights (the game's own guards) */
  async guard(G, g) {
    G.level(1); G.weapon('shop_blade'); g.quests.accept('q_welcome'); g.state.setFlag('shift_trail');
    G.place(20, 9, 1);
    const p = g.player.pos, far = (m) => Math.hypot(m.pos.x - p.x, m.pos.z - p.z);
    const near = () => g.mobs.list.filter((m) => m.alive && m.kind === 'mite').sort((a, b) => far(a) - far(b))[0];
    await G.until(near, 600);
    const m = near(); G.place(m.pos.x - 3, m.pos.z - 1.5, 1); G.camTrack(m, 0.18, 1, 0.3); g.combat.target = m;
    if (!await G.until(() => { g.state.d.hp = g.state.maxHp; return g.combat.guardRoll; }, 1500)) throw new Error('Roll never lit');
    G.quiet(); await G.frames(3);
    return m;
  },
  /** the Vault Warden's fight, at a phase */
  async warden(G, g, phase) {
    G.level(12); g.hooks.enterVault();
    await G.until(() => g.interior === 'vault' && !g.travelling, 600); await G.secs(0.5);
    g.player.teleport(200, -54, -58, MPI); g.vault.startBoss();
    await G.until(() => g.vault.stage === 'boss', 600);
    const m = g.vault.warden; g.player.invuln = 600; g.combat.target = m;
    for (let ph = 2; ph <= phase; ph++) {
      const hit = () => { if (m.phase < ph) m.takeHit({ dmg: m.maxHp * 0.04, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff }); return m.phase === ph; };
      if (!await G.until(hit, 600)) throw new Error('the Warden is in phase ' + m.phase);
      await G.secs(0.6);
    }
    g.player.teleport(200, -54, -61, MPI); g.player.invuln = 600;
    G.camTrack(m, 0.08, 1.3, 0.3); await G.secs(phase === 1 ? 1.6 : 2.4); G.quiet();
    return m;
  },
  /** the hero from the front, on the plaza by the fountain */
  async hero(G, g) {
    G.noCamps(); G.clearMobs(); G.place(-20, 9, MPI / 2); G.cam(MPI / 2 + 0.15, 0.04, 0.55);
    await G.secs(1.4); G.quiet();
  },
  /** the Titan's fight, past its introduction (the retry path) */
  async titan(G, g, z = -110) {
    G.level(20); g.hooks.enterArena();
    await G.until(() => g.interior === 'arena' && !g.travelling && g.arena.titan, 600);
    await G.secs(0.5); g.arena.retry = true;
    g.player.teleport(80, -180, -100, MPI);
    if (!await G.until(() => g.arena.stage === 'fight', 900)) throw new Error('no fight in the arena');
    g.player.invuln = 600; g.player.teleport(80, -180, z, MPI);
    return g.arena.titan;
  },
};

/** the section READMEs' titles and intros (readme.mjs) */
const MEDIA_SECTIONS = {
  zone: ['The zone, segment by segment',
    'Every part of the 500 x 500 m map: Brasswick, the six combat bands east of the Blast Wall, the six field outposts, the peaceful west with its courses, the rock face behind each band, the three dungeons (the Drowned Locks, the High Workings and the Training Vault) room by room, the gauntlet and the Crate Titan\'s arena, plus both pages of the map. Day unless the title says otherwise; a few at night or in a storm. Coordinates are game metres (x east, z south; the town is near (-30, 0), x > 0 is the combat half). Every frame is the phone tier (`?q=medium`), shot three times: portrait (402x874), landscape (874x402) and desktop (1440x900), each with that layout\'s HUD as a player sees it.'],
  golden: ['Golden frames', 'Twenty-five fixed shots that every art phase is measured against (tools/media/readme.room.mjs writes this page with their start and target frames).'],
  hud: ['The HUD',
    'The HUD in its contexts, every panel, and the marks a Route press lays on the road. Each panel and context is shown in portrait, landscape and desktop. The quick wheel and left-handed controls are touch-only and have two takes. Panels show a staged save part way through the game. The design and its rules are in `docs/HUD.md` (built from the study in `docs/HUD-STUDY.md`); the staging is borrowed from the HUD matrix (`tools/hud-matrix/states.js`, `tools/hud-matrix/panels.js`), so these frames match what `tools/hud-matrix.sh` checks.'],
  combat: ['Combat',
    'Weapons, skills, the swap strike, Overdrive, stagger and Broken, finishers, statuses, telegraphs, the first guarded fight (roll, dodge, counter), the robots, the Vault Warden\'s three phases and the Crate Titan\'s jacks, crew bell and strongbox. The design contract with every number is `docs/COMBAT.md`. Each elite\'s signature mechanic and its tell, state by state, is in the [tell sheets](elites/README.md) under `elites/`. Frames are staged with the hero made invulnerable and the camera held, so they show the move, not a real fight\'s chaos; the clips show it moving. Each scene has portrait, landscape and desktop captures.'],
  features: ['Features',
    'One showcase per system: field quests, bounties and contracts, the Tally Book, After hours, simulated adventurers, chat, zone events, emotes, mounts, first person, fast travel, the day cycle and weather, the loading screen, a frame from each story film up to the Titan, the spoken first job, the chase, the people of the town and the hero before and after the shops, the tower clock and the bridge haul. The last still gives away the ending and says so in its title. Where a feature is better seen moving, the clip is in `../clips/`. Each scene has portrait, landscape and desktop captures.'],
  clips: ['Clips',
    'Short gameplay videos, each 10 s or less, H.264 MP4 at 30 fps with no sound. Each is frame-stepped: the game runs on a fixed 60 Hz clock and is frozen for a screenshot every two simulation frames, so motion is smooth whatever the machine was doing. The poster frame links to the video. Portrait clips are 540 wide; landscape ones 540 high. Note that HUD fades and other CSS animations run on the wall clock and may look slightly faster than the game.'],
};

// a ranged weapon now goes first person: the tracked hold's side offset would turn the view off
// the robot, so ranged shots look straight down the track at it
const FP_AIM = { p: { off: 0 }, l: { off: 0 }, d: { off: 0 } };

const MEDIA_SHOTS = [
  // ================================================================ zone
  { id: 'zone/brasswick-square', use: 'golden:town-square-morning', title: 'Brasswick, the town square',
    where: 'Brasswick plaza, hero at (-10, 0) looking west down the main street; 08:12.',
    why: 'The hub every session starts from: warm plaster, slate and brass under a low morning sun (docs/LOOK.md, Light). Built in src/world/town.ts.',
    what: 'Rook faces the fountain and the brass orrery in its great gear ring, with dark slate paving in front and timbered houses and a domed tower behind. Yardmaster Odell\'s name and distance hang in the frame: the first job is across the square.' },
  { id: 'zone/brasswick-market', use: 'golden:market-street', title: 'Brasswick, the market street',
    where: 'South-west quarter of Brasswick, hero at (-45, -24); 10:30.',
    why: 'Dense, readable props at walking pace: stalls, awnings, crates (docs/LOOK.md, Materials).',
    what: 'Striped and tiled stalls stand under the town wall round a tree in a stone planter. Vendors work behind the counters, and a pole with a string of lamps stands close to the lens at the left.' },
  { id: 'zone/brasswick-stable', hour: 9.5, title: 'Brasswick, the stable and paddock',
    where: 'West side of town, Stable Hand Wren at (-86, 32); the loaner horse is here.',
    why: 'Mounts start here: the stable hand lends the horse (src/world/west/mounts.ts). The paddock leads out to the riding course.',
    async setup(M, { G, g }) { await MS.vista(G, g, -74, 22, -88, 36, { pitch: 0.08, zoom: 1.3 }); }, what: 'Rook looks over the paddock rail at the stable, where Stable Hand Wren waits. In the wide frames the corner of a brick shop, bottles in its lit window, fills the left.' },
  { id: 'zone/brasswick-trophy-wall', hour: 16, title: 'Brasswick, the trophy wall and contract board',
    where: 'East end of the plaza, trophy wall at (-11, 12), contract board at (-11, -12).',
    why: 'The kill-contract board pays for each enemy kind; the first kill of each hangs a trophy here with a joke title (ZONE-DESCRIPTION.md, Quests and economy; src/world/trophies.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -20, 9, -11, 12, { pitch: 0.06, zoom: 1.1, off: 0.2 }); }, what: 'The Yard Trophies board, ten brass plaques under a small tiled roof, stands beside the east gate and its raised portcullis. Depot 7\'s red brick shows behind the tree in the wide frames.' },
  { id: 'zone/brasswick-night', use: 'golden:town-night', title: 'Brasswick at night',
    where: 'Main street, hero at (-60, 0) looking east; 22:00.',
    why: 'Night is lit by the town itself: lanterns, windows and a baked lamp map (docs/LOOK.md, Light; AAA-PLAN run 2).',
    what: 'The main street at ten at night, looking to the winged crest on the arch under the BRASSWICK sign. Lanterns, shop windows and the globes on the stone steps light the street, with pennants strung across it.' },
  { id: 'zone/brasswick-storm', hour: 19.4, weather: 'storm', title: 'Brasswick in a storm',
    where: 'The plaza during Storm Hour (a quest turns the zone to an evening storm until four beacons are lit).',
    why: 'Weather changes the whole zone: rain, wet ground, lightning and a dark grade (src/world/environment.ts, src/gfx/rain.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -14, 4, -45, 0, { pitch: 0.05, zoom: 1.3 }); }, what: 'Rain on the plaza after sunset. The clock face and lamps shine through it, and their light lies in long streaks on the wet paving round the dark fountain.' },
  { id: 'zone/east-gate', use: 'golden:blast-wall-gate', title: 'The Blast Wall gate, looking east',
    where: 'Brasswick east gate, hero at (-1.5, 0); 15:00. The west half is peaceful, the east is combat.',
    why: 'The one way across into the combat half, framed as a threshold with the bands beyond (ZONE-DESCRIPTION.md, Shape).',
    what: 'Rook stands under the raised portcullis, with Sergeant Hale by the wall. Through the arch are the winding wheel, the tall stacks and snowy peaks, with freight drones crossing the sky.' },
  { id: 'zone/skyline-from-town', hour: 17.2, title: 'The skyline from town',
    where: 'Brasswick’s eastern wall walk at (7, -25), reached by the service stair from the north wall.',
    why: 'Sky traffic, the freighter lanes and far landmarks make the zone feel part of a bigger world (src/world/vista/, AAA-PLAN phase 7).',
    async setup(M, { G, g }) { await MS.vista(G, g, 7,-25, 104,-6, { y:13.06,pitch:0.0,zoom:1.07 }); }, what: 'From the wall walk near sunset: the winding wheel, the stacks and a natural arch stand in front of pink rock, and drones carry crates over them. The parapet hides the ground below.' },

  // the six bands
  { id: 'zone/crate-fields', hour: 10.5, title: 'Band 1: the Crate Fields (L1-3)',
    where: 'Just east of the Blast Wall, hero at (30, 6) looking east toward the Great Stack (91, -8).',
    why: 'The first band: open meadow, crate stacks and Crate Mites, soft and readable for a level 1 hero (ZONE-DESCRIPTION.md, The east).',
    async setup(M, { G, g }) { await MS.vista(G, g, 34, 5, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The haul road curves past Tallyline Post\'s sign and lamp tower toward the winding wheel and the gate at the far end. Long yellow grass grows on the verge and pale cliffs close both sides.' },
  { id: 'zone/crate-fields-fight', use: 'golden:crate-fields-fight', title: 'Band 1: a fight in the Crate Fields',
    where: 'Crate Fields beside Tallyline Post, (80, 0), three Crate Mites; 12:30.',
    why: 'Golden frame 8: grass, robots and the HUD in a fight (docs/AAA-PLAN.md section 3).', what: 'A level 1 fight beside the Great Stack: Rook stands in a Crate Mite\'s red attack ring, with the target\'s bar at the top and the road running on to the Slagworks gate.' },
  { id: 'zone/crate-fields-night', use: 'golden:night-shift-fields', title: 'Band 1 at night: the night shift',
    where: 'Field road at (40, 6) looking east; 23:30. Night-shift robots spawn after dark.',
    why: 'Some enemies only come out at night; night variants are a little tougher and must stay readable (ZONE-DESCRIPTION.md).', what: 'Three night-shift robots, two Crate Mites and a Pallet Jack with pink lamps, close in on Rook at the roadside by Tallyline. The camp\'s fires and strung lamps show behind them.' },
  { id: 'zone/pallet-docks', use: 'golden:pallet-docks', title: 'Band 2: the Pallet Docks (L4-6)',
    where: 'North-east, hero at (46, 184) looking south over the cranes; 11:00.',
    why: 'Hard surfaces and container stacks: the docks band of Pallet Jacks, gated by Big Pallet.', what: 'Dock Crane 1 stands over stacks of red and green containers. Rook is by a pile of strapped cases on the pale flags, with rope posts, barrels and a loose pallet round the yard.' },
  { id: 'zone/pallet-docks-night', hour: 22.5, title: 'Band 2 at night',
    where: 'Pallet Docks at (70, 150) looking north-east; 22:30.',
    why: 'Floodlights and lamp heads carry the docks at night (docs/LOOK.md, Light).',
    async setup(M, { G, g }) { await MS.vista(G, g, 66, 140, 100, 185, { pitch: 0.06, zoom: 1.3, level: 5 }); }, what: 'The docks at 22:30 in blue moonlight: cliffs, cranes and the Plumb Heights gate read clearly, with one lamp over the timber loading bench in front of Rook.' },
  { id: 'zone/plumb-heights', use: 'golden:plumb-heights-vista', title: 'Band 3: Plumb Heights (L7-9)',
    where: 'High ground around the plumb tower (206, 174); 16:00.',
    why: 'Height and depth: the band with long views and Plumb Drones, gated by Plumb Line Prime.', what: 'A timber tripod holds a brass plumb bob over its dial. Behind it survey masts and banded red sandstone rise out of ochre ground.' },
  { id: 'zone/slagworks', hour: 13, title: 'Band 4: the Slagworks (L10-12) by day',
    where: 'Inside the service gate, hero at (140, 8) looking east over the slag floor.',
    why: 'Heat and industry: Welder Units on slag ground where Burn is stronger (docs/COMBAT.md, statuses).',
    async setup(M, { G, g }) { await MS.vista(G, g, 141, 5, 175, -4, { pitch: 0.05, zoom: 1.3, level: 11 }); }, what: 'A ladle pours beside the brick furnace while Rook stands on the edge of the haul road. Lamps and small fires run along the works to dark, hazy cliffs.' },
  { id: 'zone/slagworks-dusk', use: 'golden:slagworks-dusk', title: 'Band 4: the Slagworks at dusk',
    where: 'Hero at (146, -3) looking east; 18:18.',
    why: 'Golden frame 12: emissive slag, furnace glow and heat haze against the evening.', what: 'Evening on the freight road: the pouring channel and the furnace mouths glow against the brick, and the East Road gate stands at the far end. In the wide frames a violet light sits by the left kerb.' },
  { id: 'zone/rivet-row', use: 'golden:rivet-row', title: 'Band 5: Rivet Row (L13-15)',
    where: 'South-east, hero at (174, -144) looking north-east; 14:00.',
    why: 'Industrial detail at street scale: gantries and riveted plate, the Riveters\' band, gated by Old Reliable.', what: 'Frame Line 2\'s iron gantry stands over a rail siding with a flat wagon on it. Stacked plate, strapped crates and rolls lie on patched paving in front of the quarried cliff.' },
  { id: 'zone/arc-field', use: 'golden:arc-field', title: 'Band 6: the Arc Field (L16-18)',
    where: 'South, hero at (80, -178) looking west; 13:00.',
    why: 'The last band: coils and arcs of energy, Arc Sentries, Foreman Unit 7 at its gate.', what: 'The Great Coil rises over the cable trench with ribbed insulator columns on both sides. The red Crate Titan sign shows to its left, in front of the zone\'s outer wall.' },
  { id: 'zone/arc-field-storm', use: 'golden:arc-field', hour: 19.5, weather: 'storm', title: 'Band 6 in a storm',
    where: 'Arc Field, hero at (80, -178) looking west, Storm Hour.',
    why: 'Shock chains further in rain and storm (docs/COMBAT.md), and the coils read best against a dark sky.',
    what: 'The same spot in a storm: the coil\'s lit bands, the lamps and the red Crate Titan sign all reflect in the flooded yard while the wind takes Rook\'s cape.' },
  { id: 'zone/storm-beacon', use: 'golden:storm-beacon', title: 'Storm Hour at a beacon',
    where: 'Beacon 1 on the northern causeway (-11, 146), one beacon lit; 19:24, storm.',
    why: 'Golden frame 17: the storm quest lights four beacons across the zone to end it.', what: 'The lit beacon tower throws its rays through the storm above the causeway, and its light runs down the wet cobbles past Rook.' },

  // the six field outposts (src/data/outposts.ts)
  { id: 'zone/outpost-tallyline', hour: 11, title: 'Outpost, band 1: Tallyline Post',
    where: '(64, -14), Crate Fields. Giver Tally Brock, vendor Dobbs.',
    why: 'A semaphore and a lantern mark the place where rookies pick up work and unlock the dispatch post.',
    async setup(M, { G, g }) { await MS.camp(G, g, 64, -14, 0.28, { level: 2 }); }, what: 'Tallyline\'s lamp tower, with its two signal arms and orange pennant, stands behind Rook over the camp\'s sign and stall. The town wall runs off to the left.' },
  { id: 'zone/outpost-berth-nine', hour: 11, title: 'Outpost, band 2: Berth Nine',
    where: '(76, 101), Pallet Docks. Giver Marlo Venn, vendor Jessa Pike.',
    why: 'The dispatch post and the gear at ground level identify the work done in this camp.',
    async setup(M, { G, g }) { await MS.camp(G, g, 76, 101, -1.18, { level: 5 }); }, what: 'Berth Nine\'s lamp tower stands against the pale docks cliff, with the camp\'s name board, the yellow supply stall and the Drowned Locks sign beside it. The Crate Fields gate is at the left of the wide frames.' },
  { id: 'zone/outpost-benchmark', hour: 15, title: 'Outpost, band 3: Benchmark Camp',
    where: '(172, 132), Plumb Heights. Giver Ilse Marrow, vendor Fennick.',
    why: 'The dispatch post and the gear at ground level identify the work done in this camp.',
    async setup(M, { G, g }) { await MS.vista(G, g, 160, 145, 172, 132, { pitch: 0.1, zoom: 1.4, off: 0.2, level: 8 }); }, what: 'Benchmark\'s survey tower, ringed in brass and timber, stands over canvas stores and a stone pedestal, with red sandstone and the Slagworks chimneys behind.' },
  { id: 'zone/outpost-cinder-gate', hour: 19.2, title: 'Outpost, band 4: Cinder Gate at dusk',
    where: '(198, -17), Slagworks. Giver Okoro Hale, vendor Cass Ember.',
    why: 'The warm signal lamp and hearth guide the return along the wet slag road at dusk.',
    async setup(M, { G, g }) { await MS.camp(G, g, 198, -17, 0.36, { level: 11 }); }, what: 'Cinder Gate after sunset: the lamp tower with its purple pennant, the camp sign, an ore wagon and the QUENCH tank, with orange furnace light along the ground.' },
  { id: 'zone/outpost-linemans-rest', hour: 12, title: 'Outpost, band 5: Lineman\'s Rest',
    where: '(186, -166), Rivet Row. Giver Pell Quarry, vendor Old Tamsy.',
    why: 'The dispatch post and the gear at ground level identify the work done in this camp.',
    async setup(M, { G, g }) { await MS.camp(G, g, 186, -166, -1.21, { level: 14 }); }, what: 'The camp\'s lamp tower and blue-striped supply stall stand in front of the columned quarry face. A scaffold holds a tall sheet of plate at the left.' },
  { id: 'zone/outpost-last-light', hour: 22.5, title: 'Outpost, band 6: Last Light at night',
    where: '(22, -100), Arc Field. Giver Sorrel Vey, vendor Wick.',
    why: 'The signal lantern marks the safe camp among the power lines after dark.',
    async setup(M, { G, g }) { await MS.camp(G, g, 22, -100, 2.0, { d: 14, pitch: -0.24, off: 0.13, level: 17 }); }, what: 'Last Light at night: the lamp tower with its hanging insulators, a lantern at its foot, and the zone\'s outer wall running off under the stars.' },

  // the west
  { id: 'zone/west-range', hour: 10, title: 'The west: the weapon range',
    where: '(-69, -90), north-west of town. Practice dummies and long lanes; Target Rush at (-84, -75).',
    why: 'Somewhere safe to learn every weapon (ZONE-DESCRIPTION.md, The west; src/world/west/range.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -63.5, -83, -75, -100, { pitch: 0.12, zoom: 1.3 }); }, what: 'The weapon range from the back of the lanes: round targets and dummies, sandbags, a red water tower and autumn trees under the grey quarry face.' },
  { id: 'zone/west-riding-course', use: 'golden:riding-course', title: 'The west: the riding course, on horseback',
    where: 'Riding course (-125, 82), loaner horse from the stable; 16:30.',
    why: 'Golden frame 19: rings, jumps and a lap timer for the horse (src/world/west/riding.ts).', what: 'Rook rides the loaner horse at the first brass hoop, past the start bell, with the lap time at the top. More hoops follow the rail along the lakeside.' },
  { id: 'zone/west-physics-yard', hour: 11, title: 'The west: the physics yard',
    where: '(-145, -100). Pressure plates, crates, see-saws, a ball run; lever at (-125, -117).',
    why: 'A toy box for the physics engine (Rapier): plates open a gate, crates tumble (src/world/west/physics.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -128, -92, -150, -104, { pitch: 0.18, zoom: 1.3,
      // the yard's sign stood beside the camera and filled a quarter of a wide frame: step past it
      l: { at: [-134, -95.3] }, d: { at: [-134, -95.3] } }); }, what: 'Crates, a brass-banded ball and a great gear plate lie on the marked iron floor in front of the Lock-up, with the ball run on its trestle at the right.' },
  { id: 'zone/west-zipline', use: 'golden:zipline-into-town', title: 'The west: the long zipline into town',
    where: 'From the tower at (-52, 30 m up, -159) down into Brasswick; 16:30.',
    why: 'Golden frame 20: speed and a composed view of the town on the way in.', what: 'Rook hangs from the pulley above the Range Gate, dropping toward the town. The gate and the roofs ahead stay sharp while the near ground blurs with speed.' },
  { id: 'zone/west-climb-yard', hour: 14, title: 'The west: the climb yard',
    where: '(-204, -62): scramble wall, ladders, rope bridges; the summit ledge at (-230, -76).',
    why: 'Vertical play in the peaceful half (src/world/west/climb.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -188, -54.6, -212, -68, { pitch: 0.16, zoom: 1.3 }); }, what: 'The Climb Yard\'s stone arch and the Summit Climb board, which gives the route: wall, bridge, ladder, ring the summit bell. A brass cog, one of the collectables, hangs in the arch.' },
  { id: 'zone/west-rock-lookout', use: 'golden:rock-lookout',
    // the point of the bench's slow pan where the wide lenses best clear the tree beside the deck
    async setup(M, { G, g }) { if (G.v !== 'p') { g.cameraRig.cineT = 12; await G.frames(4); } }, title: 'The west: the Rock lookout',
    where: 'The bench on the Rock (-179, 39 m up, -199), with its vista camera; 15:30.',
    why: 'Golden frame 18: the zone\'s big vista, earned by a climb.', what: 'The view from the bench on the Rock, with the HUD away: the grapple masts and the red water tower below, the long wall and Brasswick\'s roofs behind it, and the combat half in the haze. A tree by the deck still fills the bottom right corner of the wide frames.' },
  { id: 'zone/west-hover-park', hour: 15, title: 'The west: the hoverboard park',
    where: '(-67, 187), south-west of town; the board rack is at (-40, 159).',
    why: 'Kickers, a halfpipe, rails and a bowl for the hoverboard (src/world/west/hover.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -50, 190, -70, 188, { pitch: 0.3, zoom: 1.6 }); }, what: 'The hoverboard park: the Board Club ring painted on worn concrete, a brass rail, plate ramps and quarter pipes, with a bottle kiln and an open shed behind.' },
  { id: 'zone/west-movers-run', hour: 13, title: 'The west: the movers run',
    where: '(-70, 96): moving platforms, lifts and conveyors.',
    why: 'A timed platform course (src/world/west/moversrun.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -70, 80, -70, 100, { pitch: 0.3, zoom: 1.6 }); }, what: 'The Movers Run board at the edge of the vat: "Timed run over the vat. Fall in, try again". The course\'s platforms and frames stand over the coolant behind it.' },

  // rebuilt in V4: the cliffs, one still a band
  { id: 'zone/cliff-crate-fields', hour: 10, title: 'Band 1: the cliff over the Crate Fields',
    where: 'Crate Fields, hero at (89, 53) looking to the wall at (103, 80).',
    why: 'Every rock face of the combat half was rebuilt in bedded, jointed strata, each band in its own stone (src/world/strata.ts, src/world/escarpment.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, 89, 53, 103, 80, { pitch: 0.05, zoom: 1.3 }); }, what: 'Rook looks across the long grass to the grey rock that closes the field, with pines growing on its ledges. A mite nest, a pit ringed with broken planks, is behind.' },
  { id: 'zone/cliff-pallet-docks', hour: 15, title: 'Band 2: the cliff behind the Pallet Docks',
    where: 'Pallet Docks, hero at (95, 115) looking to the wall at (112, 96).',
    why: 'As above: the docks cut into the same escarpment from its north side.',
    async setup(M, { G, g }) { await MS.vista(G, g, 95, 115, 112, 96, { pitch: 0.0, zoom: 1.25, level: 5 }); }, what: 'The pale docks cliff, folded and streaked, with rock bolts and straps holding the face. The Drowned Locks culvert is cut into it at the left of the wide frames.' },
  { id: 'zone/cliff-plumb-heights', hour: 10, title: 'Band 3: the cliff at Plumb Heights and the High Workings hoist',
    where: 'Hero at (146, 100) looking to the wall at (123, 90).',
    why: 'As above: the survey band stands in red sandstone.',
    async setup(M, { G, g }) { await MS.vista(G, g, 146, 100, 123, 90, { pitch: 0.01, zoom: 1.3, level: 8 }); }, what: 'The warm rock of band 3, with the High Workings\' hoist frame set into it: brass plumb weights, gear wheels, stacked crates and the dungeon\'s sign.' },
  { id: 'zone/cliff-slagworks', hour: 14, title: 'Band 4: the cliff over the Slagworks',
    where: 'Hero at (151, 54) looking to the wall at (143, 80).',
    why: 'As above: the furnace band stands in dark, sooted stone.',
    async setup(M, { G, g }) { await MS.vista(G, g, 151, 54, 143, 80, { pitch: 0.03, zoom: 1.3, level: 11 }); }, what: 'Glowing cracks run down the dark cliff at the back of the Slagworks, over cinder ground, slag boulders and stacks of hot brick.' },
  { id: 'zone/cliff-rivet-row', hour: 14, title: 'Band 5: the cliff at Rivet Row',
    where: 'Hero at (210, -106) looking to the wall at (216, -80).',
    why: 'As above: a quarried face with the marks of the work.',
    async setup(M, { G, g }) { await MS.vista(G, g, 210, -106, 217, -80, { pitch: 0.04, zoom: 1.3, level: 14 }); }, what: 'The quarried grey face behind Rivet Row, with iron straps hung on it and two old machine tools on the gravel at its foot.' },
  { id: 'zone/cliff-arc-field', hour: 13, title: 'Band 6: the cliff at the Arc Field',
    where: 'Hero at (82, -108) looking to the wall at (96, -80).',
    why: 'As above: grey stone behind the power lines.',
    async setup(M, { G, g }) { await MS.vista(G, g, 82, -108, 96, -80, { pitch: 0.03, zoom: 1.3, level: 17 }); }, what: 'A branching blue vein of charge lights the dark cliff at the edge of the Arc Field, above insulators and a striped control desk.' },

  // interiors and set pieces
  { id: 'zone/locks-outfall', hour: 13, title: 'The Drowned Locks: the way in, Culvert Nine',
    where: 'Pallet Docks, the culvert mouth at (97, 95.6), under the cliff.',
    why: 'A small dungeon for the docks band, reached through a gate wound open by hand (src/world/locks.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, 95, 108, 97.5, 95.6, { pitch: 0.06, zoom: 1.2, level: 5 }); }, what: 'The way into the Drowned Locks, the second dungeon of the zone: Culvert 9\'s concrete front, its lit turbine fan and the sluice gate, with the name board and levels at the left.' },
  { id: 'zone/locks-lock-room', hour: 12, title: 'The Drowned Locks: the lock',
    where: 'First room, on the quay at (64, -60, 106).',
    why: 'A working canal lock as a puzzle: paddles and gates raise a pontoon to the upper canal (src/world/locks.ts).',
    async setup(M, { G, g }) { await MS.inside(G, g, 'locks', { dl_in: 1, dl_stage: 0 }, { level: 5, at: [64, -60, 108], look: [72, 135], pitch: 0.08, zoom: 1.3 }); }, what: 'The first room: ankle-deep water in front of the Lock 9 gate, lit by its turbine fan, with wet steps up to the wheel and a water gauge on the wall.' },
  { id: 'zone/locks-bilge', hour: 12, title: 'The Drowned Locks: the bilge',
    where: 'Second room, on the grating at (88, -56.6, 126).',
    why: 'A fight over live water: the current runs through the flooded floor in pulses, for the robots and the player alike.',
    async setup(M, { G, g }) { await MS.inside(G, g, 'locks', { dl_in: 1, dl_stage: 1 }, { level: 5, at: [88, -56.5, 128], look: [101, 148], pitch: 0.12, zoom: 1.3, secs: 4 }); }, what: 'The second room, waist-deep: iron rafts to stand on, two turbine fans round the Live Water switchboard, and robots waiting for the current to be turned on them. The way on is marked Graving Dock.' },
  { id: 'zone/locks-graving-dock', hour: 12, title: 'The Drowned Locks: Old Barnacle in the graving dock',
    where: 'Third room, the dock floor at (98, -56.6, 178); level 6 boss.',
    why: 'It breaches out of the flooded end; only a landing on dry stone turns it on its back and opens the shell.',
    async setup(M, { G, g }) {
      await MS.inside(G, g, 'locks', { dl_in: 1, dl_stage: 2 }, { level: 6, at: [98, -56.5, 178], look: [98, 200] });
      const L = g.locks; if (L.stage !== 'boss') L.startBoss();
      await G.until(() => L.boss && L.mode === 'land', 600);
      g.player.teleport(98, -56.5, 179, 0); g.player.invuln = 600; g.combat.target = L.boss;
      L.to.set(L.boss.pos.x, L.boss.pos.y, L.boss.pos.z);
      L.landBoss(false); G.camTrack(L.boss, 0.12, 1.15, 0.25); await G.secs(0.9); G.quiet();
    }, what: 'Old Barnacle, the level 6 boss, sits broken on the drained dock floor in front of the gate marked 9. The bar says Stranded, strike now: it has come down on dry stone.' },
  { id: 'zone/workings-winding-room', hour: 12, title: 'The High Workings: the winding room',
    where: 'First room, at (128, 150, 97), over the quarry behind Benchmark Camp.',
    why: 'A second small dungeon, for Plumb Heights: a jib crane, four blocks and a cage that rises only for the right weight (src/world/workings.ts).',
    async setup(M, { G, g }) { await MS.inside(G, g, 'workings', { hw_in: 1, hw_stage: 0 }, { level: 8, at: [128, 150, 91], look: [127, 76], pitch: 0.12, zoom: 1.2 }); }, what: 'The first room of the High Workings: a timber hall with tall windows, the winding shaft in the middle, and marked ballast blocks of two, four and five tonnes to load on the hoist.' },
  { id: 'zone/workings-benches', hour: 12, title: 'The High Workings: the benches',
    where: 'Second room, from the gallery at (128, 157, 72).',
    why: 'A climb up quarry benches round a pit, with robots on each ledge.',
    async setup(M, { G, g }) { await MS.inside(G, g, 'workings', { hw_in: 1, hw_stage: 1, hw_cage: 34 }, { level: 8, at: [128, 157, 72.5], look: [128, 45], pitch: 0.05, zoom: 1.3 }); }, what: 'The quarry cut behind the winding room: numbered rock benches climb one above the other to the lit door of the crown.' },
  { id: 'zone/workings-crown', hour: 12, title: 'The High Workings: the Counterweight in the crown',
    where: 'Third room, at (128, 167.5, 27); level 9 boss.',
    why: 'The hoisted load follows the player; dropping it on the boss cracks its plating.',
    async setup(M, { G, g }) {
      await MS.inside(G, g, 'workings', { hw_in: 1, hw_stage: 2, hw_cage: 34 }, { level: 9, at: [128, 167.5, 27], look: [128, 10] });
      const W = g.workings; if (W.stage !== 'boss') W.startBoss();
      g.player.teleport(128, 167.5, 25, MPI); g.player.invuln = 600; g.combat.target = W.boss;
      G.camTrack(W.boss, 0.1, 1.2, 0.3);
      // the boss drives straight at the hero: hold the frame while it is still coming
      const gap = () => Math.hypot(W.boss.pos.x - g.player.pos.x, W.boss.pos.z - g.player.pos.z);
      await G.secs(0.4); await G.until(() => gap() < 9.5, 240); await G.frames(1); G.quiet();
    }, what: 'The Counterweight, the level 9 boss, lines up a charge at Rook down a red lane in the crown hall. The pale ring on the floor marks where the hoisted load will drop, which is what cracks its shield.' },
  { id: 'zone/vault-portal', hour: 12, title: 'The Training Vault portal',
    where: 'Slagworks edge, portal at (215, 8).',
    why: 'The mini dungeon sits physically inside the zone cube, underground, reached by a portal (ZONE-DESCRIPTION.md, Shape).',
    async setup(M, { G, g }) { await MS.vista(G, g, 205, 4.8, 215, 8, { pitch: 0.04, zoom: 1.0, level: 12 }); }, what: 'The Training Vault\'s stone lift house on the edge of the Slagworks, its doors shut and lamps lit, beside the East Road gate.' },
  { id: 'zone/vault-plates', hour: 12, title: 'The Training Vault: the plate room',
    where: 'First room, underground at (200, -70, 66).',
    why: 'The vault opens with a logic room before its first fight (src/world/vault.ts).',
    async setup(M, { G, g }) { await MS.inside(G, g, 'vault', {}, { level: 12, at: [200, -70, 66], look: [200, 46], pitch: 0.1, zoom: 1.25 }); }, what: 'The passage into Chamber 1, Logic: red carpet, lamps and sealed crates, with the light puzzle waiting in the blue room beyond. The marker says what to do: repeat the lights.' },
  { id: 'zone/vault-works', hour: 12, title: 'The Training Vault: the works floor',
    where: 'Second room, underground at (200, -70, 20).',
    why: 'The fight room: three waves on a sealed floor.',
    async setup(M, { G, g }) { await MS.inside(G, g, 'vault', { vault_pass: 1 }, { level: 12, at: [200, -70, 21], look: [200, -4], pitch: 0.1, zoom: 1.25, secs: 4 }); }, what: 'Chamber 2, Combat: the first of three waves of level 12 robots closes on Rook in a red brick hall under a ring of lamps. The door to Chamber 3 is behind them.' },
  { id: 'zone/vault-ascent', hour: 12, title: 'The Training Vault: the ascent',
    where: 'Third room, the climb to the Warden\'s gallery.',
    why: 'Shuttles and ledges carry the player up to the hall; an express lift opens once the gallery is reached.',
    async setup(M, { G, g }) { await MS.inside(G, g, 'vault', { vault_pass: 2 }, { level: 12, at: [200, -70, -21], look: [200, -40], pitch: 0.02, zoom: 1.2 }); }, what: 'Chamber 3, Ascent: iron ledges climb the walls of a tall green shaft round a lit turbine fan. The first steps are at the left.' },
  { id: 'zone/vault-warden-hall', use: 'golden:vault-warden', title: 'The Training Vault: the Warden\'s hall',
    where: 'Fourth room of the vault, underground at (200, -54, -60).',
    why: 'Golden frame 21: interior light; the vault is a puzzle, a fight, a climb and the Vault Warden (src/world/vault.ts).', what: 'Rook strikes at the Vault Warden inside its red charge lane. The hall is lit by amber doors and a half-round window under the word CERTIFICATION.' },
  { id: 'zone/gauntlet', hour: 13, title: 'The gauntlet courts',
    where: 'Inside Court I, just through the south door. The start console is at (88, -203).',
    why: 'Wave survival in three sealed courts, five waves, an elite in the middle waves (ZONE-DESCRIPTION.md, The east).',
    async setup(M, { G, g }) { await MS.vista(G, g, 88, -196.3, 87, -214, { pitch: -0.12, zoom: 1.08, level: 18, y: 0.83 }); }, what: 'Court I of the gauntlet: a paved ring in front of an arcaded wall with dark banners and the court\'s name, and the quarry cliffs above.' },
  { id: 'zone/gauntlet-wave', use: 'golden:gauntlet-wave', title: 'The gauntlet, mid-wave',
    where: 'Court A, a wave running; 13:00.',
    why: 'Golden frame 22: crowd combat.', what: 'Wave 1 of 5 in Court I: Rook swings in the middle of Crate Mites and two Pallet Jacks on the ringed flagstones, with nine left to break.' },
  { id: 'zone/titan-door', hour: 16, title: 'The boss portal to the Crate Titan',
    where: 'Arc Field: the Titan yard at (24, -118), its freight lift against the inner wall at (21, -116). The yard\'s door opens after the first gauntlet clear.',
    why: 'A raid door: the arena is hidden, reached through this portal (ZONE-DESCRIPTION.md).',
    async setup(M, { G, g }) { G.level(20); g.state.setFlag('gauntlet_clear'); g.state.setFlag('shift_road'); await MS.vista(G, g, 26.9, -118.1, 21.3, -115.7, { pitch: -0.08, zoom: 1.12 }); }, what: 'Rook in front of the Titan Works freight lift: the sign, two lanterns and the lift\'s timber doors, with stacked crates against the yard wall.' },
  { id: 'zone/titan-arena', use: 'golden:crate-titan-phase2', title: 'The Crate Titan\'s arena',
    where: 'The arena interior at (80, -179, -120), phase 2 of the fight.',
    why: 'Phase two strips the chest shutters from the Titan and exposes the working firebox.', what: 'The Crate Titan stands at the end of the iron runway between its two pylons, and its red warning covers the floor at Rook\'s feet. The bar gives the phase and the job: power the jack.' },
  { id: 'zone/map', use: 'pn:map', title: 'The zone map',
    where: 'Menu tray, Map (or M on a desktop). A bottom sheet on an upright phone; a window in landscape and on a desktop.',
    why: 'The whole zone at a glance: bands with their levels, gates, camps, courses (src/ui/map.ts; docs/HUD.md, Panels).', what: 'The Freight Atlas on its zone page: the land drawn as a printed sheet, each band in its own colour, with the tracked job, the way there and buttons for the legend and travel. The desktop view lists every district with its levels.' },

  { id: 'zone/map-world', use: 'pn:map', title: 'The world map',
    where: 'Map, the World tab.',
    why: 'The zone is one stop on a freight network: the world view says where it sits (src/ui/panels/freight.ts).',
    async setup(M, { G, g }) {
      const t = document.querySelector('.pn [data-v="world"]'); if (!t) throw new Error('no World tab');
      t.click(); await G.secs(0.8); window.HM_AFTER = null;
    }, what: 'The atlas on its world page: Brasswick on the coast of the Copper Sea, with roads to Greyhaven, White Pass and Eastwatch. The ledger says what freight each sends; the three towns are on paper only.' },

  // ================================================================ hud
  { id: 'hud/exploring', use: 'hm:town-idle', views: ['p', 'l', 'd'], title: 'Exploring',
    where: 'Brasswick plaza, level 3, first quest tracked, a Talk prompt up.',
    why: 'Out of a fight the HUD is nearly empty: health, the quest line, minimap, menu glyph, and the thumb cluster at rest (docs/HUD.md, Principles 5-7).', what: 'In Brasswick with nothing to fight: the bars, minimap, tracked job and thumb cluster sit at the edges and the town has the rest. The job is behind Rook, so the marker says so and Route lights up.' },
  { id: 'hud/fighting', use: 'hm:fight-target', views: ['p', 'l', 'd'], title: 'Fighting',
    where: 'Crate Fields (40, 6), level 6, a Crate Mite targeted, a skill just used.',
    why: 'In a fight the quest line goes, the target frame with its stagger meter comes, and only the moves a thumb needs are drawn (docs/HUD.md, Layouts).', what: 'A Broken Crate Mite with damage numbers flying, a Pallet Jack beside it, the target\'s bar at the top and the action cluster in the corner. On a desktop the buttons become a key-hinted bar along the bottom.' },
  { id: 'hud/boss-clock', use: 'hm:boss-clock', views: ['p', 'l', 'd'], title: 'A boss on a clock',
    where: 'Foreman Unit 7 staged in the Crate Fields, with its deadline running.',
    async setup(M, { G, g }) {
      const foreman = g.mobs.list.find((m) => m.kind === 'foreman');
      if (foreman) { G.camTrack(foreman, 0.12, 1.02, 0.10); await G.frames(12); }
    },
    why: 'Elites and bosses put their phase, state chip and the answer under the boss bar, so the mechanic reads with the sound off (docs/HUD.md, Elites and bosses on the frame).', what: 'Foreman Unit 7 comes on while its Deadline bar counts down: 10 seconds left. The timer and the instruction, break it before the whistle, sit under the boss\'s health.' },
  { id: 'hud/elite-shield', use: 'hm:elite-shield', title: 'A gate elite in its shell',
    where: 'Gatecrasher staged in the Crate Fields with its larvae out.',
    why: 'The state chip and a one-line answer sit under the target frame; the elite\'s introduction runs in the notice lane (docs/HUD.md).', what: 'Gatecrasher behind its shield facets with its larvae out. The card at the top names the state, three larvae, and the answer in full; Attack itself says Hold, because a held swing sweeps them.' },
  { id: 'hud/shooter-hip', use: 'hm:shooter-rifle', views: ['p', 'l', 'd'], title: 'Shooter stance, from the hip',
    where: 'Rifle in hand in the Crate Fields, robots ahead.',
    // a ranged weapon now goes first person, and the borrowed fight's mite ran into the lens: stage the
    // two robots out in front, unaggroed, with the Pallet Jack targeted
    async setup(M, { G, g }) {
      G.clearMobs();
      const a = MPI / 2 + 0.3;
      const pallet = G.spawn('pallet', 40 + Math.sin(a) * 9, 6 + Math.cos(a) * 9, { level: 3 });
      G.spawn('mite', 40 + Math.sin(a - 0.3) * 12, 6 + Math.cos(a - 0.3) * 12, { level: 2 });
      await G.settleMobs();
      g.combat.target = pallet; g.player.invuln = 60;
      await G.secs(0.6); G.quiet();
    },
    why: 'A ranged weapon swaps the cluster: fire takes attack\'s seat, aim the inner arc, reload beside fire (docs/HUD.md, Shooter stance; docs/COMBAT.md, Shooter stance).', what: 'A Rivet Rifle from the hip at a Pallet Jack that is lining up a charge: the round count sits by the crosshair, with fire in the attack seat, aim beside it and the rifle\'s skills round it.' },
  { id: 'hud/shooter-aimed', hour: 12.5, views: ['p', 'l', 'd'], title: 'Shooter stance, aimed down sights',
    where: 'Pallet Docks. Equip a Rivet Rifle, fire two rounds and aim down sights.',
    async setup(M, { G, g }) { await MS.scopeMachine(G, g, true); },
    why: 'Aiming down sights always goes to first person, from either view (owner\'s ruling, docs/AAA-PLAN.md section 2).', what: 'The Rivet Rifle\'s scope on a Pallet Jack\'s eye, which is marked as the weak spot. The target\'s bar stays above the scope, and a second fire button waits under the left thumb on a phone.' },
  { id: 'hud/first-person', hour: 12.5, title: 'First person, sword drawn',
    where: 'Crate Fields (40, 24), a Pallet Jack ahead. Settings, Camera, View, or the V key.',
    why: 'The whole game plays in first person too: the hero\'s own body, hands and weapon in view (docs/FIRST-PERSON.md).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 6, 'shop_blade');
      const pallet = await MS.duel(G, g, 'pallet', { dist: 4.6 }); pallet.update = () => {};
      g.view.apply('first', true); g.state.d.settings.view = 'first';
      G.camBehind(pallet.pos.x, pallet.pos.z, 0.1, 1); G.camFree(); await G.secs(0.8);
      await G.tap('attack', 3); await G.secs(0.22); G.quiet();
    }, what: 'A sword blow in first person: the blade crosses the frame into a Pallet Jack at arm\'s length, with the hit\'s number over it. The HUD does not change with the view.' },
  { id: 'hud/mounted', use: 'golden:riding-course', title: 'Riding',
    where: 'On the loaner horse at the riding course (-125, 82), lap timer running.',
    why: 'Riding is its own HUD context: no fight buttons, a dismount, the sprint (docs/HUD.md, Principle 6).', what: 'On the horse the thumb cluster shrinks to dismount and jump. The lap timer and the count of hoops sit at the top.' },
  { id: 'hud/quick-wheel', use: 'hm:wheel-open', views: ['p', 'l'],
    single: 'The quick wheel is a touch control, opened from the weapon chip; a desktop has hotbar keys and the micro menu instead (docs/HUD.md).',
    title: 'The quick wheel',
    where: 'Long-press the weapon chip.',
    why: 'Rare actions live in one wheel: kit, mount, emote, chat, the view toggle (docs/HUD.md, Principle 5).', what: 'The quick wheel open under the right thumb: the second weapon (Trainer Bow), Holster, Emote, Chat and First person as labelled round buttons on an arc.' },
  { id: 'hud/menu-tray', use: 'hm:tray-open', views: ['p', 'l', 'd'], title: 'The menu tray',
    where: 'Tap the menu glyph (top right on a phone; the micro menu on a desktop).',
    why: 'Five panels behind one glyph instead of five buttons on screen (docs/HUD.md, Panels).', what: 'The menu tray from the top right: Pack, Quests, Map, Character, Tally and Settings, with the hour, the place, the scrip, the level and the XP. A desktop needs no tray: the same buttons sit at the bottom right with their keys.' },
  { id: 'hud/peak-cluster', use: 'hm:hurt-overdrive', title: 'The cluster at its peak',
    where: 'Level 12 melee, hurt with kits left and Overdrive full.',
    why: 'The action budget\'s worst case: seven buttons, Overdrive on its own seat with a gold pulse (docs/HUD.md, Principle 1).', what: 'Everything lit at once: three skills, Overdrive full, a kit pulsing because Rook is hurt, and a Crate Mite underfoot inside its red ring.' },
  { id: 'hud/level-1', use: 'hm:level1-locked', title: 'Level 1: what is locked is not drawn',
    where: 'A fresh level 1 hero in the Crate Fields.',
    why: 'No padlocks: the third skill and Overdrive take no space until they open (docs/HUD.md, Principle 4).', what: 'Level 1 on the haul road: sword, two skills, roll, jump and kits. The third skill and Overdrive are not drawn, locked or otherwise; they appear when they are earned.' },
  { id: 'hud/busy-fight', use: 'hm:busy-fight',
    // the Pallet Jack runs in between Rook and the lens: come round to the side of it
    async setup(M, { G, g }) {
      const m = g.mobs.list.find((x) => x.kind === 'pallet'); if (m) { G.camTrack(m, 0.2, G.v === 'p' ? 1.6 : 1.25, G.v === 'p' ? 0.45 : 0.9); await G.frames(G.v === 'p' ? 3 : 10); }
    }, title: 'A busy fight',
    where: 'A level, a zone name, a streak and a tip raised at once.',
    why: 'The notice lane shows one thing at a time and the feed two, so a busy moment never stacks text over the fight (src/ui/notices.ts).', what: 'A Crate Mite and a Pallet Jack at once, with a first-fight tip under the target\'s bar and the streak counter by the health. The tip explains the red shapes, and Roll lights to answer them.' },
  { id: 'hud/lefty', use: 'hm:lefty-fight', views: ['p', 'l'], title: 'Left-handed',
    single: 'Left-handed controls are a touch setting (Settings, Touch): a desktop has keys and a mouse, with no stick or thumb cluster to mirror.',
    where: 'Settings, Controls, Left-handed.',
    why: 'Every slot mirrors; the stick and the cluster trade corners (docs/HUD.md, Left-handed).', what: 'The left-handed layout: the action cluster under the left thumb, the stick at the right, and the minimap and menu swapped to match, in a fight with a Crate Mite and a Pallet Jack.' },
  { id: 'hud/bag', use: 'pn:bag-items', views: ['p', 'l', 'd'], title: 'Panel: the pack',
    where: 'Menu tray, Pack (I on a desktop).',
    why: 'One frame for every screen: a bottom sheet on an upright phone, a window on its side and on a desktop (docs/HUD.md, Panels).', what: 'The pack on its Items tab: 8 of 16 slots, the Repair Kit selected with what it does, what it sells for, and Use and Sell. A sheet on an upright phone, a window on the others.' },
  { id: 'hud/pack-preview', use: 'pn:bag-gear', title: 'Panel: Rook in the pack\'s preview',
    where: 'Pack, Wear.', why: 'Gear and keepsakes show on a live figure before they are put on (src/ui/panels/wardrobe.ts).',
    async setup(M, { G, g }) {
      for (const k of ['gatecrasher', 'big_pallet', 'plumb_prime']) g.state.setFlag('wear_' + k);
      g.panels.close(true); await G.secs(0.3);
      g.panels.open('bag', { tab: 'wear' }); await G.secs(1.2);
    }, what: 'The Wear tab: a keepsake won from a gate elite, the Brood Shell\'s feelers, shown on Rook before it is put on. Three of the six are owned, and the figure turns with a drag.' },
  { id: 'hud/bag-gear', use: 'pn:bag-gear', title: 'Panel: weapons compared',
    where: 'Pack, a weapon selected.', why: 'A weapon is compared against the one in hand before it is equipped, on a live figure of the hero.', what: 'The Gear tab: Rook stands in the weapon and plate they own, beside the five weapons. The Bandsaw Saber in hand shows its power, its trait and its skills, with buttons for the two slots.' },
  { id: 'hud/character', use: 'pn:char-overview', views: ['p', 'l', 'd'], title: 'Panel: character',
    where: 'Menu tray, Character (P on a desktop).', why: 'The hero, stats and records.', what: 'The character page: Rook at level 12 as they look in the game, weapon in hand and in slot 2, kits, and each attribute with where it comes from.' },
  { id: 'hud/loadout', use: 'pn:char-loadout', title: 'Panel: loadout',
    where: 'Character, Loadout.', why: 'Two weapons and three skill slots each; skill names live here, not on the buttons (docs/HUD.md, Principle 3).', what: 'The loadout: the Bandsaw Saber with its trait and skills, each with cost and cooldown and put on button 1, 2 or 3. The desktop shows both weapons side by side.' },
  { id: 'hud/perks', use: 'pn:char-perks', title: 'Panel: perks',
    where: 'Character, Perks.', why: 'Perk trees with points from levels, Field Training and the Tally Book (docs/AAA-PLAN.md, Perk points).', what: 'The Perks tab with 11 points to spend: the Vanguard tree, with Learn on the open rows and what each locked row still needs.' },
  { id: 'hud/quests', use: 'pn:quests-active', title: 'Panel: quests',
    where: 'Menu tray, Quests (L on a desktop).', why: 'Active quests, one tracked; the tracked one drives the waypoint.', what: 'The quest log with the first job of the main story tracked, First Day, 1 of 13: follow crate 412 east, stop a guard mite. Below are the reward and Tracking, Map and Abandon.' },
  { id: 'hud/route', hour: 11, title: 'Route: the way, marked on the road',
    where: 'Press Route (N on a desktop) with a job tracked; here under the east gate, on the second job.', why: 'One press turns the camera to the next leg and stamps up to six brass marks along it for four seconds; nothing trails the player the rest of the time (src/systems/route-marks.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(2);
      g.state.d.quests.q_welcome = { state: 'done', prog: [1, 1] }; g.state.setFlag('shift_trail'); g.quests.accept('q_411');
      G.place(10, 1, 1.4); g.cameraRig.snap(MPI, 0.14); await G.secs(1.5); G.quiet();
      // the press itself, then the lens a little higher and to the side, off the line of marks
      g.view.recenter(); await G.secs(1.0);
      G.cam(g.cameraRig.yaw + 0.34, 0.38, 1.3); await G.secs(0.5); G.quiet();
    }, what: 'Rook under the east gate just after pressing Route: brass arrows mark the way out along the haul road, and the marker gives the job and the distance.' },
  { id: 'hud/map-travel', use: 'pn:map-travel', title: 'Panel: fast travel over the map',
    where: 'Map, Travel; or a signal post terminal.', why: 'Signal posts unlock on approach; four lit, three unknown here (docs/AAA-PLAN.md, Fast travel).', what: 'The atlas with the signal posts listed: Brasswick, Tallyline Post, Berth Nine and Cinder Gate can be travelled to; the three not reached yet are unnamed and locked.' },
  { id: 'hud/tally-book', use: 'pn:tally-finds', title: 'Panel: the Tally Book',
    where: 'Menu tray, Tally.', why: 'One log of 154 finds across twelve kinds (the plan named 155), with a clue for each missing entry (docs/AAA-PLAN.md, Collections).', what: 'The Tally Book on its finds tab: 62 of 154 entered, a count for each of the twelve kinds, and the vistas still to find, each with a clue.' },
  { id: 'hud/tally-sets', use: 'pn:tally-sets', title: 'Panel: Tally Book sets',
    where: 'Tally, Sets.', why: '18 sets pay scrip, items, titles, perk points; never XP.', what: 'The sets: 3 of 18 paid, with a bar for each and what it pays, a title, a perk point, scrip or parts.' },
  { id: 'hud/settings', use: 'pn:settings', title: 'Panel: settings',
    where: 'Menu tray, Settings.', why: 'Controls first; camera, aiming, display, sound, comfort and game follow.', what: 'Settings on the first tab. On a phone: left-handed controls, vibration, and how far the stick and buttons travel, with pads to try them on. On a desktop: the ranged layout and the full key list.' },
  { id: 'hud/settings-comfort', use: 'pn:settings-comfort', title: 'Panel: comfort settings',
    where: 'Settings, Comfort.', why: 'Motion, shake, head bob and flashes, for first person especially (docs/FIRST-PERSON.md, Comfort settings).', what: 'The Comfort tab: reduce motion, screen shake, head bob and its amount, and the strength of flashes. Each line says what it changes.' },
  { id: 'hud/shop', use: 'pn:shop', title: 'Panel: the armourer',
    where: 'Armourer Voss, Brasswick (-49, -8).', why: 'Weapons unlocked by level, priced in Scrip, and tried on before they are paid for (ZONE-DESCRIPTION.md, Quests and economy).', what: 'The Armoury: weapons by kind, each with its power, a Try on button, and slots for the ones owned. The Arc Cutter shows its price and the level it waits for.' },
  { id: 'hud/tinker', use: 'pn:tinker', title: 'Panel: the tinker',
    where: 'Pim the Tinker, Brasswick (-47, 8).', why: 'Upgrades, including forge tiers that improve every weapon.', what: 'Pim\'s Workshop: permanent upgrades, with the ones Rook can afford listed first. Each row gives the change before it is bought, for example 43.2 to 49.6 attack.' },
  { id: 'hud/clock-repair', use: 'pn:tinker', title: 'Panel: the tower clock\'s repairs',
    where: 'Pim the Tinker, Brasswick (-47, 8), or the case at the foot of the clock tower.', why: 'The late game\'s scrip has somewhere to go: five parts put the town\'s strike back together (src/data/economy.ts, CLOCK).',
    async setup(M, { G, g }) {
      g.state.setFlag('clock_repair', 2); g.state.d.scrip = 12000; g.state.touch?.();
      await G.secs(0.6); document.querySelector('.clock-work')?.scrollIntoView({ block: 'center' }); await G.secs(0.4);
    }, what: 'The last row at Pim\'s: the Brasswick clock, two of five parts fitted, the next one the fly governor at 9,000 scrip.' },
  { id: 'hud/outpost-stall', use: 'pn:shop-outpost', title: 'Panel: an outpost stall',
    where: 'Any field outpost\'s stall.', why: 'Kits and bolts in the field, under the stall\'s own name.', what: 'Tallyline\'s supply stall: repair kits and shock, blast and piercing bolts, each with a count to buy and a price.' },
  { id: 'hud/contract-board', use: 'pn:board', title: 'Panel: the contract board',
    where: 'Brasswick plaza (-11, -12).', why: 'Kill contracts for each kind, elite and the boss (ZONE-DESCRIPTION.md).', what: 'The Contract Board on its Bounties tab: jobs by camp and by manner, such as ranged kills or staggers, with a bar and the pay. The field record is below on a desktop.' },
  { id: 'hud/trophies', use: 'pn:trophies', title: 'Panel: the trophy wall',
    where: 'Brasswick plaza (-11, 12).', why: 'A trophy and a joke title the first time each contract is paid.', what: 'The Trophy Wall before the first trophy: a tile for each robot kind, elite and boss, with where it lives and how many to break.' },
  { id: 'hud/conversation', use: 'pn:dialogue', fastPump: false, views: ['p', 'l', 'd'], title: 'A conversation',
    where: 'Yardmaster Odell, Brasswick (-36, 4).', why: 'Speaker, line and choices over the scene, the camera on the speaker (docs/HUD.md, Conversations).', what: 'Yardmaster Odell up close, with one line and the replies: a new job, the one in progress, Leave. The replies are at the right on a wide screen and below on an upright phone.' },
  { id: 'hud/conversation-offer', use: 'pn:dialogue-offer', fastPump: false,
    // straight to the last beat, where the job is taken or left
    async setup(M, { G, g }) { g.panels.view.act('terms', ''); await G.secs(0.6); }, title: 'A job offered',
    where: 'A quest giver\'s last beat.', why: 'Terms and reward shown before accepting.', what: 'The end of an offer: the card for The Grand Tour with its six stops, its pay, and Accept or Not now.' },
  { id: 'hud/level-up', use: 'pn:level-up', title: 'Level up',
    where: 'Any level gained.', why: 'A short moment, then out of the way.', what: 'Level 5: a line at the top, health and energy restored, while Rook raises a fist. Nothing stops.' },
  { id: 'hud/death', use: 'pn:death', title: 'Down',
    where: 'Health to zero.', why: 'The fall and the way back: respawn at the nearest unlocked post.', what: 'Down: the colour drains, and the line says what is kept, gear and scrip, and that Rook returns at full health.' },
  { id: 'hud/title', use: 'pn:title', views: ['p', 'l', 'd'], title: 'The title screen',
    where: 'Load the game without ?dev.', why: 'The title sits over the live town scene (golden frame 1).', what: 'The title, Cratefall: Last Shift, over the live town at first light. One button starts the game and says what for: report to Odell, find the missing freight.' },
  { id: 'hud/overtime-choice', use: 'pn:choice-overtime', title: 'The Overtime choice',
    where: 'The vault or arena door once the main story is finished.', why: 'After hours: this run\'s rule and the medal row (docs/AAA-PLAN.md, After hours).', what: 'The choice at the Training Vault\'s door: Start Overtime under this run\'s rule, with its three medal times and the best so far, or a normal run, or not now.' },

  // ================================================================ combat
  { id: 'combat/sword-string', hour: 12.5, title: 'Sword: the third light of the string',
    where: 'Crate Fields (40, 24), a Pallet Jack; level 3, Shop Blade.',
    why: 'Three-hit string, the third the heaviest (1.8x); hit-stop and sparks sell the weight (docs/COMBAT.md, As built).',
    async setup(M, { G, g }) { MS.arm(G, g, 3, 'shop_blade'); await MS.duel(G, g, 'pallet'); await G.comboFreeze(3); }, what: 'Rook brings the Shop Blade down on a Pallet Jack in the third blow of the string. A white arc follows the blade, sparks fly from the shell, and the number is well above the first two hits\'.' },
  { id: 'combat/sword-heavy', hour: 12.5, title: 'Sword: a charged heavy',
    where: 'As above; hold attack.',
    why: 'Hold 0.28 s to charge, two levels; real anticipation, fast strike, long recovery (docs/COMBAT.md, Player moves).',
    async setup(M, { G, g }) { MS.arm(G, g, 3, 'shop_blade'); await MS.duel(G, g, 'pallet'); g.input.press('attack'); await G.secs(1.25); g.input.release('attack'); await G.until(() => g.combat.swing && g.combat.swingHit, 120); }, what: 'The charged blow lands with the word HEAVY over its number, a longer arc than the light string and a burst of sparks.' },
  { id: 'combat/spear-poke', hour: 12.5, title: 'Spear: long reach',
    where: 'As above, Rebar Pike, robot at 4.2 m.',
    why: 'Fast pokes, long reach, slow recovery, the best breaker (docs/COMBAT.md, Weapon identity).',
    async setup(M, { G, g }) { MS.arm(G, g, 5, 'rebar_pike'); await MS.duel(G, g, 'pallet', { dist: 4.2 }); await G.comboFreeze(2); }, what: 'The Rebar Pike\'s thrust reaches a Pallet Jack at arm\'s length and a half, and the whole robot flashes with the hit.' },
  { id: 'combat/bow-draw', lens: FP_AIM, hour: 12.5, title: 'Bow: full draw',
    where: 'As above, Trainer Bow, robot at 10 m.',
    why: 'Charged shots and weak points; a full draw staggers a common robot (docs/COMBAT.md).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'trainer_bow'); await MS.duel(G, g, 'pallet', { dist: 10, hold: true }); G.camFree(); g.input.press('attack'); await G.secs(1.3); }, what: 'The Trainer Bow at full draw in first person, arrow on the string and Attack lit. The Pallet Jack stands off down the field with its eye marked as the weak point.' },
  { id: 'combat/crossbow-burst', lens: FP_AIM, hour: 12.5, title: 'Crossbow: a burst',
    where: 'As above, Bolt Driver, robot at 7 m.',
    why: 'A press looses three bolts from a magazine of six; the first carries the chosen ammunition (docs/COMBAT.md).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'bolt_driver'); await MS.duel(G, g, 'pallet', { dist: 7, hold: true }); G.camFree(); await G.secs(0.4); await G.tap('attack', 3); await G.secs(0.18); }, what: 'The Bolt Driver in first person, seven metres from a Pallet Jack: the burst has just gone and the count by the crosshair drops. Weak: the bolts themselves are too quick to see in a still.' },
  { id: 'combat/rifle-shot', lens: FP_AIM, hour: 12.5, title: 'Rifle: a piercing round',
    where: 'As above, Rivet Rifle, three robots in a line at 12 m.',
    why: 'Slow, piercing, charged: a round goes through up to three robots (docs/COMBAT.md).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'rivet_rifle'); await MS.duel(G, g, 'pallet', { dist: 8, extra: 2, hold: true, zoom: 1.0, off: 0.3, pitch: G.v === 'd' ? 0.22 : 0.16 }); await G.secs(0.4); await G.tap('attack', 3); await G.secs(0.12); }, what: 'A charged Rivet Rifle round lands on a Pallet Jack across the field and breaks its poise, with the reload running on the fire button.' },
  { id: 'combat/skill-arc-wave', hour: 12.5, title: 'Sword skill: Arc Wave',
    where: 'As above, level 10.',
    why: 'Four skills per weapon, three slotted; skills cost energy and cool down (docs/COMBAT.md, Skills).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'shop_blade'); MS.skills(g, 'sword', ['arc_wave', 'whirlwind', 'rising_cut']); await MS.duel(G, g, 'pallet', { dist: 7, extra: 2 }); await G.tap('skill1', 3); await G.secs(0.35); }, what: 'Arc Wave: a tall gold crescent leaves the saber and cuts through a Pallet Jack on its way across the grass.' },
  { id: 'combat/skill-whirlwind', hour: 12.5, title: 'Sword skill: Whirlwind',
    where: 'As above, robots close.', why: 'A spinning crowd skill for camps.',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'shop_blade'); MS.skills(g, 'sword', ['whirlwind', 'arc_wave', 'rising_cut']); await MS.duel(G, g, 'pallet', { dist: 3, extra: 2 }); await G.tap('skill1', 3); await G.secs(0.4); }, what: 'Whirlwind: Rook spins inside two gold rings, hitting a Crate Mite and a Pallet Jack at the same time.' },
  { id: 'combat/skill-javelin', hour: 12.5, title: 'Spear skill: Javelin',
    where: 'As above, Rebar Pike, robot at 9 m.', why: 'A thrown spear: the spear\'s answer to range.',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'rebar_pike'); MS.skills(g, 'spear', ['javelin', 'sweep', 'impale']); await MS.duel(G, g, 'pallet', { dist: 9, hold: true }); await G.tap('skill1', 3); await G.secs(0.22); }, what: 'Javelin: the pike leaves Rook\'s hand in a ring of light and a white streak, with the Pallet Jack nine metres off.' },
  { id: 'combat/skill-arrow-rain', lens: FP_AIM, hour: 12.5, title: 'Bow skill: Arrow Rain',
    where: 'As above, Trainer Bow, a camp at 10 m.', why: 'An area skill for the bow.',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'trainer_bow'); MS.skills(g, 'bow', ['arrow_rain', 'piercer', 'shock_arrow']); await MS.duel(G, g, 'pallet', { dist: 10, extra: 2, hold: true }); G.camFree(); await G.tap('skill1', 3); await G.secs(0.9); }, what: 'Arrow Rain in first person: white shafts fall all round a Pallet Jack inside the skill\'s ring, with hits bursting on its shell and the bow at the left.' },
  { id: 'combat/skill-concussion', lens: FP_AIM, hour: 12.5, title: 'Rifle skill: Concussion Round',
    where: 'As above, Rivet Rifle.', why: 'A blast round that knocks a group back.',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'rivet_rifle'); MS.skills(g, 'rifle', ['concussion', 'snap_shot', 'arc_mine']); await MS.duel(G, g, 'pallet', { dist: 7.5, extra: 2, hold: true }); G.camFree(); await G.tap('skill1', 3); await G.secs(0.5); }, what: 'The Concussion Round has gone off among a Pallet Jack and two mites: three numbers near 150, and the robots thrown back and tilted. The rifle fills the right of the frame.' },
  { id: 'combat/overdrive-bladestorm', hour: 12.5, title: 'Overdrive: Bladestorm (sword)',
    where: 'As above, level 12, meter full.',
    why: 'One shared meter from damage, perfect dodges and breaks; each weapon spends it on its own ultimate (docs/COMBAT.md, Overdrive).',
    async setup(M, { G, g }) { MS.arm(G, g, 12, 'shop_blade'); await MS.duel(G, g, 'pallet', { dist: 3, extra: 2, zoom: 1.1 }); g.combat.od = 100; await G.secs(0.2); await G.tap('overdrive', 3); await G.secs(0.9); }, what: 'Bladestorm, the sword\'s Overdrive: its name over Rook, a gold ring of blades, and a crowd of mites and a Pallet Jack all being hit.' },
  { id: 'combat/overdrive-meteor', hour: 12.5, title: 'Overdrive: Meteor Drive (spear)',
    where: 'As above with the Rebar Pike.', why: 'The spear\'s ultimate: a leap and a crater.',
    async setup(M, { G, g }) { MS.arm(G, g, 12, 'rebar_pike'); await MS.duel(G, g, 'pallet', { dist: 6, extra: 2, zoom: 1.2 }); g.combat.od = 100; await G.secs(0.2); const was = g.mobs.list.map((x) => [x, x.hp]); await G.tap('overdrive', 3);
      // hold on the landing: how long the leap takes varies with where the robot stands
      if (!await G.until(() => was.some(([x, hp]) => x.hp < hp - 1), 180)) throw new Error('the drive missed'); await G.frames(4); }, what: 'Meteor Drive, the spear\'s Overdrive, at the landing: a column of light, fire and dust round the Pallet Jack, and numbers near 180 on every robot close by.' },
  { id: 'combat/broken', hour: 14, title: 'Stagger full: Broken',
    where: 'Shift Boss Slag\'s gate in the Slagworks (185, -68).',
    why: 'A full stagger meter breaks a robot for 3-5 s: it cannot act, its core shows, it takes 40% more (docs/COMBAT.md, Enemy states).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 12, 'shop_blade');
      const e = MS.elite(g, 'slag_boss');
      G.place(e.x + Math.sin(0.25) * 6.5, e.z + Math.cos(0.25) * 6.5, 0.25 - MPI);
      const m = G.spawn(e.kind, e.x, e.z, { level: e.level, variant: e.variant, elite: e, hpMul: e.hpMul, aggro: true });
      G.camTrack(m, 0.08, 1, -0.3);
      await G.settleMobs(); g.combat.target = m;
      await G.secs(0.8); G.quiet(); m.forceBreak(); await G.secs(0.6);
    }, what: 'Shift Boss Slag on its knees in front of the Rivet Row gate under the word BROKEN. The tag on its bar says Plate cracked, strike now.' },
  { id: 'combat/finisher', hour: 14, title: 'A finisher',
    where: 'Open yard in the Slagworks. Approach the broken elite below a quarter health and choose Finish.',
    why: 'A 1.45 s invulnerable kill; +25 Overdrive and full energy (docs/COMBAT.md, As tuned).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 12, 'shop_blade');
      const e = MS.elite(g, 'slag_boss');
      const x = 146, z = -3, yaw = 1.4;
      G.place(x-Math.sin(yaw)*2.8,z-Math.cos(yaw)*2.8,yaw);
      const m = G.spawn(e.kind, x, z, { level: e.level, variant: e.variant, elite: e, hpMul: e.hpMul, aggro: true });
      G.camTrack(m, 0.08, 1, -0.3);
      await G.settleMobs(); g.combat.target = m;
      m.hp = m.maxHp * 0.15; m.forceBreak();
      await G.secs(0.5); G.quiet(); G.camFree();
      const f = g.interact.list.find((i) => i.id === 'finisher'); if (f && f.enabled()) f.onUse(); else G.note('no finisher offered');
      await G.secs(0.91);
    }, what: 'The finisher on the broken Shift Boss: the camera drops low and close with the HUD away as Rook drives the blow up into the chest and parts fly off the armour.' },
  { id: 'combat/statuses-shock-rain', lens: FP_AIM, hour: 13, weather: 'rain', title: 'Status: Shock chaining in rain',
    where: 'Crate Fields in rain; a Shock Arrow into a camp.',
    why: 'Shock interrupts; in rain or storm it chains up to 7 m to three robots (docs/COMBAT.md, Statuses).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'trainer_bow'); MS.skills(g, 'bow', ['shock_arrow', 'piercer', 'arrow_rain']); await MS.duel(G, g, 'pallet', { dist: 9, extra: 2, hold: true }); G.camFree(); await G.tap('skill1', 3); await G.secs(0.8); }, what: 'A Shock Arrow in the rain: the Pallet Jack crackles pale blue, and the charge has jumped to the mite at the left. Clearest on the desktop take.' },
  { id: 'combat/status-jam', lens: FP_AIM, hour: 13, title: 'Status: Jam',
    where: 'Crate Fields, a Jam Bolt from the Bolt Driver.',
    why: 'Jam halves speed and stretches wind-ups (docs/COMBAT.md, Statuses).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'bolt_driver'); MS.skills(g, 'crossbow', ['jam_bolt', 'barrage', 'flip_volley']); await MS.duel(G, g, 'pallet', { dist: 7, hold: true }); G.camFree(); await G.tap('skill1', 3); await G.secs(0.9); }, what: 'A Jam Bolt: yellow sparks and gears spill round the Pallet Jack inside the bolt\'s ring, and it slows.' },
  { id: 'combat/telegraph', hour: 12.5, title: 'A telegraph: red means leave',
    where: 'Crate Fields, a Pallet Jack winding up its big attack.',
    why: 'Red floor shapes mean leave; each attack has its own wind-up pose; the shortest is 0.5 s (docs/COMBAT.md, Telegraphs).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 6, 'shop_blade');
      const m = await MS.duel(G, g, 'pallet', { dist: 4.5, level: 6, zoom: 1.1, x: 38, z: 3, yaw: MPI / 2 + 0.2 });
      const a = m.attacks.slice().sort((x, y) => (y.windup ?? 0) - (x.windup ?? 0))[0];
      m.gcd = 0; m.cds.clear(); m.forceAttack(a);
      await G.until(() => m.state === 'windup' && m.pose.t >= 0.6, 300);
    }, what: 'A Pallet Jack lines up its ram: a red lane with arrows runs from its forks along the road, straight through the spot where Rook stands.' },
  { id: 'combat/first-guard-roll', hour: 11, title: 'The first guard: Roll lights',
    where: 'The first camp past the east gate (26, 14), First Day; level 1.',
    why: 'The first robot teaches the dodge: while its bite or pounce can still be rolled, the Roll button lights and nothing else does (src/systems/combat.ts, guardRoll).',
    async setup(M, { G, g }) { await MS.guard(G, g); }, what: 'The first robot of the game starts its bite: a red ring on the ground, and Roll lit bright while everything else stays quiet.' },
  { id: 'combat/first-guard-dodged', hour: 11, title: 'The first guard: the answer lights',
    where: 'As above, a moment later: roll while the button is lit.',
    why: 'A roll in time slows the world and turns Attack into Counter, with the time left drawn round it (docs/COMBAT.md, Player moves).',
    async setup(M, { G, g }) {
      await MS.guard(G, g); G.cam(g.cameraRig.yaw, 0.34, 1.35); await G.tap('dodge', 3);
      if (!await G.until(() => g.combat.counterFraction > 0, 90)) throw new Error('the roll opened no counter');
      await G.frames(8);
    }, what: 'Rolled in time: DODGED, and Attack turns into Counter with the time left running round it. On a desktop the word and its bar sit over the keys.' },
  { id: 'combat/first-guard-counter', hour: 11, title: 'The first guard: the counter',
    where: 'As above: attack while Counter is lit.',
    why: 'A counter is always critical and breaks a common robot (docs/COMBAT.md, Player moves).',
    async setup(M, { G, g }) {
      await MS.guard(G, g); G.camFree(); g.cameraRig.zoom = 1.1; await G.tap('dodge', 3);
      if (!await G.until(() => g.combat.counterFraction > 0, 90)) throw new Error('the roll opened no counter');
      await G.frames(8);
      // hold on the blow itself: it lands a few frames sooner or later with where the robots stand
      const was = g.mobs.list.map((x) => [x, x.hp]), struck = () => was.some(([x, hp]) => x.hp < hp - 1);
      await G.tap('attack', 3);
      if (!await G.until(struck, 120)) throw new Error('the counter missed');
      await G.frames(3);
    }, what: 'The counter lands: COUNTER, BREAK, a burst of sparks and a mite knocked open in one blow.' },
  { id: 'combat/swap-strike', hour: 12.5, title: 'The swap strike',
    where: 'Crate Fields, a Pallet Jack; swap weapon just after a hit lands.',
    why: 'Swapping in a swing\'s recovery brings the other weapon in with a strike (docs/COMBAT.md, Player moves).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 8, 'shop_blade'); G.weapon('rebar_pike', 1); G.weapon('shop_blade', 0);
      await MS.duel(G, g, 'pallet', { dist: 3 });
      await G.tap('attack', 3); await G.until(() => g.combat.swing && g.combat.swingHit, 180);
      await G.tap('swap', 3); await G.until(() => g.combat.kind === 'spear' && g.combat.swing && g.combat.swingHit, 120); await G.frames(3);
    }, what: 'A swap in the middle of a string: the sword goes away, the pike comes in with its own thrust, and the label says Swap strike.' },
  // the robots
  { id: 'combat/robot-mite', title: 'Crate Mite (band 1, L1-3)', where: 'Crate Fields.',
    why: 'Small, quick, many: the first robot (ZONE-DESCRIPTION.md, Enemies; Blender model in public/models, built by art/build.py).',
    async setup(M, { G, g }) { await MS.robot(G, g, 'mite', { dist: 2.8 }); }, what: 'A Crate Mite by the road through the Crate Fields: a strapped wooden crate on jointed legs, its lid ajar over a blue glass eye.' },
  { id: 'combat/robot-pallet', title: 'Pallet Jack (band 2, L4-6)', where: 'Pallet Docks.',
    why: 'A forklift brawler with a ram.', async setup(M, { G, g }) { await MS.robot(G, g, 'pallet', { level: 5 }); }, what: 'A Pallet Jack in the loading yard: low forks, two tracks, and plates folded over a round brass body with a lamp for an eye.' },
  { id: 'combat/robot-drone', title: 'Plumb Drone (band 3, L7-9)', where: 'Plumb Heights.',
    why: 'A flyer: holds off and shoots; dives that end GROUNDED give melee a way in (docs/COMBAT.md).', async setup(M, { G, g }) { await MS.robot(G, g, 'drone', { level: 8, dist: 3 }); }, what: 'A Plumb Drone over the survey ground: four rotor arms, small blue lamps and a plumb bob hanging on its cord below.' },
  { id: 'combat/robot-welder', title: 'Welder Unit (band 4, L10-12)', where: 'Slagworks.',
    why: 'A torch at close range; burns on slag ground.', async setup(M, { G, g }) { await MS.robot(G, g, 'welder', { level: 11, dist: 3.8 }); }, what: 'A Welder Unit on the Slagworks road: a chipped white mask and chest plates, heavy legs, and a torch burning in one hand.' },
  { id: 'combat/robot-riveter', title: 'Riveter (band 5, L13-15)', where: 'Rivet Row.',
    why: 'An armoured gunner.', async setup(M, { G, g }) { await MS.robot(G, g, 'riveter', { level: 14, dist: 3.9 }); }, what: 'A Riveter on the Rivet Row siding: a gun barrel and a sight on a squat armoured body, over two thin legs.' },
  { id: 'combat/robot-sentry', title: 'Arc Sentry (band 6, L16-18)', where: 'Arc Field.',
    why: 'Storm caster: arcs from range.', async setup(M, { G, g }) { await MS.robot(G, g, 'sentry', { level: 17, dist: 4.1 }); }, what: 'An Arc Sentry over the cable trench: three long legs, a blue eye and a stack of coils up to a brass electrode, the same shapes as the Arc Field behind it.' },
  { id: 'combat/robot-night', hour: 23.5, title: 'A night-shift variant', where: 'Any band after dark.',
    why: 'Night variants of each kind, a little tougher, with their own colours (ZONE-DESCRIPTION.md).',
    async setup(M, { G, g }) { await MS.robot(G, g, 'pallet', { level: 6, opts: { variant: 'night' } }); }, what: 'The night-shift Pallet Jack in the dark yard: dark plates, bone-white forks and pink lamps that show it from a long way off.' },
  { id: 'combat/robot-rare', title: 'A rare: Pallet Royale', where: 'Rares turn up among the commons.',
    why: 'Named rares carry one trick each (docs/COMBAT.md, Elites and bosses).',
    async setup(M, { G, g }) { await MS.robot(G, g, 'pallet', { level: 6, dist: 3.8, opts: { variant: 'rare', name: 'Pallet Royale', scale: 1.35 } }); }, what: 'Pallet Royale, a rare Pallet Jack: bone-white plates and forks in place of the ordinary dark ones, and a pale blue eye.' },
  { id: 'combat/titan-intro', title: 'The Crate Titan', dev: true, where: 'The arena, after the boss portal.',
    why: 'The loading hall is scaled for the 15 m walking foundry.',
    async setup(M, { G, g }) {
      G.level(20); g.hooks.enterArena();
      await G.until(() => g.interior === 'arena' && !g.travelling && g.arena.titan, 600);
      await G.secs(0.5); g.arena.retry = true;
      g.player.teleport(80, -180, -96, MPI); g.player.invuln = 600;
      await G.until(() => g.arena.stage === 'fight', 900);
      const titan = g.arena.titan;
      g.player.teleport(titan.pos.x,titan.pos.y,titan.pos.z+23,MPI);
      g.combat.target=titan; g.mobs.inCombat=6; titan.aggro=true;
      G.camTrack(titan, -0.05, 1.2, 0.12); await G.secs(1.5); G.quiet();
    }, what: 'The Crate Titan stands at the end of the iron runway between its two jacks, with Rook small in front of it. The bar gives the first job: release the fist.' },

  { id: 'combat/warden-phase-1', hour: 12, title: 'The Vault Warden, phase 1: theory',
    where: 'The Warden\'s hall, underground at (200, -54, -65).',
    why: 'Three phases, each an exam paper; the shield is on in the first (src/world/vault.ts; docs/COMBAT.md, Elites and bosses).',
    async setup(M, { G, g }) { await MS.warden(G, g, 1); }, what: 'Phase 1: the Vault Warden, shield up, lines up a charge at Rook down a red lane in the examination ring.' },
  { id: 'combat/warden-phase-2', hour: 12, title: 'The Vault Warden, phase 2: practical',
    where: 'As above, at two thirds of its health.', why: 'It calls its drones.',
    async setup(M, { G, g }) { await MS.warden(G, g, 2); }, what: 'Phase 2 begins: the Warden bows and staggers as its bar passes the first mark.' },
  { id: 'combat/warden-phase-3', hour: 12, title: 'The Vault Warden, phase 3: final',
    where: 'As above, at one third.', why: 'The shield plates blow off, the core runs hot and the pillar lamps ask the question that breaks it.',
    async setup(M, { G, g }) { await MS.warden(G, g, 3); }, what: 'Phase 3: the Warden stands with its plates open and its core lit, and marks a wide red circle round itself.' },
  { id: 'combat/titan-left-jack', title: 'The Crate Titan: the left jack locked',
    where: 'The arena, phase 1: strike the planted fist.',
    why: 'Damage alone cannot end the fight: each phase needs a piece of the hall\'s load moved off the Titan and onto a jack (src/systems/relief.ts).',
    async setup(M, { G, g }) {
      const t = await MS.titan(G, g, -117); g.combat.target = t;
      g.arena.plantT = 2; g.arena.transfer('fist'); G.camTrack(t, 0.08, 1.35, 0.35); await G.secs(0.22); G.quiet();
    }, what: 'The left jack has locked and taken its share of the load; the bar turns to the next job, hit the Titan\'s legs.' },
  { id: 'combat/titan-crew-bell', title: 'The Crate Titan: the crew recalled',
    where: 'The arena, phase 3: the bell by the entrance (92, -87).',
    why: 'The third phase stops for the people still in the hall: ring the bell, wait for the crossing, then open the vent.',
    async setup(M, { G, g }) {
      const t = await MS.titan(G, g), a = g.arena, hit = (k) => t.takeHit({ dmg: t.maxHp * k, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff });
      a.relief.release(1, 'fist'); hit(0.42); await G.until(() => t.phase === 2 && a.transT <= 0, 900);
      a.relief.release(2, 'pylon'); hit(0.42); await G.until(() => t.phase === 3 && a.transT <= 0, 900);
      g.player.teleport(91, -180, -90, 0); g.player.invuln = 600; G.camBehind(80, -120, 0.15, 1.15); await G.secs(0.6);
      a.transfer('bell'); await G.secs(2.2); G.quiet();
    }, what: 'Red light fills the hall as the bell calls the crew out. The bar counts their crossing and tells Rook to get to the vent.' },
  { id: 'combat/titan-strongbox', title: 'The Crate Titan\'s strongbox',
    where: 'The arena, after the fight.', why: 'The payout is a box on the hall floor, opened by hand.',
    async setup(M, { G, g }) {
      const t = await MS.titan(G, g), a = g.arena, hit = (k) => t.takeHit({ dmg: t.maxHp * k, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff });
      a.relief.release(1, 'fist'); hit(0.42); await G.until(() => t.phase === 2 && a.transT <= 0, 900);
      a.relief.release(2, 'pylon'); hit(0.42); await G.until(() => t.phase === 3 && a.transT <= 0, 900);
      a.relief.release(3, 'bell'); a.relief.advance(7); a.relief.release(3, 'vent'); hit(2);
      if (!await G.until(() => a.stage === 'dying' || a.stage === 'done', 300)) throw new Error('the Titan stands');
      await G.until(() => g.hooks.skipArenaScene() || a.stage === 'done', 300);
      await G.until(() => a.stage === 'done' && a.chest.visible && g.player.controllable, 900); await G.secs(1.5);
      const c = a.chest.position, y = a.chest.rotation.y;
      g.player.teleport(c.x + Math.sin(y) * 3, -180, c.z + Math.cos(y) * 3, y + MPI);
      G.camBehind(c.x, c.z, 0.16, 1.0, 0.4); await G.secs(1); G.quiet();
    }, what: 'After the fight: the Titan\'s strongbox on the hall floor between the two jacks, both now lit green.' },

  // ================================================================ features
  { id: 'features/opening-shot', use: 'golden:first-frame', dev: false, title: 'The first frame after Start',
    where: 'Title, Start, on a fresh save.', why: 'The brief asks for a wow from the very first frame (README.md; golden frame 2).', what: 'The first view of play: Rook from behind on the plaza stones, the clock tower and its bunting straight ahead, Yardmaster Odell six metres off under the first job mark.' },
  { id: 'features/loading', loading: { selector: '.ld', at: 9000 }, title: 'Install and loading',
    where: 'The first visit, before the zone is built (throttled network here so the stages show).',
    why: 'The big download is staged, with something to do and read meanwhile (src/ui/loading.ts, tools/release/sw.js).', what: 'The loading screen: a crate on a hook over a pad to play with while you wait, a tip or a piece of zone lore, and four bars for the engine, the cast, the painted surfaces and the zone.' },
  { id: 'features/field-scope', hour: 11, title: 'Field quest: scope the nests (first person)',
    where: 'Count the Holes, band 1, from Tally Brock at Tallyline Post (64, -14): the lookout at (55, -9), a nest at (48, -34).',
    why: 'Fifteen field quests, none a kill count; this one is played through the scope in first person (docs/AAA-PLAN.md, Field outposts and quests; src/data/quests-field.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); MS.arm(G, g, 2, 'trainer_bow');
      g.quests.accept('b1_holes'); await G.secs(0.5);
      G.place(55, -9, Math.atan2(-7, -25)); g.cameraRig.snap(Math.atan2(7, 25), 0.06); await G.secs(1.4);
      g.view.apply('first', true); G.camFree(); g.input.press('aim'); await G.secs(0.45);
      const target = g.player.pos.clone().set(48, g.terrain.h(48, -34) + 0.7, -34).sub(g.camera.position);
      G.cam(Math.atan2(target.x, target.z) - MPI, -Math.atan2(target.y, Math.hypot(target.x, target.z)));
      await G.secs(0.5); G.quiet();
    }, what: 'Bow drawn in first person at a mite nest across the grass. The ring closes as the nest is held in the sights, 87% here, and the job counts nests out of three.' },
  { id: 'features/field-sabotage', hour: 21.5, title: 'Field quest: sabotage a burrow at night',
    where: 'Lid on It, band 1: seal three burrows, the first at (92, -30).',
    why: 'A channel that a hit breaks; a charge set next to an awake mite brings the family up (src/systems/objectives/steps.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(3);
      g.state.d.quests.b1_holes = { state: 'done', prog: [3] }; g.quests.accept('b1_lid'); await G.secs(0.5);
      G.place(90.7, -29, Math.atan2(1.3, -1)); G.camBehind(92, -30, 0.21, 0.93, 0.32);
      await G.frames(12); G.use('fq_b1_lid_dev0'); await G.secs(1.1); G.quiet();
    }, what: 'Rook sets a charge on a burrow lid after dark: the charge timer runs at the top and the blue light of the open burrow shows at Rook\'s feet.' },
  { id: 'features/field-escort', hour: 10, title: 'Field quest: escort',
    where: 'Dead Freight, band 2: walk Egan from (70, 104) south to the crane.',
    why: 'An escort with two ambushes; if Egan goes down the step resets, the quest stays in hand (docs/AAA-PLAN.md).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(4);
      g.quests.accept('b2_freight'); await G.secs(0.5);
      G.place(71.2, 103, Math.atan2(-1.2, 1)); G.camBehind(68, 106, 0.09, 0.86, 0.12);
      G.use('fq_b2_freight_go'); await G.secs(0.85); G.quiet();
    }, what: 'Egan, in a yellow hard hat, walks ahead of Rook through the loading yard toward the crane and its hanging container. Egan\'s health and Moving sit at the top of the screen.' },
  { id: 'features/field-puzzle', hour: 15, title: 'Field quest: the lamp-order puzzle',
    where: 'True North, band 3: watch the theodolite lamp at (178, 141), then reset the stakes in its order.',
    why: 'A puzzle step in the open world; the wrong stake resets it (src/systems/objectives/steps.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(7);
      g.quests.accept('b3_north'); await G.secs(0.5);
      G.place(179.5, 145.6, Math.atan2(-1.5,-4.6)); G.camBehind(178,141,0.10,0.91,0.13);
      await G.secs(2); G.quiet();
    }, what: 'True North at Benchmark Camp: the theodolite\'s lamp order is read out along the top (gold, red, blue) and the first stake is marked 24 m off, with Ilse Marrow by the camp stall.' },
  { id: 'features/field-timed', hour: 13, title: 'Field quest: a timed foot run',
    where: 'Hot Delivery, band 4: run an ingot from (202, -9) through four gates in 14 s.',
    why: 'A timer step with gates in the world (src/systems/objectives/steps.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(10);
      g.quests.accept('b4_hot'); await G.secs(0.5);
      G.place(201.1, -8.6, Math.atan2(-13.1, 6.6)); G.camBehind(188, -2, 0.1, 1.08);
      G.use('fq_b4_hot_run'); await G.secs(1.25); G.quiet();
    }, what: 'A hot ingot out of Cinder Gate: 12.7 s left, the first gate 15 m down the cobbles, and orange light off the ladle all over Rook.' },
  { id: 'features/bounty', hour: 11, title: 'A bounty in the field',
    where: 'The Crate Fields, on the grass south of the road (40, 24), looking back at the town.',
    why: 'Bounties are priced in kills (at most 3.5 kills\' worth) so they stay a side order to the grind (docs/AAA-PLAN.md, QA round four).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 3, 'shop_blade'); await G.secs(0.5);
      // the plain hunt for this band, part done: which three are on the board changes from run to run
      const b = g.grind.s.bounties[0]; if (!b) throw new Error('no bounty posted');
      Object.assign(b, { kind: 'hunt', route: 'district', target: 'mite', n: 12, prog: 4, text: 'Scrap 12 Crate Mites · Crate Fields' });
      const m = await MS.duel(G, g, 'mite', { dist: 3, hpMul: 1, yaw: -1.87, off: 0.3 });
      m.takeHit({ dmg: m.maxHp * 2, crit: false, dirX: 0, dirZ: 1, knock: 0, heavy: true, source: 'melee', color: 0xffffff });
      // the line gives way to the target bar in a fight: wait until it is over, with the job's mark in the frame
      G.camBehind(6, 0, 0.12, 1); await G.secs(6); G.quiet();
      if (b.prog !== 5) throw new Error('the kill did not count: ' + b.prog);
    }, what: 'A hunt from the board part done: BOUNTY 5/12, scrap Crate Mites, in the tracker just after a kill, with the main job\'s mark over the East Gate.' },
  { id: 'features/contracts', use: 'pn:board', title: 'The kill-contract board',
    where: 'Brasswick plaza (-11, -12).', why: 'Contracts pay for each enemy kind, elite and the boss, with a trophy and a joke title the first time (ZONE-DESCRIPTION.md).', what: 'The Contract Board on Bounties: three Slagworks jobs, each with its count, its pay and how far off the nearest camp is; tabs for hunts and wanted robots, and the trophy wall below.' },
  { id: 'features/tally-book', use: 'pn:tally-finds', title: 'The Tally Book',
    where: 'Menu tray, Tally.', why: '154 entries in twelve kinds (the plan named 155), read from what the save already keeps (src/systems/tally.ts).', what: 'The Tally Book on Finds: 62 of 154 entered, a tile for each kind with its count, and the vista list by district.' },
  { id: 'features/cog-exchange', use: 'pn:tally-trade', title: 'Old Bram\'s cog exchange',
    where: 'Old Bram, Brasswick (-28, 10).', why: 'Brass cogs found across the zone buy kits, scrip, tunings and a title (docs/AAA-PLAN.md, Collections).', what: 'The Tally Book\'s Trade tab at Old Bram\'s bench: 9 brass cogs in hand, and repair kits, scrip, blast bolts and a logic core priced in cogs. The desktop shows the tunings and the title as well.' },
  { id: 'features/after-hours-backhaul', use: 'pn:tally-after', title: 'After hours: the records',
    // the borrowed panel state predates the completion card, which now opens the shifts
    async setup(M, { G, g }) { g.state.setFlag('zone_card'); g.panels.close?.(); await G.secs(0.6); g.panels.open('tally', { tab: 'after' }); await G.secs(1.2); },
    where: 'Tally Book, Shifts; opens once the main story is finished.',
    why: 'Overtime and the Long Shift, each with rewards paid once per save (src/systems/overtime/).', what: 'The Tally Book on Shifts, with a staged save: the Training Vault\'s best time and medals, the rule of the next Overtime run, the Titan\'s times and, on the desktop, the Long Shift and the course medals.' },
  { id: 'features/after-hours-overtime', use: 'pn:choice-overtime', title: 'After hours: Overtime',
    where: 'The vault door or the arena door once the main story is finished.',
    why: 'The vault or the Titan at level 20, one of five rules that turn over with each run, medals against par (docs/AAA-PLAN.md, After hours).', what: 'At the vault door: start Overtime under this run\'s rule (Double Time, signature moves twice as often) against three medal times, take a normal run, or leave it.' },
  { id: 'features/after-hours-long-shift', use: 'pn:choice-longshift', title: 'After hours: the Long Shift',
    where: 'The gauntlet start post (88, -203).', why: 'Endless waves at level 20 in court A, medals by waves.', what: 'At the Gauntlet: start the Long Shift, wave after wave in the first court, with medals at 3, 10 and 15 waves, or run the Gauntlet as it always is.' },
  { id: 'features/long-shift-wave', hour: 13, title: 'The Long Shift running',
    where: 'Court I, once the main story is finished. Choose the Long Shift at the gauntlet console.',
    why: 'The endless shift runs in the first court. Its timer counts live enemies in the current wave.',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(20); g.state.setFlag('titan_dead');
      G.place(88,-197.3,MPI,0.83); G.camBehind(88,-214,0.10,1.06);
      g.player.invuln=90; g.overtime.shift.start();
      await G.until(() => g.overtime.shift.wave === 1 && g.mobs.list.length >= 3, 420);
      await G.secs(1.5); G.quiet();
    }, what: 'Court I as wave 1 begins: two robots wait by the far wall, red arrows at the edges point to the others, and a red line shows a shot being lined up. The wave text sits over the court\'s painted name.' },
  { id: 'features/adventurers', hour: 11, title: 'Simulated adventurers',
    where: 'The Crate Fields outside Brasswick, beside the nearest named adventurer.',
    why: 'Other adventurers fight, travel and chat in the open world as ambient life; they never join the player\'s party or touch their fights or loot (AAA-PLAN section 2; src/systems/adventurers.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(3); G.place(30,-2,0); await G.secs(2);
      const nearest = g.living.advs.list.filter((a) => a.x>10)
        .sort((a,b) => Math.hypot(a.x-30,a.z+2)-Math.hypot(b.x-30,b.z+2))[0];
      if(!nearest) throw new Error('No adventurer in the eastern bands');
      const facing = nearest.yaw+0.36;
      G.place(nearest.x+Math.sin(facing)*3.55,nearest.z+Math.cos(facing)*3.55,facing+MPI);
      g.view.apply('first',true); g.state.d.settings.view = 'first'; await G.frames(18);
      const eye=g.camera.position;
      G.cam(Math.atan2(eye.x-nearest.x,eye.z-nearest.z),Math.atan2(eye.y-nearest.y-1.10,Math.hypot(eye.x-nearest.x,eye.z-nearest.z)));
      G.note('adventurer '+nearest.def.name); await G.frames(8); G.quiet();
    }, what: 'Dace Morrow, one of the zone\'s other adventurers, in the Crate Fields with a pike and a yellow cap, over a mite tagged as Dace\'s fight. Seen in first person; who is nearest depends on where they have walked.' },
  { id: 'features/zone-chat', hour: 11, title: 'Zone chat',
    where: 'The chat glyph, bottom left.',
    why: 'The player cannot type: quick replies and emotes, and the zone\'s adventurers answer (src/ui/chat.ts, src/systems/chat/).',
    async setup(M, { G, g }) { G.place(-24, 4, MPI / 2); G.cam(-MPI / 2, 0.12, 1); await G.secs(20); g.hud.chatApi?.open(); await G.secs(1); }, what: 'Zone chat open beside the fountain: tabs, lines from other adventurers and, on a phone, the quick replies along the bottom.' },
  { id: 'features/emote', hour: 10, title: 'An emote',
    where: 'Quick wheel, Emote; or the chat panel.', why: 'Emotes are wheel items (docs/HUD.md); adventurers nearby may answer.',
    async setup(M, { G, g }) {
      G.place(-14, -2, -MPI / 2); G.cam(-MPI / 2, 0.1, 0.8); await G.secs(0.8); G.quiet();
      const em = g.hud.chatApi?.emotes() || []; if (em[0]) em[0].run(); else G.note('no emotes');
      await G.secs(1.0);
    }, what: 'Rook waves, facing the camera, inside the East Gate with the portcullis up behind and Warden-Captain Brask on watch.' },
  { id: 'features/zone-event', hour: 15, title: 'Zone event: a cratefall',
    where: 'Anywhere in the bands; here the Crate Fields. A freighter drops a crate, marked by a beam.',
    why: 'The event the game is named for: a fight to open, a short channel, better loot; gold and booby-trapped variants (src/systems/events.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(3); G.place(30,6,MPI/2);
      g.player.invuln = 120; g.state.setFlag('left_town'); await G.frames(12);
      g.cratefall.callPass();
      const landed = await G.until(() => g.living.events.ev?.phase === 'guarded', 3100);
      if (!landed) throw new Error('The scheduled supply crate did not land');
      const ev = g.living.events.ev;
      // desktop's wider lens catches the field's crate stacks on the south-west approach: come from the north-east there
      const k = G.v === 'd' ? -1 : 1;
      G.place(ev.x-7*k,ev.z-4*k,Math.atan2(7*k,4*k)); G.camBehind(ev.x,ev.z,0.09,0.94,0.09);
      await G.secs(0.75); G.quiet();
    }, what: 'A crate has just come down in the Crate Fields: dust and a pillar of gold light over it, Cratefall 2:30 on the clock and three guards left to beat.' },
  { id: 'features/horse', use: 'golden:riding-course', title: 'Mounts: the horse',
    where: 'Borrowed from the stable; the riding course (-125, 82).', why: 'A mount with weight: gallop, jumps, a lap timer (src/world/west/mounts.ts).', what: 'Rook on the loaner horse at the start of the riding course: the first ring ahead, more along the lake, the bell frame at the left and the lap clock running.' },
  { id: 'features/hoverboard', hour: 14, title: 'Mounts: the hoverboard',
    where: 'The board rack at (-40, 159); the hoverboard park (-67, 187).', why: 'Kickers, a halfpipe, rails and a bowl (src/world/west/hover.ts).',
    async setup(M, { G, g }) {
      const h = G.interactable('board_rack');
      G.place(h.pos.x, h.pos.z + 3, 0); await G.secs(0.3); h.onUse();
      G.cam(MPI + 0.5, 0.22, 1.0);
      g.input.stick = { active: true, ox: 86, oy: 724, x: 0, y: -1 };
      await G.secs(1.4); G.quiet();
    }, what: 'Rook rides the hoverboard across the painted slab of the hoverboard park, past the start line, with the quarter pipe at the left and the wooden bank ahead.' },
  { id: 'features/first-person-rifle', hour: 12.5, title: 'First person: a rifle aimed',
    where: 'Pallet Docks, aiming down the Rivet Rifle sights.', why: 'Aiming down sights always goes to first person (owner\'s ruling; docs/FIRST-PERSON.md).',
    async setup(M, { G, g }) {
      await MS.scopeMachine(G, g);
    }, what: 'Down the Rivet Rifle\'s scope at a Pallet Jack on the docks: its plates, tracks and forks fill the glass, and the eye is marked as the weak point.' },
  { id: 'features/fast-travel', use: 'pn:map-travel', title: 'Fast travel',
    where: 'A signal post terminal at any outpost, or Map, Travel.', why: 'A post unlocks on approach; travel is refused in combat, indoors or mid-run (docs/AAA-PLAN.md, Fast travel).', what: 'The Freight Atlas with Travel open: signal posts lit at Brasswick, Tallyline Post, Berth Nine and Cinder Gate, and three still unknown.' },
  { id: 'features/day-dawn', hour: 6.4, title: 'Day cycle: dawn', where: 'Crate Fields road (30, 6) looking east.',
    why: 'A full day and night cycle with a colour script per hour (src/world/environment.ts; docs/LOOK.md, Light).',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The Crate Fields at first light: a violet sky, orange haze on the cliffs and the long grass lit gold.' },
  { id: 'features/day-noon', hour: 12.5, title: 'Day cycle: noon', where: 'As above.', why: 'As above.',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot at half past twelve: a blue sky and white cliffs, the Great Stack\'s wheel and the Tallyline mast clear against them.' },
  { id: 'features/day-dusk', hour: 18.6, title: 'Day cycle: dusk', where: 'As above.', why: 'As above.',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot in the evening: a dull rose sky, and the mast and the outpost lamps coming on.' },
  { id: 'features/day-night', hour: 23, title: 'Day cycle: night', where: 'As above.', why: 'As above; night-shift robots come out.',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot at eleven at night: stars, blue moonlight on the road, lamps at the outpost and beams from the mast and the stack.' },
  { id: 'features/weather-rain', hour: 14, weather: 'rain', title: 'Weather: rain', where: 'As above.',
    why: 'Rain with rings on the ground and wet surfaces; Shock chains further (src/gfx/rain.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot at two in the afternoon in rain: grey cloud, the road wet enough to reflect the lamps, and Rook\'s cape blowing.' },
  { id: 'features/weather-storm', hour: 19.4, weather: 'storm', title: 'Weather: storm', where: 'As above, Storm Hour.',
    why: 'The storm quest turns the whole zone to an evening storm until four beacons are lit.',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot in Storm Hour: a near-black sky, heavy rain and the lamps running down the wet stones.' },

  // the story films, one still each up to the Titan; the ending is a spoiler and has only the card below
  { id: 'features/film-arrival', hour: 11, weather: 'clear', title: 'Story film: The first film: arrival',
    where: 'The first minutes of the game, on the road into Brasswick.', why: 'Twelve short films carry the story, staged with the game\'s own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).',
    async setup(M, { G, g }) { await MS.film(G, g, 'arrival', 9); }, what: 'Yardmaster Odell, on the street in Brasswick, takes on the new pair of hands: "Two spare hands. I\'ll take them."' },
  { id: 'features/film-theft', hour: 11, weather: 'clear', title: 'Story film: The theft of crate 412',
    where: 'Brasswick, after Odell\'s first job.', why: 'Twelve short films carry the story, staged with the game\'s own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).',
    async setup(M, { G, g }) { await MS.film(G, g, 'theft', 5); }, what: 'Crate 412 stands on the plaza on the back of a small walking robot while Tally counts the morning\'s freight and comes up one short.' },
  { id: 'features/film-crack', hour: 14, weather: 'clear', title: 'Story film: The crack in the span',
    where: 'After Gatecrasher, in the cliff over Brasswick\'s north street.', why: 'Twelve short films carry the story, staged with the game\'s own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).',
    async setup(M, { G, g }) { g.state.setFlag('shift_crack', 1); await MS.film(G, g, 'crack', 3.6); }, what: 'The new crack runs white across the rock face, and Odell wants the children out of the north street.' },
  { id: 'features/film-span', hour: 13, weather: 'clear', title: 'Story film: Hob under the span',
    where: 'Pallet Docks, before Big Pallet.', why: 'Twelve short films carry the story, staged with the game\'s own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).',
    async setup(M, { G, g }) { await MS.film(G, g, 'span', 6.5); }, what: 'Hob beside the broken span at Pallet Docks: "I\'m all right! Pass me that wedge."' },
  { id: 'features/film-storm', hour: 19.4, weather: 'storm', title: 'Story film: Storm Hour begins',
    where: 'Plumb Heights, before the beacons.', why: 'Twelve short films carry the story, staged with the game\'s own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).',
    async setup(M, { G, g }) { await MS.film(G, g, 'storm', 12); }, what: 'Rain at Plumb Heights, and Ines says to look at the robots\' feet: legs and wet stone, seen from the ground.' },
  { id: 'features/film-order', hour: 15, weather: 'clear', title: 'Story film: Brask\'s order',
    where: 'Slagworks, after the vault.', why: 'Twelve short films carry the story, staged with the game\'s own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).',
    async setup(M, { G, g }) { await MS.film(G, g, 'order', 6); }, what: 'Warden-Captain Brask at the Slagworks: "I signed the all-clear. I never sent relief."' },
  { id: 'features/film-reliable', hour: 14, weather: 'clear', title: 'Story film: Old Reliable and the roof',
    where: 'Rivet Row, after the props.', why: 'Twelve short films carry the story, staged with the game\'s own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).',
    async setup(M, { G, g }) { await MS.film(G, g, 'reliable', 11); }, what: 'Old Reliable between the roof props at Rivet Row, still holding, as Brask says: "You can put it down now."' },
  { id: 'features/film-rollcall', hour: 15, weather: 'clear', title: 'Story film: The roll call',
    where: 'After the gauntlet, with the crew.', why: 'Twelve short films carry the story, staged with the game\'s own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).',
    async setup(M, { G, g }) { await MS.film(G, g, 'rollcall', 7.7); }, what: 'The tally board marked BELOW, with one name tag left on it, and Brask beside it: "That one\'s mine."' },
  { id: 'features/film-warden', hour: 12, title: 'Story film: the Vault Warden',
    where: 'The Warden\'s hall, before the exam.', why: 'As above; a boss introduction plays in its own room.',
    async setup(M, { G, g }) {
      await MS.inside(G, g, 'vault', { vault_pass: 3 }, { level: 12 }); await MS.film(G, g, 'warden', 2.4);
    }, what: 'The Vault Warden in its hall, shield on its arm: "One last examiner. Mind the shield." The low lens crops its head on the wide frames.' },
  { id: 'features/film-titan', hour: 12, title: 'Story film: the Crate Titan',
    where: 'The arena, on the way in.', why: 'As above.',
    async setup(M, { G, g }) {
      G.level(20); g.arena.retry = false; g.hooks.enterArena();
      await G.until(() => g.interior === 'arena' && !g.travelling && g.player.controllable, 600);
      await MS.film(G, g, 'titan', 9.8);
    }, what: 'The Crate Titan between its two jacks under the roof beam, seen from the floor, with Rook\'s line: "Jacks first. Nobody moves alone."' },
  { id: 'features/odell-first-talk', hour: 9, fastPump: false, title: 'Odell\'s first job, spoken and captioned',
    where: 'Yardmaster Odell, Brasswick (-36, 4), on a new save.', why: 'The main road\'s lines are voiced, with the words on screen as they are said (src/systems/scene-voice.ts).',
    async setup(M, { G, g }) {
      const n = g.npcs.list.find((x) => x.id === 'quest1'), y = n.baseYaw;
      G.place(n.x + Math.sin(y) * 2.3, n.z + Math.cos(y) * 2.3, y + MPI); g.cameraRig.snap(y + MPI, 0.14); await G.secs(0.7);
      g.npcs.startTalk(n); await G.secs(1.8); g.panels.view.act('offer', 'q_welcome'); await G.secs(3.2);
    }, what: 'The first conversation, voiced: Odell close up, the line captioned, and the job card for First Day with its pay beside it.' },
  { id: 'features/courier-chase', hour: 11, title: 'After crate 412',
    where: 'Brasswick, First Day: follow the courier from the fountain to the east gate.',
    why: 'The first objective is a chase, not a fight: the courier keeps a few paces ahead and waits if the player stops (src/systems/courier.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(1); g.quests.accept('q_welcome');
      G.place(-24, 8, MPI / 2); G.camBehind(0, 5, 0.14, 1.05, 0.12); await G.secs(0.6);
      g.input.stick = { active: true, ox: 86, oy: 724, x: 0, y: -1 };
      await G.secs(1.7); G.quiet();
    }, what: 'Rook runs after crate 412, a few paces ahead under its own mark, toward the East Gate.' },
  { id: 'features/townsfolk', hour: 10, title: 'The people of Brasswick',
    where: 'The plaza by the fountain, (-18, -6).', why: 'Every townsperson was rebuilt with a face, hands and work clothes of their own (docs/v4/BUILD.md).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.place(-18, -6, MPI / 2); G.cam(MPI / 2 + 0.2, 0.04, 0.55); await G.secs(3.6); G.quiet();
    }, what: 'Rook by the fountain with townspeople and other adventurers: rebuilt faces, hands and work clothes, and the clock tower behind.' },
  { id: 'features/armourer-voss', hour: 10, title: 'A shopkeeper up close',
    where: 'Armourer Voss, Brasswick (-49, -8): Talk.', why: 'A talk brings the camera to the speaker, so the rebuilt faces are seen at arm\'s length (src/systems/npcs.ts).',
    async setup(M, { G, g }) {
      const n = g.npcs.list.find((x) => x.id === 'weapons'), y = n.baseYaw;
      G.place(n.x + Math.sin(y) * 2.3, n.z + Math.cos(y) * 2.3, y + MPI); g.cameraRig.snap(y + MPI, 0.14); await G.secs(0.7);
      g.npcs.startTalk(n); await G.secs(2.5);
    }, what: 'Armourer Voss behind the counter in an oilskin and braces, with what the shop does listed beside: weapons, kits and bolts, and buying salvage.' },
  { id: 'features/hero-day-one', hour: 10, title: 'Rook on day one',
    where: 'Brasswick plaza, level 1, before any shop.', why: 'What is bought shows on the hero: this still and the next are the same spot, before and after (src/systems/wardrobe.ts).',
    async setup(M, { G, g }) { await MS.hero(G, g); }, what: 'Rook as the game begins: an orange scarf, a plain steel shoulder and a work jacket.' },
  { id: 'features/hero-geared', hour: 10, title: 'Rook after the shops',
    where: 'The same spot at level 18: plate, boots and forge tiers from Pim, a keepsake from the pack.', why: 'As above.',
    async setup(M, { G, g }) {
      G.level(18); Object.assign(g.state.d.upgrades ??= {}, { armor: 5, boots: 3, forge: 5 });
      g.state.setFlag('wear_foreman'); g.state.setFlag('wear_big_pallet'); g.state.setFlag('wear_slot', 2); G.weapon('arc_cutter', 0); g.state.touch?.();
      await MS.hero(G, g);
    }, what: 'Rook from the same spot at level 18: a winged brass cap, banded plate on both arms, a steel chest and new boots.' },
  { id: 'features/tower-clock', hour: 10, title: 'The Brasswick clock',
    where: 'The clock tower at the west end of the plaza.', why: 'It stopped before the story starts; five paid repairs put its strike back (src/world/clock-house.ts, src/data/economy.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -46, 2, -70, 2, { pitch: -0.22, zoom: 1.2, off: 0.05 }); }, what: 'The Brasswick clock, bell and compass over the town arch, from the street below. The clock was stopped before the story starts.' },
  { id: 'features/clock-case', hour: 11, title: 'The clock\'s strike case',
    where: 'The foot of the clock tower (-69, 5).', why: 'Each part bought is fitted in the case in front of the player.',
    async setup(M, { G, g }) {
      g.state.setFlag('clock_repair', 3); g.state.d.scrip = 20000; g.state.touch?.();
      G.place(-66.4, 5, -MPI / 2); G.camBehind(-68.9, 4.9, 0.08, 0.7, 0.5); await G.secs(1.4); G.quiet();
    }, what: 'The clock\'s gilt case at the foot of the tower, with its gear train showing, and the next part to pay for on the prompt: the hammer arm.' },
  { id: 'features/bridge-haul', hour: 13, title: 'The bridge haul',
    where: 'Pallet Docks, the broken span at (71, 144), after Hob is clear.', why: 'A rescue worked by hand: throw the line, drive the wedge, then walk the rope back and tie it off twice (src/systems/span-haul.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(5);
      for (const f of ['shift_span', 'shift_hob', 'shift_wedge']) g.state.setFlag(f);
      g.state.setFlag('shift_span_haul', 1); g.quests.accept('q_bigpallet');
      await MS.vista(G, g, 68.5, 139.6, 71, 144, { pitch: 0.1, zoom: 1.2, level: 5 });
    }, what: 'The broken span at Pallet Docks half righted: Rook at the rope, Crew tools 1/2 over the load, wedges and tie points marked in yellow.' },
  { id: 'features/ending-card', use: 'pn:tally-finds', hour: 17.5, title: 'SPOILER: the completion card',
    where: 'After the last job of the main story.', why: 'The story ends on a card with the player\'s own record (src/ui/panels/ending.ts). Shown here once, and labelled, because it gives the ending away.',
    async setup(M, { G, g }) {
      // a staged save part way through its Tally Book, with every elite and boss down
      const d = g.state.d;
      G.level(20); g.state.setFlag('titan_dead'); g.state.setFlag('clock_repair', 5); g.state.setFlag('evt_cratefall', 4); d.playTime = 6 * 3600 + 24 * 60;
      for (const e of g.tally.entries) if (e.cat === 'wanted' && e.src.k === 'kill') d.kills[e.src.id] = e.src.n || 1;
      Object.assign(d.kills, { mite: 214, pallet: 96, drone: 71, welder: 58, riveter: 44, sentry: 37 });
      g.panels.close?.(); await G.secs(0.6); g.panels.open('ending', { first: false }); await G.secs(3);
    }, what: 'SPOILER. The card after the last film: Zone complete, Last Shift, the closing line, and the run\'s numbers with entry 412 ready to stamp. The numbers here are a staged save\'s.' },

  // ================================================================ golden
  // the golden frames, "now": each borrows its scene from tools/golden/scenes.js with that scene's
  // own seed, so a take frames the moment tools/golden.sh frames. The HUD is on, as in the start and
  // target columns they are measured against; golden/README.md is written from scenes.js.
  { id: 'golden/now/01-title-screen', use: 'golden:01-title-screen', seed: 1, dev: false, title: 'Golden frame 1: Title screen' },
  { id: 'golden/now/02-first-frame', use: 'golden:02-first-frame', seed: 2, dev: false, title: 'Golden frame 2: First frame after Start' },
  { id: 'golden/now/03-town-square-morning', use: 'golden:03-town-square-morning', seed: 3, title: 'Golden frame 3: Town square, morning' },
  { id: 'golden/now/04-market-street', use: 'golden:04-market-street', seed: 4, title: 'Golden frame 4: Market street and stalls' },
  { id: 'golden/now/05-dialogue-closeup', use: 'golden:05-dialogue-closeup', seed: 5, title: 'Golden frame 5: Dialogue close-up' },
  { id: 'golden/now/06-town-night', use: 'golden:06-town-night', seed: 6, title: 'Golden frame 6: Town at night' },
  { id: 'golden/now/07-blast-wall-gate', use: 'golden:07-blast-wall-gate', seed: 7, title: 'Golden frame 7: Blast Wall gate, looking east' },
  { id: 'golden/now/08-crate-fields-fight', use: 'golden:08-crate-fields-fight', seed: 8, title: 'Golden frame 8: Crate Fields fight, midday' },
  { id: 'golden/now/09-sword-finisher', use: 'golden:09-sword-finisher', seed: 9, title: 'Golden frame 9: Sword finisher, impact frame' },
  { id: 'golden/now/10-pallet-docks', use: 'golden:10-pallet-docks', seed: 10, title: 'Golden frame 10: Pallet Docks landmark' },
  { id: 'golden/now/11-plumb-heights-vista', use: 'golden:11-plumb-heights-vista', seed: 11, title: 'Golden frame 11: Plumb Heights vista' },
  { id: 'golden/now/12-slagworks-dusk', use: 'golden:12-slagworks-dusk', seed: 12, title: 'Golden frame 12: Slagworks at dusk' },
  { id: 'golden/now/13-rivet-row', use: 'golden:13-rivet-row', seed: 13, title: 'Golden frame 13: Rivet Row' },
  { id: 'golden/now/14-arc-field', use: 'golden:14-arc-field', seed: 14, title: 'Golden frame 14: Arc Field' },
  { id: 'golden/now/15-gate-elite-fight', use: 'golden:15-gate-elite-fight', seed: 15, title: 'Golden frame 15: Gate elite fight (Shift Boss Slag)' },
  { id: 'golden/now/16-night-shift-fields', use: 'golden:16-night-shift-fields', seed: 16, title: 'Golden frame 16: Night shift in the fields' },
  { id: 'golden/now/17-storm-beacon', use: 'golden:17-storm-beacon', seed: 17, title: 'Golden frame 17: Storm hour at a beacon' },
  { id: 'golden/now/18-rock-lookout', use: 'golden:18-rock-lookout', seed: 18, title: 'Golden frame 18: Rock lookout bench' },
  { id: 'golden/now/19-riding-course', use: 'golden:19-riding-course', seed: 19, title: 'Golden frame 19: Riding course, on horseback' },
  { id: 'golden/now/20-zipline-into-town', use: 'golden:20-zipline-into-town', seed: 20, title: 'Golden frame 20: Zipline into town' },
  { id: 'golden/now/21-vault-warden', use: 'golden:21-vault-warden', seed: 21, title: 'Golden frame 21: Training Vault, Warden' },
  { id: 'golden/now/22-gauntlet-wave', use: 'golden:22-gauntlet-wave', seed: 22, title: 'Golden frame 22: Gauntlet court, mid-wave' },
  { id: 'golden/now/23-crate-titan-phase2', use: 'golden:23-crate-titan-phase2', seed: 23, title: 'Golden frame 23: Crate Titan, phase 2' },
  { id: 'golden/now/24-hud-bag-panel', use: 'golden:24-hud-bag-panel', seed: 24, title: 'Golden frame 24: HUD and bag panel' },
  { id: 'golden/now/24b-hud-controls', use: 'golden:24b-hud-controls', seed: 24, title: 'Golden frame 24b: HUD and controls in play' },
];
if (typeof window !== 'undefined') window.MS = MS;   // clips.js uses the same helpers
if (typeof module !== 'undefined' && module.exports) module.exports = MEDIA_SHOTS;
