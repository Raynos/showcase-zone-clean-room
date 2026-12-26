# Cratefall V4 economy checks

Seed 412, unboosted, 26 December 2026. The [B5](../../docs/v4/TESTS.md) shopping result improved from **45/51 to 51/51**. On all three standard routes with the late jobs, fighting supplied **69.4–69.8%** of XP. From L4 through L20 every band on those routes was within 20% of target. The opening, a route that skips the jobs, and a sustained fast streak still raise warnings. All minutes below are modeled.

## Reproduce

Run from the repo root with Node 24 and the installed dependencies.

```sh
node --test --import tsx tools/v4/economy*.test.mjs
node --import tsx tools/v4/economy.mjs --jobs
node --import tsx tools/v4/economy.mjs --jobs --fast --json
node --import tsx tools/v4/economy.mjs
```

- The CLI's default is the control route. Add `--jobs` for Hot Delivery through End of Shift, Calibration through The Echo Line and Blackout at Last Light. Add `--fast` for a shorter camp circuit. JSON includes the first 900 seconds of economic events, all purchases, simultaneous blocked offers and per-level XP and scrip ledgers. XP crossing a threshold is split by amount consumed. Scrip belongs to the level where State credited it. Use L20 entry cash to exclude rewards after capping.
- `--strict` adds an all-band diagnostic. It exits 1 for missing B5 pairs, unbought stock, bands outside ±20% of [target](../../docs/AAA-PLAN.md#pacing-target-set-2026-11-25), a level over 1.5× target or combat share outside 60–80%. The combat range is an audit tolerance around M2's approximate 70%. Even with jobs the opening trips this diagnostic.
- Tests check real progression, quests and contracts, board claims, course medals with reloads, shop tiers and material gates, the clock, sales, cog exchange, overflow, drops, rare and champion bonuses, cosmetics, Titan and overtime rewards. The built-world test checks reachable interaction positions, retry checkpoints, actual waves, the named rare, breaker logic and one payment for each new job. It places the player directly and resolves battles through enemy death handlers.

## First 15 minutes

| Route | First Day | First gear | Gatecrasher turn-in | At 15 min | Wallet |
|---|---|---|---|---|---:|
| Fighter | 1:38 | Forge I at 2:48 | 8:42 | L4 +1,277 XP | 868 |
| Explorer | 1:38 | Forge I at 2:48 | 8:53 | L4 +427 XP | 1,166 |
| Course first | 11:34 | Boots I at 5:32 | 14:38 | L3 +646 XP | 308 |

First Day still pays 260 of 300 XP. One required L1 mite brings that to 268. A camp of three commons brings it to 294. Four Hundred and Eleven adds 50 and crosses L2. Waste Not requires six plates at hand-in and returns four for the 105-scrip forge. Boots I and Kit Bandolier I remain material-free. Each first gold still pays 150 total, the medal set adds 600 once, and the first gold alone covers the drum.

The fighter has gaps of 61 seconds to the first kill, 70 between the first hand-ins and 90 to the Gatecrasher kill. Explorer adds two 65-second drop intervals. Course travel plus runs can take 102 seconds. Check feedback during these intervals in a live playtest. The ledger only sees rewards.

## Level pacing

| Band | XP now | Target min | Old fighter, no jobs | New fighter, no jobs | New fighter, jobs | Fast fighter, jobs | Combat XP with jobs |
|---|---:|---:|---:|---:|---:|---:|---:|
| Crate Fields | 1,890 | 10 | 12.2 | 12.2 | 12.2 | 12.2 | 44.4% |
| Pallet Docks | 11,570 | 26 | 23.2 | 23.2 | 23.2 | 12.4 | 73.3% |
| Plumb Heights | 24,220 | 36 | 30.2 | 30.2 | 30.2 | 15.6 | 72.6% |
| Slagworks | 76,650 | 45 | 84.9 | 52.0 | 49.1 | 27.5 | 68.1% |
| Rivet Row | 139,200 | 54 | 99.0 | 64.0 | 60.4 | 35.9 | 71.2% |
| Arc Field | 298,330 | 63 | 78.1 | 64.2 | 66.4 | 35.3 | 69.2% |
| L19 → 20 | 85,180 | 24 | 66.7 | 30.0 | 26.9 | 15.8 | 70.0% |

The [rates](../../src/data/balance.ts) for L10 onward changed from 55/52/45/45 to 35/33/38/21. The final climb uses mostly lower-level camps with an XP penalty. Earlier thresholds and all pace targets stay intact. The L9 to L10 requirement increases from 10,010 to 20,090 instead of 31,570. Existing saves can hold XP above a reduced threshold until the next positive award rolls it over.

| Level | XP needed | XP from jobs first offered here | Other XP needed | Fighter kills with jobs | Minutes |
|---|---:|---:|---:|---:|---:|
| 10 | 20,090 | 7,570 | 12,520 | 21 | 7.0 |
| 11 | 25,200 | 3,020 | 22,180 | 194 | 20.3 |
| 12 | 31,360 | 4,080 | 27,280 | 218 | 21.8 |
| 13 | 37,030 | 7,520 | 29,510 | 186 | 20.1 |
| 14 | 45,740 | 12,450 | 33,290 | 136 | 17.8 |
| 15 | 56,430 | 13,540 | 42,890 | 207 | 22.5 |
| 16 | 79,800 | 25,130 | 54,670 | 156 | 16.2 |
| 17 | 98,150 | 21,270 | 76,880 | 247 | 27.7 |
| 18 | 120,380 | 21,400 | 98,980 | 172 | 22.5 |
| 19 | 85,180 | 25,550 | 59,630 | 216 | 26.9 |

The offer columns sum every quest at its offer level, independent of the replay. The fighter prioritizes the main jobs and can take Hot Delivery at L11 after Slag and the Vault. Cold Line and End of Shift now pay 12% and 13% of their levels. The Echo Line pays 24% after reading a lamp and defending freight. Blackout pays 30% after tracking the Lamplighter, taking it down and restoring coolant. Neither new job requires finishing another field chain. The fighter formerly needed 458 kills at 15 and 668 at 19.

## Scrip and gear

A B5 pair requires a useful unowned weapon or fitting and a different desirable item blocked at that same stop. A clock step can be the goal. For the stricter price check, the goal must meet all material and level gates. Both checks give 51/51 across fighter, explorer and course routes in each of the four seed-412 scenarios. The [lean budget tests](../../src/data/tests/budgets.test.mjs) independently cover a low-income shopping pattern.

- The L3 cell costs 190, giving a choice against the 140 pike. Bandolier II at L6 costs 440 plus six wire. Energy Cell II at L7 uses two servos from the Docks in place of two scarce power cells. At L19, 3,800 and twelve wire buy Bandolier IV, a 77% heal with 7.2 seconds of cooldown.
- Kill scrip keeps the L1–3 curve then grows by 0.25 per level before rounding. This also controls camps, jackpots, bounties and supply drops. Kills, camps and caches together previously paid the fighter 244,975. The standard jobs run now gets 63,945 from those sources, with fewer required kills. Contracts still pay 34,690.
- Five [clock repairs](../../src/data/economy.ts) cost 125, 1,250, 9,000, 16,500 and 31,000. The fighter buys them at 2, 4, 7, 12 and 18 with jobs. The first Titan still pays 1,560 directly, 2,500 in the box, 5,000 from Cratefall and 6,000 from the contract before variable loot. The 5,200 Rail Rifle and final repair compete for savings at 18.
- All three standard jobs routes spend 114,265 and enter L20 with 13,208 / 14,517 / 15,061. Previously the control routes spent 64,510 and kept 239,722–251,801. All four scenarios reach every permanent purchase. The fast jobs fighter has only 1,143 left at cap, so supplies and missed drops can delay the optional clock.

## Seed sensitivity

With jobs at the standard cadence, seeds 1, 41, 411, 413, 500 and 900 gave 306/306 ordinary B5 pairs and 299/306 price-only pairs. All 18 runs cleared the permanent catalog. Combat supplied 67.9–70.2% of XP. Five explorer runs flagged a late pace issue, four in Rivet Row and one in the Slagworks. To replay another seed use the exported `audit(seed, fast, jobs)` and close the loader in a finally block.

## Limits

The harness uses real reward handlers, shop actions, camps, contracts and boss payouts. It scripts main objectives, job interactions, a level 12 Warden and level 20 Titan, the Vault logic clear and successful pickups. Field time uses authored minutes plus scripted fights. Calibration weak hits require no kill. The standard circuits model six seconds per opening kill, then three per kill plus nine travel from L4. Fast circuits use two plus four after the opening. Both rotate day camps with 6% rares and at least 44 seconds before reuse. Course first takes seven golds at par plus 42 seconds per transition and a 60-second hover session. Explorer adds two chest/cog pairs and a normal drop per band.

The model allows shopping at every stop, with no boost, selling, consumable expenses, deaths, night farming or dungeon loops. Bounties may stall on unsupported actions. Fast streaks undershoot time targets. Skipping late jobs leaves 86% combat in Rivet Row and 100% at L19 for the fighter. The existing bot skips defense jobs, including The Echo Line. Real movement, bot timing, combat difficulty, gear visibility and the player's experience still need live verification.
