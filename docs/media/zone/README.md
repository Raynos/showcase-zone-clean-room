# The zone, segment by segment

Every part of the 500 x 500 m map: Brasswick, the six combat bands east of the Blast Wall, the six field outposts, the peaceful west with its courses, the Training Vault, the gauntlet and the Crate Titan's arena, plus the map panel. Day unless the title says otherwise; a few at night or in a storm. Coordinates are game metres (x east, z south; the town is near (-30, 0), x > 0 is the combat half). Every frame is the phone tier (`?q=medium`), shot three times: portrait (402x874), landscape (874x402) and desktop (1440x900), each with that layout's HUD as a player sees it.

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

## Brasswick, the town square

<a href="brasswick-square-p.jpg"><img src="brasswick-square-p.jpg" height="180" alt="Brasswick, the town square, portrait 402x874"></a> <a href="brasswick-square-l.jpg"><img src="brasswick-square-l.jpg" height="180" alt="Brasswick, the town square, landscape 874x402"></a> <a href="brasswick-square-d.jpg"><img src="brasswick-square-d.jpg" height="180" alt="Brasswick, the town square, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The brass orrery fills the middle of the fountain, with Rook facing it from the dark stone paving. Brasswick’s masonry towers and timbered houses rise on either side.
- **Where:** Brasswick plaza, hero at (-10, 0) looking west down the main street; 08:12.
- **Why:** The hub every session starts from: warm plaster, slate and brass under a low morning sun (docs/LOOK.md, Light). Built in src/world/town.ts.
- **Staged by:** `golden:town-square-morning` in `tools/media/shots.js`.

## Brasswick, the market street

<a href="brasswick-market-p.jpg"><img src="brasswick-market-p.jpg" height="180" alt="Brasswick, the market street, portrait 402x874"></a> <a href="brasswick-market-l.jpg"><img src="brasswick-market-l.jpg" height="180" alt="Brasswick, the market street, landscape 874x402"></a> <a href="brasswick-market-d.jpg"><img src="brasswick-market-d.jpg" height="180" alt="Brasswick, the market street, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook passes a tree planter and striped working stalls on the cobbles. The market vendors stand under the limestone wall and its roofed bastion.
- **Where:** South-west quarter of Brasswick, hero at (-45, -24); 10:30.
- **Why:** Dense, readable props at walking pace: stalls, awnings, crates (docs/LOOK.md, Materials).
- **Staged by:** `golden:market-street` in `tools/media/shots.js`.

## Brasswick, the stable and paddock

<a href="brasswick-stable-p.jpg"><img src="brasswick-stable-p.jpg" height="180" alt="Brasswick, the stable and paddock, portrait 402x874"></a> <a href="brasswick-stable-l.jpg"><img src="brasswick-stable-l.jpg" height="180" alt="Brasswick, the stable and paddock, landscape 874x402"></a> <a href="brasswick-stable-d.jpg"><img src="brasswick-stable-d.jpg" height="180" alt="Brasswick, the stable and paddock, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook stands by the timber paddock fence outside Brasswick’s stable. A yard worker, roof pennant and an opening through the stone wall stand against the distant mountain.
- **Where:** West side of town, Stable Hand Wren at (-86, 32); the loaner horse is here.
- **Why:** Mounts start here: the stable hand lends the horse (src/world/west/mounts.ts). The paddock leads out to the riding course.

## Brasswick, the trophy wall and contract board

<a href="brasswick-trophy-wall-p.jpg"><img src="brasswick-trophy-wall-p.jpg" height="180" alt="Brasswick, the trophy wall and contract board, portrait 402x874"></a> <a href="brasswick-trophy-wall-l.jpg"><img src="brasswick-trophy-wall-l.jpg" height="180" alt="Brasswick, the trophy wall and contract board, landscape 874x402"></a> <a href="brasswick-trophy-wall-d.jpg"><img src="brasswick-trophy-wall-d.jpg" height="180" alt="Brasswick, the trophy wall and contract board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Yard Trophies panel displays round brass plaques under a tiled canopy. A yellow objective marker, passers-by and the signal post frame the working courtyard.
- **Where:** East end of the plaza, trophy wall at (-11, 12), contract board at (-11, -12).
- **Why:** The kill-contract board pays for each enemy kind; the first kill of each hangs a trophy here with a joke title (ZONE-DESCRIPTION.md, Quests and economy; src/world/trophies.ts).

## Brasswick at night

<a href="brasswick-night-p.jpg"><img src="brasswick-night-p.jpg" height="180" alt="Brasswick at night, portrait 402x874"></a> <a href="brasswick-night-l.jpg"><img src="brasswick-night-l.jpg" height="180" alt="Brasswick at night, landscape 874x402"></a> <a href="brasswick-night-d.jpg"><img src="brasswick-night-d.jpg" height="180" alt="Brasswick at night, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Lamps light the BRASSWICK lettering and masonry arch at night. Their warm reflections follow the wet cobbles under the portcullis.
- **Where:** Main street, hero at (-60, 0) looking east; 22:00.
- **Why:** Night is lit by the town itself: lanterns, windows and a baked lamp map (docs/LOOK.md, Light; AAA-PLAN run 2).
- **Staged by:** `golden:town-night` in `tools/media/shots.js`.

## Brasswick in a storm

<a href="brasswick-storm-p.jpg"><img src="brasswick-storm-p.jpg" height="180" alt="Brasswick in a storm, portrait 402x874"></a> <a href="brasswick-storm-l.jpg"><img src="brasswick-storm-l.jpg" height="180" alt="Brasswick in a storm, landscape 874x402"></a> <a href="brasswick-storm-d.jpg"><img src="brasswick-storm-d.jpg" height="180" alt="Brasswick in a storm, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rain streaks run across the plaza. The clock tower and orrery fountain frame Rook while warm window and street light catches the wet paving.
- **Where:** The plaza during Storm Hour (a quest turns the zone to an evening storm until four beacons are lit).
- **Why:** Weather changes the whole zone: rain, wet ground, lightning and a dark grade (src/world/environment.ts, src/gfx/rain.ts).

## The Blast Wall gate, looking east

<a href="east-gate-p.jpg"><img src="east-gate-p.jpg" height="180" alt="The Blast Wall gate, looking east, portrait 402x874"></a> <a href="east-gate-l.jpg"><img src="east-gate-l.jpg" height="180" alt="The Blast Wall gate, looking east, landscape 874x402"></a> <a href="east-gate-d.jpg"><img src="east-gate-d.jpg" height="180" alt="The Blast Wall gate, looking east, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook stands beneath the deep limestone vault of the east gate. The teeth of the raised portcullis frame the Great Stack and paired smelter chimneys across the road.
- **Where:** Brasswick east gate, hero at (-1.5, 0); 15:00. The west half is peaceful, the east is combat.
- **Why:** The one way across into the combat half, framed as a threshold with the bands beyond (ZONE-DESCRIPTION.md, Shape).
- **Staged by:** `golden:blast-wall-gate` in `tools/media/shots.js`.

## The skyline from town

<a href="skyline-from-town-p.jpg"><img src="skyline-from-town-p.jpg" height="180" alt="The skyline from town, portrait 402x874"></a> <a href="skyline-from-town-l.jpg"><img src="skyline-from-town-l.jpg" height="180" alt="The skyline from town, landscape 874x402"></a> <a href="skyline-from-town-d.jpg"><img src="skyline-from-town-d.jpg" height="180" alt="The skyline from town, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** From the eastern parapet, Rook can see the paired chimney stacks and raised freight jib in the valley. Cargo hangs from the flying carriers crossing the evening sky.
- **Where:** Brasswick’s eastern wall walk at (7, -25), reached by the service stair from the north wall.
- **Why:** Sky traffic, the freighter lanes and far landmarks make the zone feel part of a bigger world (src/world/vista/, AAA-PLAN phase 7).

## Band 1: the Crate Fields (L1-3)

<a href="crate-fields-p.jpg"><img src="crate-fields-p.jpg" height="180" alt="Band 1: the Crate Fields (L1-3), portrait 402x874"></a> <a href="crate-fields-l.jpg"><img src="crate-fields-l.jpg" height="180" alt="Band 1: the Crate Fields (L1-3), landscape 874x402"></a> <a href="crate-fields-d.jpg"><img src="crate-fields-d.jpg" height="180" alt="Band 1: the Crate Fields (L1-3), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A nailed freight crate and wildflowers flank the road. The Great Stack rises beside a marked gate, with the limestone escarpment behind it.
- **Where:** Just east of the Blast Wall, hero at (30, 6) looking east toward the Great Stack (91, -8).
- **Why:** The first band: open meadow, crate stacks and Crate Mites, soft and readable for a level 1 hero (ZONE-DESCRIPTION.md, The east).

## Band 1: a fight in the Crate Fields

<a href="crate-fields-fight-p.jpg"><img src="crate-fields-fight-p.jpg" height="180" alt="Band 1: a fight in the Crate Fields, portrait 402x874"></a> <a href="crate-fields-fight-l.jpg"><img src="crate-fields-fight-l.jpg" height="180" alt="Band 1: a fight in the Crate Fields, landscape 874x402"></a> <a href="crate-fields-fight-d.jpg"><img src="crate-fields-fight-d.jpg" height="180" alt="Band 1: a fight in the Crate Fields, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A level 1 hero fighting a Crate Mite beside a crate stack on the field road; a red attack ring on the ground, the target frame (1 Crate Mite) at the top, the quest tracker and minimap.
- **Where:** Crate Fields beside Tallyline Post, (80, 0), three Crate Mites; 12:30.
- **Why:** Golden frame 8: grass, robots and the HUD in a fight (docs/AAA-PLAN.md section 3).
- **Staged by:** `golden:crate-fields-fight` in `tools/media/shots.js`.

## Band 1 at night: the night shift

<a href="crate-fields-night-p.jpg"><img src="crate-fields-night-p.jpg" height="180" alt="Band 1 at night: the night shift, portrait 402x874"></a> <a href="crate-fields-night-l.jpg"><img src="crate-fields-night-l.jpg" height="180" alt="Band 1 at night: the night shift, landscape 874x402"></a> <a href="crate-fields-night-d.jpg"><img src="crate-fields-night-d.jpg" height="180" alt="Band 1 at night: the night shift, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two night-shift machines occupy the wet road beneath the Great Stack. Their working lamps and the red attack warning remain visible on the dark paving.
- **Where:** Field road at (40, 6) looking east; 23:30. Night-shift robots spawn after dark.
- **Why:** Some enemies only come out at night; night variants are a little tougher and must stay readable (ZONE-DESCRIPTION.md).
- **Staged by:** `golden:night-shift-fields` in `tools/media/shots.js`.

## Band 2: the Pallet Docks (L4-6)

<a href="pallet-docks-p.jpg"><img src="pallet-docks-p.jpg" height="180" alt="Band 2: the Pallet Docks (L4-6), portrait 402x874"></a> <a href="pallet-docks-l.jpg"><img src="pallet-docks-l.jpg" height="180" alt="Band 2: the Pallet Docks (L4-6), landscape 874x402"></a> <a href="pallet-docks-d.jpg"><img src="pallet-docks-d.jpg" height="180" alt="Band 2: the Pallet Docks (L4-6), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** An inset rail curves through the stone loading yard. An oak bridge crane lifts a green freight box between two stacks, with the tower crane beyond it.
- **Where:** North-east, hero at (46, 184) looking south over the cranes; 11:00.
- **Why:** Hard surfaces and container stacks: the docks band of Pallet Jacks, gated by Big Pallet.
- **Staged by:** `golden:pallet-docks` in `tools/media/shots.js`.

## Band 2 at night

<a href="pallet-docks-night-p.jpg"><img src="pallet-docks-night-p.jpg" height="180" alt="Band 2 at night, portrait 402x874"></a> <a href="pallet-docks-night-l.jpg"><img src="pallet-docks-night-l.jpg" height="180" alt="Band 2 at night, landscape 874x402"></a> <a href="pallet-docks-night-d.jpg"><img src="pallet-docks-night-d.jpg" height="180" alt="Band 2 at night, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The dock lamps throw warm pools of light onto the wet loading yard. The crane and the rock wall recede into the blue night.
- **Where:** Pallet Docks at (70, 150) looking north-east; 22:30.
- **Why:** Floodlights and lamp heads carry the docks at night (docs/LOOK.md, Light).

## Band 3: Plumb Heights (L7-9)

<a href="plumb-heights-p.jpg"><img src="plumb-heights-p.jpg" height="180" alt="Band 3: Plumb Heights (L7-9), portrait 402x874"></a> <a href="plumb-heights-l.jpg"><img src="plumb-heights-l.jpg" height="180" alt="Band 3: Plumb Heights (L7-9), landscape 874x402"></a> <a href="plumb-heights-d.jpg"><img src="plumb-heights-d.jpg" height="180" alt="Band 3: Plumb Heights (L7-9), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A hinged oak tripod holds a brass weight over its engraved dial. The worn survey path leads toward the Great Plumb, with field standards on its timber legs and banded sandstone mesas behind it.
- **Where:** High ground around the plumb tower (206, 174); 16:00.
- **Why:** Height and depth: the band with long views and Plumb Drones, gated by Plumb Line Prime.
- **Staged by:** `golden:plumb-heights-vista` in `tools/media/shots.js`.

## Band 4: the Slagworks (L10-12) by day

<a href="slagworks-p.jpg"><img src="slagworks-p.jpg" height="180" alt="Band 4: the Slagworks (L10-12) by day, portrait 402x874"></a> <a href="slagworks-l.jpg"><img src="slagworks-l.jpg" height="180" alt="Band 4: the Slagworks (L10-12) by day, landscape 874x402"></a> <a href="slagworks-d.jpg"><img src="slagworks-d.jpg" height="180" alt="Band 4: the Slagworks (L10-12) by day, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook follows the dark haul lane beside the furnace. The curb separates the wheel tracks from the pale loading apron, and the quarry face rises beyond the signal lantern.
- **Where:** Inside the service gate, hero at (140, 8) looking east over the slag floor.
- **Why:** Heat and industry: Welder Units on slag ground where Burn is stronger (docs/COMBAT.md, statuses).

## Band 4: the Slagworks at dusk

<a href="slagworks-dusk-p.jpg"><img src="slagworks-dusk-p.jpg" height="180" alt="Band 4: the Slagworks at dusk, portrait 402x874"></a> <a href="slagworks-dusk-l.jpg"><img src="slagworks-dusk-l.jpg" height="180" alt="Band 4: the Slagworks at dusk, landscape 874x402"></a> <a href="slagworks-dusk-d.jpg"><img src="slagworks-dusk-d.jpg" height="180" alt="Band 4: the Slagworks at dusk, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The late sun picks out the joints in the freight-road flags. Water collects along the verge beside the furnace platform. The lift entrance is visible beyond the bend.
- **Where:** Hero at (146, -3) looking east; 18:18.
- **Why:** Golden frame 12: emissive slag, furnace glow and heat haze against the evening.
- **Staged by:** `golden:slagworks-dusk` in `tools/media/shots.js`.

## Band 5: Rivet Row (L13-15)

<a href="rivet-row-p.jpg"><img src="rivet-row-p.jpg" height="180" alt="Band 5: Rivet Row (L13-15), portrait 402x874"></a> <a href="rivet-row-l.jpg"><img src="rivet-row-l.jpg" height="180" alt="Band 5: Rivet Row (L13-15), landscape 874x402"></a> <a href="rivet-row-d.jpg"><img src="rivet-row-d.jpg" height="180" alt="Band 5: Rivet Row (L13-15), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook crosses a rail siding below iron gantries. The yard holds a loaded wagon, stacked plate and pipework, with the rock face visible beyond the works.
- **Where:** South-east, hero at (174, -144) looking north-east; 14:00.
- **Why:** Industrial detail at street scale: gantries and riveted plate, the Riveters' band, gated by Old Reliable.
- **Staged by:** `golden:rivet-row` in `tools/media/shots.js`.

## Band 6: the Arc Field (L16-18)

<a href="arc-field-p.jpg"><img src="arc-field-p.jpg" height="180" alt="Band 6: the Arc Field (L16-18), portrait 402x874"></a> <a href="arc-field-l.jpg"><img src="arc-field-l.jpg" height="180" alt="Band 6: the Arc Field (L16-18), landscape 874x402"></a> <a href="arc-field-d.jpg"><img src="arc-field-d.jpg" height="180" alt="Band 6: the Arc Field (L16-18), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The ribbed porcelain power bushings rise over cable trenches. Rook stands on the pale yard paving with the Titan gate visible through the electrical works.
- **Where:** South, hero at (80, -178) looking west; 13:00.
- **Why:** The last band: coils and arcs of energy, Arc Sentries, Foreman Unit 7 at its gate.
- **Staged by:** `golden:arc-field` in `tools/media/shots.js`.

## Band 6 in a storm

<a href="arc-field-storm-p.jpg"><img src="arc-field-storm-p.jpg" height="180" alt="Band 6 in a storm, portrait 402x874"></a> <a href="arc-field-storm-l.jpg"><img src="arc-field-storm-l.jpg" height="180" alt="Band 6 in a storm, landscape 874x402"></a> <a href="arc-field-storm-d.jpg"><img src="arc-field-storm-d.jpg" height="180" alt="Band 6 in a storm, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rain cuts across the porcelain bushings and cable trenches at Arc Field. The electrical discharge lights the wet yard beneath a dark cloud bank.
- **Where:** Arc Field, hero at (80, -178) looking west, Storm Hour.
- **Why:** Shock chains further in rain and storm (docs/COMBAT.md), and the coils read best against a dark sky.
- **Staged by:** `golden:arc-field` in `tools/media/shots.js`.

## Storm Hour at a beacon

<a href="storm-beacon-p.jpg"><img src="storm-beacon-p.jpg" height="180" alt="Storm Hour at a beacon, portrait 402x874"></a> <a href="storm-beacon-l.jpg"><img src="storm-beacon-l.jpg" height="180" alt="Storm Hour at a beacon, landscape 874x402"></a> <a href="storm-beacon-d.jpg"><img src="storm-beacon-d.jpg" height="180" alt="Storm Hour at a beacon, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Storm Hour on the northern causeway: rain across a lit lighthouse-like beacon, wet boards, a dark storm sky with sun breaking low.
- **Where:** Beacon 1 on the northern causeway (-11, 146), one beacon lit; 19:24, storm.
- **Why:** Golden frame 17: the storm quest lights four beacons across the zone to end it.
- **Staged by:** `golden:storm-beacon` in `tools/media/shots.js`.

## Outpost, band 1: Tallyline Post

<a href="outpost-tallyline-p.jpg"><img src="outpost-tallyline-p.jpg" height="180" alt="Outpost, band 1: Tallyline Post, portrait 402x874"></a> <a href="outpost-tallyline-l.jpg"><img src="outpost-tallyline-l.jpg" height="180" alt="Outpost, band 1: Tallyline Post, landscape 874x402"></a> <a href="outpost-tallyline-d.jpg"><img src="outpost-tallyline-d.jpg" height="180" alt="Outpost, band 1: Tallyline Post, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook reaches the semaphore from the stone haul road. The twin paddles, oil lantern and striped pennant silhouette against the sky above the meadow stalls.
- **Where:** (64, -14), Crate Fields. Giver Tally Brock, vendor Dobbs.
- **Why:** A semaphore and a lantern mark the place where rookies pick up work and unlock the dispatch post.

## Outpost, band 2: Berth Nine

<a href="outpost-berth-nine-p.jpg"><img src="outpost-berth-nine-p.jpg" height="180" alt="Outpost, band 2: Berth Nine, portrait 402x874"></a> <a href="outpost-berth-nine-l.jpg"><img src="outpost-berth-nine-l.jpg" height="180" alt="Outpost, band 2: Berth Nine, landscape 874x402"></a> <a href="outpost-berth-nine-d.jpg"><img src="outpost-berth-nine-d.jpg" height="180" alt="Outpost, band 2: Berth Nine, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The semaphore stands to the left of the supply stall. The camp’s striped pennant and yellow canvas carry through to the barrels and loading yard below the cliffs.
- **Where:** (76, 101), Pallet Docks. Giver Marlo Venn, vendor Jessa Pike.
- **Why:** The dispatch post and the gear at ground level identify the work done in this camp.

## Outpost, band 3: Benchmark Camp

<a href="outpost-benchmark-p.jpg"><img src="outpost-benchmark-p.jpg" height="180" alt="Outpost, band 3: Benchmark Camp, portrait 402x874"></a> <a href="outpost-benchmark-l.jpg"><img src="outpost-benchmark-l.jpg" height="180" alt="Outpost, band 3: Benchmark Camp, landscape 874x402"></a> <a href="outpost-benchmark-d.jpg"><img src="outpost-benchmark-d.jpg" height="180" alt="Outpost, band 3: Benchmark Camp, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Brass surveying rings encircle the signal post below the lantern. The camp sits in red earth among range markers, a small fire and striped canvas against the bluffs.
- **Where:** (172, 132), Plumb Heights. Giver Ilse Marrow, vendor Fennick.
- **Why:** The dispatch post and the gear at ground level identify the work done in this camp.

## Outpost, band 4: Cinder Gate at dusk

<a href="outpost-cinder-gate-p.jpg"><img src="outpost-cinder-gate-p.jpg" height="180" alt="Outpost, band 4: Cinder Gate at dusk, portrait 402x874"></a> <a href="outpost-cinder-gate-l.jpg"><img src="outpost-cinder-gate-l.jpg" height="180" alt="Outpost, band 4: Cinder Gate at dusk, landscape 874x402"></a> <a href="outpost-cinder-gate-d.jpg"><img src="outpost-cinder-gate-d.jpg" height="180" alt="Outpost, band 4: Cinder Gate at dusk, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The stoker’s signal post, with four flared louvres beneath its lantern, rises above the wet cobbles. Furnace light reflects across the camp at dusk.
- **Where:** (198, -17), Slagworks. Giver Okoro Hale, vendor Cass Ember.
- **Why:** The warm signal lamp and hearth guide the return along the wet slag road at dusk.

## Outpost, band 5: Lineman's Rest

<a href="outpost-linemans-rest-p.jpg"><img src="outpost-linemans-rest-p.jpg" height="180" alt="Outpost, band 5: Lineman's Rest, portrait 402x874"></a> <a href="outpost-linemans-rest-l.jpg"><img src="outpost-linemans-rest-l.jpg" height="180" alt="Outpost, band 5: Lineman's Rest, landscape 874x402"></a> <a href="outpost-linemans-rest-d.jpg"><img src="outpost-linemans-rest-d.jpg" height="180" alt="Outpost, band 5: Lineman's Rest, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Hoist wheels flank a crosshead beneath the post lantern. Rook faces the supply yard with its blue-and-cream awning and the pale rock wall beyond.
- **Where:** (186, -166), Rivet Row. Giver Pell Quarry, vendor Old Tamsy.
- **Why:** The dispatch post and the gear at ground level identify the work done in this camp.

## Outpost, band 6: Last Light at night

<a href="outpost-last-light-p.jpg"><img src="outpost-last-light-p.jpg" height="180" alt="Outpost, band 6: Last Light at night, portrait 402x874"></a> <a href="outpost-last-light-l.jpg"><img src="outpost-last-light-l.jpg" height="180" alt="Outpost, band 6: Last Light at night, landscape 874x402"></a> <a href="outpost-last-light-d.jpg"><img src="outpost-last-light-d.jpg" height="180" alt="Outpost, band 6: Last Light at night, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The lantern and suspended ceramic insulators rise above Rook against the stars. The hearth and blue yard lights reflect off the wet road beside the wall.
- **Where:** (22, -100), Arc Field. Giver Sorrel Vey, vendor Wick.
- **Why:** The signal lantern marks the safe camp among the power lines after dark.

## The west: the weapon range

<a href="west-range-p.jpg"><img src="west-range-p.jpg" height="180" alt="The west: the weapon range, portrait 402x874"></a> <a href="west-range-l.jpg"><img src="west-range-l.jpg" height="180" alt="The west: the weapon range, landscape 874x402"></a> <a href="west-range-d.jpg"><img src="west-range-d.jpg" height="180" alt="The west: the weapon range, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The range lanes run from marked targets to a water tower, backed by autumn trees and grey quarry peaks.
- **Where:** (-69, -90), north-west of town. Practice dummies and long lanes; Target Rush at (-84, -75).
- **Why:** Somewhere safe to learn every weapon (ZONE-DESCRIPTION.md, The west; src/world/west/range.ts).

## The west: the riding course, on horseback

<a href="west-riding-course-p.jpg"><img src="west-riding-course-p.jpg" height="180" alt="The west: the riding course, on horseback, portrait 402x874"></a> <a href="west-riding-course-l.jpg"><img src="west-riding-course-l.jpg" height="180" alt="The west: the riding course, on horseback, landscape 874x402"></a> <a href="west-riding-course-d.jpg"><img src="west-riding-course-d.jpg" height="180" alt="The west: the riding course, on horseback, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook rides the loaner horse toward the first brass hoop on the lakeshore. The lap timer and ring count appear above the water.
- **Where:** Riding course (-125, 82), loaner horse from the stable; 16:30.
- **Why:** Golden frame 19: rings, jumps and a lap timer for the horse (src/world/west/riding.ts).
- **Staged by:** `golden:riding-course` in `tools/media/shots.js`.

## The west: the physics yard

<a href="west-physics-yard-p.jpg"><img src="west-physics-yard-p.jpg" height="180" alt="The west: the physics yard, portrait 402x874"></a> <a href="west-physics-yard-l.jpg"><img src="west-physics-yard-l.jpg" height="180" alt="The west: the physics yard, landscape 874x402"></a> <a href="west-physics-yard-d.jpg"><img src="west-physics-yard-d.jpg" height="180" alt="The west: the physics yard, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Loose crates sit on the stone and iron paving. The Lock-up gate and its mechanical scale stand at left, with a seesaw and ramps in the yard.
- **Where:** (-145, -100). Pressure plates, crates, see-saws, a ball run; lever at (-125, -117).
- **Why:** A toy box for the physics engine (Rapier): plates open a gate, crates tumble (src/world/west/physics.ts).

## The west: the long zipline into town

<a href="west-zipline-p.jpg"><img src="west-zipline-p.jpg" height="180" alt="The west: the long zipline into town, portrait 402x874"></a> <a href="west-zipline-l.jpg"><img src="west-zipline-l.jpg" height="180" alt="The west: the long zipline into town, landscape 874x402"></a> <a href="west-zipline-d.jpg"><img src="west-zipline-d.jpg" height="180" alt="The west: the long zipline into town, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook hangs from the cable above Brasswick. Slate and clay roofs, lit workshop signs and crenellated walls pass underneath.
- **Where:** From the tower at (-52, 30 m up, -159) down into Brasswick; 16:30.
- **Why:** Golden frame 20: speed and a composed view of the town on the way in.
- **Staged by:** `golden:zipline-into-town` in `tools/media/shots.js`.

## The west: the climb yard

<a href="west-climb-yard-p.jpg"><img src="west-climb-yard-p.jpg" height="180" alt="The west: the climb yard, portrait 402x874"></a> <a href="west-climb-yard-l.jpg"><img src="west-climb-yard-l.jpg" height="180" alt="The west: the climb yard, landscape 874x402"></a> <a href="west-climb-yard-d.jpg"><img src="west-climb-yard-d.jpg" height="180" alt="The west: the climb yard, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A posted route marks the Summit Climb. A cut-stone arch, raised platforms and cable work stand against the quarried face just beyond the approach.
- **Where:** (-204, -62): scramble wall, ladders, rope bridges; the summit ledge at (-230, -76).
- **Why:** Vertical play in the peaceful half (src/world/west/climb.ts).

## The west: the Rock lookout

<a href="west-rock-lookout-p.jpg"><img src="west-rock-lookout-p.jpg" height="180" alt="The west: the Rock lookout, portrait 402x874"></a> <a href="west-rock-lookout-l.jpg"><img src="west-rock-lookout-l.jpg" height="180" alt="The west: the Rock lookout, landscape 874x402"></a> <a href="west-rock-lookout-d.jpg"><img src="west-rock-lookout-d.jpg" height="180" alt="The west: the Rock lookout, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** From the Rock’s bench, the range and its water tower sit below a long aqueduct. Quarry cliffs rise across the valley in the afternoon light.
- **Where:** The bench on the Rock (-179, 39 m up, -199), with its vista camera; 15:30.
- **Why:** Golden frame 18: the zone's big vista, earned by a climb.
- **Staged by:** `golden:rock-lookout` in `tools/media/shots.js`.

## The west: the hoverboard park

<a href="west-hover-park-p.jpg"><img src="west-hover-park-p.jpg" height="180" alt="The west: the hoverboard park, portrait 402x874"></a> <a href="west-hover-park-l.jpg"><img src="west-hover-park-l.jpg" height="180" alt="The west: the hoverboard park, landscape 874x402"></a> <a href="west-hover-park-d.jpg"><img src="west-hover-park-d.jpg" height="180" alt="The west: the hoverboard park, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A black iron rail runs across the pale apron. Beyond the curved ramps stand the open drying shop and the kiln chimney.
- **Where:** (-67, 187), south-west of town; the board rack is at (-40, 159).
- **Why:** Kickers, a halfpipe, rails and a bowl for the hoverboard (src/world/west/hover.ts).

## The west: the movers run

<a href="west-movers-run-p.jpg"><img src="west-movers-run-p.jpg" height="180" alt="The west: the movers run, portrait 402x874"></a> <a href="west-movers-run-l.jpg"><img src="west-movers-run-l.jpg" height="180" alt="The west: the movers run, landscape 874x402"></a> <a href="west-movers-run-d.jpg"><img src="west-movers-run-d.jpg" height="180" alt="The west: the movers run, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A lamp-framed sign marks the paved approach to Movers Run. The coolant reflects the platforms and the five stone spans that carry the return pipe on the far bank.
- **Where:** (-70, 96): moving platforms, lifts and conveyors.
- **Why:** A timed platform course (src/world/west/moversrun.ts).

## The Training Vault portal

<a href="vault-portal-p.jpg"><img src="vault-portal-p.jpg" height="180" alt="The Training Vault portal, portrait 402x874"></a> <a href="vault-portal-l.jpg"><img src="vault-portal-l.jpg" height="180" alt="The Training Vault portal, landscape 874x402"></a> <a href="vault-portal-d.jpg"><img src="vault-portal-d.jpg" height="180" alt="The Training Vault portal, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The stone-arched Training Vault lift stands on the Slagworks landing. Its iron gates stay closed until Ines issues a keycard.
- **Where:** Slagworks edge, portal at (215, 8).
- **Why:** The mini dungeon sits physically inside the zone cube, underground, reached by a portal (ZONE-DESCRIPTION.md, Shape).

## The Training Vault: the Warden's hall

<a href="vault-warden-hall-p.jpg"><img src="vault-warden-hall-p.jpg" height="180" alt="The Training Vault: the Warden's hall, portrait 402x874"></a> <a href="vault-warden-hall-l.jpg"><img src="vault-warden-hall-l.jpg" height="180" alt="The Training Vault: the Warden's hall, landscape 874x402"></a> <a href="vault-warden-hall-d.jpg"><img src="vault-warden-hall-d.jpg" height="180" alt="The Training Vault: the Warden's hall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook faces the Warden inside the brass examination ring. Round columns flank the gallery doors, with amber lights under the timber roof.
- **Where:** Fourth room of the vault, underground at (200, -54, -60).
- **Why:** Golden frame 21: interior light; the vault is a puzzle, a fight, a climb and the Vault Warden (src/world/vault.ts).
- **Staged by:** `golden:vault-warden` in `tools/media/shots.js`.

## The gauntlet courts

<a href="gauntlet-p.jpg"><img src="gauntlet-p.jpg" height="180" alt="The gauntlet courts, portrait 402x874"></a> <a href="gauntlet-l.jpg"><img src="gauntlet-l.jpg" height="180" alt="The gauntlet courts, landscape 874x402"></a> <a href="gauntlet-d.jpg"><img src="gauntlet-d.jpg" height="180" alt="The gauntlet courts, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook faces the central floor markings of Court I. The guild’s banners and spectator arcade line the north wall below the quarry face.
- **Where:** Inside Court I, just through the south door. The start console is at (88, -203).
- **Why:** Wave survival in three sealed courts, five waves, an elite in the middle waves (ZONE-DESCRIPTION.md, The east).

## The gauntlet, mid-wave

<a href="gauntlet-wave-p.jpg"><img src="gauntlet-wave-p.jpg" height="180" alt="The gauntlet, mid-wave, portrait 402x874"></a> <a href="gauntlet-wave-l.jpg"><img src="gauntlet-wave-l.jpg" height="180" alt="The gauntlet, mid-wave, landscape 874x402"></a> <a href="gauntlet-wave-d.jpg"><img src="gauntlet-wave-d.jpg" height="180" alt="The gauntlet, mid-wave, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook fights Crate Mites on the flagstone ring in Court I. The red attack marks, damage numbers and wave counter show the first wave in progress.
- **Where:** Court A, a wave running; 13:00.
- **Why:** Golden frame 22: crowd combat.
- **Staged by:** `golden:gauntlet-wave` in `tools/media/shots.js`.

## The boss portal to the Crate Titan

<a href="titan-door-p.jpg"><img src="titan-door-p.jpg" height="180" alt="The boss portal to the Crate Titan, portrait 402x874"></a> <a href="titan-door-l.jpg"><img src="titan-door-l.jpg" height="180" alt="The boss portal to the Crate Titan, landscape 874x402"></a> <a href="titan-door-d.jpg"><img src="titan-door-d.jpg" height="180" alt="The boss portal to the Crate Titan, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook faces the Titan Works freight lift against the yard's inner wall, its sign reading Test Hall and Freight Lift between two lanterns. Weak: the lift's timber doors show shut; the staging sets the gauntlet-clear flag after the yard is built, and the lift reads that flag only when it is built.
- **Where:** Arc Field: the Titan yard at (24, -118), its freight lift against the inner wall at (21, -116). The yard's door opens after the first gauntlet clear.
- **Why:** A raid door: the arena is hidden, reached through this portal (ZONE-DESCRIPTION.md).

## The Crate Titan's arena

<a href="titan-arena-p.jpg"><img src="titan-arena-p.jpg" height="180" alt="The Crate Titan's arena, portrait 402x874"></a> <a href="titan-arena-l.jpg"><img src="titan-arena-l.jpg" height="180" alt="The Crate Titan's arena, landscape 874x402"></a> <a href="titan-arena-d.jpg"><img src="titan-arena-d.jpg" height="180" alt="The Crate Titan's arena, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Unpacked Titan faces Rook across the iron runway. High windows light the hall behind it, and a red attack warning covers the floor between them.
- **Where:** The arena interior at (80, -179, -120), phase 2 of the fight.
- **Why:** Phase two strips the chest shutters from the Titan and exposes the working firebox.
- **Staged by:** `golden:crate-titan-phase2` in `tools/media/shots.js`.

## The zone map

<a href="map-p.jpg"><img src="map-p.jpg" height="180" alt="The zone map, portrait 402x874"></a> <a href="map-l.jpg"><img src="map-l.jpg" height="180" alt="The zone map, landscape 874x402"></a> <a href="map-d.jpg"><img src="map-d.jpg" height="180" alt="The zone map, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The map panel (a bottom sheet in portrait, a window in landscape and desktop): Brasswick with its gates, the west courses (physics yard, weapon range, riding course, movers run), the gates into Crate Fields and Pallet Docks, the tracked quest pinned top left. It opens on the player's surroundings; pinch or the +/- buttons show the whole zone.
- **Where:** Menu tray, Map (or M on a desktop). A bottom sheet on an upright phone; a window in landscape and on a desktop.
- **Why:** The whole zone at a glance: bands with their levels, gates, camps, courses (src/ui/map.ts; docs/HUD.md, Panels).
- **Staged by:** `pn:map` in `tools/media/shots.js`.
