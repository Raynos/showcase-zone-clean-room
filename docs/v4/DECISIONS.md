# V4 implementation decisions

The [master plan](../V4-MASTER-PLAN.md) sets the target. The [audit](REVIEW.md) explains corrections to its baseline and arithmetic. The [build record](BUILD.md) separates implementation from measured outcomes. These choices were made during integration on 26 December.

## How to judge this build

The expanded remake brief makes nine in each dimension the ambition. A good average cannot settle a weak controls, polish or combat result. Gameplay, progression and interface changes are in scope. A familiar mechanic earns its place through the experience it creates. Returning players keep their progress.

- Keep the six equal category weights, all 56 rows and both hardware unknowns. A printed 9.0 overall and at least 9 for polish are separate requirements. Prefer a fresh comparison with all eight current builds over old review numbers. The old selection of 22 improvements gives only 8.4556.
- Parallel teams can work on separate districts while a build is being played. Keep each test build immutable. Bug fixes and art changes require fresh captures wherever they change the result. Do not combine the best measurements from several builds into a release result.
- Separate controls, comparative pictures, play and hardware. A reviewer who recognizes a late impact can compare a fight. They cannot certify latency, hit registration or a complete playthrough from a still. An instrumented bot can find dead ends without establishing how a new player learns.
- Keep the first calibration issue retired. The apparent choice of composition also hid a quest plate. The second issue matched both guidance timelines before encoding. Record every failed attempt in private. The [operator guide](../../tools/v4/judge.md) describes how to repeat this.

## What to borrow

Each source below is an observation from the [eight-zone audit](BENCHMARK.md). The implementation uses Cratefall’s own people, materials, routes and combat.

| Reference | Cratefall decision | How to challenge it |
| --- | --- | --- |
| Nine Dragon | Resolve a close camera against the hero, attacker and cover. Align weapon contact with sparks. | Force a duel between a supply crate and the gate. Roll past a large boss. |
| Pine Hollow | Protect the passage through scenery and give the square a daily routine. | Back into the west alley. Watch the same porter on a second visit. |
| Nalati | Match stance timing to distance, with independent hooves and reins. | Stop and reverse at gallop. Cross both eastern roads on a mount. |
| Sky Reach | Carry a distinctive silhouette from a vista to the route and illustrated atlas. Keep gear attached across inspection and play. | Change floors without moving horizontally. Remove a wearable and reload. |
| Driftwood | Use architecture, skyline, local work and gestures to distinguish people and destinations. | Compare hatless silhouettes, speaking faces and districts without labels. |
| Brasscap | Let the player close Tally’s book with an optional stamp. Have the town acknowledge the outcome. | Leave without stamping, skip Return, reopen the book and check payment. |
| Signal Dunes | Keep urgent hazards separate from deferred rewards. Show what an upgrade costs and changes. | Level up during a drop, then try to sell parts promised to a job. |
| Mossgate | Teach the Titan fight through visible supports and the machinery that takes the load. | Strike through a phase boundary without setting a jack. Restart during release. |

## Reversible choices

- **First view.** Brasswick’s clock, mail carrier and two people tell the story before travel. Portrait and wide screens follow separate tracks, with a stationary shot for reduced motion. Preserve the four timed lines across Arrival and the first warning. The camera data is in [scene-script.ts](../../src/systems/scene-script.ts).
- **Travel.** Keep the existing world boundary and input scheme. Move obstructions away from designated lanes. Strengthen solid stair cores, avoid adding walkable shortcuts through them, and give exits priority on cleared visits.
- **Progress.** Keep the old save slots. Import into separate regular and boosted V3 slots once, validate before saving and protect future versions. Preserve access earned in older worlds while gating the ending announcement on the first visible card. See the [save table](STORY-SAVES.md).
- **Economy.** Cap the full course purse at 150. Add optional late work within existing districts and protect reserved materials at merchants. Retain a five-step restoration as a long-term savings choice. The [model and sensitivity checks](../../tools/v4/economy.md) identify the assumptions that need actual play.
- **Audio.** Cache dialogue and orchestral recordings on demand, keep every spoken line captioned and keep the small local score available offline. Include the selected impact and footfall cuts in the install. A field take can be removed without blocking play.
- **Release.** The build ceiling is 65,000,000 raw bytes. Keep the separate 9 MiB compressed first-ready check. An audio-only change has to change worker identity. Keep a running tab on its own assets. The shared main branch deploys on push, so review builds stay local.
