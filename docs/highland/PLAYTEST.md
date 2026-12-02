# Highland Foundry expedition · 1 December 2026

A fresh level-1 character took Odell's contract, killed Crate Mites, brought back scrap and spent the rewards in Brasswick. Forging the equipped Shop Blade raised its level-2 base attack from **12.72 to 14.628 (+15%)**. On the next trip the player defeated five more mites, including a rare, and returned to Pim. This pass used the running WebGL2 build at `http://127.0.0.1:5197/?q=medium`, a 402 × 874 portrait canvas at device pixel ratio 1 and an isolated headless Chromium session. The test runner steered through the virtual stick and camera inputs, pressed normal combat actions and tapped the real dialogue and shop buttons. It read character state for observation and navigation. The only direct save edit was the initial reset. XP ran at the normal rate.

| Elapsed play time | What happened |
|---|---|
| 0:17 | Accepted **First Day on the Yard** from Odell. The starter blade had 12.00 base attack, with three kits and 25 scrip. |
| 0:32–1:18 | The stock route also accepted **Borrowed Hooves**, rode the course and returned to Wren. This supplied extra scrip and adds a detour to the first-fight timing. Odell's original quest remained pinned. |
| 1:35–1:49 | At the first field sample showing kills, two mites had died and two Scrap Plating had entered the pack. By 1:49 the objective read 5/5. The player continued fighting on the return route. |
| 2:13 | Turned in **First Day on the Yard** with ten mites defeated. Level increased to 2, the same blade's base attack increased to 12.72 and the kit count rose from three to five. |
| 2:21 | Turned in **Waste Not** using six of the eight Scrap Plating already collected. The pack dropped to two scrap and the purse gained 45 scrip. |
| 2:31–2:36 | Paid 60 scrip for a Trainer Bow, equipped it in the second slot, spent 100 scrip and three wire on **Kit Bandolier I**, and learned Breakpoint. |
| 3:07 | Turned in **Mind Your Aim** after reaching the range and downing three dummies. The equipment list still contained the same blade and bow. The armory sells this quest's bow before hand-in, so a player can spend 60 scrip on the upcoming reward. |
| 3:53 and 4:22 | Died to a rare mite and then a normal mite while carrying four scrap back toward the gate. The scripted return repeatedly tried to reach town through aggro. Steering directly through the gate got the character to Pim. |
| 4:41 | At level 2 with the Shop Blade equipped, bought **Forge Tier I**. Four scrap became zero, 1,279 scrip became 1,159 and base attack increased by 15%. |
| 4:49–5:07 | Returned to the Crate Fields with the upgraded blade. The mite tally rose from 13 to 18, including a rare, with no further death. The player returned to Pim in Brasswick. Enemy movement, damage rolls and the two route choices differ between runs, so this establishes the stat change and successful rematch. It does not isolate time-to-kill. |

After a normal page reload, the returning-character card showed level 2 and **Continue**. Clicking it returned control at Pim with both gear slots, Forge Tier I, Kit Bandolier I, Breakpoint, 18 mite kills, 1,284 scrip and all four completed quests intact. The pack still contained seven kits, six scrap, four wire and two lenses.

![Four actual portrait frames showing a mite telegraph, Odell at level-up, Pim's forge purchase and the rare-mite rematch](expedition.jpg)

The live frames also show where the research still has work to do. The slate terraces and gate establish scale in the field. Odell's rounded pauldrons and face remain visible in the close-up, and the overlapping gold rings fill much of the rare-mite impact. Those are concrete targets for the portrait and combat-effects passes.

## December 2 release check

On playable commit `99f6824`, a fresh normal-XP character walked to Odell, accepted First Day on the Yard and took Wren’s riding job. The rider left the loose box through the open side, cleared the 12-ring lap in 27 seconds and handed the horse back. Odell’s hand-in raised the player to level two at 2:15. The player reached level three at 6:01 with 28 kills by the end of the run, zero deaths, zero stalls and zero damage taken. This scripted player used timed dodges and attacks. A separate starter-blade run took damage and returned to Odell with 84 of 120 HP after five mites. [Fresh-save runner report](expedition/level-1-to-3-release.txt) · [Starter-blade run in four frames](odell-first-day.jpg)

Two separate checkpoint fights used the native combat controls. A level-12 Bandsaw character cleared the Vault Warden in 94 seconds with one kit. A level-20 Rail Rifle character cleared the Titan in 161 seconds with zero kits. Neither character died. The Vault check began at the hall entrance with the chamber doors open. The Titan check began at its portal and verified the strongbox, open exit and return of player control after the collapse. [Titan fight and reward exit](titan-final-clear.jpg)

A separate update check created a level-three fixture with the original R1 executable (`26d30fc`). Chromium cached that build, downloaded the new worker at the same local address, and showed **Continue** on the next launch. The character retained 660 XP toward the next level, 342 scrip, five scrap, three kits, the equipped Rivet Rifle and the active Odell contract. One additional scrip saved in Highland Foundry remained after another reload. The fixture’s items and XP were staged through the original game’s state methods.

## Reproducing the route

Start a fresh game and talk to Odell in Brasswick. For the same optional income, take Wren's riding job and turn it in. Walk out the east gate, kill the mites, collect their drops, light Tallyline Post and return to Odell. Accept the available quests. Hand in six scrap, visit the armory and Pim, and do the north range. For a forge test, keep the Shop Blade in the first slot, take it back to the Crate Fields until the pack holds four scrap, return to Pim and use the normal upgrade interaction. Then fight the same enemy type using the same weapon.

The automated starting route is available in the [playthrough runner](../../tools/playthrough.sh). I narrowed its later choices to the forge and rematch for this test. An early browser-session restart interrupted setup. The table follows the same browser tab, including the focused route and its ending inventory. During one 180-interval `requestAnimationFrame` sample spanning the fifth kill, the median was 16.7 ms, p95 was 16.8 ms and the maximum was 16.8 ms. This is about three seconds of desktop browser pacing on the medium preset. Sustained iPhone rendering, touch ergonomics and thermal behavior need a device run.

## Crate Fields encounter check

A fresh level-1 run accepted Odell's contract after 18 seconds, turned it in at 2:05, and reached level 2. During four minutes the competent player bot killed nine enemies, cleared two camps and took zero damage. It used normal inputs, normal XP and the optional riding course. A second fresh run on the final pounce timings took 12 HP of damage in the Crate Fields, turned the contract in at 2:27, and finished the four-minute window at level 2 with 14 kills, zero kit uses, zero deaths and zero stalls. Both runs used normal player inputs.

Separate fixed-step encounters isolated the pounce. Each trial used a level-1 outdoor mite at the same starting range, with the normal damage and movement systems. The test selected the pounce, then let the game resolve it.

| Player response | Damage taken | Distance from landing point at impact |
|---|---:|---:|
| Stood still | 9 HP | 0.00 m |
| Continued jogging straight across the yard | 8 HP | 0.82 m |
| Dodged across the attack after the mite launched | 0 HP | 5.16 m |

The aim point stayed fixed after the warning locked in all three trials. The jogging trial led the player by 4.22 m. Four aggressive mites at first-camp spacing began six attacks in ten seconds, with at most one in windup or active at a time. In two 13-second trials using ordinary AI attack selection, one mite took 49 and 51 HP from a standing player. A player continuously changing direction around the yard evaded all three attempted pounces in each trial.

A matched level-2 rematch isolated the equipment gain. The test supplied exactly four Scrap Plating and the purchase funds, used the workshop's Forge I button, and ran the Shop Blade's light-hit damage calculation against two full-health 58-HP mites. Each blow used the same random seed as the corresponding blow in the other fight. The original blade dealt 12, 13, 23 and 10 HP. The forged blade dealt 14, 15 and 29 HP, finishing in three blows. Damage on a killing blow is capped at the remaining health. The staged encounter measures damage per blow, with the fresh-save route above covering navigation, earned loot and quest hand-in.

Run the [encounter checks](../../tools/highland/check-encounters.mjs) with `node tools/highland/check-encounters.mjs http://localhost:5197` against a running game server. It creates an isolated browser session, exercises the pounce responses and group limit, buys Forge I through the workshop, checks the matched rematch and closes the session.


## Calibration after returning to town

A normal-XP expedition earned the first drum-then-eye sequence in Rivet Row at level 13. After a supply trip the guide sent the player to level 17–18 riveters in the Arc Field. The test driver repeatedly stopped on the opposite side of the Blast Wall and failed to score a hit across it. Two stalls were recorded.

The waypoint now selects common riveters in the quest's own band, including camps that are still unloaded. Other eligible hits still count. With the same save at 1/2, the player returned to Rivet Row, landed the remaining sequence and handed the quest in at level 13. The driver used the normal crosshair to line up the named component and withheld skills while taking the shot. The saved quest recorded 2/2 and `done`.


## Forklift Union freight berth

The old defence target at (94, 90) intersected the dividing ridge. The new berth at (59, 118) lies under the dock loading crane. The stack, pallets and lashed load sit on their own sampled ground. The field quest driver accepted both dock jobs in conversation, left the defence radius until the hold failed, restarted at the stack, registered three waves, advanced the elite objective and handed in to Marlo Venn. The hand-in awarded 320 XP and 140 scrip. The driver steps and dispatches combatants for this interaction check. [The two sites in game](freight-berth.jpg)


## From a fresh save to the Titan hand-in

Rook started at level 1 with an empty save and normal XP. The first segment reached level 17, bought the Stormrod and Forge VI, and recorded 1,510 kills and zero deaths. Its three-hour runner limit ended the segment in Rivet Row. Four page reloads occurred, including a browser restart that restored the runner’s save. The two stalls exposed the Calibration routing and aiming defect described above. [First segment report](expedition/level-1-to-17.txt)

The second segment loaded the earned level-17 save with 60,640 XP and 137,688 scrip. Rook reached level 18 after 13:15 of play. The level-20 Crate Titan fight lasted 4:10, used two kits and took Rook down to 36% HP. The Titan died at 18:28, and the driver returned to Brask in Brasswick and turned in Cratefall. This segment recorded 164 kills, zero deaths and zero stalls. Both segments ran at 1× XP. Each report has its own clock and counters. Optional activities outside the driver’s repertoire are listed in the reports. [Boss and hand-in report](expedition/level-17-to-hand-in.txt)
