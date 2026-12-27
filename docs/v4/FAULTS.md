# V4 fault and evidence register

The [tests](TESTS.md) define the pass marks. **Recheck** means a local fix has evidence but still needs confirmation on the chosen candidate. **Open** includes a reproduced miss or a test without enough evidence. A blank result never contributes a point. Each row gives the next check that can change its status.

## R15 follow-up

The [eight changes and their checks](BUILD.md#r15--27-december) leave three
priority questions. Can a new player find the east gate, choose a moving
mite and explain the counter within ten minutes? Does the view stay clear
when a roll meets the stack? Seven late warning samples still failed in
63,396 checks, and one fight exceeded the 30-second limit. Can a real phone
open a new outfit and enter the Titan fight smoothly? The desktop trials
still measured a 56 ms cold fitting and an 81.5 ms upload on forced fallback.
The saved ending and two offline migrations passed in scripted Chrome runs.
Independent finishes and on-device performance remain open.

## Release risks

| Priority | Status | Area | Finding and next check |
| --- | --- | --- | --- |
| 1 | Open | Frame time and loss of context | At fixed Medium on [R12](BUILD.md#r12-frame-pacing), all 144 checkpoints fit the draw and triangle limits. Without detailed profiling, 4× play p95 reached 40.4 ms portrait and 44.4 ms landscape. All 27 gaps over 100 ms in that run occurred outside the sampled play windows. The separate 1× portrait run had a 121.8 ms play gap. Isolate initial program compilation, asset uploads, travel, the Titan and sustained traversal. Count every foreground gap. |
| 1 | Open | Phone and memory | R7 completed [three circuits per mode](SIMULATOR.md#three-return-trips-on-r7--27-december-2026) with no steady growth across town returns. Both modes dropped scale briefly and had gaps over 100 ms. A spontaneous loss before worker start, a prior 6.812 s stall and the first [R12 Safari title loss](SIMULATOR.md#safari-story-route--27-december-2026) remain unexplained. R8 completed both [30-minute drives](SIMULATOR.md#r8-endurance-and-recovery--27-december-2026), with no reloads or lost inputs. Both dropped scale and recorded long frames, including 836 ms in Safari and 1,428 ms installed. A deliberate loss on a separate origin recovered in a single reload. Trace the gaps near 692 seconds. Compare the 0.72 GB limit with the original memory metric. Measure heat and touch on hardware. |
| 1 | Open | Five strangers and finishers | All five opening players mentioned steering or directions on the first comparison build. Changes to both systems arrived after their start. Try the opening with fresh eyes. The [R12 Safari controller](STORY-RUN.md#safari-at-medium--r12) resumed three times and finished all 13 jobs at normal XP. Five fresh players must still do it using the screen alone. |
| 1 | Open | Combat, composition and map | In the [R5 rematch](COMPARISON.md), Cratefall won 8 of 18 comparisons including all three maps. Sky Reach swept exploration and opening motion. Recheck the moving freight sign, inn, speaker selection and passing pedestrian on a real approach. Recheck contact and recovery in the fight. Combat simulation advanced only one second in the R5 motion sample. |
| 1 | Open | Heights health loss | The original unexpected loss of 85 has no identified cause. A controlled 22.72 m fall took 35 HP, leaving 85 of 120. A 36.62 m fall took 85 HP. Record the next incident with pre-impact altitude, attack warnings, mount state and the named damage event. |
| 2 | Open | Cliffs and landmarks | Of 320 district guesses 304 were correct. Four views missed the four-of-five threshold. Repeat after the connected beds and climb fittings. The later paired cliff cost passes removed the earlier increase at Slagworks 19. Check the road separately on horseback in morning light. |
| 2 | Open | First camps | The [R12 sweep](BUILD.md#opening-combat-results) saw all 15 idle starts survive, with at least 22 HP. Only 8/15 attack-only runs took 18–36 HP. Gate answers won 3/3. One wider 30 Hz idle case still hid an entire warning. Check seed 15, adjacent packs and the value of a dodge. |
| 2 | Open | District and character panels | Test unlabelled faces and silhouettes on the rebuilt cast. Test full motion with no rings, gear changes with no stats and story comprehension at the specified stopping points. A readable still or useful debug overlay cannot close these. |
| 2 | Open | Progression | The reference seed reached 51/51 purchases with jobs. Price-only tests on six other seeds missed 5 of 306 with jobs and 6 of 306 with patrols. Local bounty terms reduce passive income. Count visits, fights, gear, cash and time during a fresh route. |
| 2 | Open | Sound | “Slag” and “muster” now read correctly in context on the test mix. Keep both and the vent warning in the phone listening pass. The current check uses a band-limited mix. |
| 2 | Open | Browser coverage | In a logged-in Mac session [WebKit 27.2](SIMULATOR.md#webkit-opening-route--27-december-2026) completed the opening walk, paired controls, Atlas and conversation. The same speaker stayed clear through rotation. Safari on iOS 27.0 Simulator also completed a scripted journey through the ending. Test the installed version and offline play on the same build. Check the 27.2 Simulator runtime before its next use. |

## Repairs to protect

| Owner | Status | Reproduction and evidence |
| --- | --- | --- |
| Route | Recheck | From the west arch, start First Day. Lose the crate at the trophy board, tap Route and press forward during the turn. After a fight near a wall, recover Tally without a map or forced camera. Repeat with follow enabled and with a manual pin. |
| First guard | Recheck | A touch script rolled and hit two guards at full health. Ask a new player to explain why the attack lit up. Let the bite pass without rolling and check for a false counter. Use the range bell, reload and repeat. Reward the first success once. |
| Thumb controls | Recheck | Test Short, Normal and Long with mirrored hands, switch stance while moving, rotate mid-drag and lift over a nearby action. Try the two pads together. Emulated touches passed the R14 practice sequence. On R15 check the last swipe sample, a two-thumb roll between frames and a movement-side tap on a pouncing machine. Comfort on a phone remains open. |
| South gate | Recheck | Arrive one level short after the seals. Check Tally’s offer and Odell’s exact XP gap with the range already paid. Lose to a larva and use the free road rematch. The loss must not spend scrip or move the character across the gate. |
| Crane | Recheck | The [suspended load](BUILD.md#fighting-under-the-crane) hid the Pallet Jack even while both centres projected onto the screen. R8 keeps the lens outside. Repeat at night with multiple machines, cross the raised beam on horseback, and work the crane with Egan on both phone layouts. One synthetic shoulder view still crossed the load. |
| Rest | Recheck | Walk to Bram at the field bench. Drag off each option, rotate, talk and leave. Open it again at dawn, choose to wait and check that the clock reaches 20:36 without reversing. A cancelled gesture must leave the day intact. |
| Camera | Recheck | Start a first-person ram counter with the machine behind you. Turn once with the camera button or N, verify the target before firing and check the same roll with sights held. The R9 trials passed [40/40](BUILD.md#countering-big-pallet) across all 13 weapons. Check an unprompted player’s timing in a real pack. Preserve free aim. |
| Recovery | Recheck | Leave the Vault for kits at each of four stations. Resume after losing the exam and after winning without claiming the chest. The old Warden return put Rook beyond the floor. Check death at every court with a hostile patrol outside. |
| Shops | Recheck | Approach Voss from both ends of the counter. Compare the exact position on exit. Buy one repair kit at each field stop. Try the last weapon using a slow swipe and the page controls in a short landscape viewport. |
| World | Recheck | Drop the ball and crates on the lock-up plates in six orders. Lamps and gauge follow pressure. Release, reload, and claim once. Rock hairpins, west alley, stable, diagonal ledge, uphill restarts and east roads now have movement checks. |
| World | Recheck | A High Workings stair and the Locks quay ramp admitted the player inside opaque steps. The physical cores now follow the old walking surfaces. Walk up and down, then push sideways. Cross the low Vault roller in both directions. |
| World | Recheck | The High Workings approach showed a hovering concrete block at (147.67,99.12). It was the end of a mast stay mounted at the distant tower's ground height. Place anchors against the terrain beneath each pad. Test rotated stays on the slope. |
| Lens | Recheck | Both timber gaps at the east gate let the player get into masonry. The gate, alley, supply, Rock and dungeon probes now exercise cover and giant framing. A 3-second locked direction must not bend with the lens. Test manually rotating while the camera is close. |
| Combat | Recheck | A landed crate could contain its own guards. Recreate the event on the road, try to target through the box and watch the guards move. Another check swaps and aims at all three lookouts. Preserve the no-attack rule in town. |
| UI | Recheck | Odell's plate disappeared under the minimap and another person's name crossed his face. Sweep both approaches while turning the phone, then open the counter and turn again. Check old objective and new objective before and after interaction. |
| UI | Recheck | A stacked indoor floor gave an identical map at two heights. Compare both drawings and names at identical horizontal positions in the Vault and Workings. Try recovery in combat, a cleared exit and an interrupted hoist. |
| Progress | Recheck | See [migration cases](STORY-SAVES.md). Open an old tab, finish in the new one and trigger pagehide in the old tab. Interrupt final payment, fail a write, skip and replay Return, and verify one heart, one purse, a visible card and no early announcement. |
| Progress | Recheck | Try selling or spending the last reserved scrap. Cancel, reconfirm on changed stock and tap twice. Land a stationary trick six times at the clock. Check the displayed medal against the actual wallet increase. |
| Runtime | Recheck | The initial tab of an older deployment could receive a newer model while executing old code. Verify two upgrades, a missing asset, altered bytes, cold offline and warm audio offline with the [worker tests](../../tools/v4/offline.test.mjs). |
| Audio | Recheck | With a delayed response, interrupt the offer or start another line. Assert that only the current cue can play and that the mouth follows the active voice. Repeat muted and offline. |

The six scoring categories stay separate. U4 and P6 stay unscored until actual device evidence exists. No bucket average, choice of favourable shots or synthetic route overrides an unresolved serious defect.
