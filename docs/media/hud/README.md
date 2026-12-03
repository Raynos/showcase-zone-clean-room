# The HUD

The HUD in its contexts and every panel. Each panel and context is shown in portrait, landscape and desktop. The quick wheel and left-handed controls are touch-only and have two takes. The design and its rules are in `docs/HUD.md` (built from the study in `docs/HUD-STUDY.md`); the staging is borrowed from the HUD matrix (`tools/hud-matrix/states.js`, `tools/hud-matrix/panels.js`), so these frames match what `tools/hud-matrix.sh` checks.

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
- [Panel: weapons compared](#panel-weapons-compared)
- [Panel: character](#panel-character)
- [Panel: loadout](#panel-loadout)
- [Panel: perks](#panel-perks)
- [Panel: quests](#panel-quests)
- [Panel: fast travel over the map](#panel-fast-travel-over-the-map)
- [Panel: the Tally Book](#panel-the-tally-book)
- [Panel: Tally Book sets](#panel-tally-book-sets)
- [Panel: settings](#panel-settings)
- [Panel: comfort settings](#panel-comfort-settings)
- [Panel: the armourer](#panel-the-armourer)
- [Panel: the tinker](#panel-the-tinker)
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

- **What:** In Brasswick, the player’s bars and tracked quest sit opposite the minimap. The brass waypoint remains visible over the plaza while the contextual controls leave room for the town.
- **Where:** Brasswick plaza, level 3, first quest tracked, a Talk prompt up.
- **Why:** Out of a fight the HUD is nearly empty: health, the quest line, minimap, menu glyph, and the thumb cluster at rest (docs/HUD.md, Principles 5-7).
- **Staged by:** `hm:town-idle` in `tools/media/shots.js`.

## Fighting

<a href="fighting-p.jpg"><img src="fighting-p.jpg" height="180" alt="Fighting, portrait 402x874"></a> <a href="fighting-l.jpg"><img src="fighting-l.jpg" height="180" alt="Fighting, landscape 874x402"></a> <a href="fighting-d.jpg"><img src="fighting-d.jpg" height="180" alt="Fighting, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Broken Crate Mite with damage numbers flying, the target frame and its stagger bar at the top, and the action cluster in the corner. Portrait, landscape and desktop share the layout, scaled to the safe area; on desktop the buttons become a key-hinted bar along the bottom.
- **Where:** Crate Fields (40, 6), level 6, a Crate Mite targeted, a skill just used.
- **Why:** In a fight the quest line goes, the target frame with its stagger meter comes, and only the moves a thumb needs are drawn (docs/HUD.md, Layouts).
- **Staged by:** `hm:fight-target` in `tools/media/shots.js`.

## A boss on a clock

<a href="boss-clock-p.jpg"><img src="boss-clock-p.jpg" height="180" alt="A boss on a clock, portrait 402x874"></a> <a href="boss-clock-l.jpg"><img src="boss-clock-l.jpg" height="180" alt="A boss on a clock, landscape 874x402"></a> <a href="boss-clock-d.jpg"><img src="boss-clock-d.jpg" height="180" alt="A boss on a clock, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Foreman Unit 7 advances while its Deadline bar counts down. The mechanic’s timer and the instruction to break it before the whistle sit under the boss health bar.
- **Where:** Foreman Unit 7 staged in the Crate Fields, with its deadline running.
- **Why:** Elites and bosses put their phase, state chip and the answer under the boss bar, so the mechanic reads with the sound off (docs/HUD.md, Elites and bosses on the frame).
- **Staged by:** `hm:boss-clock` plus its own setup in `tools/media/shots.js`.

## A gate elite in its shell

<a href="elite-shield-p.jpg"><img src="elite-shield-p.jpg" height="180" alt="A gate elite in its shell, portrait 402x874"></a> <a href="elite-shield-l.jpg"><img src="elite-shield-l.jpg" height="180" alt="A gate elite in its shell, landscape 874x402"></a> <a href="elite-shield-d.jpg"><img src="elite-shield-d.jpg" height="180" alt="A gate elite in its shell, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Gatecrasher’s shield facets protect its timber shell while its larvae are alive. The Shelled state and larva count appear under the target bar with the instruction to sweep them.
- **Where:** Gatecrasher staged in the Crate Fields with its larvae out.
- **Why:** The state chip and a one-line answer sit under the target frame; the elite's introduction runs in the notice lane (docs/HUD.md).
- **Staged by:** `hm:elite-shield` in `tools/media/shots.js`.

## Shooter stance, from the hip

<a href="shooter-hip-p.jpg"><img src="shooter-hip-p.jpg" height="180" alt="Shooter stance, from the hip, portrait 402x874"></a> <a href="shooter-hip-l.jpg"><img src="shooter-hip-l.jpg" height="180" alt="Shooter stance, from the hip, landscape 874x402"></a> <a href="shooter-hip-d.jpg"><img src="shooter-hip-d.jpg" height="180" alt="Shooter stance, from the hip, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Rivet Rifle from the hip at a Pallet Jack, in first person as every ranged weapon now is: a small crosshair and the round count (5/5), fire in the attack seat with aim (a white reticle) and the skills around it.
- **Where:** Rifle in hand in the Crate Fields, robots ahead.
- **Why:** A ranged weapon swaps the cluster: fire takes attack's seat, aim the inner arc, reload beside fire (docs/HUD.md, Shooter stance; docs/COMBAT.md, Shooter stance).
- **Staged by:** `hm:shooter-rifle` plus its own setup in `tools/media/shots.js`.

## Shooter stance, aimed down sights

<a href="shooter-aimed-p.jpg"><img src="shooter-aimed-p.jpg" height="180" alt="Shooter stance, aimed down sights, portrait 402x874"></a> <a href="shooter-aimed-l.jpg"><img src="shooter-aimed-l.jpg" height="180" alt="Shooter stance, aimed down sights, landscape 874x402"></a> <a href="shooter-aimed-d.jpg"><img src="shooter-aimed-d.jpg" height="180" alt="Shooter stance, aimed down sights, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Rivet Rifle scope frames the dock crawler’s eye and lifting forks. The target bar sits above the scope. The touch layouts keep the fire, aim and reload controls within reach.
- **Where:** Pallet Docks. Equip a Rivet Rifle, fire two rounds and aim down sights.
- **Why:** Aiming down sights always goes to first person, from either view (owner's ruling, docs/AAA-PLAN.md section 2).

## First person, sword drawn

<a href="first-person-p.jpg"><img src="first-person-p.jpg" height="180" alt="First person, sword drawn, portrait 402x874"></a> <a href="first-person-l.jpg"><img src="first-person-l.jpg" height="180" alt="First person, sword drawn, landscape 874x402"></a> <a href="first-person-d.jpg"><img src="first-person-d.jpg" height="180" alt="First person, sword drawn, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person with a sword in the Crate Fields: the blade crosses the lower half of the frame toward a Pallet Jack, and the HUD does not change. The sword is the only part of the hero you see.
- **Where:** Crate Fields (52, -16), a Pallet Jack ahead. Settings, Camera, View, or the V key.
- **Why:** The whole game plays in first person too: the hero's own body, hands and weapon in view (docs/FIRST-PERSON.md).

## Riding

<a href="mounted-p.jpg"><img src="mounted-p.jpg" height="180" alt="Riding, portrait 402x874"></a> <a href="mounted-l.jpg"><img src="mounted-l.jpg" height="180" alt="Riding, landscape 874x402"></a> <a href="mounted-d.jpg"><img src="mounted-d.jpg" height="180" alt="Riding, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** On the horse on the riding course: the action cluster collapses to stick, dismount and jump; the lap timer and the ring count sit under the bars.
- **Where:** On the loaner horse at the riding course (-125, 82), lap timer running.
- **Why:** Riding is its own HUD context: no fight buttons, a dismount, the sprint (docs/HUD.md, Principle 6).
- **Staged by:** `golden:riding-course` in `tools/media/shots.js`.

## The quick wheel

<a href="quick-wheel-p.jpg"><img src="quick-wheel-p.jpg" height="180" alt="The quick wheel, portrait 402x874"></a> <a href="quick-wheel-l.jpg"><img src="quick-wheel-l.jpg" height="180" alt="The quick wheel, landscape 874x402"></a>

(portrait 402x874; landscape 874x402. Single view: The quick wheel is a touch control, opened from the weapon chip; a desktop has hotbar keys and the micro menu instead (docs/HUD.md).)

- **What:** The quick wheel opened from the cluster: the second weapon (Trainer Bow), Holster, Heal kit, Emote, Chat and First person as labelled round buttons on an arc. The actions that are not needed every second live here, not on the screen.
- **Where:** Long-press the weapon chip.
- **Why:** Rare actions live in one wheel: kit, mount, emote, chat, the view toggle (docs/HUD.md, Principle 5).
- **Staged by:** `hm:wheel-open` in `tools/media/shots.js`.

## The menu tray

<a href="menu-tray-p.jpg"><img src="menu-tray-p.jpg" height="180" alt="The menu tray, portrait 402x874"></a> <a href="menu-tray-l.jpg"><img src="menu-tray-l.jpg" height="180" alt="The menu tray, landscape 874x402"></a> <a href="menu-tray-d.jpg"><img src="menu-tray-d.jpg" height="180" alt="The menu tray, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The menu tray from the top right: Pack, Quests, Map, Character, Tally and Settings, with the time, the place, the scrip and the level and XP. On desktop the frame shows no tray: the same buttons sit at the right end of the bottom bar with their keys.
- **Where:** Tap the menu glyph (top right on a phone; the micro menu on a desktop).
- **Why:** Five panels behind one glyph instead of five buttons on screen (docs/HUD.md, Panels).
- **Staged by:** `hm:tray-open` in `tools/media/shots.js`.

## The cluster at its peak

<a href="peak-cluster-p.jpg"><img src="peak-cluster-p.jpg" height="180" alt="The cluster at its peak, portrait 402x874"></a> <a href="peak-cluster-l.jpg"><img src="peak-cluster-l.jpg" height="180" alt="The cluster at its peak, landscape 874x402"></a> <a href="peak-cluster-d.jpg"><img src="peak-cluster-d.jpg" height="180" alt="The cluster at its peak, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A fight with every button lit: skills, dash, the Overdrive button glowing gold because the meter is full, a Crate Mite inside its red attack ring.
- **Where:** Level 12 melee, hurt with kits left and Overdrive full.
- **Why:** The action budget's worst case: seven buttons, Overdrive on its own seat with a gold pulse (docs/HUD.md, Principle 1).
- **Staged by:** `hm:hurt-overdrive` in `tools/media/shots.js`.

## Level 1: what is locked is not drawn

<a href="level-1-p.jpg"><img src="level-1-p.jpg" height="180" alt="Level 1: what is locked is not drawn, portrait 402x874"></a> <a href="level-1-l.jpg"><img src="level-1-l.jpg" height="180" alt="Level 1: what is locked is not drawn, landscape 874x402"></a> <a href="level-1-d.jpg"><img src="level-1-d.jpg" height="180" alt="Level 1: what is locked is not drawn, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A level 1 player at the Great Stack: no skill buttons, no Overdrive, no dash, because nothing locked is drawn. The cluster grows as the player levels.
- **Where:** A fresh level 1 hero in the Crate Fields.
- **Why:** No padlocks: the third skill and Overdrive take no space until they open (docs/HUD.md, Principle 4).
- **Staged by:** `hm:level1-locked` in `tools/media/shots.js`.

## A busy fight

<a href="busy-fight-p.jpg"><img src="busy-fight-p.jpg" height="180" alt="A busy fight, portrait 402x874"></a> <a href="busy-fight-l.jpg"><img src="busy-fight-l.jpg" height="180" alt="A busy fight, landscape 874x402"></a> <a href="busy-fight-d.jpg"><img src="busy-fight-d.jpg" height="180" alt="A busy fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Crate Mite and a Pallet Jack at once, the LEVEL 3 banner ('Health and energy restored') over the fight. The banner sits high so it does not cover the robots.
- **Where:** Toasts, a level, a zone name, a streak and a tip raised at once.
- **Why:** The notice lane shows one thing at a time and the feed two, so a busy moment never stacks text over the fight (src/ui/notices.ts).
- **Staged by:** `hm:busy-fight` in `tools/media/shots.js`.

## Left-handed

<a href="lefty-p.jpg"><img src="lefty-p.jpg" height="180" alt="Left-handed, portrait 402x874"></a> <a href="lefty-l.jpg"><img src="lefty-l.jpg" height="180" alt="Left-handed, landscape 874x402"></a>

(portrait 402x874; landscape 874x402. Single view: Left-handed controls are a touch setting (Settings, Touch): a desktop has keys and a mouse, with no stick or thumb cluster to mirror.)

- **What:** The left-handed layout in landscape: the action cluster on the left, the stick on the right, the minimap moved to match; a Crate Mite in its red ring.
- **Where:** Settings, Controls, Left-handed.
- **Why:** Every slot mirrors; the stick and the cluster trade corners (docs/HUD.md, Left-handed).
- **Staged by:** `hm:lefty-fight` in `tools/media/shots.js`.

## Panel: the pack

<a href="bag-p.jpg"><img src="bag-p.jpg" height="180" alt="Panel: the pack, portrait 402x874"></a> <a href="bag-l.jpg"><img src="bag-l.jpg" height="180" alt="Panel: the pack, landscape 874x402"></a> <a href="bag-d.jpg"><img src="bag-d.jpg" height="180" alt="Panel: the pack, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The pack on the items tab: 8 of 16 slots, the Repair Kit selected with its uses, sale price and Use and Sell buttons. Portrait is a bottom sheet, landscape a side panel, desktop a window.
- **Where:** Menu tray, Pack (I on a desktop).
- **Why:** One frame for every screen: a bottom sheet on an upright phone, a window on its side and on a desktop (docs/HUD.md, Panels).
- **Staged by:** `pn:bag-items` in `tools/media/shots.js`.

## Panel: weapons compared

<a href="bag-gear-p.jpg"><img src="bag-gear-p.jpg" height="180" alt="Panel: weapons compared, portrait 402x874"></a> <a href="bag-gear-l.jpg"><img src="bag-gear-l.jpg" height="180" alt="Panel: weapons compared, landscape 874x402"></a> <a href="bag-gear-d.jpg"><img src="bag-gear-d.jpg" height="180" alt="Panel: weapons compared, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The pack's gear tab: five weapons in a row, the Rebar Pike selected and compared with the Bandsaw Saber in hand (-10 power), with Equip slot 1 and Equip slot 2.
- **Where:** Pack, a weapon selected.
- **Why:** A weapon is compared against the one in hand before it is equipped.
- **Staged by:** `pn:bag-gear` in `tools/media/shots.js`.

## Panel: character

<a href="character-p.jpg"><img src="character-p.jpg" height="180" alt="Panel: character, portrait 402x874"></a> <a href="character-l.jpg"><img src="character-l.jpg" height="180" alt="Panel: character, landscape 874x402"></a> <a href="character-d.jpg"><img src="character-d.jpg" height="180" alt="Panel: character, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The character overview: Rook, level 12, the weapons in hand and in slot 2, kits, and the attribute list with where each number comes from (health from level and plate, attack from the weapon and level).
- **Where:** Menu tray, Character (P on a desktop).
- **Why:** The hero, stats and records.
- **Staged by:** `pn:char-overview` in `tools/media/shots.js`.

## Panel: loadout

<a href="loadout-p.jpg"><img src="loadout-p.jpg" height="180" alt="Panel: loadout, portrait 402x874"></a> <a href="loadout-l.jpg"><img src="loadout-l.jpg" height="180" alt="Panel: loadout, landscape 874x402"></a> <a href="loadout-d.jpg"><img src="loadout-d.jpg" height="180" alt="Panel: loadout, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The loadout tab for the Bandsaw Saber: five skills with cost and cooldown, each put on button 1, 2 or 3; Bladestorm shown as the Overdrive.
- **Where:** Character, Loadout.
- **Why:** Two weapons and three skill slots each; skill names live here, not on the buttons (docs/HUD.md, Principle 3).
- **Staged by:** `pn:char-loadout` in `tools/media/shots.js`.

## Panel: perks

<a href="perks-p.jpg"><img src="perks-p.jpg" height="180" alt="Panel: perks, portrait 402x874"></a> <a href="perks-l.jpg"><img src="perks-l.jpg" height="180" alt="Panel: perks, landscape 874x402"></a> <a href="perks-d.jpg"><img src="perks-d.jpg" height="180" alt="Panel: perks, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The perks tab: 11 points to spend, the Vanguard tree (Breakpoint, Shoulder Check, Riposte, Iron Stance, Second Wind, Last Stand) with Learn buttons and the point cost of the locked rows.
- **Where:** Character, Perks.
- **Why:** Perk trees with points from levels, Field Training and the Tally Book (docs/AAA-PLAN.md, Perk points).
- **Staged by:** `pn:char-perks` in `tools/media/shots.js`.

## Panel: quests

<a href="quests-p.jpg"><img src="quests-p.jpg" height="180" alt="Panel: quests, portrait 402x874"></a> <a href="quests-l.jpg"><img src="quests-l.jpg" height="180" alt="Panel: quests, landscape 874x402"></a> <a href="quests-d.jpg"><img src="quests-d.jpg" height="180" alt="Panel: quests, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The quest log: First Day on the Yard tracked, its step (Crate Mites broken 0/5), the reward (XP, scrip, two repair kits) and Tracking, Map and Abandon.
- **Where:** Menu tray, Quests (L on a desktop).
- **Why:** Active quests, one tracked; the tracked one drives the waypoint.
- **Staged by:** `pn:quests-active` in `tools/media/shots.js`.

## Panel: fast travel over the map

<a href="map-travel-p.jpg"><img src="map-travel-p.jpg" height="180" alt="Panel: fast travel over the map, portrait 402x874"></a> <a href="map-travel-l.jpg"><img src="map-travel-l.jpg" height="180" alt="Panel: fast travel over the map, landscape 874x402"></a> <a href="map-travel-d.jpg"><img src="map-travel-d.jpg" height="180" alt="Panel: fast travel over the map, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The map with the signal posts listed for travel: Brasswick, Tallyline Post, Berth Nine and Cinder Gate lit with a Travel button, the posts not yet reached shown as Unknown.
- **Where:** Map, Travel; or a signal post terminal.
- **Why:** Signal posts unlock on approach; four lit, three unknown here (docs/AAA-PLAN.md, Fast travel).
- **Staged by:** `pn:map-travel` in `tools/media/shots.js`.

## Panel: the Tally Book

<a href="tally-book-p.jpg"><img src="tally-book-p.jpg" height="180" alt="Panel: the Tally Book, portrait 402x874"></a> <a href="tally-book-l.jpg"><img src="tally-book-l.jpg" height="180" alt="Panel: the Tally Book, landscape 874x402"></a> <a href="tally-book-d.jpg"><img src="tally-book-d.jpg" height="180" alt="Panel: the Tally Book, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book on its finds tab: 62 of 154 entered (40%), counts per kind (cogs, vistas, caches, secrets, posts, elites, rares, medals, trophies, arms, shifts, places) and the vista list for Brasswick and the west.
- **Where:** Menu tray, Tally.
- **Why:** One log of 154 finds across twelve kinds (the plan named 155), with a clue for each missing entry (docs/AAA-PLAN.md, Collections).
- **Staged by:** `pn:tally-finds` in `tools/media/shots.js`.

## Panel: Tally Book sets

<a href="tally-sets-p.jpg"><img src="tally-sets-p.jpg" height="180" alt="Panel: Tally Book sets, portrait 402x874"></a> <a href="tally-sets-l.jpg"><img src="tally-sets-l.jpg" height="180" alt="Panel: Tally Book sets, landscape 874x402"></a> <a href="tally-sets-d.jpg"><img src="tally-sets-d.jpg" height="180" alt="Panel: Tally Book sets, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tally Book's sets: 3 of 18 paid, bars for 'Every cog in the yard', 'Every elite and boss', 'Every vista', 'A medal on every course', each with its title, perk point and scrip reward.
- **Where:** Tally, Sets.
- **Why:** 18 sets pay scrip, items, titles, perk points; never XP.
- **Staged by:** `pn:tally-sets` in `tools/media/shots.js`.

## Panel: settings

<a href="settings-p.jpg"><img src="settings-p.jpg" height="180" alt="Panel: settings, portrait 402x874"></a> <a href="settings-l.jpg"><img src="settings-l.jpg" height="180" alt="Panel: settings, landscape 874x402"></a> <a href="settings-d.jpg"><img src="settings-d.jpg" height="180" alt="Panel: settings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Settings on its first tab (Touch on a phone: left-handed controls and vibration; Keys on a desktop), the ranged layout (Orbit, a phone's default, or Classic, a desktop's) and a How to Play list (move, look, attack, skills, Overdrive, roll and jump, target).
- **Where:** Menu tray, Settings.
- **Why:** Controls first; camera, aiming, display, sound, comfort and game follow.
- **Staged by:** `pn:settings` in `tools/media/shots.js`.

## Panel: comfort settings

<a href="settings-comfort-p.jpg"><img src="settings-comfort-p.jpg" height="180" alt="Panel: comfort settings, portrait 402x874"></a> <a href="settings-comfort-l.jpg"><img src="settings-comfort-l.jpg" height="180" alt="Panel: comfort settings, landscape 874x402"></a> <a href="settings-comfort-d.jpg"><img src="settings-comfort-d.jpg" height="180" alt="Panel: comfort settings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Comfort tab: reduce motion, screen shake, head bob and its amount, and flash strength. Each slider says what it changes.
- **Where:** Settings, Comfort.
- **Why:** Motion, shake, head bob and flashes, for first person especially (docs/FIRST-PERSON.md, Comfort settings).
- **Staged by:** `pn:settings-comfort` in `tools/media/shots.js`.

## Panel: the armourer

<a href="shop-p.jpg"><img src="shop-p.jpg" height="180" alt="Panel: the armourer, portrait 402x874"></a> <a href="shop-l.jpg"><img src="shop-l.jpg" height="180" alt="Panel: the armourer, landscape 874x402"></a> <a href="shop-d.jpg"><img src="shop-d.jpg" height="180" alt="Panel: the armourer, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The armourer's weapons tab: Shop Blade and Bandsaw Saber owned with slot buttons, Arc Cutter locked until level 15, Rebar Pike, and a Jackhammer Lance for 1,400 scrip.
- **Where:** Armourer Voss, Brasswick (-49, -8).
- **Why:** Weapons unlocked by level, priced in Scrip (ZONE-DESCRIPTION.md, Quests and economy).
- **Staged by:** `pn:shop` in `tools/media/shots.js`.

## Panel: the tinker

<a href="tinker-p.jpg"><img src="tinker-p.jpg" height="180" alt="Panel: the tinker, portrait 402x874"></a> <a href="tinker-l.jpg"><img src="tinker-l.jpg" height="180" alt="Panel: the tinker, landscape 874x402"></a> <a href="tinker-d.jpg"><img src="tinker-d.jpg" height="180" alt="Panel: the tinker, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Pim's workshop: permanent upgrades (Forge Tier, Plate Lining, Energy Cell, Crit Lens, Servo Boots), each with its tier, its effect, the parts it needs and its price.
- **Where:** Pim the Tinker, Brasswick (-47, 8).
- **Why:** Upgrades, including forge tiers that improve every weapon.
- **Staged by:** `pn:tinker` in `tools/media/shots.js`.

## Panel: an outpost stall

<a href="outpost-stall-p.jpg"><img src="outpost-stall-p.jpg" height="180" alt="Panel: an outpost stall, portrait 402x874"></a> <a href="outpost-stall-l.jpg"><img src="outpost-stall-l.jpg" height="180" alt="Panel: an outpost stall, landscape 874x402"></a> <a href="outpost-stall-d.jpg"><img src="outpost-stall-d.jpg" height="180" alt="Panel: an outpost stall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Tallyline Post's supply stall: repair kits and crossbow bolt types (shock, blast, piercing) with prices; the hint explains how to cycle bolts in a fight.
- **Where:** Any field outpost's stall.
- **Why:** Kits and bolts in the field, under the stall's own name.
- **Staged by:** `pn:shop-outpost` in `tools/media/shots.js`.

## Panel: the contract board

<a href="contract-board-p.jpg"><img src="contract-board-p.jpg" height="180" alt="Panel: the contract board, portrait 402x874"></a> <a href="contract-board-l.jpg"><img src="contract-board-l.jpg" height="180" alt="Panel: the contract board, landscape 874x402"></a> <a href="contract-board-d.jpg"><img src="contract-board-d.jpg" height="180" alt="Panel: the contract board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The contract board: three kill contracts (drop 8 robots with a ranged weapon, scrap 12 Welder Units, break 16 robots in the Slagworks) with XP and scrip, and the field record below.
- **Where:** Brasswick plaza (-11, -12).
- **Why:** Kill contracts for each kind, elite and the boss (ZONE-DESCRIPTION.md).
- **Staged by:** `pn:board` in `tools/media/shots.js`.

## Panel: the trophy wall

<a href="trophies-p.jpg"><img src="trophies-p.jpg" height="180" alt="Panel: the trophy wall, portrait 402x874"></a> <a href="trophies-l.jpg"><img src="trophies-l.jpg" height="180" alt="Panel: the trophy wall, landscape 874x402"></a> <a href="trophies-d.jpg"><img src="trophies-d.jpg" height="180" alt="Panel: the trophy wall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The trophy wall: 0 of 19, one tile per robot kind and elite with its band and a count to break; elites not yet broken are greyed.
- **Where:** Brasswick plaza (-11, 12).
- **Why:** A trophy and a joke title the first time each contract is paid.
- **Staged by:** `pn:trophies` in `tools/media/shots.js`.

## A conversation

<a href="conversation-p.jpg"><img src="conversation-p.jpg" height="180" alt="A conversation, portrait 402x874"></a> <a href="conversation-l.jpg"><img src="conversation-l.jpg" height="180" alt="A conversation, landscape 874x402"></a> <a href="conversation-d.jpg"><img src="conversation-d.jpg" height="180" alt="A conversation, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Yardmaster Odell in close-up with his line ('Good timing. I have a job with your name on it.') and the reply list: the new job, the quest in progress, Leave. In landscape and on desktop the replies move to the right.
- **Where:** Yardmaster Odell, Brasswick (-36, 4).
- **Why:** Speaker, line and choices over the scene, the camera on the speaker (docs/HUD.md, Conversations).
- **Staged by:** `pn:dialogue` in `tools/media/shots.js`.

## A job offered

<a href="conversation-offer-p.jpg"><img src="conversation-offer-p.jpg" height="180" alt="A job offered, portrait 402x874"></a> <a href="conversation-offer-l.jpg"><img src="conversation-offer-l.jpg" height="180" alt="A job offered, landscape 874x402"></a> <a href="conversation-offer-d.jpg"><img src="conversation-offer-d.jpg" height="180" alt="A job offered, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A job offered: Odell's line, then the card for The Grand Tour (level 1) with its steps (physics yard, climb yard, movers run, hoverboard park, grapple course, the Rock lookout) and reward, Accept and Not now.
- **Where:** A quest giver's last beat.
- **Why:** Terms and reward shown before accepting.
- **Staged by:** `pn:dialogue-offer` in `tools/media/shots.js`.

## Level up

<a href="level-up-p.jpg"><img src="level-up-p.jpg" height="180" alt="Level up, portrait 402x874"></a> <a href="level-up-l.jpg"><img src="level-up-l.jpg" height="180" alt="Level up, landscape 874x402"></a> <a href="level-up-d.jpg"><img src="level-up-d.jpg" height="180" alt="Level up, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** LEVEL 5 over the field: 'Health and energy restored'. Big and brief, then gone.
- **Where:** Any level gained.
- **Why:** A short moment, then out of the way.
- **Staged by:** `pn:level-up` in `tools/media/shots.js`.

## Down

<a href="death-p.jpg"><img src="death-p.jpg" height="180" alt="Down, portrait 402x874"></a> <a href="death-l.jpg"><img src="death-l.jpg" height="180" alt="Down, landscape 874x402"></a> <a href="death-d.jpg"><img src="death-d.jpg" height="180" alt="Down, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Down: the world drains to grey, 'Systems down, returning to safety, nothing is lost'. A soft failure for a single-player zone.
- **Where:** Health to zero.
- **Why:** The fall and the way back: respawn at the nearest unlocked post.
- **Staged by:** `pn:death` in `tools/media/shots.js`.

## The title screen

<a href="title-p.jpg"><img src="title-p.jpg" height="180" alt="The title screen, portrait 402x874"></a> <a href="title-l.jpg"><img src="title-l.jpg" height="180" alt="The title screen, landscape 874x402"></a> <a href="title-d.jpg"><img src="title-d.jpg" height="180" alt="The title screen, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Cratefall: Highland Foundry opens over the live town. Enter Brasswick starts a new game at the east gate with Yardmaster Odell. Settings and the view toggle sit below it.
- **Where:** Load the game without ?dev.
- **Why:** The title sits over the live town scene (golden frame 1).
- **Staged by:** `pn:title` in `tools/media/shots.js`.

## The Overtime choice

<a href="overtime-choice-p.jpg"><img src="overtime-choice-p.jpg" height="180" alt="The Overtime choice, portrait 402x874"></a> <a href="overtime-choice-l.jpg"><img src="overtime-choice-l.jpg" height="180" alt="The Overtime choice, landscape 874x402"></a> <a href="overtime-choice-d.jpg"><img src="overtime-choice-d.jpg" height="180" alt="The Overtime choice, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Training Vault's door choice: Start Overtime under this run's rule (Double Time: signature moves come twice as often), with its gold, silver and bronze times and the best so far, or a Normal Run, or Not now.
- **Where:** The vault or arena door after the first Titan kill.
- **Why:** After hours: this run's rule and the medal row (docs/AAA-PLAN.md, After hours).
- **Staged by:** `pn:choice-overtime` in `tools/media/shots.js`.
