# Cratefall V4 · What to borrow from eight zones

26 December 2026 · Design comparison for builders. Keep this out of blind review packets.

**Start at the stable, the first mite and Odell’s counter.** In the eight merged reviews, nobody cleared 6 for clean traversal (W10) or working physics (P4). Cratefall tied both at 6. Its largest deficit was resident models (A6), three points behind Driftwood. A single walk from the square to the fields can expose a buried face, a bad turn, a hidden strike and a route that points through a wall. Repeat it on the way home after the town changes.

1. **Protect the player’s view and path.** Combine Nine Dragon’s combat framing, Pine Hollow’s treatment of posts, Sky Reach’s route legs and Nalati’s approach to the rider. Count actual danger on screen and the damage still in flight.
2. **Make relief legible without dialogue.** Carry the same damaged timber, stamp and jack shapes from the street to the hall. Put the next support in view before the old one releases. Let a returning player read the outcome from the workers and the skyline.
3. **Make a return worth seeing.** Pair a missed drop with its physical trace, a real purchase with a change to the clock, and a released shipment with a handoff. Keep the ordinary road and the aftermath in the test sample.

These are design proposals. I inspected local source, review text and archived frames. I did no live play, build or independent scoring. The working Cratefall checkout has concurrent changes over `eef6244`. Its file references below identify integration points. Each gap is historical or a question to test on a frozen candidate.

## What was measured

The table uses the latest numbered, merged zone review I found for each game. All dates are in December 2026. **Played** identifies the build named by that review. **Read** identifies the checkout used for source and frame references. All marks, including the overall, belong to the historical reviews.

| Game | Review | Played | Read | G | W | M | A | U | P | Overall |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| Brasscap | R3 · 25 | `5244717` | `9eb29ab1` | 7.33 | 7.83 | 7.42 | 7.38 | 6.80 | 6.50 | **7.21** |
| Driftwood | R3 · 22 | `a7e9b13` | `d11b1dd1` | 8.17 | 7.83 | 7.67 | 7.88 | 7.30 | 6.50 | **7.56** |
| Mossgate | R3 · 07 | `ae09fae` | `2d2738c5` | 7.17 | 7.25 | 7.17 | 6.88 | 7.20 | 6.00 | **6.94** |
| Nalati | R2 · 15 | `08bc26a` | `050ed27` | 6.33 | 7.17 | 6.25 | 6.00 | 6.00 | 5.83 | **6.26** |
| Nine Dragon | V1 R1 · 01 | `344f9b5` | `504c21f5c` | 6.50 | 6.92 | 6.25 | 6.00 | 5.70 | 5.50 | **6.14** |
| Pine Hollow | R2 · 04 | `035c546` | `ea37291` | 6.83 | 7.00 | 6.92 | 5.88 | 6.40 | 5.50 | **6.42** |
| Signal Dunes | R2 · 15 | `2cbb10a` | `55e07af` | 7.33 | 7.33 | 7.00 | 7.25 | 7.20 | 6.50 | **7.10** |
| Sky Reach | R2 · 17 | `e932bcd` | `8b1a98d` | 7.17 | 7.25 | 6.75 | 6.88 | 6.90 | 6.00 | **6.82** |
| Cratefall | [R3 · 03](../REVIEW-R3.md) | `f565b75` | `eef6244` + edits | 7.17 | 7.42 | 7.17 | 6.75 | 7.10 | 6.50 | **7.02** |

**How to audit.** Each game’s paths are relative to `../<lowercase-hyphenated-name>-clean-room/` from the Cratefall repo root. Cratefall is `showcase-zone-clean-room`. Read R2 at `docs/REVIEW-R2.md` and R3 at `docs/REVIEW-R3.md`, including the row notes and “Top ten gaps”. Nine Dragon’s archive is below. For a specific source, use the **Read** revision, for example `git -C ../driftwood-clean-room show d11b1dd1:src/render/palettes.ts`. Reviewers’ external capture directories were unavailable.

**Rubric.** Two reviewers played separately and a third merged judgments. I used each table’s merged column, including adjudicated disagreements. For each game I checked all 56 rows against the printed results. The overall mean weights six unrounded category means equally. Scored counts are graphics 6, world 12, MMO play 12, animation 8, interface 10 and polish 6. All nine omit U4 (real touch) and P6 (device frame rate). Unknowns stay unknown. The MMO rows describe in-zone play, with simulated participants in some games. They establish nothing about live concurrency, networking or shared persistence.

**What changed between samples.** Comparing the two commits’ `src/` trees gave no diff for Brasscap, Nalati, Signal Dunes or Sky Reach. That check excludes assets, tooling and deployment. Driftwood changed 23 files there, Mossgate 27 and Pine Hollow 118. Nine Dragon replaced the game. No review carries forward. The [master plan §11](../V4-MASTER-PLAN.md) also reports a reviewer model change on 25 December. A fresh baseline is needed for a V4 gain claim.

- **Nine Dragon** retains V1 at `dead-drop:project/archive/v1/REVIEW-R1.md` (tag `2b0fa1b27`). The 5.0 at `3af762f` in `dead-drop:project/archive/v2/reviews/r1-first-slice.md` covered 52 criteria, one muted reviewer and partly automated play. See `docs/v2/astra/REVIEW-MATRIX.md` and `docs/NEXT.md` for the distinction and outstanding city faults.
- **Pine Hollow** reports 6.07 on 55 scored rows at `f98a55d` in `docs/REVIEW-R4-INTERIM.md`. One reviewer disclosed prior exposure, scored U4 in emulation and used desktop P6. `NEXT.md` still requests blind play for V3.1.
- **Sky Reach** also records 7.24 at `9c70aa4` in `docs/reviews/V2-CANDIDATE.md`, an earlier internal panel with staged late play. **Driftwood** R3 P5 fell to 4 on a reported iPhone refresh, despite reviewer drafts of 7 and 5. P6 stayed unknown. Different routes, assists and evidence can move marks even on identical art.

## The higher bar

| Comparison | G | W | M | A | U | P | Overall |
|---|---:|---:|---:|---:|---:|---:|---:|
| Highest single category in this sibling sample | 8.17 | 7.83 | 7.67 | 7.88 | 7.30 | 6.50 | — |
| Highest sibling mark **per row**, then averaged | 8.17 | 8.08 | 7.75 | 7.88 | 7.60 | 7.00 | 7.7458 |
| V4.0 floor on every scored row | 8 | 8 | 8 | 8 | 8 | 8 | 8.0000 |
| V4.1 if the 22 selected rows reach 9 and the rest 8 | 8.67 | 8.33 | 8.17 | 8.50 | 8.40 | 8.67 | 8.4556 |

The synthetic 7.7458 combines different playthroughs. No game earned it. The best single overall was Driftwood’s 7.5569. V4.0 requires about **+0.44** over that result, **+0.98** over Cratefall R3 and **+1.50** in polish over the strongest sibling polish in this sample. The plan’s wider historical high of 6.67 for polish appears in Mossgate’s earlier `docs/REVIEW-R2.md` at `f985a3c`.

**Sensitivity check.** Removing Nine Dragon V1 changes no row high. Removing both V1 and Pine Hollow R2 changes only W8 (exploration), from 8 to 7. The traversal, collision and cast priorities survive either comparison. Treat these small, uneven samples as clues to where play breaks down. They cannot isolate the effect of any one feature.

- Cratefall R3 tied the sibling high on 22 of 54 measured rows and trailed on 32. The largest gaps were A6 (6 vs 9), G5 and W3 (7 vs 9), M5 and A3 (6 vs 8). W11 supply events and W5 bosses both tied at 8. Protect them.
- **39 rows** need improvement to reach the V4.0 floor, including 11 at 6. Even an all-8 result would exceed 17 sibling row highs and trail seven. The V4.1 targets equal 27 highs and exceed 27. W10, M7, U9, P2, P4, P5 and P7 each demand **two points above** the sibling high.
- **V4.2** asks for a displayed 9.0 and polish at least 9, with unrounded results retained. Historical U7 carried a single-zone cap of 8. V4 removes it for the two-map brief. Report this scope change with any U7 comparison. The map must earn its utility in separate trials.

| Where V4.1 exceeds every sampled review by two | CF R3 | Sibling high | Aim | Evidence that could overturn a good first impression |
|---|---:|---:|---:|---|
| W10 traversal and P4 physics | 6 | 6 | 8 | Reverse the route, miss the landing and jump off the bank. Try 100 awkward approaches per known trouble spot. Any wedge, float, hidden wall or rescue fails. |
| M7 combat | 7 | 7 | 9 | Replay a fixed pack with identical gear. Separate mashing, dodging and countering by damage taken before healing and ability to explain a loss. |
| U9 quest guidance | 6 | 7 | 9 | Reload at each job state. Compare the actual door, offer, reminder, tracker, pin, map and progress bar. Include the south gate and all three scope swaps. |
| P2 visible faults | 6 | 7 | 9 | Include the worst cuff, first-person bow and near wall. Any serious defect in a random clip stays open. |
| P5 stability and P7 completion | 7 | 7 | 9 | Interrupt rewards, travel and boss phases. Require the same inventory, chapter and obligations on return, then finish uninterrupted and interrupted routes on one candidate. |

## Sixteen ideas to test in Cratefall

Each pair links a sibling mechanism to a specific gap. Checks refer to [TESTS §§1–5](TESTS.md) and the [ordinary route in REVIEW](REVIEW.md). Additional stress cases and thresholds here are proposals. None has a pass result.

### Nine Dragon · Keep the next blow fair and visible

V1 R1 M7 (5) describes eight attackers when ranged attacks bypassed melee limits. The replacement city has a different director. Its handoff still records open edges and slow frames around the Well.

1. **Reserve a threat until its last impact.** `src/foes/director.ts:20–49,61–71` counts live tells, checks overlapping bursts and rejects lethal pairs. `src/combat/fight.ts:74,160` runs the pacing layer. Cratefall’s `src/systems/mobs.ts` releases a claim on recovery, schedules delayed rain and lobs separately and gives bosses an exception in `canAttack`.

   **Check** · Test a rivet still flying as a guard winds up, then a camp beside a drop. Count live sources from tell to expiry. Require one in the opening and at most two later in outdoor packs, no cross-camp wake, 30 s idle survival and 15–30% HP cost for a level-one masher before healing. Log boss hazards separately.
2. **Choose the shot after collision.** `pages/one/game.ts:161–167` runs `src/combat/framing.ts:227–237,299–306`, which scores candidate views using exposed body points, clearance and turn cost. For Cratefall’s `src/core/camera.ts` and `src/systems/engage.ts`, test the striking limb, Rook and dodge space against the final HUD at the Blast Wall, gate and grass. Give manual look priority.

   **Check** · Require both fighters in ≥95% of fight frames and every dangerous wind-up readable. At normal speed score contact on ≥8/10 hits per weapon **for each** small and large target, rising to 9/10 for A3. Include a second wind-up during hit-stop.

### Pine Hollow · Preserve the view and let the street react

R2 G4 (6) flagged foliage in the lens. The later V3.1 study in `docs/v3.1/RESULTS.md` distinguishes the playable encounter from its staged film. Judge the playable encounter.

1. **Protect two sightlines.** `src/game/occluders.ts:13–37,109` accounts for the drawn radius of thin uprights. `src/main.ts:840` passes the rider and talk target. Test a local cutaway around a lamp or post between the camera, Rook and Odell. Keep masonry solid in `src/core/camocc.ts`.

   **Check** · At 3, 5, 10, 15 and 20 m from bench and street the name and quest mark must stay overhead. Rotate through talk and back. Require zero covered faces, zero frames inside solids over ten awkward minutes per layout and no view through a wall.
2. **Make approach speed matter.** `src/game/crossing.ts:83–111` and `src/main.ts:924–926` separate a quiet crossing from flight after a sprint or shot and change timing after restoration. Give the existing porter in Cratefall’s `src/systems/npcs/routines.ts` time to steady a parcel and follow the freighter when Rook slows. On a fast pass, have the porter tuck it in and clear the lane. After bracing, let the porter look up at the repaired face.

   **Check** · Compare walk, sprint and return. Require three distinguishable reactions, zero blocked paths or accidental rewards and ten completed jobs across town.

### Nalati · Make Biscuit’s feet and route credible

R2 A8 (8) and W7 (8) reward the horse’s role across activities. M8 (7) and gaps 3, 5 and 6 record a stolen prompt, wedges and a horse that stopped short.

1. **Use one source for hoof contact.** `src/actors/gait.ts:919–1004` advances stride by distance, with per-foot events used by `src/play/corner-sound.ts` and `src/play/gallop-fx.ts`. Cratefall’s `src/entities/humanoid/mounts.ts` advances saddle phase while `src/world/west/mounts.ts` schedules hoofbeats separately.

   **Check** · Compare plant, dust and sound onset on paving, slope, turn and landing. Sample ten plants per surface or manoeuvre. Target visible contact within one capture frame of each cue, with no gallop effects while blocked or aloft.
2. **Call to a reachable side.** `src/play/horse-mind.ts:560–584` tries alternate destinations. `src/play/horse-path.ts:103–135` checks the path in slices and `src/play/horse-sense.ts:19–27` describes fallback placement. Cratefall’s `coming` branch steers directly and can mount on a five-second timeout.

   **Check** · Call Biscuit across a fence, round the stable corner and beside an NPC. Require ten clean entries and exits, no visible pass through a fence, no remote mount, no wrong prompt and both B1 rides nonstop in both directions. A failed approach should leave Rook in control.

### Sky Reach · Show where a journey goes and who finishes it

R2 U7 (8) praised the layered map. W10 (5) and P4 (5) describe overshooting a landing and getting trapped below a bridge. A clear itinerary still needs a way back.

1. **Name the next usable crossing.** `src/game/director/chart.ts:7–17,72–100` models ordered legs and progress. `src/hud/chart/course.ts:20–35` distinguishes waiting, landing and recovery. Extend Cratefall’s `src/systems/navigation.ts` trail and Vault ascent to label the next action, floor and lock reason consistently on map, minimap and pin.

   **Check** · Walk every main quest by pin alone, deliberately missing a lift and taking a wrong door. Allow no navigation stall over 5 s. Separately, with the pin off, require 4/5 to walk all five U7 trips. Test walking back from every Rock landing within 20 s without rescue.
2. **Pass one shipment through real hands.** `src/game/director/shipmentWork.ts:24–31,78–115` gives a cloth roll a persistent step and waits for both workers, pausing during talk. Join Cratefall’s `src/ui/panels/freight.ts` to the freight and dispatch routines. When Greyhaven’s timber clears, show one bundle moving to dispatch.

   **Check** · Interrupt before, during and after contact. Require exactly one holder or rest point, no double delivery, and the same status after reload. For all three lines, compare five fresh players with the freight map against five without. Target ≥4/5 correct jobs with it, strictly more than without, and zero attempts to travel to an external town.

### Driftwood · Give every place and person a recognizable shape

R3 G5 and A6 both reached 9. The review names silhouettes and changes of shape as well as colour. Its Rustjaw and Old Hunger framing complaints show why these qualities must survive motion.

1. **Blend light across a physical boundary.** `src/render/palettes.ts:71–108` blends local daylight and separate underground palettes. `src/render/sky.ts:497,526` samples lens position. Build on Cratefall’s hourly light and Slagworks glow in `src/world/environment.ts`. Let crane shadows and the water horizon introduce the Docks before cool reflected light takes over from the wheat-coloured yard. Pair each band’s rock cut with a recognizable working silhouette.

   **Check** · Require 4/5 viewers to name each of six unlabelled bands in two lights, point out the destination in 2 s and read threats at 15 m. Check B4’s 32 views in reverse too. Reject a skyline pop or a district identifiable only by tint.
2. **Let a face listen while the mouth speaks.** `src/render/chars/faceRig.ts:4–53` separates mouth shapes from expression. `src/render/chars/folk.ts:160–171` layers gaze and blinks. Pair Cratefall’s `src/entities/humanoid/fit.ts` and `src/entities/humanoid/performance.ts` with a silent reaction between lines. Have Tally follow a count with her eyes and Brask break eye contact at the all-clear.

   **Check** · Require 8/9 leads named from hatless silhouettes and independently from unlabelled talking close-ups. Inspect the transition into shadow, every expression, hand and cuff. Reject a split lip, hollow sleeve or text over the gesture.

### Brasscap · Let the player see what changed

R3 W3 and W12 both reached 9. M5 (8) praised visible purchases but found money scarce early and surplus late. The review also found authored boss sequences disabled for players. Check the normal route to each payoff.

1. **Answer the opening with an action.** In `src/story/scenes.ts:261–271` the player answers roll call. `src/game/extras/editions.ts:36–45` and `src/game/extras/bugle.ts:65–69` turn progress into a record in town. In Cratefall’s `src/systems/scene-stage.ts` the crooked stamp already links both trips. Let the player stamp Tally’s 412th entry on the existing closing card. Commit the balanced tally and payment at hand-in so the gesture can be skipped.

   **Check** · Test close, reload and skip around the final hand-in and card. Require one reward, one changed town and one automatic card, with 4/5 finishers linking crate, crack, papers, Brask and Titan unprompted.
2. **Show what the next payment buys.** `src/game/extras/wants.ts:140–151,466–473` replaces a stake with a working clock. `src/game/extras/fittings.ts:32–62` changes the equipped gun and rejects repeat purchases. On Cratefall’s clock, show the next missing part in the street and its quoted cost at the bench. Check `src/data/economy.ts` and `src/ui/panels/wardrobe.ts` through preview, cancel, rapid double tap and reload.

   **Check** · Five distinct steps, one charge each, zero charge for preview. First gold totals 150 scrip. At every level 2–18 for fighter, explorer and course player, record one useful affordable item and one desirable item out of reach. Hide stats and identify forge, plate and boots from both sides. Keep elite wearables cosmetic.

### Signal Dunes · Distinguish immediate danger from yesterday’s news

R2 W11 (7) credits signals and fail branches yet notes silent failure. U3 (6) records a busy centre in combat. The two problems need different kinds of feedback.

1. **Leave evidence of a missed event.** `src/quests/aftermath.ts:40–76,183–196` reconstructs timed remains, including picked and unpicked glass. `src/quests/happenings.ts:291–308` saves and restores them. Cratefall’s `src/systems/events.ts` already separates revealing, opened and expired states. Keep a split seal beside paid cargo and empty haul marks after expiry. Give a worker a matching line only while that event remains relevant.

   **Check** · On a successful run, reload at each beat in order from latch to lid to item to payment. On ignored and late runs, reload around expiry. Require exactly one payment on success, zero on failure and no stale pin, prompt or callout.
2. **Keep directional warnings steady.** `src/audio/fieldAudio.ts:64–69` sends a located threat. `src/ui/hudPolicy.ts:63–75` and `src/ui/hud.ts:1259–1279` retain the previous bearing near a boundary. Apply this to Cratefall’s edge warning, separate from `src/ui/notices.ts`.

   **Check** · With sound off, oscillate around a sector boundary ten times, then turn through it. Require no repeated left/right changes during small oscillations and one change on crossing the outer threshold. Trigger level, loot, bounty, drop, course and talk together. Danger must show on the first warning frame, with at most one news line and no face or thumb overlap.

### Mossgate · Turn the boss rule into scenery the player can read

R3 W5 (8) praised the hearth fight at a staged level 20. G4 (6) and the third major gap record the foe leaving the phone frame. Separate whether the rule works from whether a player can see why.

1. **Teach through the object under threat.** `src/game/combat/hush.ts:4–28` makes the hearth create an opening and attract snuffers. `src/game/hushlesson.ts:12–45` permits one delayed reminder on an ineffective hit. In Cratefall’s `src/systems/relief.ts`, the planted fist, pylon, crew bell and vent already gate progress. Make the unpowered jack shudder on a wasted strike and settle on engagement. Allow one corrective cue per unmet step, none after success.

   **Check** · With equal kits the answering bot must win and the masher lose. Even overwhelming damage cannot skip work. Require 4/5 newcomers to win within three tries and explain the rule.
2. **Frame the transfer through its last pose.** In portrait, `src/game/camera.ts:104–109` and `src/game/fallframing.ts:27–69` fit projected vertices of the falling boss and hero, yielding to manual look. For `src/world/titan-relief.ts`, sample a few moving points on Rook, the releasing hand, incoming jack and load beam. Avoid a full mesh scan on mobile.

   **Check** · Film every handoff with HUD on and captions hidden. Require zero unsupported frames, zero further strikes by a released arm and 4/5 viewers naming what took the weight at each transition. Repeat after death, skip and reload in each phase.

## What to inspect in the picture

These are observations from stored images at the **Read** revisions. They vary in age, camera, HUD and staging. Use them to choose what to inspect in motion. A still cannot prove timing, a playable route or a current score.

| Archived frame | Visible detail and Cratefall check |
|---|---|
| Cratefall · `docs/media/zone/crate-fields-fight-p.jpg` | A red ring spans the road and reaches the controls. Two small machines sit almost in line with Rook. Hide the ring in a diagnostic replay and check which body is about to move. |
| Driftwood · `docs/v3/art/near/rustjaw-fight-p.jpg` | The contact sheet moves between bright open sand and close, dark occlusion by the hull. Score the entire gate turn, including its worst frames. |
| Brasscap · `docs/media/features/ending-count-p.jpg` | A lowered hat sits below the face. Name and trade occupy clear space above. Keep the crooked stamp, Tally’s hands and the skip control in separate areas. |
| Pine Hollow · `docs/v3.1/frames/field-portrait.jpg` | A lamp separates two animals against receding mist. Leave room around the carrier and route. Check again with the ordinary HUD present. |
| Nine Dragon · `docs/v2/astra/photos/foundry/counter-1-after-phone.jpg` | A tray, tea vessels and ordered stock define the vendor’s work at arm’s length. Inspect the trade props from the queue and directly across the counter. |
| Nalati · `docs/media/combat/lance-at-the-gallop-p.jpg` | A bend in the road leads past the target. Grass overlaps the farther horse’s legs. Check contact and footing against grass from saddle height. |
| Signal Dunes · `docs/look/ui-proof/hud-portrait.jpg` | A nearby creature reaches into the right thumb cluster. Check the target’s lowest and widest poses against actual button bounds. |
| Sky Reach · `docs/look/westgate/map.webp` | Three crossings have named actions and elevations. The detail sheet covers most terrain. Check that closing a card preserves the chosen leg and zoom. |
| Mossgate · `docs/media/zone/under-coldhearth-p.jpg` | One bright fire stands against a dark arena. Ask which jack can be used while sparks, numbers and steam compete for attention. |

## Evidence still owed

**Progress must survive the cut.** Use `src/systems/shift-progress.ts`, `src/systems/quests.ts`, `src/world/east.ts`, `src/systems/last-shift.ts` and `src/systems/ending.ts` together. Sample before the field action, after it, after hand-in and after two reloads. Compare normal play, skipped scenes, early victories and migrated saves.

| State | What must agree |
|---|---|
| `shift_chapter` 0–13 completed | Next job, dialogue, freight and reward. Test the level-10 shortcut and a stand-in kill before advancing. A kill or open door alone grants no chapter. |
| `shift_crack` 0–5 | Whole, hairline, longer, open, propped, braced. Check the milestones at chapters 3, 4, 6, 9 and 13. Field actions can precede hand-in. Read the actual flag for the view. Require no regression and 4/5 viewers ordering all six from each square viewpoint at noon, dusk and in rain. |
| `shift_party` 1 on victory night | Twelve people perform at least five actions even after skip. At dawn the party ends. Chapter 13, bracing and open freight persist. Check both the hand bell and fully funded clock, including a fifth payment after victory. |

**Compare matched routes.** Follow [REVIEW.md](REVIEW.md) from first control through the square, Odell’s shadow, gate, mite, reverse view and overlook. Repeat by water, on the western ride, in the foundry and in the hall. Keep native zoom and HUD, record light, weather, input, build, save and timestamp. Match the opening against Driftwood and Brasscap, then compare equivalent late encounters. Retain continuous play and random ten-second clips. For each district require 90/100 ordinary frames finished and zero serious faults. Record the worst stretch separately. Calibrate judges on planted faults, swapped order and duplicates. Preserve both blind drafts, replay disagreements and retain the merged rationale.

**Keep mobile evidence separate.** Repeat portrait, landscape and desktop on Chrome and WebKit. Hold resolution fixed at 4× CPU slowdown for the 60 fps proxy. Require ≤280 draws and ≤900k triangles in the worst view. Reproduce R3’s Titan JS heap sample at ≤0.72 GB with no settled growth over three laps. Record Simulator page footprint separately. Check 30 minutes in Safari and installed, with no crash, reload or foreground freeze over 100 ms. Require five fresh finishers on one frozen build, two unboosted including one in the Simulator. Until real hardware is observed, U4 and P6 remain unscored. None of these runs was performed for this comparison.

<details>
<summary>Audit table · all 56 historical rows and V4.1 targets</summary>

BC Brasscap · DW Driftwood · MG Mossgate · NA Nalati · ND Nine Dragon V1 · PH Pine Hollow R2 · SD Signal Dunes · SR Sky Reach. **High** takes the largest of those eight merged marks only. **CF** is Cratefall R3. **Aim** follows [TESTS §5](TESTS.md). A dash in Aim excludes a hardware row from the forecast even though it has a test target.

| Graphics | BC | DW | MG | NA | ND | PH | SD | SR | High | CF | Aim |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| G1 Look and feel | 8 | 9 | 8 | 7 | 7 | 7 | 8 | 8 | 9 | 8 | 9 |
| G2 Detail of the zone | 7 | 8 | 7 | 6 | 6 | 7 | 7 | 7 | 8 | 7 | 8 |
| G3 Light and image | 8 | 8 | 7 | 7 | 6 | 7 | 8 | 7 | 8 | 8 | 9 |
| G4 Composition | 6 | 7 | 6 | 5 | 5 | 6 | 6 | 6 | 7 | 6 | 8 |
| G5 Biomes look distinct | 7 | 9 | 8 | 7 | 8 | 8 | 8 | 8 | 9 | 7 | 9 |
| G6 Effects | 8 | 8 | 7 | 6 | 7 | 6 | 7 | 7 | 8 | 7 | 9 |

| World | BC | DW | MG | NA | ND | PH | SD | SR | High | CF | Aim |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| W1 First five minutes | 8 | 8 | 7 | 6 | 7 | 6 | 7 | 7 | 8 | 7 | 8 |
| W2 Zone depth | 8 | 9 | 8 | 8 | 8 | 8 | 8 | 8 | 9 | 8 | 9 |
| W3 Zone quests | 9 | 9 | 8 | 7 | 8 | 7 | 8 | 8 | 9 | 7 | 9 |
| W4 Zone enemies | 8 | 8 | 8 | 7 | 8 | 7 | 8 | 8 | 8 | 8 | 8 |
| W5 Special bosses | 8 | 8 | 8 | 8 | 7 | 7 | 8 | 8 | 8 | 8 | 9 |
| W6 Combat activities | 8 | 7 | 7 | 7 | 7 | 7 | 7 | 7 | 8 | 8 | 8 |
| W7 Non-combat activities | 8 | 8 | 7 | 8 | 8 | 7 | 8 | 8 | 8 | 7 | 8 |
| W8 Exploring pays | 6 | 7 | 7 | 7 | 5 | 8 | 7 | 7 | 8 | 7 | 8 |
| W9 Density and flow | 8 | 8 | 7 | 7 | 6 | 7 | 7 | 6 | 8 | 7 | 8 |
| W10 Built well | 6 | 5 | 5 | 6 | 4 | 5 | 5 | 5 | 6 | 6 | 8 |
| W11 Happenings | 8 | 8 | 7 | 7 | 7 | 8 | 7 | 7 | 8 | 8 | 8 |
| W12 Pillars and signature | 9 | 9 | 8 | 8 | 8 | 7 | 8 | 8 | 9 | 8 | 9 |

| MMO | BC | DW | MG | NA | ND | PH | SD | SR | High | CF | Aim |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| M1 Feels alive | 7 | 7 | 7 | 6 | 5 | 7 | 7 | 6 | 7 | 7 | 8 |
| M2 Levels and bands | 7 | 7 | 6 | 5 | 7 | 7 | 6 | 7 | 7 | 7 | 8 |
| M3 Hub | 8 | 8 | 8 | 7 | 7 | 8 | 8 | 8 | 8 | 8 | 9 |
| M4 Quests, chat, shops as systems | 8 | 8 | 8 | 6 | 6 | 7 | 8 | 7 | 8 | 7 | 8 |
| M5 Loot and economy | 8 | 7 | 7 | 6 | 6 | 7 | 7 | 6 | 8 | 6 | 8 |
| M6 Core loop | 7 | 8 | 7 | 6 | 6 | 6 | 7 | 7 | 8 | 7 | 8 |
| M7 Combat is fun | 7 | 7 | 6 | 5 | 5 | 6 | 6 | 6 | 7 | 7 | 9 |
| M8 Movement and mounts | 7 | 8 | 7 | 7 | 7 | 6 | 6 | 8 | 8 | 7 | 8 |
| M9 Camera controls | 8 | 8 | 8 | 6 | 6 | 8 | 8 | 7 | 8 | 7 | 8 |
| M10 Audio | 8 | 8 | 7 | 7 | 7 | 8 | 7 | 7 | 8 | 8 | 8 |
| M11 World systems and return | 6 | 8 | 7 | 7 | 6 | 6 | 7 | 5 | 8 | 8 | 8 |
| M12 Play another zone? | 8 | 8 | 8 | 7 | 7 | 7 | 7 | 7 | 8 | 7 | 8 |

| Animation | BC | DW | MG | NA | ND | PH | SD | SR | High | CF | Aim |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A1 Main character model | 8 | 8 | 8 | 7 | 6 | 6 | 8 | 8 | 8 | 7 | 9 |
| A2 Main character motion | 7 | 7 | 7 | 5 | 7 | 6 | 6 | 7 | 7 | 7 | 8 |
| A3 Combat animations | 8 | 8 | 7 | 5 | 7 | 6 | 7 | 6 | 8 | 6 | 9 |
| A4 Enemy models | 8 | 8 | 7 | 6 | 6 | 6 | 8 | 7 | 8 | 8 | 9 |
| A5 Enemy animations | 7 | 8 | 7 | 6 | 6 | 6 | 7 | 6 | 8 | 7 | 8 |
| A6 NPC models | 7 | 9 | 6 | 6 | 5 | 5 | 7 | 7 | 9 | 6 | 9 |
| A7 NPC animations | 7 | 7 | 7 | 5 | 5 | 6 | 7 | 6 | 7 | 6 | 8 |
| A8 Mounts and creatures | 7 | 8 | 6 | 8 | 6 | 6 | 8 | 8 | 8 | 7 | 8 |

| Interface | BC | DW | MG | NA | ND | PH | SD | SR | High | CF | Aim |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| U1 Title screen | 8 | 9 | 8 | 8 | 7 | 7 | 8 | 8 | 9 | 8 | 9 |
| U2 Loading screen | 7 | 7 | 7 | 6 | 5 | 7 | 8 | 7 | 8 | 8 | 9 |
| U3 HUD | 6 | 6 | 7 | 5 | 4 | 5 | 6 | 6 | 7 | 6 | 8 |
| U4 HUD on the phone | ? | ? | ? | ? | ? | ? | ? | ? | ? | ? | — |
| U5 HUD on desktop | 7 | 8 | 7 | 6 | 6 | 5 | 8 | 6 | 8 | 8 | 8 |
| U6 Minimap | 7 | 7 | 7 | 5 | 7 | 7 | 6 | 7 | 7 | 7 | 8 |
| U7 Zone map | 8 | 8 | 8 | 7 | 5 | 7 | 8 | 8 | 8 | 7 | 9 |
| U8 Character and inventory | 7 | 8 | 7 | 7 | 7 | 7 | 7 | 7 | 8 | 7 | 8 |
| U9 Quest HUD and log | 7 | 6 | 7 | 6 | 7 | 7 | 7 | 7 | 7 | 6 | 9 |
| U10 Chat and shop UI | 7 | 7 | 7 | 4 | 4 | 6 | 7 | 7 | 7 | 7 | 8 |
| U11 Hints once, no dev chrome | 4 | 7 | 7 | 6 | 5 | 6 | 7 | 6 | 7 | 7 | 8 |

| Polish | BC | DW | MG | NA | ND | PH | SD | SR | High | CF | Aim |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P1 No placeholder | 6 | 8 | 7 | 6 | 6 | 5 | 7 | 7 | 8 | 7 | 9 |
| P2 Visible defects | 7 | 7 | 7 | 6 | 5 | 5 | 7 | 6 | 7 | 6 | 9 |
| P3 Finish across the zone | 6 | 7 | 6 | 5 | 5 | 5 | 7 | 5 | 7 | 6 | 8 |
| P4 Physics works | 6 | 6 | 5 | 5 | 4 | 5 | 5 | 5 | 6 | 6 | 8 |
| P5 Stability | 7 | 4 | 5 | 6 | 6 | 6 | 7 | 6 | 7 | 7 | 9 |
| P6 Frame rate | ? | ? | ? | ? | ? | ? | ? | ? | ? | ? | — |
| P7 Complete run | 7 | 7 | 6 | 7 | 7 | 7 | 6 | 7 | 7 | 7 | 9 |

</details>
