# Combat

Weapons, skills, Overdrive, stagger and Broken, finishers, statuses, telegraphs, the robots and the bosses. The design contract with every number is `docs/COMBAT.md`. Each elite's signature mechanic and its tell, state by state, is in the tell sheets under `elites/`. Frames are staged with the hero made invulnerable and the camera held, so they show the move, not a real fight's chaos; the clips show it moving. These frames were shot before the library moved to three views and are kept as shot, in portrait (402x874); a re-shoot takes each in portrait, landscape and desktop.

Re-shoot: `node tools/media/shoot.mjs combat/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Sword: the third light of the string](#sword-the-third-light-of-the-string)
- [Sword: a charged heavy](#sword-a-charged-heavy)
- [Spear: long reach](#spear-long-reach)
- [Bow: full draw](#bow-full-draw)
- [Crossbow: a burst](#crossbow-a-burst)
- [Rifle: a piercing round](#rifle-a-piercing-round)
- [Sword skill: Arc Wave](#sword-skill-arc-wave)
- [Sword skill: Whirlwind](#sword-skill-whirlwind)
- [Spear skill: Javelin](#spear-skill-javelin)
- [Bow skill: Arrow Rain](#bow-skill-arrow-rain)
- [Rifle skill: Concussion Round](#rifle-skill-concussion-round)
- [Overdrive: Bladestorm (sword)](#overdrive-bladestorm-sword)
- [Overdrive: Meteor Drive (spear)](#overdrive-meteor-drive-spear)
- [Stagger full: Broken](#stagger-full-broken)
- [A finisher](#a-finisher)
- [Status: Shock chaining in rain](#status-shock-chaining-in-rain)
- [Status: Jam](#status-jam)
- [A telegraph: red means leave](#a-telegraph-red-means-leave)
- [Crate Mite (band 1, L1-3)](#crate-mite-band-1-l1-3)
- [Pallet Jack (band 2, L4-6)](#pallet-jack-band-2-l4-6)
- [Plumb Drone (band 3, L7-9)](#plumb-drone-band-3-l7-9)
- [Welder Unit (band 4, L10-12)](#welder-unit-band-4-l10-12)
- [Riveter (band 5, L13-15)](#riveter-band-5-l13-15)
- [Arc Sentry (band 6, L16-18)](#arc-sentry-band-6-l16-18)
- [A night-shift variant](#a-night-shift-variant)
- [A rare: Pallet Royale](#a-rare-pallet-royale)
- [The Crate Titan](#the-crate-titan)

Tell sheets for each elite and boss mechanic: [elites/README.md](elites/README.md).

## Sword: the third light of the string

<a href="sword-string.jpg"><img src="sword-string.jpg" height="180" alt="Sword: the third light of the string, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The third light swing of the Bandsaw Saber string: a bright arc around the hero, two Pallet Jacks and a mite taking hits, damage numbers over them.
- **Where:** Crate Fields (52, -16), a Pallet Jack; level 3, Shop Blade.
- **Why:** Three-hit string, the third the heaviest (1.8x); hit-stop and sparks sell the weight (docs/COMBAT.md, As built).

## Sword: a charged heavy

<a href="sword-heavy.jpg"><img src="sword-heavy.jpg" height="180" alt="Sword: a charged heavy, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** A charged heavy with the saber into a Pallet Jack: a wide gold sweep and a big number (72) over the robot.
- **Where:** As above; hold attack.
- **Why:** Hold 0.28 s to charge, two levels; real anticipation, fast strike, long recovery (docs/COMBAT.md, Player moves).

## Spear: long reach

<a href="spear-poke.jpg"><img src="spear-poke.jpg" height="180" alt="Spear: long reach, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Rebar Pike's thrust reaching a Pallet Jack at spear length, the hit flash and numbers on the robot.
- **Where:** As above, Rebar Pike, robot at 4.2 m.
- **Why:** Fast pokes, long reach, slow recovery, the best breaker (docs/COMBAT.md, Weapon identity).

## Bow: full draw

<a href="bow-draw.jpg"><img src="bow-draw.jpg" height="180" alt="Bow: full draw, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Rook holds the Trainer Bow at full draw. The aim reticle hangs over the field as a Pallet Jack closes from the right.
- **Where:** As above, Trainer Bow, robot at 10 m.
- **Why:** Charged shots and weak points; a full draw staggers a common robot (docs/COMBAT.md).

## Crossbow: a burst

<a href="crossbow-burst.jpg"><img src="crossbow-burst.jpg" height="180" alt="Crossbow: a burst, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Bolt Driver's three-bolt burst at a Pallet Jack from over the shoulder: bolt trails and a hit number on the robot.
- **Where:** As above, Bolt Driver, robot at 7 m.
- **Why:** A press looses three bolts from a magazine of six; the first carries the chosen ammunition (docs/COMBAT.md).

## Rifle: a piercing round

<a href="rifle-shot.jpg"><img src="rifle-shot.jpg" height="180" alt="Rifle: a piercing round, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Rivet Rifle from the shooter stance at a Pallet Jack 7 m off, a hit puff and a small number on the robot, two mites behind it.
- **Where:** As above, Rivet Rifle, three robots in a line at 12 m.
- **Why:** Slow, piercing, charged: a round goes through up to three robots (docs/COMBAT.md).

## Sword skill: Arc Wave

<a href="skill-arc-wave.jpg"><img src="skill-arc-wave.jpg" height="180" alt="Sword skill: Arc Wave, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Arc Wave: a gold crescent leaving the saber and a red attack ring under the hero, a Pallet Jack hit for 36.
- **Where:** As above, level 10.
- **Why:** Four skills per weapon, three slotted; skills cost energy and cool down (docs/COMBAT.md, Skills).

## Sword skill: Whirlwind

<a href="skill-whirlwind.jpg"><img src="skill-whirlwind.jpg" height="180" alt="Sword skill: Whirlwind, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Whirlwind: the hero spinning with the saber in a gold ring, hits landing on a Pallet Jack and a mite at once.
- **Where:** As above, robots close.
- **Why:** A spinning crowd skill for camps.

## Spear skill: Javelin

<a href="skill-javelin.jpg"><img src="skill-javelin.jpg" height="180" alt="Spear skill: Javelin, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Javelin: the pike thrown at a Pallet Jack, its streak and the hit on the robot.
- **Where:** As above, Rebar Pike, robot at 9 m.
- **Why:** A thrown spear: the spear's answer to range.

## Bow skill: Arrow Rain

<a href="skill-arrow-rain.jpg"><img src="skill-arrow-rain.jpg" height="180" alt="Bow skill: Arrow Rain, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Arrow Rain: white arrow streaks falling on a mite and a Pallet Jack, a red marker on the ground where they land.
- **Where:** As above, Trainer Bow, a camp at 10 m.
- **Why:** An area skill for the bow.

## Rifle skill: Concussion Round

<a href="skill-concussion.jpg"><img src="skill-concussion.jpg" height="180" alt="Rifle skill: Concussion Round, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Rook fires at a Pallet Jack from a few paces away. The chassis fills the lower sightline and its red ram warning crosses the grass.
- **Where:** As above, Rivet Rifle.
- **Why:** A blast round that knocks a group back.

## Overdrive: Bladestorm (sword)

<a href="overdrive-bladestorm.jpg"><img src="overdrive-bladestorm.jpg" height="180" alt="Overdrive: Bladestorm (sword), portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Bladestorm, the saber's Overdrive: the BLADESTORM label over the hero, a gold slash ring, a Crate Mite and a Pallet Jack hit (27, 28), the Brasswick gate behind.
- **Where:** As above, level 12, meter full.
- **Why:** One shared meter from damage, perfect dodges and breaks; each weapon spends it on its own ultimate (docs/COMBAT.md, Overdrive).

## Overdrive: Meteor Drive (spear)

<a href="overdrive-meteor.jpg"><img src="overdrive-meteor.jpg" height="180" alt="Overdrive: Meteor Drive (spear), portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Meteor Drive, the pike's Overdrive, in its landing: the hero among a Pallet Jack and two mites. Weak: in the still the crater and the leap barely read; the clip clips/meteor-drive shows it better.
- **Where:** As above with the Rebar Pike.
- **Why:** The spear's ultimate: a leap and a crater.

## Stagger full: Broken

<a href="broken.jpg"><img src="broken.jpg" height="180" alt="Stagger full: Broken, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** A Broken shift boss: the BROKEN label and the PLATE CRACKED tag on the target frame, the robot knocked down on its side and the hero standing over it, with the cue to strike now.
- **Where:** Shift Boss Slag's gate in the Slagworks (185, -68).
- **Why:** A full stagger meter breaks a robot for 3-5 s: it cannot act, its core shows, it takes 40% more (docs/COMBAT.md, Enemy states).

## A finisher

<a href="finisher.jpg"><img src="finisher.jpg" height="180" alt="A finisher, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Rook drives the sword into the broken Shift Boss. The finisher camera closes in as the blow lights the armour and the furnace mouth behind it.
- **Where:** Open yard in the Slagworks. Approach the broken elite below a quarter health and choose Finish.
- **Why:** A 1.45 s invulnerable kill; +25 Overdrive and full energy (docs/COMBAT.md, As tuned).

## Status: Shock chaining in rain

<a href="statuses-shock-rain.jpg"><img src="statuses-shock-rain.jpg" height="180" alt="Status: Shock chaining in rain, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** A Shock Arrow in rain: rain streaks, a Pallet Jack and a drone ahead, a small spark where the arrow hit. Weak: the chain to the other robots is a thin flash and does not read at phone size.
- **Where:** Crate Fields in rain; a Shock Arrow into a camp.
- **Why:** Shock interrupts; in rain or storm it chains up to 7 m to three robots (docs/COMBAT.md, Statuses).

## Status: Jam

<a href="status-jam.jpg"><img src="status-jam.jpg" height="180" alt="Status: Jam, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** A Jam Bolt into a Pallet Jack: yellow crackle lines around the robot and the bolt's red trail, the number on the hit.
- **Where:** Crate Fields, a Jam Bolt from the Bolt Driver.
- **Why:** Jam halves speed and stretches wind-ups (docs/COMBAT.md, Statuses).

## A telegraph: red means leave

<a href="telegraph.jpg"><img src="telegraph.jpg" height="180" alt="A telegraph: red means leave, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** A Pallet Jack winding up its ram: a red line on the ground ahead of it, the hero to the side. Weak: the red shape is thin and the wind-up pose is small at this distance.
- **Where:** Crate Fields, a Pallet Jack winding up its big attack.
- **Why:** Red floor shapes mean leave; each attack has its own wind-up pose; the shortest is 0.5 s (docs/COMBAT.md, Telegraphs).

## Crate Mite (band 1, L1-3)

<a href="robot-mite.jpg"><img src="robot-mite.jpg" height="180" alt="Crate Mite (band 1, L1-3), portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Mite stands in the Crate Fields on four jointed legs. A recessed sight and an iron hood sit above its timber cargo box.
- **Where:** Crate Fields.
- **Why:** Small, quick, many: the first robot (ZONE-DESCRIPTION.md, Enemies; Blender model in public/models, built by art/build.py).

## Pallet Jack (band 2, L4-6)

<a href="robot-pallet.jpg"><img src="robot-pallet.jpg" height="180" alt="Pallet Jack (band 2, L4-6), portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Pallet Jack freight crawler rests on its tracks in the loading yard. Low lifting forks run beneath the overlapping armour of the hood.
- **Where:** Pallet Docks.
- **Why:** A forklift brawler with a ram.

## Plumb Drone (band 3, L7-9)

<a href="robot-drone.jpg"><img src="robot-drone.jpg" height="180" alt="Plumb Drone (band 3, L7-9), portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Plumb Drone hovers against the red survey bluffs. A brass wheel projects above its curved housing, with the pointed plumb bob suspended below.
- **Where:** Plumb Heights.
- **Why:** A flyer: holds off and shoots; dives that end GROUNDED give melee a way in (docs/COMBAT.md).

## Welder Unit (band 4, L10-12)

<a href="robot-welder.jpg"><img src="robot-welder.jpg" height="180" alt="Welder Unit (band 4, L10-12), portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Welder Unit stands on articulated legs above the wet Slagworks road. A vented chest, torch arm and protective hood face the camera.
- **Where:** Slagworks.
- **Why:** A torch at close range; burns on slag ground.

## Riveter (band 5, L13-15)

<a href="robot-riveter.jpg"><img src="robot-riveter.jpg" height="180" alt="Riveter (band 5, L13-15), portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Riveter faces the camera on a rail siding. Its rivet gun, optical sight and two compact legs read against the gantries behind.
- **Where:** Rivet Row.
- **Why:** An armoured gunner.

## Arc Sentry (band 6, L16-18)

<a href="robot-sentry.jpg"><img src="robot-sentry.jpg" height="180" alt="Arc Sentry (band 6, L16-18), portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Arc Sentry balances on three legs beside the cable trench. Wound steel coils and ceramic insulators carry the exposed top electrode.
- **Where:** Arc Field.
- **Why:** Storm caster: arcs from range.

## A night-shift variant

<a href="robot-night.jpg"><img src="robot-night.jpg" height="180" alt="A night-shift variant, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The night-shift Pallet Jack waits in the dark loading yard. Its lamps cast coloured reflections across the wet ground.
- **Where:** Any band after dark.
- **Why:** Night variants of each kind, a little tougher, with their own colours (ZONE-DESCRIPTION.md).

## A rare: Pallet Royale

<a href="robot-rare.jpg"><img src="robot-rare.jpg" height="180" alt="A rare: Pallet Royale, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** The Pallet Royale wears pale painted armour over its tracked chassis. The elite’s optics and lamps pick it out from the ordinary dock machines.
- **Where:** Rares turn up among the commons.
- **Why:** Named rares carry one trick each (docs/COMBAT.md, Elites and bosses).

## The Crate Titan

<a href="titan-intro.jpg"><img src="titan-intro.jpg" height="180" alt="The Crate Titan, portrait 402x874"></a>

(portrait 402x874. One view, as shot before the library moved to three views)

- **What:** Rook stands at the feet of the Crate Titan. The boiler’s barred firebox faces the player between the steel gauntlets and exhaust stacks.
- **Where:** The arena, after the boss portal.
- **Why:** The loading hall is scaled for the 15 m walking foundry.
