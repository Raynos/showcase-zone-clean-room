# Cratefall V4 · The first hour of Last Shift

**26 December 2026 · Local candidate `7b07f5b737b9` · Before major gameplay changes**

All five agents remembered case 412 walking off as Tally counted 411. **All five lost their bearings.** Three reached the bridge, questioned whether they had destroyed something helpful and found the next story job three levels away.

Five independent Codex agents played solo on fresh saves in muted headless Chrome, sending timed inputs between screenshots. The trials involved no human players or physical phones. Scores are out of ten. Dashes mean unscored or unreached.

| Agent | Input and viewport | Overall | Visuals | Polish | Controls | Combat | Story & pacing |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cedar | Desktop 1440×900 | 7 | 8 | 6 | 6 | 7 | — |
| Balsa | Touch 393×852 portrait, briefly rotated | 7 | 8 | 6 | 5 | 7 | 6 |
| Cypress | Touch 852×393 landscape | 6 | 8 | 7 | 5 | 6 | — |
| Hazel | Touch 402×874 → 874×402 → portrait | 7 | 8 | 6 | 5 | 7 | 7 |
| Elm | Desktop 1366×768 | 7 | 8 | 7 | 6 | 7 | — |

No solo score reached nine. In the separate [comparison with eight siblings and earlier Cratefall](COMPARISON.md), fight stills ranked 10th, 9th and 10th. Combat motion placed third each time. V4 won no category. Later [changes and controlled runs](BUILD.md) leave these findings open.

## Where the hour went

Times show approximate minutes and seconds of active play until each reward collection. Total includes side jobs. Nobody reached hand-ins 6 or 8.

| Agent | Active | 1 · First Day | 2 · Four Hundred and Eleven | 3 · The Gatecrasher | 4 · Big Pallet | Level | Main | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cedar | 60:11 | 03:04 | 08:55 | 24:14 | 55:04 | 5 | 4/13 | 7/41 |
| Balsa | 60:03 | 08:41 | 14:06 | 25:22 | 57:32 | 5 | 4/13 | 7/41 |
| Cypress | ≈60:00 | 12:34–12:42 | 17:30–17:41 | — | — | 3 | 2/13 | 3/41 |
| Hazel | 60:01 | 05:17 | ≈10:19 | 46:57 | — | 4 | 3/13 | 6/41 |
| Elm | 60:06 | 03:45 | 10:27 | 26:00 | 56:10 | 5 | 4/13 | 7/41 |

**Tally to Odell.** All five recalled the intact seals and Tally calling the timber stored. Cypress understood the shield rule but never opened the south gate. Hazel and Elm won on attempt four, ruling out a four-of-five pass within three tries. Elm saw the crack. Cedar couldn’t find it over the roofs.

**Odell to Ines.** Hazel resumed Egan’s escort after failure and finished 742 XP short of level 5. Cedar, Balsa and Elm spent **30–32 minutes between rewards 3 and 4**, including travel and retries. Reaching level 5 took roughly 19–21 of those minutes. All three recalled Hob saying Big Pallet had supported the bridge. Look Up required level 8. At Ines, Balsa and Elm could only choose **Leave**. Both accepted The Drowned Locks. Only Elm entered.

## Design decisions to verify

| Evidence from play | Pass on replay |
| --- | --- |
| **Brasswick.** The clock, moving freight, wet paving and union jokes stood out. Faces looked stiff. Timber hid Dobbs for Cedar. A post hid Ines for Balsa. | Approach Dobbs, Ines and Voss from both sides. Faces and prompts stay clear through rotation. Accept and Collect preserve unread lines. |
| **Steering.** All five tried disabling follow. Balsa’s gallery marker shifted from 6 m right to 18 m left. First person helped Cypress and Elm travel but reduced awareness. | Pass mites, fight, disengage and return with follow on and off. Maintain heading and objective bearing. Recover the view in one action. |
| **Gatecrasher.** Breaks and sweeps felt good. Packs fell to repeated attacks. Cypress’s counter showed four larvae twice, 14 seconds apart (`6011`, `6025`). Elm saw tethers on the road but lost the brood on a cliff (`220855`, `221132`). | Test camera and terrain separately at the pillar and slope. Keep larvae reachable and warnings clear of controls. Four of five newcomers win within three tries and explain the counter. |
| **Controls.** Balsa and Hazel swapped weapons trying to heal. Hazel’s flask became a sword (`221926`, `221928`). Cedar’s inspection cards obscured Settings and DOWN (`187`, `256`). | Double-tapping a fixed kit during cooldown or rotation never swaps weapons. Escape closes inspection first. Defeat clears it. |
| **Progress.** Waste Not honoured prior work. Balsa saw ten jacks ready for board payout, then Dock Work at 0/8 (`215822008`, `220213359`). | Credit prior work once. Show payable jobs and XP remaining. After hand-in 4, Ines acknowledges Hob and offers immediate work without a level grind. |
| **West.** Cedar loved chaining an Indy Grab into a rail grind. Repeated flat-ground tricks helped earn 24,700. | Keep courses optional. Reward varied landings, give stationary grabs zero and preserve the best score on retry. |

**Four still reviews, no extra trials.** After the reports were locked, Hazel’s reviewers split over thumb overlap (A) and the clipped scope lesson at 0/3 (B). Elm’s prioritised sightlines and directions (A) or enemy placement and late travel refusals (B). Both flagged J versus L. Only L was tested and worked. Verify nest aiming, board contrast, current shortcuts and clear travel restrictions before tapping.

## Retest and limits

Repeat 60 active minutes on one frozen build with five new, unguided agents in these layouts, two deliberately slow or erratic. Log settings, interruptions, deaths, attempts, XP, hand-ins and unaided recall. Nobody should get stuck or die without knowing why. Lock reports before critique. Keep retests separate.

Use [independent groups](TESTS.md) at 4, 6, 8 and the ending. Ask what happened and what comes next. Require four of five to recognise the danger by 6 and explain Rook’s new job at 8. Five finishes, the 56-row review and a fresh sibling comparison remain separate checks.

Wall time includes reading and input/capture delays. Cedar excluded 69 and 91 seconds from 62:51. Cypress allowed about two minutes in 61:59 for failed input and reported a browser fault on close. Elm restarted after two disconnects and about four minutes of opening exposure. Causes are unknown. Frame gaps can hide dodges and deaths. These trials cannot establish game latency, frame rate, thumb comfort, audio quality or human difficulty.

Private archive · `shots/v4/playtests/<lowercase callsign>/` contains each `REPORT.md`, Hazel and Elm’s `FEEDBACK.md`, notes, logs and 332 individually linked frames. Paired numbers in the design table are filename prefixes under `evidence/` or Elm’s `shots/`. Keep this ignored directory outside served content.

## Two later unaided runs · 26–27 December 2026

Both agents remembered crate 412 walking away, enjoyed the range and valued credit for earlier work. Both lost their bearings near walls. **Neither reached the handoff to Ines.** Keep these results separate from the original five.

| Agent · simulated touch | Elapsed | Level | Last Shift | All quests | Overall | Visuals | Polish | Controls | Combat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Acorn · 852×393 landscape | 60:00 | 5 | 3/13 | 6/41 | 7 | 9 | 7 | 5 | 7 |
| Willow · 402×714 portrait | ≈59:43 | 3 | 2/13 | 4/41 | 7 | 8 | 7 | 6 | 7 |

**Acorn** collected the first three chapters at about 03:47, 08:46 and 28:08. Egan’s prompt competed with throwing Hob the line. Acorn rescued Hob and drove the wedge, then spent the last 13 minutes on Big Pallet. Nearby machines drew attacks away, the marker read 27 m during contact and one defeat meant a 75 m return. Check the counter window, retry distance and access to the second quest’s tracking button in landscape.

**Willow** spent about 25 minutes between collecting chapter 2 and opening chapter 3. Odell’s level 2 options left the next source of XP unclear. On two supply drops Willow couldn’t identify the last guard. The fourth quest hand-in was Mind Your Aim. Willow understood Gatecrasher’s shell and saw Finish twice. The second opening closed without clear feedback on the tap. Check directions to earned rewards, guard markers, boss health while targeting larvae and confirmation when Finish connects or expires.

Elapsed time includes reading and input delays. Willow’s game clock showed 57:29 near the end. Acorn froze the unchanged draft about 24 seconds late with no further play. Four subsequent still reviews added no trials. These screenshots cannot establish input latency, physical phone comfort or whether enemy difficulty needs changing.
