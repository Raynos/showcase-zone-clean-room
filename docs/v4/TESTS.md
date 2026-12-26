# Cratefall V4: the tests

> The pass marks behind [the master plan](../V4-MASTER-PLAN.md). Codex (GPT 6.3
> Astra) drafted many of them while attacking the plan; Claude edited them.
> Track verified results separately in [BUILD.md](BUILD.md). Include the [art and release checks](REVIEW.md). New numbers are proposals until Phase 0 has
> measured today's build.

## How a test counts

- It names the phase it is first due in, its owner, and a checker who is not the
  owner. After that phase it is run again at every later gate, and all of them are run
  again on the build that ships.
- In Phase 2 a test covers the opening only. By the end of Phase 3 it covers the whole
  zone.
- It has caught the fault once: on today's build, or on a build broken on
  purpose. A check that has never failed proves nothing.
- It runs in phone portrait, phone landscape and desktop, all on one build, in
  headless Chrome and headless WebKit. Tests marked **[sim]** also run in Safari on
  the iPhone 17 Pro Simulator.
- Nobody outside is needed. A "stranger" is a fresh agent that has seen no code, no
  plan and no earlier session, and plays from the screen alone.
- "Could not reproduce" stays open until somebody else replays it.
- A fault that has been tried and not fixed stays open. Drop the method, never
  the fault.

## 1. The eleven fixes (due in Phase 1)

1. **Lock-up Puzzle.** Step on, off and on again: gauge and lamps read 1, 0, 1.
   Two crates and the ball, in any order, open the gate and pay once. Reload
   inside the lock-up and walk out.
2. **Count the Holes.** At each of the three lookouts: start with the sword
   drawn, swap, aim, hold 1.1 s, count the nest once, swap back. Safe ground
   still stops shooting and attacks.
3. **Gatecrasher.** Offer, reminder, log, map, marker and hand-in all say south
   gate, in both quests that mention it.
4. **Quest bars.** 0, 2 of 6 and 5 of 5 draw as empty, a third and full, within
   one pixel, after turning the phone and reopening the log.
5. **Odell's name.** From the bench and from the street, at 3, 5, 10, 15 and
   20 m: name and "!" stay overhead.
6. **Banners.** Open a talk, the character page and a shop before and during a
   headline. The live one waits too. Waypoint and tracker never touch in
   landscape.
7. **The Rock and the stable.** From every place you can land, *walk* back to
   the path in 20 s, with no rescue or teleport. Ten different rides in and out
   of the stable with no snag.
8. **The 85 health.** Replay the Heights ride with fights, falls and dismounts.
   Every loss of health has a named cause and a warning. If it cannot be found,
   it stays on the list as unexplained.
9. **First camps.** Walk through the first five camps, stand still 30 s, and
   live; no camp wakes another. Mashing one camp at level 1 costs 15 to 30% of
   health before healing. Gatecrasher takes about 60 s at level 3 and shows two
   full cycles.
10. **Labels and slab.** "Test course" is gone from the place card and the map
    legend. The loose plaza slab is found, removed, and the ground under it
    still holds.
11. **Titan memory.** At or under 0.72 GB on the same kind of run that read
    1.45 GB. Town, west, Titan, town, three times: settled memory does not grow.

## 2. Faults the audit added (due in Phase 1)

1. The game can be closed at any moment around the last hand-in, and comes back
   with one reward, one changed town and an ending still to show.
2. "After hours" never announces itself before the ending has been shown.
3. Waste Not has an honest line for a player who already carries the scrap.
4. Compass words match the map in all five quests that get it wrong today: Lid
   on It, Dead Freight, Glass Thief, Cold Line and one of the two about Plumb
   Line Prime.
5. Chat and loading tips agree with the game (the horse goes everywhere; Arc
   Field exists).
6. Change every word on screen: every sound still plays.
7. A required part of the world that fails to load fails the release check. Today
   it only prints a warning.
8. The frame recorder counts every freeze. Freeze the game for 1.2 s on purpose, and
   drop the picture size on purpose: both must show in the report.
9. All 38 old quests load from old saves at every stage, with the same doors, keys,
   scrip and next job as the quest table says. Included: the level 10 road taken
   early, a named machine beaten early, a held key and a finished game.

## 3. The five borrows

**B1. Clear lens, clear road** (Phase 1)

- Ten awkward minutes in each layout, with beams, slopes, robots and giants. No
  frame inside a solid.
- Readable rails at drops nobody is meant to take.
- Galloped nonstop, both ways: East Gate to Tallyline, and Docks gate to
  Benchmark Camp.

**B2. Nine people, a town that acts** (Phases 2 and 3)

- The nine: Odell, Ines, Brask, Pim, Voss, Wren, Tally, Marlo, Ilse.
- Eight of nine are named from silhouettes without hats, and again from an
  unlabelled talking close-up. Each has one gesture nobody else uses.
- Ten townsfolk finish real jobs. Heads follow a supply drop.
- On the night the Titan falls, twelve people do at least five different things,
  also when the film was skipped.

**B3. Blows with body** (Phase 2)

- Contact is visible on 8 of 10 hits *for each weapon*, against small and large
  robots, at normal speed.
- Checked separately: hips, the fall away from the hit, each family's own death,
  two hands on the bow, the nocked arrow, the reload.

**B4. Six walls, six landmarks** (Phase 3)

- Each band's cliffs have their own cut, something man-made every 25 m and a
  landmark above. Backs and undersides are finished.
- 32 fixed spots: no frame over half bare ground or repeated rock.
- Drawing cost at those spots is no higher than before.

**B5. Scrip that matters, gear that shows** (Phase 3)

- A course pays 150 in all, up to and including its first gold.
- At every level from 2 to 18 there is something useful to buy and something good
  still out of reach, for a fighter, an explorer and a course player.
- Forge, plate and boots each change Rook, seen from front and back.
- Every gate elite gives one wearable, once, that changes no numbers and comes off
  again. The tower clock takes five paid steps.

## 4. Tests that cover the whole zone

- **Fights.** Rook and attacker visible in 95% of frames, and in *every* frame of
  a dangerous wind-up. The thing to hit and the place to stand are clear of the
  HUD.
- **Bosses.** Fixed level, gear and kits. The bot that answers wins and the one that
  mashes loses, on the same start. Four of five strangers win within three tries and
  can say what beat it.
- **The Titan.** At no moment is the load held by nothing, and damage alone never ends
  a phase, even with a cheat sword. Death, skipping and reloading are tried in every
  phase. Four of five who watch with the text hidden can say what took the weight each
  time.
- **The crack.** From two marked spots in the square, at normal zoom with the HUD on,
  at noon, dusk and in rain, four of five put its six looks in the right order.
- **Named machines.** Every job that needs one can be finished before, during and after
  the machine is relieved, including after a failed photo or an early win.
- **Marker.** A walker using only the marker finishes every main quest with no
  stop over 5 s, through doors, stairs and portals, and after a wrong turn.
- **One notice.** Level-up, loot, bounty, drop, course and talk all at once.
  Danger shows at once; everything else waits its turn or goes to the log.
- **Phone [sim].** 30 minutes in Safari and installed to the home screen: no crash,
  no reload, no freeze over 0.1 s, no growing memory over three equal laps, no hidden
  drop in picture quality. Notch, home bar, turning, sound after the first tap, leaving
  the app and coming back. First due in Phase 0, as a reading.
- **Slow phone.** Chrome with its processor slowed to a quarter still holds 60 fps in
  the worst view and the Titan's worst phase, inside the limits for draws,
  triangles, pixels and memory. The picture size is fixed first, so the game cannot
  pass by going blurry. This is a stand-in: it does not prove a real phone.
- **Any frame.** For each district, 100 frames and ten-second clips picked at random
  from ordinary play, in all weather and screens. 90 look finished. None shows a
  serious fault. A good district never makes up for a bad one.
- **Strangers.** Five of them, told nothing, play for an hour. Two play badly on
  purpose: slow, lost, mashing. Nobody gets stuck or dies without knowing why.
- **Judges.** They must first catch every serious fault planted in a hidden set, choose
  the same way when the order is swapped, and call two identical clips a tie. Then
  they compare like with like, names hidden. If none passes, the gate stays open.
- **Story.** Separate groups of five stop after quests 4, 6 and 8 and at the end. Four
  of five see the danger by 6, explain Rook's new job at 8, and at the end connect the
  crate, the crack, the Titan, the papers and Brask, and name someone they liked.
- **Saves.** Saves from today, including half-done quests and finished games,
  load into V4 with nothing lost, nothing paid twice and nothing to replay.
- **Interruptions.** Death, losing focus, losing sound, turning the phone and closing
  the game, in the middle of every scene, reward and boss. The Simulator cannot take a
  real call.
- **Scenes.** All twelve in motion, in three layouts, sound on and off: faces, hands
  and text never collide, something moves within 2 s, and skipping leaves the same
  world. Everything forced on the main road adds up to under three minutes.
- **Finishers.** Five strangers go from New to the end card on the frozen build. Two
  or more have no boost, one of those in the Simulator. (4)

## 5. The 56 rows

"Now" is the review of 3 December. **9** marks the 22 rows picked for V4.1. The
number at the end is the phase that does most of the work. U4 and P6 are tested but
left out of every average, because only a real phone can score them.

### Graphics

- **G1** 8 to **9**. One walk from street to talk to field looks like one game,
  close up and far away. (2)
- **G2** 7 to 8. Joins, benches, shop walls and path edges hold through a scope.
  (3)
- **G3** 8 to **9**. Pan through noon, dusk, rain and indoors: threats read at
  15 m, with no shimmer or jumps in brightness. (2)
- **G4** 6 to 8. Every arrival frames somewhere to go, the summit bell and each
  gate exit included. (1)
- **G5** 7 to **9**. All six bands named from unlabelled views in two lights. (3)
- **G6** 7 to **9**. Mite, blow and Titan core stay visible through numbers,
  rain and two attackers. (2)

### World

- **W1** 7 to 8. Four of five strangers take a job, fight, explain a dodge and
  come back within five minutes. (2)
- **W2** 8 to **9**. A stranger finds, fails, clears and leaves the Training Vault,
  High Workings and Drowned Locks, and says how they differ. (3)
- **W3** 7 to **9**. Every main quest has something to *do* at its high point, and
  it changes something later. (3)
- **W4** 8 to 8. Each band's packs pose a different problem; early camps get a
  second kind of behaviour. (3)
- **W5** 8 to **9**. Every elite and boss: a tell, an answer, a cost, a way back.
  (3)
- **W6** 8 to 8. A bounty has a named quarry, a board job a place or a rule. One
  camp never pays all three. (3)
- **W7** 7 to 8. Every western course can be found, failed, retried and left, by
  touch. (1)
- **W8** 7 to 8. One detour in each band with a visible clue and a real reward,
  found with the book closed. (3)
- **W9** 7 to 8. On three natural 15-minute routes, something new every 20 to
  40 s; every gap over a minute is looked at. (3)
- **W10** 6 to 8. The borrow's rides, every shop door, every fork and sign, from
  awkward angles. (1)
- **W11** 8 to 8. A drop can be joined, ignored or missed. Latch, lid, item,
  payment, in that order; guards stay with it. (3)
- **W12** 8 to **9**. A finisher explains, unasked, how the stolen crate, the
  crack over the town and the Titan fit together. (3)

### MMO

- **M1** 7 to 8. Ten minutes in town shows work, a meeting, someone leaving, and
  talk about what just happened. (3)
- **M2** 7 to 8. About 70% of experience comes from fighting, within the set pace.
  Danger shows in colour and shape before the pull. (1)
- **M3** 8 to **9**. First-timers find each service by sight; the town looks
  different after each chapter. (3)
- **M4** 7 to 8. Buying several shows total, limit and one charge, even with fast
  taps and a full bag. (3)
- **M5** 6 to 8. Borrow 5. (3)
- **M6** 7 to 8. After an upgrade, the next fight shows it, before another walk to
  town. (3)
- **M7** 7 to **9**. Mashing, dodging and countering the same pack cost visibly
  different amounts. (2)
- **M8** 7 to 8. Horse and board turn, jump, stop and remount on real routes; real
  fences still stop you. (1)
- **M9** 7 to 8. Hip and aim look different; swap, release, reload and return to
  sword never fight the thumb. (2)
- **M10** 8 to 8. Every place, fight and scene has its own sound; warnings
  are never masked; voices come back as the right words. Nobody has heard it, and
  the report says so. (4)
- **M11** 8 to 8. Storm and night each change a choice; overtime still pays after
  the town changes. (3)
- **M12** 7 to 8. The job ends at the end card, with an even choice to stop. Three
  of the five finishers carry on. That is agent behaviour, not proof of fun. (4)

### Animation

- **A1** 7 to **9**. Strangers name each changed piece of gear with stats hidden.
  (2)
- **A2** 7 to 8. Planted feet do not slide on slopes and turns; no running on the
  spot. (2)
- **A3** 6 to **9**. Borrow 3, aiming for 9 of 10. (2)
- **A4** 8 to **9**. Families, night crews and elites differ in build, not tint,
  in grass and in the dark. (3)
- **A5** 7 to 8. With rings hidden, the next attack reads from the body. (2)
- **A6** 6 to **9**. Borrow 2's names, plus no holes, gaps or glassy eyes through
  every expression. (2)
- **A7** 6 to 8. Each lead listens, works and hands things over in their own way.
  (3)
- **A8** 7 to 8. Biscuit shifts weight, turns ears, stops short and lands. (3)

### Interface

- **U1** 8 to **9**. The title says what the job is; Continue lands where it says.
  (3)
- **U2** 8 to **9**. A bigger, brighter stacking game; a cached start does not
  wait for it. (3)
- **U3** 6 to 8. The one-notice test. (1)
- **U4** ? to 8. [sim] Two touches at once, both ways up, left and right handed:
  move, aim, fire, heal. Every target is thumb-sized and in reach. Real touch stays
  unproven. (4)
- **U5** 8 to 8. Keys, chat and cooldowns read from a desk; typing never fires a
  skill. (3)
- **U6** 7 to 8. The Tallyline crowd, the Rock's stairs and a cave door all read
  without opening the map. (2)
- **U7** 7 to **9**. Each map is tested alone, with the marker off. On the zone map,
  four of five plan and walk five unseen trips: across crowded Brasswick, past a locked
  shortcut, up the High Workings, between two indoor floors, and back. On the world
  map, a group that has it traces a stuck shipment to the right job more often than a
  group without it, and nobody thinks the far towns can be visited. (3)
- **U8** 7 to 8. Hero, comparison and Equip on one portrait screen. (3)
- **U9** 6 to **9**. Every quest state, after a reload too: talk, pin, map, tracker
  and bar agree. (1)
- **U10** 7 to 8. Try it on, see the change, buy and wear it, no charge until then.
  (3)
- **U11** 7 to 8. A hint appears only when it can be used, and never after it has
  been learned. (1)

### Polish

- **P1** 7 to **9**. No old asset that shames a new one; nothing required can fail
  quietly. (4)
- **P2** 6 to **9**. No open serious fault, and random close-ups pass a stranger.
  (4)
- **P3** 6 to 8. The *worst* stretch in each district, ridden backwards, then
  tested again. (4)
- **P4** 6 to 8. 100 awkward approaches at every known trouble spot: no wedge,
  float, hidden wall or rescue. (1)
- **P5** 7 to **9**. The saves and interruptions tests, with nothing lost. (4)
- **P6** ? to 8. The two phone tests, read in Phase 0 and at every gate. (4)
- **P7** 7 to **9**. [sim] Two of the finishers' runs, no boost, on the build that
  ships, one of them in the Simulator and interrupted often. (4)
