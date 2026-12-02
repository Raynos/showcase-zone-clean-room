# Highland Foundry

[Review the playable Highland Foundry remaster](highland/REMASTER.md).

## What the player should remember

“I went back for the same fight. This time I saw the forks drop, rolled across the charge, and broke the exposed battery with the weapon I brought from town.”

Brasswick should make that story possible. On arrival, the player sees a town that can build extraordinary machines, meets a person who needs help, and can see where to go from the gate. On return, the damaged machine pays for an upgrade whose effect they can feel on the next pull. The art target is the approved limestone and brass town with an indigo-clad traveler, a working fountain and a cold mountain skyline. The field target is a machine with enough mass that it looks dangerous before a health bar appears. [Concept atlas](https://cratefall-art-atlas.raynos.chatgpt.site)

Use the current game as the baseline. Its 500 m cube, west/east split, four centered roads, separate interior volumes, real-time combat, weather, progression, mobile HUD and save data already support this loop. The visual rebuild can ship town by town and encounter by encounter on this code. The slice is a first implementation of the art direction. The following production stages describe the remainder. [Original zone contract](../ZONE-DESCRIPTION.md) · [Round-one play review](REVIEW-R1.md) · [Gameplay repair plan](ROUND-2-PLAN.md)

## Research that changes production

| Reference | Decision for this game | How to catch a bad implementation |
| --- | --- | --- |
| Guild Wars 2 | Give each outpost a visible before/after state. In the first camp, a worker, repaired hoist and open service point should tell a returning player what they achieved. | Approach across the field with the tracker closed. Ask what changed, who can help and where the next threat is. Test leaving, saving and returning. |
| Black Desert Online | Use the existing sky prefilter and key light to separate brushed brass, wet cobbles and rough lime mortar. Give the material artist a fixed daylight, shade and firelight capture before approving a swatch. | Walk from dark gate to sunny field while a Pallet Jack winds up. Check battery, fork edge and road during the exposure transition. |
| Crimson Desert | Drive scree, grass and brush placement from slope, shelter and water. Reserve hand-authored clearings around combat, gate sightlines, ladders and landings. | Walk both directions with a fixed seed and with a second dressing seed. The crane, route and enemy feet should be visible in both. |
| Genshin Impact | Approve characters in motion against actual backgrounds. Carry foliage color into the ground texture so reduced grass density holds up at phone distance. Give the active opponent full animation priority. | Stage a fork charge against grass and stone. Recognize anticipation, commitment and recovery from three stills. Compare near grass against its far transition during a pan. |
| Fifteen procedural references | Loft the hauler between axle hard points, bake overlapping slate into material relief, use controlled sky reflections and test distant tree cards for parallax errors. | Compare rotation and raking-light clips, hero distance and a second view around each silhouette. Reject detail that flickers or exposes intersections on movement. |

The research chapters distinguish creator claims, observed frames, published code and our proposed adaptations. [Four game production studies](HIGHLAND-GAMES.md) · [All 15 X references, source checks and phone budgets](HIGHLAND-RESEARCH.md)

## What the slice has proved

The new fountain runs in the main scene, the gate has a dressed stone arch, and the ground and grass share the cooler highland palette. Rook and the Pallet Jack use the existing skeletons with newly exported geometry. Starting a side quest preserves the current pin. A fresh-save input test reached five mite kills at 1:49 and handed in at 2:13. An independent nine-minute route reached level 4 with 64 kills and no reported stalls. The focused run died twice before returning for preparation. At the same level with the same blade, the forge raised base attack from 12.72 to 14.628. The player killed five more mites including a rare and the purchase survived reload. The riding side quest funded part of the test. This validates the mechanics; uncoached human legibility and sustained phone performance still need measurement. [Focused expedition and measured timings](highland/PLAYTEST.md)

The closest image-to-game match is the silhouette of the town instrument. The largest gap is the cast. The concept traveler has a longer, layered silhouette, the reference machine fills the frame with mechanical weight, and the actual townsfolk still have broad faces and rounded clothing. The next character review should put the traveler, Odell and the hauler side by side at conversation distance and at normal combat distance, under the same sun.

## Build order and evidence required to expand

Work estimates below are **provisional person-weeks** for an experienced generalist with an artist reviewing the generated kits. Parallel art work can shorten calendar time. Resolve the first two stages and record real throughput before scheduling the remaining bands.

| Stage | Deliverable | Dependency and release decision | Effort |
| --- | --- | --- | --- |
| 1. Establish the scene | Register original and concept frames, lock a repeatable game camera, hero height, lens and time of day. Build the Mainspring, traveler colors and silhouette, dressed masonry, quiet gate and a daylight key. | Begin with the town and field pairs in the atlas. Approve near, medium, moving camera and a night reverse angle. Record which details are missing. | 1–2 |
| 2. Prove a round trip | A fresh player takes Odell's contract, crosses the gate, learns one dodge, keeps salvage, buys or equips a first improvement and beats a familiar threat. A stronger optional enemy is visible from the safe road. | Keep a fresh save, a returning save and an unboosted recording. Observe at least three new players without coaching. Record first missed cue and first useful purchase. | 2–3 |
| 3. Ship reusable art kits | Town walls, windows, eaves, forge, ridge, grass, conifers and six machine body families. Supply attachment anchors, scale, surface roles, expensive/cheap representation and a hand-authored exception for each. | Directly compare two streets and two camps using the kit. If they look interchangeable, vary silhouettes and layout before adding texture. | 3–5 |
| 4. Rebuild the six bands | Work down the table below, in adjacent pairs. Ship an outpost, common, elite, night view, path and return shortcut in each band. | A clean traversal into the next band, a quest-supported return trip, medium-tier contact sheet and an unboosted economy trace per pair. | 5–8 |
| 5. Finish the west and interiors | Eight courses, four vault rooms, three gauntlet courts, Titan arena, storm and night variants. | All entries and exits work in old saves. Release cameras recover from walls, lifts, ledges, the Titan's feet and the Rock passage. | 4–7 |
| 6. Release pass | Full corpus review, motion captures, crowd pressure, inventory and shop clarity, accessibility, phone thermals, reload and offline checks. | Human sign-off on a real phone and desktop. Compare opening and endgame build to their own pinned baseline. | 2–4 |

## Zone-by-zone art and encounter brief

| Place | The visual anchor | Encounter or use | Geometry and lighting work |
| --- | --- | --- | --- |
| Brasswick | Armillary clock in running water; slate roofs stagger below the snowy ridge | Odell offers the first contract. Pim fits the reward. The board, gate and bench occupy distinct sightlines. | Cut voussoirs at arch openings. Stack believable plinths, tie beams and eaves. Introduce tool-use wear by hinges and wet splash lines at the basin. Keep stalls clear of the follow camera. |
| Crate Fields, 1–3 | Dry stone walls and a freight stack above wind-flattened grass | Five Mites teach their hop. Gatecrasher tests a lateral dodge. A retreat path gives the player a way to preserve loot. | Use the terrain mask for wheel ruts and grass loss. Mite legs take load before the lid snaps; dust marks the landing. Paint the attack boundary once. |
| Pallet Docks, 4–6 | Tall lattice dock crane above a muddy timber slip | Pallet Jack commits to its line. Big Pallet can be flanked when its forks dig in. | Cross-section-built cowl, forks and axle-aligned joints; worn bright contact edges. Tread marks and spray stay near the ground. |
| Plumb Heights, 7–9 | Survey tripod and hanging mass against a broken escarpment | Drones teach vertical aim; Prime makes the player move between exposed and sheltered ledges. | Strata follow the cliff. Place yellow lichen and small ropes at usable edges. Keep the climb route and sightline to the return gate open. |
| Slagworks, 10–12 | Twin furnace stacks, hot doors, cool exterior steel | Welder exposes its mask when it finishes the sweep. Distinguish its real danger from background sparks. | One foundry light source per furnace mouth, soot above, warm reflected light at the floor. Give the boss arena and Vault door distinct silhouettes. |
| Rivet Row, 13–15 | Slipway hammerhead above rows of steel ribs | Riveter pins a line before firing. The night elite's burst leaves a recovery interval. | Reuse the rolled-steel kit; swap rib spacing and broken bays for scale. Test camera collision along the row and behind a large target. |
| Arc Field, 16–18 | Lightning arrestors, porcelain insulators and a great coil | Arc Sentry marks a circuit. Foreman's adds need separate readable commitments. | Ground the cables in trenches. Flash only the energized segment. The unpowered poles form a recognizable silhouette in daylight. |
| Storm, night and return | Four sheltered beacon towers and warm windows on the horizon | A changed shift has different enemies, pay and services. Lighting all beacons clears the storm. | Distinguish beacon states with shutters and smoke as well as light. Preserve the weather clock and quest flags through reload and travel. |

Each band gate keeps its original level, key or boss dependencies. Six outposts need an undamaged, threatened and reclaimed visual state driven by their existing flags. Contracts, trophy, Tally Book, Strongbox and return tasks should give a geared character a reason to come back. Tie a physical object on the trophy wall to the earned record. [Layout](../src/world/layout.ts) · [Quests and contracts](../src/data/quests.ts) · [Outposts](../src/data/outposts.ts)

## West, vault and finale

| Existing activity | Highland treatment and play check |
| --- | --- |
| Weapon range and physics yard | A military practice wall and working mill separate the spaces. Lane distances remain legible. The pressure plate, see-saw and ball run must explain their direction through pivots, weight and sound. |
| Riding course and movers run | Weathered timber standards frame a horse at speed. Freight lifts and conveyors share drive shafts and counterweights. Keep jump clearance, landing width, timers and personal bests. |
| Grapple, zipline and climb yard | Silhouette the hook against the sky, sag the rope and show the far landing. Ladders read from below, rope bridges have steady anchors, and the zipline reveals the fountain on return. |
| The Rock and hoverboard park | Shape the cave mouth and seat the bench in a sheltered patch. Carved quarry ramps, rails and bowl retain their collision profiles. Test chase camera through the squeeze and over the coping. |
| Training Vault | Four separate rooms teach a pressure mechanism, then combat, then climbing, then the Warden. Reuse masonry with different vault spans, shaft depth and light direction. Keep the solved route visible on the way back. |
| Gauntlet | Three courts use different silhouettes and cover. Gate hardware physically closes for five waves; a middle elite gets space for its tell. Keep the warning, hit and reward readable in a full pack. |
| Crate Titan | At 15 m, foot anchoring, a swinging load and visible structural failure sell weight. Stage three distinct phases. After each move the safe side is visible from melee and bow cameras. Gate access still follows a gauntlet clear. |

## Rendering, movement and content pipeline

1. **Set scale from play.** Use the live camera, capsule, player height, door and axle positions. Freeze hero, enemy, landmark and HUD rectangles from a reference screenshot. Paintovers may invent hidden details. Reconcile those in plan, elevation and a reverse gameplay view before building a kit.
2. **Build geometry at the appropriate scale.** Put outline and structural joints in mesh. Use repeated cross-sections for machinery; lathe brass and stone; instance brackets, pins and sparse vegetation. Bake slate overlap, chisel marks, threaded fittings and edge wear into the existing compressed surface set. Reserve separate vertices for features visible against the sky. Preserve collision, sockets, weapon reach and camera volumes.
3. **Give materials physical roles.** A limestone wall stays rough, exposed brass shows a broad reflected sky, polished bearing edges catch a tighter streak, aged painted steel shows underlying metal at contact points. Bake large variation separately from fine pores. Put dirt beneath ledges and water below spouts. Review in dry, rain and firelight before publishing surface atlases.
4. **Generate where it helps placement.** Seed species and large clusters by parcel, then use height, slope, dampness and path distance to place vegetation. Use masks for planned routes, drainage and encounter silhouettes. Give artists override polygons and a stable placement seed. Log seed and geometry counts in captures.
5. **Choreograph first, emit second.** Give every enemy a planted anticipation, a committed strike and a clear punish window. Align damage to the weapon socket and the animation frame. Blade effects follow the edge; arrows show a hit at the target. A rifle discharge gets a short flash, local smoke and recoil. Keep one persistent danger cue for each active attack. Protect accessibility colors and shape cues at low quality.
6. **Make improvement visible in use.** Put the weapon model and comparison in the shop, show the salvage cost and the resulting improvement, and let the player equip the purchase immediately. On a rematch compare the same foe's guard break, time-to-kill and number of safe openings. Reserve a named drop or visible salvage component for a dangerous optional pull.
7. **Stage discoveries.** At each gate show one destination, one nearby choice and a way home. The NPC scene should tell the player what the town needs. The quest journal pins one intention, untracked side work remains in the log, and hand-in provides a next destination. Preserve gray and yellow eligibility markers and a visible locked-state explanation.
8. **Test on the shipping renderer.** Keep Rapier, WebGL2, the current chunk system, pooled particles, PMREM and existing camera harness. Put rendering experiments behind a quality switch during measurement. Compare CPU and GPU time at the same camera, device, pixel ratio and save. Select a cheaper implementation when movement makes the detail indistinguishable.

## Acceptance and review

- **Art.** For each registered source frame inspect its generated target and repeat the actual game camera. Record silhouette, light direction, color hierarchy, surface scale, outfit, enemy tell and HUD legibility. A concept frame illustrates intent. Only a capture of the running renderer counts as implemented. Review forest, town and crowds in motion for transparency sorting, aliasing, LOD popping and repeated patterns.
- **Play.** On a fresh save watch a player take a quest, fight, loot, return, equip and win the rematch. Never prompt them on which menu to open during the test. Record elapsed time and every failed inference. Check all five weapons, prerequisites, each elite, the storm and night reset, each course best, four vault rooms, five gauntlet waves, three Titan phases and after-hours content across save/reload.
- **Mobile.** Proposed minimum is a sustained 30 fps medium phone run after ten minutes, p95 frame time at most 33.3 ms, with no lost input or WebGL context. Target 60 fps where headroom exists. Run a fixed camera through town, grass, charge, weather and town again; record device, OS, render scale, p50/p95/p99, memory where available and peak draw/triangle counts. Include daylight, wet ground and peak crowd. Baseline and candidate must run on the same hardware. Existing desktop emulation figures and generated art provide no phone performance measurement.
- **Save and world integrity.** Record player position, flags, purchases, inventory, pins and best times before and after upgrade. Test all four edge exits, all portals, death, skip, return and re-entry. Check new geometry against nav openings and the physical separation of interior volumes. Separate unboosted progression timings from fast QA traversal.
- **Budget decisions.** Cut distant per-tree geometry before silhouette quality, cut repeated sparks before attack tells, and reduce background NPC animation frequency before the current opponent. If a new material costs texture memory, replace a redundant layer and profile. Keep a baseline, a changed build and matching images for each decision.

The review site's frame register covers the 182 catalogued stills and 22 clip/trailer posters. Each row pairs a source with a Highland target. Original video remains the reference for timing. The game captures under this document's companion directory are reproducible with the repository's golden camera harness. [Media inventory](media) · [Capture harness](../tools/golden.sh) · [In-engine captures](highland/captures)
