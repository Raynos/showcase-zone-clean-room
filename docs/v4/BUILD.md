# Cratefall V4 · Last Shift

**Local candidate, 27 December 2026.** The playable build includes the whole route through the end card. The evidence does not yet support a 9.0, a polish score of 9 or first place among the nine games. The [comparison](COMPARISON.md) identifies exactly which changes came after the first round. See [open faults](FAULTS.md) for the remaining release risks.

## Play and reproduce

Use the repository's Node environment and install the locked dependencies with `npm ci` on a fresh checkout. Run `npm run dev` for source, or `npm run build` followed by `npm run preview` for the production assets. Open the address Vite prints, start at medium quality with `?q=medium`, and choose **Enter Brasswick** in a new browser profile. The normal game preserves existing saves. The boosted profile is separate. Avoid the developer drawer, boosts or fast travel when judging a new player's first walk.

Follow the freight past the bell, walk up to Odell, and carry the first job out through the east gate. Keep the HUD on. Try the shop and the square from the opposite direction after the first turn-in. For a different test of the same assets, turn the phone while talking to a shopkeeper. Try night in the fields, rain on the docks, a horse on the western road, and the same room on two floors of the Training Vault. Finish a fight beside a crate and try the camera against both jambs of the gate.

## What changed

| Area | Implemented | What to check |
| --- | --- | --- |
| Brasswick | Morning light, freight flight, clock and dial, glazed workshops, trade emblems, flowers, moving fabric, street work and a changed town at the finish | First view, shadowed faces, the inn arch and the street after the last bell |
| Landscape | Separate district light, mountain spurs, material changes along the six cliffs, survey gear, road junctions and water works | Ground contact, movement through a fork, visibility from below and on the return |
| People | Rebuilt hero and townsfolk, layered cloth, armour, conversation poses and eyes, speech-driven mouths, gear and mounted motion | Talking through rotation, shadow and rain, gripping and stopping |
| Combat | Cover-aware lens, steering through close fights, weapon contact, directional charge warnings, boss answers and a supported roof throughout the Titan encounter | Test with a small enemy and a large enemy, including cases where Rook dies |
| Dungeons | Drowned Locks, High Workings and Training Vault have separate architecture and moving mechanisms. Lift, puzzle, exit, stair and checkpoint repairs | Take a wrong turn, leave mid-puzzle, fall, return, take the chest twice |
| Western courses | Stable, Rock returns, Range direction, missed grapples and hoverboard starts, landing and medal accounting | Leave a course and retry. A stationary jump and grab must pay nothing |
| Story | Thirteen main quests, staged actions and twelve skippable [films](FILMS.md), earned world changes, completion and optional overtime | Read the [journey checks](STORY-RUN.md) and [save rules](STORY-SAVES.md) before testing a legacy profile |
| Economy | Five clock repairs, visible fittings, new late field jobs, protected hand-ins, bulk purchase totals and actual receipts | [Pace and price model](../../tools/v4/economy.md) and buyer tests |
| Interface | Live objective handoffs, reserved space for faces, touch sizing, local and world maps, illustrated interiors, equipment preview | Rotate, use two controls, inspect a map with the marker off, and try an indoor exit |
| Sound | Six speaking roles, 89 captioned lines, 11 scored loops, 3 additional parts and 13 selected effects | [Cast and mix](CAST.md), [foley](FOLEY.md), skips, focus loss and offline playback |
| Runtime | Projection-aware far rendering, terrain and wall visibility, batching, shadow work, shader warm-up for the actual render target, pinned service-worker versions | Profile a cold start, enter a busy wave, repeat under load, then try two upgrades with an old tab still open |

## R15 · 27 December

**Local production build `96f78947`** uses `index-DwY964-b.js` and worker
`193b6f3e19ca`. It weighs 59,643,161 bytes. Medium reached play with
8.76 MiB in 156 requests. TypeScript, all **845 tests**, all 32 release
checks across four quality levels, 74 camera cases and 81 route legs
with wrong turns passed. The [walkthrough](https://cratefall-v4-last-shift.raynos.chatgpt.site/#r15)
uses staged play to show the eight changes. The latest [independent ten-minute
trials](PLAYTESTS.md#the-first-ten-minutes--r13) predate both R14 and R15.

### Eight things to try

1. **Find the road after a roll.** The camera rises over the cargo stack
   and eases in before a tight roll. After the last threat drops, press
   Route or N to face the next walkable leg. Six brass marks show the
   first few strides. A forward run can turn with the view on clear
   ground. Backing up and strafing keep their direction.
2. **Release one thumb while rolling with the other.** A swipe includes
   its last movement at release. A roll keeps the direction pressed
   between frames without adding a step after release. A new live
   direction wins. Repeat on both hands with short and long stick travel.
3. **Choose a moving machine.** Touch a mite as it pounces. The selection
   follows the body touched at the start of the tap. Tab cycles through
   the live fight. Manual selection uses gold and takes priority over
   automatic selection, which favours exposed larvae while the shell is
   closed. In Chrome touch emulation, 20 valid taps held their targets,
   including five that would have missed at release. Cover blocked one more.
4. **Get from Odell to the next paid job.** Walking a little past Odell
   keeps his prompt. Look for the road marks after the theft. If the
   next job needs another level, check Odell’s range offer. In a prepared
   level 2 save at 87/540 XP, the bell drill paid 180 once and Mind Your
   Aim paid 360. Rook reached level 3 with 87 XP and the bow.
5. **Read the contact.** A successful dodge makes the counter window
   visible. A reply that breaks armour puts the damage and break on the
   same hit. In a staged touch fight the first guard showed DODGED,
   then COUNTER · BREAK for 43. A glancing hit moves the health bar.
   Nearby defeats in a single sweep share an XP total.
6. **Recover a boss attempt.** Try the free road rematch at Gatecrasher
   or Big Pallet. If a reload puts Rook inside an empty post, the guide
   leads out until the boss can appear. When short of a level, look for
   an earned hand-in that covers the gap. The prepared 800 XP gap pointed
   to Dock Work for 1,030. The 100 XP gap pointed to nearby Dead Freight
   for 270. The player chooses whether to mark it.
7. **Open gear and enter a boss room.** Turn Rook, reopen a recent fitting,
   then change equipment. The four most recent views can be reused while
   the equipment and paint still match. The light meter stays on the GPU.
   Titan and Warden textures transfer in bands during the door fade.
8. **Bring the last shipment home.** The Vault shuttles wait for a rider
   lined up at the edge. All six staged phone crossings passed across
   both orientations. Restock on the Titan landing, watch the crew and
   jack orders on the boss bar and skip the collapse. The camera faces
   the strongbox. Take it there or let Brask [settle the freight](STORY-SAVES.md)
   once. A staged touch hand-in went from 478 to 7,978 scrip with the
   unopened box. Finish for now and a reload kept the stamped card and
   the payment. A separate skip ended with no delayed orders or burst of debris.

### Limits of the measurements

- **Camera.** Run `node --import tsx tools/v4/camp-controls.mts --wide --hz=30`
  at 30, 60 and 120 Hz, then repeat with `--reverse` for five other
  approach angles. Of 450 scripted fights, 449 cleared within 30 s. All 1,860 warnings started in view. The centre and world
  obstruction checks passed 63,389/63,396 warning samples. The largest
  single camera step was 3.36 m. The missed samples occurred in the
  60 Hz reverse roll at seed 273 and the 120 Hz counter at seed 77.
  These checks cannot detect a thumb, label or particle covering the
  attack. Repeat the entire group because each run reuses its world.
- **Counter timing.** In the same sweep, repeated attacks cleared 150/150
  at a median 7.06 s and cost a median 23 HP. Rolling cleared 149/150 at
  10.78 s among finishes. At 120 Hz the reverse approach at seed 307 left
  one of four machines alive. Following the roll with a counter cleared
  150/150 at 7.08 s. Both defensive scripts lost zero HP. The difference
  was how soon the player could head back to the road.
- **Frame time.** In a desktop Chrome first-camp sample, exposure reads
  fell from 31 in 248 frames to zero in 253 frames. Five repeat fittings
  took one read. A cold fitting still took 56 ms. In a paired Titan entry
  the largest frame gap fell from 182.2 to 42.4 ms. All 12 Titan and 11
  Warden texture levels matched. Forced bitmap failure used an 81.5 ms
  fallback. No sustained phone frame rate follows from these samples.
- **Offline.** Two Chrome tabs running V2 `eef6244` stayed pinned through
  worker activation. With the server stopped and the browser HTTP cache
  disabled, both the regular and boosted profiles continued twice from
  the installed release. Gatecrasher and Big Pallet stayed active in the
  correct slots. Levels, money and kits matched. The V2 bytes at the
  last save remained intact. Phone hardware and interrupted installs
  still need separate checks.
- **Gallery.** All 25 V3 desktop scenes were restaged at Ultra,
  3840 × 2400, on `feeb73c4`. There are 22 additional clean views and
  47 distinct PNGs. The later collapse skip and boss instruction fixes
  came after capture. The Titan image shows phase two. Use the gallery
  for composition and the play tests for control feel.

## R14 · 27 December

The local production candidate at `9cf6d185` serves `index-BgGE44cD.js`
under worker `99863b0a46b4`. It weighs **59,616,919 bytes**. Medium
downloaded 8.75 MiB in 156 requests before play. The build passed all 32
release checks. With the crowd fixture and handoff test at `cb4cce9`, the
same game passed TypeScript and **775 tests**. All 74 scripted camera cases
and 81 route legs with deliberate turns passed.

The [gallery and journal](https://cratefall-v4-last-shift.raynos.chatgpt.site)
previously showed all 25 V3 desktop scenes restaged on R14 at Ultra, 3840 × 2400.
There are also 22 views without the HUD. The menu, pack and controls
shots need their interfaces. All 47 originals had distinct file hashes.
The 25 scene records agree on world stamp `0e14f5b74ee20745` and have
no capture warnings. A before-and-after slider compares presentations
at different resolutions. Use the playtests for judgments about ordinary
play and the timing tools for performance.

### The first hand-in and the bell

One fresh run used Chrome touch emulation at 393 × 852, DPR 2, High.
The controller sent touch events from Enter Brasswick through Tally’s
payment, with no position changes or edits to the character. It could
read the HUD and game state. The [18-frame walkthrough](https://cratefall-v4-last-shift.raynos.chatgpt.site/#first-day)
also shows the separate range check and thumb settings.

1. Walk to Odell, accept First Day and leave the conversation. The camera
   follows the theft into the eastward chase. At the fountain the crate
   left the screen. Route recovered it from the same position. The next
   forward press went through the arch.
2. Follow the guard marker and watch Roll. The script read the cue, rolled
   through the bite and tapped the sword. The counter broke two mites for
   **40 and 42** with Rook still at **120 HP**. Rook took damage clearing
   the camp. Keep the first exchange distinct from the rest of the fight.
3. After the last mite, Rook faced the wall. Route pointed back to the road.
   Walk to Tally and collect. First Day paid 260 XP, 20 scrip and two kits
   about **3m 10s** after entering. This character had 294 of 300 XP and
   could take Four Hundred and Eleven immediately.
4. For the next check, place the same character at the Weapon Range bell.
   Wait for the signal, dodge and hit a dummy within seven seconds.
   The first success added 180 XP and took Rook to level 2 with 174 XP.
   Successful repeats in portrait and left-handed landscape stayed at 174.
   Change the device settings to Short and Steady. Exercise both thumb
   pads at once, then rotate. The movement control stayed on the right.

### Eight changes to check in play

| Player problem | What changed | How to challenge it |
| --- | --- | --- |
| A fight swings the view away from the road | Manual looks have priority. The lens holds the combat pair through a dodge and makes room for a second threat. | Reverse the approach, fight on a slope, then turn away with a target in reach. |
| Touch controls require too many corrections | Stick travel offers 40, 58 or 72 CSS pixels. Button drag starts after 4, 8 or 14. The two settings stay on the device. | Mirror hands, steer through a stance swap, lose capture and resume. |
| The right answer to a boss is hard to read | Gatecrasher and Big Pallet mark live targets and confirm a successful reply. | Switch from a larva to the shell. Try a roll with and without a follow-up. |
| Hits look the same through a guard | Blade contact, blocked blows and counters have different cues. The first guard commits at the Roll cue. | Step clear without rolling, attack early and miss, then hit on time. |
| Repeating the road after a defeat costs the next attempt | A defeat at either early gate offers a free, optional sheltered return and a separate supply choice. | Lose to an add, return with no kits, decline the purchase, then take the ordinary road. |
| The first detailed outfit costs a frame | A measured Rook upload of 20 MiB took 32–44 ms in one call. Five staged calls took 0.4–0.8 ms each in an early Chrome check. All twelve mip levels matched byte for byte. | Check total frame time, including work outside the upload calls, before inferring a speedup. |
| Repairing the bridge leaves little to do with it | After the wedge seats, haul the crew trolley to two cleats. Each tie persists and Ines recognises the work. Hob rejoins the crew. | Save after the first tie, reload, hand in the job and finish the optional work. |
| The player loses the box or returns short of the next level | The carrier runs around the fountain. Route follows the next walkable leg. The guard distance follows the actual mite. Tally gives the level gap and an option nearby. | Take the wrong gate, recover on foot, compare one kill with a camp clear and check Odell after the bow job. |

## R13 · 27 December

At `9ee658f0`, worker `e0037e38cf02` served `index-Br37SeuM.js`.
The 59,554,457-byte candidate passed 32 production checks. Medium
downloaded 8.72 MiB before play. The [short playtests](PLAYTESTS.md#the-first-ten-minutes--r13)
show where better input handling still left players disoriented.

- Returning the stick to its starting point stopped movement in 240 of
  240 overdrag probes. Quick presses between frames still delivered a move.
  A stance change kept the held stick and the first excess drag on Fire
  steered the view. Cancellation discarded the pending wheel selection.
- The same sword light reached the 5.83 m case at 30, 60, 120 Hz and
  variable steps. All four missed at 5.89 m. A queued reply could break
  a plate, a roll alone could not. Ranged sight follows this frame’s
  camera and muzzle cover can still block the shot.
- The integrated camera trial finished 450 active fights. It kept all
  1,839 warning starts visible but lost 28 later samples during one reverse
  roll. Five camera steps exceeded 2 m. At idle one start was obscured.
  All 27,360 sampled directional warning placements cleared the controls.
  These checks cannot certify physical thumb comfort.
- The shifted rock and return steering brought all 216 sampled rare Jacks
  home beside Benchmark. Of 4,290 wider stress routes, 31 pre-existing
  timeouts remained. That result leaves the general navigation risk open.

## R12.1 · 27 December

The change from R12 is confined to HUD layout. In wave three of the Gauntlet, the words **Back off the vent, then strike** could land underneath the wave counter. Safari caught it during the [R12 story run](STORY-RUN.md#safari-at-medium--r12). The target had gained a status icon and grown taller since the last measurement. Acquiring a target or changing an effect, instruction or label now invalidates the measurement before drawing the next frame. Updating the stagger bar alone can still use the cached size.

The production build from `2a400978` serves `index-DrZYESPn.js` under worker `d690df5f2cc7`. It weighs 59,530,315 bytes, 203 bytes more than R12. A second build matched every file. TypeScript, **646 automated tests and all 32 release checks** passed. Medium took 155 requests and 8.72 MiB through ready plus 500 ms. The worker installation inventory contains 248 entries. The [desktop gallery](#the-4k-scene-book) still shows R12. Three later [controller tests](../../tools/bot/tests/calibration.test.mjs) brought the repository total to **649 passes**. Those tests and the controller fix are separate from the game bundle.

### The Gauntlet warning

The [repeatable browser check](../../tools/v4/hud-wave.mjs) uses the real HUD with a synthetic Cinder. It checks the first frame of acquiring a target, adding one and three effects, clearing them, reacquiring the target and holding steady. It repeats at simulated steps of 30, 60 and 120 Hz. The vent instruction must be present with at least two CSS pixels between it or the target box and the wave timer.

| Layout | Too little space in R12 | Too little space in R12.1 | Smallest final gap |
|---|---:|---:|---:|
| 12 desktop and emulated phone sizes in Chrome | 93 / 216 | 0 / 216 | 2.30 px |
| Safari at 402 × 714 on the iOS 27.0 Simulator | 12 / 18 | 0 / 18 | 2.88 px |

In Safari, three effects moved the timer from 10.69 px inside the warning to 3.31 px below it. These are layout measurements. A [separate test](../../tests/hud-wave.test.ts) checks how often the HUD measures a steady target. Use a disposable profile at `?dev&hud-fixture` with the production module loaded. Wait for the HUD and fonts, evaluate `auditWave` from the linked file in that page and close it afterwards. The fixture disables saving and replaces the current combat display.

## R12 · 27 December

R12 serves `index-Bp1t3rHC.js` under worker `70ed0e6a6f1e` from `c2f75a7f`. The 59,530,112-byte build passed the type check, **643 automated tests and 32 production checks**. A fresh build matched every output file. Medium transferred 8.72 MiB in 155 requests through ready plus 500 ms. All 248 installation entries resolved. A return visit launched through the worker. The [WebKit walk](SIMULATOR.md#webkit-opening-route--27-december-2026) reached dialogue in both layouts. The [scene book](#the-4k-scene-book) was recaptured from this build. All 25 desktop IDs matched V3. All 47 PNGs were distinct, 3840 × 2400, at Ultra with the same world stamp.

### Opening combat results

The root test command found 643 tests, including the scene, save, equipment, buyer, input, horse and art checks. With the same snapshot, all **81 guided legs** including wrong turns and all **74 camera cases** passed. The eight combat probes counted a clear line to both centres on 744/744 tracked samples and 319/319 warning samples. These short probes exercise fewer approaches than the first-camp sweep below.

The wider probe uses the starting sword at five camps. Each has ten approaches with the follow camera, split between 393 × 852 and 852 × 393. At each start the controller attacks repeatedly, dodges or follows a dodge with a counter. A separate idle character stands for 30 seconds. The tests check projected centres against the inner 96% of the view and cast rays against solid scenery and camera walls. They omit interface elements, animation detail and particles. Frequencies are simulation steps, independent of display speed.

| Steps per second | Active clears | Wind-ups clear at onset | Samples in wind-up | Attacker outside | In frame behind cover | Peak turn per step |
|---|---:|---:|---:|---:|---:|---:|
| 30 | 150/150 | 612/612 | 9,274 | 0 | 5 | 4.87° |
| 60 | 150/150 | 606/606 | 17,620 | 20 | 0 | 2.44° |
| 120 | 150/150 | 644/644 | 36,376 | 10 | 23 | 1.22° |

Every active attack warning started in view. **30 samples later left the frame** and 28 were behind scenery. Eleven of the off-screen samples happened while the player was vulnerable. Rook’s centre stayed on screen, with a blocked line once at 30 Hz. All 150 idle starts survived. Of 1,179 idle warnings, one at 30 Hz stayed behind scenery for its entire duration (seed 15). Fast movement along the viewing axis still needs visual checking. A single active step moved the lens as much as 5.03 m.

At 30 Hz, repeated attacks took a median 7.52 seconds for a camp, with 1,229 HP lost across 50 starts. Rolling took 10.34 seconds, countering 7.25. Neither evasive strategy took damage. Only 30 of 50 attack-only starts lost the intended 18–36 HP. The separate three-seed encounter check saw 8/15 in that range. Its 15 idle characters all survived with at least 22 HP. Responding to Gatecrasher’s attacks won all three fights in 38.6–49.93 seconds. Holding attack lost all three in 20.6–27.27 seconds. These controllers can read machine state. A newcomer may struggle to identify the same cues.

```sh
for hz in 30 60 120; do
  for side in '' --reverse; do
    node --import tsx tools/v4/camp-controls.mts --wide --hz="$hz" $side
    node --import tsx tools/v4/camp-controls.mts --wide --hz="$hz" $side --idle
  done
done
node --import tsx tools/v4/combat.mts --seeds=11,42,73 --json
```

### Read the fight

In the opening field a pair of ordinary hits for 18 and 17 used to float across the mite. Now a single **35** appears with **2 hits** below it. This combines at most six close hits of the same kind on one target, with less than 470 ms between updates. Weak spots, status words, critical hits, finishing shots and damage to Rook have their own feedback. The layout keeps room around Rook, the tracked opponent and attackers preparing to strike. It reuses the previous position when that still fits.

For the [comparison](https://cratefall-v4-last-shift.raynos.chatgpt.site/#road-test) a local Chrome harness replayed two layouts on the same combat frames. Six staged fights used desktop and emulated touch at 1440 × 900, 393 × 852 and 852 × 393. At 30 Hz it measured text boxes above 30% opacity against projected centres. An overlap with a centre is an obvious obstruction. Passing the test still leaves hands, weapons, particles and silhouettes to check visually.

| Same frames, two layouts | Earlier | R12 pilot |
|---|---:|---:|
| Frames with floating feedback | 1,456 | 1,456 |
| Text crossing Rook’s centre | 88 | 0 |
| Text crossing a tracked or attacking machine’s centre | 82 | 0 |
| Labels with no room that frame | 33 | 1 |

A second set of 1,642 frames compared the pilot to the final preference for a nearby free position. Both kept the two centres clear and both ran out of space four times. The median jump when a matched label changed position fell from 77.1 to 40.3 CSS pixels. Jumps over 100 pixels fell from 84 to 15. These are estimates from matching text between frames. Camera motion and repeated labels can affect them. See the [label regressions](../../tests/damage-labels.test.ts) and [HUD tests](../../tests/ui-readability.test.ts).

### Keep a tuning until the player decides

During the R9 Simulator finish a tuning offer covered the Titan’s pylon cue. The fight could temporarily have no aggressive target. R12 checks the encounter, menus and player state separately. The short offer can disappear while the choice stays in **Pack → Gear**. Older saves can omit the copy count. Identical pending offers share a row, and a fourth distinct offer no longer pushes out the first. A fit sells only extras. The other action sells all copies in that row. Both use the value at the level where the player chooses. A weapon with no tuning still takes its first one immediately.

In a staged second phase the cue remained clear on desktop and both phone layouts, including a frame with ordinary aggro forced to zero. Back outside, fitting one of two copies took the wallet from 25 to 301. Selling the next three took it to 1,129. An earlier trial paid duplicate offers on pickup and upset two savings checks. Waiting for the choice kept the economy tests green. Both actions passed hit testing at 320 × 568, 568 × 320, 393 × 852, 874 × 292 and 1440 × 900. The smallest panels show the payout below the verb. See [tuning offers](../../tests/tuning-offer.test.ts).

### R12 frame pacing

The [fixed Medium route](#fixed-resolution-performance) ran in Chrome 157 on an Apple M5 Pro. The test kept the drawing buffers at 603 × 1311 and 1311 × 603. There were 36 checkpoints per row, 18 warm frames and 36 measured frames per checkpoint after launch. All 144 controls and all four deliberate faults checked out. Each row includes 1,260 play frames. The peaks include transitions. The geometry stayed under 280 calls and 900,000 triangles throughout these samples.

| View | CPU | Play p50 / p95 / p99, ms | Worst play gap, ms | Gaps over 100 ms, play / whole route | Peak draws / triangles |
|---|---:|---:|---:|---:|---:|
| Portrait | 1× | 16.6 / 22.9 / 26.6 | 121.8 | 1 / 4 | 164 / 824,751 |
| Landscape | 1× | 16.6 / 22.4 / 24.0 | 24.7 | 0 / 2 | 203 / 825,574 |
| Portrait | 4× slowdown | 22.6 / 40.8 / 49.0 | 94.2 | 0 / 13 | 163 / 825,145 |
| Landscape | 4× slowdown | 25.1 / 46.2 / 55.9 | 90.9 | 0 / 14 | 203 / 825,283 |

The repeat with detailed profiling disabled ran landscape first. At 4× the p95 interval was **40.4 ms portrait and 44.4 ms landscape**. R9 measured 38.8 and 50.6 under that protocol. Neither meets 16.7 ms. No measured play interval exceeded 100 ms in that repeat. The full runs had 27 such gaps, including start, warm-up and travel. Titan phase p95 ranged from 22.0 to 28.0 ms. Its largest JavaScript heap sample was 385.42 MB. This omits GPU resources and other process memory. Both measurements used the shared Mac. Differences between single runs can reflect machine load or cache state.

The local records `run-GzT8Um` and `run-wmFAHx` have manifest SHA-256 `fc9271cc9e029bece13e2fd64ff64f3ef8e0a739821cc716b0f0b5016cf39144`.

## R10 and R11 · 27 December

### Keep a pounce in sight

R10 (`57ad52cb9ea4`, `6bf555ab`) lets the third-person camera give the next threat room before it begins its leap. Manual steering takes priority. Two trunks and two crate piles moved clear of the first approaches. The screen and the way forward can disagree. A jumping mite could see Rook through a gap while the camera saw a plank. R11 (`0d5c8bd78e99`, `f2ddca88`) gives that attacker time to step into view when the camera is following combat. One orbit takes at most two seconds, or three for a hidden jumper the lens is catching up with. It can close the gap until four seconds. Looking away cannot hold the entire pack indefinitely.

In a paired 30 Hz sweep the largest single camera turn dropped from 125.57° on R9 to 10.91° on R10 and 4.87° on R11. A late pounce in one 120 Hz case still lost 66 of 66 warning frames before the approach fix. The climb beside Gallery 1 and a low tunnel also caught the lens. Two problem traces with jumps of 48.77° and 50.93° stayed under 4.88° on replay. Some straight movements toward the player remain sudden.

Burrows in **Count the Holes** now close where the player acted. The open rim, visible eyes and the fitted lid distinguish the two states. A keyboard and two touch layouts tested cancelling the first action, then sealing 3 → 1 → 2 and coming back. The R11 build passed 636 automated tests. Local Chrome samples found both centres in the inner 96% of the frame on 389/389 desktop attack frames and 389/391 portrait frames. The last two misses were in one bite. A camera projection alone cannot verify that the player understands a warning.

## R9 · 27 December

Worker `d2e88add3b53` serves `index-Blj8Wx-b.js` from `54d04dc6`. All 622 automated tests, the type check and all 29 production checks passed. The build weighed 59,521,177 bytes. Medium used 8.71 MiB in 155 requests through ready plus 500 ms. There were 248 install entries. The 81 guided legs with turns, 74 camera cases, 36 encounter records and eight combat projection records matched R8. One of 789 tracked samples still put the opponent’s centre outside the screen. A centre inside the screen cannot guarantee a clear view of the fight.

### Countering Big Pallet

The [four R6 hours](PLAYTESTS.md#four-fresh-hours--r6) exposed two problems in the same fight. Players could read the forks but lose their bearing or miss the return hit. R9 gives the player three distinct decisions.

1. **Dodge.** In the final 0.4 s, a roll without a direction tries the nearest clear side of the charge. It checks the floor, grade and obstacles every half metre for seven metres and can try the opposite side. Choose a direction to override it.
2. **Turn.** Tap Turn or press N to look back. The camera accounts for both the roll and the skidding machine. Dragging cancels the turn. With reduced motion it takes one instant bearing along the slide. Free aim and unassisted rolls still work.
3. **Counter.** The attack button and the boss bar show the remaining opportunity. At range, line up the crosshair to get the cue. A short tap on a Bolt Driver counter fires three free bolts. Hold to continue at normal cost. A change of stance cancels a pending burst. The [combat notes](../COMBAT.md) cover the exact timing.

In one 320 × 568 trial the reticle crossed the cab for just one frame. The eye camera nodded towards the tyres during the roll. A shot at the old position hit without breaking the plate. The camera now levels during a requested return turn. A separate fault let one short counter tap also fire a normal bolt. The normal repeat waits until the free burst is over. The [regression tests](../../tests/v4-combat.test.ts) cover the two inputs, interruption and a fresh swap attack.

The production repeat broke the plate in **40 of 40 trials**. Sixteen used no steering across 13 weapons. Six used left input, six right input and twelve repeated with reduced motion including six with mirrored controls. All 15 trials starting with 18 rounds kept 18. An earlier mirrored test hit the Aim button because the fixture still used the original stick position. The corrected test uses the mirrored stick.

These were staged Chrome fights. The script placed the player at level 5 by the docks, equipped the weapon, cleared nearby enemies and started the ram. It used keyboard and mouse at 1440 × 900 or emulated touch at 402 × 874, 874 × 402 and 320 × 568. It could read the incoming charge, the available counter and the object under the reticle. The result tests that an intended input works. To test recognition, give a fresh player the same encounter without instructions and record their first three attempts.

### Uploading the painted models

The R8 frame trace put several square hitches inside texture uploads. On Google Chrome, R9 can decode paint as a bitmap with explicit orientation, colour and alpha settings. It releases each temporary bitmap on upload, disposal or after 12 seconds, with an ordinary image available as a fallback. Blocking bitmap decoding on Rook still reached Odell with full paint. Unused weapon paint would otherwise have held roughly 69–82 MB in the measured starts.

- Two WebGL readback passes in desktop Chrome matched every channel on all 33 maps with both RGBA8 and sRGB storage. The same conversion in iOS Simulator Safari changed colour channels in 18 of 19 tested character maps by up to 42 out of 255. Safari keeps its earlier path.
- The paired Medium approach to Odell measured cumulative post-start texture uploads of 248 → 54 ms on desktop (17 maps) and 229 → 49 ms in the phone layout (16 maps). The test skipped the arrival after starting from the title. It used Chromium on the same Mac. It still saw early gaps of 164 and 147 ms. The totals cover only the upload calls on the test Mac.

### Interrupting a film

The [scene suite](../../tests/scenes.test.ts) passed all 16 checks against R9. It exercises the game director, state and 3D scene with a simulated document and voice callback. It can check which words the game puts on screen and when playback stops. It cannot measure what a listener hears on a phone.

- All twelve previews lost focus or rotated during a partial hold to skip. Each kept its first line, discarded the partial hold and could still be skipped deliberately. The same line appeared when the voice callback was missing.
- Each of the nine outdoor scenes survived death, travel and a reload of the stored scene state. After a deliberate skip, the scene stayed finished and experience, pack and scrip matched their starting values.
- The Warden and Titan introductions waited for the correct room on re-entry. The Warden also restarted after death. A separate interrupted Release check covered the cleared hall and one-time payment.

Run `node --test --import tsx tests/scenes.test.ts` for these checks. The [journey audit](STORY-RUN.md) compares saved characters across actual Safari reloads.

### R9 frame pacing

The [fixed Medium route](#fixed-resolution-performance) ran on Chrome 157 on the M5 Pro. All 144 checks passed their controls. Each orientation kept the same picture size as R8, 603 × 1311 or 1311 × 603. Each row includes 1,260 play frames. The peaks include launch and transitions.

| View | CPU | Play p50 / p95 / p99, ms | Worst play gap, ms | Gaps over 100 ms, play / whole route | Peak draws / triangles |
|---|---:|---:|---:|---:|---:|
| Portrait | 1× | 16.7 / 22.5 / 24.2 | 107.6 | 1 / 4 | 164 / 824,485 |
| Landscape | 1× | 16.7 / 20.8 / 21.1 | 21.6 | 0 / 2 | 202 / 825,295 |
| Portrait | 4× slowdown | 24.5 / 43.4 / 57.4 | 94.0 | 0 / 13 | 162 / 824,606 |
| Landscape | 4× slowdown | 25.3 / 46.3 / 56.6 | 93.3 | 0 / 16 | 204 / 825,299 |

The maximum time spent inside texture uploads per sampled play frame in the square fell from 95.3 to 3.6 ms in the 4× portrait comparison and from 87.7 to 2.2 ms in landscape. R8 saw three gaps over 100 ms in the two 4× play samples. R9 saw none there. The only instrumented gap over 100 ms during sampled play was at 1× in the square. The adjacent callbacks took 6.3 and 11.4 ms, so that observation does not identify the cause. The two 4× p95 values were within 0.1 ms of R8. **The 16.7 ms target remains open.**

With detailed profiling disabled, 4× play p95 reached 38.8 ms portrait and 50.6 ms landscape. The R8 equivalents were 39.9 and 44.5 ms. None of the 2,520 sampled play frames had gaps over 100 ms. Including the cold start, warm-ups and transitions, 28 gaps exceeded 100 ms over the two circuits. Across the six Titan samples p95 ranged from 22.2 to 27.0 ms and the highest sampled JavaScript heap was 377.80 MB. This excludes GPU and other process memory. The two runs on the shared Mac, `run-55rLZ0` and `run-DIsfwt`, share build manifest SHA-256 `43403b8af064280e4eaca43fdbebfdd97c6a457be02a1d00cdf323bf2b949895`.

## R8 · 27 December

Worker `96a8bbef292c` serves `index-YX7iTuW_.js`. The world stamp remains `d1bef3c3b9e9eb67`. R8 follows the four [unaided R6 hours](PLAYTESTS.md#four-fresh-hours--r6). No fresh player has scored these changes.

- **Checks.** TypeScript, 608 automated tests and all 29 production checks passed. The build weighed 59,517,266 bytes. The Medium test transferred 8.71 MiB in 155 requests by the ready mark plus 500 ms. All 248 install entries were present. The Vault, arena, all nine painted robot families and a launch through the installed worker passed.
- **Travel and combat.** All 81 guided routes including wrong turns and all 74 camera cases passed. The four held directions had zero drift. The combat projection and 36 encounter records matched R7 byte for byte. The live dock check below caught a fault those projections missed.
- **Benches and shops.** Sitting at the square or an outpost now offers the local time, a way to leave, and the nearby speaker when available. Time advances only after choosing to wait. Tests cover an interrupted gesture, a different finger, a dismissed panel, a vanished speaker and a second reward claim. On a desktop and three emulated touch sizes the development check kept the day when choosing Talk, advanced from 07:30 to 20:36 on request and paid the board’s 15 scrip once.

### Fighting under the crane

In the R6 hour Beech lost a fighter behind the gantry. In a staged portrait fight at (58.12, 114) facing 11π/6, the earlier follow camera entered the suspended load in 167 of 234 frames. Both fighters still projected onto the screen. R8 raises the road hoist and brake rule by 1.24 m, shortens the falls, keeps the sheaves inside the truss and gives the lens a volume for the parked container. The minigame takes over the view when the trolley moves. Normal travel, shots and the other crane retain their existing collision rules.

In the R8 repeat the lens entered the container in **0 of 232 frames**. The Pallet Jack, the blade hits and the incoming forks were visible. Both runs started in the same place. Their damage and timing varied. A separate sweep of 1,344 poses, two layouts combined, tested 24 frames per pose. The number of frames with a lens inside the container fell from 245 to zero, blocked lines to Rook from 566 to zero and to the opponent from 668 to one. Six samples crossed a conservative screen margin. The sweep includes synthetic target positions. It cannot certify a full route.

For the interactive check, work the brake at (61.55, 113.3). The desktop run left the crane while it was moving. At 402 × 874 an early tap split the parcel and framed the offcuts. A fresh attempt at 874 × 402 hit the jaws and paid once. The reset between the two outcomes was staged. Test a continuous salvage run separately. See `tests/built-world.test.ts` and `tests/crane-order.test.ts`.

### Work removed from a frame

The HUD now samples viewport dimensions once at frame start. Hidden actor groups skip skeletal matrix updates in both the reflection and main cameras. A development replay checked 30 paired images across town, the Vault and the Titan. All matched. The median active-world matrix update fell from 0.45 ms to 0.13 ms in that sample. The rigid-only physics path runs Rapier’s pipeline directly and falls back to the normal world step when soft bodies exist. Its 240-step comparison included contacts, a moving platform, queries and reused handles. Keep `tests/rigid-step.test.ts` in the upgrade checks for Rapier.

### R8 frame pacing

Commit `9e8e4e0` used the [same four cells and method as R7](#fixed-resolution-performance). Each cell had 36 checkpoints and 1,260 sampled play frames outside the opening check. Every instrumented control passed. Medium stayed at 603 × 1311 portrait and 1311 × 603 landscape through all 144 checks. Every measured frame fit 280 calls and 900,000 triangles.

| View | CPU | Play p50 / p95 / p99, ms | Worst play gap, ms | Gaps over 100 ms, play / whole route | Peak draws / triangles |
|---|---:|---:|---:|---:|---:|
| Portrait | 1× | 16.7 / 19.0 / 23.7 | 118.8 | 1 / 5 | 164 / 824,725 |
| Landscape | 1× | 16.4 / 23.8 / 24.5 | 34.9 | 0 / 3 | 203 / 825,673 |
| Portrait | 4× slowdown | 22.2 / 43.3 / 62.9 | 144.9 | 2 / 17 | 162 / 825,259 |
| Landscape | 4× slowdown | 24.7 / 46.2 / 55.5 | 139.8 | 1 / 22 | 204 / 825,411 |

**The 16.7 ms target is still open.** Against R7, the instrumented 4× p95 dropped by 3.0 ms portrait and 12.7 ms landscape. At 1× landscape it rose by 5.4 ms. With detailed profiling disabled the 4× repeat measured 39.9 ms portrait and 44.5 ms landscape, down from 41.7 and 52.0. That repeat's three long play gaps were in the square. The instrumented 4× square samples included three callbacks over 100 ms, each spending 88–95 ms in texture uploads. These were single runs on a shared Mac.

On the repeat, Titan phase p95 ranged from 22.2 to 34.5 ms. The highest reported JavaScript heap for sampled Titan play was 399.98 MB. This excludes other process and graphics memory. Local runs `run-OuBrxE` and `run-KcW0DA` have identical build inventories with SHA-256 `4d10d3003ac0913026a65b33a33ac965ac9ca1599525b3fdeeb1a32fa8954533`.

### Input and interruptions

Both [30-minute Simulator runs](SIMULATOR.md#r8-endurance-and-recovery--27-december-2026) finished on one document per mode. All 120 two-finger attacks released correctly. Both recovered from Home. Both also had long frames and a scale drop. The slowest installed frame interval lasted 1.428 seconds. A separate, intentional loss of the graphics context restored the same character after one reload.

### The 4K scene book

The [progress gallery](https://cratefall-v4-last-shift.raynos.chatgpt.site) uses the 25 desktop compositions in the V3 scene book. Each run loads a fresh document on a disposable loopback preview. The Ultra target is 3840 × 2400, with adaptive resolution off. A seeded clock and staged encounters fix the moment. The normal captures keep game overlays and cinematic framing. The 22 scenery views hide overlays and remove the cinematic bars on the final pass. The title, Pack and controls only have a normal view. The site serves full-size WebP copies. The original PNGs and camera records stay local.

```sh
MEDIA_SESSION=cf4gallery node tools/v4/gallery.mjs \
  http://127.0.0.1:5883/showcase-zone-clean-room/ "$OUTPUT"
```

The V3 desktop archive used Medium at 1440 × 900. Compare the presentation and framing, with the difference in quality and resolution in mind. For rankings use the [blind comparisons](COMPARISON.md). For timing use the [performance protocol](../../tools/v4/performance.md).

## R7 · 27 December

The production snapshot has worker `b27e04ee13e3`, entry `index-DoXUbwf1.js` and world stamp `d1bef3c3b9e9eb67`. The sources match commit `17c531f`. This snapshot follows the four [R6 hours](PLAYTESTS.md#four-fresh-hours--r6). Their scores apply to R6.

- **Production.** All 600 tests passed, including the first-person bow and Piercer counter checks. The 29 release checks passed across Low, Medium, High and Ultra, including nine painted robot families, the Vault, the arena and a return through the service worker. The release occupies 59,514,735 bytes. The Medium ready test transferred 8.71 MiB in 155 requests. The install inventory contains 248 files, with optional music and voices outside it.
- **Travel.** All 81 marker legs including wrong turns and all 74 camera cases passed. In four combat trials the selected target centre stayed on screen in 788 of 789 samples. Four movement-only trials held zero stick drift. Projection does not test foreground occlusion or both bodies at once.
- **Fights.** At base seeds 11, 42 and 73, all 15 stationary characters survived 30 seconds among the first five isolated packs. The narrowest margin was 1 HP. All 15 attack-only starts cleared. Ten took the requested 18–36 damage before healing. The three level 3 answers opened Gatecrasher three or four times and won in 41.93, 50.60 and 48.03 seconds. The three attack-only attempts died within 25 seconds. The probe positions a character for each fight.
- **Readability.** Five staged ranged responses to Big Pallet landed a plate break using a bow, Bolt Driver or rifle. Seven layouts checked the bow at rest and drawn. The centre 12% of width by 20% of height stayed clear of bow vertices in all 14 projections. On foot, a new character holds a steady direction. Follow movement and melee framing are separate preferences. Test the fork timing, the optional turn after a roll, and walking out of a crowd on both steering settings.

### Fixed-resolution performance

Chrome 157 ran on an M5 Pro with ANGLE Metal, Medium, in separate fresh profiles. Render targets stayed at 603 × 1311 and 1311 × 603. Each cell ran 36 checkpoints with 18 warm-up frames and 36 sampled frames. The pooled play column excludes the opening and has 1,260 samples per cell. Whole-route peaks include the transitions. All four injected controls were detected and excluded from play.

| Orientation | CPU | Play p50 / p95 / p99, ms | Worst play, ms | Gaps over 100 ms, play / whole route | Peak draws / triangles |
|---|---:|---:|---:|---:|---:|
| Portrait | 1× | 16.6 / 20.5 / 22.7 | 204.6 | 3 / 7 | 164 / 824,855 |
| Landscape | 1× | 16.7 / 18.4 / 18.5 | 32.7 | 0 / 4 | 203 / 825,687 |
| Portrait | 4× slowdown | 25.7 / 46.3 / 69.0 | 144.1 | 3 / 20 | 165 / 824,609 |
| Landscape | 4× slowdown | 31.0 / 58.9 / 78.4 | 141.1 | 3 / 31 | 204 / 825,557 |

**The geometry counts passed. The 16.7 ms timing target failed.** With the detailed profiler removed, the 4× play p95 was 41.7 ms portrait and 52.0 ms landscape. The five sampled play gaps over 100 ms on this repeat occurred in the opening square. Among Titan phases at 4×, p95 ranged from 29.6 to 42.2 ms. The largest reported Titan JavaScript heap was 387.96 MB on the repeat. It excludes graphics, network and other process memory. Sample lengths are short and input comes from the harness.

Local matrix runs `run-TVGpQD` and `run-NFE9C2` share production inventory SHA-256 `af6664b71fa7b9d2537e57ef3ceb1406fa50725c5dc9431c464bb56f29252f2c`. See the [runner notes](../../tools/v4/performance.md) for timing semantics. Use the same build on both runs.

```sh
node tools/v4/performance.mjs --build "$BUILD" --frames 36 --warm 18 --control
node tools/v4/performance.mjs --build "$BUILD" --frames 36 --warm 18 --bare --cells l4,p4
```

## Evidence from development builds

These measurements are deliberately attached to their own tests. A source change can invalidate a particular measurement. A release verdict requires a rerun on one frozen candidate.

- The first full regression snapshot after the camera and worker changes passed **313/313** with zero skips. It predates the antenna seating test. Type checking and the browser checks run separately.
- The route harness completed **81/81** expanded legs with turns. These are controlled input walks with prepared quest states. The separate combat harness exercised all three scope lookouts, shield answers and restart cases. The first steering replay held direction on all eight phone trials. The peak sampled rotation fell from 1,110 to 146.1 degrees per second. Both centres were framed on 720 of 736 tracked samples.
- A staged three-dungeon run used the same character with provisioned outdoor starts at levels 6, 9 and 11. All three bosses and chests worked. It included an overloaded hoist, a death at the Crown and two Vault falls. Subsequent tests covered the lower rail, four stair ramps, the 2 + 4 guide, a dive, a pit exit and replay.
- For 48 meadow stands and the associated wall, leaf and shadow work, 151 paired comparisons were pixel-identical. In the 288-heading town sample the peak fell from 359 draws to 248, with at most 818,447 triangles. A later busy Gauntlet sample fell from 310 draws and 1,200,639 triangles to 229 and 805,998. The Gauntlet changes passed 140 paired images and ten depth comparisons. These are local improvements. The quarter-speed frame-time target remains open.
- An installed Simulator page previously lost 62 points at the bottom and could move the attack button under a finger. On `54e5c937dd4f` the installed view held 874 points in portrait and 402 in landscape through rotation and Home. Both lower controls received down and up events. The short test still recorded foreground delays. See the [Simulator procedures](SIMULATOR.md).
- A normal and a boosted save imported into separate V3 slots. The earlier V2 bytes survived. Browser checks retained running tabs across an upgrade and an audio-only update, rejected a bad install and exercised cold and warm offline starts. A running legacy script cannot acquire a new update prompt until it reloads.

## Repeatable checks

Run these from the project root. Use a quiet host for timings. The test commands use disposable game state.

```sh
npm run typecheck
npm test
npm run build
node tools/release/check.mjs
ROUTE_TURNS=1 node --import tsx tools/v4/route.mts
node --import tsx tools/v4/route-camera.mts
node --import tsx tools/v4/camera-combat.mts
node --import tsx tools/v4/combat.mts --seeds=11,42,73 --json
node --import tsx tools/v4/economy.mjs --strict
```

The strict economy check includes sensitivity cases beyond the purchase test. Some are expected to report pace misses. For matched captures see the [performance matrix](../../tools/v4/performance.md), [cliff views](../../tools/v4/cliffs.md) and [reviewer calibration](../../tools/v4/judge.md). The [plan](../V4-MASTER-PLAN.md), [audit](REVIEW.md), [decisions](DECISIONS.md) and [test specification](TESTS.md) explain the target and how to judge it. Keep local builds private while the release checks remain open.
