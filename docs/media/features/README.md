# Features

One showcase per system: field quests, bounties and contracts, the Tally Book, After hours, simulated adventurers, chat, zone events, emotes, mounts, first person, fast travel, the day cycle and weather, and the loading screen. Where a feature is better seen moving, the clip is in `../clips/`. Each scene has portrait, landscape and desktop captures.

Re-shoot: `node tools/media/shoot.mjs features/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The first frame after Start](#the-first-frame-after-start)
- [Install and loading](#install-and-loading)
- [Field quest: scope the nests (first person)](#field-quest-scope-the-nests-first-person)
- [Field quest: sabotage a burrow at night](#field-quest-sabotage-a-burrow-at-night)
- [Field quest: escort](#field-quest-escort)
- [Field quest: the lamp-order puzzle](#field-quest-the-lamp-order-puzzle)
- [Field quest: a timed foot run](#field-quest-a-timed-foot-run)
- [Bounties and a crate drop](#bounties-and-a-crate-drop)
- [The kill-contract board](#the-kill-contract-board)
- [The Tally Book](#the-tally-book)
- [Old Bram's cog exchange](#old-brams-cog-exchange)
- [After hours: the records](#after-hours-the-records)
- [After hours: Overtime](#after-hours-overtime)
- [After hours: the Long Shift](#after-hours-the-long-shift)
- [The Long Shift running](#the-long-shift-running)
- [Simulated adventurers](#simulated-adventurers)
- [Zone chat](#zone-chat)
- [An emote](#an-emote)
- [Zone event: a cratefall](#zone-event-a-cratefall)
- [Mounts: the horse](#mounts-the-horse)
- [Mounts: the hoverboard](#mounts-the-hoverboard)
- [First person: a rifle aimed](#first-person-a-rifle-aimed)
- [Fast travel](#fast-travel)
- [Day cycle: dawn](#day-cycle-dawn)
- [Day cycle: noon](#day-cycle-noon)
- [Day cycle: dusk](#day-cycle-dusk)
- [Day cycle: night](#day-cycle-night)
- [Weather: rain](#weather-rain)
- [Weather: storm](#weather-storm)

## The first frame after Start

<a href="opening-shot-p.jpg"><img src="opening-shot-p.jpg" height="180" alt="The first frame after Start, portrait 402x874"></a> <a href="opening-shot-l.jpg"><img src="opening-shot-l.jpg" height="180" alt="The first frame after Start, landscape 874x402"></a> <a href="opening-shot-d.jpg"><img src="opening-shot-d.jpg" height="180" alt="The first frame after Start, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook arrives in Brasswick beside the orrery fountain. The clock tower frames the broad street to the east gate, and a brass waypoint marks the next objective.
- **Where:** Title, Start, on a fresh save.
- **Why:** The brief asks for a wow from the very first frame (README.md; golden frame 2).
- **Staged by:** `golden:first-frame` in `tools/media/shots.js`.

## Install and loading

<a href="loading-p.jpg"><img src="loading-p.jpg" height="180" alt="Install and loading, portrait 402x874"></a> <a href="loading-l.jpg"><img src="loading-l.jpg" height="180" alt="Install and loading, landscape 874x402"></a> <a href="loading-d.jpg"><img src="loading-d.jpg" height="180" alt="Install and loading, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Highland Foundry loading screen includes a playable crate stack, a rotating tip and progress for the engine, character models, painted surfaces and world construction.
- **Where:** The first visit, before the zone is built (throttled network here so the stages show).
- **Why:** Tens of megabytes are acceptable if staged, with an informative, interactive loading screen and PWA caching (AAA-PLAN section 2; src/ui/loading.ts, tools/release/sw.js).

## Field quest: scope the nests (first person)

<a href="field-scope-p.jpg"><img src="field-scope-p.jpg" height="180" alt="Field quest: scope the nests (first person), portrait 402x874"></a> <a href="field-scope-l.jpg"><img src="field-scope-l.jpg" height="180" alt="Field quest: scope the nests (first person), landscape 874x402"></a> <a href="field-scope-d.jpg"><img src="field-scope-d.jpg" height="180" alt="Field quest: scope the nests (first person), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook sights a mite nest in first person. The Mite Nest timer records a partial survey while the player holds the nest in view.
- **Where:** Count the Holes, band 1, from Tally Brock at Tallyline Post (64, -14); a nest at (82, -24).
- **Why:** Fifteen field quests, none a kill count; this one is played through the scope in first person (docs/AAA-PLAN.md, Field outposts and quests; src/data/quests-field.ts).

## Field quest: sabotage a burrow at night

<a href="field-sabotage-p.jpg"><img src="field-sabotage-p.jpg" height="180" alt="Field quest: sabotage a burrow at night, portrait 402x874"></a> <a href="field-sabotage-l.jpg"><img src="field-sabotage-l.jpg" height="180" alt="Field quest: sabotage a burrow at night, landscape 874x402"></a> <a href="field-sabotage-d.jpg"><img src="field-sabotage-d.jpg" height="180" alt="Field quest: sabotage a burrow at night, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook sets a charge by the water after dark. The charge timer runs above the field while the Lid on It tracker counts sealed burrows.
- **Where:** Lid on It, band 1: seal three burrows, the first at (92, -30).
- **Why:** A channel that a hit breaks; a charge set next to an awake mite brings the family up (src/systems/objectives/steps.ts).

## Field quest: escort

<a href="field-escort-p.jpg"><img src="field-escort-p.jpg" height="180" alt="Field quest: escort, portrait 402x874"></a> <a href="field-escort-l.jpg"><img src="field-escort-l.jpg" height="180" alt="Field quest: escort, landscape 874x402"></a> <a href="field-escort-d.jpg"><img src="field-escort-d.jpg" height="180" alt="Field quest: escort, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Hob sets off through the loading yard with Rook behind him. His health and Moving status appear above the suspended freight.
- **Where:** Dead Freight, band 2: walk Hob from (70, 104) up the trail to the north crane.
- **Why:** An escort with two ambushes; if Hob goes down the step resets, the quest stays in hand (docs/AAA-PLAN.md).

## Field quest: the lamp-order puzzle

<a href="field-puzzle-p.jpg"><img src="field-puzzle-p.jpg" height="180" alt="Field quest: the lamp-order puzzle, portrait 402x874"></a> <a href="field-puzzle-l.jpg"><img src="field-puzzle-l.jpg" height="180" alt="Field quest: the lamp-order puzzle, landscape 874x402"></a> <a href="field-puzzle-d.jpg"><img src="field-puzzle-d.jpg" height="180" alt="Field quest: the lamp-order puzzle, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook watches the theodolite at Benchmark Camp. The lamp sequence and True North objective appear on the HUD, with survey gear and the striped supply stall against the red bluffs.
- **Where:** True North, band 3: watch the theodolite lamp at (178, 141), then reset the stakes in its order.
- **Why:** A puzzle step in the open world; the wrong stake resets it (src/systems/objectives/steps.ts).

## Field quest: a timed foot run

<a href="field-timed-p.jpg"><img src="field-timed-p.jpg" height="180" alt="Field quest: a timed foot run, portrait 402x874"></a> <a href="field-timed-l.jpg"><img src="field-timed-l.jpg" height="180" alt="Field quest: a timed foot run, landscape 874x402"></a> <a href="field-timed-d.jpg"><img src="field-timed-d.jpg" height="180" alt="Field quest: a timed foot run, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The ingot timer counts down as the hot freight leaves Cinder Gate. The first pair of striped gateposts marks the route across the cobbles.
- **Where:** Hot Delivery, band 4: run an ingot from (202, -9) through four gates in 14 s.
- **Why:** A timer step with gates in the world (src/systems/objectives/steps.ts).

## Bounties and a crate drop

<a href="bounty-p.jpg"><img src="bounty-p.jpg" height="180" alt="Bounties and a crate drop, portrait 402x874"></a> <a href="bounty-l.jpg"><img src="bounty-l.jpg" height="180" alt="Bounties and a crate drop, landscape 874x402"></a> <a href="bounty-d.jpg"><img src="bounty-d.jpg" height="180" alt="Bounties and a crate drop, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A first minute in town: a Cratefall timer (2:08, 64 m, guarded) in the tracker, chat from other adventurers, the hint for jobs, Yardmaster Odell ahead.
- **Where:** Out in the bands: a bounty line in the tracker column.
- **Why:** Bounties are priced in kills (at most 3.5 kills' worth) so they stay a side order to the grind (docs/AAA-PLAN.md, QA round four).
- **Staged by:** `hm:first-minute` in `tools/media/shots.js`.

## The kill-contract board

<a href="contracts-p.jpg"><img src="contracts-p.jpg" height="180" alt="The kill-contract board, portrait 402x874"></a> <a href="contracts-l.jpg"><img src="contracts-l.jpg" height="180" alt="The kill-contract board, landscape 874x402"></a> <a href="contracts-d.jpg"><img src="contracts-d.jpg" height="180" alt="The kill-contract board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The board lists three Slagworks contracts for ranged kills, Welder Units and band kills. Each has its own progress counter and payout.
- **Where:** Brasswick plaza (-11, -12).
- **Why:** Contracts pay for each enemy kind, elite and the boss, with a trophy and a joke title the first time (ZONE-DESCRIPTION.md).
- **Staged by:** `pn:board` in `tools/media/shots.js`.

## The Tally Book

<a href="tally-book-p.jpg"><img src="tally-book-p.jpg" height="180" alt="The Tally Book, portrait 402x874"></a> <a href="tally-book-l.jpg"><img src="tally-book-l.jpg" height="180" alt="The Tally Book, landscape 874x402"></a> <a href="tally-book-d.jpg"><img src="tally-book-d.jpg" height="180" alt="The Tally Book, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book: 62 of 154 finds, a tile for each kind with its count, and the vista checklist for Brasswick and the west.
- **Where:** Menu tray, Tally.
- **Why:** 154 entries in twelve kinds (the plan named 155), read from what the save already keeps (src/systems/tally.ts).
- **Staged by:** `pn:tally-finds` in `tools/media/shots.js`.

## Old Bram's cog exchange

<a href="cog-exchange-p.jpg"><img src="cog-exchange-p.jpg" height="180" alt="Old Bram's cog exchange, portrait 402x874"></a> <a href="cog-exchange-l.jpg"><img src="cog-exchange-l.jpg" height="180" alt="Old Bram's cog exchange, landscape 874x402"></a> <a href="cog-exchange-d.jpg"><img src="cog-exchange-d.jpg" height="180" alt="Old Bram's cog exchange, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book's trade tab: 9 brass cogs to spend, and what Old Bram has in his drawers (repair kits, scrip, blast bolts, a logic core, a weapon tuning) with prices in cogs.
- **Where:** Old Bram, Brasswick (-28, 10).
- **Why:** Brass cogs found across the zone buy kits, scrip, tunings and a title (docs/AAA-PLAN.md, Collections).
- **Staged by:** `pn:tally-trade` in `tools/media/shots.js`.

## After hours: the records

<a href="after-hours-backhaul-p.jpg"><img src="after-hours-backhaul-p.jpg" height="180" alt="After hours: the records, portrait 402x874"></a> <a href="after-hours-backhaul-l.jpg"><img src="after-hours-backhaul-l.jpg" height="180" alt="After hours: the records, landscape 874x402"></a> <a href="after-hours-backhaul-d.jpg"><img src="after-hours-backhaul-d.jpg" height="180" alt="After hours: the records, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book's shifts tab: the after-hours records: Training Vault best 7:12 with the next run's Overtime rule and its first clear paid, the Titan's Arena times, the Long Shift's best and its 20-wave reward.
- **Where:** Tally Book, After hours; opens with the first Titan kill.
- **Why:** Overtime and the Long Shift, each with rewards paid once per save (src/systems/overtime/).
- **Staged by:** `pn:tally-after` in `tools/media/shots.js`.

## After hours: Overtime

<a href="after-hours-overtime-p.jpg"><img src="after-hours-overtime-p.jpg" height="180" alt="After hours: Overtime, portrait 402x874"></a> <a href="after-hours-overtime-l.jpg"><img src="after-hours-overtime-l.jpg" height="180" alt="After hours: Overtime, landscape 874x402"></a> <a href="after-hours-overtime-d.jpg"><img src="after-hours-overtime-d.jpg" height="180" alt="After hours: Overtime, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Training Vault door: Start Overtime under this run's rule (Double Time: signature moves come twice as often), its gold, silver and bronze times and the best so far, or a Normal Run, or Not now.
- **Where:** The vault door or the arena door after the first Titan kill.
- **Why:** The vault or the Titan at level 20, one of five rules that turn over with each run, medals against par (docs/AAA-PLAN.md, After hours).
- **Staged by:** `pn:choice-overtime` in `tools/media/shots.js`.

## After hours: the Long Shift

<a href="after-hours-long-shift-p.jpg"><img src="after-hours-long-shift-p.jpg" height="180" alt="After hours: the Long Shift, portrait 402x874"></a> <a href="after-hours-long-shift-l.jpg"><img src="after-hours-long-shift-l.jpg" height="180" alt="After hours: the Long Shift, landscape 874x402"></a> <a href="after-hours-long-shift-d.jpg"><img src="after-hours-long-shift-d.jpg" height="180" alt="After hours: the Long Shift, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Gauntlet's choice: Start the Long Shift ('wave after wave of level 20 robots until you drop or walk out', with 15, 10 and 3 wave medals) or the normal Gauntlet.
- **Where:** The gauntlet start post (88, -203).
- **Why:** Endless waves at level 20 in court A, medals by waves.
- **Staged by:** `pn:choice-longshift` in `tools/media/shots.js`.

## The Long Shift running

<a href="long-shift-wave-p.jpg"><img src="long-shift-wave-p.jpg" height="180" alt="The Long Shift running, portrait 402x874"></a> <a href="long-shift-wave-l.jpg"><img src="long-shift-wave-l.jpg" height="180" alt="The Long Shift running, landscape 874x402"></a> <a href="long-shift-wave-d.jpg"><img src="long-shift-wave-d.jpg" height="180" alt="The Long Shift running, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook stands in Court I as the Long Shift begins: wave 1 with 4 left on the counter, a level 20 Pallet Jack targeted, and red markers at the screen's edges pointing to robots out of view.
- **Where:** Court I, after the first Titan kill. Choose the Long Shift at the gauntlet console.
- **Why:** The endless shift runs in the first court. Its timer counts live enemies in the current wave.

## Simulated adventurers

<a href="adventurers-p.jpg"><img src="adventurers-p.jpg" height="180" alt="Simulated adventurers, portrait 402x874"></a> <a href="adventurers-l.jpg"><img src="adventurers-l.jpg" height="180" alt="Simulated adventurers, landscape 874x402"></a> <a href="adventurers-d.jpg"><img src="adventurers-d.jpg" height="180" alt="Simulated adventurers, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Hollis Brae, a level 4 adventurer titled Mostly Unbitten, on the field road outside Brasswick in a broad hat and green quilted coat, seen in first person with a Crate Mite at the lower left. Who is nearest depends on where the adventurers have walked; on this seed it is Hollis.
- **Where:** Follow a named adventurer in the Crate Fields outside Brasswick.
- **Why:** Other adventurers fight, travel and chat in the open world as ambient life; they never join the player's party or touch their fights or loot (AAA-PLAN section 2; src/systems/adventurers.ts).

## Zone chat

<a href="zone-chat-p.jpg"><img src="zone-chat-p.jpg" height="180" alt="Zone chat, portrait 402x874"></a> <a href="zone-chat-l.jpg"><img src="zone-chat-l.jpg" height="180" alt="Zone chat, landscape 874x402"></a> <a href="zone-chat-d.jpg"><img src="zone-chat-d.jpg" height="180" alt="Zone chat, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Zone chat open over the Live Yard gate: tabs (all, zone, trade, group, system), lines from adventurers, and quick replies and emotes ('o/', Thanks!, On my way, Nice one).
- **Where:** The chat glyph, bottom corner.
- **Why:** The player cannot type: quick replies and emotes, and the zone's adventurers answer (src/ui/chat.ts, src/systems/chat/).

## An emote

<a href="emote-p.jpg"><img src="emote-p.jpg" height="180" alt="An emote, portrait 402x874"></a> <a href="emote-l.jpg"><img src="emote-l.jpg" height="180" alt="An emote, landscape 874x402"></a> <a href="emote-d.jpg"><img src="emote-d.jpg" height="180" alt="An emote, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero waving under the LIVE YARD gate; a townsperson by the gate.
- **Where:** Quick wheel, Emote; or the chat panel.
- **Why:** Emotes are wheel items (docs/HUD.md); adventurers nearby may answer.

## Zone event: a cratefall

<a href="zone-event-p.jpg"><img src="zone-event-p.jpg" height="180" alt="Zone event: a cratefall, portrait 402x874"></a> <a href="zone-event-l.jpg"><img src="zone-event-l.jpg" height="180" alt="Zone event: a cratefall, landscape 874x402"></a> <a href="zone-event-d.jpg"><img src="zone-event-d.jpg" height="180" alt="Zone event: a cratefall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Dust billows across the landing site as the freighter’s cargo hits the field. The guarded supply-drop marker, amber beam and reclaim timer mark the event.
- **Where:** Anywhere in the bands: a freighter pass drops a crate, marked by a beam over the zone.
- **Why:** The event the game is named for: a fight to open, a short channel, better loot; gold and booby-trapped variants (src/systems/events.ts).

## Mounts: the horse

<a href="horse-p.jpg"><img src="horse-p.jpg" height="180" alt="Mounts: the horse, portrait 402x874"></a> <a href="horse-l.jpg"><img src="horse-l.jpg" height="180" alt="Mounts: the horse, landscape 874x402"></a> <a href="horse-d.jpg"><img src="horse-d.jpg" height="180" alt="Mounts: the horse, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook rides the loaner horse toward a brass course hoop by the lakeshore. The lap timer and ring count track the run.
- **Where:** Borrowed from the stable; the riding course (-125, 82).
- **Why:** A mount with weight: gallop, jumps, a lap timer (src/world/west/mounts.ts).
- **Staged by:** `golden:riding-course` in `tools/media/shots.js`.

## Mounts: the hoverboard

<a href="hoverboard-p.jpg"><img src="hoverboard-p.jpg" height="180" alt="Mounts: the hoverboard, portrait 402x874"></a> <a href="hoverboard-l.jpg"><img src="hoverboard-l.jpg" height="180" alt="Mounts: the hoverboard, landscape 874x402"></a> <a href="hoverboard-d.jpg"><img src="hoverboard-d.jpg" height="180" alt="Mounts: the hoverboard, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook rides past a cone on worn concrete. Painted arrows mark the approach and the South Road sign is visible beyond the fence.
- **Where:** The board rack at (-40, 159); the hoverboard park (-67, 187).
- **Why:** Kickers, a halfpipe, rails and a bowl (src/world/west/hover.ts).

## First person: a rifle aimed

<a href="first-person-rifle-p.jpg"><img src="first-person-rifle-p.jpg" height="180" alt="First person: a rifle aimed, portrait 402x874"></a> <a href="first-person-rifle-l.jpg"><img src="first-person-rifle-l.jpg" height="180" alt="First person: a rifle aimed, landscape 874x402"></a> <a href="first-person-rifle-d.jpg"><img src="first-person-rifle-d.jpg" height="180" alt="First person: a rifle aimed, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Rivet Rifle’s scope frames a Pallet Jack on the dock. The target bar and ammunition count remain visible above the reticle.
- **Where:** Pallet Docks, aiming down the Rivet Rifle sights.
- **Why:** Aiming down sights always goes to first person (owner's ruling; docs/FIRST-PERSON.md).

## Fast travel

<a href="fast-travel-p.jpg"><img src="fast-travel-p.jpg" height="180" alt="Fast travel, portrait 402x874"></a> <a href="fast-travel-l.jpg"><img src="fast-travel-l.jpg" height="180" alt="Fast travel, landscape 874x402"></a> <a href="fast-travel-d.jpg"><img src="fast-travel-d.jpg" height="180" alt="Fast travel, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Fast travel from the map: the signal post list (4 of 7 lit) with Travel on Brasswick, Tallyline Post, Berth Nine and Cinder Gate; the unreached posts are locked.
- **Where:** A signal post terminal at any outpost, or Map, Travel.
- **Why:** A post unlocks on approach; travel is refused in combat, indoors or mid-run (docs/AAA-PLAN.md, Fast travel).
- **Staged by:** `pn:map-travel` in `tools/media/shots.js`.

## Day cycle: dawn

<a href="day-dawn-p.jpg"><img src="day-dawn-p.jpg" height="180" alt="Day cycle: dawn, portrait 402x874"></a> <a href="day-dawn-l.jpg"><img src="day-dawn-l.jpg" height="180" alt="Day cycle: dawn, landscape 874x402"></a> <a href="day-dawn-d.jpg"><img src="day-dawn-d.jpg" height="180" alt="Day cycle: dawn, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Crate Fields at 06:24 from a fixed spot: the sky orange and violet, the Great Stack and the gate in long light.
- **Where:** Crate Fields road (30, 6) looking east.
- **Why:** A full day and night cycle with a colour script per hour (src/world/environment.ts; docs/LOOK.md, Light).

## Day cycle: noon

<a href="day-noon-p.jpg"><img src="day-noon-p.jpg" height="180" alt="Day cycle: noon, portrait 402x874"></a> <a href="day-noon-l.jpg"><img src="day-noon-l.jpg" height="180" alt="Day cycle: noon, landscape 874x402"></a> <a href="day-noon-d.jpg"><img src="day-noon-d.jpg" height="180" alt="Day cycle: noon, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot at 12:30: a blue sky, white clouds, hard short shadows.
- **Where:** As above.
- **Why:** As above.

## Day cycle: dusk

<a href="day-dusk-p.jpg"><img src="day-dusk-p.jpg" height="180" alt="Day cycle: dusk, portrait 402x874"></a> <a href="day-dusk-l.jpg"><img src="day-dusk-l.jpg" height="180" alt="Day cycle: dusk, landscape 874x402"></a> <a href="day-dusk-d.jpg"><img src="day-dusk-d.jpg" height="180" alt="Day cycle: dusk, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot at 18:36: a purple sky, the stack's lamp and the gate's lights coming on.
- **Where:** As above.
- **Why:** As above.

## Day cycle: night

<a href="day-night-p.jpg"><img src="day-night-p.jpg" height="180" alt="Day cycle: night, portrait 402x874"></a> <a href="day-night-l.jpg"><img src="day-night-l.jpg" height="180" alt="Day cycle: night, landscape 874x402"></a> <a href="day-night-d.jpg"><img src="day-night-d.jpg" height="180" alt="Day cycle: night, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot at 23:00: a starry sky, the gate and the stack lit, the night-shift notice in chat.
- **Where:** As above.
- **Why:** As above; night-shift robots come out.

## Weather: rain

<a href="weather-rain-p.jpg"><img src="weather-rain-p.jpg" height="180" alt="Weather: rain, portrait 402x874"></a> <a href="weather-rain-l.jpg"><img src="weather-rain-l.jpg" height="180" alt="Weather: rain, landscape 874x402"></a> <a href="weather-rain-d.jpg"><img src="weather-rain-d.jpg" height="180" alt="Weather: rain, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot at 14:00 in rain: grey clouds, rain streaks, a wet sheen on the road.
- **Where:** As above.
- **Why:** Rain with rings on the ground and wet surfaces; Shock chains further (src/gfx/rain.ts).

## Weather: storm

<a href="weather-storm-p.jpg"><img src="weather-storm-p.jpg" height="180" alt="Weather: storm, portrait 402x874"></a> <a href="weather-storm-l.jpg"><img src="weather-storm-l.jpg" height="180" alt="Weather: storm, landscape 874x402"></a> <a href="weather-storm-d.jpg"><img src="weather-storm-d.jpg" height="180" alt="Weather: storm, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot at 19:24 in the storm: a dark sky, heavy rain, the lamps reflected in the wet road.
- **Where:** As above, Storm Hour.
- **Why:** The storm quest turns the whole zone to an evening storm until four beacons are lit.
