# Combat

Weapons, skills, the swap strike, Overdrive, stagger and Broken, finishers, statuses, telegraphs, the first guarded fight (roll, dodge, counter), the robots, the Vault Warden's three phases and the Crate Titan's jacks, crew bell and strongbox. The design contract with every number is `docs/COMBAT.md`. Each elite's signature mechanic and its tell, state by state, is in the [tell sheets](elites/README.md) under `elites/`. Frames are staged with the hero made invulnerable and the camera held, so they show the move, not a real fight's chaos; the clips show it moving. Each scene has portrait, landscape and desktop captures.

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
- [The first guard: Roll lights](#the-first-guard-roll-lights)
- [The first guard: the answer lights](#the-first-guard-the-answer-lights)
- [The first guard: the counter](#the-first-guard-the-counter)
- [The swap strike](#the-swap-strike)
- [Crate Mite (band 1, L1-3)](#crate-mite-band-1-l1-3)
- [Pallet Jack (band 2, L4-6)](#pallet-jack-band-2-l4-6)
- [Plumb Drone (band 3, L7-9)](#plumb-drone-band-3-l7-9)
- [Welder Unit (band 4, L10-12)](#welder-unit-band-4-l10-12)
- [Riveter (band 5, L13-15)](#riveter-band-5-l13-15)
- [Arc Sentry (band 6, L16-18)](#arc-sentry-band-6-l16-18)
- [A night-shift variant](#a-night-shift-variant)
- [A rare: Pallet Royale](#a-rare-pallet-royale)
- [The Crate Titan](#the-crate-titan)
- [The Vault Warden, phase 1: theory](#the-vault-warden-phase-1-theory)
- [The Vault Warden, phase 2: practical](#the-vault-warden-phase-2-practical)
- [The Vault Warden, phase 3: final](#the-vault-warden-phase-3-final)
- [The Crate Titan: the left jack locked](#the-crate-titan-the-left-jack-locked)
- [The Crate Titan: the crew recalled](#the-crate-titan-the-crew-recalled)
- [The Crate Titan's strongbox](#the-crate-titans-strongbox)

## Sword: the third light of the string

<a href="sword-string-p.jpg"><img src="sword-string-p.jpg" height="180" alt="Sword: the third light of the string, portrait 402x874"></a> <a href="sword-string-l.jpg"><img src="sword-string-l.jpg" height="180" alt="Sword: the third light of the string, landscape 874x402"></a> <a href="sword-string-d.jpg"><img src="sword-string-d.jpg" height="180" alt="Sword: the third light of the string, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rook brings the Shop Blade down on a Pallet Jack in the third blow of the string. A white arc follows the blade, sparks fly from the shell, and the number is well above the first two hits'.
- **Where:** Crate Fields (40, 24), a Pallet Jack; level 3, Shop Blade.
- **Why:** Three-hit string, the third the heaviest (1.8x); hit-stop and sparks sell the weight (docs/COMBAT.md, As built).

## Sword: a charged heavy

<a href="sword-heavy-p.jpg"><img src="sword-heavy-p.jpg" height="180" alt="Sword: a charged heavy, portrait 402x874"></a> <a href="sword-heavy-l.jpg"><img src="sword-heavy-l.jpg" height="180" alt="Sword: a charged heavy, landscape 874x402"></a> <a href="sword-heavy-d.jpg"><img src="sword-heavy-d.jpg" height="180" alt="Sword: a charged heavy, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The charged blow lands with the word HEAVY over its number, a longer arc than the light string and a burst of sparks.
- **Where:** As above; hold attack.
- **Why:** Hold 0.28 s to charge, two levels; real anticipation, fast strike, long recovery (docs/COMBAT.md, Player moves).

## Spear: long reach

<a href="spear-poke-p.jpg"><img src="spear-poke-p.jpg" height="180" alt="Spear: long reach, portrait 402x874"></a> <a href="spear-poke-l.jpg"><img src="spear-poke-l.jpg" height="180" alt="Spear: long reach, landscape 874x402"></a> <a href="spear-poke-d.jpg"><img src="spear-poke-d.jpg" height="180" alt="Spear: long reach, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Rebar Pike's thrust reaches a Pallet Jack at arm's length and a half, and the whole robot flashes with the hit.
- **Where:** As above, Rebar Pike, robot at 4.2 m.
- **Why:** Fast pokes, long reach, slow recovery, the best breaker (docs/COMBAT.md, Weapon identity).

## Bow: full draw

<a href="bow-draw-p.jpg"><img src="bow-draw-p.jpg" height="180" alt="Bow: full draw, portrait 402x874"></a> <a href="bow-draw-l.jpg"><img src="bow-draw-l.jpg" height="180" alt="Bow: full draw, landscape 874x402"></a> <a href="bow-draw-d.jpg"><img src="bow-draw-d.jpg" height="180" alt="Bow: full draw, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Trainer Bow at full draw in first person, arrow on the string and Attack lit. The Pallet Jack stands off down the field with its eye marked as the weak point.
- **Where:** As above, Trainer Bow, robot at 10 m.
- **Why:** Charged shots and weak points; a full draw staggers a common robot (docs/COMBAT.md).

## Crossbow: a burst

<a href="crossbow-burst-p.jpg"><img src="crossbow-burst-p.jpg" height="180" alt="Crossbow: a burst, portrait 402x874"></a> <a href="crossbow-burst-l.jpg"><img src="crossbow-burst-l.jpg" height="180" alt="Crossbow: a burst, landscape 874x402"></a> <a href="crossbow-burst-d.jpg"><img src="crossbow-burst-d.jpg" height="180" alt="Crossbow: a burst, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Bolt Driver in first person, seven metres from a Pallet Jack: the burst has just gone and the count by the crosshair drops. Weak: the bolts themselves are too quick to see in a still.
- **Where:** As above, Bolt Driver, robot at 7 m.
- **Why:** A press looses three bolts from a magazine of six; the first carries the chosen ammunition (docs/COMBAT.md).

## Rifle: a piercing round

<a href="rifle-shot-p.jpg"><img src="rifle-shot-p.jpg" height="180" alt="Rifle: a piercing round, portrait 402x874"></a> <a href="rifle-shot-l.jpg"><img src="rifle-shot-l.jpg" height="180" alt="Rifle: a piercing round, landscape 874x402"></a> <a href="rifle-shot-d.jpg"><img src="rifle-shot-d.jpg" height="180" alt="Rifle: a piercing round, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A charged Rivet Rifle round lands on a Pallet Jack across the field and breaks its poise, with the reload running on the fire button.
- **Where:** As above, Rivet Rifle, three robots in a line at 12 m.
- **Why:** Slow, piercing, charged: a round goes through up to three robots (docs/COMBAT.md).

## Sword skill: Arc Wave

<a href="skill-arc-wave-p.jpg"><img src="skill-arc-wave-p.jpg" height="180" alt="Sword skill: Arc Wave, portrait 402x874"></a> <a href="skill-arc-wave-l.jpg"><img src="skill-arc-wave-l.jpg" height="180" alt="Sword skill: Arc Wave, landscape 874x402"></a> <a href="skill-arc-wave-d.jpg"><img src="skill-arc-wave-d.jpg" height="180" alt="Sword skill: Arc Wave, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Arc Wave: a tall gold crescent leaves the saber and cuts through a Pallet Jack on its way across the grass.
- **Where:** As above, level 10.
- **Why:** Four skills per weapon, three slotted; skills cost energy and cool down (docs/COMBAT.md, Skills).

## Sword skill: Whirlwind

<a href="skill-whirlwind-p.jpg"><img src="skill-whirlwind-p.jpg" height="180" alt="Sword skill: Whirlwind, portrait 402x874"></a> <a href="skill-whirlwind-l.jpg"><img src="skill-whirlwind-l.jpg" height="180" alt="Sword skill: Whirlwind, landscape 874x402"></a> <a href="skill-whirlwind-d.jpg"><img src="skill-whirlwind-d.jpg" height="180" alt="Sword skill: Whirlwind, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Whirlwind: Rook spins inside two gold rings, hitting a Crate Mite and a Pallet Jack at the same time.
- **Where:** As above, robots close.
- **Why:** A spinning crowd skill for camps.

## Spear skill: Javelin

<a href="skill-javelin-p.jpg"><img src="skill-javelin-p.jpg" height="180" alt="Spear skill: Javelin, portrait 402x874"></a> <a href="skill-javelin-l.jpg"><img src="skill-javelin-l.jpg" height="180" alt="Spear skill: Javelin, landscape 874x402"></a> <a href="skill-javelin-d.jpg"><img src="skill-javelin-d.jpg" height="180" alt="Spear skill: Javelin, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Javelin: the pike leaves Rook's hand in a ring of light and a white streak, with the Pallet Jack nine metres off.
- **Where:** As above, Rebar Pike, robot at 9 m.
- **Why:** A thrown spear: the spear's answer to range.

## Bow skill: Arrow Rain

<a href="skill-arrow-rain-p.jpg"><img src="skill-arrow-rain-p.jpg" height="180" alt="Bow skill: Arrow Rain, portrait 402x874"></a> <a href="skill-arrow-rain-l.jpg"><img src="skill-arrow-rain-l.jpg" height="180" alt="Bow skill: Arrow Rain, landscape 874x402"></a> <a href="skill-arrow-rain-d.jpg"><img src="skill-arrow-rain-d.jpg" height="180" alt="Bow skill: Arrow Rain, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Arrow Rain in first person: white shafts fall all round a Pallet Jack inside the skill's ring, with hits bursting on its shell and the bow at the left.
- **Where:** As above, Trainer Bow, a camp at 10 m.
- **Why:** An area skill for the bow.

## Rifle skill: Concussion Round

<a href="skill-concussion-p.jpg"><img src="skill-concussion-p.jpg" height="180" alt="Rifle skill: Concussion Round, portrait 402x874"></a> <a href="skill-concussion-l.jpg"><img src="skill-concussion-l.jpg" height="180" alt="Rifle skill: Concussion Round, landscape 874x402"></a> <a href="skill-concussion-d.jpg"><img src="skill-concussion-d.jpg" height="180" alt="Rifle skill: Concussion Round, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Concussion Round has gone off among a Pallet Jack and two mites: three numbers near 150, and the robots thrown back and tilted. The rifle fills the right of the frame.
- **Where:** As above, Rivet Rifle.
- **Why:** A blast round that knocks a group back.

## Overdrive: Bladestorm (sword)

<a href="overdrive-bladestorm-p.jpg"><img src="overdrive-bladestorm-p.jpg" height="180" alt="Overdrive: Bladestorm (sword), portrait 402x874"></a> <a href="overdrive-bladestorm-l.jpg"><img src="overdrive-bladestorm-l.jpg" height="180" alt="Overdrive: Bladestorm (sword), landscape 874x402"></a> <a href="overdrive-bladestorm-d.jpg"><img src="overdrive-bladestorm-d.jpg" height="180" alt="Overdrive: Bladestorm (sword), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Bladestorm, the sword's Overdrive: its name over Rook, a gold ring of blades, and a crowd of mites and a Pallet Jack all being hit.
- **Where:** As above, level 12, meter full.
- **Why:** One shared meter from damage, perfect dodges and breaks; each weapon spends it on its own ultimate (docs/COMBAT.md, Overdrive).

## Overdrive: Meteor Drive (spear)

<a href="overdrive-meteor-p.jpg"><img src="overdrive-meteor-p.jpg" height="180" alt="Overdrive: Meteor Drive (spear), portrait 402x874"></a> <a href="overdrive-meteor-l.jpg"><img src="overdrive-meteor-l.jpg" height="180" alt="Overdrive: Meteor Drive (spear), landscape 874x402"></a> <a href="overdrive-meteor-d.jpg"><img src="overdrive-meteor-d.jpg" height="180" alt="Overdrive: Meteor Drive (spear), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Meteor Drive, the spear's Overdrive, at the landing: a column of light, fire and dust round the Pallet Jack, and numbers near 180 on every robot close by.
- **Where:** As above with the Rebar Pike.
- **Why:** The spear's ultimate: a leap and a crater.

## Stagger full: Broken

<a href="broken-p.jpg"><img src="broken-p.jpg" height="180" alt="Stagger full: Broken, portrait 402x874"></a> <a href="broken-l.jpg"><img src="broken-l.jpg" height="180" alt="Stagger full: Broken, landscape 874x402"></a> <a href="broken-d.jpg"><img src="broken-d.jpg" height="180" alt="Stagger full: Broken, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Shift Boss Slag on its knees in front of the Rivet Row gate under the word BROKEN. The tag on its bar says Plate cracked, strike now.
- **Where:** Shift Boss Slag's gate in the Slagworks (185, -68).
- **Why:** A full stagger meter breaks a robot for 3-5 s: it cannot act, its core shows, it takes 40% more (docs/COMBAT.md, Enemy states).

## A finisher

<a href="finisher-p.jpg"><img src="finisher-p.jpg" height="180" alt="A finisher, portrait 402x874"></a> <a href="finisher-l.jpg"><img src="finisher-l.jpg" height="180" alt="A finisher, landscape 874x402"></a> <a href="finisher-d.jpg"><img src="finisher-d.jpg" height="180" alt="A finisher, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The finisher on the broken Shift Boss: the camera drops low and close with the HUD away as Rook drives the blow up into the chest and parts fly off the armour.
- **Where:** Open yard in the Slagworks. Approach the broken elite below a quarter health and choose Finish.
- **Why:** A 1.45 s invulnerable kill; +25 Overdrive and full energy (docs/COMBAT.md, As tuned).

## Status: Shock chaining in rain

<a href="statuses-shock-rain-p.jpg"><img src="statuses-shock-rain-p.jpg" height="180" alt="Status: Shock chaining in rain, portrait 402x874"></a> <a href="statuses-shock-rain-l.jpg"><img src="statuses-shock-rain-l.jpg" height="180" alt="Status: Shock chaining in rain, landscape 874x402"></a> <a href="statuses-shock-rain-d.jpg"><img src="statuses-shock-rain-d.jpg" height="180" alt="Status: Shock chaining in rain, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Shock Arrow in the rain: the Pallet Jack crackles pale blue, and the charge has jumped to the mite at the left. Clearest on the desktop take.
- **Where:** Crate Fields in rain; a Shock Arrow into a camp.
- **Why:** Shock interrupts; in rain or storm it chains up to 7 m to three robots (docs/COMBAT.md, Statuses).

## Status: Jam

<a href="status-jam-p.jpg"><img src="status-jam-p.jpg" height="180" alt="Status: Jam, portrait 402x874"></a> <a href="status-jam-l.jpg"><img src="status-jam-l.jpg" height="180" alt="Status: Jam, landscape 874x402"></a> <a href="status-jam-d.jpg"><img src="status-jam-d.jpg" height="180" alt="Status: Jam, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Jam Bolt: yellow sparks and gears spill round the Pallet Jack inside the bolt's ring, and it slows.
- **Where:** Crate Fields, a Jam Bolt from the Bolt Driver.
- **Why:** Jam halves speed and stretches wind-ups (docs/COMBAT.md, Statuses).

## A telegraph: red means leave

<a href="telegraph-p.jpg"><img src="telegraph-p.jpg" height="180" alt="A telegraph: red means leave, portrait 402x874"></a> <a href="telegraph-l.jpg"><img src="telegraph-l.jpg" height="180" alt="A telegraph: red means leave, landscape 874x402"></a> <a href="telegraph-d.jpg"><img src="telegraph-d.jpg" height="180" alt="A telegraph: red means leave, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Pallet Jack lines up its ram: a red lane with arrows runs from its forks along the road, straight through the spot where Rook stands.
- **Where:** Crate Fields, a Pallet Jack winding up its big attack.
- **Why:** Red floor shapes mean leave; each attack has its own wind-up pose; the shortest is 0.5 s (docs/COMBAT.md, Telegraphs).

## The first guard: Roll lights

<a href="first-guard-roll-p.jpg"><img src="first-guard-roll-p.jpg" height="180" alt="The first guard: Roll lights, portrait 402x874"></a> <a href="first-guard-roll-l.jpg"><img src="first-guard-roll-l.jpg" height="180" alt="The first guard: Roll lights, landscape 874x402"></a> <a href="first-guard-roll-d.jpg"><img src="first-guard-roll-d.jpg" height="180" alt="The first guard: Roll lights, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The first robot of the game starts its bite: a red ring on the ground, and Roll lit bright while everything else stays quiet.
- **Where:** The first camp past the east gate (26, 14), First Day; level 1.
- **Why:** The first robot teaches the dodge: while its bite or pounce can still be rolled, the Roll button lights and nothing else does (src/systems/combat.ts, guardRoll).

## The first guard: the answer lights

<a href="first-guard-dodged-p.jpg"><img src="first-guard-dodged-p.jpg" height="180" alt="The first guard: the answer lights, portrait 402x874"></a> <a href="first-guard-dodged-l.jpg"><img src="first-guard-dodged-l.jpg" height="180" alt="The first guard: the answer lights, landscape 874x402"></a> <a href="first-guard-dodged-d.jpg"><img src="first-guard-dodged-d.jpg" height="180" alt="The first guard: the answer lights, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rolled in time: DODGED, and Attack turns into Counter with the time left running round it. On a desktop the word and its bar sit over the keys.
- **Where:** As above, a moment later: roll while the button is lit.
- **Why:** A roll in time slows the world and turns Attack into Counter, with the time left drawn round it (docs/COMBAT.md, Player moves).

## The first guard: the counter

<a href="first-guard-counter-p.jpg"><img src="first-guard-counter-p.jpg" height="180" alt="The first guard: the counter, portrait 402x874"></a> <a href="first-guard-counter-l.jpg"><img src="first-guard-counter-l.jpg" height="180" alt="The first guard: the counter, landscape 874x402"></a> <a href="first-guard-counter-d.jpg"><img src="first-guard-counter-d.jpg" height="180" alt="The first guard: the counter, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The counter lands: COUNTER, BREAK, a burst of sparks and a mite knocked open in one blow.
- **Where:** As above: attack while Counter is lit.
- **Why:** A counter is always critical and breaks a common robot (docs/COMBAT.md, Player moves).

## The swap strike

<a href="swap-strike-p.jpg"><img src="swap-strike-p.jpg" height="180" alt="The swap strike, portrait 402x874"></a> <a href="swap-strike-l.jpg"><img src="swap-strike-l.jpg" height="180" alt="The swap strike, landscape 874x402"></a> <a href="swap-strike-d.jpg"><img src="swap-strike-d.jpg" height="180" alt="The swap strike, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A swap in the middle of a string: the sword goes away, the pike comes in with its own thrust, and the label says Swap strike.
- **Where:** Crate Fields, a Pallet Jack; swap weapon just after a hit lands.
- **Why:** Swapping in a swing's recovery brings the other weapon in with a strike (docs/COMBAT.md, Player moves).

## Crate Mite (band 1, L1-3)

<a href="robot-mite-p.jpg"><img src="robot-mite-p.jpg" height="180" alt="Crate Mite (band 1, L1-3), portrait 402x874"></a> <a href="robot-mite-l.jpg"><img src="robot-mite-l.jpg" height="180" alt="Crate Mite (band 1, L1-3), landscape 874x402"></a> <a href="robot-mite-d.jpg"><img src="robot-mite-d.jpg" height="180" alt="Crate Mite (band 1, L1-3), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Crate Mite by the road through the Crate Fields: a strapped wooden crate on jointed legs, its lid ajar over a blue glass eye.
- **Where:** Crate Fields.
- **Why:** Small, quick, many: the first robot (ZONE-DESCRIPTION.md, Enemies; Blender model in public/models, built by art/build.py).

## Pallet Jack (band 2, L4-6)

<a href="robot-pallet-p.jpg"><img src="robot-pallet-p.jpg" height="180" alt="Pallet Jack (band 2, L4-6), portrait 402x874"></a> <a href="robot-pallet-l.jpg"><img src="robot-pallet-l.jpg" height="180" alt="Pallet Jack (band 2, L4-6), landscape 874x402"></a> <a href="robot-pallet-d.jpg"><img src="robot-pallet-d.jpg" height="180" alt="Pallet Jack (band 2, L4-6), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Pallet Jack in the loading yard: low forks, two tracks, and plates folded over a round brass body with a lamp for an eye.
- **Where:** Pallet Docks.
- **Why:** A forklift brawler with a ram.

## Plumb Drone (band 3, L7-9)

<a href="robot-drone-p.jpg"><img src="robot-drone-p.jpg" height="180" alt="Plumb Drone (band 3, L7-9), portrait 402x874"></a> <a href="robot-drone-l.jpg"><img src="robot-drone-l.jpg" height="180" alt="Plumb Drone (band 3, L7-9), landscape 874x402"></a> <a href="robot-drone-d.jpg"><img src="robot-drone-d.jpg" height="180" alt="Plumb Drone (band 3, L7-9), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Plumb Drone over the survey ground: four rotor arms, small blue lamps and a plumb bob hanging on its cord below.
- **Where:** Plumb Heights.
- **Why:** A flyer: holds off and shoots; dives that end GROUNDED give melee a way in (docs/COMBAT.md).

## Welder Unit (band 4, L10-12)

<a href="robot-welder-p.jpg"><img src="robot-welder-p.jpg" height="180" alt="Welder Unit (band 4, L10-12), portrait 402x874"></a> <a href="robot-welder-l.jpg"><img src="robot-welder-l.jpg" height="180" alt="Welder Unit (band 4, L10-12), landscape 874x402"></a> <a href="robot-welder-d.jpg"><img src="robot-welder-d.jpg" height="180" alt="Welder Unit (band 4, L10-12), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Welder Unit on the Slagworks road: a chipped white mask and chest plates, heavy legs, and a torch burning in one hand.
- **Where:** Slagworks.
- **Why:** A torch at close range; burns on slag ground.

## Riveter (band 5, L13-15)

<a href="robot-riveter-p.jpg"><img src="robot-riveter-p.jpg" height="180" alt="Riveter (band 5, L13-15), portrait 402x874"></a> <a href="robot-riveter-l.jpg"><img src="robot-riveter-l.jpg" height="180" alt="Riveter (band 5, L13-15), landscape 874x402"></a> <a href="robot-riveter-d.jpg"><img src="robot-riveter-d.jpg" height="180" alt="Riveter (band 5, L13-15), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Riveter on the Rivet Row siding: a gun barrel and a sight on a squat armoured body, over two thin legs.
- **Where:** Rivet Row.
- **Why:** An armoured gunner.

## Arc Sentry (band 6, L16-18)

<a href="robot-sentry-p.jpg"><img src="robot-sentry-p.jpg" height="180" alt="Arc Sentry (band 6, L16-18), portrait 402x874"></a> <a href="robot-sentry-l.jpg"><img src="robot-sentry-l.jpg" height="180" alt="Arc Sentry (band 6, L16-18), landscape 874x402"></a> <a href="robot-sentry-d.jpg"><img src="robot-sentry-d.jpg" height="180" alt="Arc Sentry (band 6, L16-18), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** An Arc Sentry over the cable trench: three long legs, a blue eye and a stack of coils up to a brass electrode, the same shapes as the Arc Field behind it.
- **Where:** Arc Field.
- **Why:** Storm caster: arcs from range.

## A night-shift variant

<a href="robot-night-p.jpg"><img src="robot-night-p.jpg" height="180" alt="A night-shift variant, portrait 402x874"></a> <a href="robot-night-l.jpg"><img src="robot-night-l.jpg" height="180" alt="A night-shift variant, landscape 874x402"></a> <a href="robot-night-d.jpg"><img src="robot-night-d.jpg" height="180" alt="A night-shift variant, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The night-shift Pallet Jack in the dark yard: dark plates, bone-white forks and pink lamps that show it from a long way off.
- **Where:** Any band after dark.
- **Why:** Night variants of each kind, a little tougher, with their own colours (ZONE-DESCRIPTION.md).

## A rare: Pallet Royale

<a href="robot-rare-p.jpg"><img src="robot-rare-p.jpg" height="180" alt="A rare: Pallet Royale, portrait 402x874"></a> <a href="robot-rare-l.jpg"><img src="robot-rare-l.jpg" height="180" alt="A rare: Pallet Royale, landscape 874x402"></a> <a href="robot-rare-d.jpg"><img src="robot-rare-d.jpg" height="180" alt="A rare: Pallet Royale, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Pallet Royale, a rare Pallet Jack: bone-white plates and forks in place of the ordinary dark ones, and a pale blue eye.
- **Where:** Rares turn up among the commons.
- **Why:** Named rares carry one trick each (docs/COMBAT.md, Elites and bosses).

## The Crate Titan

<a href="titan-intro-p.jpg"><img src="titan-intro-p.jpg" height="180" alt="The Crate Titan, portrait 402x874"></a> <a href="titan-intro-l.jpg"><img src="titan-intro-l.jpg" height="180" alt="The Crate Titan, landscape 874x402"></a> <a href="titan-intro-d.jpg"><img src="titan-intro-d.jpg" height="180" alt="The Crate Titan, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Crate Titan stands at the end of the iron runway between its two jacks, with Rook small in front of it. The bar gives the first job: release the fist.
- **Where:** The arena, after the boss portal.
- **Why:** The loading hall is scaled for the 15 m walking foundry.

## The Vault Warden, phase 1: theory

<a href="warden-phase-1-p.jpg"><img src="warden-phase-1-p.jpg" height="180" alt="The Vault Warden, phase 1: theory, portrait 402x874"></a> <a href="warden-phase-1-l.jpg"><img src="warden-phase-1-l.jpg" height="180" alt="The Vault Warden, phase 1: theory, landscape 874x402"></a> <a href="warden-phase-1-d.jpg"><img src="warden-phase-1-d.jpg" height="180" alt="The Vault Warden, phase 1: theory, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Phase 1: the Vault Warden, shield up, lines up a charge at Rook down a red lane in the examination ring.
- **Where:** The Warden's hall, underground at (200, -54, -65).
- **Why:** Three phases, each an exam paper; the shield is on in the first (src/world/vault.ts; docs/COMBAT.md, Elites and bosses).

## The Vault Warden, phase 2: practical

<a href="warden-phase-2-p.jpg"><img src="warden-phase-2-p.jpg" height="180" alt="The Vault Warden, phase 2: practical, portrait 402x874"></a> <a href="warden-phase-2-l.jpg"><img src="warden-phase-2-l.jpg" height="180" alt="The Vault Warden, phase 2: practical, landscape 874x402"></a> <a href="warden-phase-2-d.jpg"><img src="warden-phase-2-d.jpg" height="180" alt="The Vault Warden, phase 2: practical, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Phase 2 begins: the Warden bows and staggers as its bar passes the first mark.
- **Where:** As above, at two thirds of its health.
- **Why:** It calls its drones.

## The Vault Warden, phase 3: final

<a href="warden-phase-3-p.jpg"><img src="warden-phase-3-p.jpg" height="180" alt="The Vault Warden, phase 3: final, portrait 402x874"></a> <a href="warden-phase-3-l.jpg"><img src="warden-phase-3-l.jpg" height="180" alt="The Vault Warden, phase 3: final, landscape 874x402"></a> <a href="warden-phase-3-d.jpg"><img src="warden-phase-3-d.jpg" height="180" alt="The Vault Warden, phase 3: final, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Phase 3: the Warden stands with its plates open and its core lit, and marks a wide red circle round itself.
- **Where:** As above, at one third.
- **Why:** The shield plates blow off, the core runs hot and the pillar lamps ask the question that breaks it.

## The Crate Titan: the left jack locked

<a href="titan-left-jack-p.jpg"><img src="titan-left-jack-p.jpg" height="180" alt="The Crate Titan: the left jack locked, portrait 402x874"></a> <a href="titan-left-jack-l.jpg"><img src="titan-left-jack-l.jpg" height="180" alt="The Crate Titan: the left jack locked, landscape 874x402"></a> <a href="titan-left-jack-d.jpg"><img src="titan-left-jack-d.jpg" height="180" alt="The Crate Titan: the left jack locked, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The left jack has locked and taken its share of the load; the bar turns to the next job, hit the Titan's legs.
- **Where:** The arena, phase 1: strike the planted fist.
- **Why:** Damage alone cannot end the fight: each phase needs a piece of the hall's load moved off the Titan and onto a jack (src/systems/relief.ts).

## The Crate Titan: the crew recalled

<a href="titan-crew-bell-p.jpg"><img src="titan-crew-bell-p.jpg" height="180" alt="The Crate Titan: the crew recalled, portrait 402x874"></a> <a href="titan-crew-bell-l.jpg"><img src="titan-crew-bell-l.jpg" height="180" alt="The Crate Titan: the crew recalled, landscape 874x402"></a> <a href="titan-crew-bell-d.jpg"><img src="titan-crew-bell-d.jpg" height="180" alt="The Crate Titan: the crew recalled, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Red light fills the hall as the bell calls the crew out. The bar counts their crossing and tells Rook to get to the vent.
- **Where:** The arena, phase 3: the bell by the entrance (92, -87).
- **Why:** The third phase stops for the people still in the hall: ring the bell, wait for the crossing, then open the vent.

## The Crate Titan's strongbox

<a href="titan-strongbox-p.jpg"><img src="titan-strongbox-p.jpg" height="180" alt="The Crate Titan's strongbox, portrait 402x874"></a> <a href="titan-strongbox-l.jpg"><img src="titan-strongbox-l.jpg" height="180" alt="The Crate Titan's strongbox, landscape 874x402"></a> <a href="titan-strongbox-d.jpg"><img src="titan-strongbox-d.jpg" height="180" alt="The Crate Titan's strongbox, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** After the fight: the Titan's strongbox on the hall floor between the two jacks, both now lit green.
- **Where:** The arena, after the fight.
- **Why:** The payout is a box on the hall floor, opened by hand.
