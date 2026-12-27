# Cratefall V4: the master plan

> Written by Claude (Opus 5.6) for Jake, 2026-12-26, at `23660bf`, with an
> independent audit of the code and art by Codex (GPT 6.3 Astra, high), which
> then attacked the draft twice. The tests are in [`v4/TESTS.md`](v4/TESTS.md).
> Status: **in development, authorized 26 December**. It runs
> without Jake: no step waits for a playtest, a phone or an approval. It replaces
> `AAA-PLAN.md`, `REMASTER.md` and both `NEXT.md` files as the list of what to do
> next. The remake brief below takes precedence over older design constraints.

## Revision after review

[Audit, art direction and build contract](v4/REVIEW.md) governs this revision. Jake authorized a parallel Codex build. Visual quality on the ordinary route is a separate release gate. The historical scores below describe the old build.

### Remake brief · 26 December

Jake wants a **9 or better in every dimension** and a stronger zone than all eight peers. The [first comparison](v4/COMPARISON.md) and [hour-long trials](v4/PLAYTESTS.md) set the starting point for the final pass. Use the [research findings](v4/RESEARCH.md) to choose interventions. Treat the older schedule as an estimate. A failed experience takes priority over preserving a mechanic or sticking to its phase.

Keep the identity a returning player would recognise. The mountain, the old freight yard, weather on stone, absurd little machines, the Titan, the western courses and the crew's humour belong together. Preserve existing saves, earned work and freedom to wander. Change controls, encounter rules, rewards, graphics, animation, sound, interface and routes wherever that makes a better game.

1. **Keep the player in control.** Hold direction through target changes, make camera assistance optional, recover the view in one action, keep healing in one place and make every visible fire control work. Measure at the gate, in crowds and under the player's thumbs.
2. **Make the next decision clear.** Protect each conversation from an accidental early hand-in. Give each machine a visible job, a readable danger and a counter. Let players prove what they learned with the actual equipment.
3. **Give work consequences.** Honour patrols already counted by the boards. After the bridge, put the next job in reach at once. Let players see how the load moves at Ines's bench and see what returned cargo changes in town. Neither optional work nor a medal may block the story.
4. **Direct the ordinary camera.** Test the unassisted approach, turn, ride, conversation and crowded fight. Keep the route legible across weather, shadows and device rotation. Inspect HUD-on frames at normal scale before judging the art.
5. **Judge a frozen build again.** Retain the six-category and 56-row record. Show any category under nine alongside the overall score. Repeat the head-to-head exercise, story run, input checks, savings and performance measurements. Keep physical-device results distinct from local emulation.

### Integration review · 27 December

**Estimated completion at R15 is 95%.** This is a work estimate. The six weights below total 100. The [build report](v4/BUILD.md#r15--27-december) records what ran and the [evidence register](v4/EVIDENCE.md) records what remains to be proved. Treat a new score as earned only when a new review covers the change.

| Part of the plan | Work credited | What keeps it open |
|---|---:|---|
| Baseline and audit | 4 / 5 | Complete a matched device comparison on an ordinary phone. |
| Core systems | 19.5 / 20 | Check cold gear previews, travel and sustained frame times on a phone after the light meter and texture changes. |
| Opening quarter hour | 14 / 15 | Confirm that a newcomer can find the first hand-in, anticipate a charge and land the counter. |
| Rest of the zone | 25 / 25 | All 13 hand-ins reached the card on [the interrupted Safari run](v4/STORY-RUN.md#safari-at-medium--r12). Independent finishes count under review. |
| Testing and polish | 24.5 / 25 | Normal and boosted V2 saves resumed offline twice. Repeat the control, save and visibility checks on hardware. |
| Independent review and fixes | 8 / 10 | The rematch, first hours and short opening trials led to eight new changes. A fresh ranking and independent finishes on one candidate remain open. |

R15 adds half a point for moving exposure measurement onto the GPU and spreading large texture uploads across the door transition. The other half comes from the controls, one-time rewards and offline upgrade checks. The [eight playable changes](v4/BUILD.md#r15--27-december) run from the first roll to the last delivery. The [illustrated walkthrough](https://cratefall-v4-last-shift.raynos.chatgpt.site/#r15) shows the inputs and their results.

All four [R6 hour reports](v4/PLAYTESTS.md#four-fresh-hours--r6) scored visuals 9 and overall 8. They averaged **7.5 for polish, 5.5 for controls and 6.75 for combat**. They played from still frames with no audio. Their lowest marks make camera recovery, control clarity and the time to recognise a counter more urgent than adding another set piece.

The two complete [ten-minute runs](v4/PLAYTESTS.md#the-first-ten-minutes--r13) scored controls 6/10 before R14 and R15. Route now turns toward the next walkable leg and shows the first steps on the ground. The first guard commits to the bite when Roll lights up, and a successful reply shows damage at contact. The [interactive journal](https://cratefall-v4-last-shift.raynos.chatgpt.site/#first-day) covers the route from Odell to Tally, the bell drill and both thumb settings. Test whether someone playing for the first time can recognise the attack and respond unaided. Keep [each build’s play reports](v4/PLAYTESTS.md) separate from the [56 verification rows](v4/EVIDENCE.md), the [controlled story runs](v4/STORY-RUN.md) and the [art comparison](v4/COMPARISON.md). A passing script can coexist with a confusing fight.

| What changed the plan | Action | Repeat on the final candidate |
|---|---|---|
| R5 won all three map comparisons, two fight stills and two fight clips. The walk beyond the square placed fifth, third and fourth. | Let the winged freight stamp move over the arch. Show an inn at work below it. Keep room for a rider and a clean silhouette through the bunting. | Ride and walk both ways, rotate during a conversation, then compare the unscripted street with Sky Reach and Mossgate. |
| Every early player lost their bearings. A player beside Big Pallet saw 27 m. | Keep movement steady by default, preserve manual and follow options, use live machine positions and keep the player’s route through a supply drop. | Sprint after 412, take the wrong turn, lure a boss off its post, heal, switch targets and get back to the road unaided. |
| New players understood the shell before they could land the counter. | Teach distance as well as timing. Put the opening on the actual last larva and the advice on the actual killing blow. | Check both sides of the skill radius, a pounce already in flight and the weapons available before the pass. |
| One long playthrough reached chapter 13 but lost time repeating the exam route and fighting to restart the Gauntlet. | Keep earned certifications, restart at a safe court and make each engaged jack visibly take the Titan’s weight. | Leave for kits, reload, die at the Warden, reach the next court and read the Titan’s objective from under its arm. |

## 1. The short version

V4 aims to make Cratefall the first zone to score 9 out of 10. It scored 7.02
in its last blind review, and polish was its lowest category at 6.50.

1. **Polish three times over.** Fix the systems that cause the faults first.
   Hold every new piece to counted pass marks. Reserve the last third for
   play, corrections and comparison. Over half the budget is polish.
2. **Keep** the zone's map, the wet nights, the Titan, the supply drops, the
   western courses and the rule that robots attack in turn.
3. **Rebuild** daylight, the people, the hero's motion, the blows, the cliffs,
   the camera, the waypoint and the HUD's notices.
4. **Add** a real story with voices and cutscenes, a recorded score, gear that
   shows on the hero, and a town that changes.
5. **Add no new land.** No new bands, courses, dungeons or enemy families.

### How likely is a 9?

It would be a first. The numbers, so nobody is surprised later:

| Fact                                              | Score |
|---------------------------------------------------|------:|
| Cratefall's last review, 3 December (7.07, 7.14   |  7.02 |
| in the two before it)                             |       |
| Best any zone has scored (Driftwood, 22 December) |  7.56 |
| The best score any zone holds on every row        |  7.75 |
| Every row at 8                                    |  8.00 |
| Every row at 8, and 22 chosen rows at 9           |  8.46 |
| Every row at 9                                    |  9.00 |

So copying the best of the other zones cannot reach even 8. A 9 needs things
none of them has done, polish above all: no zone has scored above 6.67 there.

**Release requires a printed 9.0, polish at least 9, and a higher unrounded score than every other clean room.** Compare the same rubric on pinned builds, with the same exclusions, layouts and evidence rules. No tie counts as a win. A missing comparison stays open. Use [the eight-room benchmark](v4/BENCHMARK.md) to choose ideas, then prove their effect here. Historical reviews are context only.

V4 has three checkpoints, each with its own blind review. The first two are internal milestones:

| Release | Mark                                 | What it proves         |
|---------|--------------------------------------|------------------------|
| V4.0    | No row under 8 (8.0 overall)         | Best zone so far       |
| V4.1    | 22 rows at 9 (8.46 overall)          | The pillars are nailed |
| V4.2    | The review prints 9.0, and polish    | The goal               |
|         | itself is 9                          |                        |

The review rounds, so 8.95 prints as 9.0. Polish has its own mark so that a good
average cannot hide a bad floor.

**The map is not capped at 8.** The review capped it because that row covers a
world map *and* a zone map, and Cratefall has only the second. V4 builds the first
(section 10), and the review brief for Cratefall drops the cap, as Jake asked.

**Two rows cannot be fully proved without a real phone:** how touch feels (U4) and
the frame rate on the device (P6). The review leaves them as "?" and does not count
them. V4 still holds both to the marks in 4.3 on the Simulator.

Iterate within the build window, with separate assessments at each milestone. Missing the final target leaves a candidate under review.

My own guess is that V4.0 lands between 7.8 and 8.2. Past that nobody has any
evidence.

## 2. What Jake asked for, and where it is

| Ask (2026-12-26)                              | Section | Phase    |
|-----------------------------------------------|---------|----------|
| "the first 9/10 zone"                         | 1, 11   | all      |
| "double & triple down on polish"              | 4       | 1, 4, 5  |
| Graphics "is everything": zone, NPCs, enemies | 5       | 2, 3     |
| Animations                                    | 5.3     | 2, 3     |
| The combat experience                         | 6       | 1, 2, 3  |
| Story remaster                                | 7       | 0, 2, 3  |
| Cutscenes and dialogue like the other rooms   | 8       | 2, 3     |
| Sounds and music                              | 9       | 0, 2, 3  |
| HUD, UI, minimap, map                         | 10      | 1, 2     |
| Learn from the other rooms                    | 3       | all      |
| Fold in the rewritten `BORROW-R3.md`          | 4.2, 12 | 1, 2, 3  |

## 3. What the other rooms teach us

Cratefall is one of nine zones. All eight others were read for this plan:
their plans, reviews, hand-overs and history. These are patterns across a few
rounds, not proof of cause.

| Lesson                            | Evidence                             |
|-----------------------------------|--------------------------------------|
| Fixing play faults lifts scores   | Mossgate: +1.31 in about two days    |
| Matching pictures does not        | Mossgate's next 922 commits: -0.13,  |
|                                   | no graphics row moved                |
|                                   | Cratefall's 38 critic rounds: -0.12  |
| More commits is not more score    | Brasscap: 3,669 commits for +0.39    |
|                                   | Driftwood: 331 commits for +0.88     |
| Polish left to last gets cut      | Driftwood, Brasscap, Sky Reach and   |
|                                   | Signal Dunes all ran out before it   |
| New content lowers polish         | Mossgate -0.67, Nalati -0.50         |
| Green checks miss the real faults | Nine Dragon: 2,997 tests passed, and |
|                                   | Jake saw towers hanging in the air   |
| Fresh eyes must look early        | Nine Dragon's city: rejected 4 times |
| A phone can sink a release        | Driftwood's stability fell to 4 on   |
|                                   | Jake's phone report                  |
| One rich piece shames the rest    | Brasscap's "no placeholder" row fell |
|                                   | when new props stood by old ones     |
| The 9s came from story, a clear   | Driftwood has seven rows at 9,       |
| idea, distinct places and people  | Brasscap two                         |
| Rebuild what the player touches,  | Signal Dunes: +1.16. A full remake   |
| keep the world                    | at Sky Reach bought less: +0.98      |

**The trap to avoid is our own.** Cratefall's last remaster ran 108 look
experiments and 38 critic rounds on still pictures, and the score did not move.
The review plays the game. V4 is judged by playing it.

## 4. Polish

### 4.1 The causes, not the symptoms

Reviewers name the same faults in all nine zones. Most come from a few systems,
and those systems also hold down composition, traversal, the HUD and combat.
Each gets one owner, and the owner fixes the whole class of fault.

| System    | Faults it causes today                                  |
|-----------|---------------------------------------------------------|
| Lens      | Camera in rock, beams and robots; attacker out of frame |
| Body      | Snags, falls with no way back, the horse stuck at a gate|
| Guide     | Wrong gate named; a pin over the tracker; wrong prompts |
| Notices   | Banners over faces; five lines stacked in a fight       |
| Fairness  | 13 to 21 robots roused by walking through a field       |
| Truth     | Counter at 4/3; bars that never fill; stale labels      |
| Damage    | 85 health lost on a ride, and nothing can say to what   |
| Close-ups | Bow, hands, faces, sleeves and sign backs at one metre  |
| Outcomes  | A supply crate that vanishes; an ending you can lose    |
| Memory    | 1.45 GB in the Titan hall                               |

**How each is fixed**

- **Lens** (`src/core/camera.ts`, `camocc.ts`). One owner decides where the camera
  finally sits: following, aiming, talking and in scenes. The player's thumb
  always wins. It collides with *drawn* shapes, not only physics ones: Pine
  Hollow found a talk camera passing every check while a shield covered the
  speaker's face. In at once, out over 0.4 s. It lifts uphill, keeps the attacker
  and Rook in frame, and steps back for giants.
- **Body** (`src/entities/player.ts`, `src/world/west/mounts.ts`).
  Hero and horse slide along things and never stop dead. Sweeps look for solids
  nobody can see, drops with no rail, ledges with no way off, and floors over
  nothing. They also test jumps and banks, not only roads: Mossgate missed a
  hole beside its hub because it took a jump to find it.
- **Guide** (`src/systems/guide.ts`, `route.ts`). The marker already points at the
  next corner on open ground. It gives up indoors, on ladders, near the goal and
  above ground, and draws a straight line instead. It learns doors, stairs and
  portals, and says so when a way is locked. No zone has this right, and it feeds
  four rows.
- **Notices** (`src/ui/notices.ts`). News gets one lane: one line, 2.5 s, never
  over a face or a panel. Danger never waits in that lane; it shows at once, on
  the ground and at the screen's edge.
- **Fairness** (`src/systems/mobs.ts`, `engage.ts`). The attacker limit stays,
  but today a roused robot wakes every idle one within 9 m, whichever camp it
  belongs to (`mobs.ts:1144`). Each camp gets its own alert group, its own
  reinforcement limit and an edge where it gives up.
- **Truth.** One record per quest, course and place holds the destination, the
  progress and the next step. Dialogue, tracker, marker, map and log all read
  it. Compass words are checked against real coordinates.
- **Damage.** Every loss of health goes through one record: what, from where,
  how much, and what the player could have done. Sound, hurt flash and the death
  screen read it. Today a long fall takes health directly and names no cause
  (`src/game.ts:264`).
- **Outcomes.** Every big moment has a start, a blow and an aftermath: the crate
  strains, bursts, stays open, then pays. Reward, changed town and the ending
  still owed are saved together, so closing the game loses none of them.

### 4.2 Fix first: the review's list

All eleven come from `BORROW-R3.md` (rewritten today). No commit since the
review has aimed at them; the source commits since are graphics, saves and
trailer work. Codex and I both checked them in the code. How each is tested is
in `v4/TESTS.md`.

| #  | Fix                                                  | In code today |
|----|------------------------------------------------------|---------------|
| 1  | Lock-up Puzzle counts plates held now, never 4/3     | Broken        |
| 2  | Sword-to-scope swap works at all three lookouts      | Broken        |
| 3  | Gatecrasher: every line and pin says south gate      | Broken        |
| 4  | Quest-log bars fill truthfully                       | Broken        |
| 5  | Odell's name and "!" sit overhead from 3 to 20 m     | Needs playing |
| 6  | Banners wait for panels and talk; landscape          | Partly fixed  |
|    | waypoint clears the tracker                          |               |
| 7  | The Rock: back from any fall in 20 s; stable: ten    | Needs playing |
|    | rides with no snag                                   |               |
| 8  | Find the silent 85-health loss on the Heights ride   | Needs playing |
| 9  | First camps do not chain; standing still survives    | Broken        |
|    | 30 s; mashing one costs 15 to 30% of health;         |               |
|    | Gatecrasher lasts 60 s                               |               |
| 10 | "Test course" labels gone; plaza slab gone           | Label broken  |
| 11 | Titan hall memory halved, no growth in three visits  | Needs playing |

**Causes already found**

- **1:** the counter adds one each time a plate goes down, so stepping off and
  on counts twice. The gate itself wants all three at once
  (`src/world/west/physics.ts:410-418`).
- **2:** two of the three lookouts stand inside the camp's 12 m safe ring, where
  weapon swaps are switched off (`src/data/outposts.ts:22`,
  `src/world/outposts.ts:627`).
- **3, 4, 10:** `src/data/quests-field.ts:78`, `src/ui/panels.css:188` and
  `src/game.ts:538`.

**More that the audit turned up**

- The ending is marked as seen 1.1 s *before* it plays. Close the game in that
  gap and it never plays by itself again (`src/systems/ending.ts:31`).
- Waste Not counts scrap already in the bag, so it can be ready the moment you
  take it.
- Five quests give wrong directions, not one: Lid on It, Dead Freight, Glass
  Thief, Cold Line and one of the two about Plumb Line Prime.
- Chat says the horse is for the west side only. It is not.
- The game's own frame recorder throws away any freeze of a second or longer
  (`src/ui/perf.ts:65`), so its reports can look smooth when the game was not.
- The loading screen's list of places leaves out Arc Field.
- Some sounds start only when the screen shows certain English words
  (`src/core/audio/director-content.ts`). Rewriting the script would silence
  them, so this is fixed before any story text changes.

### 4.3 Pass marks

The headline marks, with today's reading where there is one. The full list, one
test for each fix, borrow and row, is `v4/TESTS.md`. **A failed mark blocks the
phase it is due in, and every phase after.** Driftwood measured its camera, missed
its mark by 28 points and shipped anyway; reviewers named it.

| Area      | Pass mark                                 | Last reading    |
|-----------|-------------------------------------------|-----------------|
| Camera    | 0 frames inside solids in 10 awkward min  | Not measured    |
| Fights    | Rook and attacker seen in 95% of frames,  | Not measured    |
|           | and in every frame of a dangerous wind-up |                 |
| Movement  | No blocked stop over 0.5 s; no rescue     | Snags known     |
| Rides     | East Gate to Tallyline, Docks gate to     | Snags known     |
|           | Benchmark Camp, nonstop, both ways        |                 |
| Falls     | Walk back from any fall in 20 s           | Two near locks  |
| Guide     | A walker using only the marker finishes   | Not measured    |
|           | every main quest, no stop over 5 s        |                 |
| Roused    | Standing still in band 1 survives 30 s    | Down in 18 s    |
| Bite      | Mashing one first camp costs 15-30%       | 9 HP in 22 kills|
| Bosses    | 4 of 5 fresh agents win within 3 tries    | Gatecrasher fell|
|           | and can say what beat it                  | in 24 s         |
| Hits      | Contact seen on 8 of 10, for each weapon  | Not measured    |
| Screen    | Danger at once; news one line at a time   | Notices stack   |
| Talking   | Quest accepted within 3 taps, no waiting  | About 8 taps    |
| Pace      | Something new every 20 to 40 s            | About 59 s, east|
| Purse     | Always buys something, never everything   | 1,090 in one lap|
| Every view| 32 spots: none over half bare or repeated | Not measured    |
| Any frame | 90 of 100 random frames look finished,    | Not measured    |
|           | and none has a serious fault              |                 |
| Drawing   | 280 draws, 900k triangles, worst view     | 251 and 1.40M   |
| Memory    | 0.72 GB in the Titan hall; no growth      | 1.45 GB         |
| Phone     | iPhone 17 Pro Simulator: 30 minutes, no   | Never run       |
|           | crash, no reload, no freeze over 0.1 s    |                 |
| Slow phone| Chrome slowed to a quarter speed still    | Never run       |
|           | holds 60 fps                              |                 |
| Whole run | Two full runs, fresh save to end card, no | Never done      |
|           | boost, one final build                    |                 |

The five borrows in `BORROW-R3.md` are all in, with their own marks. V4 also takes
on the two things that brief left out: stacked messages and the supply crate's
burst.

### 4.4 Finding faults the way a player does

| Finder                | How it works                                      |
|-----------------------|---------------------------------------------------|
| The stranger          | A fresh agent plays each finished build from New  |
|                       | for 30 minutes, seeing only the screen. It was the|
|                       | best finder in Signal Dunes and Brasscap          |
| Five strangers        | Five fresh agents, an hour each, after Phase 2 and|
|                       | before release. Told nothing. Two play badly on   |
|                       | purpose: slow, lost, mashing                      |
| The marker walker     | Walks only where the screen points. It found a    |
|                       | flipping marker Driftwood's bots had missed       |
| Random clips          | Ten-second clips from random moments, not staged  |
| Sweeps                | Hidden solids, open drops, ledges, holes          |
| The code reader       | Codex reads for locks and lies. In Driftwood it   |
|                       | found two quest locks no playthrough had          |
| The blind judge       | Never saw the project. Compares our clips with the|
|                       | best zones' clips, names hidden, and says which is|
|                       | better and why                                    |

Rules, each learned the hard way in another room:

- **A new check must first catch a fault,** on today's build or on one broken on
  purpose. A check that has never failed proves nothing.
- **Fix the kind, then sweep for the rest of it.** Sky Reach fixed one ledge;
  the reviewer was stranded on the next one.
- **Whoever built it does not pass it.** An in-house critic who watches fixes
  land marks high: Mossgate's by about 0.7, Sky Reach's by 0.4.
- **Judges are tested first**, on a hidden set with faults planted in it: a camera
  in a wall, a late blow, a dead light, a lost marker. They must catch every serious
  one, pick the same winner when the order is swapped, and call two identical clips a
  tie. Failed tries are kept on file. If no judge passes, that gate stays open.
- **Like is compared with like:** an opening with an opening, a late fight with a late
  fight. Every district is judged on its own, its worst stretch included.
- **One fault list**, `docs/v4/FAULTS.md`: fault, place, cause, owner, and who
  failed to reproduce it. "Fixed, not checked" counts as open.
- **No art starts in a place while a fix-first fault there is open.**

### 4.5 What it is tested on

| Machine                  | What it proves                                 |
|--------------------------|------------------------------------------------|
| iPhone 17 Pro Simulator  | Real iOS Safari: layout, notch, touch targets, |
|                          | turning, sound start, memory, crashes, install |
| Headless WebKit          | The same engine, fast enough for every change  |
| Headless Chrome          | Bots, sweeps, video, full runs, slowed-down CPU|

**First reading, 26 December.** Today's code loads and runs in Safari on the
iPhone 17 Pro Simulator. Standing in town, the page peaked at 982 MB while loading
and settled at 456 MB. One run, on the development server; nobody has yet played it
there.

**Phase 0 must prove it can drive the Simulator**, not just look at it: two touches
at once, turning, installing, closing and coming back, in Safari and in the installed
game. Until that works, the tests that need it stay open.

**What none of them can prove.** The Simulator draws with this Mac's graphics chip,
so its frame rate is not a phone's. We hold hard limits instead: draws, triangles,
pixels, memory and time per frame on a slowed-down machine, each with room to
spare. Heat, battery and the feel of glass stay unproven, and every report says so.

## 5. Graphics

### 5.1 What I see today

I compared the newest golden frames with the approved Highland targets. Some
are older than the December lighting work, so Phase 0 takes them again.

- **Strong:** night, rain, the Titan's hall, the robots, the town's shapes.
  Brasswick at night is the standard every arrival has to meet.
- **Weak:** daylight. Stone, road, grass and wall sit in one pale beige, so
  nothing separates.
- **Weakest:** the people. All 38 residents share nearly one face and the same
  puffy shoulders. Odell's close-up is the worst of the frames I looked at.
- **Phone framing:** the lower third of the portrait picture is often bare
  ground. In the Crate Fields the red ring is easier to see than the robot.

Codex looked at the pictures separately and picked the same weakest frame. Its
sharpest point: the gap is between a chosen wide shot and the camera players
really get. So **art is judged from the ordinary player camera**.

### 5.2 The zone

In order of what a player would notice:

1. **A colour for each place and hour.** One table sets light, shade, air and
   accent for each band at noon, dusk, night and storm. This is Driftwood's
   method; its "places look distinct" row went to 9.
2. **Six walls, six landmarks.** Each band's cliffs get their own cut and rock,
   something man-made every 25 m, and a landmark above the rim. The man-made things
   are the story: stacks of crates and beams the robots have wedged against the
   rock. Shape goes in the mesh, not in a shader. Start with one cliff, as a test.
   **The crack** goes in the limestone cliff north-west of Brasswick. I checked it in
   today's game: it stands clear above the armoury roof from two spots in the square.
   The old quarry in the east cannot be used, because the blast wall hides it. The
   cliff is at least 270 m off, so the crack has to be metres wide to show on a phone.
3. **Ground worth looking at.** Path edges, ruts, stones, seed heads and spilt
   cargo in the lower third of the phone's picture, thinning with distance.
4. **Backs and undersides.** Signs, courses, bridges and the pocket under the
   Rock are finished all the way round.
5. **Night air.** Haze in the moon's colour, so far ridges fall back and robots
   keep their shape at 15 m.
6. **The picture itself.** Smoother edges and a steady picture in motion. A soft
   background in talks comes last: people have to look good first.
7. **Effects with shape.** Smaller, sharper and shorter, so they never hide the
   blow. The supply crate bursts open. Damage numbers stay off the Titan's core.

The renderer stays WebGL2: Jake dropped the WebGPU port for this zone. Any gain
is paid for first, by cutting the town's worst view from 1.40M triangles to
900k.

**Look rule:** each change is one blind before-and-after pair, in motion. After
two tries the *method* is dropped; the fault stays open. Targets guide shape and
material, never colour. New rock and rails never add a ledge you can reach.

### 5.3 People, hero and motion

- **Method test first.** Odell is rebuilt two ways and judged blind, in
  conversation, at phone size:
  - Driftwood's: a Blender kit with the face drawn by the shader. It earned a 9
    for a whole cast at about 9,000 triangles a hero.
  - Nine Dragon's: free realistic heads with painted skin. Judges called its
    best head "a person" 9 or 10 times out of 10, but its materials would need
    porting.
- **Nine people first:** Odell, Ines, Brask, Pim, Voss, Wren and the first three
  outpost clerks: Tally, Marlo and Ilse. Each has their own head, build, hands and
  gestures. Done when eight of nine are named from silhouettes without hats.
- **Then the town.** The other residents are rebuilt from the same kit with
  different bodies and ages. Ten of them work: lamplighter, porter, clockwinder,
  baker. Heads turn when a drop falls.
- **Rook.** A better face and hands, and gear that shows: blade, plate and boots
  each change the model. Power stays in the workshop. Each gate elite gives a
  wearable that changes only the look, once, and it can be put on or taken off.
- **Rook's motion.** Feet planted on slopes, real starts, stops and turns, hips
  that drive each swing. Rook never runs on the spot against a wall.
- **Robots.** Each family gets two hit reactions and its own death, falls away
  from the blow, and shows weight in its feet. Night crews and elites differ in
  build, not only in tint.
- **Biscuit.** Idle life, a hoof plan that fits the ground, a sense of speed.

New bodies need new motion in the same step. Nalati's hero model rose two
points while its animation fell one.

## 6. Combat

Today's combat scores well for enemies and bosses and badly for the blow
itself (6 of 10).

- **The hit.** Today a hit slows the whole world to 4% (`src/game.ts:602`).
  Instead, hold the poses of the two fighters while everything else runs on, so a
  second attacker can still be seen and dodged. Shove the drawn body, more for
  light robots than heavy ones. The blade must be on the target at the moment of
  the hit; a test checks it.
- **The tell.** Every wind-up reads from the body before the ground ring shows.
  Rings and edge arrows stay as support.
- **The bow.** Two hands, a nocked arrow, and reloads you can see.
- **The camera.** In portrait it holds hero and attacker together, and the
  Titan's striking limb stays in frame.
- **The bite.** The first camps cost a careless player 15 to 30% of health.
  Gatecrasher lasts about 60 s. One attacker at a time in the first camps, two at
  most after that.
- **Bosses in five words.** Jake's rule from Brasscap: if you can't say the five
  words, the fight isn't designed yet. Drafts to argue with:

| Boss            | Five words                       |
|-----------------|----------------------------------|
| Gatecrasher     | Clear its brood, then strike     |
| Big Pallet      | Make the forks bite ground       |
| Plumb Line Prime| Break its line, ground it        |
| Shift Boss Slag | Crack plate before it cools      |
| Vault Warden    | Answer the exam it sets          |
| Old Reliable    | Get behind the riveted front     |
| Foreman Unit 7  | Beat the whistle or pay          |
| Crate Titan     | Set props, free its arms         |

  The three night elites and the two side-dungeon bosses get theirs in Phase 3.
- **The Titan changes most.** Today it chases you, aims a beam and falls apart in
  triumph, which would call the story a lie. The hall, the robot, the three phases and
  the ways to punish it stay. What they mean changes. It never leaves its place, and
  the danger is the load slipping:

| Phase        | You do                            | What takes the weight   |
|--------------|-----------------------------------|-------------------------|
| Stacked      | Dodge the slipping ram, then break| The town's left jack.   |
|              | the grip of the planted fist      | That arm goes slack     |
| Unpacked     | Dodge falling crates, send the lit| The right jack. The     |
|              | pylon's power to the right jack   | other arm goes slack    |
| Core Exposed | Get the crew clear, dodge the     | The town's props. It    |
|              | steam, and vent the core          | lets go last            |

  Damage alone never ends a phase, the load is never left hanging, and an arm that has
  let go never strikes again. Later repeats of the fight are a drill on a test rig.
- **Packs.** Each band's robots pose a different problem, and the early camps mix
  two behaviours instead of repeating one.
- **Proof.** Two bots play each boss: one mashes, one answers the tells. The
  answering bot wins and the masher loses. A fair bot wins within three tries.
  Then a stranger who sees only the screen tries it, because bots win with the
  camera inside the boss.
- **Easy, normal and hard**, by changing warning time and damage, never by
  adding health.

**Money.** A first gold medal pays 1,090 today: 40 for the course, then 150, 300
and 600 for all three medals at once. A new bow costs 60. The new cap is 150 for
the course and all its medals up to the first gold. Beyond that, medals pay in
looks and records.

## 7. Story

### 7.1 What is wrong now

The writing is dry and funny, but the zone has no story. Most main quests are
"break N robots", with two or three lines at each end. Nobody wants anything,
nothing turns, and the Titan arrives because the levels ran out. The premise,
test robots that broke loose, is told on the loading screen and then left alone.

The best material is hidden in the side quests. Tally Brock's opening line is
"Four hundred and twelve crates. Four hundred and eleven. Something is eating my
inventory." That is a better start than anything in the main story. The quests
about Slag, the Arc Field and Foreman are optional, so a player can pass through
those places and miss what matters in them.

Reviewers gave both zones with a real story, Driftwood and Brasscap, a 9 for
quests and a 9 for their signature idea. They share a shape: about thirteen
quests, one theme, a first scene the last one answers, and a high point in every
quest.

### 7.2 Last Shift

*It was never attacking. It was holding on.* Jake's pick, 26 December.

**What happened.** The cliff over Brasswick, the north face, stands on old quarry
galleries that run under the whole east yard. A year ago they began to give way, with
the last crew still below. **Brask** gave the machines one order, "Hold until
relieved", and got everybody out. Then Brask signed a false all-clear, so the docks
could open again. Nobody ever went back down.

**What the town believes.** A season ago the robots slipped their leash and went mad.
In truth that is when they ran out of their own timber and started taking the town's.
Brask has guessed, and says nothing, because saying it means owning up to the
all-clear. **Ines** built the machines and cannot see why they would turn.

**What is true.** They are propping up the galleries with everything they can carry.
Take a crate back and you are taking a prop away, so they fight you for it. Each
machine on a gate holds up one gallery. The Titan stands in the hall where they all
meet, with both hands on the jacks that hold the roof. It has not moved in a year.

**Who Rook is.** The yard missed its yearly inspection, so the freight company sent
someone. Rook's papers say one word: RELIEF. Odell takes it to mean a spare pair of
hands. So does the player.

**The turn.** Break a gate machine and its gallery slips. The ground shakes, and a
crack in the north face grows where the whole square can see it. By the storm a
sharp player has guessed. The Vault tells them the rest: who gave the order, who hid
it, and that the word on Rook's papers is the one the machines are waiting for. So
the second half is not "what are they doing?" but "can we take over in time?"

**How a machine is relieved.** Three steps, on one page in the Vault's log. Rook is
certified there, and may relieve one machine at a time, face to face. Then the yard's
line is mended, so that every machine can hear. Then a whole crew is certified, and
can take the hall.

**What it costs.** The Titan cannot let go by itself. Rook frees one arm at a time
while the town's props take the load. It holds the last piece until everyone is
clear, and it does not get up. Its heart goes into the tower clock, which has not
struck for a year, and strikes the end of the shift.

**The first scene answered.** In the first minute a mite with a crooked stamp steals
crate 412 from the square. In the last, the same mite walks back in, sets it down
where it was, and stops.

It fits lines already in the game: Tally's "Four hundred and twelve crates. Four
hundred and eleven", Old Reliable, who "has never missed a shift", and the Titan,
which began as "one crate that would not stay stacked". Lines that would spoil it,
in chat, tips and small talk, are changed in the same pass.

### 7.3 The shape

Thirteen main quests, built from the best of today's main and side quests, passing
through all six bands. At most three are kill counts. In each, the player does
something, and something later is different because of it.

| #  | Quest             | What you do, and what it changes           |
|----|-------------------|--------------------------------------------|
| 1  | First Day         | Follow the mite with crate 412 out of the  |
|    |                   | gate. It runs from you, not at you         |
| 2  | Four Hundred and  | Find Tally's crates, unopened and stacked  |
|    | Eleven            | square under a sagging gallery roof        |
| 3  | The Gatecrasher   | Beat it. The ground shakes, and the crack  |
|    |                   | appears over the town                      |
| 4  | Big Pallet        | A disused span drops with Hob on it. Get   |
|    |                   | Hob off, and wedge what is left            |
| 5  | Look Up           | Turn Prime's lens where it was looking: at |
|    |                   | the crack. It shows what slips next        |
| 6  | Storm Hour        | Light the fourth beacon. Every robot stops |
|    |                   | fighting and leans on the rock             |
| 7  | Hot Work          | Slag's heat keeps a jack alive. Rig a      |
|    |                   | bypass first. The first one done right     |
| 8  | The Training Vault| Pass the exam and read the log. Brask owns |
|    |                   | up, and loses the captain's badge          |
| 9  | Old Reliable      | Set the props, then beat it. Brask tells it|
|    |                   | the crew got out. No tremor this time      |
| 10 | Grounded          | Mend the line. The yard hears a voice for  |
|    |                   | the first time in a year                   |
| 11 | The Gauntlet      | Qualify a crew under load. Hob is in it,   |
|    |                   | with the wedge from quest 4                |
| 12 | Middle Management | Foreman's board says one person is still   |
|    |                   | below. It is Brask's tag, never hung up    |
| 13 | Cratefall         | Free the Titan. The north face holds       |

After it: a night of dancing in the square. The crack is braced with the town's own
timber, and Tally's book balances. The clock's strike is mended in five steps the
player pays for. If they are not all paid, the bell is rung by hand and the heart
waits for the clock. The party is not repeated.

**The crack has six looks:** whole, a hairline (3), longer (4), open (6), first props
(9) and braced (13). It changes only when something really slips or is really held.

**Holes a player would find, and the answers**

- *Why break robots by the hundred if they are heroes?* The yard's workshop rebuilds
  them every night. Beating one costs it a shift, not a life. After the Vault the
  town's crew props each place you clear, and the job boards say "relieve".
- *What about the machines with names?* Each is relieved once, for good. The workshop
  sends a marked stand-in to its post at once, so any job or bounty that still needs
  one can be finished. A stand-in never repeats the story or its first reward.
- *Why does Foreman refuse?* Its board counts one person still underground, so it
  will not let anyone take the roof. Beat it, and Brask hangs up the tag.
- *Who is in danger at the end?* The town's crew, who go down to set the props.
- *Why did nobody look?* Only the galleries are shut, on Brask's word. The camps, the
  docks and the road above them carry on as they do today.
- *What are the fights after the ending?* Drills. The text says so.

**Five things the code needs first**

- **Old saves.** Loading today throws away any quest it does not know
  (`src/systems/state.ts:213`). Phase 1 starts by writing one table of all 38 quests,
  with every door, key, item and reward, and where each goes in the new story. Nobody
  loses a reward or plays the ending twice.
- **Foreman before the Titan.** Today the Gauntlet alone opens the Titan's gate
  (`src/world/east.ts:277`), so Foreman can be skipped. New players need both.
  Anyone already let in stays in.
- **Order.** Storm Hour waits on a quest that is not in the thirteen, and the level 10
  road lets a player reach Slag and Old Reliable early. Going early still pays. It
  never triggers a slip, a relief or a scene before its turn.
- **One heart.** The Titan's heart can be sold today, and other rewards hand out more.
  The story gets a single heart that cannot be sold; the rest are renamed.
- **Pace.** The road to level 20 is about six and a half hours and 1,550 fights
  for a player. The story is spread along it, never stacked at the ends.

**Plain text first.** All thirteen quests are playable from start to finish with
plain text and today's art before a second scene is built or a line recorded.

**Side quests** keep their verbs (scope, escort, sabotage, climb), and the best
of them show one more thing the machines are holding up. They stay playable at every
point in the story: Berth Nine keeps working, and Slag's furnace is not the one the
foundry jobs use. The two dungeons join in. The hoist in the High Workings is pinned
before its boss is fought, and Old Barnacle has jammed itself into a broken sluice,
so a new one goes in first.

**Writing rules.** Two or three short lines, then something to do. Say it or
show it, never both. Never explain twice. People sound different: Tally counts,
Brask gives orders, Ines corrects.

**The test:** separate groups of strangers stop after quests 4, 6 and 8 and at the
end. They are asked only what happened and what they would do next. Guessing early is
fine. Four of five must see the danger by quest 6, explain Rook's new job after quest
8, and at the end connect the crate, the crack, the Titan, the papers and Brask, and
name someone they liked and why.

**Before anything final is built,** the whole script passes that same test as plain
text, with one group that skips every scene.

## 8. Cutscenes and dialogue

Driftwood, Brasscap and Nine Dragon settled the same rule: cutscenes are for
action and reveals, and conversation is voiced text the player taps through.

**Port the director, do not invent one.** Driftwood's scene system
(`src/game/shots/` in that repo) uses the same renderer and physics libraries as
Cratefall. One scene is ported and proved, behind our own camera and saves, before
the other eleven are costed. A scene is data: who must be in frame, the angle, the
lens, and a separate version for an upright phone. Brasscap added two things worth
taking: shots timed from the voice recordings, and shots laid by hand.

**Twelve scenes, two and a half minutes in all.** Most run 7 to 14 s. Something
moves in the first two seconds. Hold to skip; a scene never repeats after a death,
and skipping it changes nothing in the world. Today's gate shots go: five of them at
7.4 s each would push forced watching on the main road past three minutes, which is
the limit for everything together.

| Scene                                      | Length |
|--------------------------------------------|-------:|
| Arrival, with the north face over the town |   12 s |
| A mite steals crate 412                    |    8 s |
| The first crack                            |    7 s |
| The span drops, with Hob on it             |    9 s |
| Every robot leans on the rock              |   14 s |
| The Warden wakes                           |    7 s |
| Hold until relieved                        |   12 s |
| Brask and Old Reliable                     |   14 s |
| Foreman calls them all in                  |    9 s |
| The Titan, holding up the roof             |   12 s |
| The Titan lets go                          |   20 s |
| Crate 412 comes back, and the dancing      |   25 s |

**Dialogue.** The lens cuts to whoever speaks. Face and hands stay clear of the
text in portrait. Hands follow the line: a nod, a shrug, a point. The hero is
whole in the picture or not in it. A quest is accepted within three taps.

**Voices.** The main quests and scenes are voiced, in English, because Jake asked for
dialogue like those zones have. One scene is tried first, in Phase 0, with three
voices each. A line ships only if it passes the checks in section 9; one that fails
stays as text. Robots never use words: they chirp, Foreman has a whistle and the
Titan groans. Driftwood and Brasscap made their voices on a local machine, so the
tools exist. One of the two voice models has a revenue limit, so it is not used.

**Check:** every scene is watched in motion in portrait, landscape and desktop, and a
test follows the named faces, the hands and the text through all of it. Brasscap's
faults sat in the shots nobody tested.

## 9. Sound and music

Today every sound is synthesised in code: 481 effects, 46 loops and 17 music
states. The engine under them is good: warnings are protected, and the loudest
test did not clip. Coverage scores an 8. The project's own notes say nobody has ever
listened to it. **Nobody will for V4 either, so this is its least certain part.** I
cannot hear. What can be measured is measured, and the rest is said plainly. Phase 0
also looks for a model that can listen and judge, tested like any other judge.

1. **Choose by measurement.** Ten sounds are made two ways, today's and a recorded
   or generated one, and compared on weight, attack, clutter and how well each one
   survives a phone speaker. I expect code to keep the buttons, warnings and
   electrics, and lose wood, metal, footsteps and the score.

2. **Score.** Orchestra with the yard in it: anvils, low brass, snare. Eleven
   loops of 45 to 60 s (town, west, low bands, high bands, vault, three elites,
   Titan, storm, night), each with a calm and a tense layer, and eight short
   stings. One four-note tune, the shift bell, runs through the title, the gates
   and the Titan, and is finished at the end by the clock or the hand bell. When the
   Titan lets go the music stops, and you hear the rock settle. Today band music always wins over
   storm and night; those become layers on top of it.
3. **Weight.** Metal on metal, wood breaking, hydraulic feet, footsteps by
   surface. The hit is where the game most needs recorded weight.
4. **Place.** Each band has its own bed. Lamps buzz at night, and the town goes
   quiet when a drop falls.
5. **Mix.** Warnings are never masked. Music steps back for a voice. Loudness is
   measured, on a model of a phone speaker too. Every voice line is turned back into
   text by a machine, and must come out as the line that was written.

**Download.** The build is 46 MB today against a target of about 50. Sound adds
12 to 15 MB, so the ceiling rises to 65 MB. What loads before the town is
playable stays under the 9 MB the release check already allows. Today the
installer precaches a subset of the build, so music and voices become packs that
load by place. One finished band is weighed before the rest is made. Every model's
licence is written down before its output ships.

## 10. HUD, UI, minimap and map

The seven-button rule and the settled layouts stay. What changes:

- **At rest:** tracker, minimap and thumbs only. Health, target and cooldowns
  appear with a fight.
- **In a fight:** cooldowns live on their buttons, not between stick and
  thumbs. One line of text, never two.
- **Minimap:** north, your heading, the route's next corner, red foes, and an
  up or down tick for height. It never hides when needed.
- **Zone map:** redrawn, not patched. It opens on the whole zone. The walkable
  route is drawn on it with its length and climb, indoors and up stairs too. Places
  have cards with a picture, what is there and what is left to do. Labels never pile
  up, locked roads say what opens them, and every place you can travel to is one tap.
  The crack and the town's props are drawn as they change.
- **World map:** new, and it does a job. Zoom out and Brasswick sits in its country:
  the sea and the freighter's route, the railway, the towns waiting on their freight.
  Pick a shipment and see where it is stuck. Zoom in, and the same route leads to the
  berth, mast or repair that frees it. Lines reopen after the ending. Places outside
  the zone are marked as places you cannot visit.
- **Quest log:** true bars, now, where, and who.
- **Bag and character:** Rook in 3D, wearing what you choose, with each item
  compared before you buy.
- **Desktop:** larger icons and chat text, and chat folded by default.
- **One hand of design:** signs, panels, crate labels and buttons share the same
  brass, paper and lettering.
- **Loading:** keep the crate stacking game, bigger and brighter. Drop the file
  sizes and counts.
- **Title:** says what the job is, and Continue lands where it says.
- **Shops:** try it on, see the change, then pay. Buying several shows the total.

### The rest of the zone

Smaller work the pillars above would miss. Each has a test in `v4/TESTS.md`.

- **Danger you can read:** a robot's level shows in colour and shape before you
  pull it, and fights stay the main way to level.
- **Different jobs:** a bounty has a named quarry, a board job has a place or a
  rule. One camp never pays all three.
- **Finds:** one detour in each band, with a clue you can see and a reward worth
  having.
- **Storm and night** each change a choice, before and after the ending.

## 11. The phases

Shares are planning estimates. Protect time for full runs and outside review.
When a run exposes a problem, change the mechanic, scene or content that caused
it. Freeze each candidate for measurement and repeat affected checks after a fix.

### Phase 0: know where we stand (5%)

- **The machines in 4.5, first.** The Simulator, WebKit and a slowed-down Chrome all
  play today's build: memory, layout, touch, and three trips to the Titan. That sets
  what each new thing may cost. If the world as it stands is over budget, it gets
  cheaper before anything gets prettier.
- A fresh blind review of today's build, because the scoring models changed on
  25 December and V4's gain needs a new starting mark.
- The checks, each catching a real fault, and the judges, each tested.
- Small throwaway tests, riskiest first: Odell rebuilt two ways, in motion; one
  cliff; one daylight view; one fight with one mite, sword and bow; one voiced scene.

**Gate:** today's build is measured and has room to grow, and blind judges prefer the
new version in each test. A test that loses twice changes its method.

### Phase 1: solid (20%)

- The systems in 4.1 first, then the eleven fixes through them, then the audit's
  faults. Fix the affected art and content alongside the systems.
- What the story needs from the code: the quest table, saves, gates, order, and
  sounds that no longer listen for English words.
- One bot run from level 1 to 20 with no boost, to find where the middle drags.

**Gate:** every test due in Phase 1 is green, and a stranger plays 30 minutes
without getting stuck.

### Phase 2: the perfect first quarter hour (15%)

- The whole story in plain text, playable end to end.
- Then the opening at final quality in everything: arrival, Brasswick, the shop,
  Crate Fields, Tally, one supply drop, one western course, Gatecrasher and the
  first sight of the Docks.
- Beside it, rough proofs of the hard late cases: the Titan's hall with its jacks and
  its new fight, seen from the player's camera; a full late-game HUD; and the last
  conversation.

**Gate:** three things, and no one of them is enough alone. Two blind reviewers give
its rows 8 or more and its polish 9. Blind judges, names hidden, pick it over
Driftwood's and Brasscap's openings. Five strangers finish it without getting stuck.
If any fails, the approach changes here, while it is still cheap.

**Then count the cost.** What the opening took is the price of a district. If the
rest does not fit in Phase 3 at that price, cut from the list in section 13
straight away.

### Phase 3: the rest of the zone (25%)

The ending first, so it cannot be the part that gets rushed. Then docks, Heights,
Slagworks, Rivet Row, Arc Field, the Training Vault, High Workings, Drowned Locks,
the gauntlet and the west, one at a time.

Apply the Phase 2 gate to every place with an independent reviewer. Parallel
work can continue while a failed place is repaired. End with a full rehearsal
from a fresh save.

### Phase 4: freeze and polish (25%)

An independent player walks, rides and fights through every place against the
fault list. The town and the Titan are done
twice. Every scene, reward and boss death is interrupted halfway and reloaded.

**Gate:** every test is green on one build. Five strangers finish it from a fresh
save on that build, at least two with no boost, and one of those in the Simulator.

### Phase 5: judge and fix (10%)

A blind review by two new reviewers who see only the game and the rubric. A fix
round on what they name. **Then the fixed build is scored again,** because that is
the one that ships. Every test and both unboosted runs are repeated on it too.

## 12. The 56 rows

Each row's target, test and phase is in `v4/TESTS.md`. In short:

| Category  | Now  | V4.0 | V4.1 | Rows picked for a 9 in V4.1    |
|-----------|-----:|-----:|-----:|--------------------------------|
| Graphics  | 7.17 | 8.00 | 8.67 | Style, light, places, effects  |
| World     | 7.42 | 8.00 | 8.33 | Dungeons, quests, bosses, idea |
| MMO       | 7.17 | 8.00 | 8.17 | The town, the fight            |
| Animation | 6.75 | 8.00 | 8.50 | Rook, blows, robots, people    |
| Interface | 7.10 | 8.00 | 8.40 | Title, loading, marker, map    |
| Polish    | 6.50 | 8.00 | 8.67 | No leftovers, no faults, no    |
|           |      |      |      | crashes, a full clean run      |
| Overall   | 7.02 | 8.00 | 8.46 | 22 rows                        |

Touch on a phone (U4) and frame rate on a phone (P6) are left out of every average, as
the review does, because neither can be scored without a real phone.

`BORROW-R3.md` estimates 7.21 when all of it is done. That is where V4 starts from,
not where it aims.

## 13. How the work is run

- **Parallel Codex workers** own separate systems. Use a named browser session per worker and close it after checking.
- **Codex** (Astra 6.3) reads code for hidden faults, attacks each phase's
  claims, and is one of the two blind scorers. A session that helped build never
  scores.
- **One owner per system, start to finish.** Six areas: lens and fights; body and
  mounts; people and motion; world, light and speed; HUD, guide, quests and saves;
  story, scenes and sound. Files everybody needs (`game.ts`, `state.ts`,
  `npcs.ts`, `arena.ts`, `content.ts`) have one person who merges.
- **Order inside a place:** faults, shapes, light, people, sound, then a
  stranger plays it.
- **Two tries, then change the method.** A fault named three times gets its cause
  found in code before anyone tries again.
- **Small steps on `main`,** each one playable, with unfinished parts hidden.
- **Nothing waits for Jake.** Gates are passed by tests, blind judges and
  strangers. Decisions this plan does not settle are made, written down in
  `docs/v4/DECISIONS.md` with the reason, and can be undone. If Jake does look and
  says something, it goes to the top of the list.
- **A gate that fails three times** is not talked round. The lead stops that lane,
  finds the cause, and cuts or redesigns.

### Where Codex and I differ

| Topic            | Codex says            | This plan                       |
|------------------|-----------------------|---------------------------------|
| Polish share     | 45%                   | 55%: Jake asked for triple      |
| Voices           | Text, if nobody can   | Main story voiced: Jake asked.  |
|                  | hear them             | A line that fails stays text    |
| Gold medal pay   | At most 300           | 150, as `BORROW-R3.md` now says |
| The goal         | A true 9.000          | A printed 9.0, and polish at 9  |
| Testing          | Real phones, people   | Simulator, browsers, strangers  |

Codex sizes the work at 55 to 94 person-weeks for people. That is a measure of
scale, not a calendar: nobody has measured it for agents.

### The biggest risks

| Risk                              | What we do about it                  |
|-----------------------------------|--------------------------------------|
| Polish is squeezed out again      | Reserve full runs and fix observed failures first |
| New people are not better         | Two methods, one face, blind, first  |
| It passes here and fails on a real| Limits with room to spare, and every |
| phone                             | report says what is unproven         |
| One polished corner, a plain zone | Phase 3 has the same gate, by place  |
| Story work swallows the budget    | 13 quests, 12 scenes, then stop      |
| Sound is poor and nobody hears it | Measured; a bad line stays text      |
| We mark our own work high         | Judges tested first, new each time   |
| Cliffs stay unsolved              | One cliff tested before the other 5  |

### What gets cut, in order

1. Difficulty settings.
2. Soft backgrounds in talks.
3. Turning the hero by hand in the bag.
4. Voices beyond the twelve scenes.
5. Separate calm and tense recordings, where one with layers will do.
6. The side dungeons' place in the story.

**Never cut:** the fix-first list, the camera, the marker, the ending, gear you can
see, the ten working townsfolk, both maps, the Simulator tests, and Phases 4 and 5.

## 14. What Jake decided (26 December 2026)

| Question        | Answer                                                |
|-----------------|-------------------------------------------------------|
| What is a 9?    | The blind review prints 9.0, with polish itself at 9. |
|                 | No playtest by Jake is part of it                     |
| Story           | Last Shift                                            |
| Build order     | A perfect first quarter hour, then the rest           |
| Phone           | iPhone 17 Pro                                         |
| Who tests       | Claude, on headless Chrome, WebKit and the Simulator  |
| How it runs     | By itself                                             |
| The map         | Not capped: rebuild it and aim for 9 or more          |

**Also settled, unless Jake says otherwise:** quests can be reordered and rewritten;
voices in English; robots never use words; an orchestral score; cutscenes for action
and reveals only; the download may grow to 65 MB; no new land; WebGL2 stays; the hit
chance stays as it is, with no dice misses. If looks and 60 fps clash, distant detail
goes first, then shadows and reflections, never faces or the fight.

## 15. Where this came from

- `REVIEW-R3.md`, `BORROW-R3.md` (today's rewrite) and the graphics bible.
- Plans, reviews and hand-overs of the eight other zones.
- Codex's audit and its review of this plan. I re-checked in the source every
  claim of its that names a line here; the rest is its reading.
- Sizes and scores are from those documents. "In code today" was read in this
  repo at `23660bf`. Nothing was play-tested for this plan, beyond opening the game in
  the Simulator and looking round the square. The guesses in section 1 and the reading
  of today's pictures in 5.1 are mine.
