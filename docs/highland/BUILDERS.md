# Highland Foundry remaster work

The [approved quarry](approved-quarry.webp) sets the art direction. The [regional review](REMASTER.md) records which changes have reached the playable game. The west and east get a builder each. A smaller third assignment covers a mechanism that can be finished and tested independently.

| Work in progress | Branch | First delivery | Play check |
| --- | --- | --- | --- |
| Western proof range | `highland/west-range` | Rebuild the firing line, backstop and targets. Preserve the sightline from the shooter to the targets. | Score hits from the marked lanes and play Target Rush. Compare the R1 range camera and the player's view. |
| Eastern Rivet Row | `highland/east-rivet` | Give the Rivet Row combat yard a working riveting shop, with visibly supported machinery and stock. | Walk from the approach to the encounter. Fight a riveter with its drum and eye visible. |
| Gauntlet, Court III | `highland/gauntlet-bell` | Mount the shift bell on bearings, hang its clapper and time its swing to the final wave and victory. | Observe the transition and the return to rest in the running court. |
| Integration and review | `main` | Inspect the native changes, resolve overlap, merge and push playable increments. Update the R1 comparisons for each accepted area. | View the same camera before and after, test from player height, and run the combined release checks. |

The coordinator and two Astra builders use the three Codex CLI slots. Fable has the Gauntlet assignment. Each builder works in a separate Git worktree of this repository. The coordinator keeps the overall weekly Codex reserve at 1%.

## Integrated batch

| Delivery | Branch commits in main | Play evidence |
| --- | --- | --- |
| Western proof range | `e7ddd5e`, `67f3e6a`, `284f1f6` | [R1 and three matched player views](proof-range.jpg). All nine targets and ten Target Rush hits registered in both tested viewports. The west builder has moved to the riding circuit. |
| Riding circuit | `e0d7c8a`, `0a1a46f` | [Pickup, start and first bell](riding-circuit.jpg). A mounted lap crossed all 12 rings in 27.92 seconds. A missed first checkpoint added three seconds and left the bell still. |
| Rivet Row | `8071c90`, `6a97e87` | [Yard, approach and calibration](rivet-works.jpg). A drum hit followed by an eye hit advanced Pell’s quest. A second run followed both camp fights to 2/2 ready. |
| Slagworks | `34c5a02`, `f7f3caf`, `1ce0b2a` | [Cast house and haul road](slagworks-road.jpg). Hot Delivery reached all four gates at 400/400 HP. The east builder has moved on to Arc Field. |
| Summit Climb | `19644f4`, `416c792` | [Climbing face, nest and timber bearing](summit-climb.jpg). Both fresh-save runs reached the summit in 18.73 seconds. |
| West Gate cartway | `b6329b3`, `cd9b8aa`, `38ef405` | [West Gate to the climb yard](climb-cartway.jpg). The return walk went through the pull-in and out under the shelter. |
| Arc Field and Last Light | `3819021`, `e5b474b`, `efd12c5`, `498e09b` | [Feeder beds, relay room and Charge Run](arc-switchyard.jpg). All four gates registered in 11.42 seconds. |
| Benchmark Camp | `3934b28`, `4cd6f38`, `903582c`, `f7d4497` | [Survey transit and True North](benchmark-transit.jpg). Ilse issued the quest and paid the reward after the three resets. |
| Vault receiving hall | `ad4a73e`, `9fa71b1` | [Both sides of the passage](vault-receiving-hall.jpg). Centre and flank approaches passed on desktop and an emulated phone. |
| Court III | `6b0d7c6`, `e98a4e6`, `939f4e5`, `6239c5a` | [Passage, bell and final wave](court-three.jpg). The Court II approach was also tested in waves three and four. Holding west carried the player through the opening and started wave five at 3.8 seconds. |
| Crate Titan | `8b2ba70`, `d1d9a44` | [Five matched game views](machines/titan-firebox.jpg). The test exercised two, three and four vent sectors and checked damage on either side of a sector boundary. |

## Following the first deliveries

- **West.** Inspect the routes between the range, riding circuit and lake at player height. Carry the next rebuild into the sparsest approach seen on that walk.
- **East.** Follow the quest road from Rivet Row into the Slagworks. Prioritize the uniform ground finish and the outposts whose silhouettes still look interchangeable.
- **Characters and enemies.** Compare the cast at conversation distance and the enemies through wind-up, hit and recovery. Assign changes by character rig or robot family so two builders do not rebake the same model pack.
- **Interiors.** Compare the remaining Vault and Titan bays with their target paintings during ordinary combat. Track the outdoor Gauntlet with the eastern region.

A finished prop, a passed playthrough and a whole region at the target quality are different claims. Record the scene and the play check with each regional update.
