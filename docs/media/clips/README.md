# Clips

Short gameplay videos, each 10 s or less, H.264 MP4 at 30 fps with no sound. Each is frame-stepped: the game runs on a fixed 60 Hz clock and is frozen for a screenshot every two simulation frames, so motion is smooth whatever the machine was doing. The poster frame links to the video. Portrait clips are 540 wide; landscape ones 540 high. Note that HUD fades and other CSS animations run on the wall clock and may look slightly faster than the game.

Re-shoot: `node tools/media/shoot.mjs clips/` (see `../README.md`). Captions live in `tools/media/clips.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The opening shot](#the-opening-shot)
- [Sword string into a finisher](#sword-string-into-a-finisher)
- [A rifle, aimed in first person](#a-rifle-aimed-in-first-person)
- [A perfect dodge into a counter](#a-perfect-dodge-into-a-counter)
- [An elite mechanic and its answer: Gatecrasher](#an-elite-mechanic-and-its-answer-gatecrasher)
- [The Vault Warden's exam](#the-vault-wardens-exam)
- [The Crate Titan's planted fist](#the-crate-titans-planted-fist)
- [Riding the horse](#riding-the-horse)
- [The zipline into town](#the-zipline-into-town)
- [Storm hour](#storm-hour)
- [Town life in Brasswick](#town-life-in-brasswick)
- [The hoverboard](#the-hoverboard)
- [Bow: a full draw](#bow-a-full-draw)
- [Overdrive: Meteor Drive](#overdrive-meteor-drive)
- [Bladestorm in a crowd](#bladestorm-in-a-crowd)
- [The night shift](#the-night-shift)
- [A day in ten seconds](#a-day-in-ten-seconds)
- [A camp fight, phone on its side](#a-camp-fight-phone-on-its-side)

## The opening shot

[![The opening shot](opening-shot.jpg)](opening-shot.mp4)

Video: [opening-shot.mp4](opening-shot.mp4), 7 s, portrait 402x874, 1544 KB.

- **What:** After Start: the letterboxed fly-over of the Crate Fields' stack and chimneys, a cut to Brasswick's rooftops, then control hands over in the plaza and the hero walks toward Yardmaster Odell as his Talk prompt appears.
- **Where:** A fresh save: Start on the title screen.
- **Why:** The first seconds of play are a fly-in over Brasswick that hands over to the hero (src/systems/intro.ts; the brief's "wow from the very first frame").

## Sword string into a finisher

[![Sword string into a finisher](sword-string-finisher.jpg)](sword-string-finisher.mp4)

Video: [sword-string-finisher.mp4](sword-string-finisher.mp4), 7 s, portrait 402x874, 1785 KB.

- **What:** A three-hit saber string opens Shift Boss Slag. The Finish prompt calls the close camera for the final blow, then control returns beside the Rivet Row gate.
- **Where:** Shift Boss Slag outside the Rivet Row gate (185, -68), with a Shop Blade at level 14.
- **Why:** Lights chain a string, a breaker fills the stagger meter, Broken under a quarter health offers the finisher (docs/COMBAT.md).

## A rifle, aimed in first person

[![A rifle, aimed in first person](rifle-first-person.jpg)](rifle-first-person.mp4)

Video: [rifle-first-person.mp4](rifle-first-person.mp4), 8 s, portrait 402x874, 659 KB.

- **What:** Rook sights a crawler on the berth and fires four times. The reticle follows the moving machine.
- **Where:** Pallet Docks, looking down the open berth at a Pallet Jack.
- **Why:** A scoped round and its impact can be followed from the same view.

## A perfect dodge into a counter

[![A perfect dodge into a counter](dodge-counter.jpg)](dodge-counter.mp4)

Video: [dodge-counter.mp4](dodge-counter.mp4), 6 s, portrait 402x874, 999 KB.

- **What:** A Pallet Jack charges along the stone road. Rook dodges the forks and lands the counter as the crawler runs through.
- **Where:** Crate Fields road (55, 4), at the east approach to Brasswick.
- **Why:** A perfect dodge slows time; an attack within 0.6 s is a counter: a sure critical with x3 stagger (docs/COMBAT.md, Player moves).

## An elite mechanic and its answer: Gatecrasher

[![An elite mechanic and its answer: Gatecrasher](elite-gatecrasher.jpg)](elite-gatecrasher.mp4)

Video: [elite-gatecrasher.mp4](elite-gatecrasher.mp4), 9 s, portrait 402x874, 2240 KB.

- **What:** The Gatecrasher holds the freight gate at Pallet Docks. Rook closes on its brood as the protective shell lights up around the machine.
- **Where:** Gatecrasher at the band 1 gate (65, 74); level 6.
- **Why:** Gatecrasher is shelled (x0.2 damage) while two or more larvae live; the answer is a sweep that clears them (docs/COMBAT.md, Gate elites).

## The Vault Warden's exam

[![The Vault Warden's exam](warden-exam.jpg)](warden-exam.mp4)

Video: [warden-exam.mp4](warden-exam.mp4), 10 s, portrait 402x874, 1029 KB.

- **What:** The Vault Warden's exam: red sweep lines cross the floor, the hero answers between them, the Warden is hit and ends BROKEN with the Finish button up.
- **Where:** The Training Vault, the Warden's hall; phase 3 below a third of its health.
- **Why:** Exam: Final. Three of eight pillar lamps light in order; strike them in that order to break the Warden (docs/COMBAT.md, Vault Warden phase 3).

## The Crate Titan's planted fist

[![The Crate Titan's planted fist](titan-fist.jpg)](titan-fist.mp4)

Video: [titan-fist.mp4](titan-fist.mp4), 10 s, portrait 402x874, 1864 KB.

- **What:** The Crate Titan's planted fist: the arena wide, then the fist lands, PLANTED FIST is marked, the hero hits it, the Titan topples (TOPPLED) and gets up.
- **Where:** The Titan's arena; phase 1.
- **Why:** A fist slam leaves the fist planted for 2.6 s, glowing amber; a full punish on it topples the Titan (docs/COMBAT.md, Crate Titan phase 1).

## Riding the horse

[![Riding the horse](riding.jpg)](riding.mp4)

Video: [riding.mp4](riding.mp4), 8 s, portrait 402x874, 2073 KB.

- **What:** Out of the riding course gate at a gallop: the lap timer starts, rings are taken and missed (MISSED RING +2 s), the lake beside the track, low sun.
- **Where:** The riding course (-125, 82), loaner horse from the stable.
- **Why:** A mount with weight and a gallop camera (src/world/west/mounts.ts, src/world/west/riding.ts).

## The zipline into town

[![The zipline into town](zipline-into-town.jpg)](zipline-into-town.mp4)

Video: [zipline-into-town.mp4](zipline-into-town.mp4), 10 s, portrait 402x874, 1922 KB.

- **What:** Riding the zipline from the west hill over the wall into Brasswick: autumn trees and the town walls slide past, the drop onto the street at the end.
- **Where:** The tower at (-52, 30 m up, -159) down into Brasswick.
- **Why:** Speed and a composed arrival over the town (golden frame 20).

## Storm hour

[![Storm hour](storm.jpg)](storm.mp4)

Video: [storm.mp4](storm.mp4), 8 s, portrait 402x874, 1322 KB.

- **What:** Rain catches the light from shop windows and street lamps as Rook runs across the wet cobbles of Brasswick.
- **Where:** Brasswick plaza in the storm; Storm Hour lasts until four beacons are lit.
- **Why:** Rain, lightning, wet ground and thunder across the zone (src/world/environment.ts, src/gfx/rain.ts).

## Town life in Brasswick

[![Town life in Brasswick](town-life.jpg)](town-life.mp4)

Video: [town-life.mp4](town-life.mp4), 9 s, portrait 402x874, 2063 KB.

- **What:** Weak: no townsfolk cross this street in the take. A slow walk through the market and along the houses: stalls, awnings, a cart, the lamps along the wall.
- **Where:** The market street (-45, -24).
- **Why:** A town full of people: townsfolk at their work, smiths, adventurers passing (src/systems/npcs.ts, src/systems/living.ts).

## The hoverboard

[![The hoverboard](hoverboard.jpg)](hoverboard.mp4)

Video: [hoverboard.mp4](hoverboard.mp4), 8 s, portrait 402x874, 1789 KB.

- **What:** Rook rides the concrete lanes, passes a grind rail and takes the board along the park fence.
- **Where:** The hoverboard park (-67, 187); the board rack at (-40, 159).
- **Why:** Kickers, a halfpipe, rails and a bowl (src/world/west/hover.ts).

## Bow: a full draw

[![Bow: a full draw](bow-full-draw.jpg)](bow-full-draw.mp4)

Video: [bow-full-draw.mp4](bow-full-draw.mp4), 6 s, portrait 402x874, 944 KB.

- **What:** Rook draws, sights the crawler, and looses two arrows across the berth.
- **Where:** The open berth in Pallet Docks, with a Trainer Bow and a Pallet Jack.
- **Why:** A full draw staggers a common robot. A bow in hand puts the view in first person, so the drawn bow and the impact share the frame.

## Overdrive: Meteor Drive

[![Overdrive: Meteor Drive](meteor-drive.jpg)](meteor-drive.mp4)

Video: [meteor-drive.mp4](meteor-drive.mp4), 6 s, portrait 402x874, 2050 KB.

- **What:** Meteor Drive: the leap, the crater on landing (METEOR DRIVE), robots thrown and Broken, dust settling.
- **Where:** Crate Fields; Rebar Pike, level 12, Overdrive full.
- **Why:** Each weapon spends the shared Overdrive meter on its own ultimate (docs/COMBAT.md).

## Bladestorm in a crowd

[![Bladestorm in a crowd](bladestorm-crowd.jpg)](bladestorm-crowd.mp4)

Video: [bladestorm-crowd.mp4](bladestorm-crowd.mp4), 7 s, portrait 402x874, 1603 KB.

- **What:** Inside the gauntlet court, Rook chains sword strikes through a pack of mites as their attack warnings spread across the paving.
- **Where:** Gauntlet court A, a wave of mites; level 18, Shop Blade.
- **Why:** Crowd combat in the gauntlet; the sword's ultimate clears a ring (docs/COMBAT.md).

## The night shift

[![The night shift](night-shift.jpg)](night-shift.mp4)

Video: [night-shift.mp4](night-shift.mp4), 7 s, portrait 402x874, 1638 KB.

- **What:** Headlamps and red attack warnings pick out a Night-Shift Crate Mite and Pallet Jack on the road. Rook closes with the saber.
- **Where:** Crate Fields road (40, 6) at 23:30; night-shift robots.
- **Why:** Some robots only come out at night, a little tougher, and must read in the dark (ZONE-DESCRIPTION.md).

## A day in ten seconds

[![A day in ten seconds](day-cycle.jpg)](day-cycle.mp4)

Video: [day-cycle.mp4](day-cycle.mp4), 10 s, portrait 402x874, 2165 KB.

- **What:** One fixed shot of the Crate Fields from dawn through noon and dusk to night in ten seconds: the sky, the light on the crates and the gate lamps changing.
- **Where:** Crate Fields road (30, 6) looking east; the clock run from 05:00 to 23:00.
- **Why:** Light, sky and fog follow the hour (src/world/environment.ts; docs/LOOK.md).

## A camp fight, phone on its side

[![A camp fight, phone on its side](fight-landscape.jpg)](fight-landscape.mp4)

Video: [fight-landscape.mp4](fight-landscape.mp4), 8 s, landscape 874x402, 2231 KB.

- **What:** A camp fight with the phone on its side: Crate Mites broken one after another by the Great Stack, the action cluster on the right.
- **Where:** Crate Fields beside Tallyline Post (80, 0); Crate Mites; landscape 874x402.
- **Why:** Landscape is a first-class layout: the cluster in the thumb corner, the middle kept for the game (docs/HUD.md, Layouts).
