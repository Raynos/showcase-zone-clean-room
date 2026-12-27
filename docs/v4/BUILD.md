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
