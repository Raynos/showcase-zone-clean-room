# Cratefall V4: the master plan

> Written by Claude (Opus 5.6) for Jake, 2026-12-26, at `23660bf`, with an
> independent audit of the code and art by Codex (GPT 6.3 Astra, high), which
> then attacked the draft. The tests are in [`v4/TESTS.md`](v4/TESTS.md).
> Status: **draft, waiting for Jake's answers (section 14)**. Nothing in it is
> built. It replaces `AAA-PLAN.md`, `REMASTER.md` and both `NEXT.md` files as
> the list of what to do next. Settled decisions in those files still stand.

## 1. The short version

V4 aims to make Cratefall the first zone to score 9 out of 10. It scored 7.02
in its last blind review, and polish was its lowest category at 6.50.

1. **Polish three times over.** Fix the systems that cause the faults first.
   Hold every new piece to counted pass marks. Then stop adding things and
   spend the last third only on polish. Over half the budget is polish.
2. **Keep** the zone's map, the wet nights, the Titan, the supply drops, the
   western courses and the one-attacker rule.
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
| Every row at 8, and 21 chosen rows at 9           |  8.42 |
| Every row at 9, with the map at its cap of 8      |  8.98 |

So copying the best of the other zones cannot reach even 8. A 9 needs things
none of them has done, polish above all: no zone has scored above 6.67 there.

V4 therefore ships in three releases, each with its own blind review:

| Release | Mark                                 | What it proves         |
|---------|--------------------------------------|------------------------|
| V4.0    | No row under 8 (8.0 overall)         | Best zone so far       |
| V4.1    | 21 rows at 9 (8.4 overall)           | The pillars are nailed |
| V4.2    | The review prints 9.0, polish itself | The goal               |
|         | is 9, and Jake says 9 on a phone     |                        |

The review rounds, so 8.95 prints as 9.0. A true 9.000 also needs one row at 10,
because the map is capped at 8. Polish has its own mark so that a good average
cannot hide a bad floor.

The phases in section 11 pay for V4.0. V4.1 and V4.2 each get their own budget to
design, build, freeze and judge, set from the review before them.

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
| Jake must look early              | Nine Dragon's city: rejected 4 times |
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
| Bosses    | 4 of 5 new players win within 3 tries and | Gatecrasher fell|
|           | can say what beat it                      | in 24 s         |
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
| Phone     | 60 fps for 30 warm minutes, no crash, no  | Never run       |
|           | hidden drop in picture quality            |                 |
| Whole run | Two people, fresh save to end card, no    | Never done      |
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
| Five real people      | An hour each on a phone, no help, after Phase 2   |
|                       | and before release. Two are new to action games   |
| The marker walker     | Walks only where the screen points. It found a    |
|                       | flipping marker Driftwood's bots had missed       |
| Random clips          | Ten-second clips from random moments, not staged  |
| Sweeps                | Hidden solids, open drops, ledges, holes          |
| The code reader       | Codex reads for locks and lies. In Driftwood it   |
|                       | found two quest locks no playthrough had          |
| Jake's two minutes    | Jake plays the first 120 seconds of each release  |
|                       | on a phone, before anything else is built on it   |

Rules, each learned the hard way in another room:

- **A new check must first catch a fault,** on today's build or on one broken on
  purpose. A check that has never failed proves nothing.
- **Fix the kind, then sweep for the rest of it.** Sky Reach fixed one ledge;
  the reviewer was stranded on the next one.
- **Whoever built it does not pass it.** An in-house critic who watches fixes
  land marks high: Mossgate's by about 0.7, Sky Reach's by 0.4.
- **One fault list**, `docs/v4/FAULTS.md`: fault, place, cause, owner, and who
  failed to reproduce it. "Fixed, not checked" counts as open.
- **No art starts in a place while a fix-first fault there is open.**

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
   something man-made every 25 m, and a landmark above the rim. Shape goes in
   the mesh, not in a shader. Start with one cliff, as a test.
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
  conversation, on a phone:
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
  Gatecrasher lasts about 60 s. Two attackers at most, outdoors.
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
| Crate Titan     | Punish the fist, reach 412       |

  The three night elites and the two side-dungeon bosses get theirs in Phase 3.
- **Packs.** Each band's robots pose a different problem, and the early camps mix
  two behaviours instead of repeating one.
- **Proof.** Two bots play each boss: one mashes, one answers the tells. The
  answering bot wins and the masher loses. A fair bot wins within three tries.
  Then a person tries it, because bots win with the camera inside the boss.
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

### 7.2 Three pitches for Jake to choose from

**A. The Missing Crate (my pick).** *Nothing sent to you is ever really lost.*

Rook comes to Brasswick to be the yard's new dispatcher, the person who says
where things go. The post has been empty for a year. Tally has four hundred and
twelve crates on the list and four hundred and eleven in the yard.

The robots never went mad. They are still on shift. A year ago a delivery run
rammed a crowded gate. **Brask** shut the gate to save people, and that cut the
line that carries orders. The robots are still following the last one, which
**Ines** wrote: keep delivering until somebody signs. Nobody can. So they keep
trying, and they ram whatever is in the way.

Crate 412 is the dispatch crate, the machine that signs for deliveries. The Titan
swallowed it, and it has been stacking undelivered freight on itself ever since.
To end the shift, Rook has to get to 412 and sign.

In the first scene a mite dies at the shut gate, holding a parcel for Odell. In
the last, the gate opens, and the robots walk in quietly with everyone's parcels.
Crate 412 prints the name of whoever signed for them all: Rook.

**B. The Examiner.** *Nobody is ready. You go anyway.*
The yard certifies people, and its last crew was signed off too early. Each
elite is an exam somebody failed. Odell knows whose signature is on the forms.

**C. Last Shift.** *It was never attacking. It was holding on.*
The old crew's machines have kept something standing for a year. Each gate you
open weakens it. The Titan is holding the quarry wall off the town, and the
last fight costs something.

Why A: Codex and I each wrote a story without seeing the other's, and both
landed on the same idea, a last order nobody cancelled. This version joins them,
with the holes Codex then found in it closed. It turns "break N robots" into
"whose parcel is this?", and it uses the zone's name, its robots, its supply drops
and its Titan as one idea.

If Jake picks B or C, the list below is written again and costed again.

### 7.3 The shape, if it is A

Thirteen main quests, built from the best of today's main and side quests, passing
through all six bands. At most three are kill counts. A parcel is carried home at
most four times, so the joke does not wear out.

| #  | Quest               | High point                               |
|----|---------------------|------------------------------------------|
| 1  | First Day           | A mite dies at the shut gate, holding a  |
|    |                     | parcel for Odell                         |
| 2  | Four Hundred and    | Tally's count is one short. Granny       |
|    | Twelve              | Solder opens a year-old parcel           |
| 3  | The Gatecrasher     | Its shell opens: the town's winter coats |
| 4  | Big Pallet          | The dock lights a berth, and a ship that |
|    |                     | has waited a year answers                |
| 5  | Look Up             | Through Prime's lens: every robot is on  |
|    |                     | a delivery round                         |
| 6  | Storm Hour          | At the fourth beacon every robot stops   |
|    |                     | and turns to face the town               |
| 7  | Hot Work            | Slag punches a time card, and a whole    |
|    |                     | line goes quiet. They *can* be stopped   |
| 8  | The Training Vault  | The last order, and who cut the line.    |
|    |                     | Rook chooses: mend the gate or the line  |
| 9  | Old Reliable        | It held the gate up so people could get  |
|    |                     | out. Brask comes to say goodbye          |
| 10 | Grounded            | The mended line carries its first word   |
|    |                     | in a year                                |
| 11 | The Gauntlet        | The people you helped hold the gates,    |
|    |                     | placed by your choice in quest 8         |
| 12 | Middle Management   | Foreman 7 stacks the last crate          |
| 13 | Cratefall           | The Titan falls. Rook signs. The robots  |
|    |                     | bring everyone's parcels home            |

After it: a night of dancing in the square, and Tally closes the book. The town
stays changed. The tower clock is mended in five steps the player pays for. If it
is not mended yet, the shift bell is rung by hand, and the clock gets its moment
later. Fights after the ending are training runs and strays, and the text says so.

**Four things the code needs first**

- **Old saves.** Loading today throws away any quest it does not know
  (`src/systems/state.ts:213`). Each of the 38 quests is mapped to the new story
  by meaning. Nobody loses a reward or plays the ending twice.
- **Foreman before the Titan.** Today the Gauntlet alone opens the Titan's gate
  (`src/world/east.ts:277`), so Foreman can be skipped. New players need both.
  Anyone already let in stays in.
- **Order.** Storm Hour waits on a quest that is not in the thirteen, and elites
  can be beaten early. Each step says what it needs and what counts already.
- **Pace.** The road to level 20 is about six and a half hours and 1,550 fights
  for a player. The story is spread along it, never stacked at the ends.

**Plain text first.** All thirteen quests are playable from start to finish with
plain text and today's art before a second scene is built or a line recorded.

**Side quests** keep their verbs (scope, escort, sabotage, climb), and the best
of them get a parcel and an owner. The two dungeons join the story as the oldest
undelivered freight.

**Writing rules.** Two or three short lines, then something to do. Say it or
show it, never both. Never explain twice. People sound different: Tally counts,
Brask gives orders, Ines corrects.

**The test:** four of five strangers who finish it can say why the robots would not
stop, what they chose and what it changed, and name one person they liked.

**Before anything final is built:** the whole script is read by a stranger for holes,
fixed, and read again. Jake approves the one-page story, not the script.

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
and skipping it changes nothing in the world. Today's gate, summit and discovery
shots are each kept, replaced or cut, so forced watching on the main road stays
under three minutes.

| Scene                                      | Length |
|--------------------------------------------|-------:|
| Arrival over Brasswick                     |   12 s |
| The parcel at the gate                     |    8 s |
| Gatecrasher unpacks                        |    7 s |
| The berth lights                           |    9 s |
| Every robot turns                          |   14 s |
| The Warden wakes                           |    7 s |
| The last order, and two names on it        |   12 s |
| Goodbye to Old Reliable                    |   14 s |
| Foreman stacks the last crate              |    9 s |
| The Titan stands up                        |   12 s |
| The Titan falls, and Rook signs            |   20 s |
| The parcels come home, and the dancing     |   25 s |

**Dialogue.** The lens cuts to whoever speaks. Face and hands stay clear of the
text in portrait. Hands follow the line: a nod, a shrug, a point. The hero is
whole in the picture or not in it. A quest is accepted within three taps.

**Voices.** One scene is voiced first, in Phase 0. If it makes the game better,
every main quest and scene follows, in English. Robots only chirp, except
Foreman's whistle and the Titan. Driftwood and Brasscap made
their voices on a local machine, so the tools exist. Two cautions: nobody has
judged either finished mix, and one of the two voice models needs a credit and
has a revenue limit. Jake hears three voices before the rest are made.

**Check:** a contact sheet of every scene in portrait, landscape and desktop,
and a test that the named faces are in frame. Brasscap's faults sat in the shots
nobody tested.

## 9. Sound and music

Today every sound is synthesised in code: 481 effects, 46 loops and 17 music
states. The engine under them is good: warnings are protected, and the loudest
test did not clip. Coverage scores an 8. The project's own notes say nobody has ever
listened to it, and a 9 needs Jake's ear.

1. **Listen first.** A page with ten sounds, today's beside a recorded or
   generated version. Jake picks without knowing which is which. What wins
   stays. I expect code to keep the buttons, warnings and electrics, and lose
   wood, metal, footsteps and the score.
2. **Score.** Orchestra with the yard in it: anvils, low brass, snare. Eleven
   loops of 45 to 60 s (town, west, low bands, high bands, vault, three elites,
   Titan, storm, night), each with a calm and a tense layer, and eight short
   stings. One four-note tune runs through the title, the gate, the Titan and
   the ending. When the Titan falls the music stops, and you hear the yard go
   quiet. Today band music always wins over storm and night; those become layers on
   top of it.
3. **Weight.** Metal on metal, wood breaking, hydraulic feet, footsteps by
   surface. The hit is where the game most needs recorded weight.
4. **Place.** Each band has its own bed. Lamps buzz at night, and the town goes
   quiet when a drop falls.
5. **Mix.** Warnings are never masked. Music steps back for a voice. Loudness is
   set by measurement, then by ear on a phone speaker.

**Download.** The build is 46 MB today against a target of about 50. Sound adds
12 to 15 MB, so the ceiling rises to 65 MB. What loads before the town is
playable stays under the 9 MB the release check already allows. Today the
installed game fetches everything at once, so music and voices become packs that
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
- **Map:** the walkable route drawn on it with its length, search, place cards
  and travel, and labels that do not pile up over the plaza. The review caps a
  single zone's map at 8, so stop there.
- **Quest log:** true bars, now, where, and who.
- **Bag and character:** Rook turning in 3D and wearing what you choose, with
  each item compared before you buy.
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

Shares are of V4.0's budget. **Content stops at 65%, whatever is left over.**
Unfinished work is cut, not carried. Phases 1, 4 and 5 are 55% of the work, and
nothing in them is new content.

### Phase 0: know where we stand (5%)

- **The phone, first.** Today's build on Jake's phone, warm: frame rate, heat,
  memory, thumbs, and three trips to the Titan. It sets what each new thing may
  cost. If the world as it stands cannot hold 60, it gets cheaper before anything
  gets prettier.
- A fresh blind review of today's build, because the scoring models changed on
  25 December and V4's gain needs a new starting mark.
- The checks, each catching a real fault.
- Small throwaway tests on that phone, riskiest first: Odell rebuilt two ways, in
  motion; one cliff; one daylight view; one fight with one mite, sword and bow;
  one voiced scene.
- The one-page story.

**Gate:** the phone is measured and has room, Jake has seen the tests on it, and
Jake has picked a story.

### Phase 1: solid (20%)

- The systems in 4.1 first, then the eleven fixes through them, then the audit's
  faults. No new content and no new art.
- What the story needs from the code: saves, gates, order, and sounds that no
  longer listen for English words.
- One bot run from level 1 to 20 with no boost, to find where the middle drags.

**Gate:** every test due in Phase 1 is green, and a stranger plays 30 minutes
without getting stuck.

### Phase 2: the perfect first quarter hour (15%)

- The whole story in plain text, playable end to end.
- Then the opening at final quality in everything: arrival, Brasswick, the shop,
  Crate Fields, Tally, one supply drop, one western course, Gatecrasher and the
  first sight of the Docks.
- Beside it, rough proofs of the hard late cases: the Titan's camera, a full
  late-game HUD, and the last conversation.

**Gate:** Jake plays it on the phone and says it is a 9. A blind reviewer gives its
rows 8 or more and its polish 9. The phone budget holds. If the answer is no, the
approach changes here, while it is still cheap.

**Then count the cost.** What the opening took is the price of a district. If the
rest does not fit in Phase 3 at that price, cut from the list in section 13
straight away, or move the date.

### Phase 3: the rest of the zone (25%)

The ending first, so it cannot be the part that gets rushed. Then docks, Heights,
Slagworks, Rivet Row, Arc Field, the Training Vault, High Workings, Drowned Locks,
the gauntlet and the west, one at a time.

**Gate, for each place, not once at the end:** the same as Phase 2's, by somebody
who did not build it. A place that fails is fixed before the next one starts. The
phase ends with a full dress rehearsal from a fresh save.

### Phase 4: freeze and polish (25%)

Nothing is added. Every place is walked, ridden and fought through against the
fault list, by somebody who did not build it. The town and the Titan are done
twice. Every scene, reward and boss death is interrupted halfway and reloaded.

**Gate:** every test is green on one build; two people finish it unboosted from a
fresh save on that build, both on a phone; Jake has listened to it.

### Phase 5: judge and fix (10%)

A blind review by two new reviewers who see only the game and the rubric. A fix
round on what they name. **Then the fixed build is scored again,** because that is
the one that ships.

## 12. The 56 rows

Each row's target, test and phase is in `v4/TESTS.md`. In short:

| Category  | Now  | V4.0 | V4.1 | Rows picked for a 9 in V4.1    |
|-----------|-----:|-----:|-----:|--------------------------------|
| Graphics  | 7.17 | 8.00 | 8.67 | Style, light, places, effects  |
| World     | 7.42 | 8.00 | 8.33 | Dungeons, quests, bosses, idea |
| MMO       | 7.17 | 8.00 | 8.17 | The town, the fight            |
| Animation | 6.75 | 8.00 | 8.50 | Rook, blows, robots, people    |
| Interface | 7.10 | 8.00 | 8.27 | Title, loading, the marker     |
| Polish    | 6.50 | 8.00 | 8.57 | No leftovers, no faults, no    |
|           |      |      |      | crashes, a full clean run      |
| Overall   | 7.02 | 8.00 | 8.42 | 21 rows                        |

`BORROW-R3.md` estimates 7.21 when all of it is done. That is where V4 starts from,
not where it aims.

## 13. How the work is run

- **Everything is Opus 5.6**, graphics included. At most five workers at once,
  none starting workers of their own, one browser session each.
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
- **Jake is asked with something to play**, never with a wall of text.

### Where Codex and I differ

| Topic            | Codex says            | This plan                       |
|------------------|-----------------------|---------------------------------|
| Polish share     | 45%                   | 55%: Jake asked for triple      |
| Voices           | A few lines only      | One scene, then decide          |
| Gold medal pay   | At most 300           | 150, as `BORROW-R3.md` now says |
| The goal         | A true 9.000          | A printed 9.0, polish at 9, and |
|                  |                       | Jake's yes                      |

Codex sizes the work at 55 to 94 person-weeks for people. That is a measure of
scale, not a calendar: nobody has measured it for agents.

### The biggest risks

| Risk                              | What we do about it                  |
|-----------------------------------|--------------------------------------|
| Polish is squeezed out again      | Content stops at 65%, no exceptions  |
| New people are not better         | Two methods, one face, blind, first  |
| The phone cannot carry it         | Read in Phase 0 and at every gate    |
| One polished corner, a plain zone | Phase 3 has the same gate, by place  |
| Story work swallows the budget    | 13 quests, 12 scenes, then stop      |
| Voices or music sound cheap       | Three samples first; silence is fine |
| We mark our own work high         | New blind reviewers each time        |
| Cliffs stay unsolved              | One cliff tested before the other 5  |

### What gets cut, in order

1. Difficulty settings.
2. Soft backgrounds in talks, and search on the map.
3. Turning the hero by hand in the bag.
4. Voices beyond the twelve scenes.
5. Separate calm and tense recordings, where one with layers will do.
6. The side dungeons' place in the story.

**Never cut:** the fix-first list, the camera, the marker, the ending, gear you can
see, the ten working townsfolk, the phone tests, and Phases 4 and 5.

## 14. Questions for Jake

Each has the answer I would pick. Work on Phase 0 can start with none of them.

1. **What does 9/10 mean?** I suggest the blind review prints 9.0, polish itself
   is 9, *and* you say 9 after playing it on your phone, over three releases.
2. **Which story?** I suggest A, The Missing Crate.
3. **Slice first or the whole zone at once?** You chose the whole zone for
   Driftwood. I suggest one perfect quarter hour first here, because Driftwood's
   polish phases were mostly skipped.
4. **Which phone decides?** The target is an iPhone 17 Pro, but an iPhone 13
   turned up in Driftwood's crash notes.

**Assumed unless you say no:** quests can be reordered and rewritten; voices in
English; robots never use words; an orchestral score; cutscenes for action and
reveals only; the download may grow to 65 MB; no new land; WebGL2 stays; the hit
chance stays as it is, with no dice misses. If looks and 60 fps clash on the
phone, distant detail goes first, then shadows and reflections, never faces or
the fight.

## 15. Where this came from

- `REVIEW-R3.md`, `BORROW-R3.md` (today's rewrite) and the graphics bible.
- Plans, reviews and hand-overs of the eight other zones.
- Codex's audit and its review of this plan. I re-checked in the source every
  claim of its that names a line here; the rest is its reading.
- Sizes and scores are from those documents. "In code today" was read in this
  repo at `23660bf`. Nothing was play-tested for this plan. The guesses in
  section 1 and the reading of today's pictures in 5.1 are mine.
