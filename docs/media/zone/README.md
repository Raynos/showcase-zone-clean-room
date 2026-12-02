# The zone, segment by segment

Every part of the 500 x 500 m map: Brasswick, the six combat bands east of the Blast Wall, the six field outposts, the peaceful west with its courses, the Training Vault, the gauntlet and the Crate Titan's arena, plus the map panel. Day unless the title says otherwise; a few at night or in a storm. Coordinates are game metres (x east, z south; the town is near (-30, 0), x > 0 is the combat half). Every frame is the phone tier (`?q=medium`) in portrait, with the HUD as a player sees it.

Re-shoot: `node tools/media/shoot.mjs zone/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Brasswick, the town square](#brasswick-the-town-square)
- [Brasswick, the market street](#brasswick-the-market-street)
- [Brasswick, the stable and paddock](#brasswick-the-stable-and-paddock)
- [Brasswick, the trophy wall and contract board](#brasswick-the-trophy-wall-and-contract-board)
- [Brasswick at night](#brasswick-at-night)
- [Brasswick in a storm](#brasswick-in-a-storm)
- [The Blast Wall gate, looking east](#the-blast-wall-gate-looking-east)
- [The skyline from town](#the-skyline-from-town)
- [Band 1: the Crate Fields (L1-3)](#band-1-the-crate-fields-l1-3)
- [Band 1: a fight in the Crate Fields](#band-1-a-fight-in-the-crate-fields)
- [Band 1 at night: the night shift](#band-1-at-night-the-night-shift)
- [Band 2: the Pallet Docks (L4-6)](#band-2-the-pallet-docks-l4-6)
- [Band 2 at night](#band-2-at-night)
- [Band 3: Plumb Heights (L7-9)](#band-3-plumb-heights-l7-9)
- [Band 4: the Slagworks (L10-12) by day](#band-4-the-slagworks-l10-12-by-day)
- [Band 4: the Slagworks at dusk](#band-4-the-slagworks-at-dusk)
- [Band 5: Rivet Row (L13-15)](#band-5-rivet-row-l13-15)
- [Band 6: the Arc Field (L16-18)](#band-6-the-arc-field-l16-18)
- [Band 6 in a storm](#band-6-in-a-storm)
- [Storm Hour at a beacon](#storm-hour-at-a-beacon)
- [Outpost, band 1: Tallyline Post](#outpost-band-1-tallyline-post)
- [Outpost, band 2: Berth Nine](#outpost-band-2-berth-nine)
- [Outpost, band 3: Benchmark Camp](#outpost-band-3-benchmark-camp)
- [Outpost, band 4: Cinder Gate at dusk](#outpost-band-4-cinder-gate-at-dusk)
- [Outpost, band 5: Lineman's Rest](#outpost-band-5-linemans-rest)
- [Outpost, band 6: Last Light at night](#outpost-band-6-last-light-at-night)
- [The west: the weapon range](#the-west-the-weapon-range)
- [The west: the riding course, on horseback](#the-west-the-riding-course-on-horseback)
- [The west: the physics yard](#the-west-the-physics-yard)
- [The west: the long zipline into town](#the-west-the-long-zipline-into-town)
- [The west: the climb yard](#the-west-the-climb-yard)
- [The west: the Rock lookout](#the-west-the-rock-lookout)
- [The west: the hoverboard park](#the-west-the-hoverboard-park)
- [The west: the movers run](#the-west-the-movers-run)
- [The Training Vault portal](#the-training-vault-portal)
- [The Training Vault: the Warden's hall](#the-training-vault-the-wardens-hall)
- [The gauntlet courts](#the-gauntlet-courts)
- [The gauntlet, mid-wave](#the-gauntlet-mid-wave)
- [The boss portal to the Crate Titan](#the-boss-portal-to-the-crate-titan)
- [The Crate Titan's arena](#the-crate-titans-arena)
- [The zone map](#the-zone-map)
- [The zone map on a desktop](#the-zone-map-on-a-desktop)

## Brasswick, the town square

![Brasswick, the town square](brasswick-square.jpg)

- **What:** The brass orrery fills the middle of the fountain, with Rook facing it from the dark stone paving. Brasswick’s masonry towers and timbered houses rise on either side.
- **Where:** Brasswick plaza, hero at (-10, 0) looking west down the main street; 08:12.
- **Why:** The hub every session starts from: warm plaster, slate and brass under a low morning sun (docs/LOOK.md, Light). Built in src/world/town.ts.
- **Staged by:** `golden:town-square-morning` in `tools/media/shots.js`.

## Brasswick, the market street

![Brasswick, the market street](brasswick-market.jpg)

- **What:** Rook passes a tree planter and striped working stalls on the cobbles. The market vendors stand under the limestone wall and its roofed bastion.
- **Where:** South-west quarter of Brasswick, hero at (-45, -24); 10:30.
- **Why:** Dense, readable props at walking pace: stalls, awnings, crates (docs/LOOK.md, Materials).
- **Staged by:** `golden:market-street` in `tools/media/shots.js`.

## Brasswick, the stable and paddock

![Brasswick, the stable and paddock](brasswick-stable.jpg)

- **What:** Rook stands by the timber paddock fence outside Brasswick’s stable. A yard worker, roof pennant and an opening through the stone wall stand against the distant mountain.
- **Where:** West side of town, Stable Hand Wren at (-86, 32); the loaner horse is here.
- **Why:** Mounts start here: the stable hand lends the horse (src/world/west/mounts.ts). The paddock leads out to the riding course.

## Brasswick, the trophy wall and contract board

![Brasswick, the trophy wall and contract board](brasswick-trophy-wall.jpg)

- **What:** The Yard Trophies panel displays round brass plaques under a tiled canopy. A yellow objective marker, passers-by and the signal post frame the working courtyard.
- **Where:** East end of the plaza, trophy wall at (-11, 12), contract board at (-11, -12).
- **Why:** The kill-contract board pays for each enemy kind; the first kill of each hangs a trophy here with a joke title (ZONE-DESCRIPTION.md, Quests and economy; src/world/trophies.ts).

## Brasswick at night

![Brasswick at night](brasswick-night.jpg)

- **What:** Lamps light the BRASSWICK lettering and masonry arch at night. Their warm reflections follow the wet cobbles under the portcullis.
- **Where:** Main street, hero at (-60, 0) looking east; 22:00.
- **Why:** Night is lit by the town itself: lanterns, windows and a baked lamp map (docs/LOOK.md, Light; AAA-PLAN run 2).
- **Staged by:** `golden:town-night` in `tools/media/shots.js`.

## Brasswick in a storm

![Brasswick in a storm](brasswick-storm.jpg)

- **What:** Rain streaks run across the plaza. The clock tower and orrery fountain frame Rook while warm window and street light catches the wet paving.
- **Where:** The plaza during Storm Hour (a quest turns the zone to an evening storm until four beacons are lit).
- **Why:** Weather changes the whole zone: rain, wet ground, lightning and a dark grade (src/world/environment.ts, src/gfx/rain.ts).

## The Blast Wall gate, looking east

![The Blast Wall gate, looking east](east-gate.jpg)

- **What:** Rook stands beneath the deep limestone vault of the east gate. The teeth of the raised portcullis frame the Great Stack and paired smelter chimneys across the road.
- **Where:** Brasswick east gate, hero at (-1.5, 0); 15:00. The west half is peaceful, the east is combat.
- **Why:** The one way across into the combat half, framed as a threshold with the bands beyond (ZONE-DESCRIPTION.md, Shape).
- **Staged by:** `golden:blast-wall-gate` in `tools/media/shots.js`.

## The skyline from town

![The skyline from town](skyline-from-town.jpg)

- **What:** From the eastern parapet, Rook can see the paired chimney stacks and raised freight jib in the valley. Cargo hangs from the flying carriers crossing the evening sky.
- **Where:** Brasswick’s eastern wall walk at (7, -25), reached by the service stair from the north wall.
- **Why:** Sky traffic, the freighter lanes and far landmarks make the zone feel part of a bigger world (src/world/vista/, AAA-PLAN phase 7).

## Band 1: the Crate Fields (L1-3)

![Band 1: the Crate Fields (L1-3)](crate-fields.jpg)

- **What:** A nailed freight crate and wildflowers flank the road. The Great Stack rises beside a marked gate, with the limestone escarpment behind it.
- **Where:** Just east of the Blast Wall, hero at (30, 6) looking east toward the Great Stack (91, -8).
- **Why:** The first band: open meadow, crate stacks and Crate Mites, soft and readable for a level 1 hero (ZONE-DESCRIPTION.md, The east).

## Band 1: a fight in the Crate Fields

![Band 1: a fight in the Crate Fields](crate-fields-fight.jpg)

- **What:** A level 1 hero fighting a Crate Mite beside a crate stack on the field road; a red attack ring on the ground, the target frame (1 Crate Mite) at the top, the quest tracker and minimap.
- **Where:** Crate Fields beside Tallyline Post, (80, 0), three Crate Mites; 12:30.
- **Why:** Golden frame 8: grass, robots and the HUD in a fight (docs/AAA-PLAN.md section 3).
- **Staged by:** `golden:crate-fields-fight` in `tools/media/shots.js`.

## Band 1 at night: the night shift

![Band 1 at night: the night shift](crate-fields-night.jpg)

- **What:** Two night-shift machines occupy the wet road beneath the Great Stack. Their working lamps and the red attack warning remain visible on the dark paving.
- **Where:** Field road at (40, 6) looking east; 23:30. Night-shift robots spawn after dark.
- **Why:** Some enemies only come out at night; night variants are a little tougher and must stay readable (ZONE-DESCRIPTION.md).
- **Staged by:** `golden:night-shift-fields` in `tools/media/shots.js`.

## Band 2: the Pallet Docks (L4-6)

![Band 2: the Pallet Docks (L4-6)](pallet-docks.jpg)

- **What:** Stacked containers flank the loading lane. A suspended green freight box hangs beneath the gantry and the DOCK CRANE 1 sign sits at the far end.
- **Where:** North-east, hero at (46, 184) looking south over the cranes; 11:00.
- **Why:** Hard surfaces and container stacks: the docks band of Pallet Jacks, gated by Big Pallet.
- **Staged by:** `golden:pallet-docks` in `tools/media/shots.js`.

## Band 2 at night

![Band 2 at night](pallet-docks-night.jpg)

- **What:** The dock lamps throw warm pools of light onto the wet loading yard. The crane and the rock wall recede into the blue night.
- **Where:** Pallet Docks at (70, 150) looking north-east; 22:30.
- **Why:** Floodlights and lamp heads carry the docks at night (docs/LOOK.md, Light).

## Band 3: Plumb Heights (L7-9)

![Band 3: Plumb Heights (L7-9)](plumb-heights.jpg)

- **What:** A brass plumb bob hangs over a survey mark in the ochre soil. Measuring posts and the Great Plumb’s timber legs and limestone footings lead toward the red bluffs.
- **Where:** High ground around the plumb tower (206, 174); 16:00.
- **Why:** Height and depth: the band with long views and Plumb Drones, gated by Plumb Line Prime.
- **Staged by:** `golden:plumb-heights-vista` in `tools/media/shots.js`.

## Band 4: the Slagworks (L10-12) by day

![Band 4: the Slagworks (L10-12) by day](slagworks.jpg)

- **What:** The wet haul road catches the furnace light. Black slag heaps and pipework line the right verge, with the crags and a signal lantern ahead.
- **Where:** Inside the service gate, hero at (140, 8) looking east over the slag floor.
- **Why:** Heat and industry: Welder Units on slag ground where Burn is stronger (docs/COMBAT.md, statuses).

## Band 4: the Slagworks at dusk

![Band 4: the Slagworks at dusk](slagworks-dusk.jpg)

- **What:** The Slagworks at dusk: warm red rock, a glowing furnace doorway, wet reflective plates, and the Training Vault portal's cyan ring on the left.
- **Where:** Hero at (146, -3) looking east; 18:18.
- **Why:** Golden frame 12: emissive slag, furnace glow and heat haze against the evening.
- **Staged by:** `golden:slagworks-dusk` in `tools/media/shots.js`.

## Band 5: Rivet Row (L13-15)

![Band 5: Rivet Row (L13-15)](rivet-row.jpg)

- **What:** Rook crosses a rail siding below iron gantries. The yard holds a loaded wagon, stacked plate and pipework, with the rock face visible beyond the works.
- **Where:** South-east, hero at (174, -144) looking north-east; 14:00.
- **Why:** Industrial detail at street scale: gantries and riveted plate, the Riveters' band, gated by Old Reliable.
- **Staged by:** `golden:rivet-row` in `tools/media/shots.js`.

## Band 6: the Arc Field (L16-18)

![Band 6: the Arc Field (L16-18)](arc-field.jpg)

- **What:** The ribbed porcelain power bushings rise over cable trenches. Rook stands on the pale yard paving with the Titan gate visible through the electrical works.
- **Where:** South, hero at (80, -178) looking west; 13:00.
- **Why:** The last band: coils and arcs of energy, Arc Sentries, Foreman Unit 7 at its gate.
- **Staged by:** `golden:arc-field` in `tools/media/shots.js`.

## Band 6 in a storm

![Band 6 in a storm](arc-field-storm.jpg)

- **What:** Rain cuts across the porcelain bushings and cable trenches at Arc Field. The electrical discharge lights the wet yard beneath a dark cloud bank.
- **Where:** Arc Field, hero at (80, -178) looking west, Storm Hour.
- **Why:** Shock chains further in rain and storm (docs/COMBAT.md), and the coils read best against a dark sky.
- **Staged by:** `golden:arc-field` in `tools/media/shots.js`.

## Storm Hour at a beacon

![Storm Hour at a beacon](storm-beacon.jpg)

- **What:** Storm Hour on the northern causeway: rain across a lit lighthouse-like beacon, wet boards, a dark storm sky with sun breaking low.
- **Where:** Beacon 1 on the northern causeway (-11, 146), one beacon lit; 19:24, storm.
- **Why:** Golden frame 17: the storm quest lights four beacons across the zone to end it.
- **Staged by:** `golden:storm-beacon` in `tools/media/shots.js`.

## Outpost, band 1: Tallyline Post

![Outpost, band 1: Tallyline Post](outpost-tallyline.jpg)

- **What:** Rook reaches the semaphore from the stone haul road. The twin paddles, oil lantern and striped pennant silhouette against the sky above the meadow stalls.
- **Where:** (64, -14), Crate Fields. Giver Tally Brock, vendor Dobbs.
- **Why:** A semaphore and a lantern mark the place where rookies pick up work and unlock the dispatch post.

## Outpost, band 2: Berth Nine

![Outpost, band 2: Berth Nine](outpost-berth-nine.jpg)

- **What:** The semaphore stands to the left of the supply stall. The camp’s striped pennant and yellow canvas carry through to the barrels and loading yard below the cliffs.
- **Where:** (76, 101), Pallet Docks. Giver Marlo Venn, vendor Jessa Pike.
- **Why:** The dispatch post and the gear at ground level identify the work done in this camp.

## Outpost, band 3: Benchmark Camp

![Outpost, band 3: Benchmark Camp](outpost-benchmark.jpg)

- **What:** Brass surveying rings encircle the signal post below the lantern. The camp sits in red earth among range markers, a small fire and striped canvas against the bluffs.
- **Where:** (172, 132), Plumb Heights. Giver Ilse Marrow, vendor Fennick.
- **Why:** The dispatch post and the gear at ground level identify the work done in this camp.

## Outpost, band 4: Cinder Gate at dusk

![Outpost, band 4: Cinder Gate at dusk](outpost-cinder-gate.jpg)

- **What:** The stoker’s signal post, with four flared louvres beneath its lantern, rises above the wet cobbles. Furnace light reflects across the camp at dusk.
- **Where:** (198, -17), Slagworks. Giver Okoro Hale, vendor Cass Ember.
- **Why:** The warm signal lamp and hearth guide the return along the wet slag road at dusk.

## Outpost, band 5: Lineman's Rest

![Outpost, band 5: Lineman's Rest](outpost-linemans-rest.jpg)

- **What:** Hoist wheels flank a crosshead beneath the post lantern. Rook faces the supply yard with its blue-and-cream awning and the pale rock wall beyond.
- **Where:** (186, -166), Rivet Row. Giver Pell Quarry, vendor Old Tamsy.
- **Why:** The dispatch post and the gear at ground level identify the work done in this camp.

## Outpost, band 6: Last Light at night

![Outpost, band 6: Last Light at night](outpost-last-light.jpg)

- **What:** The lantern and suspended ceramic insulators rise above Rook against the stars. The hearth and blue yard lights reflect off the wet road beside the wall.
- **Where:** (22, -100), Arc Field. Giver Sorrel Vey, vendor Wick.
- **Why:** The signal lantern marks the safe camp among the power lines after dark.

## The west: the weapon range

![The west: the weapon range](west-range.jpg)

- **What:** The range lanes run from marked targets to a water tower, backed by autumn trees and grey quarry peaks.
- **Where:** (-69, -90), north-west of town. Practice dummies and long lanes; Target Rush at (-84, -75).
- **Why:** Somewhere safe to learn every weapon (ZONE-DESCRIPTION.md, The west; src/world/west/range.ts).

## The west: the riding course, on horseback

![The west: the riding course, on horseback](west-riding-course.jpg)

- **What:** Rook rides the loaner horse toward the first brass hoop on the lakeshore. The lap timer and ring count appear above the water.
- **Where:** Riding course (-125, 82), loaner horse from the stable; 16:30.
- **Why:** Golden frame 19: rings, jumps and a lap timer for the horse (src/world/west/riding.ts).
- **Staged by:** `golden:riding-course` in `tools/media/shots.js`.

## The west: the physics yard

![The west: the physics yard](west-physics-yard.jpg)

- **What:** Loose crates sit on the stone and iron paving. The Lock-up gate and its mechanical scale stand at left, with a seesaw and ramps in the yard.
- **Where:** (-145, -100). Pressure plates, crates, see-saws, a ball run; lever at (-125, -117).
- **Why:** A toy box for the physics engine (Rapier): plates open a gate, crates tumble (src/world/west/physics.ts).

## The west: the long zipline into town

![The west: the long zipline into town](west-zipline.jpg)

- **What:** Rook hangs from the cable above Brasswick. Slate and clay roofs, lit workshop signs and crenellated walls pass underneath.
- **Where:** From the tower at (-52, 30 m up, -159) down into Brasswick; 16:30.
- **Why:** Golden frame 20: speed and a composed view of the town on the way in.
- **Staged by:** `golden:zipline-into-town` in `tools/media/shots.js`.

## The west: the climb yard

![The west: the climb yard](west-climb-yard.jpg)

- **What:** A posted route marks the Summit Climb. A cut-stone arch, raised platforms and cable work stand against the quarried face just beyond the approach.
- **Where:** (-204, -62): scramble wall, ladders, rope bridges; the summit ledge at (-230, -76).
- **Why:** Vertical play in the peaceful half (src/world/west/climb.ts).

## The west: the Rock lookout

![The west: the Rock lookout](west-rock-lookout.jpg)

- **What:** From the Rock’s bench, the range and its water tower sit below a long aqueduct. Quarry cliffs rise across the valley in the afternoon light.
- **Where:** The bench on the Rock (-179, 39 m up, -199), with its vista camera; 15:30.
- **Why:** Golden frame 18: the zone's big vista, earned by a climb.
- **Staged by:** `golden:rock-lookout` in `tools/media/shots.js`.

## The west: the hoverboard park

![The west: the hoverboard park](west-hover-park.jpg)

- **What:** A kick ramp and its handrail break up the long paved deck. The tree line and sheer quarry face rise beyond the park.
- **Where:** (-67, 187), south-west of town; the board rack is at (-40, 159).
- **Why:** Kickers, a halfpipe, rails and a bowl for the hoverboard (src/world/west/hover.ts).

## The west: the movers run

![The west: the movers run](west-movers-run.jpg)

- **What:** The Movers Run instructions mark the start in front of a trough filled with blue water. Steel platform edges and timber gantries trace the crossing.
- **Where:** (-70, 96): moving platforms, lifts and conveyors.
- **Why:** A timed platform course (src/world/west/moversrun.ts).

## The Training Vault portal

![The Training Vault portal](vault-portal.jpg)

- **What:** The TRAINING VAULT portal: a brick arch around a bright cyan ring, set into the Slagworks rock.
- **Where:** Slagworks edge, portal at (215, 8).
- **Why:** The mini dungeon sits physically inside the zone cube, underground, reached by a portal (ZONE-DESCRIPTION.md, Shape).

## The Training Vault: the Warden's hall

![The Training Vault: the Warden's hall](vault-warden-hall.jpg)

- **What:** Inside the vault, the Warden's hall: the Vault Warden (phase 1 of 3, level 12) on a reflective floor with red sweep lines and cyan light bars; boss bar at the top.
- **Where:** Fourth room of the vault, underground at (200, -54, -60).
- **Why:** Golden frame 21: interior light; the vault is a puzzle, a fight, a climb and the Vault Warden (src/world/vault.ts).
- **Staged by:** `golden:vault-warden` in `tools/media/shots.js`.

## The gauntlet courts

![The gauntlet courts](gauntlet.jpg)

- **What:** Rook faces the central floor markings of Court I. The guild’s banners and spectator arcade line the north wall below the quarry face.
- **Where:** Inside Court I, just through the south door. The start console is at (88, -203).
- **Why:** Wave survival in three sealed courts, five waves, an elite in the middle waves (ZONE-DESCRIPTION.md, The east).

## The gauntlet, mid-wave

![The gauntlet, mid-wave](gauntlet-wave.jpg)

- **What:** Rook fights Crate Mites on the flagstone ring in Court I. The red attack marks, damage numbers and wave counter show the first wave in progress.
- **Where:** Court A, a wave running; 13:00.
- **Why:** Golden frame 22: crowd combat.
- **Staged by:** `golden:gauntlet-wave` in `tools/media/shots.js`.

## The boss portal to the Crate Titan

![The boss portal to the Crate Titan](titan-door.jpg)

- **What:** Inside the Titan yard: the boss portal's orange ring filling the frame, the hero in front of it. The portal opens once the gauntlet is cleared.
- **Where:** Arc Field: the Titan yard at (24, -118), its portal ring on the inner wall at (20, -115). The yard's door opens after the first gauntlet clear.
- **Why:** A raid door: the arena is hidden, reached through this portal (ZONE-DESCRIPTION.md).

## The Crate Titan's arena

![The Crate Titan's arena](titan-arena.jpg)

- **What:** The Unpacked Titan faces Rook across the grated furnace floor. Its exposed firebox glows between the chest shutters, below the phase-two boss bar.
- **Where:** The arena interior at (80, -179, -120), phase 2 of the fight.
- **Why:** Phase two strips the chest shutters from the Titan and exposes the working firebox.
- **Staged by:** `golden:crate-titan-phase2` in `tools/media/shots.js`.

## The zone map

![The zone map](map.jpg)

- **What:** The map panel as a bottom sheet in portrait: Brasswick with its gates, the west courses (physics yard, weapon range, riding course, movers run), the gates into Crate Fields and Pallet Docks, the tracked quest pinned top left. It opens on the player's surroundings; pinch or the +/- buttons show the whole zone.
- **Where:** Menu tray, Map (or M on a desktop).
- **Why:** The whole zone at a glance: bands with their levels, gates, camps, courses (src/ui/map.ts; docs/HUD.md, Panels).
- **Staged by:** `pn:map` in `tools/media/shots.js`.

## The zone map on a desktop

![The zone map on a desktop](map-desktop.jpg)

(desktop 1440x900)

- **What:** The same map in the desktop window: Brasswick with its named NPCs and gates, the stable paddock, the west courses, and simulated adventurers marked in the Crate Fields.
- **Where:** M on a desktop.
- **Why:** The same map in the desktop window frame (docs/HUD.md, Panels).
- **Staged by:** `pn:map` in `tools/media/shots.js`.
