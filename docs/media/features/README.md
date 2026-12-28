# Features

One showcase per system: field quests, bounties and contracts, the Tally Book, After hours, simulated adventurers, chat, zone events, emotes, mounts, first person, fast travel, the day cycle and weather, the loading screen, a frame from each story film up to the Titan, the spoken first job, the chase, the people of the town and the hero before and after the shops, the tower clock and the bridge haul. The last still gives away the ending and says so in its title. Where a feature is better seen moving, the clip is in `../clips/`. Each scene has portrait, landscape and desktop captures.

Re-shoot: `node tools/media/shoot.mjs features/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The first frame after Start](#the-first-frame-after-start)
- [Install and loading](#install-and-loading)
- [Field quest: scope the nests (first person)](#field-quest-scope-the-nests-first-person)
- [Field quest: sabotage a burrow at night](#field-quest-sabotage-a-burrow-at-night)
- [Field quest: escort](#field-quest-escort)
- [Field quest: the lamp-order puzzle](#field-quest-the-lamp-order-puzzle)
- [Field quest: a timed foot run](#field-quest-a-timed-foot-run)
- [A bounty in the field](#a-bounty-in-the-field)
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
- [Story film: The first film: arrival](#story-film-the-first-film-arrival)
- [Story film: The theft of crate 412](#story-film-the-theft-of-crate-412)
- [Story film: The crack in the span](#story-film-the-crack-in-the-span)
- [Story film: Hob under the span](#story-film-hob-under-the-span)
- [Story film: Storm Hour begins](#story-film-storm-hour-begins)
- [Story film: Brask's order](#story-film-brasks-order)
- [Story film: Old Reliable and the roof](#story-film-old-reliable-and-the-roof)
- [Story film: The roll call](#story-film-the-roll-call)
- [Story film: the Vault Warden](#story-film-the-vault-warden)
- [Story film: the Crate Titan](#story-film-the-crate-titan)
- [Odell's first job, spoken and captioned](#odells-first-job-spoken-and-captioned)
- [After crate 412](#after-crate-412)
- [The people of Brasswick](#the-people-of-brasswick)
- [A shopkeeper up close](#a-shopkeeper-up-close)
- [Rook on day one](#rook-on-day-one)
- [Rook after the shops](#rook-after-the-shops)
- [The Brasswick clock](#the-brasswick-clock)
- [The clock's strike case](#the-clocks-strike-case)
- [The bridge haul](#the-bridge-haul)
- [SPOILER: the completion card](#spoiler-the-completion-card)

## The first frame after Start

<a href="opening-shot-p.jpg"><img src="opening-shot-p.jpg" height="180" alt="The first frame after Start, portrait 402x874"></a> <a href="opening-shot-l.jpg"><img src="opening-shot-l.jpg" height="180" alt="The first frame after Start, landscape 874x402"></a> <a href="opening-shot-d.jpg"><img src="opening-shot-d.jpg" height="180" alt="The first frame after Start, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The first view of play: Rook from behind on the plaza stones, the clock tower and its bunting straight ahead, Yardmaster Odell six metres off under the first job mark.
- **Where:** Title, Start, on a fresh save.
- **Why:** The brief asks for a wow from the very first frame (README.md; golden frame 2).
- **Staged by:** `golden:first-frame`.

## Install and loading

<a href="loading-p.jpg"><img src="loading-p.jpg" height="180" alt="Install and loading, portrait 402x874"></a> <a href="loading-l.jpg"><img src="loading-l.jpg" height="180" alt="Install and loading, landscape 874x402"></a> <a href="loading-d.jpg"><img src="loading-d.jpg" height="180" alt="Install and loading, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The loading screen: a crate on a hook over a pad to play with while you wait, a tip or a piece of zone lore, and four bars for the engine, the cast, the painted surfaces and the zone.
- **Where:** The first visit, before the zone is built (throttled network here so the stages show).
- **Why:** The big download is staged, with something to do and read meanwhile (src/ui/loading.ts, tools/release/sw.js).

## Field quest: scope the nests (first person)

<a href="field-scope-p.jpg"><img src="field-scope-p.jpg" height="180" alt="Field quest: scope the nests (first person), portrait 402x874"></a> <a href="field-scope-l.jpg"><img src="field-scope-l.jpg" height="180" alt="Field quest: scope the nests (first person), landscape 874x402"></a> <a href="field-scope-d.jpg"><img src="field-scope-d.jpg" height="180" alt="Field quest: scope the nests (first person), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Bow drawn in first person at a mite nest across the grass. The ring closes as the nest is held in the sights, 87% here, and the job counts nests out of three.
- **Where:** Count the Holes, band 1, from Tally Brock at Tallyline Post (64, -14): the lookout at (55, -9), a nest at (48, -34).
- **Why:** Fifteen field quests, none a kill count; this one is played through the scope in first person (docs/AAA-PLAN.md, Field outposts and quests; src/data/quests-field.ts).

## Field quest: sabotage a burrow at night

<a href="field-sabotage-p.jpg"><img src="field-sabotage-p.jpg" height="180" alt="Field quest: sabotage a burrow at night, portrait 402x874"></a> <a href="field-sabotage-l.jpg"><img src="field-sabotage-l.jpg" height="180" alt="Field quest: sabotage a burrow at night, landscape 874x402"></a> <a href="field-sabotage-d.jpg"><img src="field-sabotage-d.jpg" height="180" alt="Field quest: sabotage a burrow at night, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook sets a charge on a burrow lid after dark: the charge timer runs at the top and the blue light of the open burrow shows at Rook's feet.
- **Where:** Lid on It, band 1: seal three burrows, the first at (92, -30).
- **Why:** A channel that a hit breaks; a charge set next to an awake mite brings the family up (src/systems/objectives/steps.ts).

## Field quest: escort

<a href="field-escort-p.jpg"><img src="field-escort-p.jpg" height="180" alt="Field quest: escort, portrait 402x874"></a> <a href="field-escort-l.jpg"><img src="field-escort-l.jpg" height="180" alt="Field quest: escort, landscape 874x402"></a> <a href="field-escort-d.jpg"><img src="field-escort-d.jpg" height="180" alt="Field quest: escort, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Egan, in a yellow hard hat, walks ahead of Rook through the loading yard toward the crane and its hanging container. Egan's health and Moving sit at the top of the screen.
- **Where:** Dead Freight, band 2: walk Egan from (70, 104) south to the crane.
- **Why:** An escort with two ambushes; if Egan goes down the step resets, the quest stays in hand (docs/AAA-PLAN.md).

## Field quest: the lamp-order puzzle

<a href="field-puzzle-p.jpg"><img src="field-puzzle-p.jpg" height="180" alt="Field quest: the lamp-order puzzle, portrait 402x874"></a> <a href="field-puzzle-l.jpg"><img src="field-puzzle-l.jpg" height="180" alt="Field quest: the lamp-order puzzle, landscape 874x402"></a> <a href="field-puzzle-d.jpg"><img src="field-puzzle-d.jpg" height="180" alt="Field quest: the lamp-order puzzle, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** True North at Benchmark Camp: the theodolite's lamp order is read out along the top (gold, red, blue) and the first stake is marked 24 m off, with Ilse Marrow by the camp stall.
- **Where:** True North, band 3: watch the theodolite lamp at (178, 141), then reset the stakes in its order.
- **Why:** A puzzle step in the open world; the wrong stake resets it (src/systems/objectives/steps.ts).

## Field quest: a timed foot run

<a href="field-timed-p.jpg"><img src="field-timed-p.jpg" height="180" alt="Field quest: a timed foot run, portrait 402x874"></a> <a href="field-timed-l.jpg"><img src="field-timed-l.jpg" height="180" alt="Field quest: a timed foot run, landscape 874x402"></a> <a href="field-timed-d.jpg"><img src="field-timed-d.jpg" height="180" alt="Field quest: a timed foot run, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A hot ingot out of Cinder Gate: 12.7 s left, the first gate 15 m down the cobbles, and orange light off the ladle all over Rook.
- **Where:** Hot Delivery, band 4: run an ingot from (202, -9) through four gates in 14 s.
- **Why:** A timer step with gates in the world (src/systems/objectives/steps.ts).

## A bounty in the field

<a href="bounty-p.jpg"><img src="bounty-p.jpg" height="180" alt="A bounty in the field, portrait 402x874"></a> <a href="bounty-l.jpg"><img src="bounty-l.jpg" height="180" alt="A bounty in the field, landscape 874x402"></a> <a href="bounty-d.jpg"><img src="bounty-d.jpg" height="180" alt="A bounty in the field, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A hunt from the board part done: BOUNTY 5/12, scrap Crate Mites, in the tracker just after a kill, with the main job's mark over the East Gate.
- **Where:** The Crate Fields, on the grass south of the road (40, 24), looking back at the town.
- **Why:** Bounties are priced in kills (at most 3.5 kills' worth) so they stay a side order to the grind (docs/AAA-PLAN.md, QA round four).

## The kill-contract board

<a href="contracts-p.jpg"><img src="contracts-p.jpg" height="180" alt="The kill-contract board, portrait 402x874"></a> <a href="contracts-l.jpg"><img src="contracts-l.jpg" height="180" alt="The kill-contract board, landscape 874x402"></a> <a href="contracts-d.jpg"><img src="contracts-d.jpg" height="180" alt="The kill-contract board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Contract Board on Bounties: three Slagworks jobs, each with its count, its pay and how far off the nearest camp is; tabs for hunts and wanted robots, and the trophy wall below.
- **Where:** Brasswick plaza (-11, -12).
- **Why:** Contracts pay for each enemy kind, elite and the boss, with a trophy and a joke title the first time (ZONE-DESCRIPTION.md).
- **Staged by:** `pn:board`.

## The Tally Book

<a href="tally-book-p.jpg"><img src="tally-book-p.jpg" height="180" alt="The Tally Book, portrait 402x874"></a> <a href="tally-book-l.jpg"><img src="tally-book-l.jpg" height="180" alt="The Tally Book, landscape 874x402"></a> <a href="tally-book-d.jpg"><img src="tally-book-d.jpg" height="180" alt="The Tally Book, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book on Finds: 62 of 154 entered, a tile for each kind with its count, and the vista list by district.
- **Where:** Menu tray, Tally.
- **Why:** 154 entries in twelve kinds (the plan named 155), read from what the save already keeps (src/systems/tally.ts).
- **Staged by:** `pn:tally-finds`.

## Old Bram's cog exchange

<a href="cog-exchange-p.jpg"><img src="cog-exchange-p.jpg" height="180" alt="Old Bram's cog exchange, portrait 402x874"></a> <a href="cog-exchange-l.jpg"><img src="cog-exchange-l.jpg" height="180" alt="Old Bram's cog exchange, landscape 874x402"></a> <a href="cog-exchange-d.jpg"><img src="cog-exchange-d.jpg" height="180" alt="Old Bram's cog exchange, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book's Trade tab at Old Bram's bench: 9 brass cogs in hand, and repair kits, scrip, blast bolts and a logic core priced in cogs. The desktop shows the tunings and the title as well.
- **Where:** Old Bram, Brasswick (-28, 10).
- **Why:** Brass cogs found across the zone buy kits, scrip, tunings and a title (docs/AAA-PLAN.md, Collections).
- **Staged by:** `pn:tally-trade`.

## After hours: the records

<a href="after-hours-backhaul-p.jpg"><img src="after-hours-backhaul-p.jpg" height="180" alt="After hours: the records, portrait 402x874"></a> <a href="after-hours-backhaul-l.jpg"><img src="after-hours-backhaul-l.jpg" height="180" alt="After hours: the records, landscape 874x402"></a> <a href="after-hours-backhaul-d.jpg"><img src="after-hours-backhaul-d.jpg" height="180" alt="After hours: the records, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book on Shifts, with a staged save: the Training Vault's best time and medals, the rule of the next Overtime run, the Titan's times and, on the desktop, the Long Shift and the course medals.
- **Where:** Tally Book, Shifts; opens once the main story is finished.
- **Why:** Overtime and the Long Shift, each with rewards paid once per save (src/systems/overtime/).
- **Staged by:** `pn:tally-after` plus its own setup.

## After hours: Overtime

<a href="after-hours-overtime-p.jpg"><img src="after-hours-overtime-p.jpg" height="180" alt="After hours: Overtime, portrait 402x874"></a> <a href="after-hours-overtime-l.jpg"><img src="after-hours-overtime-l.jpg" height="180" alt="After hours: Overtime, landscape 874x402"></a> <a href="after-hours-overtime-d.jpg"><img src="after-hours-overtime-d.jpg" height="180" alt="After hours: Overtime, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** At the vault door: start Overtime under this run's rule (Double Time, signature moves twice as often) against three medal times, take a normal run, or leave it.
- **Where:** The vault door or the arena door once the main story is finished.
- **Why:** The vault or the Titan at level 20, one of five rules that turn over with each run, medals against par (docs/AAA-PLAN.md, After hours).
- **Staged by:** `pn:choice-overtime`.

## After hours: the Long Shift

<a href="after-hours-long-shift-p.jpg"><img src="after-hours-long-shift-p.jpg" height="180" alt="After hours: the Long Shift, portrait 402x874"></a> <a href="after-hours-long-shift-l.jpg"><img src="after-hours-long-shift-l.jpg" height="180" alt="After hours: the Long Shift, landscape 874x402"></a> <a href="after-hours-long-shift-d.jpg"><img src="after-hours-long-shift-d.jpg" height="180" alt="After hours: the Long Shift, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** At the Gauntlet: start the Long Shift, wave after wave in the first court, with medals at 3, 10 and 15 waves, or run the Gauntlet as it always is.
- **Where:** The gauntlet start post (88, -203).
- **Why:** Endless waves at level 20 in court A, medals by waves.
- **Staged by:** `pn:choice-longshift`.

## The Long Shift running

<a href="long-shift-wave-p.jpg"><img src="long-shift-wave-p.jpg" height="180" alt="The Long Shift running, portrait 402x874"></a> <a href="long-shift-wave-l.jpg"><img src="long-shift-wave-l.jpg" height="180" alt="The Long Shift running, landscape 874x402"></a> <a href="long-shift-wave-d.jpg"><img src="long-shift-wave-d.jpg" height="180" alt="The Long Shift running, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Court I as wave 1 begins: two robots wait by the far wall, red arrows at the edges point to the others, and a red line shows a shot being lined up. The wave text sits over the court's painted name.
- **Where:** Court I, once the main story is finished. Choose the Long Shift at the gauntlet console.
- **Why:** The endless shift runs in the first court. Its timer counts live enemies in the current wave.

## Simulated adventurers

<a href="adventurers-p.jpg"><img src="adventurers-p.jpg" height="180" alt="Simulated adventurers, portrait 402x874"></a> <a href="adventurers-l.jpg"><img src="adventurers-l.jpg" height="180" alt="Simulated adventurers, landscape 874x402"></a> <a href="adventurers-d.jpg"><img src="adventurers-d.jpg" height="180" alt="Simulated adventurers, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Dace Morrow, one of the zone's other adventurers, in the Crate Fields with a pike and a yellow cap, over a mite tagged as Dace's fight. Seen in first person; who is nearest depends on where they have walked.
- **Where:** The Crate Fields outside Brasswick, beside the nearest named adventurer.
- **Why:** Other adventurers fight, travel and chat in the open world as ambient life; they never join the player's party or touch their fights or loot (AAA-PLAN section 2; src/systems/adventurers.ts).

## Zone chat

<a href="zone-chat-p.jpg"><img src="zone-chat-p.jpg" height="180" alt="Zone chat, portrait 402x874"></a> <a href="zone-chat-l.jpg"><img src="zone-chat-l.jpg" height="180" alt="Zone chat, landscape 874x402"></a> <a href="zone-chat-d.jpg"><img src="zone-chat-d.jpg" height="180" alt="Zone chat, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Zone chat open beside the fountain: tabs, lines from other adventurers and, on a phone, the quick replies along the bottom.
- **Where:** The chat glyph, bottom left.
- **Why:** The player cannot type: quick replies and emotes, and the zone's adventurers answer (src/ui/chat.ts, src/systems/chat/).

## An emote

<a href="emote-p.jpg"><img src="emote-p.jpg" height="180" alt="An emote, portrait 402x874"></a> <a href="emote-l.jpg"><img src="emote-l.jpg" height="180" alt="An emote, landscape 874x402"></a> <a href="emote-d.jpg"><img src="emote-d.jpg" height="180" alt="An emote, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook waves, facing the camera, inside the East Gate with the portcullis up behind and Warden-Captain Brask on watch.
- **Where:** Quick wheel, Emote; or the chat panel.
- **Why:** Emotes are wheel items (docs/HUD.md); adventurers nearby may answer.

## Zone event: a cratefall

<a href="zone-event-p.jpg"><img src="zone-event-p.jpg" height="180" alt="Zone event: a cratefall, portrait 402x874"></a> <a href="zone-event-l.jpg"><img src="zone-event-l.jpg" height="180" alt="Zone event: a cratefall, landscape 874x402"></a> <a href="zone-event-d.jpg"><img src="zone-event-d.jpg" height="180" alt="Zone event: a cratefall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A crate has just come down in the Crate Fields: dust and a pillar of gold light over it, Cratefall 2:30 on the clock and three guards left to beat.
- **Where:** Anywhere in the bands; here the Crate Fields. A freighter drops a crate, marked by a beam.
- **Why:** The event the game is named for: a fight to open, a short channel, better loot; gold and booby-trapped variants (src/systems/events.ts).

## Mounts: the horse

<a href="horse-p.jpg"><img src="horse-p.jpg" height="180" alt="Mounts: the horse, portrait 402x874"></a> <a href="horse-l.jpg"><img src="horse-l.jpg" height="180" alt="Mounts: the horse, landscape 874x402"></a> <a href="horse-d.jpg"><img src="horse-d.jpg" height="180" alt="Mounts: the horse, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook on the loaner horse at the start of the riding course: the first ring ahead, more along the lake, the bell frame at the left and the lap clock running.
- **Where:** Borrowed from the stable; the riding course (-125, 82).
- **Why:** A mount with weight: gallop, jumps, a lap timer (src/world/west/mounts.ts).
- **Staged by:** `golden:riding-course`.

## Mounts: the hoverboard

<a href="hoverboard-p.jpg"><img src="hoverboard-p.jpg" height="180" alt="Mounts: the hoverboard, portrait 402x874"></a> <a href="hoverboard-l.jpg"><img src="hoverboard-l.jpg" height="180" alt="Mounts: the hoverboard, landscape 874x402"></a> <a href="hoverboard-d.jpg"><img src="hoverboard-d.jpg" height="180" alt="Mounts: the hoverboard, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook rides the hoverboard across the painted slab of the hoverboard park, past the start line, with the quarter pipe at the left and the wooden bank ahead.
- **Where:** The board rack at (-40, 159); the hoverboard park (-67, 187).
- **Why:** Kickers, a halfpipe, rails and a bowl (src/world/west/hover.ts).

## First person: a rifle aimed

<a href="first-person-rifle-p.jpg"><img src="first-person-rifle-p.jpg" height="180" alt="First person: a rifle aimed, portrait 402x874"></a> <a href="first-person-rifle-l.jpg"><img src="first-person-rifle-l.jpg" height="180" alt="First person: a rifle aimed, landscape 874x402"></a> <a href="first-person-rifle-d.jpg"><img src="first-person-rifle-d.jpg" height="180" alt="First person: a rifle aimed, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Down the Rivet Rifle's scope at a Pallet Jack on the docks: its plates, tracks and forks fill the glass, and the eye is marked as the weak point.
- **Where:** Pallet Docks, aiming down the Rivet Rifle sights.
- **Why:** Aiming down sights always goes to first person (owner's ruling; docs/FIRST-PERSON.md).

## Fast travel

<a href="fast-travel-p.jpg"><img src="fast-travel-p.jpg" height="180" alt="Fast travel, portrait 402x874"></a> <a href="fast-travel-l.jpg"><img src="fast-travel-l.jpg" height="180" alt="Fast travel, landscape 874x402"></a> <a href="fast-travel-d.jpg"><img src="fast-travel-d.jpg" height="180" alt="Fast travel, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Freight Atlas with Travel open: signal posts lit at Brasswick, Tallyline Post, Berth Nine and Cinder Gate, and three still unknown.
- **Where:** A signal post terminal at any outpost, or Map, Travel.
- **Why:** A post unlocks on approach; travel is refused in combat, indoors or mid-run (docs/AAA-PLAN.md, Fast travel).
- **Staged by:** `pn:map-travel`.

## Day cycle: dawn

<a href="day-dawn-p.jpg"><img src="day-dawn-p.jpg" height="180" alt="Day cycle: dawn, portrait 402x874"></a> <a href="day-dawn-l.jpg"><img src="day-dawn-l.jpg" height="180" alt="Day cycle: dawn, landscape 874x402"></a> <a href="day-dawn-d.jpg"><img src="day-dawn-d.jpg" height="180" alt="Day cycle: dawn, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Crate Fields at first light: a violet sky, orange haze on the cliffs and the long grass lit gold.
- **Where:** Crate Fields road (30, 6) looking east.
- **Why:** A full day and night cycle with a colour script per hour (src/world/environment.ts; docs/LOOK.md, Light).

## Day cycle: noon

<a href="day-noon-p.jpg"><img src="day-noon-p.jpg" height="180" alt="Day cycle: noon, portrait 402x874"></a> <a href="day-noon-l.jpg"><img src="day-noon-l.jpg" height="180" alt="Day cycle: noon, landscape 874x402"></a> <a href="day-noon-d.jpg"><img src="day-noon-d.jpg" height="180" alt="Day cycle: noon, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot at half past twelve: a blue sky and white cliffs, the Great Stack's wheel and the Tallyline mast clear against them.
- **Where:** As above.
- **Why:** As above.

## Day cycle: dusk

<a href="day-dusk-p.jpg"><img src="day-dusk-p.jpg" height="180" alt="Day cycle: dusk, portrait 402x874"></a> <a href="day-dusk-l.jpg"><img src="day-dusk-l.jpg" height="180" alt="Day cycle: dusk, landscape 874x402"></a> <a href="day-dusk-d.jpg"><img src="day-dusk-d.jpg" height="180" alt="Day cycle: dusk, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot in the evening: a dull rose sky, and the mast and the outpost lamps coming on.
- **Where:** As above.
- **Why:** As above.

## Day cycle: night

<a href="day-night-p.jpg"><img src="day-night-p.jpg" height="180" alt="Day cycle: night, portrait 402x874"></a> <a href="day-night-l.jpg"><img src="day-night-l.jpg" height="180" alt="Day cycle: night, landscape 874x402"></a> <a href="day-night-d.jpg"><img src="day-night-d.jpg" height="180" alt="Day cycle: night, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot at eleven at night: stars, blue moonlight on the road, lamps at the outpost and beams from the mast and the stack.
- **Where:** As above.
- **Why:** As above; night-shift robots come out.

## Weather: rain

<a href="weather-rain-p.jpg"><img src="weather-rain-p.jpg" height="180" alt="Weather: rain, portrait 402x874"></a> <a href="weather-rain-l.jpg"><img src="weather-rain-l.jpg" height="180" alt="Weather: rain, landscape 874x402"></a> <a href="weather-rain-d.jpg"><img src="weather-rain-d.jpg" height="180" alt="Weather: rain, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot at two in the afternoon in rain: grey cloud, the road wet enough to reflect the lamps, and Rook's cape blowing.
- **Where:** As above.
- **Why:** Rain with rings on the ground and wet surfaces; Shock chains further (src/gfx/rain.ts).

## Weather: storm

<a href="weather-storm-p.jpg"><img src="weather-storm-p.jpg" height="180" alt="Weather: storm, portrait 402x874"></a> <a href="weather-storm-l.jpg"><img src="weather-storm-l.jpg" height="180" alt="Weather: storm, landscape 874x402"></a> <a href="weather-storm-d.jpg"><img src="weather-storm-d.jpg" height="180" alt="Weather: storm, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same spot in Storm Hour: a near-black sky, heavy rain and the lamps running down the wet stones.
- **Where:** As above, Storm Hour.
- **Why:** The storm quest turns the whole zone to an evening storm until four beacons are lit.

## Story film: The first film: arrival

<a href="film-arrival-p.jpg"><img src="film-arrival-p.jpg" height="180" alt="Story film: The first film: arrival, portrait 402x874"></a> <a href="film-arrival-l.jpg"><img src="film-arrival-l.jpg" height="180" alt="Story film: The first film: arrival, landscape 874x402"></a> <a href="film-arrival-d.jpg"><img src="film-arrival-d.jpg" height="180" alt="Story film: The first film: arrival, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Yardmaster Odell, on the street in Brasswick, takes on the new pair of hands: "Two spare hands. I'll take them."
- **Where:** The first minutes of the game, on the road into Brasswick.
- **Why:** Twelve short films carry the story, staged with the game's own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).

## Story film: The theft of crate 412

<a href="film-theft-p.jpg"><img src="film-theft-p.jpg" height="180" alt="Story film: The theft of crate 412, portrait 402x874"></a> <a href="film-theft-l.jpg"><img src="film-theft-l.jpg" height="180" alt="Story film: The theft of crate 412, landscape 874x402"></a> <a href="film-theft-d.jpg"><img src="film-theft-d.jpg" height="180" alt="Story film: The theft of crate 412, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Crate 412 stands on the plaza on the back of a small walking robot while Tally counts the morning's freight and comes up one short.
- **Where:** Brasswick, after Odell's first job.
- **Why:** Twelve short films carry the story, staged with the game's own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).

## Story film: The crack in the span

<a href="film-crack-p.jpg"><img src="film-crack-p.jpg" height="180" alt="Story film: The crack in the span, portrait 402x874"></a> <a href="film-crack-l.jpg"><img src="film-crack-l.jpg" height="180" alt="Story film: The crack in the span, landscape 874x402"></a> <a href="film-crack-d.jpg"><img src="film-crack-d.jpg" height="180" alt="Story film: The crack in the span, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The new crack runs white across the rock face, and Odell wants the children out of the north street.
- **Where:** After Gatecrasher, in the cliff over Brasswick's north street.
- **Why:** Twelve short films carry the story, staged with the game's own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).

## Story film: Hob under the span

<a href="film-span-p.jpg"><img src="film-span-p.jpg" height="180" alt="Story film: Hob under the span, portrait 402x874"></a> <a href="film-span-l.jpg"><img src="film-span-l.jpg" height="180" alt="Story film: Hob under the span, landscape 874x402"></a> <a href="film-span-d.jpg"><img src="film-span-d.jpg" height="180" alt="Story film: Hob under the span, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Hob beside the broken span at Pallet Docks: "I'm all right! Pass me that wedge."
- **Where:** Pallet Docks, before Big Pallet.
- **Why:** Twelve short films carry the story, staged with the game's own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).

## Story film: Storm Hour begins

<a href="film-storm-p.jpg"><img src="film-storm-p.jpg" height="180" alt="Story film: Storm Hour begins, portrait 402x874"></a> <a href="film-storm-l.jpg"><img src="film-storm-l.jpg" height="180" alt="Story film: Storm Hour begins, landscape 874x402"></a> <a href="film-storm-d.jpg"><img src="film-storm-d.jpg" height="180" alt="Story film: Storm Hour begins, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rain at Plumb Heights, and Ines says to look at the robots' feet: legs and wet stone, seen from the ground.
- **Where:** Plumb Heights, before the beacons.
- **Why:** Twelve short films carry the story, staged with the game's own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).

## Story film: Brask's order

<a href="film-order-p.jpg"><img src="film-order-p.jpg" height="180" alt="Story film: Brask's order, portrait 402x874"></a> <a href="film-order-l.jpg"><img src="film-order-l.jpg" height="180" alt="Story film: Brask's order, landscape 874x402"></a> <a href="film-order-d.jpg"><img src="film-order-d.jpg" height="180" alt="Story film: Brask's order, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Warden-Captain Brask at the Slagworks: "I signed the all-clear. I never sent relief."
- **Where:** Slagworks, after the vault.
- **Why:** Twelve short films carry the story, staged with the game's own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).

## Story film: Old Reliable and the roof

<a href="film-reliable-p.jpg"><img src="film-reliable-p.jpg" height="180" alt="Story film: Old Reliable and the roof, portrait 402x874"></a> <a href="film-reliable-l.jpg"><img src="film-reliable-l.jpg" height="180" alt="Story film: Old Reliable and the roof, landscape 874x402"></a> <a href="film-reliable-d.jpg"><img src="film-reliable-d.jpg" height="180" alt="Story film: Old Reliable and the roof, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Old Reliable between the roof props at Rivet Row, still holding, as Brask says: "You can put it down now."
- **Where:** Rivet Row, after the props.
- **Why:** Twelve short films carry the story, staged with the game's own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).

## Story film: The roll call

<a href="film-rollcall-p.jpg"><img src="film-rollcall-p.jpg" height="180" alt="Story film: The roll call, portrait 402x874"></a> <a href="film-rollcall-l.jpg"><img src="film-rollcall-l.jpg" height="180" alt="Story film: The roll call, landscape 874x402"></a> <a href="film-rollcall-d.jpg"><img src="film-rollcall-d.jpg" height="180" alt="Story film: The roll call, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The tally board marked BELOW, with one name tag left on it, and Brask beside it: "That one's mine."
- **Where:** After the gauntlet, with the crew.
- **Why:** Twelve short films carry the story, staged with the game's own people and machines in the live world and captioned line by line (docs/v4/FILMS.md; src/systems/scene-script.ts).

## Story film: the Vault Warden

<a href="film-warden-p.jpg"><img src="film-warden-p.jpg" height="180" alt="Story film: the Vault Warden, portrait 402x874"></a> <a href="film-warden-l.jpg"><img src="film-warden-l.jpg" height="180" alt="Story film: the Vault Warden, landscape 874x402"></a> <a href="film-warden-d.jpg"><img src="film-warden-d.jpg" height="180" alt="Story film: the Vault Warden, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Vault Warden in its hall, shield on its arm: "One last examiner. Mind the shield." The low lens crops its head on the wide frames.
- **Where:** The Warden's hall, before the exam.
- **Why:** As above; a boss introduction plays in its own room.

## Story film: the Crate Titan

<a href="film-titan-p.jpg"><img src="film-titan-p.jpg" height="180" alt="Story film: the Crate Titan, portrait 402x874"></a> <a href="film-titan-l.jpg"><img src="film-titan-l.jpg" height="180" alt="Story film: the Crate Titan, landscape 874x402"></a> <a href="film-titan-d.jpg"><img src="film-titan-d.jpg" height="180" alt="Story film: the Crate Titan, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Crate Titan between its two jacks under the roof beam, seen from the floor, with Rook's line: "Jacks first. Nobody moves alone."
- **Where:** The arena, on the way in.
- **Why:** As above.

## Odell's first job, spoken and captioned

<a href="odell-first-talk-p.jpg"><img src="odell-first-talk-p.jpg" height="180" alt="Odell's first job, spoken and captioned, portrait 402x874"></a> <a href="odell-first-talk-l.jpg"><img src="odell-first-talk-l.jpg" height="180" alt="Odell's first job, spoken and captioned, landscape 874x402"></a> <a href="odell-first-talk-d.jpg"><img src="odell-first-talk-d.jpg" height="180" alt="Odell's first job, spoken and captioned, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The first conversation, voiced: Odell close up, the line captioned, and the job card for First Day with its pay beside it.
- **Where:** Yardmaster Odell, Brasswick (-36, 4), on a new save.
- **Why:** The main road's lines are voiced, with the words on screen as they are said (src/systems/scene-voice.ts).

## After crate 412

<a href="courier-chase-p.jpg"><img src="courier-chase-p.jpg" height="180" alt="After crate 412, portrait 402x874"></a> <a href="courier-chase-l.jpg"><img src="courier-chase-l.jpg" height="180" alt="After crate 412, landscape 874x402"></a> <a href="courier-chase-d.jpg"><img src="courier-chase-d.jpg" height="180" alt="After crate 412, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook runs after crate 412, a few paces ahead under its own mark, toward the East Gate.
- **Where:** Brasswick, First Day: follow the courier from the fountain to the east gate.
- **Why:** The first objective is a chase, not a fight: the courier keeps a few paces ahead and waits if the player stops (src/systems/courier.ts).

## The people of Brasswick

<a href="townsfolk-p.jpg"><img src="townsfolk-p.jpg" height="180" alt="The people of Brasswick, portrait 402x874"></a> <a href="townsfolk-l.jpg"><img src="townsfolk-l.jpg" height="180" alt="The people of Brasswick, landscape 874x402"></a> <a href="townsfolk-d.jpg"><img src="townsfolk-d.jpg" height="180" alt="The people of Brasswick, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook by the fountain with townspeople and other adventurers: rebuilt faces, hands and work clothes, and the clock tower behind.
- **Where:** The plaza by the fountain, (-18, -6).
- **Why:** Every townsperson was rebuilt with a face, hands and work clothes of their own (docs/v4/BUILD.md).

## A shopkeeper up close

<a href="armourer-voss-p.jpg"><img src="armourer-voss-p.jpg" height="180" alt="A shopkeeper up close, portrait 402x874"></a> <a href="armourer-voss-l.jpg"><img src="armourer-voss-l.jpg" height="180" alt="A shopkeeper up close, landscape 874x402"></a> <a href="armourer-voss-d.jpg"><img src="armourer-voss-d.jpg" height="180" alt="A shopkeeper up close, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Armourer Voss behind the counter in an oilskin and braces, with what the shop does listed beside: weapons, kits and bolts, and buying salvage.
- **Where:** Armourer Voss, Brasswick (-49, -8): Talk.
- **Why:** A talk brings the camera to the speaker, so the rebuilt faces are seen at arm's length (src/systems/npcs.ts).

## Rook on day one

<a href="hero-day-one-p.jpg"><img src="hero-day-one-p.jpg" height="180" alt="Rook on day one, portrait 402x874"></a> <a href="hero-day-one-l.jpg"><img src="hero-day-one-l.jpg" height="180" alt="Rook on day one, landscape 874x402"></a> <a href="hero-day-one-d.jpg"><img src="hero-day-one-d.jpg" height="180" alt="Rook on day one, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook as the game begins: an orange scarf, a plain steel shoulder and a work jacket.
- **Where:** Brasswick plaza, level 1, before any shop.
- **Why:** What is bought shows on the hero: this still and the next are the same spot, before and after (src/systems/wardrobe.ts).

## Rook after the shops

<a href="hero-geared-p.jpg"><img src="hero-geared-p.jpg" height="180" alt="Rook after the shops, portrait 402x874"></a> <a href="hero-geared-l.jpg"><img src="hero-geared-l.jpg" height="180" alt="Rook after the shops, landscape 874x402"></a> <a href="hero-geared-d.jpg"><img src="hero-geared-d.jpg" height="180" alt="Rook after the shops, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook from the same spot at level 18: a winged brass cap, banded plate on both arms, a steel chest and new boots.
- **Where:** The same spot at level 18: plate, boots and forge tiers from Pim, a keepsake from the pack.
- **Why:** As above.

## The Brasswick clock

<a href="tower-clock-p.jpg"><img src="tower-clock-p.jpg" height="180" alt="The Brasswick clock, portrait 402x874"></a> <a href="tower-clock-l.jpg"><img src="tower-clock-l.jpg" height="180" alt="The Brasswick clock, landscape 874x402"></a> <a href="tower-clock-d.jpg"><img src="tower-clock-d.jpg" height="180" alt="The Brasswick clock, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Brasswick clock, bell and compass over the town arch, from the street below. The clock was stopped before the story starts.
- **Where:** The clock tower at the west end of the plaza.
- **Why:** It stopped before the story starts; five paid repairs put its strike back (src/world/clock-house.ts, src/data/economy.ts).

## The clock's strike case

<a href="clock-case-p.jpg"><img src="clock-case-p.jpg" height="180" alt="The clock's strike case, portrait 402x874"></a> <a href="clock-case-l.jpg"><img src="clock-case-l.jpg" height="180" alt="The clock's strike case, landscape 874x402"></a> <a href="clock-case-d.jpg"><img src="clock-case-d.jpg" height="180" alt="The clock's strike case, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The clock's gilt case at the foot of the tower, with its gear train showing, and the next part to pay for on the prompt: the hammer arm.
- **Where:** The foot of the clock tower (-69, 5).
- **Why:** Each part bought is fitted in the case in front of the player.

## The bridge haul

<a href="bridge-haul-p.jpg"><img src="bridge-haul-p.jpg" height="180" alt="The bridge haul, portrait 402x874"></a> <a href="bridge-haul-l.jpg"><img src="bridge-haul-l.jpg" height="180" alt="The bridge haul, landscape 874x402"></a> <a href="bridge-haul-d.jpg"><img src="bridge-haul-d.jpg" height="180" alt="The bridge haul, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The broken span at Pallet Docks half righted: Rook at the rope, Crew tools 1/2 over the load, wedges and tie points marked in yellow.
- **Where:** Pallet Docks, the broken span at (71, 144), after Hob is clear.
- **Why:** A rescue worked by hand: throw the line, drive the wedge, then walk the rope back and tie it off twice (src/systems/span-haul.ts).

## SPOILER: the completion card

<a href="ending-card-p.jpg"><img src="ending-card-p.jpg" height="180" alt="SPOILER: the completion card, portrait 402x874"></a> <a href="ending-card-l.jpg"><img src="ending-card-l.jpg" height="180" alt="SPOILER: the completion card, landscape 874x402"></a> <a href="ending-card-d.jpg"><img src="ending-card-d.jpg" height="180" alt="SPOILER: the completion card, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** SPOILER. The card after the last film: Zone complete, Last Shift, the closing line, and the run's numbers with entry 412 ready to stamp. The numbers here are a staged save's.
- **Where:** After the last job of the main story.
- **Why:** The story ends on a card with the player's own record (src/ui/panels/ending.ts). Shown here once, and labelled, because it gives the ending away.
- **Staged by:** `pn:tally-finds` plus its own setup.
