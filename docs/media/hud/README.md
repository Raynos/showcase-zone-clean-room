# The HUD

The HUD in its contexts, every panel, and the marks a Route press lays on the road. Each panel and context is shown in portrait, landscape and desktop. The quick wheel and left-handed controls are touch-only and have two takes. Panels show a staged save part way through the game. The design and its rules are in `docs/HUD.md` (built from the study in `docs/HUD-STUDY.md`); the staging is borrowed from the HUD matrix (`tools/hud-matrix/states.js`, `tools/hud-matrix/panels.js`), so these frames match what `tools/hud-matrix.sh` checks.

Re-shoot: `node tools/media/shoot.mjs hud/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Exploring](#exploring)
- [Fighting](#fighting)
- [A boss on a clock](#a-boss-on-a-clock)
- [A gate elite in its shell](#a-gate-elite-in-its-shell)
- [Shooter stance, from the hip](#shooter-stance-from-the-hip)
- [Shooter stance, aimed down sights](#shooter-stance-aimed-down-sights)
- [First person, sword drawn](#first-person-sword-drawn)
- [Riding](#riding)
- [The quick wheel](#the-quick-wheel)
- [The menu tray](#the-menu-tray)
- [The cluster at its peak](#the-cluster-at-its-peak)
- [Level 1: what is locked is not drawn](#level-1-what-is-locked-is-not-drawn)
- [A busy fight](#a-busy-fight)
- [Left-handed](#left-handed)
- [Panel: the pack](#panel-the-pack)
- [Panel: Rook in the pack's preview](#panel-rook-in-the-packs-preview)
- [Panel: weapons compared](#panel-weapons-compared)
- [Panel: character](#panel-character)
- [Panel: loadout](#panel-loadout)
- [Panel: perks](#panel-perks)
- [Panel: quests](#panel-quests)
- [Route: the way, marked on the road](#route-the-way-marked-on-the-road)
- [Panel: fast travel over the map](#panel-fast-travel-over-the-map)
- [Panel: the Tally Book](#panel-the-tally-book)
- [Panel: Tally Book sets](#panel-tally-book-sets)
- [Panel: settings](#panel-settings)
- [Panel: comfort settings](#panel-comfort-settings)
- [Panel: the armourer](#panel-the-armourer)
- [Panel: the tinker](#panel-the-tinker)
- [Panel: the tower clock's repairs](#panel-the-tower-clocks-repairs)
- [Panel: an outpost stall](#panel-an-outpost-stall)
- [Panel: the contract board](#panel-the-contract-board)
- [Panel: the trophy wall](#panel-the-trophy-wall)
- [A conversation](#a-conversation)
- [A job offered](#a-job-offered)
- [Level up](#level-up)
- [Down](#down)
- [The title screen](#the-title-screen)
- [The Overtime choice](#the-overtime-choice)

## Exploring

<a href="exploring-p.jpg"><img src="exploring-p.jpg" height="180" alt="Exploring, portrait 402x874"></a> <a href="exploring-l.jpg"><img src="exploring-l.jpg" height="180" alt="Exploring, landscape 874x402"></a> <a href="exploring-d.jpg"><img src="exploring-d.jpg" height="180" alt="Exploring, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** In Brasswick with nothing to fight: the bars, minimap, tracked job and thumb cluster sit at the edges and the town has the rest. The job is behind Rook, so the marker says so and Route lights up.
- **Where:** Brasswick plaza, level 3, first quest tracked, a Talk prompt up.
- **Why:** Out of a fight the HUD is nearly empty: health, the quest line, minimap, menu glyph, and the thumb cluster at rest (docs/HUD.md, Principles 5-7).
- **Staged by:** `hm:town-idle`.

## Fighting

<a href="fighting-p.jpg"><img src="fighting-p.jpg" height="180" alt="Fighting, portrait 402x874"></a> <a href="fighting-l.jpg"><img src="fighting-l.jpg" height="180" alt="Fighting, landscape 874x402"></a> <a href="fighting-d.jpg"><img src="fighting-d.jpg" height="180" alt="Fighting, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Broken Crate Mite with damage numbers flying, a Pallet Jack beside it, the target's bar at the top and the action cluster in the corner. On a desktop the buttons become a key-hinted bar along the bottom.
- **Where:** Crate Fields (40, 6), level 6, a Crate Mite targeted, a skill just used.
- **Why:** In a fight the quest line goes, the target frame with its stagger meter comes, and only the moves a thumb needs are drawn (docs/HUD.md, Layouts).
- **Staged by:** `hm:fight-target`.

## A boss on a clock

<a href="boss-clock-p.jpg"><img src="boss-clock-p.jpg" height="180" alt="A boss on a clock, portrait 402x874"></a> <a href="boss-clock-l.jpg"><img src="boss-clock-l.jpg" height="180" alt="A boss on a clock, landscape 874x402"></a> <a href="boss-clock-d.jpg"><img src="boss-clock-d.jpg" height="180" alt="A boss on a clock, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Foreman Unit 7 comes on while its Deadline bar counts down: 10 seconds left. The timer and the instruction, break it before the whistle, sit under the boss's health.
- **Where:** Foreman Unit 7 staged in the Crate Fields, with its deadline running.
- **Why:** Elites and bosses put their phase, state chip and the answer under the boss bar, so the mechanic reads with the sound off (docs/HUD.md, Elites and bosses on the frame).
- **Staged by:** `hm:boss-clock` plus its own setup.

## A gate elite in its shell

<a href="elite-shield-p.jpg"><img src="elite-shield-p.jpg" height="180" alt="A gate elite in its shell, portrait 402x874"></a> <a href="elite-shield-l.jpg"><img src="elite-shield-l.jpg" height="180" alt="A gate elite in its shell, landscape 874x402"></a> <a href="elite-shield-d.jpg"><img src="elite-shield-d.jpg" height="180" alt="A gate elite in its shell, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Gatecrasher behind its shield facets with its larvae out. The card at the top names the state, three larvae, and the answer in full; Attack itself says Hold, because a held swing sweeps them.
- **Where:** Gatecrasher staged in the Crate Fields with its larvae out.
- **Why:** The state chip and a one-line answer sit under the target frame; the elite's introduction runs in the notice lane (docs/HUD.md).
- **Staged by:** `hm:elite-shield`.

## Shooter stance, from the hip

<a href="shooter-hip-p.jpg"><img src="shooter-hip-p.jpg" height="180" alt="Shooter stance, from the hip, portrait 402x874"></a> <a href="shooter-hip-l.jpg"><img src="shooter-hip-l.jpg" height="180" alt="Shooter stance, from the hip, landscape 874x402"></a> <a href="shooter-hip-d.jpg"><img src="shooter-hip-d.jpg" height="180" alt="Shooter stance, from the hip, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Rivet Rifle from the hip at a Pallet Jack that is lining up a charge: the round count sits by the crosshair, with fire in the attack seat, aim beside it and the rifle's skills round it.
- **Where:** Rifle in hand in the Crate Fields, robots ahead.
- **Why:** A ranged weapon swaps the cluster: fire takes attack's seat, aim the inner arc, reload beside fire (docs/HUD.md, Shooter stance; docs/COMBAT.md, Shooter stance).
- **Staged by:** `hm:shooter-rifle` plus its own setup.

## Shooter stance, aimed down sights

<a href="shooter-aimed-p.jpg"><img src="shooter-aimed-p.jpg" height="180" alt="Shooter stance, aimed down sights, portrait 402x874"></a> <a href="shooter-aimed-l.jpg"><img src="shooter-aimed-l.jpg" height="180" alt="Shooter stance, aimed down sights, landscape 874x402"></a> <a href="shooter-aimed-d.jpg"><img src="shooter-aimed-d.jpg" height="180" alt="Shooter stance, aimed down sights, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Rivet Rifle's scope on a Pallet Jack's eye, which is marked as the weak spot. The target's bar stays above the scope, and a second fire button waits under the left thumb on a phone.
- **Where:** Pallet Docks. Equip a Rivet Rifle, fire two rounds and aim down sights.
- **Why:** Aiming down sights always goes to first person, from either view (owner's ruling, docs/AAA-PLAN.md section 2).

## First person, sword drawn

<a href="first-person-p.jpg"><img src="first-person-p.jpg" height="180" alt="First person, sword drawn, portrait 402x874"></a> <a href="first-person-l.jpg"><img src="first-person-l.jpg" height="180" alt="First person, sword drawn, landscape 874x402"></a> <a href="first-person-d.jpg"><img src="first-person-d.jpg" height="180" alt="First person, sword drawn, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A sword blow in first person: the blade crosses the frame into a Pallet Jack at arm's length, with the hit's number over it. The HUD does not change with the view.
- **Where:** Crate Fields (40, 24), a Pallet Jack ahead. Settings, Camera, View, or the V key.
- **Why:** The whole game plays in first person too: the hero's own body, hands and weapon in view (docs/FIRST-PERSON.md).

## Riding

<a href="mounted-p.jpg"><img src="mounted-p.jpg" height="180" alt="Riding, portrait 402x874"></a> <a href="mounted-l.jpg"><img src="mounted-l.jpg" height="180" alt="Riding, landscape 874x402"></a> <a href="mounted-d.jpg"><img src="mounted-d.jpg" height="180" alt="Riding, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** On the horse the thumb cluster shrinks to dismount and jump. The lap timer and the count of hoops sit at the top.
- **Where:** On the loaner horse at the riding course (-125, 82), lap timer running.
- **Why:** Riding is its own HUD context: no fight buttons, a dismount, the sprint (docs/HUD.md, Principle 6).
- **Staged by:** `golden:riding-course`.

## The quick wheel

<a href="quick-wheel-p.jpg"><img src="quick-wheel-p.jpg" height="180" alt="The quick wheel, portrait 402x874"></a> <a href="quick-wheel-l.jpg"><img src="quick-wheel-l.jpg" height="180" alt="The quick wheel, landscape 874x402"></a>

(portrait 402x874; landscape 874x402. Single view: The quick wheel is a touch control, opened from the weapon chip; a desktop has hotbar keys and the micro menu instead (docs/HUD.md).)

- **What:** The quick wheel open under the right thumb: the second weapon (Trainer Bow), Holster, Emote, Chat and First person as labelled round buttons on an arc.
- **Where:** Long-press the weapon chip.
- **Why:** Rare actions live in one wheel: kit, mount, emote, chat, the view toggle (docs/HUD.md, Principle 5).
- **Staged by:** `hm:wheel-open`.

## The menu tray

<a href="menu-tray-p.jpg"><img src="menu-tray-p.jpg" height="180" alt="The menu tray, portrait 402x874"></a> <a href="menu-tray-l.jpg"><img src="menu-tray-l.jpg" height="180" alt="The menu tray, landscape 874x402"></a> <a href="menu-tray-d.jpg"><img src="menu-tray-d.jpg" height="180" alt="The menu tray, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The menu tray from the top right: Pack, Quests, Map, Character, Tally and Settings, with the hour, the place, the scrip, the level and the XP. A desktop needs no tray: the same buttons sit at the bottom right with their keys.
- **Where:** Tap the menu glyph (top right on a phone; the micro menu on a desktop).
- **Why:** Five panels behind one glyph instead of five buttons on screen (docs/HUD.md, Panels).
- **Staged by:** `hm:tray-open`.

## The cluster at its peak

<a href="peak-cluster-p.jpg"><img src="peak-cluster-p.jpg" height="180" alt="The cluster at its peak, portrait 402x874"></a> <a href="peak-cluster-l.jpg"><img src="peak-cluster-l.jpg" height="180" alt="The cluster at its peak, landscape 874x402"></a> <a href="peak-cluster-d.jpg"><img src="peak-cluster-d.jpg" height="180" alt="The cluster at its peak, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Everything lit at once: three skills, Overdrive full, a kit pulsing because Rook is hurt, and a Crate Mite underfoot inside its red ring.
- **Where:** Level 12 melee, hurt with kits left and Overdrive full.
- **Why:** The action budget's worst case: seven buttons, Overdrive on its own seat with a gold pulse (docs/HUD.md, Principle 1).
- **Staged by:** `hm:hurt-overdrive`.

## Level 1: what is locked is not drawn

<a href="level-1-p.jpg"><img src="level-1-p.jpg" height="180" alt="Level 1: what is locked is not drawn, portrait 402x874"></a> <a href="level-1-l.jpg"><img src="level-1-l.jpg" height="180" alt="Level 1: what is locked is not drawn, landscape 874x402"></a> <a href="level-1-d.jpg"><img src="level-1-d.jpg" height="180" alt="Level 1: what is locked is not drawn, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Level 1 on the haul road: sword, two skills, roll, jump and kits. The third skill and Overdrive are not drawn, locked or otherwise; they appear when they are earned.
- **Where:** A fresh level 1 hero in the Crate Fields.
- **Why:** No padlocks: the third skill and Overdrive take no space until they open (docs/HUD.md, Principle 4).
- **Staged by:** `hm:level1-locked`.

## A busy fight

<a href="busy-fight-p.jpg"><img src="busy-fight-p.jpg" height="180" alt="A busy fight, portrait 402x874"></a> <a href="busy-fight-l.jpg"><img src="busy-fight-l.jpg" height="180" alt="A busy fight, landscape 874x402"></a> <a href="busy-fight-d.jpg"><img src="busy-fight-d.jpg" height="180" alt="A busy fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Crate Mite and a Pallet Jack at once, with a first-fight tip under the target's bar and the streak counter by the health. The tip explains the red shapes, and Roll lights to answer them.
- **Where:** A level, a zone name, a streak and a tip raised at once.
- **Why:** The notice lane shows one thing at a time and the feed two, so a busy moment never stacks text over the fight (src/ui/notices.ts).
- **Staged by:** `hm:busy-fight` plus its own setup.

## Left-handed

<a href="lefty-p.jpg"><img src="lefty-p.jpg" height="180" alt="Left-handed, portrait 402x874"></a> <a href="lefty-l.jpg"><img src="lefty-l.jpg" height="180" alt="Left-handed, landscape 874x402"></a>

(portrait 402x874; landscape 874x402. Single view: Left-handed controls are a touch setting (Settings, Touch): a desktop has keys and a mouse, with no stick or thumb cluster to mirror.)

- **What:** The left-handed layout: the action cluster under the left thumb, the stick at the right, and the minimap and menu swapped to match, in a fight with a Crate Mite and a Pallet Jack.
- **Where:** Settings, Controls, Left-handed.
- **Why:** Every slot mirrors; the stick and the cluster trade corners (docs/HUD.md, Left-handed).
- **Staged by:** `hm:lefty-fight`.

## Panel: the pack

<a href="bag-p.jpg"><img src="bag-p.jpg" height="180" alt="Panel: the pack, portrait 402x874"></a> <a href="bag-l.jpg"><img src="bag-l.jpg" height="180" alt="Panel: the pack, landscape 874x402"></a> <a href="bag-d.jpg"><img src="bag-d.jpg" height="180" alt="Panel: the pack, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The pack on its Items tab: 8 of 16 slots, the Repair Kit selected with what it does, what it sells for, and Use and Sell. A sheet on an upright phone, a window on the others.
- **Where:** Menu tray, Pack (I on a desktop).
- **Why:** One frame for every screen: a bottom sheet on an upright phone, a window on its side and on a desktop (docs/HUD.md, Panels).
- **Staged by:** `pn:bag-items`.

## Panel: Rook in the pack's preview

<a href="pack-preview-p.jpg"><img src="pack-preview-p.jpg" height="180" alt="Panel: Rook in the pack's preview, portrait 402x874"></a> <a href="pack-preview-l.jpg"><img src="pack-preview-l.jpg" height="180" alt="Panel: Rook in the pack's preview, landscape 874x402"></a> <a href="pack-preview-d.jpg"><img src="pack-preview-d.jpg" height="180" alt="Panel: Rook in the pack's preview, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Wear tab: a keepsake won from a gate elite, the Brood Shell's feelers, shown on Rook before it is put on. Three of the six are owned, and the figure turns with a drag.
- **Where:** Pack, Wear.
- **Why:** Gear and keepsakes show on a live figure before they are put on (src/ui/panels/wardrobe.ts).
- **Staged by:** `pn:bag-gear` plus its own setup.

## Panel: weapons compared

<a href="bag-gear-p.jpg"><img src="bag-gear-p.jpg" height="180" alt="Panel: weapons compared, portrait 402x874"></a> <a href="bag-gear-l.jpg"><img src="bag-gear-l.jpg" height="180" alt="Panel: weapons compared, landscape 874x402"></a> <a href="bag-gear-d.jpg"><img src="bag-gear-d.jpg" height="180" alt="Panel: weapons compared, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Gear tab: Rook stands in the weapon and plate they own, beside the five weapons. The Bandsaw Saber in hand shows its power, its trait and its skills, with buttons for the two slots.
- **Where:** Pack, a weapon selected.
- **Why:** A weapon is compared against the one in hand before it is equipped, on a live figure of the hero.
- **Staged by:** `pn:bag-gear`.

## Panel: character

<a href="character-p.jpg"><img src="character-p.jpg" height="180" alt="Panel: character, portrait 402x874"></a> <a href="character-l.jpg"><img src="character-l.jpg" height="180" alt="Panel: character, landscape 874x402"></a> <a href="character-d.jpg"><img src="character-d.jpg" height="180" alt="Panel: character, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The character page: Rook at level 12 as they look in the game, weapon in hand and in slot 2, kits, and each attribute with where it comes from.
- **Where:** Menu tray, Character (P on a desktop).
- **Why:** The hero, stats and records.
- **Staged by:** `pn:char-overview`.

## Panel: loadout

<a href="loadout-p.jpg"><img src="loadout-p.jpg" height="180" alt="Panel: loadout, portrait 402x874"></a> <a href="loadout-l.jpg"><img src="loadout-l.jpg" height="180" alt="Panel: loadout, landscape 874x402"></a> <a href="loadout-d.jpg"><img src="loadout-d.jpg" height="180" alt="Panel: loadout, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The loadout: the Bandsaw Saber with its trait and skills, each with cost and cooldown and put on button 1, 2 or 3. The desktop shows both weapons side by side.
- **Where:** Character, Loadout.
- **Why:** Two weapons and three skill slots each; skill names live here, not on the buttons (docs/HUD.md, Principle 3).
- **Staged by:** `pn:char-loadout`.

## Panel: perks

<a href="perks-p.jpg"><img src="perks-p.jpg" height="180" alt="Panel: perks, portrait 402x874"></a> <a href="perks-l.jpg"><img src="perks-l.jpg" height="180" alt="Panel: perks, landscape 874x402"></a> <a href="perks-d.jpg"><img src="perks-d.jpg" height="180" alt="Panel: perks, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Perks tab with 11 points to spend: the Vanguard tree, with Learn on the open rows and what each locked row still needs.
- **Where:** Character, Perks.
- **Why:** Perk trees with points from levels, Field Training and the Tally Book (docs/AAA-PLAN.md, Perk points).
- **Staged by:** `pn:char-perks`.

## Panel: quests

<a href="quests-p.jpg"><img src="quests-p.jpg" height="180" alt="Panel: quests, portrait 402x874"></a> <a href="quests-l.jpg"><img src="quests-l.jpg" height="180" alt="Panel: quests, landscape 874x402"></a> <a href="quests-d.jpg"><img src="quests-d.jpg" height="180" alt="Panel: quests, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The quest log with the first job of the main story tracked, First Day, 1 of 13: follow crate 412 east, stop a guard mite. Below are the reward and Tracking, Map and Abandon.
- **Where:** Menu tray, Quests (L on a desktop).
- **Why:** Active quests, one tracked; the tracked one drives the waypoint.
- **Staged by:** `pn:quests-active`.

## Route: the way, marked on the road

<a href="route-p.jpg"><img src="route-p.jpg" height="180" alt="Route: the way, marked on the road, portrait 402x874"></a> <a href="route-l.jpg"><img src="route-l.jpg" height="180" alt="Route: the way, marked on the road, landscape 874x402"></a> <a href="route-d.jpg"><img src="route-d.jpg" height="180" alt="Route: the way, marked on the road, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook under the east gate just after pressing Route: brass arrows mark the way out along the haul road, and the marker gives the job and the distance.
- **Where:** Press Route (N on a desktop) with a job tracked; here under the east gate, on the second job.
- **Why:** One press turns the camera to the next leg and stamps up to six brass marks along it for four seconds; nothing trails the player the rest of the time (src/systems/route-marks.ts).

## Panel: fast travel over the map

<a href="map-travel-p.jpg"><img src="map-travel-p.jpg" height="180" alt="Panel: fast travel over the map, portrait 402x874"></a> <a href="map-travel-l.jpg"><img src="map-travel-l.jpg" height="180" alt="Panel: fast travel over the map, landscape 874x402"></a> <a href="map-travel-d.jpg"><img src="map-travel-d.jpg" height="180" alt="Panel: fast travel over the map, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The atlas with the signal posts listed: Brasswick, Tallyline Post, Berth Nine and Cinder Gate can be travelled to; the three not reached yet are unnamed and locked.
- **Where:** Map, Travel; or a signal post terminal.
- **Why:** Signal posts unlock on approach; four lit, three unknown here (docs/AAA-PLAN.md, Fast travel).
- **Staged by:** `pn:map-travel`.

## Panel: the Tally Book

<a href="tally-book-p.jpg"><img src="tally-book-p.jpg" height="180" alt="Panel: the Tally Book, portrait 402x874"></a> <a href="tally-book-l.jpg"><img src="tally-book-l.jpg" height="180" alt="Panel: the Tally Book, landscape 874x402"></a> <a href="tally-book-d.jpg"><img src="tally-book-d.jpg" height="180" alt="Panel: the Tally Book, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book on its finds tab: 62 of 154 entered, a count for each of the twelve kinds, and the vistas still to find, each with a clue.
- **Where:** Menu tray, Tally.
- **Why:** One log of 154 finds across twelve kinds (the plan named 155), with a clue for each missing entry (docs/AAA-PLAN.md, Collections).
- **Staged by:** `pn:tally-finds`.

## Panel: Tally Book sets

<a href="tally-sets-p.jpg"><img src="tally-sets-p.jpg" height="180" alt="Panel: Tally Book sets, portrait 402x874"></a> <a href="tally-sets-l.jpg"><img src="tally-sets-l.jpg" height="180" alt="Panel: Tally Book sets, landscape 874x402"></a> <a href="tally-sets-d.jpg"><img src="tally-sets-d.jpg" height="180" alt="Panel: Tally Book sets, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The sets: 3 of 18 paid, with a bar for each and what it pays, a title, a perk point, scrip or parts.
- **Where:** Tally, Sets.
- **Why:** 18 sets pay scrip, items, titles, perk points; never XP.
- **Staged by:** `pn:tally-sets`.

## Panel: settings

<a href="settings-p.jpg"><img src="settings-p.jpg" height="180" alt="Panel: settings, portrait 402x874"></a> <a href="settings-l.jpg"><img src="settings-l.jpg" height="180" alt="Panel: settings, landscape 874x402"></a> <a href="settings-d.jpg"><img src="settings-d.jpg" height="180" alt="Panel: settings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Settings on the first tab. On a phone: left-handed controls, vibration, and how far the stick and buttons travel, with pads to try them on. On a desktop: the ranged layout and the full key list.
- **Where:** Menu tray, Settings.
- **Why:** Controls first; camera, aiming, display, sound, comfort and game follow.
- **Staged by:** `pn:settings`.

## Panel: comfort settings

<a href="settings-comfort-p.jpg"><img src="settings-comfort-p.jpg" height="180" alt="Panel: comfort settings, portrait 402x874"></a> <a href="settings-comfort-l.jpg"><img src="settings-comfort-l.jpg" height="180" alt="Panel: comfort settings, landscape 874x402"></a> <a href="settings-comfort-d.jpg"><img src="settings-comfort-d.jpg" height="180" alt="Panel: comfort settings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Comfort tab: reduce motion, screen shake, head bob and its amount, and the strength of flashes. Each line says what it changes.
- **Where:** Settings, Comfort.
- **Why:** Motion, shake, head bob and flashes, for first person especially (docs/FIRST-PERSON.md, Comfort settings).
- **Staged by:** `pn:settings-comfort`.

## Panel: the armourer

<a href="shop-p.jpg"><img src="shop-p.jpg" height="180" alt="Panel: the armourer, portrait 402x874"></a> <a href="shop-l.jpg"><img src="shop-l.jpg" height="180" alt="Panel: the armourer, landscape 874x402"></a> <a href="shop-d.jpg"><img src="shop-d.jpg" height="180" alt="Panel: the armourer, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Armoury: weapons by kind, each with its power, a Try on button, and slots for the ones owned. The Arc Cutter shows its price and the level it waits for.
- **Where:** Armourer Voss, Brasswick (-49, -8).
- **Why:** Weapons unlocked by level, priced in Scrip, and tried on before they are paid for (ZONE-DESCRIPTION.md, Quests and economy).
- **Staged by:** `pn:shop`.

## Panel: the tinker

<a href="tinker-p.jpg"><img src="tinker-p.jpg" height="180" alt="Panel: the tinker, portrait 402x874"></a> <a href="tinker-l.jpg"><img src="tinker-l.jpg" height="180" alt="Panel: the tinker, landscape 874x402"></a> <a href="tinker-d.jpg"><img src="tinker-d.jpg" height="180" alt="Panel: the tinker, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Pim's Workshop: permanent upgrades, with the ones Rook can afford listed first. Each row gives the change before it is bought, for example 43.2 to 49.6 attack.
- **Where:** Pim the Tinker, Brasswick (-47, 8).
- **Why:** Upgrades, including forge tiers that improve every weapon.
- **Staged by:** `pn:tinker`.

## Panel: the tower clock's repairs

<a href="clock-repair-p.jpg"><img src="clock-repair-p.jpg" height="180" alt="Panel: the tower clock's repairs, portrait 402x874"></a> <a href="clock-repair-l.jpg"><img src="clock-repair-l.jpg" height="180" alt="Panel: the tower clock's repairs, landscape 874x402"></a> <a href="clock-repair-d.jpg"><img src="clock-repair-d.jpg" height="180" alt="Panel: the tower clock's repairs, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The last row at Pim's: the Brasswick clock, two of five parts fitted, the next one the fly governor at 9,000 scrip.
- **Where:** Pim the Tinker, Brasswick (-47, 8), or the case at the foot of the clock tower.
- **Why:** The late game's scrip has somewhere to go: five parts put the town's strike back together (src/data/economy.ts, CLOCK).
- **Staged by:** `pn:tinker` plus its own setup.

## Panel: an outpost stall

<a href="outpost-stall-p.jpg"><img src="outpost-stall-p.jpg" height="180" alt="Panel: an outpost stall, portrait 402x874"></a> <a href="outpost-stall-l.jpg"><img src="outpost-stall-l.jpg" height="180" alt="Panel: an outpost stall, landscape 874x402"></a> <a href="outpost-stall-d.jpg"><img src="outpost-stall-d.jpg" height="180" alt="Panel: an outpost stall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Tallyline's supply stall: repair kits and shock, blast and piercing bolts, each with a count to buy and a price.
- **Where:** Any field outpost's stall.
- **Why:** Kits and bolts in the field, under the stall's own name.
- **Staged by:** `pn:shop-outpost`.

## Panel: the contract board

<a href="contract-board-p.jpg"><img src="contract-board-p.jpg" height="180" alt="Panel: the contract board, portrait 402x874"></a> <a href="contract-board-l.jpg"><img src="contract-board-l.jpg" height="180" alt="Panel: the contract board, landscape 874x402"></a> <a href="contract-board-d.jpg"><img src="contract-board-d.jpg" height="180" alt="Panel: the contract board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Contract Board on its Bounties tab: jobs by camp and by manner, such as ranged kills or staggers, with a bar and the pay. The field record is below on a desktop.
- **Where:** Brasswick plaza (-11, -12).
- **Why:** Kill contracts for each kind, elite and the boss (ZONE-DESCRIPTION.md).
- **Staged by:** `pn:board`.

## Panel: the trophy wall

<a href="trophies-p.jpg"><img src="trophies-p.jpg" height="180" alt="Panel: the trophy wall, portrait 402x874"></a> <a href="trophies-l.jpg"><img src="trophies-l.jpg" height="180" alt="Panel: the trophy wall, landscape 874x402"></a> <a href="trophies-d.jpg"><img src="trophies-d.jpg" height="180" alt="Panel: the trophy wall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Trophy Wall before the first trophy: a tile for each robot kind, elite and boss, with where it lives and how many to break.
- **Where:** Brasswick plaza (-11, 12).
- **Why:** A trophy and a joke title the first time each contract is paid.
- **Staged by:** `pn:trophies`.

## A conversation

<a href="conversation-p.jpg"><img src="conversation-p.jpg" height="180" alt="A conversation, portrait 402x874"></a> <a href="conversation-l.jpg"><img src="conversation-l.jpg" height="180" alt="A conversation, landscape 874x402"></a> <a href="conversation-d.jpg"><img src="conversation-d.jpg" height="180" alt="A conversation, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Yardmaster Odell up close, with one line and the replies: a new job, the one in progress, Leave. The replies are at the right on a wide screen and below on an upright phone.
- **Where:** Yardmaster Odell, Brasswick (-36, 4).
- **Why:** Speaker, line and choices over the scene, the camera on the speaker (docs/HUD.md, Conversations).
- **Staged by:** `pn:dialogue`.

## A job offered

<a href="conversation-offer-p.jpg"><img src="conversation-offer-p.jpg" height="180" alt="A job offered, portrait 402x874"></a> <a href="conversation-offer-l.jpg"><img src="conversation-offer-l.jpg" height="180" alt="A job offered, landscape 874x402"></a> <a href="conversation-offer-d.jpg"><img src="conversation-offer-d.jpg" height="180" alt="A job offered, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The end of an offer: the card for The Grand Tour with its six stops, its pay, and Accept or Not now.
- **Where:** A quest giver's last beat.
- **Why:** Terms and reward shown before accepting.
- **Staged by:** `pn:dialogue-offer` plus its own setup.

## Level up

<a href="level-up-p.jpg"><img src="level-up-p.jpg" height="180" alt="Level up, portrait 402x874"></a> <a href="level-up-l.jpg"><img src="level-up-l.jpg" height="180" alt="Level up, landscape 874x402"></a> <a href="level-up-d.jpg"><img src="level-up-d.jpg" height="180" alt="Level up, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Level 5: a line at the top, health and energy restored, while Rook raises a fist. Nothing stops.
- **Where:** Any level gained.
- **Why:** A short moment, then out of the way.
- **Staged by:** `pn:level-up`.

## Down

<a href="death-p.jpg"><img src="death-p.jpg" height="180" alt="Down, portrait 402x874"></a> <a href="death-l.jpg"><img src="death-l.jpg" height="180" alt="Down, landscape 874x402"></a> <a href="death-d.jpg"><img src="death-d.jpg" height="180" alt="Down, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Down: the colour drains, and the line says what is kept, gear and scrip, and that Rook returns at full health.
- **Where:** Health to zero.
- **Why:** The fall and the way back: respawn at the nearest unlocked post.
- **Staged by:** `pn:death`.

## The title screen

<a href="title-p.jpg"><img src="title-p.jpg" height="180" alt="The title screen, portrait 402x874"></a> <a href="title-l.jpg"><img src="title-l.jpg" height="180" alt="The title screen, landscape 874x402"></a> <a href="title-d.jpg"><img src="title-d.jpg" height="180" alt="The title screen, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title, Cratefall: Last Shift, over the live town at first light. One button starts the game and says what for: report to Odell, find the missing freight.
- **Where:** Load the game without ?dev.
- **Why:** The title sits over the live town scene (golden frame 1).
- **Staged by:** `pn:title`.

## The Overtime choice

<a href="overtime-choice-p.jpg"><img src="overtime-choice-p.jpg" height="180" alt="The Overtime choice, portrait 402x874"></a> <a href="overtime-choice-l.jpg"><img src="overtime-choice-l.jpg" height="180" alt="The Overtime choice, landscape 874x402"></a> <a href="overtime-choice-d.jpg"><img src="overtime-choice-d.jpg" height="180" alt="The Overtime choice, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The choice at the Training Vault's door: Start Overtime under this run's rule, with its three medal times and the best so far, or a normal run, or not now.
- **Where:** The vault or arena door once the main story is finished.
- **Why:** After hours: this run's rule and the medal row (docs/AAA-PLAN.md, After hours).
- **Staged by:** `pn:choice-overtime`.
