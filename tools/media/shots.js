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
    G.camBehind(px, pz, o.pitch ?? -0.13, o.zoom ?? 1.4, o.off ?? 0);
    await G.secs(1.5); G.quiet();
  },
  arm(G, g, lvl, weapon) { G.noCamps(); G.clearMobs(); G.level(lvl); G.weapon(weapon); g.player.invuln = 600; },
  /** hero at (52,-16) facing a robot `dist` m away, camera behind and to one side (tools/vfx/scenes.js) */
  async duel(G, g, kind, o = {}) {
    o = per(G, o);
    const yaw = o.yaw ?? 1.2, d = o.dist ?? 3.2, cx = o.x ?? 52, cz = o.z ?? -16;
    G.place(cx, cz, yaw);
    const m = G.spawn(kind, cx + Math.sin(yaw) * d, cz + Math.cos(yaw) * d, { level: o.level ?? 3, hpMul: o.hpMul ?? 30, ...(o.opts || {}) });
    if (o.extra) for (let i = 0; i < o.extra; i++) G.spawn(o.extraKind ?? 'mite', cx + Math.sin(yaw + 0.5 - i * 0.5) * (d + 1.5), cz + Math.cos(yaw + 0.5 - i * 0.5) * (d + 1.5), { level: 2, hpMul: o.hpMul ?? 30 });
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
};

/** the section READMEs' titles and intros (readme.mjs) */
const MEDIA_SECTIONS = {
  zone: ['The zone, segment by segment',
    'Every part of the 500 x 500 m map: Brasswick, the six combat bands east of the Blast Wall, the six field outposts, the peaceful west with its courses, the Training Vault, the gauntlet and the Crate Titan\'s arena, plus the map panel. Day unless the title says otherwise; a few at night or in a storm. Coordinates are game metres (x east, z south; the town is near (-30, 0), x > 0 is the combat half). Every frame is the phone tier (`?q=medium`), shot three times: portrait (402x874), landscape (874x402) and desktop (1440x900), each with that layout\'s HUD as a player sees it.'],
  golden: ['Golden frames', 'Twenty-five fixed shots that every art phase is measured against (tools/media/readme.room.mjs writes this page with their start and target frames).'],
  hud: ['The HUD',
    'The HUD in its contexts and every panel. Each panel and context is shown in portrait, landscape and desktop. The quick wheel and left-handed controls are touch-only and have two takes. The design and its rules are in `docs/HUD.md` (built from the study in `docs/HUD-STUDY.md`); the staging is borrowed from the HUD matrix (`tools/hud-matrix/states.js`, `tools/hud-matrix/panels.js`), so these frames match what `tools/hud-matrix.sh` checks.'],
  combat: ['Combat',
    'Weapons, skills, Overdrive, stagger and Broken, finishers, statuses, telegraphs, the robots and the bosses. The design contract with every number is `docs/COMBAT.md`. Each elite\'s signature mechanic and its tell, state by state, is in the [tell sheets](elites/README.md) under `elites/`. Frames are staged with the hero made invulnerable and the camera held, so they show the move, not a real fight\'s chaos; the clips show it moving. Each scene has portrait, landscape and desktop captures.'],
  features: ['Features',
    'One showcase per system: field quests, bounties and contracts, the Tally Book, After hours, simulated adventurers, chat, zone events, emotes, mounts, first person, fast travel, the day cycle and weather, and the loading screen. Where a feature is better seen moving, the clip is in `../clips/`. Each scene has portrait, landscape and desktop captures.'],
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
    what: "The brass orrery fills the middle of the fountain, with Rook facing it from the dark stone paving. Brasswick’s masonry towers and timbered houses rise on either side." },
  { id: 'zone/brasswick-market', use: 'golden:market-street', title: 'Brasswick, the market street',
    where: 'South-west quarter of Brasswick, hero at (-45, -24); 10:30.',
    why: 'Dense, readable props at walking pace: stalls, awnings, crates (docs/LOOK.md, Materials).',
    what: "Rook passes a tree planter and striped working stalls on the cobbles. The market vendors stand under the limestone wall and its roofed bastion." },
  { id: 'zone/brasswick-stable', hour: 9.5, title: 'Brasswick, the stable and paddock',
    where: 'West side of town, Stable Hand Wren at (-86, 32); the loaner horse is here.',
    why: 'Mounts start here: the stable hand lends the horse (src/world/west/mounts.ts). The paddock leads out to the riding course.',
    async setup(M, { G, g }) { await MS.vista(G, g, -74, 22, -88, 36, { pitch: 0.08, zoom: 1.3 }); }, what: "Rook stands by the timber paddock fence outside Brasswick’s stable. A yard worker, roof pennant and an opening through the stone wall stand against the distant mountain." },
  { id: 'zone/brasswick-trophy-wall', hour: 16, title: 'Brasswick, the trophy wall and contract board',
    where: 'East end of the plaza, trophy wall at (-11, 12), contract board at (-11, -12).',
    why: 'The kill-contract board pays for each enemy kind; the first kill of each hangs a trophy here with a joke title (ZONE-DESCRIPTION.md, Quests and economy; src/world/trophies.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -20, 9, -11, 12, { pitch: 0.06, zoom: 1.1, off: 0.2 }); }, what: "The Yard Trophies panel displays round brass plaques under a tiled canopy. A yellow objective marker, passers-by and the signal post frame the working courtyard." },
  { id: 'zone/brasswick-night', use: 'golden:town-night', title: 'Brasswick at night',
    where: 'Main street, hero at (-60, 0) looking east; 22:00.',
    why: 'Night is lit by the town itself: lanterns, windows and a baked lamp map (docs/LOOK.md, Light; AAA-PLAN run 2).',
    what: "Lamps light the BRASSWICK lettering and masonry arch at night. Their warm reflections follow the wet cobbles under the portcullis." },
  { id: 'zone/brasswick-storm', hour: 19.4, weather: 'storm', title: 'Brasswick in a storm',
    where: 'The plaza during Storm Hour (a quest turns the zone to an evening storm until four beacons are lit).',
    why: 'Weather changes the whole zone: rain, wet ground, lightning and a dark grade (src/world/environment.ts, src/gfx/rain.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -14, 4, -45, 0, { pitch: 0.05, zoom: 1.3 }); }, what: "Rain streaks run across the plaza. The clock tower and orrery fountain frame Rook while warm window and street light catches the wet paving." },
  { id: 'zone/east-gate', use: 'golden:blast-wall-gate', title: 'The Blast Wall gate, looking east',
    where: 'Brasswick east gate, hero at (-1.5, 0); 15:00. The west half is peaceful, the east is combat.',
    why: 'The one way across into the combat half, framed as a threshold with the bands beyond (ZONE-DESCRIPTION.md, Shape).',
    what: "Rook stands beneath the deep limestone vault of the east gate. The teeth of the raised portcullis frame the Great Stack and paired smelter chimneys across the road." },
  { id: 'zone/skyline-from-town', hour: 17.2, title: 'The skyline from town',
    where: 'Brasswick’s eastern wall walk at (7, -25), reached by the service stair from the north wall.',
    why: 'Sky traffic, the freighter lanes and far landmarks make the zone feel part of a bigger world (src/world/vista/, AAA-PLAN phase 7).',
    async setup(M, { G, g }) { await MS.vista(G, g, 7,-25, 104,-6, { y:13.06,pitch:0.0,zoom:1.07 }); }, what: "From the eastern parapet, Rook can see the paired chimney stacks and raised freight jib in the valley. Cargo hangs from the flying carriers crossing the evening sky." },

  // the six bands
  { id: 'zone/crate-fields', hour: 10.5, title: 'Band 1: the Crate Fields (L1-3)',
    where: 'Just east of the Blast Wall, hero at (30, 6) looking east toward the Great Stack (91, -8).',
    why: 'The first band: open meadow, crate stacks and Crate Mites, soft and readable for a level 1 hero (ZONE-DESCRIPTION.md, The east).',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: "A nailed freight crate and wildflowers flank the road. The Great Stack rises beside a marked gate, with the limestone escarpment behind it." },
  { id: 'zone/crate-fields-fight', use: 'golden:crate-fields-fight', title: 'Band 1: a fight in the Crate Fields',
    where: 'Crate Fields beside Tallyline Post, (80, 0), three Crate Mites; 12:30.',
    why: 'Golden frame 8: grass, robots and the HUD in a fight (docs/AAA-PLAN.md section 3).', what: 'A level 1 hero fighting a Crate Mite beside a crate stack on the field road; a red attack ring on the ground, the target frame (1 Crate Mite) at the top, the quest tracker and minimap.' },
  { id: 'zone/crate-fields-night', use: 'golden:night-shift-fields', title: 'Band 1 at night: the night shift',
    where: 'Field road at (40, 6) looking east; 23:30. Night-shift robots spawn after dark.',
    why: 'Some enemies only come out at night; night variants are a little tougher and must stay readable (ZONE-DESCRIPTION.md).', what: "Two night-shift machines occupy the wet road beneath the Great Stack. Their working lamps and the red attack warning remain visible on the dark paving." },
  { id: 'zone/pallet-docks', use: 'golden:pallet-docks', title: 'Band 2: the Pallet Docks (L4-6)',
    where: 'North-east, hero at (46, 184) looking south over the cranes; 11:00.',
    why: 'Hard surfaces and container stacks: the docks band of Pallet Jacks, gated by Big Pallet.', what: "An inset rail curves through the stone loading yard. An oak bridge crane lifts a green freight box between two stacks, with the tower crane beyond it." },
  { id: 'zone/pallet-docks-night', hour: 22.5, title: 'Band 2 at night',
    where: 'Pallet Docks at (70, 150) looking north-east; 22:30.',
    why: 'Floodlights and lamp heads carry the docks at night (docs/LOOK.md, Light).',
    async setup(M, { G, g }) { await MS.vista(G, g, 66, 140, 100, 185, { pitch: 0.06, zoom: 1.3, level: 5 }); }, what: "The dock lamps throw warm pools of light onto the wet loading yard. The crane and the rock wall recede into the blue night." },
  { id: 'zone/plumb-heights', use: 'golden:plumb-heights-vista', title: 'Band 3: Plumb Heights (L7-9)',
    where: 'High ground around the plumb tower (206, 174); 16:00.',
    why: 'Height and depth: the band with long views and Plumb Drones, gated by Plumb Line Prime.', what: "A hinged oak tripod holds a brass weight over its engraved dial. The worn survey path leads toward the Great Plumb, with field standards on its timber legs and banded sandstone mesas behind it." },
  { id: 'zone/slagworks', hour: 13, title: 'Band 4: the Slagworks (L10-12) by day',
    where: 'Inside the service gate, hero at (140, 8) looking east over the slag floor.',
    why: 'Heat and industry: Welder Units on slag ground where Burn is stronger (docs/COMBAT.md, statuses).',
    async setup(M, { G, g }) { await MS.vista(G, g, 136, 8, 175, -4, { pitch: 0.05, zoom: 1.3, level: 11 }); }, what: "Rook follows the dark haul lane beside the furnace. The curb separates the wheel tracks from the pale loading apron, and the quarry face rises beyond the signal lantern." },
  { id: 'zone/slagworks-dusk', use: 'golden:slagworks-dusk', title: 'Band 4: the Slagworks at dusk',
    where: 'Hero at (146, -3) looking east; 18:18.',
    why: 'Golden frame 12: emissive slag, furnace glow and heat haze against the evening.', what: 'The late sun picks out the joints in the freight-road flags. Water collects along the verge beside the furnace platform. The lift entrance is visible beyond the bend.' },
  { id: 'zone/rivet-row', use: 'golden:rivet-row', title: 'Band 5: Rivet Row (L13-15)',
    where: 'South-east, hero at (174, -144) looking north-east; 14:00.',
    why: 'Industrial detail at street scale: gantries and riveted plate, the Riveters\' band, gated by Old Reliable.', what: "Rook crosses a rail siding below iron gantries. The yard holds a loaded wagon, stacked plate and pipework, with the rock face visible beyond the works." },
  { id: 'zone/arc-field', use: 'golden:arc-field', title: 'Band 6: the Arc Field (L16-18)',
    where: 'South, hero at (80, -178) looking west; 13:00.',
    why: 'The last band: coils and arcs of energy, Arc Sentries, Foreman Unit 7 at its gate.', what: "The ribbed porcelain power bushings rise over cable trenches. Rook stands on the pale yard paving with the Titan gate visible through the electrical works." },
  { id: 'zone/arc-field-storm', use: 'golden:arc-field', hour: 19.5, weather: 'storm', title: 'Band 6 in a storm',
    where: 'Arc Field, hero at (80, -178) looking west, Storm Hour.',
    why: 'Shock chains further in rain and storm (docs/COMBAT.md), and the coils read best against a dark sky.',
    what: "Rain cuts across the porcelain bushings and cable trenches at Arc Field. The electrical discharge lights the wet yard beneath a dark cloud bank." },
  { id: 'zone/storm-beacon', use: 'golden:storm-beacon', title: 'Storm Hour at a beacon',
    where: 'Beacon 1 on the northern causeway (-11, 146), one beacon lit; 19:24, storm.',
    why: 'Golden frame 17: the storm quest lights four beacons across the zone to end it.', what: 'Storm Hour on the northern causeway: rain across a lit lighthouse-like beacon, wet boards, a dark storm sky with sun breaking low.' },

  // the six field outposts (src/data/outposts.ts)
  { id: 'zone/outpost-tallyline', hour: 11, title: 'Outpost, band 1: Tallyline Post',
    where: '(64, -14), Crate Fields. Giver Tally Brock, vendor Dobbs.',
    why: 'A semaphore and a lantern mark the place where rookies pick up work and unlock the dispatch post.',
    async setup(M, { G, g }) { await MS.camp(G, g, 64, -14, 0.28, { level: 2 }); }, what: "Rook reaches the semaphore from the stone haul road. The twin paddles, oil lantern and striped pennant silhouette against the sky above the meadow stalls." },
  { id: 'zone/outpost-berth-nine', hour: 11, title: 'Outpost, band 2: Berth Nine',
    where: '(76, 101), Pallet Docks. Giver Marlo Venn, vendor Jessa Pike.',
    why: 'The dispatch post and the gear at ground level identify the work done in this camp.',
    async setup(M, { G, g }) { await MS.camp(G, g, 76, 101, -1.18, { level: 5 }); }, what: "The semaphore stands to the left of the supply stall. The camp’s striped pennant and yellow canvas carry through to the barrels and loading yard below the cliffs." },
  { id: 'zone/outpost-benchmark', hour: 15, title: 'Outpost, band 3: Benchmark Camp',
    where: '(172, 132), Plumb Heights. Giver Ilse Marrow, vendor Fennick.',
    why: 'The dispatch post and the gear at ground level identify the work done in this camp.',
    async setup(M, { G, g }) { await MS.vista(G, g, 160, 145, 172, 132, { pitch: 0.1, zoom: 1.4, level: 8 }); }, what: "Brass surveying rings encircle the signal post below the lantern. The camp sits in red earth among range markers, a small fire and striped canvas against the bluffs." },
  { id: 'zone/outpost-cinder-gate', hour: 19.2, title: 'Outpost, band 4: Cinder Gate at dusk',
    where: '(198, -17), Slagworks. Giver Okoro Hale, vendor Cass Ember.',
    why: 'The warm signal lamp and hearth guide the return along the wet slag road at dusk.',
    async setup(M, { G, g }) { await MS.camp(G, g, 198, -17, 0.36, { level: 11 }); }, what: "The stoker’s signal post, with four flared louvres beneath its lantern, rises above the wet cobbles. Furnace light reflects across the camp at dusk." },
  { id: 'zone/outpost-linemans-rest', hour: 12, title: 'Outpost, band 5: Lineman\'s Rest',
    where: '(186, -166), Rivet Row. Giver Pell Quarry, vendor Old Tamsy.',
    why: 'The dispatch post and the gear at ground level identify the work done in this camp.',
    async setup(M, { G, g }) { await MS.camp(G, g, 186, -166, -1.21, { level: 14 }); }, what: "Hoist wheels flank a crosshead beneath the post lantern. Rook faces the supply yard with its blue-and-cream awning and the pale rock wall beyond." },
  { id: 'zone/outpost-last-light', hour: 22.5, title: 'Outpost, band 6: Last Light at night',
    where: '(22, -100), Arc Field. Giver Sorrel Vey, vendor Wick.',
    why: 'The signal lantern marks the safe camp among the power lines after dark.',
    async setup(M, { G, g }) { await MS.camp(G, g, 22, -100, 2.0, { d: 14, pitch: -0.24, off: 0.13, level: 17 }); }, what: "The lantern and suspended ceramic insulators rise above Rook against the stars. The hearth and blue yard lights reflect off the wet road beside the wall." },

  // the west
  { id: 'zone/west-range', hour: 10, title: 'The west: the weapon range',
    where: '(-69, -90), north-west of town. Practice dummies and long lanes; Target Rush at (-84, -75).',
    why: 'Somewhere safe to learn every weapon (ZONE-DESCRIPTION.md, The west; src/world/west/range.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -60, -78, -75, -100, { pitch: 0.12, zoom: 1.3 }); }, what: "The range lanes run from marked targets to a water tower, backed by autumn trees and grey quarry peaks." },
  { id: 'zone/west-riding-course', use: 'golden:riding-course', title: 'The west: the riding course, on horseback',
    where: 'Riding course (-125, 82), loaner horse from the stable; 16:30.',
    why: 'Golden frame 19: rings, jumps and a lap timer for the horse (src/world/west/riding.ts).', what: "Rook rides the loaner horse toward the first brass hoop on the lakeshore. The lap timer and ring count appear above the water." },
  { id: 'zone/west-physics-yard', hour: 11, title: 'The west: the physics yard',
    where: '(-145, -100). Pressure plates, crates, see-saws, a ball run; lever at (-125, -117).',
    why: 'A toy box for the physics engine (Rapier): plates open a gate, crates tumble (src/world/west/physics.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -128, -92, -150, -104, { pitch: 0.18, zoom: 1.3,
      // the yard's sign stood beside the camera and filled a quarter of a wide frame: step past it
      l: { at: [-134, -95.3] }, d: { at: [-134, -95.3] } }); }, what: "Loose crates sit on the stone and iron paving. The Lock-up gate and its mechanical scale stand at left, with a seesaw and ramps in the yard." },
  { id: 'zone/west-zipline', use: 'golden:zipline-into-town', title: 'The west: the long zipline into town',
    where: 'From the tower at (-52, 30 m up, -159) down into Brasswick; 16:30.',
    why: 'Golden frame 20: speed and a composed view of the town on the way in.', what: "Rook hangs from the cable above Brasswick. Slate and clay roofs, lit workshop signs and crenellated walls pass underneath." },
  { id: 'zone/west-climb-yard', hour: 14, title: 'The west: the climb yard',
    where: '(-204, -62): scramble wall, ladders, rope bridges; the summit ledge at (-230, -76).',
    why: 'Vertical play in the peaceful half (src/world/west/climb.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -186, -52, -212, -68, { pitch: 0.2, zoom: 1.35 }); }, what: "A posted route marks the Summit Climb. A cut-stone arch, raised platforms and cable work stand against the quarried face just beyond the approach." },
  { id: 'zone/west-rock-lookout', use: 'golden:rock-lookout', title: 'The west: the Rock lookout',
    where: 'The bench on the Rock (-179, 39 m up, -199), with its vista camera; 15:30.',
    why: 'Golden frame 18: the zone\'s big vista, earned by a climb.', what: "From the Rock’s bench, the range and its water tower sit below a long aqueduct. Quarry cliffs rise across the valley in the afternoon light." },
  { id: 'zone/west-hover-park', hour: 15, title: 'The west: the hoverboard park',
    where: '(-67, 187), south-west of town; the board rack is at (-40, 159).',
    why: 'Kickers, a halfpipe, rails and a bowl for the hoverboard (src/world/west/hover.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -50, 190, -70, 188, { pitch: 0.3, zoom: 1.6 }); }, what: "A black iron rail runs across the pale apron. Beyond the curved ramps stand the open drying shop and the kiln chimney." },
  { id: 'zone/west-movers-run', hour: 13, title: 'The west: the movers run',
    where: '(-70, 96): moving platforms, lifts and conveyors.',
    why: 'A timed platform course (src/world/west/moversrun.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, -70, 80, -70, 100, { pitch: 0.3, zoom: 1.6 }); }, what: "A lamp-framed sign marks the paved approach to Movers Run. The coolant reflects the platforms and the five stone spans that carry the return pipe on the far bank." },

  // interiors and set pieces
  { id: 'zone/vault-portal', hour: 12, title: 'The Training Vault portal',
    where: 'Slagworks edge, portal at (215, 8).',
    why: 'The mini dungeon sits physically inside the zone cube, underground, reached by a portal (ZONE-DESCRIPTION.md, Shape).',
    async setup(M, { G, g }) { await MS.vista(G, g, 203, 4, 215, 8, { pitch: 0.06, zoom: 1.2, level: 12 }); }, what: 'The stone-arched Training Vault lift stands on the Slagworks landing. Its iron gates stay closed until Ines issues a keycard.' },
  { id: 'zone/vault-warden-hall', use: 'golden:vault-warden', title: 'The Training Vault: the Warden\'s hall',
    where: 'Fourth room of the vault, underground at (200, -54, -60).',
    why: 'Golden frame 21: interior light; the vault is a puzzle, a fight, a climb and the Vault Warden (src/world/vault.ts).', what: 'Rook faces the Warden inside the brass examination ring. Round columns flank the gallery doors, with amber lights under the timber roof.' },
  { id: 'zone/gauntlet', hour: 13, title: 'The gauntlet courts',
    where: 'Inside Court I, just through the south door. The start console is at (88, -203).',
    why: 'Wave survival in three sealed courts, five waves, an elite in the middle waves (ZONE-DESCRIPTION.md, The east).',
    async setup(M, { G, g }) { await MS.vista(G, g, 88, -196.3, 87, -214, { pitch: -0.12, zoom: 1.08, level: 18, y: 0.83 }); }, what: "Rook faces the central floor markings of Court I. The guild’s banners and spectator arcade line the north wall below the quarry face." },
  { id: 'zone/gauntlet-wave', use: 'golden:gauntlet-wave', title: 'The gauntlet, mid-wave',
    where: 'Court A, a wave running; 13:00.',
    why: 'Golden frame 22: crowd combat.', what: "Rook fights Crate Mites on the flagstone ring in Court I. The red attack marks, damage numbers and wave counter show the first wave in progress." },
  { id: 'zone/titan-door', hour: 16, title: 'The boss portal to the Crate Titan',
    where: 'Arc Field: the Titan yard at (24, -118), its freight lift against the inner wall at (21, -116). The yard\'s door opens after the first gauntlet clear.',
    why: 'A raid door: the arena is hidden, reached through this portal (ZONE-DESCRIPTION.md).',
    async setup(M, { G, g }) { G.level(20); g.state.setFlag?.('gauntlet_clear'); await MS.vista(G, g, 26.9, -118.1, 21.3, -115.7, { pitch: -0.08, zoom: 1.12 }); }, what: "Rook faces the Titan Works freight lift against the yard's inner wall, its sign reading Test Hall and Freight Lift between two lanterns. Weak: the lift's timber doors show shut; the staging sets the gauntlet-clear flag after the yard is built, and the lift reads that flag only when it is built." },
  { id: 'zone/titan-arena', use: 'golden:crate-titan-phase2', title: 'The Crate Titan\'s arena',
    where: 'The arena interior at (80, -179, -120), phase 2 of the fight.',
    why: 'Phase two strips the chest shutters from the Titan and exposes the working firebox.', what: "The Unpacked Titan faces Rook across the iron runway. High windows light the hall behind it, and a red attack warning covers the floor between them." },
  { id: 'zone/map', use: 'pn:map', title: 'The zone map',
    where: 'Menu tray, Map (or M on a desktop). A bottom sheet on an upright phone; a window in landscape and on a desktop.',
    why: 'The whole zone at a glance: bands with their levels, gates, camps, courses (src/ui/map.ts; docs/HUD.md, Panels).', what: 'The map panel (a bottom sheet in portrait, a window in landscape and desktop): Brasswick with its gates, the west courses (physics yard, weapon range, riding course, movers run), the gates into Crate Fields and Pallet Docks, the tracked quest pinned top left. It opens on the player\'s surroundings; pinch or the +/- buttons show the whole zone.' },

  // ================================================================ hud
  { id: 'hud/exploring', use: 'hm:town-idle', views: ['p', 'l', 'd'], title: 'Exploring',
    where: 'Brasswick plaza, level 3, first quest tracked, a Talk prompt up.',
    why: 'Out of a fight the HUD is nearly empty: health, the quest line, minimap, menu glyph, and the thumb cluster at rest (docs/HUD.md, Principles 5-7).', what: "In Brasswick, the player’s bars and tracked quest sit opposite the minimap. The brass waypoint remains visible over the plaza while the contextual controls leave room for the town." },
  { id: 'hud/fighting', use: 'hm:fight-target', views: ['p', 'l', 'd'], title: 'Fighting',
    where: 'Crate Fields (40, 6), level 6, a Crate Mite targeted, a skill just used.',
    why: 'In a fight the quest line goes, the target frame with its stagger meter comes, and only the moves a thumb needs are drawn (docs/HUD.md, Layouts).', what: 'A Broken Crate Mite with damage numbers flying, the target frame and its stagger bar at the top, and the action cluster in the corner. Portrait, landscape and desktop share the layout, scaled to the safe area; on desktop the buttons become a key-hinted bar along the bottom.' },
  { id: 'hud/boss-clock', use: 'hm:boss-clock', views: ['p', 'l', 'd'], title: 'A boss on a clock',
    where: 'Foreman Unit 7 staged in the Crate Fields, with its deadline running.',
    async setup(M, { G, g }) {
      const foreman = g.mobs.list.find((m) => m.kind === 'foreman');
      if (foreman) { G.camTrack(foreman, 0.12, 1.02, 0.10); await G.frames(12); }
    },
    why: 'Elites and bosses put their phase, state chip and the answer under the boss bar, so the mechanic reads with the sound off (docs/HUD.md, Elites and bosses on the frame).', what: "Foreman Unit 7 advances while its Deadline bar counts down. The mechanic’s timer and the instruction to break it before the whistle sit under the boss health bar." },
  { id: 'hud/elite-shield', use: 'hm:elite-shield', title: 'A gate elite in its shell',
    where: 'Gatecrasher staged in the Crate Fields with its larvae out.',
    why: 'The state chip and a one-line answer sit under the target frame; the elite\'s introduction runs in the notice lane (docs/HUD.md).', what: "Gatecrasher’s shield facets protect its timber shell while its larvae are alive. The Shelled state and larva count appear under the target bar with the instruction to sweep them." },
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
    why: 'A ranged weapon swaps the cluster: fire takes attack\'s seat, aim the inner arc, reload beside fire (docs/HUD.md, Shooter stance; docs/COMBAT.md, Shooter stance).', what: 'A Rivet Rifle from the hip at a Pallet Jack, in first person as every ranged weapon now is: a small crosshair and the round count (5/5), fire in the attack seat with aim (a white reticle) and the skills around it.' },
  { id: 'hud/shooter-aimed', hour: 12.5, views: ['p', 'l', 'd'], title: 'Shooter stance, aimed down sights',
    where: 'Pallet Docks. Equip a Rivet Rifle, fire two rounds and aim down sights.',
    async setup(M, { G, g }) { await MS.scopeMachine(G, g, true); },
    why: 'Aiming down sights always goes to first person, from either view (owner\'s ruling, docs/AAA-PLAN.md section 2).', what: "The Rivet Rifle scope frames the dock crawler’s eye and lifting forks. The target bar sits above the scope. The touch layouts keep the fire, aim and reload controls within reach." },
  { id: 'hud/first-person', hour: 12.5, title: 'First person, sword drawn',
    where: 'Crate Fields (52, -16), a Pallet Jack ahead. Settings, Camera, View, or the V key.',
    why: 'The whole game plays in first person too: the hero\'s own body, hands and weapon in view (docs/FIRST-PERSON.md).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 6, 'shop_blade');
      await MS.duel(G, g, 'pallet', { dist: 4 });
      g.view.apply('first', true); g.state.d.settings.view = 'first';
      G.camFree(); await G.secs(0.8);
      await G.tap('attack', 3); await G.secs(0.22); G.quiet();
    }, what: 'First person with a sword in the Crate Fields: the blade crosses the lower half of the frame toward a Pallet Jack, and the HUD does not change. The sword is the only part of the hero you see.' },
  { id: 'hud/mounted', use: 'golden:riding-course', title: 'Riding',
    where: 'On the loaner horse at the riding course (-125, 82), lap timer running.',
    why: 'Riding is its own HUD context: no fight buttons, a dismount, the sprint (docs/HUD.md, Principle 6).', what: 'On the horse on the riding course: the action cluster collapses to stick, dismount and jump; the lap timer and the ring count sit under the bars.' },
  { id: 'hud/quick-wheel', use: 'hm:wheel-open', views: ['p', 'l'],
    single: 'The quick wheel is a touch control, opened from the weapon chip; a desktop has hotbar keys and the micro menu instead (docs/HUD.md).',
    title: 'The quick wheel',
    where: 'Long-press the weapon chip.',
    why: 'Rare actions live in one wheel: kit, mount, emote, chat, the view toggle (docs/HUD.md, Principle 5).', what: 'The quick wheel opened from the cluster: the second weapon (Trainer Bow), Holster, Heal kit, Emote, Chat and First person as labelled round buttons on an arc. The actions that are not needed every second live here, not on the screen.' },
  { id: 'hud/menu-tray', use: 'hm:tray-open', views: ['p', 'l', 'd'], title: 'The menu tray',
    where: 'Tap the menu glyph (top right on a phone; the micro menu on a desktop).',
    why: 'Five panels behind one glyph instead of five buttons on screen (docs/HUD.md, Panels).', what: 'The menu tray from the top right: Pack, Quests, Map, Character, Tally and Settings, with the time, the place, the scrip and the level and XP. On desktop the frame shows no tray: the same buttons sit at the right end of the bottom bar with their keys.' },
  { id: 'hud/peak-cluster', use: 'hm:hurt-overdrive', title: 'The cluster at its peak',
    where: 'Level 12 melee, hurt with kits left and Overdrive full.',
    why: 'The action budget\'s worst case: seven buttons, Overdrive on its own seat with a gold pulse (docs/HUD.md, Principle 1).', what: 'A fight with every button lit: skills, dash, the Overdrive button glowing gold because the meter is full, a Crate Mite inside its red attack ring.' },
  { id: 'hud/level-1', use: 'hm:level1-locked', title: 'Level 1: what is locked is not drawn',
    where: 'A fresh level 1 hero in the Crate Fields.',
    why: 'No padlocks: the third skill and Overdrive take no space until they open (docs/HUD.md, Principle 4).', what: 'A level 1 player at the Great Stack: no skill buttons, no Overdrive, no dash, because nothing locked is drawn. The cluster grows as the player levels.' },
  { id: 'hud/busy-fight', use: 'hm:busy-fight', title: 'A busy fight',
    where: 'Toasts, a level, a zone name, a streak and a tip raised at once.',
    why: 'The notice lane shows one thing at a time and the feed two, so a busy moment never stacks text over the fight (src/ui/notices.ts).', what: 'A Crate Mite and a Pallet Jack at once, the LEVEL 3 banner (\'Health and energy restored\') over the fight. The banner sits high so it does not cover the robots.' },
  { id: 'hud/lefty', use: 'hm:lefty-fight', views: ['p', 'l'], title: 'Left-handed',
    single: 'Left-handed controls are a touch setting (Settings, Touch): a desktop has keys and a mouse, with no stick or thumb cluster to mirror.',
    where: 'Settings, Controls, Left-handed.',
    why: 'Every slot mirrors; the stick and the cluster trade corners (docs/HUD.md, Left-handed).', what: 'The left-handed layout in landscape: the action cluster on the left, the stick on the right, the minimap moved to match; a Crate Mite in its red ring.' },
  { id: 'hud/bag', use: 'pn:bag-items', views: ['p', 'l', 'd'], title: 'Panel: the pack',
    where: 'Menu tray, Pack (I on a desktop).',
    why: 'One frame for every screen: a bottom sheet on an upright phone, a window on its side and on a desktop (docs/HUD.md, Panels).', what: 'The pack on the items tab: 8 of 16 slots, the Repair Kit selected with its uses, sale price and Use and Sell buttons. Portrait is a bottom sheet, landscape a side panel, desktop a window.' },
  { id: 'hud/bag-gear', use: 'pn:bag-gear', title: 'Panel: weapons compared',
    where: 'Pack, a weapon selected.', why: 'A weapon is compared against the one in hand before it is equipped.', what: 'The pack\'s gear tab: five weapons in a row, the Rebar Pike selected and compared with the Bandsaw Saber in hand (-10 power), with Equip slot 1 and Equip slot 2.' },
  { id: 'hud/character', use: 'pn:char-overview', views: ['p', 'l', 'd'], title: 'Panel: character',
    where: 'Menu tray, Character (P on a desktop).', why: 'The hero, stats and records.', what: 'The character overview: Rook, level 12, the weapons in hand and in slot 2, kits, and the attribute list with where each number comes from (health from level and plate, attack from the weapon and level).' },
  { id: 'hud/loadout', use: 'pn:char-loadout', title: 'Panel: loadout',
    where: 'Character, Loadout.', why: 'Two weapons and three skill slots each; skill names live here, not on the buttons (docs/HUD.md, Principle 3).', what: 'The loadout tab for the Bandsaw Saber: five skills with cost and cooldown, each put on button 1, 2 or 3; Bladestorm shown as the Overdrive.' },
  { id: 'hud/perks', use: 'pn:char-perks', title: 'Panel: perks',
    where: 'Character, Perks.', why: 'Perk trees with points from levels, Field Training and the Tally Book (docs/AAA-PLAN.md, Perk points).', what: 'The perks tab: 11 points to spend, the Vanguard tree (Breakpoint, Shoulder Check, Riposte, Iron Stance, Second Wind, Last Stand) with Learn buttons and the point cost of the locked rows.' },
  { id: 'hud/quests', use: 'pn:quests-active', title: 'Panel: quests',
    where: 'Menu tray, Quests (L on a desktop).', why: 'Active quests, one tracked; the tracked one drives the waypoint.', what: 'The quest log: First Day on the Yard tracked, its step (Crate Mites broken 0/5), the reward (XP, scrip, two repair kits) and Tracking, Map and Abandon.' },
  { id: 'hud/map-travel', use: 'pn:map-travel', title: 'Panel: fast travel over the map',
    where: 'Map, Travel; or a signal post terminal.', why: 'Signal posts unlock on approach; four lit, three unknown here (docs/AAA-PLAN.md, Fast travel).', what: 'The map with the signal posts listed for travel: Brasswick, Tallyline Post, Berth Nine and Cinder Gate lit with a Travel button, the posts not yet reached shown as Unknown.' },
  { id: 'hud/tally-book', use: 'pn:tally-finds', title: 'Panel: the Tally Book',
    where: 'Menu tray, Tally.', why: 'One log of 154 finds across twelve kinds (the plan named 155), with a clue for each missing entry (docs/AAA-PLAN.md, Collections).', what: 'The Tally Book on its finds tab: 62 of 154 entered (40%), counts per kind (cogs, vistas, caches, secrets, posts, elites, rares, medals, trophies, arms, shifts, places) and the vista list for Brasswick and the west.' },
  { id: 'hud/tally-sets', use: 'pn:tally-sets', title: 'Panel: Tally Book sets',
    where: 'Tally, Sets.', why: '18 sets pay scrip, items, titles, perk points; never XP.', what: 'The Tally Book\'s sets: 3 of 18 paid, bars for \'Every cog in the yard\', \'Every elite and boss\', \'Every vista\', \'A medal on every course\', each with its title, perk point and scrip reward.' },
  { id: 'hud/settings', use: 'pn:settings', title: 'Panel: settings',
    where: 'Menu tray, Settings.', why: 'Controls first; camera, aiming, display, sound, comfort and game follow.', what: 'Settings on its first tab (Touch on a phone: left-handed controls and vibration; Keys on a desktop), the ranged layout (Orbit, a phone\'s default, or Classic, a desktop\'s) and a How to Play list (move, look, attack, skills, Overdrive, roll and jump, target).' },
  { id: 'hud/settings-comfort', use: 'pn:settings-comfort', title: 'Panel: comfort settings',
    where: 'Settings, Comfort.', why: 'Motion, shake, head bob and flashes, for first person especially (docs/FIRST-PERSON.md, Comfort settings).', what: 'The Comfort tab: reduce motion, screen shake, head bob and its amount, and flash strength. Each slider says what it changes.' },
  { id: 'hud/shop', use: 'pn:shop', title: 'Panel: the armourer',
    where: 'Armourer Voss, Brasswick (-49, -8).', why: 'Weapons unlocked by level, priced in Scrip (ZONE-DESCRIPTION.md, Quests and economy).', what: 'The armourer\'s weapons tab: Shop Blade and Bandsaw Saber owned with slot buttons, Arc Cutter locked until level 15, Rebar Pike, and a Jackhammer Lance for 1,400 scrip.' },
  { id: 'hud/tinker', use: 'pn:tinker', title: 'Panel: the tinker',
    where: 'Pim the Tinker, Brasswick (-47, 8).', why: 'Upgrades, including forge tiers that improve every weapon.', what: 'Pim\'s workshop: permanent upgrades (Forge Tier, Plate Lining, Energy Cell, Crit Lens, Servo Boots), each with its tier, its effect, the parts it needs and its price.' },
  { id: 'hud/outpost-stall', use: 'pn:shop-outpost', title: 'Panel: an outpost stall',
    where: 'Any field outpost\'s stall.', why: 'Kits and bolts in the field, under the stall\'s own name.', what: 'Tallyline Post\'s supply stall: repair kits and crossbow bolt types (shock, blast, piercing) with prices; the hint explains how to cycle bolts in a fight.' },
  { id: 'hud/contract-board', use: 'pn:board', title: 'Panel: the contract board',
    where: 'Brasswick plaza (-11, -12).', why: 'Kill contracts for each kind, elite and the boss (ZONE-DESCRIPTION.md).', what: 'The contract board: three kill contracts (drop 8 robots with a ranged weapon, scrap 12 Welder Units, break 16 robots in the Slagworks) with XP and scrip, and the field record below.' },
  { id: 'hud/trophies', use: 'pn:trophies', title: 'Panel: the trophy wall',
    where: 'Brasswick plaza (-11, 12).', why: 'A trophy and a joke title the first time each contract is paid.', what: 'The trophy wall: 0 of 19, one tile per robot kind and elite with its band and a count to break; elites not yet broken are greyed.' },
  { id: 'hud/conversation', use: 'pn:dialogue', fastPump: false, views: ['p', 'l', 'd'], title: 'A conversation',
    where: 'Yardmaster Odell, Brasswick (-36, 4).', why: 'Speaker, line and choices over the scene, the camera on the speaker (docs/HUD.md, Conversations).', what: 'Yardmaster Odell in close-up with his line (\'Good timing. I have a job with your name on it.\') and the reply list: the new job, the quest in progress, Leave. In landscape and on desktop the replies move to the right.' },
  { id: 'hud/conversation-offer', use: 'pn:dialogue-offer', fastPump: false, title: 'A job offered',
    where: 'A quest giver\'s last beat.', why: 'Terms and reward shown before accepting.', what: 'A job offered: Odell\'s line, then the card for The Grand Tour (level 1) with its steps (physics yard, climb yard, movers run, hoverboard park, grapple course, the Rock lookout) and reward, Accept and Not now.' },
  { id: 'hud/level-up', use: 'pn:level-up', title: 'Level up',
    where: 'Any level gained.', why: 'A short moment, then out of the way.', what: 'LEVEL 5 over the field: \'Health and energy restored\'. Big and brief, then gone.' },
  { id: 'hud/death', use: 'pn:death', title: 'Down',
    where: 'Health to zero.', why: 'The fall and the way back: respawn at the nearest unlocked post.', what: 'Down: the world drains to grey, \'Systems down, returning to safety, nothing is lost\'. A soft failure for a single-player zone.' },
  { id: 'hud/title', use: 'pn:title', views: ['p', 'l', 'd'], title: 'The title screen',
    where: 'Load the game without ?dev.', why: 'The title sits over the live town scene (golden frame 1).', what: "Cratefall: Highland Foundry opens over the live town. Enter Brasswick starts a new game at the east gate with Yardmaster Odell. Settings and the view toggle sit below it." },
  { id: 'hud/overtime-choice', use: 'pn:choice-overtime', title: 'The Overtime choice',
    where: 'The vault or arena door after the first Titan kill.', why: 'After hours: this run\'s rule and the medal row (docs/AAA-PLAN.md, After hours).', what: 'The Training Vault\'s door choice: Start Overtime under this run\'s rule (Double Time: signature moves come twice as often), with its gold, silver and bronze times and the best so far, or a Normal Run, or Not now.' },

  // ================================================================ combat
  { id: 'combat/sword-string', hour: 12.5, title: 'Sword: the third light of the string',
    where: 'Crate Fields (52, -16), a Pallet Jack; level 3, Shop Blade.',
    why: 'Three-hit string, the third the heaviest (1.8x); hit-stop and sparks sell the weight (docs/COMBAT.md, As built).',
    async setup(M, { G, g }) { MS.arm(G, g, 3, 'shop_blade'); await MS.duel(G, g, 'pallet'); await G.comboFreeze(3); }, what: 'Rook finishes the Shop Blade combination against a Pallet Jack. A short arc follows the blade edge. The hit sheds filings from the painted shell.' },
  { id: 'combat/sword-heavy', hour: 12.5, title: 'Sword: a charged heavy',
    where: 'As above; hold attack.',
    why: 'Hold 0.28 s to charge, two levels; real anticipation, fast strike, long recovery (docs/COMBAT.md, Player moves).',
    async setup(M, { G, g }) { MS.arm(G, g, 3, 'shop_blade'); await MS.duel(G, g, 'pallet'); g.input.press('attack'); await G.secs(1.25); g.input.release('attack'); await G.until(() => g.combat.swing && g.combat.swingHit, 120); }, what: 'Rook lands a charged blow on a Pallet Jack. The forks and tracks stay visible through the impact, with the damage number above the casing.' },
  { id: 'combat/spear-poke', hour: 12.5, title: 'Spear: long reach',
    where: 'As above, Rebar Pike, robot at 4.2 m.',
    why: 'Fast pokes, long reach, slow recovery, the best breaker (docs/COMBAT.md, Weapon identity).',
    async setup(M, { G, g }) { MS.arm(G, g, 5, 'rebar_pike'); await MS.duel(G, g, 'pallet', { dist: 4.2 }); await G.comboFreeze(2); }, what: 'The Rebar Pike\'s thrust reaching a Pallet Jack at spear length, the hit flash and numbers on the robot.' },
  { id: 'combat/bow-draw', lens: FP_AIM, hour: 12.5, title: 'Bow: full draw',
    where: 'As above, Trainer Bow, robot at 10 m.',
    why: 'Charged shots and weak points; a full draw staggers a common robot (docs/COMBAT.md).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'trainer_bow'); await MS.duel(G, g, 'pallet', { dist: 10 }); G.camFree(); g.input.press('attack'); await G.secs(1.3); }, what: "Rook holds the Trainer Bow at full draw in first person, as every ranged weapon now is, the reticle over the Crate Fields. Weak: the targeted Pallet Jack has closed in under the lens and is out of the frame." },
  { id: 'combat/crossbow-burst', lens: FP_AIM, hour: 12.5, title: 'Crossbow: a burst',
    where: 'As above, Bolt Driver, robot at 7 m.',
    why: 'A press looses three bolts from a magazine of six; the first carries the chosen ammunition (docs/COMBAT.md).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'bolt_driver'); await MS.duel(G, g, 'pallet', { dist: 7 }); G.camFree(); await G.secs(0.4); await G.tap('attack', 3); await G.secs(0.18); }, what: "The Bolt Driver in first person against a Pallet Jack that has charged up to it: 17 of 18 bolts loaded, the reticle on its hull, a hit number above. Weak: at this range the robot fills the frame and the burst's trails do not read." },
  { id: 'combat/rifle-shot', lens: FP_AIM, hour: 12.5, title: 'Rifle: a piercing round',
    where: 'As above, Rivet Rifle, three robots in a line at 12 m.',
    why: 'Slow, piercing, charged: a round goes through up to three robots (docs/COMBAT.md).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'rivet_rifle'); await MS.duel(G, g, 'pallet', { dist: 7, extra: 2, zoom: 1.0, off: 0.3 }); await G.secs(0.4); await G.tap('attack', 3); await G.secs(0.12); }, what: "The Rivet Rifle in first person against a Pallet Jack that has charged to point-blank: a hit number on it and 4 of 5 rounds left. Weak: at this range the robot fills the frame." },
  { id: 'combat/skill-arc-wave', hour: 12.5, title: 'Sword skill: Arc Wave',
    where: 'As above, level 10.',
    why: 'Four skills per weapon, three slotted; skills cost energy and cool down (docs/COMBAT.md, Skills).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'shop_blade'); MS.skills(g, 'sword', ['arc_wave', 'whirlwind', 'rising_cut']); await MS.duel(G, g, 'pallet', { dist: 7, extra: 2 }); await G.tap('skill1', 3); await G.secs(0.35); }, what: 'Arc Wave: a gold crescent leaving the saber and a red attack ring under the hero, a Pallet Jack hit for 36.' },
  { id: 'combat/skill-whirlwind', hour: 12.5, title: 'Sword skill: Whirlwind',
    where: 'As above, robots close.', why: 'A spinning crowd skill for camps.',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'shop_blade'); MS.skills(g, 'sword', ['whirlwind', 'arc_wave', 'rising_cut']); await MS.duel(G, g, 'pallet', { dist: 3, extra: 2 }); await G.tap('skill1', 3); await G.secs(0.4); }, what: 'Whirlwind: the hero spinning with the saber in a gold ring, hits landing on a Pallet Jack and a mite at once.' },
  { id: 'combat/skill-javelin', hour: 12.5, title: 'Spear skill: Javelin',
    where: 'As above, Rebar Pike, robot at 9 m.', why: 'A thrown spear: the spear\'s answer to range.',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'rebar_pike'); MS.skills(g, 'spear', ['javelin', 'sweep', 'impale']); await MS.duel(G, g, 'pallet', { dist: 9 }); await G.tap('skill1', 3); await G.secs(0.45); }, what: 'Javelin: the pike thrown at a Pallet Jack, its streak and the hit on the robot.' },
  { id: 'combat/skill-arrow-rain', lens: FP_AIM, hour: 12.5, title: 'Bow skill: Arrow Rain',
    where: 'As above, Trainer Bow, a camp at 10 m.', why: 'An area skill for the bow.',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'trainer_bow'); MS.skills(g, 'bow', ['arrow_rain', 'piercer', 'shock_arrow']); await MS.duel(G, g, 'pallet', { dist: 10, extra: 2 }); G.camFree(); await G.tap('skill1', 3); await G.secs(0.9); }, what: "Arrow Rain in first person: white arrow streaks falling round a Pallet Jack inside the skill's ring, hit numbers on it, the drawn bow at the left." },
  { id: 'combat/skill-concussion', lens: FP_AIM, hour: 12.5, title: 'Rifle skill: Concussion Round',
    where: 'As above, Rivet Rifle.', why: 'A blast round that knocks a group back.',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'rivet_rifle'); MS.skills(g, 'rifle', ['concussion', 'snap_shot', 'arc_mine']); await MS.duel(G, g, 'pallet', { dist: 5.2, extra: 2, x: 49, z: -14, zoom: 0.85 }); G.camFree(); await G.tap('skill1', 3); await G.secs(0.5); }, what: "The Concussion Round in first person into a Pallet Jack at close range: hit numbers on its hull and the Rivet Rifle across the lower frame. Weak: in landscape and on desktop the robot is mostly behind the rifle." },
  { id: 'combat/overdrive-bladestorm', hour: 12.5, title: 'Overdrive: Bladestorm (sword)',
    where: 'As above, level 12, meter full.',
    why: 'One shared meter from damage, perfect dodges and breaks; each weapon spends it on its own ultimate (docs/COMBAT.md, Overdrive).',
    async setup(M, { G, g }) { MS.arm(G, g, 12, 'shop_blade'); await MS.duel(G, g, 'pallet', { dist: 3, extra: 2, zoom: 1.1 }); g.combat.od = 100; await G.secs(0.2); await G.tap('overdrive', 3); await G.secs(0.9); }, what: 'Bladestorm, the saber\'s Overdrive: the BLADESTORM label over the hero, a gold slash ring, a Crate Mite and a Pallet Jack hit (27, 28), the Brasswick gate behind.' },
  { id: 'combat/overdrive-meteor', hour: 12.5, title: 'Overdrive: Meteor Drive (spear)',
    where: 'As above with the Rebar Pike.', why: 'The spear\'s ultimate: a leap and a crater.',
    async setup(M, { G, g }) { MS.arm(G, g, 12, 'rebar_pike'); await MS.duel(G, g, 'pallet', { dist: 6, extra: 2, zoom: 1.2 }); g.combat.od = 100; await G.secs(0.2); await G.tap('overdrive', 3); await G.secs(1.4); }, what: 'Meteor Drive, the pike\'s Overdrive, in its landing: the hero among a Pallet Jack and two mites. Weak: in the still the crater and the leap barely read; the clip clips/meteor-drive shows it better.' },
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
    }, what: 'A Broken shift boss: the BROKEN label and the PLATE CRACKED tag on the target frame, the robot knocked down on its side and the hero standing over it, with the cue to strike now.' },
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
    }, what: "Rook drives the sword into the broken Shift Boss. The finisher camera closes in as the blow lights the armour and the furnace mouth behind it." },
  { id: 'combat/statuses-shock-rain', lens: FP_AIM, hour: 13, weather: 'rain', title: 'Status: Shock chaining in rain',
    where: 'Crate Fields in rain; a Shock Arrow into a camp.',
    why: 'Shock interrupts; in rain or storm it chains up to 7 m to three robots (docs/COMBAT.md, Statuses).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'trainer_bow'); MS.skills(g, 'bow', ['shock_arrow', 'piercer', 'arrow_rain']); await MS.duel(G, g, 'pallet', { dist: 9, extra: 2 }); G.camFree(); await G.tap('skill1', 3); await G.secs(0.8); }, what: "A Shock Arrow in rain, in first person: the Pallet Jack lit pale blue by the shock, a mite to its left, rain over the field and the bow drawn at the left. Weak: the chain to the other robots does not read at phone size." },
  { id: 'combat/status-jam', lens: FP_AIM, hour: 13, title: 'Status: Jam',
    where: 'Crate Fields, a Jam Bolt from the Bolt Driver.',
    why: 'Jam halves speed and stretches wind-ups (docs/COMBAT.md, Statuses).',
    async setup(M, { G, g }) { MS.arm(G, g, 10, 'bolt_driver'); MS.skills(g, 'crossbow', ['jam_bolt', 'barrage', 'flip_volley']); await MS.duel(G, g, 'pallet', { dist: 7 }); G.camFree(); await G.tap('skill1', 3); await G.secs(0.9); }, what: "A Jam Bolt into a Pallet Jack at point-blank, in first person: yellow crackle lines and gear sparks round the robot, a hit number on it, the Bolt Driver across the frame." },
  { id: 'combat/telegraph', hour: 12.5, title: 'A telegraph: red means leave',
    where: 'Crate Fields, a Pallet Jack winding up its big attack.',
    why: 'Red floor shapes mean leave; each attack has its own wind-up pose; the shortest is 0.5 s (docs/COMBAT.md, Telegraphs).',
    async setup(M, { G, g }) {
      MS.arm(G, g, 6, 'shop_blade');
      const m = await MS.duel(G, g, 'pallet', { dist: 4.5, level: 6, zoom: 1.1 });
      const a = m.attacks.slice().sort((x, y) => (y.windup ?? 0) - (x.windup ?? 0))[0];
      m.gcd = 0; m.cds.clear(); m.forceAttack(a);
      await G.until(() => m.state === 'windup' && m.pose.t >= 0.6, 300);
    }, what: 'A Pallet Jack winding up its ram: a red line on the ground ahead of it, the hero to the side. Weak: the red shape is thin and the wind-up pose is small at this distance.' },
  // the robots
  { id: 'combat/robot-mite', title: 'Crate Mite (band 1, L1-3)', where: 'Crate Fields.',
    why: 'Small, quick, many: the first robot (ZONE-DESCRIPTION.md, Enemies; Blender model in public/models, built by art/build.py).',
    async setup(M, { G, g }) { await MS.robot(G, g, 'mite', { dist: 2.8 }); }, what: "The Mite stands in the Crate Fields on six jointed legs. Its sight glass sits beneath a strapped timber lid." },
  { id: 'combat/robot-pallet', title: 'Pallet Jack (band 2, L4-6)', where: 'Pallet Docks.',
    why: 'A forklift brawler with a ram.', async setup(M, { G, g }) { await MS.robot(G, g, 'pallet', { level: 5 }); }, what: "The Pallet Jack freight crawler rests on its tracks in the loading yard. Low lifting forks run beneath the overlapping armour of the hood." },
  { id: 'combat/robot-drone', title: 'Plumb Drone (band 3, L7-9)', where: 'Plumb Heights.',
    why: 'A flyer: holds off and shoots; dives that end GROUNDED give melee a way in (docs/COMBAT.md).', async setup(M, { G, g }) { await MS.robot(G, g, 'drone', { level: 8, dist: 3 }); }, what: "The Plumb Drone hovers against the red survey bluffs. A brass wheel projects above its curved housing, with the pointed plumb bob suspended below." },
  { id: 'combat/robot-welder', title: 'Welder Unit (band 4, L10-12)', where: 'Slagworks.',
    why: 'A torch at close range; burns on slag ground.', async setup(M, { G, g }) { await MS.robot(G, g, 'welder', { level: 11, dist: 3.8 }); }, what: "The Welder Unit stands on articulated legs above the wet Slagworks road. A vented chest, torch arm and protective hood face the camera." },
  { id: 'combat/robot-riveter', title: 'Riveter (band 5, L13-15)', where: 'Rivet Row.',
    why: 'An armoured gunner.', async setup(M, { G, g }) { await MS.robot(G, g, 'riveter', { level: 14, dist: 3.9 }); }, what: "The Riveter faces the camera on a rail siding. Its rivet gun, optical sight and two compact legs read against the gantries behind." },
  { id: 'combat/robot-sentry', title: 'Arc Sentry (band 6, L16-18)', where: 'Arc Field.',
    why: 'Storm caster: arcs from range.', async setup(M, { G, g }) { await MS.robot(G, g, 'sentry', { level: 17, dist: 4.1 }); }, what: "The Arc Sentry balances on three legs beside the cable trench. Wound steel coils and ceramic insulators carry the exposed top electrode." },
  { id: 'combat/robot-night', hour: 23.5, title: 'A night-shift variant', where: 'Any band after dark.',
    why: 'Night variants of each kind, a little tougher, with their own colours (ZONE-DESCRIPTION.md).',
    async setup(M, { G, g }) { await MS.robot(G, g, 'pallet', { level: 6, opts: { variant: 'night' } }); }, what: "The night-shift Pallet Jack waits in the dark loading yard. Its lamps cast coloured reflections across the wet ground." },
  { id: 'combat/robot-rare', title: 'A rare: Pallet Royale', where: 'Rares turn up among the commons.',
    why: 'Named rares carry one trick each (docs/COMBAT.md, Elites and bosses).',
    async setup(M, { G, g }) { await MS.robot(G, g, 'pallet', { level: 6, dist: 3.8, opts: { variant: 'rare', name: 'Pallet Royale', scale: 1.35 } }); }, what: "The Pallet Royale wears pale painted armour over its tracked chassis. The elite’s optics and lamps pick it out from the ordinary dock machines." },
  { id: 'combat/titan-intro', title: 'The Crate Titan', dev: true, where: 'The arena, after the boss portal.',
    why: 'The loading hall is scaled for the 15 m walking foundry.',
    async setup(M, { G, g }) {
      G.level(20); g.hooks.enterArena();
      await G.until(() => g.interior === 'arena' && !g.travelling && g.arena.titan, 600);
      await G.secs(0.5); g.arena.retry = true;
      g.player.teleport(80, -180, -96, MPI); g.player.invuln = 600;
      await G.until(() => g.arena.stage === 'fight', 900);
      const titan = g.arena.titan;
      g.player.teleport(titan.pos.x,titan.pos.y,titan.pos.z+6.8,MPI);
      g.combat.target=titan; g.mobs.inCombat=6; titan.aggro=true;
      G.camTrack(titan, 0.12, 1.04, 0.04); await G.secs(1.5); G.quiet();
    }, what: "Rook stands at the feet of the Crate Titan. The boiler’s barred firebox faces the player between the steel gauntlets and exhaust stacks." },

  // ================================================================ features
  { id: 'features/opening-shot', use: 'golden:first-frame', dev: false, title: 'The first frame after Start',
    where: 'Title, Start, on a fresh save.', why: 'The brief asks for a wow from the very first frame (README.md; golden frame 2).', what: "Rook arrives in Brasswick beside the orrery fountain. The clock tower frames the broad street to the east gate, and a brass waypoint marks the next objective." },
  { id: 'features/loading', loading: { selector: '.ld', at: 9000 }, title: 'Install and loading',
    where: 'The first visit, before the zone is built (throttled network here so the stages show).',
    why: 'Tens of megabytes are acceptable if staged, with an informative, interactive loading screen and PWA caching (AAA-PLAN section 2; src/ui/loading.ts, tools/release/sw.js).', what: "The Highland Foundry loading screen includes a playable crate stack, a rotating tip and progress for the engine, character models, painted surfaces and world construction." },
  { id: 'features/field-scope', hour: 11, title: 'Field quest: scope the nests (first person)',
    where: 'Count the Holes, band 1, from Tally Brock at Tallyline Post (64, -14); a nest at (82, -24).',
    why: 'Fifteen field quests, none a kill count; this one is played through the scope in first person (docs/AAA-PLAN.md, Field outposts and quests; src/data/quests-field.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(2); G.weapon('trainer_bow', 1);
      g.quests.accept('b1_holes'); await G.secs(0.5);
      G.place(92, -19, Math.atan2(-10,-5));
      g.view.apply('first', true); G.camFree(); await G.frames(12);
      const target = g.player.pos.clone().set(82,g.terrain.h(82,-24)+0.9,-24);
      const direction = target.sub(g.camera.position);
      G.cam(Math.atan2(direction.x,direction.z)-MPI, -Math.atan2(direction.y,Math.hypot(direction.x,direction.z)));
      await G.secs(0.65); G.quiet();
    }, what: "Rook sights a mite nest in first person. The Mite Nest timer records a partial survey while the player holds the nest in view." },
  { id: 'features/field-sabotage', hour: 21.5, title: 'Field quest: sabotage a burrow at night',
    where: 'Lid on It, band 1: seal three burrows, the first at (92, -30).',
    why: 'A channel that a hit breaks; a charge set next to an awake mite brings the family up (src/systems/objectives/steps.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(3);
      g.state.d.quests.b1_holes = { state: 'done', prog: [3] }; g.quests.accept('b1_lid'); await G.secs(0.5);
      G.place(90.7, -29, Math.atan2(1.3, -1)); G.camBehind(92, -30, 0.21, 0.93, 0.32);
      await G.frames(12); G.use('fq_b1_lid_dev0'); await G.secs(1.1); G.quiet();
    }, what: "Rook sets a charge by the water after dark. The charge timer runs above the field while the Lid on It tracker counts sealed burrows." },
  { id: 'features/field-escort', hour: 10, title: 'Field quest: escort',
    where: 'Dead Freight, band 2: walk Hob from (70, 104) up the trail to the north crane.',
    why: 'An escort with two ambushes; if Hob goes down the step resets, the quest stays in hand (docs/AAA-PLAN.md).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(4);
      g.quests.accept('b2_freight'); await G.secs(0.5);
      G.place(71.2, 103, Math.atan2(-1.2, 1)); G.camBehind(68, 106, 0.09, 0.86, 0.12);
      G.use('fq_b2_freight_go'); await G.secs(0.85); G.quiet();
    }, what: "Hob sets off through the loading yard with Rook behind him. His health and Moving status appear above the suspended freight." },
  { id: 'features/field-puzzle', hour: 15, title: 'Field quest: the lamp-order puzzle',
    where: 'True North, band 3: watch the theodolite lamp at (178, 141), then reset the stakes in its order.',
    why: 'A puzzle step in the open world; the wrong stake resets it (src/systems/objectives/steps.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(7);
      g.quests.accept('b3_north'); await G.secs(0.5);
      G.place(179.5, 145.6, Math.atan2(-1.5,-4.6)); G.camBehind(178,141,0.10,0.91,0.13);
      await G.secs(2); G.quiet();
    }, what: "Rook watches the theodolite at Benchmark Camp. The lamp sequence and True North objective appear on the HUD, with survey gear and the striped supply stall against the red bluffs." },
  { id: 'features/field-timed', hour: 13, title: 'Field quest: a timed foot run',
    where: 'Hot Delivery, band 4: run an ingot from (202, -9) through four gates in 14 s.',
    why: 'A timer step with gates in the world (src/systems/objectives/steps.ts).',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(10);
      g.quests.accept('b4_hot'); await G.secs(0.5);
      G.place(201.1, -8.6, Math.atan2(-13.1, 6.6)); G.camBehind(188, -2, 0.1, 1.08);
      G.use('fq_b4_hot_run'); await G.secs(1.25); G.quiet();
    }, what: "The ingot timer counts down as the hot freight leaves Cinder Gate. The first pair of striped gateposts marks the route across the cobbles." },
  { id: 'features/bounty', use: 'hm:first-minute', title: 'Bounties and a crate drop',
    where: 'Out in the bands: a bounty line in the tracker column.',
    why: 'Bounties are priced in kills (at most 3.5 kills\' worth) so they stay a side order to the grind (docs/AAA-PLAN.md, QA round four).', what: 'A first minute in town: a Cratefall timer (2:08, 64 m, guarded) in the tracker, chat from other adventurers, the hint for jobs, Yardmaster Odell ahead.' },
  { id: 'features/contracts', use: 'pn:board', title: 'The kill-contract board',
    where: 'Brasswick plaza (-11, -12).', why: 'Contracts pay for each enemy kind, elite and the boss, with a trophy and a joke title the first time (ZONE-DESCRIPTION.md).', what: "The board lists three Slagworks contracts for ranged kills, Welder Units and band kills. Each has its own progress counter and payout." },
  { id: 'features/tally-book', use: 'pn:tally-finds', title: 'The Tally Book',
    where: 'Menu tray, Tally.', why: '154 entries in twelve kinds (the plan named 155), read from what the save already keeps (src/systems/tally.ts).', what: 'The Tally Book: 62 of 154 finds, a tile for each kind with its count, and the vista checklist for Brasswick and the west.' },
  { id: 'features/cog-exchange', use: 'pn:tally-trade', title: 'Old Bram\'s cog exchange',
    where: 'Old Bram, Brasswick (-28, 10).', why: 'Brass cogs found across the zone buy kits, scrip, tunings and a title (docs/AAA-PLAN.md, Collections).', what: 'The Tally Book\'s trade tab: 9 brass cogs to spend, and what Old Bram has in his drawers (repair kits, scrip, blast bolts, a logic core, a weapon tuning) with prices in cogs.' },
  { id: 'features/after-hours-backhaul', use: 'pn:tally-after', title: 'After hours: the records',
    where: 'Tally Book, After hours; opens with the first Titan kill.',
    why: 'Overtime and the Long Shift, each with rewards paid once per save (src/systems/overtime/).', what: 'The Tally Book\'s shifts tab: the after-hours records: Training Vault best 7:12 with the next run\'s Overtime rule and its first clear paid, the Titan\'s Arena times, the Long Shift\'s best and its 20-wave reward.' },
  { id: 'features/after-hours-overtime', use: 'pn:choice-overtime', title: 'After hours: Overtime',
    where: 'The vault door or the arena door after the first Titan kill.',
    why: 'The vault or the Titan at level 20, one of five rules that turn over with each run, medals against par (docs/AAA-PLAN.md, After hours).', what: 'The Training Vault door: Start Overtime under this run\'s rule (Double Time: signature moves come twice as often), its gold, silver and bronze times and the best so far, or a Normal Run, or Not now.' },
  { id: 'features/after-hours-long-shift', use: 'pn:choice-longshift', title: 'After hours: the Long Shift',
    where: 'The gauntlet start post (88, -203).', why: 'Endless waves at level 20 in court A, medals by waves.', what: 'The Gauntlet\'s choice: Start the Long Shift (\'wave after wave of level 20 robots until you drop or walk out\', with 15, 10 and 3 wave medals) or the normal Gauntlet.' },
  { id: 'features/long-shift-wave', hour: 13, title: 'The Long Shift running',
    where: 'Court I, after the first Titan kill. Choose the Long Shift at the gauntlet console.',
    why: 'The endless shift runs in the first court. Its timer counts live enemies in the current wave.',
    async setup(M, { G, g }) {
      G.noCamps(); G.clearMobs(); G.level(20); g.state.setFlag('titan_dead');
      G.place(88,-197.3,MPI,0.83); G.camBehind(88,-214,0.10,1.06);
      g.player.invuln=90; g.overtime.shift.start();
      await G.until(() => g.overtime.shift.wave === 1 && g.mobs.list.length >= 3, 420);
      await G.secs(1.5); G.quiet();
    }, what: "Rook stands in Court I as the Long Shift begins: wave 1 with 4 left on the counter, a level 20 Pallet Jack targeted, and red markers at the screen's edges pointing to robots out of view." },
  { id: 'features/adventurers', hour: 11, title: 'Simulated adventurers',
    where: 'Follow a named adventurer in the Crate Fields outside Brasswick.',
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
    }, what: "Hollis Brae, a level 4 adventurer titled Mostly Unbitten, on the field road outside Brasswick in a broad hat and green quilted coat, seen in first person with a Crate Mite at the lower left. Who is nearest depends on where the adventurers have walked; on this seed it is Hollis." },
  { id: 'features/zone-chat', hour: 11, title: 'Zone chat',
    where: 'The chat glyph, bottom corner.',
    why: 'The player cannot type: quick replies and emotes, and the zone\'s adventurers answer (src/ui/chat.ts, src/systems/chat/).',
    async setup(M, { G, g }) { G.place(-24, 4, MPI / 2); G.cam(-MPI / 2, 0.12, 1); await G.secs(20); g.hud.chatApi?.open(); await G.secs(1); }, what: 'Zone chat open over the Live Yard gate: tabs (all, zone, trade, group, system), lines from adventurers, and quick replies and emotes (\'o/\', Thanks!, On my way, Nice one).' },
  { id: 'features/emote', hour: 10, title: 'An emote',
    where: 'Quick wheel, Emote; or the chat panel.', why: 'Emotes are wheel items (docs/HUD.md); adventurers nearby may answer.',
    async setup(M, { G, g }) {
      G.place(-14, -2, -MPI / 2); G.cam(-MPI / 2, 0.1, 0.8); await G.secs(0.8); G.quiet();
      const em = g.hud.chatApi?.emotes() || []; if (em[0]) em[0].run(); else G.note('no emotes');
      await G.secs(1.0);
    }, what: 'The hero waving under the LIVE YARD gate; a townsperson by the gate.' },
  { id: 'features/zone-event', hour: 15, title: 'Zone event: a cratefall',
    where: 'Anywhere in the bands: a freighter pass drops a crate, marked by a beam over the zone.',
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
    }, what: "Dust billows across the landing site as the freighter’s cargo hits the field. The guarded supply-drop marker, amber beam and reclaim timer mark the event." },
  { id: 'features/horse', use: 'golden:riding-course', title: 'Mounts: the horse',
    where: 'Borrowed from the stable; the riding course (-125, 82).', why: 'A mount with weight: gallop, jumps, a lap timer (src/world/west/mounts.ts).', what: "Rook rides the loaner horse toward a brass course hoop by the lakeshore. The lap timer and ring count track the run." },
  { id: 'features/hoverboard', hour: 14, title: 'Mounts: the hoverboard',
    where: 'The board rack at (-40, 159); the hoverboard park (-67, 187).', why: 'Kickers, a halfpipe, rails and a bowl (src/world/west/hover.ts).',
    async setup(M, { G, g }) {
      const h = G.interactable('board_rack');
      G.place(h.pos.x, h.pos.z + 3, 0); await G.secs(0.3); h.onUse();
      G.cam(MPI + 0.5, 0.22, 1.0);
      g.input.stick = { active: true, ox: 86, oy: 724, x: 0, y: -1 };
      await G.secs(1.4); G.quiet();
    }, what: 'Rook rides past a cone on worn concrete. Painted arrows mark the approach and the South Road sign is visible beyond the fence.' },
  { id: 'features/first-person-rifle', hour: 12.5, title: 'First person: a rifle aimed',
    where: 'Pallet Docks, aiming down the Rivet Rifle sights.', why: 'Aiming down sights always goes to first person (owner\'s ruling; docs/FIRST-PERSON.md).',
    async setup(M, { G, g }) {
      await MS.scopeMachine(G, g);
    }, what: "The Rivet Rifle’s scope frames a Pallet Jack on the dock. The target bar and ammunition count remain visible above the reticle." },
  { id: 'features/fast-travel', use: 'pn:map-travel', title: 'Fast travel',
    where: 'A signal post terminal at any outpost, or Map, Travel.', why: 'A post unlocks on approach; travel is refused in combat, indoors or mid-run (docs/AAA-PLAN.md, Fast travel).', what: 'Fast travel from the map: the signal post list (4 of 7 lit) with Travel on Brasswick, Tallyline Post, Berth Nine and Cinder Gate; the unreached posts are locked.' },
  { id: 'features/day-dawn', hour: 6.4, title: 'Day cycle: dawn', where: 'Crate Fields road (30, 6) looking east.',
    why: 'A full day and night cycle with a colour script per hour (src/world/environment.ts; docs/LOOK.md, Light).',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The Crate Fields at 06:24 from a fixed spot: the sky orange and violet, the Great Stack and the gate in long light.' },
  { id: 'features/day-noon', hour: 12.5, title: 'Day cycle: noon', where: 'As above.', why: 'As above.',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot at 12:30: a blue sky, white clouds, hard short shadows.' },
  { id: 'features/day-dusk', hour: 18.6, title: 'Day cycle: dusk', where: 'As above.', why: 'As above.',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot at 18:36: a purple sky, the stack\'s lamp and the gate\'s lights coming on.' },
  { id: 'features/day-night', hour: 23, title: 'Day cycle: night', where: 'As above.', why: 'As above; night-shift robots come out.',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot at 23:00: a starry sky, the gate and the stack lit, the night-shift notice in chat.' },
  { id: 'features/weather-rain', hour: 14, weather: 'rain', title: 'Weather: rain', where: 'As above.',
    why: 'Rain with rings on the ground and wet surfaces; Shock chains further (src/gfx/rain.ts).',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot at 14:00 in rain: grey clouds, rain streaks, a wet sheen on the road.' },
  { id: 'features/weather-storm', hour: 19.4, weather: 'storm', title: 'Weather: storm', where: 'As above, Storm Hour.',
    why: 'The storm quest turns the whole zone to an evening storm until four beacons are lit.',
    async setup(M, { G, g }) { await MS.vista(G, g, 30, 6, 91, -8, { pitch: 0.06, zoom: 1.3 }); }, what: 'The same spot at 19:24 in the storm: a dark sky, heavy rain, the lamps reflected in the wet road.' },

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
