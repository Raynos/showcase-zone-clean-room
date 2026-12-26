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

## Read the evidence

- `build.json` records the production module, profile URL, viewport and quality. `bot-source.js` records the injected controller.
- `progress.ndjson` samples the route roughly every twelve seconds. A stall triggers a screenshot after three game minutes without progress. Shorter navigation failures require a separate marker check.
- `states/latest.json` holds the raw save and report strings from the browser. Other files in `states/` preserve the first saved observation of each level, chapter and major unlock.
- `report.json` and `summary.txt` record the fights, deaths, purchases, hand-ins, XP sources, first card and final outcome. The offline verifier compares those records with the saved character. It rejects a boosted or seeded run, a mismatched character, missing story or scene receipts, multiple hearts, incomplete levels and out-of-order hand-ins.
- The [save conversion table](STORY-SAVES.md) covers inherited characters. The fresh-run verifier deliberately expects a normal new character.

## Short production checks on later builds

The separate `bench` and `hob` folders under `shots/playthrough/v4-autonomous-20261226` hold visual checks. These used copied characters in a test profile with developer placement. They do not contribute to either timed route.

- Ines’s optional working model was checked at phone, landscape and desktop sizes. Leaving the model paid nothing. At 5,059 of 5,060 XP the first successful transfer awarded 1,270 XP, leaving 1,269 XP at level 7. Look Up became available. Reloading and replaying paid nothing.
- The normal 393 × 852 camera showed the cast, line tension, fall, landing and clearance before the wedge marker appeared. A short walk and a second interaction drove the separate support. The two blows moved the key and the light changed to green. A separate reload during the cast restored Hob ashore with only the wedge and boss outstanding. Moving away during the wedge left both physical steps credited once.
- The built-world test checks the visible span angle, jack contact, catch, current direction and the two Titan receivers. It checks a failed transfer, six seconds of evacuation and a live vent only after the crew clears. The Titan fixture feeds the transfer signals directly for the geometry check. Combat is timed separately in the fresh routes.

## Earlier boosted diagnostic

The local archive is under `shots/playthrough/v4-autonomous-20261226/boosted`. Run `20261226-201910-fresh-boost20` used production entry `index-DVxnvRVN.js`, service worker `76e07100c3a2`, a separate review slot and ×20 XP. It predates the v3 key switch and the later arena, quest and camera changes.

The saved sheet and route report agree on thirteen completed jobs, twelve acknowledged films, six relieved named machines, one Titan kill, crack stage five, one Heart in the pack, a party in the square and the acknowledged card. The controller reached the card after 45m20s of game time, with 267 kills and no deaths. The Titan took 229 seconds of combat and two kits.

This diagnostic exposed one three-minute stop at the Vault shuttle rails and long encounters with respawning patrols near Last Light and Foreman. The controller was corrected during the run to walk around the rails, break away to a post and keep the named target selected. The page resumed six times, including four recoveries of the browser's saved bytes, a move to a persistent test profile and a deliberate reload after obtaining the Vault key. The ending records in `chapter13-final.json` retain the actual saved values. Exclude this run from normal pacing and uninterrupted-play results.
