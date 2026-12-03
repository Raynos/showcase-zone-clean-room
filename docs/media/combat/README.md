# Combat

Weapons, skills, Overdrive, stagger and Broken, finishers, statuses, telegraphs, the robots and the bosses. The design contract with every number is `docs/COMBAT.md`. Each elite's signature mechanic and its tell, state by state, is in the tell sheets under `elites/`. Frames are staged with the hero made invulnerable and the camera held, so they show the move, not a real fight's chaos; the clips show it moving. Each scene has portrait, landscape and desktop captures.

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

<a href="sword-string-p.jpg"><img src="sword-string-p.jpg" height="180" alt="Sword: the third light of the string, portrait 402x874"></a> <a href="sword-string-l.jpg"><img src="sword-string-l.jpg" height="180" alt="Sword: the third light of the string, landscape 874x402"></a> <a href="sword-string-d.jpg"><img src="sword-string-d.jpg" height="180" alt="Sword: the third light of the string, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook finishes the Shop Blade combination against a Pallet Jack. A short arc follows the blade edge. The hit sheds filings from the painted shell.
- **Where:** Crate Fields (52, -16), a Pallet Jack; level 3, Shop Blade.
- **Why:** Three-hit string, the third the heaviest (1.8x); hit-stop and sparks sell the weight (docs/COMBAT.md, As built).

## Sword: a charged heavy

<a href="sword-heavy-p.jpg"><img src="sword-heavy-p.jpg" height="180" alt="Sword: a charged heavy, portrait 402x874"></a> <a href="sword-heavy-l.jpg"><img src="sword-heavy-l.jpg" height="180" alt="Sword: a charged heavy, landscape 874x402"></a> <a href="sword-heavy-d.jpg"><img src="sword-heavy-d.jpg" height="180" alt="Sword: a charged heavy, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook lands a charged blow on a Pallet Jack. The forks and tracks stay visible through the impact, with the damage number above the casing.
- **Where:** As above; hold attack.
- **Why:** Hold 0.28 s to charge, two levels; real anticipation, fast strike, long recovery (docs/COMBAT.md, Player moves).

## Spear: long reach

<a href="spear-poke-p.jpg"><img src="spear-poke-p.jpg" height="180" alt="Spear: long reach, portrait 402x874"></a> <a href="spear-poke-l.jpg"><img src="spear-poke-l.jpg" height="180" alt="Spear: long reach, landscape 874x402"></a> <a href="spear-poke-d.jpg"><img src="spear-poke-d.jpg" height="180" alt="Spear: long reach, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Rebar Pike's thrust reaching a Pallet Jack at spear length, the hit flash and numbers on the robot.
- **Where:** As above, Rebar Pike, robot at 4.2 m.
- **Why:** Fast pokes, long reach, slow recovery, the best breaker (docs/COMBAT.md, Weapon identity).

## Bow: full draw

<a href="bow-draw-p.jpg"><img src="bow-draw-p.jpg" height="180" alt="Bow: full draw, portrait 402x874"></a> <a href="bow-draw-l.jpg"><img src="bow-draw-l.jpg" height="180" alt="Bow: full draw, landscape 874x402"></a> <a href="bow-draw-d.jpg"><img src="bow-draw-d.jpg" height="180" alt="Bow: full draw, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook holds the Trainer Bow at full draw in first person, as every ranged weapon now is, the reticle over the Crate Fields. Weak: the targeted Pallet Jack has closed in under the lens and is out of the frame.
- **Where:** As above, Trainer Bow, robot at 10 m.
- **Why:** Charged shots and weak points; a full draw staggers a common robot (docs/COMBAT.md).

## Crossbow: a burst

<a href="crossbow-burst-p.jpg"><img src="crossbow-burst-p.jpg" height="180" alt="Crossbow: a burst, portrait 402x874"></a> <a href="crossbow-burst-l.jpg"><img src="crossbow-burst-l.jpg" height="180" alt="Crossbow: a burst, landscape 874x402"></a> <a href="crossbow-burst-d.jpg"><img src="crossbow-burst-d.jpg" height="180" alt="Crossbow: a burst, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Bolt Driver in first person against a Pallet Jack that has charged up to it: 17 of 18 bolts loaded, the reticle on its hull, a hit number above. Weak: at this range the robot fills the frame and the burst's trails do not read.
- **Where:** As above, Bolt Driver, robot at 7 m.
- **Why:** A press looses three bolts from a magazine of six; the first carries the chosen ammunition (docs/COMBAT.md).

## Rifle: a piercing round

<a href="rifle-shot-p.jpg"><img src="rifle-shot-p.jpg" height="180" alt="Rifle: a piercing round, portrait 402x874"></a> <a href="rifle-shot-l.jpg"><img src="rifle-shot-l.jpg" height="180" alt="Rifle: a piercing round, landscape 874x402"></a> <a href="rifle-shot-d.jpg"><img src="rifle-shot-d.jpg" height="180" alt="Rifle: a piercing round, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Rivet Rifle in first person against a Pallet Jack that has charged to point-blank: a hit number on it and 4 of 5 rounds left. Weak: at this range the robot fills the frame.
- **Where:** As above, Rivet Rifle, three robots in a line at 12 m.
- **Why:** Slow, piercing, charged: a round goes through up to three robots (docs/COMBAT.md).

## Sword skill: Arc Wave

<a href="skill-arc-wave-p.jpg"><img src="skill-arc-wave-p.jpg" height="180" alt="Sword skill: Arc Wave, portrait 402x874"></a> <a href="skill-arc-wave-l.jpg"><img src="skill-arc-wave-l.jpg" height="180" alt="Sword skill: Arc Wave, landscape 874x402"></a> <a href="skill-arc-wave-d.jpg"><img src="skill-arc-wave-d.jpg" height="180" alt="Sword skill: Arc Wave, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Arc Wave: a gold crescent leaving the saber and a red attack ring under the hero, a Pallet Jack hit for 36.
- **Where:** As above, level 10.
- **Why:** Four skills per weapon, three slotted; skills cost energy and cool down (docs/COMBAT.md, Skills).

## Sword skill: Whirlwind

<a href="skill-whirlwind-p.jpg"><img src="skill-whirlwind-p.jpg" height="180" alt="Sword skill: Whirlwind, portrait 402x874"></a> <a href="skill-whirlwind-l.jpg"><img src="skill-whirlwind-l.jpg" height="180" alt="Sword skill: Whirlwind, landscape 874x402"></a> <a href="skill-whirlwind-d.jpg"><img src="skill-whirlwind-d.jpg" height="180" alt="Sword skill: Whirlwind, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Whirlwind: the hero spinning with the saber in a gold ring, hits landing on a Pallet Jack and a mite at once.
- **Where:** As above, robots close.
- **Why:** A spinning crowd skill for camps.

## Spear skill: Javelin

<a href="skill-javelin-p.jpg"><img src="skill-javelin-p.jpg" height="180" alt="Spear skill: Javelin, portrait 402x874"></a> <a href="skill-javelin-l.jpg"><img src="skill-javelin-l.jpg" height="180" alt="Spear skill: Javelin, landscape 874x402"></a> <a href="skill-javelin-d.jpg"><img src="skill-javelin-d.jpg" height="180" alt="Spear skill: Javelin, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Javelin: the pike thrown at a Pallet Jack, its streak and the hit on the robot.
- **Where:** As above, Rebar Pike, robot at 9 m.
- **Why:** A thrown spear: the spear's answer to range.

## Bow skill: Arrow Rain

<a href="skill-arrow-rain-p.jpg"><img src="skill-arrow-rain-p.jpg" height="180" alt="Bow skill: Arrow Rain, portrait 402x874"></a> <a href="skill-arrow-rain-l.jpg"><img src="skill-arrow-rain-l.jpg" height="180" alt="Bow skill: Arrow Rain, landscape 874x402"></a> <a href="skill-arrow-rain-d.jpg"><img src="skill-arrow-rain-d.jpg" height="180" alt="Bow skill: Arrow Rain, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Arrow Rain in first person: white arrow streaks falling round a Pallet Jack inside the skill's ring, hit numbers on it, the drawn bow at the left.
- **Where:** As above, Trainer Bow, a camp at 10 m.
- **Why:** An area skill for the bow.

## Rifle skill: Concussion Round

<a href="skill-concussion-p.jpg"><img src="skill-concussion-p.jpg" height="180" alt="Rifle skill: Concussion Round, portrait 402x874"></a> <a href="skill-concussion-l.jpg"><img src="skill-concussion-l.jpg" height="180" alt="Rifle skill: Concussion Round, landscape 874x402"></a> <a href="skill-concussion-d.jpg"><img src="skill-concussion-d.jpg" height="180" alt="Rifle skill: Concussion Round, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Concussion Round in first person into a Pallet Jack at close range: hit numbers on its hull and the Rivet Rifle across the lower frame. Weak: in landscape and on desktop the robot is mostly behind the rifle.
- **Where:** As above, Rivet Rifle.
- **Why:** A blast round that knocks a group back.

## Overdrive: Bladestorm (sword)

<a href="overdrive-bladestorm-p.jpg"><img src="overdrive-bladestorm-p.jpg" height="180" alt="Overdrive: Bladestorm (sword), portrait 402x874"></a> <a href="overdrive-bladestorm-l.jpg"><img src="overdrive-bladestorm-l.jpg" height="180" alt="Overdrive: Bladestorm (sword), landscape 874x402"></a> <a href="overdrive-bladestorm-d.jpg"><img src="overdrive-bladestorm-d.jpg" height="180" alt="Overdrive: Bladestorm (sword), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Bladestorm, the saber's Overdrive: the BLADESTORM label over the hero, a gold slash ring, a Crate Mite and a Pallet Jack hit (27, 28), the Brasswick gate behind.
- **Where:** As above, level 12, meter full.
- **Why:** One shared meter from damage, perfect dodges and breaks; each weapon spends it on its own ultimate (docs/COMBAT.md, Overdrive).

## Overdrive: Meteor Drive (spear)

<a href="overdrive-meteor-p.jpg"><img src="overdrive-meteor-p.jpg" height="180" alt="Overdrive: Meteor Drive (spear), portrait 402x874"></a> <a href="overdrive-meteor-l.jpg"><img src="overdrive-meteor-l.jpg" height="180" alt="Overdrive: Meteor Drive (spear), landscape 874x402"></a> <a href="overdrive-meteor-d.jpg"><img src="overdrive-meteor-d.jpg" height="180" alt="Overdrive: Meteor Drive (spear), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Meteor Drive, the pike's Overdrive, in its landing: the hero among a Pallet Jack and two mites. Weak: in the still the crater and the leap barely read; the clip clips/meteor-drive shows it better.
- **Where:** As above with the Rebar Pike.
- **Why:** The spear's ultimate: a leap and a crater.

## Stagger full: Broken

<a href="broken-p.jpg"><img src="broken-p.jpg" height="180" alt="Stagger full: Broken, portrait 402x874"></a> <a href="broken-l.jpg"><img src="broken-l.jpg" height="180" alt="Stagger full: Broken, landscape 874x402"></a> <a href="broken-d.jpg"><img src="broken-d.jpg" height="180" alt="Stagger full: Broken, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Broken shift boss: the BROKEN label and the PLATE CRACKED tag on the target frame, the robot knocked down on its side and the hero standing over it, with the cue to strike now.
- **Where:** Shift Boss Slag's gate in the Slagworks (185, -68).
- **Why:** A full stagger meter breaks a robot for 3-5 s: it cannot act, its core shows, it takes 40% more (docs/COMBAT.md, Enemy states).

## A finisher

<a href="finisher-p.jpg"><img src="finisher-p.jpg" height="180" alt="A finisher, portrait 402x874"></a> <a href="finisher-l.jpg"><img src="finisher-l.jpg" height="180" alt="A finisher, landscape 874x402"></a> <a href="finisher-d.jpg"><img src="finisher-d.jpg" height="180" alt="A finisher, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook drives the sword into the broken Shift Boss. The finisher camera closes in as the blow lights the armour and the furnace mouth behind it.
- **Where:** Open yard in the Slagworks. Approach the broken elite below a quarter health and choose Finish.
- **Why:** A 1.45 s invulnerable kill; +25 Overdrive and full energy (docs/COMBAT.md, As tuned).

## Status: Shock chaining in rain

<a href="statuses-shock-rain-p.jpg"><img src="statuses-shock-rain-p.jpg" height="180" alt="Status: Shock chaining in rain, portrait 402x874"></a> <a href="statuses-shock-rain-l.jpg"><img src="statuses-shock-rain-l.jpg" height="180" alt="Status: Shock chaining in rain, landscape 874x402"></a> <a href="statuses-shock-rain-d.jpg"><img src="statuses-shock-rain-d.jpg" height="180" alt="Status: Shock chaining in rain, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Shock Arrow in rain, in first person: the Pallet Jack lit pale blue by the shock, a mite to its left, rain over the field and the bow drawn at the left. Weak: the chain to the other robots does not read at phone size.
- **Where:** Crate Fields in rain; a Shock Arrow into a camp.
- **Why:** Shock interrupts; in rain or storm it chains up to 7 m to three robots (docs/COMBAT.md, Statuses).

## Status: Jam

<a href="status-jam-p.jpg"><img src="status-jam-p.jpg" height="180" alt="Status: Jam, portrait 402x874"></a> <a href="status-jam-l.jpg"><img src="status-jam-l.jpg" height="180" alt="Status: Jam, landscape 874x402"></a> <a href="status-jam-d.jpg"><img src="status-jam-d.jpg" height="180" alt="Status: Jam, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Jam Bolt into a Pallet Jack at point-blank, in first person: yellow crackle lines and gear sparks round the robot, a hit number on it, the Bolt Driver across the frame.
- **Where:** Crate Fields, a Jam Bolt from the Bolt Driver.
- **Why:** Jam halves speed and stretches wind-ups (docs/COMBAT.md, Statuses).

## A telegraph: red means leave

<a href="telegraph-p.jpg"><img src="telegraph-p.jpg" height="180" alt="A telegraph: red means leave, portrait 402x874"></a> <a href="telegraph-l.jpg"><img src="telegraph-l.jpg" height="180" alt="A telegraph: red means leave, landscape 874x402"></a> <a href="telegraph-d.jpg"><img src="telegraph-d.jpg" height="180" alt="A telegraph: red means leave, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Pallet Jack winding up its ram: a red line on the ground ahead of it, the hero to the side. Weak: the red shape is thin and the wind-up pose is small at this distance.
- **Where:** Crate Fields, a Pallet Jack winding up its big attack.
- **Why:** Red floor shapes mean leave; each attack has its own wind-up pose; the shortest is 0.5 s (docs/COMBAT.md, Telegraphs).

## Crate Mite (band 1, L1-3)

<a href="robot-mite-p.jpg"><img src="robot-mite-p.jpg" height="180" alt="Crate Mite (band 1, L1-3), portrait 402x874"></a> <a href="robot-mite-l.jpg"><img src="robot-mite-l.jpg" height="180" alt="Crate Mite (band 1, L1-3), landscape 874x402"></a> <a href="robot-mite-d.jpg"><img src="robot-mite-d.jpg" height="180" alt="Crate Mite (band 1, L1-3), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Mite stands in the Crate Fields on six jointed legs. Its sight glass sits beneath a strapped timber lid.
- **Where:** Crate Fields.
- **Why:** Small, quick, many: the first robot (ZONE-DESCRIPTION.md, Enemies; Blender model in public/models, built by art/build.py).

## Pallet Jack (band 2, L4-6)

<a href="robot-pallet-p.jpg"><img src="robot-pallet-p.jpg" height="180" alt="Pallet Jack (band 2, L4-6), portrait 402x874"></a> <a href="robot-pallet-l.jpg"><img src="robot-pallet-l.jpg" height="180" alt="Pallet Jack (band 2, L4-6), landscape 874x402"></a> <a href="robot-pallet-d.jpg"><img src="robot-pallet-d.jpg" height="180" alt="Pallet Jack (band 2, L4-6), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Pallet Jack freight crawler rests on its tracks in the loading yard. Low lifting forks run beneath the overlapping armour of the hood.
- **Where:** Pallet Docks.
- **Why:** A forklift brawler with a ram.

## Plumb Drone (band 3, L7-9)

<a href="robot-drone-p.jpg"><img src="robot-drone-p.jpg" height="180" alt="Plumb Drone (band 3, L7-9), portrait 402x874"></a> <a href="robot-drone-l.jpg"><img src="robot-drone-l.jpg" height="180" alt="Plumb Drone (band 3, L7-9), landscape 874x402"></a> <a href="robot-drone-d.jpg"><img src="robot-drone-d.jpg" height="180" alt="Plumb Drone (band 3, L7-9), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Plumb Drone hovers against the red survey bluffs. A brass wheel projects above its curved housing, with the pointed plumb bob suspended below.
- **Where:** Plumb Heights.
- **Why:** A flyer: holds off and shoots; dives that end GROUNDED give melee a way in (docs/COMBAT.md).

## Welder Unit (band 4, L10-12)

<a href="robot-welder-p.jpg"><img src="robot-welder-p.jpg" height="180" alt="Welder Unit (band 4, L10-12), portrait 402x874"></a> <a href="robot-welder-l.jpg"><img src="robot-welder-l.jpg" height="180" alt="Welder Unit (band 4, L10-12), landscape 874x402"></a> <a href="robot-welder-d.jpg"><img src="robot-welder-d.jpg" height="180" alt="Welder Unit (band 4, L10-12), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Welder Unit stands on articulated legs above the wet Slagworks road. A vented chest, torch arm and protective hood face the camera.
- **Where:** Slagworks.
- **Why:** A torch at close range; burns on slag ground.

## Riveter (band 5, L13-15)

<a href="robot-riveter-p.jpg"><img src="robot-riveter-p.jpg" height="180" alt="Riveter (band 5, L13-15), portrait 402x874"></a> <a href="robot-riveter-l.jpg"><img src="robot-riveter-l.jpg" height="180" alt="Riveter (band 5, L13-15), landscape 874x402"></a> <a href="robot-riveter-d.jpg"><img src="robot-riveter-d.jpg" height="180" alt="Riveter (band 5, L13-15), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Riveter faces the camera on a rail siding. Its rivet gun, optical sight and two compact legs read against the gantries behind.
- **Where:** Rivet Row.
- **Why:** An armoured gunner.

## Arc Sentry (band 6, L16-18)

<a href="robot-sentry-p.jpg"><img src="robot-sentry-p.jpg" height="180" alt="Arc Sentry (band 6, L16-18), portrait 402x874"></a> <a href="robot-sentry-l.jpg"><img src="robot-sentry-l.jpg" height="180" alt="Arc Sentry (band 6, L16-18), landscape 874x402"></a> <a href="robot-sentry-d.jpg"><img src="robot-sentry-d.jpg" height="180" alt="Arc Sentry (band 6, L16-18), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Arc Sentry balances on three legs beside the cable trench. Wound steel coils and ceramic insulators carry the exposed top electrode.
- **Where:** Arc Field.
- **Why:** Storm caster: arcs from range.

## A night-shift variant

<a href="robot-night-p.jpg"><img src="robot-night-p.jpg" height="180" alt="A night-shift variant, portrait 402x874"></a> <a href="robot-night-l.jpg"><img src="robot-night-l.jpg" height="180" alt="A night-shift variant, landscape 874x402"></a> <a href="robot-night-d.jpg"><img src="robot-night-d.jpg" height="180" alt="A night-shift variant, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The night-shift Pallet Jack waits in the dark loading yard. Its lamps cast coloured reflections across the wet ground.
- **Where:** Any band after dark.
- **Why:** Night variants of each kind, a little tougher, with their own colours (ZONE-DESCRIPTION.md).

## A rare: Pallet Royale

<a href="robot-rare-p.jpg"><img src="robot-rare-p.jpg" height="180" alt="A rare: Pallet Royale, portrait 402x874"></a> <a href="robot-rare-l.jpg"><img src="robot-rare-l.jpg" height="180" alt="A rare: Pallet Royale, landscape 874x402"></a> <a href="robot-rare-d.jpg"><img src="robot-rare-d.jpg" height="180" alt="A rare: Pallet Royale, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Pallet Royale wears pale painted armour over its tracked chassis. The elite’s optics and lamps pick it out from the ordinary dock machines.
- **Where:** Rares turn up among the commons.
- **Why:** Named rares carry one trick each (docs/COMBAT.md, Elites and bosses).

## The Crate Titan

<a href="titan-intro-p.jpg"><img src="titan-intro-p.jpg" height="180" alt="The Crate Titan, portrait 402x874"></a> <a href="titan-intro-l.jpg"><img src="titan-intro-l.jpg" height="180" alt="The Crate Titan, landscape 874x402"></a> <a href="titan-intro-d.jpg"><img src="titan-intro-d.jpg" height="180" alt="The Crate Titan, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook stands at the feet of the Crate Titan. The boiler’s barred firebox faces the player between the steel gauntlets and exhaust stacks.
- **Where:** The arena, after the boss portal.
- **Why:** The loading hall is scaled for the 15 m walking foundry.
