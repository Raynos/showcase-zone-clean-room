# Last Shift journey checks

The route starts with Odell and ends when Brask has accepted the last hand-in and the completion card has appeared. A separate measurement continues through level 20. Game time, wall time inside the page and elapsed time between the first and last timestamps differ during startup, reloads and browser recovery.

## Reproduce a normal run

Serve one production build on a private loopback port. Keep its contents unchanged for the whole run. Use a dedicated test profile per character. A fresh run resets the selected save slot.

```sh
PLAYTHROUGH_SESSION=story-main tools/playthrough.sh \
  --url 'http://127.0.0.1:5398/?q=low' --from fresh --story --keep-open \
  --max-minutes 720 --archive-state --out shots/playthrough/story-main

PLAYTHROUGH_SESSION=story-mixed tools/playthrough.sh \
  --url 'http://127.0.0.1:5398/?q=low' --from fresh --through-level 20 \
  --max-minutes 720 --archive-state --out shots/playthrough/story-mixed

node --import tsx tools/bot/verify-route.mts shots/playthrough/story-main
node --import tsx tools/bot/verify-route.mts shots/playthrough/story-mixed --level20
```

For a single main-only run to level 20, add `--through-level 20` to the first command and `--level20` to its verifier. The report preserves the first reading at the card. That is how the R12 Chrome runs work.

If the first character has already stopped at the card, continue it in its own browser session. The runner saves the previous report and the opening sheet before starting the extra segment. The second audit links these to the fresh character, checks the build, quest and kill records, and reports the additional time. It never treats a resumed character as a fresh start.

```sh
PLAYTHROUGH_SESSION=story-main tools/playthrough.sh \
  --url 'http://127.0.0.1:5398/?q=low' --from resume --story --through-level 20 \
  --max-minutes 720 --archive-state --out shots/playthrough/story-main-20

node --import tsx tools/bot/verify-route.mts shots/playthrough/story-main-20 \
  --after shots/playthrough/story-main
```

The first route takes the thirteen main jobs. The second accepts optional work and completes the objectives the controller can play. Both can shop, learn perks, claim contracts and travel between signal posts. The report names skipped field objectives. A job with an acceptance time and no hand-in remains open. In particular, the controller has no route through the Drowned Locks or the High Workings. Check those dungeons separately.

The controller reads the live world and supplies movement, action and menu inputs. These are instrumented Chrome playthroughs. The independent screen-only, WebKit, Simulator and frame-time checks have their own evidence requirements in [TESTS.md](TESTS.md).

Use `PLAYTHROUGH_CDP` to point the runner at its own test browser. For an interrupted unfinished run, keep the same browser session, game address, output directory and route options, replacing `--from fresh` with `--from resume --rejoin`. A conflicting run ID or changed production module stops the rejoin. The archive retains current and legacy game slots separately and can recover missing slots from the last matching copy.

## Interrupt a fresh Safari route

Use an unused local port and archive name with the dedicated `cratefall-17-pro` Simulator booted. This is the scripted main-quest route with normal XP in Safari at Medium. It can run for several hours. Keep the simulated browser active. The runner checks the production inventory before it opens the game, refuses a pre-existing character and never restores progress from an archive.

```sh
caffeinate -i node tools/v4/ios-journey.mjs "$build/site" 6556 safari-main
node tools/v4/audit-journey.mjs shots/playthrough/safari-main
node --import tsx tools/bot/verify-route.mts shots/playthrough/safari-main
```

The document includes the normal playthrough controller at one exact address. The game module and assets stay unchanged. The diagnostic worker has an inventory for that instrumented document. The controller reads game state, uses game actions, and may navigate menus more efficiently than a new player.

Run both checks. The interruption audit reads `progress.ndjson`, title records and storage bytes. It rejects extra pages, stale or out-of-order receipts, page errors and restores. The route verifier checks the story, levels, hand-ins and one-time rewards.

Review the affected record if either check fails. After paid hand-ins 1, 4 and 8, the runner waits for a saved matching chapter and a return to play before reloading. For each, inspect `states/interruption-NN.json`. It compares the sampled progress, the character read from storage before startup, and the character at the next title. A save on leaving the page can be newer than the sample. Lost jobs, a lower level or a changed wallet at startup need investigation. A title tagged `unplanned`, a missing receipt or a nonempty `issues` list cannot support an uninterrupted save history. The audit also compares every field at the root of the incoming save with the corresponding field at the title, including every item count in the pack and each weapon in the loadout. It reports any changed field for investigation.

The [native input and endurance runs](SIMULATOR.md) exercise a different question. A scripted journey does not establish gesture quality, independent discovery or P7's five screen-only finishes.

### Safari at Medium · R12

On the [iOS 27.0 Simulator](SIMULATOR.md#safari-story-route--27-december-2026) a new character reached the card at level 18 after **2h 14m 07s** of game time and 2h 14m 17s on the controller clock. The run used R12 `70ed0e6a6f1e` at 1× XP. It paid all 13 main jobs, recorded 1,442 robot defeats and stopped at the ending. The interruption audit and route verifier both returned zero issues.

| Saved after | Level | XP in level | Scrip | Changed fields at the next title |
|---|---:|---:|---:|---:|
| First Day | 2 | 42 | 93 | 0 of 36 |
| Big Pallet | 6 | 1,815 | 4,448 | 0 of 37 |
| Training Vault | 11 | 4,547 | 20,757 | 0 of 37 |

There were four title records and 810 progress samples, no unplanned page loads, no recovery from archives, no faults, no deaths and no three-minute stops. The separate [failed starts](SIMULATOR.md#safari-story-route--27-december-2026) are outside these counts. Local evidence is in `shots/playthrough/safari-r12-mac-retry-20261227`. The failed first MacBook launch is in `shots/playthrough/safari-r12-mac-20261227`.

During the third wave, Cinder’s vent warning overlapped the count. The controller kept fighting successfully. That frame led to the [R12.1 layout fix](BUILD.md#the-gauntlet-warning). In the Titan fight the queue of pending tunings was empty. Seeing the pylon prompt there does not establish how the HUD handles a pending offer.

### Safari at Medium · R9

On 27 December the controller ran a fresh main-job route on the iOS 27.2 Simulator in Safari. The viewport was 402 × 714 at 3×. It loaded the R9 game module `index-Blj8Wx-b.js` from release `d2e88add3b53` with the instrumented document described above. The local evidence folder is `shots/playthrough/safari-r9-20261227`. Both audits returned an empty issue list.

| Saved after | Level | XP in level | Scrip | Changed fields at the next title |
|---|---:|---:|---:|---:|
| First Day | 1 | 294 | 76 | 0 of 35 |
| Big Pallet | 6 | 1,383 | 2,983 | 0 of 37 |
| Training Vault | 11 | 4,249 | 18,509 | 0 of 37 |

Four page loads included the initial start and three deliberate reloads. Across 862 progress samples, the controller recorded no restores, unplanned launches, page faults, deaths or stalls. The character defeated the Titan, returned to Brask and saw the card at level 18 with 1,595 kills after **2h 22m 54s** in the game and 2h 23m 03s on the controller clock. The game awarded normal XP. This route stopped at the ending.

The trip also exposed a HUD failure. During phase two, the pending Executioner tuning covered the last words of the pylon instruction. The controller could still read the game state, so this defect never appeared as a stall.

## Read the evidence

- `build.json` records the production module, profile URL, viewport and quality. `bot-source.js` records the injected controller.
- `progress.ndjson` samples the route roughly every twelve seconds. A stall triggers a screenshot after three game minutes without progress. Shorter navigation failures require a separate marker check.
- `states/latest.json` holds the raw save and report strings from the browser. Other files in `states/` preserve the first saved observation of each level, chapter and major unlock.
- `report.json` and `summary.txt` record the fights, deaths, purchases, hand-ins, XP sources, first card and final outcome. The offline verifier compares those records with the saved character. It rejects a boosted or seeded run, a mismatched character, missing story or scene receipts, multiple hearts, incomplete levels and out-of-order hand-ins.
- The [save conversion table](STORY-SAVES.md) covers inherited characters. The fresh-run verifier deliberately expects a normal new character.

## Two Chrome routes at normal XP · R12

The fresh characters in `shots/playthrough/v4-r12-20261227/` used R12
`70ed0e6a6f1e` at Low. They reached the ending and continued on the same
save to level 20. The [Safari route](#safari-at-medium--r12) used Medium
and stopped at the card. Timings below are game time. The controller can
inspect the world and plan its actions, which limits comparisons with human play.

| Measure | Main | Mixed |
| --- | ---: | ---: |
| Local folder | `plain` | `mixed` |
| Run ID | `20261227-105142-fresh` | `20261227-115455-fresh` |
| First card | 2h 12m 04s | 2h 56m 58s |
| Hand-ins at the card, main and optional | 13 and 0 | 13 and 17 |
| Level at the card | 18 | 18 |
| Kills at the card | 1,307 | 1,513 |
| XP from kills at the card | 68.3% | 65.0% |
| Reached level 20 | 2h 52m 37s | 3h 19m 25s |
| Kills by shutdown | 1,835 | 1,781 |
| Deaths, page reloads, restores | 0 | 0 |

Both `verify-route.mts` runs returned empty issue lists. The mixed
character collected one further optional reward after the ending. The
first win times in the [interactive journal](https://cratefall-v4-last-shift.raynos.chatgpt.site/#tests)
come from the fight records. A machine can fall before the matching job
is accepted, and the card follows the last hand-in. The mixed route
includes 128 attempts at Calibration, so its duration overstates the time
needed to complete that job with the correct sequence.

### Two interrupted follow-ups

Both follow-ups stopped during play when the test window shortened. Count
neither as a finish. The last complete samples establish the following.

- The R12 Chrome controller in `mixed2` used the corrected Riveter sequence
  and paid Calibration at 5,644 seconds. It reached level 14, nine story
  hand-ins, 594 kills and zero deaths in about 1h 42m. Five stops exceeded
  the three-minute threshold. Three involved Level Ground, one the approach
  to level 10 and one Old Reliable. Later changes covered the Prime waiting
  spot, the rock beside Benchmark and returning Jacks. A continuous replay
  across those three changes remains open.
- On R12.1, Safari reached wave three of the Gauntlet with ten main jobs
  paid, 1,273 kills, level 16 and zero deaths. The sample at 7,268 seconds
  recorded one stall. All three reload comparisons passed. See the
  [Simulator notes](SIMULATOR.md#safari-story-route--27-december-2026).

## Calibration in the mixed route

The playthrough controller first loaded the field jobs in `42-field.js`. Its startup code would observe a hit to a Riveter’s drum, then aim for the eye of that same machine. The main loop in `60-main.js` replaced that startup function. The controller could kill dozens of machines while repeatedly asking for the drum. Kills count as progress in the stall detector, so the report could show zero stalls even during this failure.

[The corrected controller](../../tools/bot/42-field.js) listens only while attempting the job and removes the listener even on interruption. A second drum in the wrong order starts the sequence over. The controller still has to line up the crosshair, fire and hit both parts in order. The [regression tests](../../tools/bot/tests/calibration.test.mjs) also check that Plumb Line Prime uses its own quest progress. There were no changes to hit detection, rewards, enemy stats or the saved character.

A diagnostic replay on R12 started both controllers in separate Chrome profiles with the **same** level 14 save from `mixed/states/level-14.json`, at 411 XP and one of two Riveters calibrated. The original controller never asked for the eye and still had one credit after 300 game seconds. The correction first selected the eye at 126 seconds, got the second credit at 170 seconds and collected payment. The encounters differed. This paired test demonstrates that the controller can follow the sequence. It does not measure the time a player should take. Neither replay counts as a fresh run.

## Earlier routes to the card

Local evidence is in `shots/playthrough/v4-autonomous-20261226/`. Both characters started at level 1 on the original 1× XP production release `index-BZMhV88q.js` with service worker `ce285e47675d`. Each used a dedicated Chrome profile at 402 × 874, scale 1, low quality. The release and source snapshot stayed fixed. This snapshot predates the new district rewards, level gates, Under Load, crane job, revised dock action and later art. Use the times below for diagnosing the original progression.

| At first visible card | Main jobs only | Main and optional jobs |
|---|---:|---:|
| Fresh run folder | `plain` | `mixed` |
| Run ID | `20261226-210429-fresh` | `20261226-211003-fresh` |
| Game time | 3h 01m 42s | 2h 51m 38s |
| In-page wall time | 3h 02m 08s | 2h 52m 00s |
| Level | 18 | 18 |
| Paid main / optional jobs | 13 / 0 | 13 / 18 |
| Kills | 1,629 | 1,426 |
| Share of XP from kills | 67.5% | 64.2% |
| Titan fight / kits used | 223 s / 3 | 216 s / 4 |
| Deaths / three-minute stops | 0 / 0 | 0 / 1 |
| Page reloads / browser restores | 0 / 0 | 0 / 0 |

Both `states/card.json` archives preserve the final hand-in, twelve film receipts, a visible card, the party, a single Titan kill and a single Heart in the pack. Each retired the Titan on its first attempt. Neither controller needed a live correction. The mixed controller lost three minutes pursuing a night-shift Riveter about ten metres above the road at the eastern cliff. It replanned on its own. Future XP hunts exclude idle targets six metres or more above or below the hero.

The interval from Big Pallet payment to Look Up acceptance was 29m 38s main and 18m 36s mixed. The longest hand-off was the Vault to Old Reliable, 41m 14s and 34m 38s. These intervals include any travel, errands and optional jobs along the way.

The frozen build required level 14 for Old Reliable. Both characters reached level 13 much earlier, 25m 15s and 22m 45s after paying the Vault. The [economy replay](../../tools/v4/economy.md#the-gap-after-the-vault) separates observed time from estimates using the revised level 13 gate, Vault reward and Rivet Row patrol. The local `pace/` folder holds the calculation, brackets and seed-412 route ledgers.

At the card, the mixed character had paid all of these optional jobs.

- `q_tour`, `q_horse`, `q_range`, `q_salvage`, `q_docks`, `q_heights`, `q_lenses`, `q_nightshift`, `q_row`
- `b2_freight`, `b3_north`, `b3_glass`, `b3_level`, `b4_hot`, `b4_cold`, `b4_shift`, `b5_calib`, `b5_reel`

The two optional dungeons remained accepted and unfinished. The mixed controller recorded skipped scans (`b1_holes`), defenses (`b2_union`, `b5_echo`), the horse courier run (`b6_charge`) and supply drops (`b6_drop`). It had also left `b1_lid`, `b6_slip` and the level 19 job `b6_blackout` unaccepted at the card.

## Through level 20

The mixed run continued in the same session. The main-only controller stopped after the card. Run `20261227-000720-resume` continued the same main-only character in `plain-through-20/`. Its opening save records 10,917.46 seconds of character time, including the short interval after the card. The two controllers used the same frozen release throughout.

| Milestone | Main jobs only | Main and optional jobs |
|---|---:|---:|
| First level 20 on the character clock | 3h 29m 36s | 3h 13m 43s |
| From first card to level 20 | 27m 54s | 22m 05s |
| Level 19 alone | 16m 55s | 14m 00s |
| Paid main / optional jobs at stop | 13 / 0 | 13 / 19 |
| Kills through final report | 1,974 | 1,669 |
| Share of recorded XP from kills | 71.7% | 65.2% |
| Deaths / three-minute stops | 0 / 0 | 0 / 1 |
| Page reloads / browser restores | 0 / 0 | 0 / 0 |

The continuation crossed level 20 after 1,659 seconds of its own game time and recorded 345 additional kills by the stop. The mixed character handed in Blackout at Last Light at 11,118 seconds and crossed level 20 at 11,623. All other optional work listed above remained unfinished. The level timestamps precede the final reports by 11 and 25 seconds respectively. XP shares use the controller's full award records including threshold spillover.

The three `verification.json` files report zero issues. The continuation verifier used `--after` with the fresh main-only archive to check its opening character and saved story receipts. Only the mixed run was a single fresh session from level 1 through 20.

## Short production checks on later builds

The separate `bench` and `hob` folders under `shots/playthrough/v4-autonomous-20261226` hold visual checks. These used copied characters in a test profile with developer placement. They do not contribute to either timed route.

- Ines’s optional working model was checked at phone, landscape and desktop sizes. Leaving the model paid nothing. At 5,059 of 5,060 XP the first successful transfer awarded 1,270 XP, leaving 1,269 XP at level 7. Look Up became available. Reloading and replaying paid nothing.
- The normal 393 × 852 camera showed the cast, line tension, fall, landing and clearance before the wedge marker appeared. A short walk and a second interaction drove the separate support. The two blows moved the key and the light changed to green. A separate reload during the cast restored Hob ashore with only the wedge and boss outstanding. Moving away during the wedge left both physical steps credited once.
- The built-world test checks the visible span angle, jack contact, catch, current direction and the two Titan receivers. It checks a failed transfer, six seconds of evacuation and a live vent only after the crew clears. The Titan fixture feeds the transfer signals directly for the geometry check. Combat is timed separately in the fresh routes.

### Brask and the road to Rivet Row

The local `brask/` folder holds a separate 393 × 852 development check using a copy of the mixed level 11 save. The setup supplied eight prior Riveter credits on the district board, then the normal conversation accepted the job at 8/14. Brask offered the Cinder Gate board pay at 11 and the active patrol beside Cold Line at 12. The player could track the patrol or mark the outpost independently. Six simulated kill events filled the brass strip and the actual Collect action paid 11,110 XP and 700 scrip. At level 13 the first job was Old Reliable. The test advanced levels directly. The timed characters and their slots remained separate.

### Rescue and the first ending

Separate development checks used copies of the saved heroes on a private
profile. The `rescue/` folder shows the ordinary phone camera, including
the night view from the rail. Hob’s prompt won over Egan’s there. Standing
on the yellow key before rescuing Hob offered the line first. Once Hob was
clear, the same spot could drive the key. The built-world checks cover
interruption, leaving the bridge and loading back in.

The `clock-out/` folder starts from the mixed route's level 18 card with
only its presentation flag cleared. Both choices fit at 320 × 568,
393 × 852, 852 × 393 and 1280 × 800. Finishing held the square and
verified the whole character including 66,384 scrip and the paid Titan
job. The clock and play time stayed still. Reloading skipped the card.
A separate check blocked storage writes, saw **Retry save**, restored
writes, finished and used **Resume**. The same 33 quest records and
payment survived both paths. The optional stamp and Tally Book replay
returned to Shifts without accepting any overtime. This check validates
the choice and persistence. It does not measure how many players stay.

## Earlier boosted diagnostic

The local archive is under `shots/playthrough/v4-autonomous-20261226/boosted`. Run `20261226-201910-fresh-boost20` used production entry `index-DVxnvRVN.js`, service worker `76e07100c3a2`, a separate review slot and ×20 XP. It predates the v3 key switch and the later arena, quest and camera changes.

The saved sheet and route report agree on thirteen completed jobs, twelve acknowledged films, six relieved named machines, one Titan kill, crack stage five, one Heart in the pack, a party in the square and the acknowledged card. The controller reached the card after 45m20s of game time, with 267 kills and no deaths. The Titan took 229 seconds of combat and two kits.

This diagnostic exposed one three-minute stop at the Vault shuttle rails and long encounters with respawning patrols near Last Light and Foreman. The controller was corrected during the run to walk around the rails, break away to a post and keep the named target selected. The page resumed six times, including four recoveries of the browser's saved bytes, a move to a persistent test profile and a deliberate reload after obtaining the Vault key. The ending records in `chapter13-final.json` retain the actual saved values. Exclude this run from normal pacing and uninterrupted-play results.
