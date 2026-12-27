# Cratefall V4 economy checks

Unboosted, seed 412, 27 December 2026 UTC. With the district jobs, all three routes meet the [B5](../../docs/v4/TESTS.md) shopping check at every level from 2 through 18. Combat supplies **67.4–68.2%** of XP. From L10 onward all four bands meet their timing and combat-share targets. Faster early story payments put the Docks and Heights below target. Taking the Rivet Row patrol as well shortens the Slagworks and reduces combat's share there to **43.9–46.8%**.

## Reproduce

Run from the repo root with Node 24 and the installed dependencies.

```sh
node --test --test-concurrency=1 --import tsx tools/v4/economy*.test.mjs
node --import tsx tools/v4/economy.mjs
node --import tsx tools/v4/economy.mjs --jobs
node --import tsx tools/v4/economy.mjs --patrol
node --import tsx tools/v4/economy.mjs --jobs --patrol --json
node --import tsx tools/v4/economy.mjs --jobs --fast --json
```

The control prioritizes main work, claims contracts and local board pay, and buys permanent upgrades. The fighter also takes Waste Not. The explorer collects caches, cogs and supply drops. The course route takes seven golds before the story. All minutes in the harness are modeled.

- `--jobs` adds Hot Delivery through End of Shift, Calibration through The Echo Line and Blackout at Last Light.
- `--patrol` adds only Brask's optional Rivet Row patrol. Combine both switches to do the field work and the patrol. The hero accepts it after the Vault at L11, finishes available Slagworks work first and tackles the two daylight L13 camps at L12. Allow 70 seconds outbound, four per kill, at least nine between sites and 44 before reuse, then 30 back by signal post. One camp is mixed. Credit comes from real kills and board receipts, and the hand-in requires all 14 Riveters.
- `--fast` shortens the routine camp circuit. Patrol travel, field work and scripted boss times stay fixed.
- `--json` includes the first 900 seconds of economic events, purchases, blocked offers, quest timestamps, patrol credit per camp and seconds from each story payment to the next acceptance. XP crossing a threshold is split by amount consumed. Scrip belongs to the level where State credited it. L20 entry cash excludes rewards after capping.
- `--strict` exits 1 for missing B5 pairs, unbought stock, bands outside ±20% of [target](../../docs/AAA-PLAN.md#pacing-target-set-2026-11-25), a level over 1.5× target or a band outside 60–80% combat XP. This diagnostic still fails on the opening. The narrower regression tests pass.

## First 15 minutes

| Route | First Day | First gear | Gatecrasher turn-in | Last entry by 15 min | Wallet |
|---|---|---|---|---|---:|
| Fighter | 1:38 | Forge I at 2:48 | 8:42 | L4 +1,945 XP | 966 |
| Explorer | 1:38 | Forge I at 2:48 | 8:53 | L4 +684 XP | 1,171 |
| Course first | 11:34 | Boots I at 5:32 | 14:38 | L3 +856 XP | 308 |

First Day pays 260 of 300 XP. A camp of three commons brings that to 294. Four Hundred and Eleven adds 50 and crosses L2. Waste Not takes six plates and returns four for the 105-scrip forge. Each first gold pays 150 total and the medal set adds 600 once. The fighter has gaps of 61 seconds to the first kill, 70 between the first hand-ins and 90 to the Gatecrasher kill. The ledger records rewards. It cannot measure the feedback between them.

Big Pallet now pays a full L5 threshold of 3,930 XP. The standard fighter can take Survey Patrol or Glass Eyes immediately at L6 and reaches Look Up in 7.9 minutes without either. The optional bench and crane are excluded from this route. Two archived paid L5 saves held 3,631 and 1,820 XP. Under Load awards 1,270 once. The first crane delivery awards 860 with either the load or recovered offcuts. Together these place the second save at L6 +20, even with Dock Work already paid.

## Fighter pacing

| Band | XP | Target min | Control min | Jobs min | Jobs + patrol min | Fast jobs min | Kill XP with jobs |
|---|---:|---:|---:|---:|---:|---:|---:|
| Crate Fields | 1,890 | 10 | 10.5 | 10.5 | 10.5 | 10.5 | 35.4% |
| Pallet Docks | 11,570 | 26 | 16.1 | 16.1 | 16.1 | 8.3 | 51.2% |
| Plumb Heights | 24,220 | 36 | 24.9 | 24.9 | 24.9 | 13.3 | 56.1% |
| Slagworks | 76,650 | 45 | 48.3 | 46.4 | 37.0 | 26.3 | 63.6% |
| Rivet Row | 139,200 | 54 | 58.9 | 57.7 | 58.1 | 32.0 | 64.3% |
| Arc Field | 298,330 | 63 | 66.9 | 65.8 | 66.4 | 35.4 | 72.6% |
| L19 → 20 | 85,180 | 24 | 30.7 | 25.4 | 25.9 | 16.2 | 70.0% |

The [rates](../../src/data/balance.ts) at L10, 13, 16 and 19 are 35, 33, 38 and 21. The final climb uses mostly lower-level camps with an XP penalty. The table below sums all offers by their first level. A player may accept a job much later or skip it. For example, the 11,110 XP for Rivet Row appears at 11, is paid at 12 with `--patrol`, and contributes zero to the fighter's jobs-only route.

| Level | XP needed | XP first offered | Other XP needed | Fighter kills with jobs | Minutes |
|---|---:|---:|---:|---:|---:|
| 10 | 20,090 | 9,580 | 10,510 | 21 | 7.0 |
| 11 | 25,200 | 14,130 | 11,070 | 148 | 16.2 |
| 12 | 31,360 | 4,080 | 27,280 | 234 | 23.2 |
| 13 | 37,030 | 11,860 | 25,170 | 103 | 13.9 |
| 14 | 45,740 | 4,220 | 41,520 | 214 | 23.1 |
| 15 | 56,430 | 23,910 | 32,520 | 180 | 20.8 |
| 16 | 79,800 | 14,760 | 65,040 | 172 | 17.2 |
| 17 | 98,150 | 21,270 | 76,880 | 228 | 25.7 |
| 18 | 120,380 | 21,400 | 98,980 | 176 | 23.0 |
| 19 | 85,180 | 25,550 | 59,630 | 202 | 25.4 |

## The gap after the Vault

| Fighter route | L10 → 13 | Vault payment → Old Reliable | L10–12 kill XP |
|---|---:|---:|---:|
| Control | 48.3 min | 41.5 min | 74.1% |
| Slagworks jobs | 46.4 min | 39.5 min | 63.6% |
| Rivet Row patrol | 38.3 min | 31.3 min | 55.3% |
| Both | 37.0 min | 30.0 min | 46.8% |

The standard combined route clears eight camps, hands in the patrol with 21,361 XP toward L13 and still has 6:24 until Old Reliable. The next story interval, from Old Reliable to Grounded, takes 35 minutes. Give the player concrete district work and visible credit between these beats. Extra mandatory XP would shorten a band that already runs fast on some routes.

### Comparison with live movement

The [archived playthroughs](../../docs/v4/STORY-RUN.md) used a frozen build with Old Reliable at **14**, the Vault paying **4,020** and the patrol opening at **13**. They used the same L10–12 thresholds. The measured main-only and mixed L10 → 13 times were **31:30** and **33:22**. Combat accounted for 68.8% and 61.6% of XP logged in those levels across 269 and 247 kills. The logger assigns entire awards to the receiving level, so totals can differ slightly from the threshold split used above. Actual waits from Vault payment to Old Reliable acceptance were **41:14** and **34:38**.

Holding actions, kill awards and field earnings fixed from L10, increasing the Vault payment to 6,030 places L13 at roughly **30:44–30:57** and **31:19–31:31**. Giving the mixed route the earlier patrol, counting confirmed Riveters through the end of the fight containing number 14 and allowing 30 seconds to return, brings it to **29:58**, or **19:21 after the Vault**. These estimates stop at eligibility. The old recordings cannot establish how quickly someone would return to Brask or how changed levels affect real fights.

The local run archive contains `pace/reprice.py` and `pace/results.json`. It uses the level timestamps, chapter saves, camp encounters and the progress sampler's rounded XP percentages. Each bracket spans the last sample definitely below the revised threshold and the first definitely at or above it.

## Scrip and gear

A B5 pair requires a useful unowned weapon or fitting and a different desirable item blocked at the same stop. A clock repair can be the goal. For the stricter price check, the goal must meet its material and level gates. Both checks give **51/51** for each seed-412 scenario above, including fast jobs with the patrol. The [lean budget tests](../../src/data/tests/budgets.test.mjs) cover a low-income pattern.

- The L3 cell costs 190 against the 140 pike. Bandolier II at L6 costs 440 plus six wire. Energy Cell II at L7 uses two servos. Bandolier IV at L19 costs 3,800 and twelve wire, heals 77% and has a 7.2-second cooldown.
- Kills, camps and caches pay the standard jobs fighter 58,224. Contracts pay 34,690.
- Five [clock repairs](../../src/data/economy.ts) cost 125, 1,250, 9,000, 16,500 and 26,000. The fighter buys them at L2, 4, 9, 13 and 18 with jobs. The first Titan pays 1,560 directly, 2,500 in the box, 5,000 from Cratefall and 6,000 from the contract before variable loot.
- All three standard jobs routes spend 109,265 and enter L20 with 12,201 / 14,290 / 13,212. With the patrol these balances are 10,724 / 12,854 / 10,386. All three acquire every permanent upgrade. The fast course route with both options has only 916 left, so supplies and missed drops can delay the optional clock.

## Seed sensitivity

At standard cadence, seeds 1, 41, 411, 413, 500 and 900 gave 306/306 ordinary pairs with jobs alone and again with both options. The stricter price check gave 301 and 300 respectively. All 36 runs cleared the catalog. Jobs alone gave 66.8–68.3% combat XP and 43.8–49.4 minutes through the Slagworks. With the patrol, combat supplied 65.3–66.7% overall and 42.3–48.3% in that band. Seven of 18 patrol runs fell below 36 minutes there. Replay with `audit(seed, fast, jobs, patrol)` and close the loader in a finally block.

## Limits

The harness uses real reward handlers, quest checks, shop actions, camps, contracts and boss payouts. It scripts successful objectives, the Vault logic clear, a level 12 Warden and level 20 Titan. Field time uses authored minutes plus scripted fights. The standard circuits model six seconds per opening kill, then three per kill plus nine travel from L4. Fast circuits use two plus four after the opening. Both rotate day camps with 6% rares and at least 44 seconds before reuse.

The model shops at every stop and confirms its planned purchases. It excludes boosts, selling, consumable expenses, deaths, night farming and dungeon loops. The buyer tests cover async confirmation and stock changes. Bounties can stall on unsupported actions. The mobile bot's mixed route takes a different subset of work and skips defense jobs. The two methods answer different questions about rewards and travel.
