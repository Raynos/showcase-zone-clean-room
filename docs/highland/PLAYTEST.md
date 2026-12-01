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

## Reproducing the route

Start a fresh game and talk to Odell in Brasswick. For the same optional income, take Wren's riding job and turn it in. Walk out the east gate, kill the mites, collect their drops, light Tallyline Post and return to Odell. Accept the available quests. Hand in six scrap, visit the armory and Pim, and do the north range. For a forge test, keep the Shop Blade in the first slot, take it back to the Crate Fields until the pack holds four scrap, return to Pim and use the normal upgrade interaction. Then fight the same enemy type using the same weapon.

The automated starting route is available in the [playthrough runner](../../tools/playthrough.sh). I narrowed its later choices to the forge and rematch for this test. An early browser-session restart interrupted setup. The table follows the same browser tab, including the focused route and its ending inventory. During one 180-interval `requestAnimationFrame` sample spanning the fifth kill, the median was 16.7 ms, p95 was 16.8 ms and the maximum was 16.8 ms. This is about three seconds of desktop browser pacing on the medium preset. Sustained iPhone rendering, touch ergonomics and thermal behavior need a device run.
