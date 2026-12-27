# Last Shift save conversion

Normal and boosted characters move to `cratefall.save.v3` and
`cratefall.save.v3.boost`. The v2 sources remain available for recovery.
`parseSave` validates the old sheet before calling `migrateShift`. The
conversion grants no XP, scrip, trophies, weapons or repeat rewards. It
preserves the tracked job, bag, contracts, kill record, gate flags, course
times and field post history. The changed world stamp still moves unsafe
positions by the usual [save rules](../SAVES.md).

Every row below keeps its ID. A paid job remains paid, a claimable job
keeps the hand-in and an accepted job stays accepted even when a new
prerequisite applies on a fresh run. For changed tasks, existing proof in
the sheet counts towards the replacement. For collections, the pack count
at hand-in is authoritative. The XP and scrip columns show one normal
hand-in at base rates. Any boost applies through the usual XP function.
When an item stack fills, only the excess is exchanged for its sale value.

| Schema 2 job | V4 destination and credit | XP | Scrip | Items, access and effects |
|---|---|---:|---:|---|
| q_welcome | 1 · First Day. One or more prior mites satisfies both steps. Return to Tally | 260 | 20 | 2 kits |
| q_range | Side · Mind Your Aim | 360 | 30 | Trainer bow |
| q_salvage | Side · Waste Not | 80 | 45 | Takes 6 scrap and returns 4 |
| q_gatecrasher | 3 · The Gatecrasher. Keep the kill | 530 | 90 | 2 kits, g12 |
| q_docks | Side · Dock Work | 1030 | 120 | — |
| q_bigpallet | 4 · Big Pallet. Existing objective credit includes rescue and wedge | 3930 | 220 | 12 blast bolts, g23 |
| q_tour | Side · The Grand Tour. Existing Rock credit counts | 50 | 80 | Six visits |
| q_horse | Side · Borrowed Hooves | 20 | 40 | Horse whistle |
| q_heights | Side · Survey Patrol. Same drone count | 1570 | 240 | — |
| q_lenses | Side · Glass Eyes | 940 | 300 | Takes 5 lenses |
| q_prime | 5 · Look Up. Existing objective credit includes sight | 3560 | 380 | g34 |
| q_slag | 7 · Hot Work. A welder credits the bypass. Twelve and 4 cells credit the whole job | 2610 | 460 | Keeps cells. Slag's gate, wearable and stand-in still require evidence of the elite kill |
| q_vault | 8 · The Training Vault. Existing Warden credit includes log. Return to Brask | 6030 | 900 | Key on acceptance, vault_open, 1 core |
| q_nightshift | Side · Night Shift | 630 | 420 | — |
| q_storm | 6 · Storm Hour. Keep lit posts | 3000 | 700 | One fuse per unlit beacon while active, 20 shock bolts |
| q_workings | Side · The High Workings | 950 | 450 | hw_in, hw_clear, 1 core |
| q_locks | Side · The Drowned Locks | 610 | 300 | dl_in, dl_clear, 1 cell |
| q_row | Side · Rivet Row | 11110 | 700 | — |
| q_reliable | 9 · Old Reliable. Existing objective credit includes jack | 9150 | 900 | g56 |
| q_arc | 10 · Grounded. One sentry credits splice, twelve also credit relay | 10370 | 1100 | — |
| q_gauntlet | 11 · The Gauntlet. Existing clear credit includes roster | 11970 | 1500 | gauntlet_clear, 2 cores |
| q_foreman | 12 · Middle Management. Existing objective credit includes tag | 14720 | 1600 | shortcut, Titan clearance with gauntlet |
| q_titan | 13 · Cratefall. Keep kill and prior card | 15650 | 5000 | Single clock heart. An outstanding v2 job also pays its saleable Resonance Core |
| b1_holes | Field · Keep scope count | 30 | 30 | 1 kit |
| b1_lid | Field · Keep sequence and gate kill | 60 | 60 | 2 kits |
| b2_freight | Field · Escort Egan. Same route and checkpoints while Hob works the span | 270 | 90 | 2 kits |
| b2_union | Field · Same steps | 320 | 140 | 10 blast bolts |
| b3_north | Field · Same steps | 310 | 180 | — |
| b3_glass | Field · Same steps | 480 | 220 | 3 lenses |
| b3_level | Field · Same steps | 420 | 300 | 1 core |
| b4_hot | Field · Same steps | 940 | 320 | — |
| b4_cold | Field · Same steps | 3020 | 380 | 2 kits |
| b4_shift | Field · Same steps | 4080 | 460 | 1 core |
| b5_calib | Field · Same steps | 2710 | 520 | 20 piercing bolts |
| b5_reel | Field · Same steps | 4220 | 700 | 1 core |
| b6_charge | Field · Same steps | 2790 | 760 | — |
| b6_drop | Field · Same steps | 6550 | 900 | 2 kits, 3 cells |
| b6_slip | Field · Same steps | 5750 | 1100 | 2 cores |

### New jobs and field actions

| New job | Work | XP | Scrip | Items |
|---|---|---:|---:|---|
| q_411 | 2 · Four Hundred and Eleven | 50 | 35 | — |
| b5_echo | Field · The Echo Line | 13540 | 950 | 12 shock bolts, 2 kits |
| b6_blackout | Field · Blackout at Last Light | 25550 | 1800 | 2 cores, 16 piercing bolts |

A character already on Gatecrasher or beyond gets that chapter marked complete without
retroactive payment. The service road still opens at level 10. Elite kills
open the corresponding physical gate regardless of quest. An early visitor
gets kill credit at acceptance. The repairs still need doing before relief.

On acceptance and reload, Dock Work, Survey Patrol and Rivet Row count
the larger of existing progress and the local species board record. A
paid board proves ten kills, so it leaves four outstanding for Rivet Row.
Dock Work also honours the lifetime tally of Jacks and Big Pallet.
Overlapping records never add together. Claim each job in person once.

Pulling Hob clear writes `shift_hob` before the throw. A reload places
him safely ashore and leaves the separate support action outstanding.
Driving the wedge writes `shift_wedge` before the two blows. Both the
timber and its support resume in their final positions.

Once Big Pallet is paid, Ines offers **Under Load** on her workbench.
The first successful transfer awards 1,270 base XP below the level cap
and saves `shift_load_test` with the reward. Leaving early grants
nothing. Replays award nothing. Players can go straight to Survey Patrol
and Glass Eyes at level 6 or Look Up at level 7. If an inherited paid
job still leaves the player below level 6 after the model, Ines can
point to the dock crane or its offcuts when work is available. Neither
the crane nor the model is a story requirement.

The first signed shipment earns 860 base XP for learning the job. A clean
stop brings 75 scrip and a kit. A missed stop leaves the load at the other
post, where recovering the offcuts pays 20 scrip. For the observed level 5
save with 1,820 XP and the bridge already paid, the model and either first
shipment put the character 20 XP into level 6, in either order. No repeat
payment of the bridge job is involved. The cart by the north road shows
which part arrived and whether Dobbin used a splice.

Existing `gauntlet_clear`, a Titan job or a Titan kill keeps the road open.
In new games, both the Gauntlet and Foreman must be handed in. The lift,
the door and the rescue boundary all consult `shift_road`.

A new first Titan kill records `titan_manifest` with `titan_dead` if the
strongbox is still unpaid. Rook can open it on the arena floor or leave
it for Brask to deliver at the Cratefall hand-in. Both routes pay the same
2,500 scrip, four cores, five cells, five lenses, four kits and one cog.
Surplus sells at item value. This freight is separate from the 5,000 scrip
for the job and the defeat rewards. Claiming it sets `titan_chest` and
clears the waybill in the same reward transaction. Brask needs the kill
and the waybill. The absence of a chest flag on an old save is insufficient evidence
of an unpaid shipment.

Lit beacon flags restore missing Storm Hour counts on either schema. A
Vault job without its key or an open portal gets one replacement key.
An old Storm Hour completed before Look Up advances the crack when Prime
is handed in. A later Foreman job can still pay after the Titan without
replaying roll call. A prior v2 Titan kill retains overtime access through
the final hand-in. New offers, the headline and card replay wait for
`zone_card`.

The final hand-in writes payment, the repaired cliff, party, clock state
and the queued film together. A finished job with no `zone_card` waits
for play to resume after the conversation and film. Presentation of the
card sets the flag. A schema 2 save that already has the flag is treated as
having seen the ending. The old client could set it before drawing the card
and left no record to distinguish that case. The clock takes its single
quest heart when the fifth repair is paid, in either order.

On the first card **Finish for now** and **Back to the yard** have equal
weight. Finishing verifies the paid character and card receipt by reading
back the current slot. Only then does the square pause and say it is safe
to close. A failed write leaves the card open with **Retry save**. No
extra slot or quit flag is needed. **Resume** releases the camera and
clock. Reloading uses the saved position and skips the card. Neither
choice accepts an overtime job. The Shifts tab of the Tally Book replays
the card without another reward and returns to that tab.

Run `node --test --import tsx tests/saves*.test.ts tests/last-shift*.test.ts tests/ending-choice.test.ts`.
The built-world fixture uses real prompts and save data with simulated
travel and kill events. It tests progression independently of combat pacing.

## Exam and court recovery · R7

The first Vault visit records the highest earned station in `vault_pass`. Absent, fractional and out-of-range values mean the receiving hall. Logic certification and its 400 XP are committed together.

| Value | Resume at | Earned by |
| ---: | --- | --- |
| 1 | Combat hall | Logic sequence |
| 2 | Ascent | Combat waves |
| 3 | North gallery | First gallery landing |
| 4 | Warden exam | Reaching the exam deck |

A saved clear with pass 4 and an unclaimed chest returns to the reward. Once the player claims the chest the entrance offers a fresh replay. Existing clears without a station keep their old replay behaviour. The exam return stands on the upper floor at z −40.15.

A Gauntlet defeat gives a retry in the same court for this visit. Court I starts at wave one, Court II at wave three and Court III at wave five. This retry lives in the running encounter. Only the earned clear and roster progress carry across sessions.
