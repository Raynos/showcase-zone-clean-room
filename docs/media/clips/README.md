# Clips

Short gameplay videos, each 10 s or less, H.264 MP4 at 30 fps with no sound. Each is frame-stepped: the game runs on a fixed 60 Hz clock and is frozen for a screenshot every two simulation frames, so motion is smooth whatever the machine was doing. The poster frame links to the video. Portrait clips are 540 wide; landscape ones 540 high. Note that HUD fades and other CSS animations run on the wall clock and may look slightly faster than the game.

Re-shoot: `node tools/media/shoot.mjs clips/` (see `../README.md`). Captions live in `tools/media/clips.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Pim's forge](#pims-forge)
- [The arrival](#the-arrival)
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
- [The theft and the chase](#the-theft-and-the-chase)
- [The first roll and counter](#the-first-roll-and-counter)
- [A conversation with Odell](#a-conversation-with-odell)
- [The Drowned Locks: Old Barnacle breaches](#the-drowned-locks-old-barnacle-breaches)
- [The High Workings: the load on the Counterweight](#the-high-workings-the-load-on-the-counterweight)
- [A story film: the span comes down](#a-story-film-the-span-comes-down)
- [A story film: roll call](#a-story-film-roll-call)

## Pim's forge

[![Pim's forge](pims-forge.jpg)](pims-forge.mp4)

Video: [pims-forge.mp4](pims-forge.mp4), 6 s, desktop 1440x900, 536 KB.

- **What:** The forge bay of Pim's workshop from the street: the hearth alight, Pim at the anvil, a townsman walking past as the camera slides by.
- **Where:** The open working bay of Pim's workshop in Brasswick.
- **Why:** A masonry hearth gathers smoke into the roof stack. The hand-in bench and the smith share its street frontage.

## The arrival

[![The arrival](opening-shot.jpg)](opening-shot.mp4)

Video: [opening-shot.mp4](opening-shot.mp4), 10 s, portrait 402x874, 618 KB.

- **What:** A mail drone brings the last crate in over the hills. Rook says the papers read "Relief", Yardmaster Odell takes the spare hands, and the film ends behind Rook in Brasswick with Odell marked ahead.
- **Where:** A fresh save: Enter Brasswick on the title screen.
- **Why:** A new game opens on a 12 second film: the last freight in, the hero under it, the yardmaster asking for word from the company (src/systems/scene-script.ts, arrival).

## Sword string into a finisher

[![Sword string into a finisher](sword-string-finisher.jpg)](sword-string-finisher.mp4)

Video: [sword-string-finisher.mp4](sword-string-finisher.mp4), 4.6 s, portrait 402x874, 994 KB.

- **What:** Shift Boss Slag, plate cracked, takes a string of saber cuts until Finish comes up; the camera closes in, the last blow blows it apart, and Rook stands in the dust under the Rivet Row sign.
- **Where:** Shift Boss Slag outside the Rivet Row gate (185, -68), with a Shop Blade at level 14.
- **Why:** Lights chain a string, a breaker fills the stagger meter, Broken under a quarter health offers the finisher (docs/COMBAT.md).

## A rifle, aimed in first person

[![A rifle, aimed in first person](rifle-first-person.jpg)](rifle-first-person.mp4)

Video: [rifle-first-person.mp4](rifle-first-person.mp4), 5 s, portrait 402x874, 273 KB.

- **What:** Four scoped shots into a Pallet Jack on the road: the round flashes on its eye, plates fly off, it breaks, and the reload runs down on the trigger button.
- **Where:** The Crate Fields road, looking down it at a Pallet Jack.
- **Why:** A scoped round and its impact can be followed from the same view.

## A perfect dodge into a counter

[![A perfect dodge into a counter](dodge-counter.jpg)](dodge-counter.mp4)

Video: [dodge-counter.mp4](dodge-counter.mp4), 2.8 s, portrait 402x874, 559 KB.

- **What:** A Pallet Jack charges down its marked lane. Rook rolls late, Dodged comes up, the attack button offers the counter, and the blow lands as the machine runs past.
- **Where:** Crate Fields road (55, 4), at the east approach to Brasswick.
- **Why:** A perfect dodge slows time; an attack within 0.6 s is a counter: a sure critical with x3 stagger (docs/COMBAT.md, Player moves).

## An elite mechanic and its answer: Gatecrasher

[![An elite mechanic and its answer: Gatecrasher](elite-gatecrasher.jpg)](elite-gatecrasher.mp4)

Video: [elite-gatecrasher.mp4](elite-gatecrasher.mp4), 8 s, portrait 402x874, 1149 KB.

- **What:** The Gatecrasher opens and sets its larvae down, its shell shrugging off taps. Rook sweeps the brood away, the shell drops, and the first real blow goes in under the Pallet Docks sign.
- **Where:** Gatecrasher at the band 1 gate (65, 74); level 6.
- **Why:** Gatecrasher is shelled (x0.2 damage) while two or more larvae live; the answer is a sweep that clears them (docs/COMBAT.md, Gate elites).

## The Vault Warden's exam

[![The Vault Warden's exam](warden-exam.jpg)](warden-exam.mp4)

Video: [warden-exam.mp4](warden-exam.mp4), 9 s, portrait 402x874, 622 KB.

- **What:** The Warden asks its question: lamps light on the pillars, each right answer is called out, and the third breaks it. Rook runs in and cuts at it while Punish is on offer.
- **Where:** The Training Vault, the Warden's hall; phase 3 below a third of its health.
- **Why:** Exam: Final. Three of eight pillar lamps light in order; strike them in that order to break the Warden (docs/COMBAT.md, Vault Warden phase 3).

## The Crate Titan's planted fist

[![The Crate Titan's planted fist](titan-fist.jpg)](titan-fist.mp4)

Video: [titan-fist.mp4](titan-fist.mp4), 5.6 s, portrait 402x874, 598 KB.

- **What:** The Titan's ram slips and its fist comes down and stays down. Rook sprints to it, cuts at the grip, and the left lock lets go.
- **Where:** The Titan's arena; phase 1.
- **Why:** A slipping ram plants the fist; hits on it break the grip and set the jack free (docs/COMBAT.md, Crate Titan phase 1).

## Riding the horse

[![Riding the horse](riding.jpg)](riding.mp4)

Video: [riding.mp4](riding.mp4), 8 s, portrait 402x874, 820 KB.

- **What:** Along the lake shore at a gallop, through the hoops and over a row of bales, dust behind the hooves. Weak: the track is dark brown and fills the lower half.
- **Where:** The riding course by the lake (-172, 82), the loaner horse from the stable.
- **Why:** A mount with weight and a gallop camera (src/world/west/mounts.ts, src/world/west/riding.ts).

## The zipline into town

[![The zipline into town](zipline-into-town.jpg)](zipline-into-town.mp4)

Video: [zipline-into-town.mp4](zipline-into-town.mp4), 10 s, portrait 402x874, 1159 KB.

- **What:** Off the hill tower and down the wire into Brasswick: over the road and the weapon range, past the vista's name, to the landing by the Mainspring fountain.
- **Where:** The tower at (-52, 30 m up, -159) down into Brasswick.
- **Why:** Speed and a composed arrival over the town (golden frame 20).

## Storm hour

[![Storm hour](storm.jpg)](storm.mp4)

Video: [storm.mp4](storm.mp4), 7 s, portrait 402x874, 777 KB.

- **What:** Rain on Brasswick's square: lamps and shop windows shine in the wet stones as Rook runs past Odell, down the main street and under the town arch.
- **Where:** Brasswick plaza in the storm; Storm Hour lasts until four beacons are lit.
- **Why:** Rain, lightning, wet ground and thunder across the zone (src/world/environment.ts, src/gfx/rain.ts).

## Town life in Brasswick

[![Town life in Brasswick](town-life.jpg)](town-life.mp4)

Video: [town-life.mp4](town-life.mp4), 8 s, portrait 402x874, 1295 KB.

- **What:** Rook walks the main street in the morning light, past Chief Engineer Ines and the townsfolk at their posts, under the winged arch to the west gate.
- **Where:** The main street west of the square, from (-41, 1) toward the west gate.
- **Why:** A town full of people: smiths and traders at their posts, townsfolk walking their rounds (src/systems/npcs.ts, src/systems/living.ts).

## The hoverboard

[![The hoverboard](hoverboard.jpg)](hoverboard.mp4)

Video: [hoverboard.mp4](hoverboard.mp4), 7 s, portrait 402x874, 943 KB.

- **What:** Off a kicker, over in a backflip that scores 800 points, and away down the course.
- **Where:** The hoverboard park (-67, 187); the board rack at (-40, 159).
- **Why:** Kickers, a halfpipe, rails and a bowl; dodge in the air is a flip (src/world/west/hover.ts).

## Bow: a full draw

[![Bow: a full draw](bow-full-draw.jpg)](bow-full-draw.mp4)

Video: [bow-full-draw.mp4](bow-full-draw.mp4), 5 s, portrait 402x874, 403 KB.

- **What:** Two full draws from behind the bow: the limb bends, the arrow bursts on the Pallet Jack's eye, and gears spill out of it.
- **Where:** The Crate Fields road, with a Trainer Bow and a Pallet Jack.
- **Why:** A full draw staggers a common robot. A bow in hand puts the view in first person, so the drawn bow and the impact share the frame.

## Overdrive: Meteor Drive

[![Overdrive: Meteor Drive](meteor-drive.jpg)](meteor-drive.mp4)

Video: [meteor-drive.mp4](meteor-drive.mp4), 2.8 s, portrait 402x874, 475 KB.

- **What:** Overdrive with the pike: Rook leaps over the machines and comes down in a column of fire that takes the pack apart.
- **Where:** Pallet Docks, the quay under the crane; Rebar Pike, level 12, Overdrive full.
- **Why:** Each weapon spends the shared Overdrive meter on its own ultimate (docs/COMBAT.md).

## Bladestorm in a crowd

[![Bladestorm in a crowd](bladestorm-crowd.jpg)](bladestorm-crowd.mp4)

Video: [bladestorm-crowd.mp4](bladestorm-crowd.mp4), 3.4 s, portrait 402x874, 576 KB.

- **What:** Crate Mites close in from every side of the court and Rook spins through them, the blade drawing a ring of light and a number over each.
- **Where:** Gauntlet court I, a wave of mites; level 18, Shop Blade.
- **Why:** Crowd combat in the gauntlet; the sword's ultimate clears a ring (docs/COMBAT.md).

## The night shift

[![The night shift](night-shift.jpg)](night-shift.mp4)

Video: [night-shift.mp4](night-shift.mp4), 5.4 s, portrait 402x874, 973 KB.

- **What:** Violet lamps and red warnings on the dark road: Rook breaks two Night-Shift Crate Mites, then a Night-Shift Pallet Jack.
- **Where:** Crate Fields road (40, 6) at 23:30; night-shift robots.
- **Why:** Some robots only come out at night, a little tougher, and must read in the dark (ZONE-DESCRIPTION.md).

## A day in ten seconds

[![A day in ten seconds](day-cycle.jpg)](day-cycle.mp4)

Video: [day-cycle.mp4](day-cycle.mp4), 10 s, portrait 402x874, 1281 KB.

- **What:** One fixed view of the Crate Fields from before dawn through noon to night: the haze goes gold, then blue, then grey, and the gate lamps and the beacon come on.
- **Where:** Crate Fields road (30, 6) looking east; the clock run from 05:00 to 23:00.
- **Why:** Light, sky and fog follow the hour (src/world/environment.ts; docs/LOOK.md).

## A camp fight, phone on its side

[![A camp fight, phone on its side](fight-landscape.jpg)](fight-landscape.mp4)

Video: [fight-landscape.mp4](fight-landscape.mp4), 4.2 s, landscape 874x402, 1338 KB.

- **What:** A pack of Crate Mites with the phone on its side: the action cluster sits under the right thumb and the road stays clear while Rook breaks them, one on a counter.
- **Where:** The Crate Fields road (58, 4); Crate Mites; landscape 874x402.
- **Why:** Landscape is a first-class layout: the cluster in the thumb corner, the middle kept for the game (docs/HUD.md, Layouts).

## The theft and the chase

[![The theft and the chase](theft-and-chase.jpg)](theft-and-chase.mp4)

Video: [theft-and-chase.mp4](theft-and-chase.mp4), 10 s, portrait 402x874, 1775 KB.

- **What:** Tally counts four hundred and eleven; crate 412 has grown legs and trots off across the square. The film hands over and Rook runs after it, through the East Gate and out onto the Crate Fields road.
- **Where:** A fresh save, Odell's first job (Late Load): crate 412 goes, and the East Gate is open.
- **Why:** The first quest is a pursuit: a mite takes the last crate of the morning and runs for the gate (src/systems/courier.ts, scene-script.ts, theft).

## The first roll and counter

[![The first roll and counter](first-counter.jpg)](first-counter.mp4)

Video: [first-counter.mp4](first-counter.mp4), 3.4 s, portrait 402x874, 769 KB.

- **What:** A Crate Mite's ring closes, Rook rolls out of it, turns and cuts back until the machine breaks.
- **Where:** Crate Fields, one Crate Mite; level 1, the starting blade.
- **Why:** The first guard of the zone teaches one thing: roll as the ring closes, then strike back (docs/COMBAT.md, Player moves).

## A conversation with Odell

[![A conversation with Odell](conversation.jpg)](conversation.mp4)

Video: [conversation.mp4](conversation.mp4), 9 s, portrait 402x874, 356 KB.

- **What:** Yardmaster Odell gives Rook the first job of the day, the camera on the speaker and each line printed under the picture.
- **Where:** Yardmaster Odell in Brasswick (-36, 4), the first job of a fresh save.
- **Why:** A quest is taken in a scene: the camera on the speaker, each line spoken in the game and printed as it is said (docs/v4/CAST.md). The clip has no sound.

## The Drowned Locks: Old Barnacle breaches

[![The Drowned Locks: Old Barnacle breaches](drowned-locks.jpg)](drowned-locks.mp4)

Video: [drowned-locks.mp4](drowned-locks.mp4), 8.4 s, portrait 402x874, 470 KB.

- **What:** Rook waits on the red ring in the dry dock and rolls off it as Old Barnacle comes up through it; it lands on its back, shell open, and takes the blows.
- **Where:** The Drowned Locks under the Pallet Docks, the graving dock; level 6.
- **Why:** The boss hides in the flood and comes up on a red ring. Landed on dry stone it lies on its back, its shell open (src/world/locks.ts).

## The High Workings: the load on the Counterweight

[![The High Workings: the load on the Counterweight](high-workings.jpg)](high-workings.mp4)

Video: [high-workings.mp4](high-workings.mp4), 7 s, portrait 402x874, 691 KB.

- **What:** Rook stands where the block should fall, drops it and steps clear: it cracks the Counterweight's plating, and the opening lasts a few good blows.
- **Where:** The High Workings above Plumb Heights, the crown; level 9.
- **Why:** The boss is plated; the hoisted block follows the hero, so the answer is to stand where it should fall, drop it and step away (src/world/workings.ts).

## A story film: the span comes down

[![A story film: the span comes down](film-the-span.jpg)](film-the-span.mp4)

Video: [film-the-span.mp4](film-the-span.mp4), 8 s, portrait 402x874, 527 KB.

- **What:** "That pin's walking out." The pin goes, the span drops at one end with Hob on it, and Hob calls for a wedge.
- **Where:** The Pallet Docks, once Odell sends you to the fallen span (the quest The Big Pallet).
- **Why:** Short films carry the crew's story between jobs; this one puts a friend under the bridge you must hold up (src/systems/scene-script.ts, span).

## A story film: roll call

[![A story film: roll call](film-roll-call.jpg)](film-roll-call.mp4)

Video: [film-roll-call.mp4](film-roll-call.mp4), 8.4 s, portrait 402x874, 473 KB.

- **What:** The muster whistle sounds over the Arc Field. The board marked Below still carries one tag, and Captain Brask owns to it.
- **Where:** The Foreman's yard in the Arc Field, before the last shift boss.
- **Why:** The film before the Foreman: the muster whistle, and one tag still on the board (src/systems/scene-script.ts, rollcall).
