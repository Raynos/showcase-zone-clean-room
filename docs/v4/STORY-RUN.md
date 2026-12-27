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

To keep a separate reading at the card and still reach level 20, continue the first character in its own browser session. The runner saves the previous report and the opening sheet before starting the extra segment. The second audit links these to the fresh character, checks the build, quest and kill records, and reports the additional time. It never treats a resumed character as a fresh start.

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

## Read the evidence

- `build.json` records the production module, profile URL, viewport and quality. `bot-source.js` records the injected controller.
- `progress.ndjson` samples the route roughly every twelve seconds. A stall triggers a screenshot after three game minutes without progress. Shorter navigation failures require a separate marker check.
- `states/latest.json` holds the raw save and report strings from the browser. Other files in `states/` preserve the first saved observation of each level, chapter and major unlock.
- `report.json` and `summary.txt` record the fights, deaths, purchases, hand-ins, XP sources, first card and final outcome. The offline verifier compares those records with the saved character. It rejects a boosted or seeded run, a mismatched character, missing story or scene receipts, multiple hearts, incomplete levels and out-of-order hand-ins.
- The [save conversion table](STORY-SAVES.md) covers inherited characters. The fresh-run verifier deliberately expects a normal new character.

## Two fresh routes to the card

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
