# Elite and boss mechanics

Every elite-class robot has one signature mechanic: a tell that reads with the sound off, an answer that works in melee, in the shooter stance and in first person, and a fail that hurts but never kills from full health (`docs/COMBAT.md`, "Elites and bosses"; code in `src/systems/mechanics.ts` and `src/systems/mechanics/`).

Each sheet follows one mechanic through its warning, response and recovery. Outdoor rows compare fighting distance and 15 metres in daylight and at night. The interiors use near and far cameras. The sheets record the game canvas so the animation and terrain cues can be read independently of the HUD.

Capture the same states with `MECH_URL=<build-url> tools/vfx/mech.sh <out-dir> --land all` from the checkout that built the game.

## Gatecrasher (band 1 gate, L3)

<a href="gatecrasher.jpg"><img src="gatecrasher.jpg" height="180" alt="Gatecrasher (band 1 gate, L3), tell sheet"></a>

The lid rises and four packed larvae emerge from the cradle. While two or more live, the gatekeeper takes one fifth of normal damage. A sweep clears the brood and drops the shield.

Related views include [hud/elite-shield](../../hud/elite-shield-p.jpg), [clip](../../clips/elite-gatecrasher.mp4).

## Big Pallet (band 2 gate, L6)

<a href="big-pallet.jpg"><img src="big-pallet.jpg" height="180" alt="Big Pallet (band 2 gate, L6), tell sheet"></a>

A ram that hardly staggers (x0.25). Tell: the whole robot flushes red over a red lane with arrows. Answer: roll out of the lane and counter as it skids past: it breaks on the spot.

## Plumb Line Prime (band 3 gate, L9)

<a href="plumb-prime.jpg"><img src="plumb-prime.jpg" height="180" alt="Plumb Line Prime (band 3 gate, L9), tell sheet"></a>

A tracking laser with a 1.3 s lock. Tell: a line that fattens from the emitter, brackets closing on the hero. Answer: break line of sight, or cut the line with a heavy, a full-draw shot or a shot to the lens (stun 2.4 s).

## Shift Boss Slag (band 4 gate, L12)

<a href="slag-plate.jpg"><img src="slag-plate.jpg" height="180" alt="Shift Boss Slag (band 4 gate, L12), tell sheet"></a>

Plated: x0.2 damage and no stagger. Answer: a breaker or a full-draw arrow, bolt or rifle round cracks the plate for 9 s.

Related views include [combat/broken](../broken-p.jpg), [clip](../../clips/sword-string-finisher.mp4).

## Old Reliable (band 5 gate, L15)

<a href="old-reliable.jpg"><img src="old-reliable.jpg" height="180" alt="Old Reliable (band 5 gate, L15), tell sheet"></a>

A bulwark: x0.25 from the front, x1.25 from behind, slow to turn. Answer: get behind it.

## Foreman Unit 7 (band 6 gate, L18)

<a href="foreman-deadline.jpg"><img src="foreman-deadline.jpg" height="180" alt="Foreman Unit 7 (band 6 gate, L18), tell sheet"></a>

The chest clock and overhead ring show the deadline. A whistle hit sets the clock back. Breaking the foreman before the deadline resets it. When time runs out, the overtime flag rises.

Related views include [hud/boss-clock](../../hud/boss-clock-p.jpg).

## Sir Nibbles (night elite, band 2)

<a href="sir-nibbles.jpg"><img src="sir-nibbles.jpg" height="180" alt="Sir Nibbles (night elite, band 2), tell sheet"></a>

Shell plus a lance charge. Answer: dodge, and it overruns into the scenery, UNHORSED.

## Hot Mess (night elite, band 4)

<a href="hot-mess.jpg"><img src="hot-mess.jpg" height="180" alt="Hot Mess (night elite, band 4), tell sheet"></a>

Plate and a heat glow that builds to a vent. Answer: back off while it vents, then hit the open vent.

## Riveting Rita (night elite, band 6)

<a href="riveting-rita.jpg"><img src="riveting-rita.jpg" height="180" alt="Riveting Rita (night elite, band 6), tell sheet"></a>

Her front is riveted and a ring is driven round her. Answer: get inside the ring, where her front opens. The two near rows show her well up to the hit. Weak: a tree in her yard still stands between the camera and her in both 15 metre rows and in the fail column (the spot is set in tools/vfx/mech.js).

## Lucky Lid (rare mite)

<a href="lucky-lid.jpg"><img src="lucky-lid.jpg" height="180" alt="Lucky Lid (rare mite), tell sheet"></a>

Drops as if scrapped, legs in the air, with a glint under it. Answer: hit it while it lies there. In the night rows it is already back on its feet by the second column.

## Pallet Royale (rare pallet jack)

<a href="pallet-royale.jpg"><img src="pallet-royale.jpg" height="180" alt="Pallet Royale (rare pallet jack), tell sheet"></a>

A fork lunge that pins and throws. Answer: a perfect roll through the forks opens a finisher whatever its health.

Related views include [combat/robot-rare](../robot-rare-p.jpg).

## Slow Burn (rare welder)

<a href="slow-burn.jpg"><img src="slow-burn.jpg" height="180" alt="Slow Burn (rare welder), tell sheet"></a>

A fuse climbs the tank on its back until it goes off. Answer: hit the tank or its back to snuff it, or get out of the ring.

## Static Cling (rare sentry)

<a href="static-cling.jpg"><img src="static-cling.jpg" height="180" alt="Static Cling (rare sentry), tell sheet"></a>

A line latches on to the hero and thickens as it charges. Answer: a heavy blow, a full-draw shot or a coil in the way snaps it before it discharges.

## Champions: the grudge

<a href="champion-grudge.jpg"><img src="champion-grudge.jpg" height="180" alt="Champions: the grudge, tell sheet"></a>

Every hit a champion lands adds a red pip over it; at three it flushes red and settles up with a slam. Answer: break it first, and each pip pays you energy and Overdrive.

## Overseer Volt (gauntlet, second court)

<a href="overseer-volt.jpg"><img src="overseer-volt.jpg" height="180" alt="Overseer Volt (gauntlet, second court), tell sheet"></a>

Lines of current from two Riveters feed its shield, and it takes under a third of the damage. Answer: roll through a line to cut it for nine seconds, or scrap the Riveters.

## Proctor Slagjaw (Training Vault)

<a href="proctor-slagjaw.jpg"><img src="proctor-slagjaw.jpg" height="180" alt="Proctor Slagjaw (Training Vault), tell sheet"></a>

Raises a guard and parries whatever hits it; a second hit earns a riposte. Answer: wait, and strike when the guard drops.

## Vault Warden, phase 3: Exam: Final

<a href="warden-exam.jpg"><img src="warden-exam.jpg" height="180" alt="Vault Warden, phase 3: Exam: Final, tell sheet"></a>

Three of eight pillar lamps light in order, each with its note; strike them in that order within 14 s to break it. Between questions, five red bars cross the hall. Near and far rows. (The Warden now stops at each phase, so its health has to be stepped down in small hits to reach this one.)

Related views include [zone/vault-warden-hall](../../zone/vault-warden-hall-p.jpg), [clip](../../clips/warden-exam.mp4).

## Crate Titan, phase 1: the planted fist

<a href="titan-fist.jpg"><img src="titan-fist.jpg" height="180" alt="Crate Titan, phase 1: the planted fist, tell sheet"></a>

A slam leaves the fist planted for 2.6 s inside a closing ring of light. Strike it in that time and it comes free, and the left jack takes its share of the load. Near and far rows. Weak: the fist is freed once in a fight, so the far row plays its last three columns with it already free.

Related views include [combat/titan-intro](../titan-intro-p.jpg), [zone/titan-arena](../../zone/titan-arena-p.jpg), [clip](../../clips/titan-fist.mp4).
