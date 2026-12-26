# Cratefall V4 · Last Shift

**Local candidate, 26 December 2026.** The playable build includes the whole route through the end card. The evidence does not yet support a 9.0, a polish score of 9 or first place among the nine games. The [comparison](COMPARISON.md) identifies exactly which changes came after the first round. See [open faults](FAULTS.md) for the remaining release risks.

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
node --import tsx tools/v4/combat.mts
node --import tsx tools/v4/economy.mjs --strict
```

The strict economy check includes sensitivity cases beyond the purchase test. Some are expected to report pace misses. For matched captures see the [performance matrix](../../tools/v4/performance.md), [cliff views](../../tools/v4/cliffs.md) and [reviewer calibration](../../tools/v4/judge.md). The [plan](../V4-MASTER-PLAN.md), [audit](REVIEW.md), [decisions](DECISIONS.md) and [test specification](TESTS.md) explain the target and how to judge it. Keep local builds private while the release checks remain open.
