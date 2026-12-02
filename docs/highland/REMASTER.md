# Highland Foundry in play

The approved quarry scene is the visual target. The game images below come from the WebGL renderer. The encounter pairs Rook with Big Pallet outside Brasswick using a staged review camera. The regular follow camera and HUD are visible in the combat gallery.

| Approved quarry | Playable approach |
| --- | --- |
| ![Concept of a traveler facing a freight crawler outside a limestone gate](approved-quarry.webp) | ![Rook and the tracked freight crawler outside Brasswick](captures/foundry-approach.jpg) |

To play the current checkout, run `npm ci` and `npm run dev`, open the local URL printed by Vite and take **First Day on the Yard** from Odell. The east gate leads to the Crate Fields. Bring the salvage back to Pim’s bench to upgrade the blade.

## December 2 playable review

**Playable revision** [`99f6824`](https://github.com/Raynos/showcase-zone-clean-room/commit/99f6824). The release passed 29 checks, including startup on all four quality settings, both interiors, cached startup and missing assets. The medium-quality first launch downloaded 8.61 MB before play. The [media library](../media/README.md) contains 507 JPEGs and 22 videos. The [cast sheet](cast.jpg) includes all 38 residents in their own conversations.

| Stop | What to try | Game captures |
| --- | --- | --- |
| Brasswick shops | At Voss’s counter, inspect a weapon and rotate it. At Pim’s workshop, expand a fitting to see how the next tier sits on Rook. Voss has 13 weapons to inspect. The purchase check bought all five armour tiers and all three boot tiers, then reloaded the equipped character. | [Armoury and workshop on a phone viewport](equipment-preview.jpg) |
| Western riding course | Walk through the open paddock gate to Wren’s bay cob, mount and take the course. The shoulder, barrel and quarters now form one moving skin. The final native lap took 27.22 seconds and cleared all 12 rings, including four jumps. | [Idle and gallop](riding-cob.jpg) · [Same fence jump before and after the scarf fix](riding-fence.jpg) |
| Hoverboard Park | Check out the middle board, start the clock and follow the turn past the kiln. Across several 60-second rides, the player caught all five grind rails. The emulated phone halfpipe run banked 20,520 points. | [Five rails under player control](park-rails.jpg) |
| Training Vault | Walk through the cut-stone arch to face the Warden. Its eight lamp sockets still accept the rifle and blade. A level-12 checkpoint character cleared the boss in 96 seconds of combat with one kit and zero deaths. | [The same fight camera before and after construction](vault-examiners-gallery.jpg) |
| Titan Works | Look up from the floor at the quarry through the foundry’s upper windows. Eight fans turn behind their grilles and accelerate while the floor vents fire. The worn iron catches the daylight and the moving boss. The panorama was photographed above the outdoor Titan yard at 13:36 game time. | [Same camera in phase two, earlier hall on the left](titan-quarry-windows.jpg) |

On the December 2 release candidate, a fresh level-one Rook took Odell’s job, beat five naturally spawned Crate Mites with the starter blade and returned through East Gate with 84 HP. The hand-in raised him to level two. At the other end of the game, a level-20 Rail Rifle checkpoint cleared the Titan in 161 seconds of combat. The player hit the exposed heart 84 times, took 72 damage and used no kit. The strongbox and exit opened after the collapse. [First Day on the Yard, from offer to hand-in](odell-first-day.jpg) · [Titan fight and victory in the phone viewport](titan-final-clear.jpg)

The course runs, boss clears and shop checks use game inputs. The encounter comparison photos stage the camera and boss phase. The combat and course tests ran in Chromium. A separate WebKit smoke test launched from the title screen and drew Brasswick, the Training Vault and the Titan arena at medium quality. The phone tests use viewport emulation.

## What changes during a play session

Rook can take Odell’s first contract, fight five wild Crate Mites, collect the reward and reach level two. In the fresh-save run the player returned through the gate with 94 HP. On the market route a second fresh character bought a kit from Voss for 12 Scrip. His new counter, hoist and roofed loading bay can be approached from the square or the delivery lane. [At Voss’s counter](market-armoury.jpg) · [Quest Hall from the square](quest-hall.jpg) · [Residents in conversation](cast-fittings.jpg)

The Pallet Jack extends its forks into the player’s space on the jab. The Vault Warden drives four stamping pads onto the slab when quake damage lands. At that instant the measured gaps fell from 84–110 cm to 5–7 mm. A level‑12 Bandsaw character cleared the Training Vault in 96 seconds on desktop and 107 seconds in the phone viewport, surviving both runs. Those two clears started with checkpoint gear at the hall entrance. [Pallet Jack jab](pallet-strike.jpg) · [Warden quake](warden-encounter.jpg)

The Slagworks Welder carries paired bottles on a frame behind its face shield. Its articulated shoes stay planted through the torch attack. In a staged test the player lost 104 HP and the closest point of each sole stayed 3 mm above grade across 260 samples. The painted floor warning now points along the damaging cone and follows slopes. [Welder at fighting distance](welder-jacket.jpg) · [Torch contact test](../../tools/highland/check-welder.mjs) · [Direction and slope test](../../tools/highland/check-ground-warnings.mjs)

A fallen robot can leave a servo with a visible output gear, a two-terminal cell, a hexagonal logic core or a ceramic fuse. These sit at the angle of the surface. At range, a small marker shows where valuable drops landed. Entering pickup range collects them. In the inventory test a full stack left the surplus on the ground until space opened. [Components and night markers](field-salvage.jpg)

At Berth Nine, Hob’s escort turns past a riveted cargo lighter propped on a repair cradle. Rook can board by the gangway, descend into the hold and cross to the bow. A level-five character escorted Hob through both ambushes, visited the berth and handed in Dead Freight with 21 field kills and zero deaths in a phone viewport. [View from the quest road](berth-nine-slipway.jpg) · [Walking the deck and hold](berth-nine-boarding.jpg)

At Hoverboard Park, taking the middle board leaves an empty charging cradle. The timing drum tracks the 60-second ride. Returning the board seats it on the rack. The desktop run scored 7,840 with a Flat Bar grind, and the emulated phone run scored 8,680 with a halfpipe pass. [Board issue stand](park-boardshop.jpg) · [Mounted sessions](park-session.jpg)

Four folded larvae ride in the elite Crate Mite’s lifting rack. Each empty shoe corresponds to a larva that has entered the fight. On the gate route, a level-three sword user defeated Gatecrasher and opened the passage. Arrows, crossbow quarrels, javelins and robot rounds also have distinct shapes in flight. [Gatecrasher unpacking](brood-cradle.jpg) · [Projectiles in the game camera](combat-in-flight.jpg)

Rook’s coat pleats trail the stride and settle against the saddle. The guild’s waistcoats and work aprons fit the shirt across the shoulder and under the arms. [Rook running and riding](riding-coat.jpg) · [Guild workwear at conversation distance](guild-workwear.jpg)

## Readable fights and the North Road

The Riveter's rotating feed drum and recessed sight give Calibration two distinct targets. A staged level-13 arrival followed the normal quest road, landed DRUM then EYE on two full-health camp Riveters and finished with 72 HP and 2/2 credit. The Plumb Drone carries a tilting survey telescope between two standards. Its three-bladed rotors spin in counter-rotating pairs. Five variants completed their dive with 1.30 m of vertical travel. [Riveter, Sentry and Drone comparisons](yard-machines.jpg) · [Calibration in the field](calibration.jpg)

The Welder's flame leaves the tip of its nozzle and sweeps through the damaging cone. The two captures show the same point in the torch attack. The player took damage in both. [Torch at player height](welder-torch.jpg)

The Titan's right hammer extends on a two-stage plunger. On the damage frame, the shoe lands 8 mm above the arena slab and can be punished with the sword. Two level-20 Rail Rifle characters cleared the arena in 206 and 158 seconds. Foreman Unit 7 brings his spanner down to 15 mm above the Arc Field yard on the overhead damage frame. His wearable clock follows his Deadline mechanic. Both a level-18 Arc Cutter clear and a Rail Rifle clear credited Middle Management and opened the shortcut. These runs used checkpoint gear and the game's normal damage rules. [Titan impact](titan-hammer.jpg) · [Foreman attack contact](foreman-spanner.jpg)

From the East Gate approach, the wagon hall's lattice crane can be seen over the wall. Inside the covered siding, its controls lower wheel tyres onto a wagon, transfer them to the stone bed, and hoist them clear of the track. The same sequence ran in desktop and phone viewports. [Foundry approach and North Road](freight-northlights.jpg) · [Working tyre transfer](freight-transfer.jpg)

## Daylight in town and light underground

The roofs seen on the walk to Pim use overlapping slate courses. Limewashed walls show wear under eaves and near the ground. The two views below repeat the same player-height lane and rooftop camera before and after the material change. In the meadow, shade from the canopy now cuts the sunlight passing through the leaves. [Brasswick walls and roofs](brasswick-limewash.jpg) · [Canopy in sunlight and shade](canopy-light.jpg)

The Training Vault entrance, exam chamber and Titan hall each supply their own reflection map, captured from six directions in the built room. The paired frames hold the camera still while switching between the old outdoor lighting and the chamber capture. Metal in the exam hall picks up the warm floor and overhead ribs. [Dungeon lighting comparison](chamber-reflections.jpg)

## From the first contract to the workshop

At Brasswick, the player can walk past the pattern loft to Odell, take **First Day on the Yard**, hunt five Crate Mites beyond the east gate and return for level two. In a fresh-save run the player took damage in the field and returned with 94 HP. Each Mite carries a strapped timber lid on six jointed legs. Its front sight glass marks the MAW weak point. [The forge on the route from spawn](forge-walk.jpg) · [R1, concept and current Crate Mite](crate-mite.jpg)

Pim’s five armour upgrades progressively fit plate to Rook’s coat. The three Servo Boots upgrades add a sprung heel counter, a calf brace, then a moving damper. A level-15 test save with materials supplied bought all eight fittings for 6,920 scrip. Maximum HP rose from 512 to 768. After a run, jump, dodge, sword swing and save reload, all purchased pieces were still equipped. [In-game fittings and workshop panel](workshop-fittings.jpg) · [Reproduce the purchase check](../../tools/highland/check-workshop-armor.mjs)

On the eastern ridges, limestone ribs break through grass benches and catch the changing light. The terrain pass moved 3,884 terrain vertices outside the protected road, camp, gate and outpost areas. In a storm, rain hits the workshop roof, beads off the paving and makes small rings on the lake. The five-camera storm check found a roof 6.4 m above the hearth, 34 lake impacts at water level and zero water rings in the four land views. The shelter map samples solid overhead surfaces about once per metre. [Morning, midday and evening](quarry-daylight.jpg) · [Rain in town and at the lake](foundry-storms.jpg)

## Regional coverage

The 24 pairs below put the original R1 portrait beside the same named scene in the December 2 build. They cover eight western activities, six eastern bands, six outposts, both underground interiors, the outdoor Gauntlet and Brasswick square. Several cameras moved during development. The 100-location survey below keeps the cameras fixed.

| Area | Changes visible in the game | Remaining visual gap |
| --- | --- | --- |
| [Eight western views](coverage-west.jpg) | A timber firing gallery fronts the range, kiln buildings enclose the board course, and the zipline returns to a roofed station in town. | The broad pale riding surfaces still dominate the park and physics-yard views. |
| [Six eastern bands](coverage-east.jpg) | Crate Fields opens onto the freight yard. Rivet Row has iron jigs and laid crossings. Separate windings, caps and cable beds give the Great Coil its silhouette. | At a distance, the large rectangular containers at Pallet Docks still read as repeated shapes. |
| [Six eastern outposts](coverage-outposts.jpg) | Tallyline has a counting counter, Benchmark has a survey gallery, and Last Light has a roofed relay desk. Lamps mark the route at night. | The signal masts dominate several approach pictures and can obscure the work going on below. |
| [Vault, Titan, Gauntlet and Brasswick](coverage-encounters.jpg) | The examiner stands in a masonry gallery. Quarry daylight reaches the Titan through the high windows. Brasswick’s fountain, clock and shopfronts frame the square. | The paving and blank stretches of arena wall still look more uniform than the stone in the approved artwork. |

### Overworld survey

The grid samples **100 locations** across the **500 × 500 m** footprint. Each 50 × 50 m square has one camera eight metres above its centre, facing the map centre in clear weather at 13:30. The top image in each pair is original R1 at `26d30fc`. The bottom image is the frozen playable build at `99f6824`. Roaming enemies were suppressed for the survey. [Reproduce the survey](../../tools/highland/survey.mjs)

| Territory | Locations with visible changes | What to look for |
| --- | --- | --- |
| [Northwest](survey-west-north.jpg) | 25 of 25 | Limestone and conifers on the ridge, Brasswick’s north skyline and the range buttresses. |
| [Southwest](survey-west-south.jpg) | 25 of 25 | The lake’s reflection and shoreline, the worn riding circuit and the park’s kiln and roofed workyard. |
| [Northeast](survey-east-north.jpg) | 25 of 25 | Gauntlet courts, the Arc switchyard and the cut rock between the yards. Some cameras land against a wall or rock face. |
| [Southeast](survey-east-south.jpg) | 25 of 25 | The freight gate, dock structures and dry approaches to the survey heights. Fences, stock rows and the low ground can hide the working equipment from these bearings. |

**Coverage** is 50 of 50 sampled outdoor views in each half. Both underground interiors received an art pass and were entered and drawn in the release checks. A camera every 50 metres leaves substantial ground between views. The percentage of individual assets that meets the approved concept’s quality is unmeasured. The [204-entry concept register](frames.json) documents the reference images.

### Western proof range

The firing gallery has slate roofing, timber firing bays and a stone stair up to the wall walk. At the butts, a weighted signal shows a registered hit. The moving target runs on two rails. The gallery, bench and butts are shown from matched player-height cameras, alongside the earlier R1 overview and concept. [Proof range comparison](proof-range.jpg)

In Chromium at desktop and phone viewport sizes, rifle shots registered on all nine targets, including the moving carriage. Both runs awarded the long-shot credit, raised and reset both signals and registered ten hits in Target Rush in 14.75 seconds. The runs used staged starting positions and aim. Both stair routes reached their collectible cogs. The standard phone overview still crops the firing gallery. [Phone overview](../media/zone/west-range-p.jpg) · [Desktop overview](../media/zone/west-range-d.jpg)

### Summit Climb

The scramble rises over fractured quarry ledges to three timber sills bearing the deck. From the crown the player can cross the bridge, sound the bell and descend the nest ladder. The fresh-save runs on desktop and an emulated phone each cleared both checkpoints in **18.73 seconds**, collected both cogs and opened the summit cache. Nine probes on the eastern climbing face fell within 18 cm of the grab plane. [R1, target and matched climbing views](summit-climb.jpg)

The cartway from West Gate now passes a roofed carters’ rest with a loaded dray. Two wheel ruts follow the road and stop at the paved kerb. A 245.77 m round-trip walk on the combined build left the gate, turned into the pull-in, crossed the shelter threshold, continued to the climb yard and returned to town. The player was grounded at all 944 sampled positions. The route test used scripted stick input with enemies cleared. [Four matched views along the cartway](climb-cartway.jpg)

### Grapple course

The last landing tops out under a timber wire station. From the north trail, the desktop and phone-sized runs took all five aimed hooks, released and landed in sequence, then rode the trolley into Brasswick. On the combined build the phone-sized run finished in 12.93 seconds. Both sheave grooves met the cable at the three measured positions along the descent. [The landing, cable and arrival in town](grapple-return.jpg)

### Lakeside riding circuit

A loose box with a hayloft shelters the loaner horse. The way from Wren to the hitch rail opens onto two worn tracks through the start arch. Clearing the first ring pulls its bell over. Missing the ring leaves the bell still and adds three seconds to the timer. The remaster covers the pickup, start and first 44 m of the circuit. [Matched riding views](riding-circuit.jpg)

The rider walked the approach through ten waypoints, mounted through the interaction prompt, cleared all twelve checkpoints and four jumps, and finished the 395 m lap in 27.92 seconds. The run used scripted steering. Dismounting after a deliberate miss cancelled the timer. [Mounted play view](../media/golden/now/19-riding-course-p.jpg)

### Hoverboard Park

The latest park capture uses the same entrance camera as the earlier western comparison. Each concrete pour has its own chipped edges, aggregate and joint. The five grind rails follow the paths used by the board, with wear along their crowns. The reflectors pivot in iron yokes above the fence. In a phone-viewport trick session, the rider traveled 38.8 m, held a Flat Bar grind for 1.8 seconds and banked 1,430 points. The western cliff still fills much of the background. [Play view](../media/zone/west-hover-park-p.jpg) · [Target painting](targets/zone--west-hover-park.webp) · [Concrete scan by Rob Tuytel](https://polyhaven.com/a/concrete_floor_damaged_01)

### Movers Run

The approach now has fitted limestone paving, a lettered timber sign and two caged lamps. Five masonry arches carry the coolant return pipe between the far tanks. Sliders carry oak decks on steel rollers, a telescoping ram raises the lift, and the two rotating decks meet the arms of the turntable through vertical bearings. The finish bell swings when the fourth checkpoint and final landing register. [R1, previous build, current game and concept](movers-run.jpg) · [Full crossing in play, silent](film/movers-run.mp4)

The filmed run starts at the foot of the stairs. The player crosses the counterflow belt, falls into the vat after checkpoint one, returns there at full health and finishes in **26.07 seconds** on touch inputs. All five arches were also walked through at ground level on the low and medium presets. Medium reflects the machinery in a 256-pixel render target. Low uses the daylight and night sky. The medium reflection also loaded after a cold offline launch and rendered in mobile-sized WebKit. The course walls and distant cliff still show repeated stone at phone size.

### Tallyline

Brock keeps the tally under a roofed counter. Each of the three dunnage nests has a numbered sight bar on the approach. A level-two character leaving East Gate reached Brock, took his offer and scoped the nests from 22.0, 25.7 and 26.5 m. All three counts registered on the first hold. The player fought a patrol on the way back and handed in the count at 125 HP. [Counting counter, field scope and reward](count-the-holes.jpg)

### Pallet Docks

A curved railway siding leads across dressed stone to the loading berth. The trolley winds its ropes, lifts a freight box, traverses the timber bridge and sets all four corner castings on the boxes below. Its 49-second cycle serves both stacks. On the gate road the second trolley is parked. On the tower crane a travelling block and a four-leg sling carry a third box. Cargo on the ground sits on timber skids with channels for the forklift. The warehouse backdrop, repeated stacks and distant terrain still lack the variety in the painting. [Original R1, previous build, current game and art target](pallet-docks.jpg) · [One hoist cycle in play, silent at 3× speed](film/pallet-docks.mp4) · [Berth at night](captures/pallet-docks-night.jpg)

The moving box’s feet range from 3.56 to 5.63 m above the berth. Both landings register at 5.20 m. A phone-viewport walk passed beneath the load in both directions. A separate walk passed the quest freight on the west side of the gate crane. On medium, the cargo also lifted in WebKit. [Repeat the hoist check](../../tools/highland/check-dock-hoist.mjs) · [Playable camera](../media/zone/pallet-docks-p.jpg) · [Hob’s escort at the gate road](../media/features/field-escort-p.jpg)

Forklift Union uses the same eight Pallet Jacks over three waves. Their former east and west starting positions left the first two robots chasing behind obstructions while the player waited by the freight. The attackers now approach on the surveyed north and south lanes. A level-eight character with a Bandsaw Saber held all three waves on movement and attack inputs, ending at 190 of 316 HP. The test started from a checkpoint with Hob’s escort credited.

### Plumb Heights

Red shale and pale sandstone run through the eastern rim. Gullies between the nearer ribs reveal six tableland summits beyond the boundary. Dry grass and flowers follow the soil around the survey path. On the approach, a small timber tripod suspends a brass bob over the dial. Beyond it the Great Plumb stands on three masonry piers, with banded spars and two hanging survey standards. [Survey approach in play](../media/zone/plumb-heights-p.jpg) · [Benchmark Camp](../media/zone/outpost-benchmark-d.jpg) · [Survey concept](targets/zone--plumb-heights.webp)

A 69.8 m walk from the portable instrument reached the vista marker, crossed beneath the Great Plumb and finished beyond its dial. All six legs completed on touch controls with mobs cleared. Terrain height at all eleven band-three camp centres matched the previous build. The intermediate yard is still sparse in the desktop view, and the foreground stone and soil have less surface variation than the painting.

Benchmark Camp has a survey gateway, a projecting sight board on a timber gallery, a stone walk and an optical transit on three adjustable feet. A level-eight player walked to Ilse, accepted True North, reset the three coloured stakes and struck a camp Pallet Jack’s eye. The Pallet Jack dropped from 209 HP to zero. The player returned 16.28 m to Ilse with 172/316 HP, collected the reward and the saved quest read complete. [Camp approach, instrument and reward](benchmark-transit.jpg)

### Slagworks and Cinder Gate

The cast house overlooks a pitched haul road of 858 freestone flags. Six grated inlets drain the verges. In clear weather the crown dries while water remains at the sumps and quench outlet. The collision surface follows the camber across the mortar and grates. On a level-11 run the player walked from Okoro through all four Hot Delivery checkpoints and finished with 400 of 400 HP. Of 3,432 stone samples, the middle 90% fell within 6 mm of the collision surface. The sunset still casts a pronounced violet tint over the district. [Daylight, dusk and delivery](slagworks-road.jpg)

### Rivet Row

Rook crosses the plate-wagon spur on setts laid between the rails. Three frames sit in assembly jigs beneath a hoist runway. A finishing press occupies the last bay. The approach walk from Pell crossed the rails and reached the camp over 67.8 m. A level-14 character struck a camp Riveter’s drum and then its eye. Calibration advanced from zero to one of two at the second hit. The character finished at 347 of 484 HP. Repeating the drum hit and finishing with a body shot gave no additional credit. The foreground crossing and press have changed considerably. The cliffs and broad yard still lack the depth of the target. [R1, current yard, target and both hits](rivet-works.jpg)

A subsequent level-14 run took on two naturally spawned level-13 Riveters in separate camps. Landing a drum shot followed by an eye shot on each brought Calibration to **2/2, ready to turn in**. The player survived the second fight with 14 of 484 HP. [The two targets and final quest progress](rivet-calibration.jpg)

### Arc Field and Last Light

Eight wound copper sections rise from the Great Coil’s stone switching chamber. The feeder cables sit in a race with covers at the crossings. Last Light’s signal room and relay desk face the rider’s approach. A mounted Charge Run crossed all four gates in **11.42 seconds** with 568/568 HP. A storm fight ended at 277/568 HP after a lens hit and two follow-up shots. A later fight on the narrowed approach landed a coil hit and ended in player death. The brightest lamps still wash out some ground detail in the storm frame. [Switchyard, Last Light and storm fight](arc-switchyard.jpg)

### Gauntlet, Court III

Through the arch from Court II, a recessed fanlight and iron doors face the player across the final court. The shift bell hangs above the north wall. Its clapper sounds a positional toll when it strikes the moving bell. The fifth wave and victory both start a ringing sequence. The camera stays on the fight, so the player hears the bell and can look up to see it. During a 27-second night test at the stage and entrance, all ten final-wave enemies moved and stayed clear of the stage. The run used scripted clears of earlier waves and an invulnerable player to hold the camera position. Court I is the closest R1 camera. The Court III comparison uses matched player positions at the entrance and west wall. [Court III approach, bell and night fight](court-three.jpg)

The approach was also tested from inside Court II at both gateposts during waves three and four. The closest enemy centre stayed 3.60 m from a pier. With movement held west after wave four, the gate opened at 0.3 seconds and the player crossed into the fifth wave at 3.8 seconds. Six follow-camera views kept the targets visible. Court II’s existing movement boundary still leaves a strip near the gate where melee enemies cannot follow the player.

### Melee contact

On a successful melee hit, the game tests the blade against the posed robot mesh to place the metal filings. When a wide swing scores beside the blade, it looks from the guard toward the target for the surface facing the player. On a staged Pallet Jack fight, the six sampled contacts from a three-hit sword string, charged sword blow and two spear thrusts landed 6–18 mm from the rendered triangles. [Sword combination](../media/combat/sword-string-d.jpg) · [Charged sword hit](../media/combat/sword-heavy-p.jpg) · [Spear thrust](../media/combat/spear-poke-p.jpg) · [Rivet Row finisher in motion](../media/clips/sword-string-finisher.mp4)

### Training Vault

Two freestone arch faces line the shared passage from the receiving hall to Chamber I. The dark bronze name boards face into their respective rooms. On desktop and an emulated phone the player walked through in both directions, passed along both jambs and stopped against the right pier when walking directly at it. [Receiving hall before and after, and the return view](vault-receiving-hall.jpg)

All four chamber pairs use the same lens and player position across builds. The sequence regulator displays one color per drum. Each matching pressure tread has an engraved count and travels 53 mm underfoot. Dry flagstones replace the mirror finish downstairs. In the shaft, bogies run on parallel rails and pinions on the two vertical lifts engage wall racks. The examination hall keeps a polished floor beneath the timber gallery. The slender supports and repeating wall courses still give the rooms less depth and architectural variety than the art target. [Four chamber comparisons](vault-chambers.jpg) · [Warden in play](../media/zone/vault-warden-hall-d.jpg)

A level-12 character entered with the issued keycard, cleared three combat waves, rode the climb, defeated the Warden, opened the chest and returned to the surface in 3:57 with zero deaths. The playthrough bot steered through the normal controls and read the puzzle order from game state. A separate instrument check read the three sequences from the rendered material intensities, triggered the wrong-plate feedback and opened the combat door. In the examination hall a round struck glass, a round against bare stone left the sequence unchanged, and a sword blow answered the next pillar. [Pressure-tread check](../../tools/highland/check-regulator.mjs) · [Exam check](../../tools/highland/check-exam.mjs)

### Titan Works

The receiving passage has a rising iron grille, stone arches and hanging lamps. In the test hall, daylight passes through the high windows and falls across the Titan, the gallery and the eight grated furnace ducts. Cases hang from bridles attached to their skids. In phase two a retaining pin withdraws before each suspended test weight falls. [R1, current fight, art target and five matched views](titan-works.jpg) · [Phase two on a phone](../media/zone/titan-arena-p.jpg) · [Planted-fist sequence, staged](../media/clips/titan-fist.mp4)

The Titan carries a brick-lined firebox behind its chest door. Three bent iron bars retain a fractured bed of clinker. When the outer armor comes away, heat is visible between the pieces. The lower body has bolted shin guards and a pinned drawbar. In the final phase the marked sector warms before its two banks of floor louvres discharge. A three-phase checkpoint fight with the revised vent emissions ended with the strongbox open, the player back on the surface and zero deaths. [Five matched game views](machines/titan-firebox.jpg) · [Three armor phases in daylight](machines/titan-phases.jpg)

The floor test exercised two, three and four sectors at once. In each pattern the player took damage while standing inside an active sector, took zero additional hits after stepping into its safe neighbour, and ended the attack with every duct lining dark. The test also checked 1,411 emission positions against the openings between the slats. [Repeat the gate, overload and furnace tests](../../tools/highland/check-titan-switch.mjs)

When the Titan raises its shield, one of four oil switches raises a striped arm and lights its lantern. All four proximity prompts opened a 6.5-second window at 1.5× damage in the phone-viewport test. From 49 m the small lit lens and tether are easier to pick out than the arm. Window light gives the floor relief, but the repeated fan bays and the broad, clean stonework still stand out against the art target. [Repeat the switch, gate and release-pin checks](../../tools/highland/check-titan-switch.mjs)

A level-20 checkpoint run fought through all three phases, opened the strongbox and returned to the surface. The Titan fight lasted 3:54 in game time. The character used one kit and survived with zero deaths. The bot entered from the surface interaction and used movement, attacks and interactions inside the hall.

## Brasswick

| Review | In the game |
| --- | --- |
| [Pim’s forge in motion](film/workshop-drive.mp4) | Pim works at the hearth beneath a masonry arch. The hood carries smoke up the chimney, and the stone pier leaves a clear opening to the street. |
| [Talk to Yardmaster Odell](captures/05-dialogue-closeup.jpg) | A fitted coat opens over a linen shirt. The dialogue rig moves his jaw, eyes and lids while offering the first contract. |
| [Brasswick instrument court](captures/instrument-court.jpg) | A working brass instrument rises out of the fountain. Behind it are timber-framed houses, slate roofs and the gate. |
| [Fight on the road](captures/loaded-forks.jpg) | The track assemblies, ram cylinders and twin forks move through the ordinary combat state machine. |

Odell’s coat has fitted armholes. The sleeve follows his shoulder and elbow when he talks, waves and walks. [Three poses from the running game](captures/odell-in-motion.jpg)

The east gate’s iron grille hangs from twin winding drums. It passes through a slot between the two sections of the vault. The carriage passage stays open below it, and the wall walk crosses the gate beside the machinery. Rook walked up the service stair, crossed from the north tower to the south tower and passed through the gate in both directions. [Gatehouse and workshop comparisons](east-gatehouse.jpg)

Madder-red linen standards mark the freight gate from both approaches. Each has a woven barley emblem and a closed sleeve over a braced iron rod. On the field side the brackets sit on dressed stone pads beside the open gate leaves. The same hanger carries the guild signs in town. A survey of the rendered masonry found wall contact at all 28 fastener positions across the seven standards. [Road view and bracket detail](gate-standards.jpg)

Structural timbers throughout the zone use scanned grain, normal and roughness maps along the length of each member. The exposed ends of sawn posts and beams show growth rings and drying checks. [Rough Wood by Rob Tuytel](https://polyhaven.com/a/rough_wood) · [Material preparation](../../tools/tex/quarry-materials.py)

At the contract board a pay signal rises above the roof when a reward is ready. The amber lens is visible at night. Claiming the mite bounty through the Hunts tab paid 40 scrip, lowered the arm and extinguished the lens. [Board at rest, ready and collected](contract-board.jpg)

All 38 residents of Brasswick and the field posts were photographed through their normal conversation interaction. The gallery includes travelers, workers, quest givers and quartermasters. [Conversation portraits](cast.jpg)

The outer wall exposes separate dressed and split stones. Broken corners and all four bevels catch light as you walk along it. The forge and gate passage share a scanned masonry material. [Matched wall and forge views](masonry.jpg) · [White Sandstone Blocks 02 by Rob Tuytel](https://polyhaven.com/a/white_sandstone_blocks_02) · [Sandstone Cracks by Rob Tuytel](https://polyhaven.com/a/sandstone_cracks)

The East Gate’s oak leaves hang from three pairs of masonry lugs. Forged fans meet at the crown when the doors are drawn shut in plan. Inside the passage, the stone courses break joint across the arch and stop on either side of the portcullis slot. A phone-sized traversal crossed the gate both ways and took the service stair to the 13 m wall walk. [The field approach and stone soffit at player height](freight-gate-ironwork.jpg)

The cargo derrick stands on the verge beside the freight apron. Two working lights pick out its mast and winch at night. Seven walks around the base cleared the 2.35 m collider. The closest measured approach of the player centre was 2.74 m. A charging mite now stops at the same obstruction. Its centre stayed 2.82 m from the drum, and its open-ground control landed within 3 cm of the target. [Day](derrick/day.jpg) · [Night](derrick/night.jpg)

## Beyond the gate

The country around the playable rim follows a surveyed valley in Utah’s Wasatch Range. Its ridges, drainage and shoulders are sampled from USGS elevation data. Limestone shows on steep slopes, meadow covers the benches and snow collects in the high hollows. The original ground and paths meet the new terrain at the zone boundary. [Four views from the freight tower](highland-relief.jpg) · [USGS 3D Elevation Program](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services) · [Rebuild the elevation tile](../../art/world/highland-relief.py)

Beyond the wagon works, the northern escarpment follows a second USGS survey of the Capitan Reef in the Guadalupe Mountains. The in-game scale is compressed to put the gullies and intervening spurs within sight of the range and west meadow. Meadow occupies the level shelves. The rock faces lose direct sunlight when a neighbouring spur rises above the sun. An independent check placed all 953 distant fir roots on their rendered ground triangles to within 0.013 mm. The lower two frames show the same range at dusk and night. [In-game views of the escarpment](north-scarp.jpg) · [Geology of the Capitan Reef](https://www.nps.gov/gumo/learn/nature/geologicformations.htm)

The north escarpment also samples a four-band USDA aerial survey registered to the elevation grid. Red and near-infrared reflectance identify vegetation on benches and in gullies. The full paint carries slope normals derived from a 768 × 768 elevation sample. Sunlight, grass cover and distant blue haze follow the relief as the player moves. The cliffs sit outside the playable boundary. [USGS elevation](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services) · [USDA imagery from The National Map](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer) · [Rebuild the surface](../../art/world/reef-cover.py)


The north pass carries six suspended conductors on porcelain strings. Through the south pass, lattice jibs rise above a row of grain elevators. Along the ridges, Rob Tuytel’s coastal cliff scan supplies the folds and fissures. The exposed stone follows the ground into its own limestone material. Both render levels share a 31 KB scan with its first paint embedded. The full-resolution colour and normal maps stream onto the same geometry during play. [The two passes, before and after](outer-passes.jpg) · [Coastal Cliff 02 by Rob Tuytel](https://polyhaven.com/a/coastal_cliff_02)

The Great Stack now rises on timber bents above two floors of freight. Follow the rope from the winding drum over the head sheave and down to the bearers under the suspended case. The upper stair turns off the first landing and leads to a strongbox on the 11 m deck. The phone-sized climb check landed on every riser, collected the cog and opened the chest through its proximity prompt. The top row shows the old and new towers from the same position. [Freight tower in play](freight-tower.jpg) · [Climb check](../../tools/highland/check-stack.mjs)

The yard cases use skids, end battens and weathered board grain cut to the dimensions of each member. Field and western caches have cambered lids, hinge pins and a lined interior. The Vault examiner keeps a larger version. In the dock comparison the previous chest is on the left, the new one on the right. [Closed and opened dock strongbox](strongboxes.jpg) · [Weathered Brown Planks by Dimitrios Savva and Rico Cilliers](https://polyhaven.com/a/weathered_brown_planks)


The six field bands and their camps use freight equipment specific to each trade. The west has eight practice and traversal sites. The Training Vault, gauntlet and Titan foundry use their own passages and light sources. The final boss sheds its barred grille as the furnace opens. [Zone gallery](../media/zone/README.md) · [Machine portraits](machines/) · [Three Titan phases](machines/titan-phases.jpg) · [Open the strongbox](captures/titan-strongbox.jpg)

In the Vault, the Warden plants its feet and turns its upper body on a thrust bearing. The projector on its dial traces the sweep. The red floor warning ends at the first pillar in its path. A check with first- and third-person cameras sampled 155 active frames in each direction, including a pass within 6 cm of the lens. [Sweep crossing the camera](machines/warden-sweep.jpg) · [Playable attack check](../../tools/highland/check-sweep.mjs)

The seven eastern gates have oak and iron leaves that rise between guide rails. Their colliders move with the leaves. Tests at 0.9, 2.1 and 4 metres cleared in that order at all seven crossings. Look up from either approach to see the cables pay off the drums. [Day](captures/road-gate.jpg) · [Night](captures/road-gate-night.jpg) · [Gate checks](../../tools/highland/check-freight-gates.mjs)

The barrel roof visible above the Blast Wall belongs to the wagon works on the north road. Inside, an overhead lifting bridge runs between the stone piers and a spoked wheelset rests on chocks. On both low and medium, Rook walked from town through the side loading arch and out through both end portals. The follow camera kept a clear sightline in all 960 samples. [The approach and repair aisle](wagon-works.jpg)

In the old display pass, the five darkest steps of a daylight grey ramp all rendered as 7 on an 8-bit scale. They now read 7, 14, 25, 35 and 45 on low and medium. Cloth folds, wheel spokes and timber grain stay distinct in shade. The captures use the same lighting and camera in each build. [Four in-game comparisons](shadow-detail.jpg) · [Renderer ramp check](../../tools/highland/check-shadow-detail.mjs)

Pallet and Big Pallet carry fork rollers inside the tines and tracked running gear beneath the pressed-steel shell. The workshop comparison includes a full lift. Trees have forked trunks and different leaf clusters for aspen, rowan and pine. [Crawler study](machines/pallet-workshop.jpg) · [Five canopy comparisons](foliage.jpg)

A stack of removable iron counterweights sits over the crawler’s rear frame rails. Its battery hatch stays accessible beneath the carrier. Each lift ram has two hose couplings and a rigid return pipe. Across 960 sampled poses the flexible lines kept their cut lengths within 0.03 mm and cleared one another by at least 21 mm. [Rear assembly and raised forks](machines/pallet-service.jpg) · [Track and hose check](../../tools/highland/check-tracks.mjs)

Fescue grows in crowns among barley, wild oats and small white flowers. Near stems keep their bearing when the camera orbits and a joint lets the taller cards bow in the wind. The trail, dawn and night pairs use matching lenses. [Meadow comparisons](meadow.jpg)

The sun lights both sides of each tuft. Blade tips transmit more light than their thick bases, and ripe seed heads catch warmer light across the west meadow and the Crate Fields. Cast shadows from trees and robots attenuate that light. [Same cameras at midday, afternoon and dusk](sunlit-meadow.jpg)

An outdoor Pallet Jack presses its track shoes into soft ground and lays the grass along its path. Both tracks follow the posed undercarriage, including when the robot turns. In a staged 11.2 m charge, the running surface carried 33 four-shoe strips averaging 0.338 m wide. The vegetation rises as the prints fade over 48 seconds. The two close views hold the simulation still and toggle the soil and grass response. [The charge, the ground and the approved target](crawler-wake.jpg)

Grass survives between the paired crawler ruts and between the paths through each robot camp. Wear follows the tracks and resting places. At the Crate Fields approach, both the ground-level view and the overhead view show the two runs through the meadow. [Crate Fields before and after](field-runs.jpg)

The close meadow draws individual leaf shapes from four photographed grasses alongside barley, wild oats and meadow flowers. Each plant keeps its orientation in the ground as Rook walks past. The field loads a small atlas for first control, then resolves the leaf texture in the full atlas. The game reuses these cutouts across the zone. [Grass Medium 01 by Rico Cilliers and Rob Tuytel](https://polyhaven.com/a/grass_medium_01) · [Source bake](../../tools/tex/grass_impostors.py)

Oxeye daisies and field scabious grow from the local ground surface in the freight fields and west meadow. Cattails bend from the mud at the lake edge. Offshore, notched lily pads carry cream and pink flowers on separate stalks. The four pairs below use the same camera positions, lenses and afternoon light in both builds. [Field and shoreline comparisons](native-wildflowers.jpg)

A fishing seine hangs beside the beached skiff. Its head rope runs through six corks to lashings on the leaning stakes. Seven lead weights hold the lower edge against the slope. Rook walked around the net to the salvage nook on the low phone setting. [The seine in daylight and at night](shore-seine.jpg)

Eight cloud banks are baked from three-dimensional density fields. At runtime, the sun or moon relights each bank from six measurements of light passing through it. The sky draws all the banks together. High ice clouds break into faint patches in daylight and take more colour from the setting sun. A 320-pixel atlas arrives first and the installed game loads the full 1,280-pixel atlas offline. [Meadow and range at three times of day](cloudbanks.jpg) · [Cloud generator](../../tools/tex/cumulus.py) · [Guerrilla’s Nubis presentation](https://www.guerrilla-games.com/read/nubis-authoring-real-time-volumetric-cloudscapes-with-the-decima-engine)

Six limestone fragments form a low bank beside the wheel ruts on the Brasswick freight approach. The mesh underfoot follows each visible stone. The centre of the track stays clear. [Freight approach](captures/foundry-approach.jpg)

The same wind bends Rook’s scarf. In a stationary crosswind test the hem moved 45 cm from the anchor’s centre line in the open and under 1 cm in shelter. The simulated storm reached 86 cm. [Cloth check](../../tools/highland/check-scarf.ts)

In the wagon works, both vise handles face the central aisle. At Pim’s shop the same vise faces the open apron. Four bolts secure the casting to the bench and the jaws hold a brass bar. The comparison shows the wagon works on the left and Pim’s on the right. [The two workstations in the game](workbenches.jpg)

Pim, Ines and the other spectacle wearers have oval bronze frames. Their temple arms curve over the ears and the two lenses reflect the changing sky. The top row compares Pim’s old and current frames from the same camera, and the side view shows where the arm rests. [Spectacles in conversation](spectacles.jpg)

Pim wears a raised welding shield on two pivots attached to a leather headband. Ines ties her hair at the nape to clear her straw brim, and Wren wears her braid beneath the same hat. Each pair of views was captured from the running game. [Workshop and yard headwear](shop-headwear.jpg)

Rook ties the neckcloth on the shoulder opposite the sword grip. The simulated linen opens from a 48 mm binding into a 28 cm folded tail. In 78 sampled idle, jogging and settling poses, the cloth cleared the meshes of all three stowed swords. The upper row shows the previous cut. The lower row shows the new binding, folds and running silhouette. [Rook in the field](neckcloth.jpg) · [Linen surface by colormass and Rico Cilliers](https://polyhaven.com/a/rough_linen)

Three overlapping steel plates sit on a leather shoulder foundation. Curved poleyns cover the knees and taper into half-greaves. The neckcloth carries a woven border and darned hem through its folds as the player moves. An ordinary swing picks up the colour of the scene light along the blade tip. The top row shows the previous armour, the middle row the new set, and the bottom pair the same attack frame. [Rook’s field armour and sword swing](field-armour.jpg)

Rook’s field crop follows an off-centre crown. Four layers turn above the ears and finish at different heights at the nape. The same strand cutouts shape the visible ends and the shadow. The upper row shows the previous hair. The lower row shows the field crop from the same three cameras. [In-game hair comparison](rook-hair.jpg) · [Epic’s guide to hair cards](https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-cards-and-meshes-for-grooms-in-unreal-engine)

Granny Solder and Rivet Sal wear close curls fitted around the ears. Nell’s longer cut falls behind her collar. Juniper tucks hers inside a lined hood that opens around her face and flares over her cape. The comparison shows the same residents from the side in conversation. [Three resident comparisons](town-hair.jpg) · [Mesh and texture credits](../../art/people/mesh/NOTICE.md)

Voss’s beard grows from the cheeks and under the chin. Sal wears a narrower cut above a folded, knotted neckerchief. The short fibre layer and the individual locks share the character’s hair dye. In conversation the lower beard follows the jaw while the moustache stays on the upper lip. Motion checks sampled both men speaking and at rest. [Before and after in the game](resident-beards.jpg)

Odell’s upper lip used to follow his jaw at the centre, leaving a strip of skin across his mouth during dialogue. The cast now uses the original head’s jaw weights, with separate upper and lower dental arches. The iris and pupil share a continuous surface with the white of the eye. These frames come from Odell speaking and blinking in the yard. The old build is above, the corrected build below. [Dialogue close-ups](odell-speech.jpg) · [Mesh and pigment credits](../../art/people/mesh/NOTICE.md)

Odell’s temples, ears, eyelids and lips now carry colour from the head mesh’s own texture coordinates. Two rows of skin connect his neck to the shirt as his head turns. The side view shows where the old neck broke through beneath the jaw. Both portraits use the in-game conversation. [Odell at the yard](odell-skin.jpg)

At the western farms and on the hay carts, two cords press into each bale. Cut stems, sheaths and their surface normals are generated from a fixed seed. The field scarecrows wear a tied work shirt and a slouched straw hat. [Western harvest yard](harvest-yard.jpg) · [Straw material generator](../../tools/tex/baled-straw.py)

The ground along the freight route blends scanned dry loam and stony gravel. The light responds to the stones’ recorded surface normals and roughness. The tracks follow the distance travelled along each road and around its turns. [In-game road surface](captures/quarry-soil.jpg) · [Brown Mud Dry by Rob Tuytel](https://polyhaven.com/a/brown_mud_dry) · [Stony Dirt Path by eye-candy.xyz](https://polyhaven.com/a/stony_dirt_path) · [CC0 licence](https://polyhaven.com/license)

| Collect the spoils | Return to the west lake |
| --- | --- |
| ![Stamped scrip, coils, a bound lens and other salvage on the field](captures/freight-salvage.jpg) | ![A lapstrake skiff moored beside the timber jetty](captures/lakeshore-skiff.jpg) |

Machine kills scatter recognizable salvage. When a stack fills up, its remaining pieces stay in the field. At Pim’s bench the purchase preview gives the equipped weapon’s attack before and after the upgrade. Forging changes the finish on its exposed metal. At the western lake, the skiff sits at the waterline with its stern line fastened to the piling.

The fixed-camera gallery pairs each current frame with a source capture and concept. The full reference register includes 204 Highland concept images for the stills, gameplay posters and trailer posters. Its source paths resolve in the [original review tree](https://github.com/Raynos/showcase-zone-clean-room/tree/26d30fc/docs/media). [Golden frames](../media/golden/README.md) · [Highland concepts](targets/) · [Frame register](frames.json)

## Play checks

Across 24 heel, midsole and toe samples on level ground and a hillside, the greatest distance between the boot and the collider fell from 13.5 cm to 1.1 cm. The jump and roll tests released ground contact, and landing restored it. [Boot contact check](../../tools/highland/check-footing.mjs)

A fresh character accepted Odell’s contract, earned scrap, came back and levelled up. A controlled equipment test kept level, weapon, enemy health and hit rolls constant. Forge I turned a four-hit kill into a three-hit kill. A second fresh-save run lost 12 HP to the opening encounters and returned with the quest complete. [Expedition record](PLAYTEST.md)

Chromium sampled 192 camera positions along the Rock passage and 5,088 in Rivet Row. Each retained the sightline to the player. The weighhouse pressure plates opened the gate. The Titan fit inside both a portrait and landscape camera. These checks used a desktop browser with a phone-sized viewport. A separate headless WebKit run loaded the title, tapped Start and drew the outdoor WebGL2 scene on medium at 402 × 874 without console or page errors. Sustained frame time on a physical phone, touch feel and uncoached discovery still need a device and player session. [Camera and navigation check](../../tools/highland/check-navigation.mjs) · [Encounter check](../../tools/highland/check-encounters.mjs)

The release check on `5f37a2b` passed all 28 assertions, including the clean build, four phone-sized quality tiers and entrance to the Vault and Titan arena. Medium downloaded 8.40 MiB before play, against 13.43 MiB before progressive loading. After installation, a cold offline reload recovered the 2,048-pixel Rook and mountain textures and 1,024-pixel resident paint. [Release test](../../tools/release/check.mjs) · [Offline paint test](../../tools/highland/check-paint.mjs)

The HUD material study covers the title, combat controls, dialogue and equipment. Ambient conversation stays in the full chat log. A reply addressed to Rook raises the badge. A tuning left in the pack can be compared and fitted after reload. [HUD study](hud-materials.jpg) · [Quiet-HUD check](../../tools/highland/check-quiet-hud.mjs) · [Salvage check](../../tools/highland/check-salvage.mjs)

The concept still has more convincing cloth weight, varied masonry and atmospheric depth. The clearest differences are visible in Rook’s shoulders, the outlines of distant grass clumps, and how the limestone meets the skyline. [Art direction and production plan](../HIGHLAND-FOUNDRY.md) · [Ten findings from review R1 and their current disposition](R1-FOLLOWUP.md)

### Travelling adventurers

The three recruits share a channel-quilted jack with a bound opening and horn toggles. The closer view resolves the sewn channels, and the distant version keeps the padded silhouette. The heavier kits have open-backed shoulder plates with overlapping lames. The blued steel retains its finish across thin parts such as Nyx Carrow’s visor and thigh guards. All thirteen adventurers were inspected from front and back in the game renderer. The paired images use the same camera and idle pose. [Pip, Dace and Nyx](travelling-company.jpg)

Tilly and Tamsin wear a woven guild surcoat over their armour. A belt passes around the side panels, and the skirts split over the moving thighs. Walking and striking were checked on both mesh detail levels. [Two kits in motion](guild-surcoats.jpg)

At the final Vault exam the Warden sheds the two outer cheeks of its shield. The iron door leaf, bracing ribs and dial spindle stay on its arm. Broken armour, channel iron, timber and stone tumble on distinct mesh profiles. A phone-sized test on low and medium saturated the shared 220-piece pool and measured every resting shape against the ground. [Shield under load](machines/warden-shield.jpg) · [Debris check](../../tools/highland/check-debris.mjs)


## Boarding the mine lifts

Ines’s keycard opens the two folding iron gates at the Training Vault. The Titan Works lift opens after Court V. Both take Rook into the existing encounters. The examiner’s station opens when the Warden falls. In Test Hall Zero the victory car rises through the floor, then opens toward the arena.

The phone interaction check boarded each exterior lift, returned from both arrival halls, and used both victory exits. It set the entry requirements and invoked the two boss-death sequences to exercise the landings. At the Training Vault, a ray down the centre hit the locked gates at 1.04 m. With the gates open it reached the back of the car at 4.06 m. [Six in-game views](transfer-landings.jpg) · [Reproducible interaction check](../../tools/highland/check-transfer.mjs)

Pallet and Big Pallet now drive 30 linked tread shoes on each side. The lower shoes stay planted as the crawler advances and reverse when it backs up. A pivot drives the two sides in opposite directions. In the ground-contact check, all 1,634 samples stayed within 0.001 mm of their original position. [Crawler close-up](machines/pallet.jpg) · [Ground-contact check](../../tools/highland/check-tracks.mjs)
