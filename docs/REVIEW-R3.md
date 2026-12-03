# Zone review, round 3: Cratefall

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-03 at commit
`f565b75`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R3.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its `docs/media/`.

## Score table

| Id  | Criterion                       | Opus | Codex | Merged |
|-----|---------------------------------|-----:|------:|-------:|
| G1  | Look and feel                   |    7 |     8 |      8 |
| G2  | Detail of the zone              |    7 |     8 |      7 |
| G3  | Light and image                 |    7 |     8 |      8 |
| G4  | Composition                     |    6 |     6 |      6 |
| G5  | Biomes look distinct            |    7 |     8 |      7 |
| G6  | Effects                         |    7 |     7 |      7 |
| W1  | First five minutes              |    6 |     8 |      7 |
| W2  | Zone depth                      |    8 |     8 |      8 |
| W3  | Zone quests                     |    7 |     8 |      7 |
| W4  | Zone enemies                    |    8 |     8 |      8 |
| W5  | Special bosses                  |    7 |     8 |      8 |
| W6  | Combat activities               |    7 |     8 |      8 |
| W7  | Non-combat activities           |    6 |     8 |      7 |
| W8  | Exploring pays                  |    6 |     7 |      7 |
| W9  | Density and flow                |    7 |     7 |      7 |
| W10 | Built well                      |    6 |     7 |      6 |
| W11 | Happenings                      |    7 |     8 |      8 |
| W12 | Pillars and signature           |    8 |     8 |      8 |
| M1  | Feels alive                     |    7 |     8 |      7 |
| M2  | Levels and bands                |    7 |     7 |      7 |
| M3  | Hub                             |    8 |     8 |      8 |
| M4  | Quests, chat, shops as systems  |    7 |     8 |      7 |
| M5  | Loot and economy                |    6 |     7 |      6 |
| M6  | Core loop                       |    7 |     8 |      7 |
| M7  | Combat is fun                   |    6 |     7 |      7 |
| M8  | Movement and mounts             |    6 |     8 |      7 |
| M9  | Camera controls                 |    6 |     8 |      7 |
| M10 | Audio                           |    ? |     8 |      8 |
| M11 | World systems and return        |    8 |     8 |      8 |
| M12 | Verdict: play another zone?     |    7 |     8 |      7 |
| A1  | Main character model            |    7 |     7 |      7 |
| A2  | Main character motion           |    6 |     7 |      7 |
| A3  | Combat animations               |    6 |     7 |      6 |
| A4  | Enemy models                    |    8 |     8 |      8 |
| A5  | Enemy animations                |    7 |     7 |      7 |
| A6  | NPC models                      |    6 |     7 |      6 |
| A7  | NPC animations                  |    5 |     6 |      6 |
| A8  | Mounts and creatures            |    6 |     8 |      7 |
| U1  | Title screen                    |    7 |     8 |      8 |
| U2  | Loading screen                  |    8 |     8 |      8 |
| U3  | HUD                             |    6 |     7 |      6 |
| U4  | HUD on the phone                |    ? |     ? |      ? |
| U5  | HUD on desktop                  |    8 |     7 |      8 |
| U6  | Minimap                         |    7 |     7 |      7 |
| U7  | Zone map                        |    7 |     7 |      7 |
| U8  | Character and inventory         |    6 |     8 |      7 |
| U9  | Quest HUD and log               |    6 |     7 |      6 |
| U10 | Chat and shop UI                |    7 |     7 |      7 |
| U11 | Hints once, no dev chrome       |    7 |     7 |      7 |
| P1  | No placeholder                  |    7 |     8 |      7 |
| P2  | No slop                         |    6 |     7 |      6 |
| P3  | Every seen m2 polished          |    6 |     7 |      6 |
| P4  | Physics works                   |    6 |     6 |      6 |
| P5  | Stability                       |    8 |     7 |      7 |
| P6  | Frame rate                      |    ? |     ? |      ? |
| P7  | Sanity check of done            |    7 |     7 |      7 |

## Category scores

| Category                       | Merged | `?` | Opus | Codex |
|--------------------------------|-------:|----:|-----:|------:|
| G Graphics                     |   7.17 |   0 | 6.83 |  7.50 |
| W Good zone, content, world    |   7.42 |   0 | 6.92 |  7.75 |
| M Good and fun MMO             |   7.17 |   0 | 6.82 |  7.75 |
| A Well animated, well detailed |   6.75 |   0 | 6.38 |  7.12 |
| U UI and HUD                   |   7.10 |   1 | 6.90 |  7.30 |
| P Polished, no slop            |   6.50 |   1 | 6.67 |  7.00 |
| **Overall**                    | **7.02** | **2** | 6.75 |  7.40 |

A category is the mean of its scored criteria (`?` left out); the
overall is the mean of the six categories.

## Criteria in detail

### G Graphics

**G1 Look and feel: 8** (Opus 7, Codex 8).

- Strength: One painted "highland foundry" style holds across the zone:
  slate gables, the brass clocktower, golden grass, crate-bodied robots
  in hazard stripes. The opening flyover over the freighters and stone
  town, Brasswick at night with wet lamp-lit cobbles and the Titan's
  foundry hall all land as a first-frame wow.
- Weakness: It is a very good stylised indie look rather than a fully
  nailed one: the red hoodoo boulders in Plumb Heights read as clay
  blobs, large exposed quarry faces read as one textured shell with dark
  striations, and conversation faces are simpler than the rooms around
  them.
- Evidence: O/02-title-p.png, O/sheet-intro.jpg, C/arrival.png,
  C/first-control.png, M/zone/brasswick-night-d.jpg,
  M/zone/titan-arena-d.jpg, M/zone/plumb-heights-d.jpg.

**G2 Detail of the zone: 7** (Opus 7, Codex 8).

- Strength: Brasswick is dense (market stalls, gear fountain, trophy
  wall, stable, Voss's counter, signage) and each band carries its own
  dressing: pallets in Crate Fields, containers and cranes on the docks,
  survey poles and plumb rigs at Plumb Heights. Timber rails, fasteners
  and stone courses have clear purpose and scale, and the climb bridges
  stay detailed at play distance.
- Weakness: Between the dressed spots there is a lot of plain ground,
  and the bounding cliffs and quarry floor repeat one high-frequency
  rock grain over large areas. Up close some surfaces break down: the
  bench in the scope view becomes a screen of dithered texture.
- Evidence: M/zone/brasswick-market-d.jpg, M/zone/pallet-docks-d.jpg,
  O/16-field-from-gate.png, C/voss-shop-p.png, C/climb-bridge.png,
  C/field-scope-workaround.png,
  M/remaster/dipping-beds-before-after.jpg.

**G3 Light and image: 8** (Opus 7, Codex 8).

- Strength: A full day cycle that changes the place: golden afternoon,
  blue moonlit night with stars, warm lamps pooling under Brasswick's
  walks, rain that wets the ground into reflections, a storm-lit Arc
  Field and furnace glow in Slagworks. Shadows seat props and the hero
  on the ground.
- Weakness: Midday on the big pale cliffs goes flat, and night in the
  open fields gets murky enough that enemies lose shape at about 15 m.
  Near rock and distant mountains sometimes share the same hard painted
  edges, and bright night fixtures can clip to a glaring solid shape in
  combat.
- Evidence: M/zone/brasswick-night-d.jpg, M/zone/brasswick-storm-d.jpg,
  M/zone/arc-field-storm-d.jpg, M/zone/slagworks-dusk-d.jpg,
  M/features/day-night-p.jpg, C/supply-resolution.png.

**G4 Composition: 6** (Opus 6, Codex 6).

- Strength: Many views are framed on purpose: named gate arches (East
  Gate, Pallet Docks), the road through the town gate onto the stacks,
  landmark towers, the freighter crossing the sky, the Gate Open cut to
  the dock cranes, and the layered view from the summit chest.
- Weakness: The zone is a bowl walled by cliffs, so many views end in a
  rock wall. The camera sits low and points into slopes on hills; the
  first fight's auto-turn framed the Blast Wall while the attacker
  slipped behind the frame; the summit-bell cut opened on the back of
  the LEDGE sign; first-person views at the range and shop fill with
  nearby geometry.
- Evidence: O/sheet-gatecrasher.jpg, O/sheet-band3.jpg,
  M/zone/east-gate-d.jpg, C/first-mite-tell.png, C/summit-bell.png,
  C/pim-workshop.png.

**G5 Biomes look distinct: 7** (Opus 7, Codex 8).

- Strength: Each band reads by colour and shape: golden Crate Fields,
  grey-blue container docks, layered orange Plumb Heights with red
  hoodoos, black-and-orange Slagworks, Rivet Row's framed works, Arc
  Field's cyan storm and white insulators, and the lamp-lit west course
  park.
- Weakness: The same pale cliff walls, steel trusses and much the same
  ground run through every band, so at the edges two stretches can look
  related until the next landmark shows. Several eastern outposts repeat
  the same safe ground and compact supply footprint.
- Evidence: M/zone/crate-fields-d.jpg, M/zone/pallet-docks-d.jpg,
  M/zone/plumb-heights-d.jpg, M/zone/slagworks-d.jpg,
  M/zone/rivet-row-d.jpg, M/zone/arc-field-d.jpg, C/zone-survey.jpg,
  M/zone/outpost-berth-nine-d.jpg.

**G6 Effects: 7** (Opus 7, Codex 7).

- Strength: Hits have swing trails, sparks, crate debris and damage
  numbers; mite windups paint a red ground ring; elites throw hex
  shields and arc lightning; the supply drop's light beam is visible
  across the zone; death desaturates and slows time; rain, storm and wet
  reflections read.
- Weakness: Effects are busy rather than shaped: big crit numbers
  ("852!") cover the Titan's core, the red hit wash and action flash can
  take more room than a small target on portrait, and the supply crate
  simply vanishes when opened.
- Evidence: O/sheet-titan-a.jpg, O/sheet-fight2.jpg,
  O/25-supply-beam-far.png, O/sheet-death.jpg, O/27b-drop-opened.png,
  C/first-mite-tell.png, C/target-rush-hit.png,
  M/combat/elites/gatecrasher.jpg.

### W Good zone, content, world

**W1 First five minutes: 7** (Opus 6, Codex 8).

- Strength: A short freighter flyover, the hero on the street, Odell ten
  metres off with a yellow "!", a "Find work" hint and a waypoint. First
  Day is clear and pays at once (level 2, scrip, kits); Codex accepted
  it, broke the five mites, turned it in, bought a bow and reached the
  range inside five minutes, and a careless attack-only bot in this
  merge took a level-1 save straight through East Gate into the first
  camps without a scratch worth noting (lowest HP 93 %).
- Weakness: Odell's dialogue takes about eight taps to reach Accept, and
  his nameplate and "!" float over a bench rather than his head. Walking
  into Crate Fields pulls a crowd: in this merge's idle check a level-1
  hero who walked through the first camps without fighting had 13 to 21
  robots aggroed and, standing still, was down in about 18 s, which is
  how Opus died in its first fight; the first encounter by the Blast
  Wall also frames the wall rather than the attacker.
- Evidence: O/sheet-intro.jpg, O/05-walk-odell.png, O/10-accepted.png,
  O/sheet-fight1.jpg, O/sheet-death.jpg, C/arrival.png,
  C/accept-first-day.png, C/first-mite-tell.png, C/level-2.png,
  C/../timing-notes.md, X/l1test.js, X/idletest.js.

**W2 Zone depth: 8** (Opus 8, Codex 8).

- Strength: Six level bands from 1 to 20 inside one compact territory,
  six outposts with signal posts, a training vault and two more
  dungeons, a three-court gauntlet, the Titan arena, a west park of
  eight courses, 38 quests and a 154-entry Tally Book. Between them the
  two reviewers fought in all six bands and played the west courses;
  none of it felt like filler.
- Weakness: Open lanes between some eastern camps are mostly traversal
  or another pull of roaming robots. Neither reviewer played the
  optional dungeons end to end, and the zone's own notes say two
  dungeons were never played through by a person.
- Evidence: O/24-panel-tally.png, O/18b-turnin.png, C/summit-cache.png,
  C/docks-first-entry.png, C/slag-approach.png, C/rivet-approach.png,
  C/arc-fight.png, C/gauntlet-play.png, R/NEXT.md.

**W3 Zone quests: 7** (Opus 7, Codex 8).

- Strength: A main thread runs from Odell's First Day through salvage,
  gear and the named Gatecrasher hunt to Brask's Cratefall hand-in and a
  real zone-complete card. Side quests each teach something (Mind Your
  Aim, Waste Not, The Grand Tour), and field jobs change the verb: Count
  the Holes is worked across three scope lookouts and pays before
  opening the burrow follow-up.
- Weakness: Most primary steps are still "break N robots" or "go to".
  The scope lookout sits on safe ground where the weapon swap it asks
  for is suppressed, and the follow-up's "north gate" contradicts
  Odell's south-gate order for the Gatecrasher.
- Evidence: O/08-quest-offer.png, O/sheet-complete.jpg,
  C/first-reward.png, C/gatecrasher-order.png, C/field-scope-three.png,
  C/field-turned-in.png, C/lid-on-it-offer.png.

**W4 Zone enemies: 8** (Opus 8, Codex 8).

- Strength: Six robot families with distinct shapes (crate mite, pallet
  jack, plumb drone, welder, riveter, arc sentry), night-shift and
  announced rare variants (Lucky Lid, Rare Crate Mite), mixed packs (the
  Docks forklift, mite and drone) and 11 elites holding the band gates
  as soft gates. Later bands change the problem with elevation, flame,
  fire lanes and arc pressure.
- Weakness: The first few camps reuse the same small Mite silhouette and
  behaviour. The first elite gate barely gates: the Gatecrasher fell in
  24 s at level 3 to the zone's bot with no deaths, and Codex beat it by
  hand at level 3. Later bands do test: entering Arc Field by a busy
  route stacks a named elite on several active camps, and Foreman Unit 7
  took a careless level-18 bot to 10 % HP and six kits.
- Evidence: O/media-combat-1.jpg, O/sheet-gatecrasher.jpg,
  C/crate-rare.png, C/pallet-fight-l.png, C/plumb-fight-live.png,
  C/riveter-contact.png, C/arc-fight.png.

**W5 Special bosses: 8** (Opus 7, Codex 8).

- Strength: The Crate Titan is a real set piece, taken deliberately
  through a portal: a foundry hall, three named phases (Stacked,
  Unpacked, Core exposed), a planted fist to strike, a shield broken by
  overloading a lit pylon, an exposed-core window and adds, then a
  strongbox and the Brask hand-in. It is a true skill check: a competent
  bot killed it in 221 s with no deaths (lowest HP 30 %), while this
  merge's careless attack-only bot died five times in five minutes
  without moving it off 100 %, every killing blow on screen with a 1.4
  to 2.2 s tell. Named elites carry their own mechanic (the
  Gatecrasher's brood shell, Foreman Unit 7's deadline).
- Weakness: Early named elites barely threaten: the Gatecrasher fell in
  24 s at level 3 with no deaths, so the first set piece is over before
  it lands. At melee range in portrait the Titan fills the view, with
  the boss bar and big crit numbers over its core; the long damage
  stretches make the pylon and vent changes feel far apart.
- Evidence: O/sheet-titan-a.jpg, O/sheet-titan-b.jpg,
  C/gatecrasher-stagger.png, C/gatecrasher-victory.png,
  C/titan-assembly.png, C/titan-manual-exchange.png,
  C/titan-watch-p2-shield.png, M/combat/elites/gatecrasher.jpg,
  X/run-careless-titan/summary.txt.

**W6 Combat activities: 8** (Opus 7, Codex 8).

- Strength: Each activity has its own rule: camps with a "camp cleared"
  payoff, three rolling bounties, a break-count board job, a roaming
  rare, the guarded timed supply drop, the gauntlet's sealed multi-wave
  court (its first wave played), the vault, the Titan with Overtime and
  double-time reruns, and the Storm Hour beacons.
- Weakness: Bounties, board jobs and camps often pay for the same
  ordinary kills and blur together in the field. The later gauntlet
  courts, the vault and the long-form reruns were seen in media, not
  played.
- Evidence: O/sheet-fight2.jpg, O/sheet-drop.jpg, C/job-board-paid.png,
  C/supply-resolution.png, C/gauntlet-started.png, C/gauntlet-play.png,
  M/features/long-shift-wave-p.jpg.

**W7 Non-combat activities: 7** (Opus 6, Codex 8).

- Strength: The west park is playable at the same ambition as the east:
  a timed weapon-range target course, a Physics Yard with a ball chute
  and plate puzzle, a climb yard with ladders, two swaying rope bridges
  and a summit bell, a lakeside riding lap with rings and fences, the
  grapple course, the Rock lookout, hoverboard park, Movers Run and a
  zipline.
- Weakness: Finish is uneven: the Lock-up counter reads 4/3 without the
  gate opening, a missed turn on the Rock switchback drops you under the
  boards with no easy way back, and the grapple course still labels
  itself "TEST COURSE". Hoverboard, Movers Run and zipline were seen
  only in media.
- Evidence: C/target-rush-hit.png, C/lockup-crate-shove.png,
  C/summit-bell.png, C/rock-vista.png, C/riding-finish.png,
  O/sheet-grapple.jpg, M/features/hoverboard-p.jpg.

**W8 Exploring pays: 7** (Opus 6, Codex 7).

- Strength: Leaving the road pays: the climb route ends in a hidden
  summit chest with scrip and materials, and the Tally Book lists 52
  cogs, 9 vistas, 19 caches, 5 secrets, rares and trophies, each with a
  hint line, with "?" pins on the map and a cog exchange that turns
  finds into goods.
- Weakness: Much of the reward vocabulary is a collection entry, a
  payout or a chest. In plain wandering through the fields nothing
  turned up, so what exploring pays is clearer in the book than felt on
  the ground, and the Rock's intended ascent is hard to read once you
  lose the walkway.
- Evidence: C/summit-cache.png, C/tally-p.png, C/rock-boardwalk-rim.png,
  O/24-panel-tally.png, O/24-panel-map.png,
  M/features/cog-exchange-p.jpg.

**W9 Density and flow: 7** (Opus 7, Codex 7).

- Strength: Both 15-minute fresh runs had real ebb and flow: two to five
  set pieces (opening flyover, CRATEFALL drop, summit bell, riding lap,
  Gatecrasher with its Gate Open cut), an interaction every one to two
  minutes, and the timed route ended at the next band. The west route
  ran a notice about every 39 s, inside the target.
- Weakness: The camp-grinding route ran real notices only about every 55
  s, under the 20 to 40 s target, with quiet stretches filled by tips
  and bounty toasts that are not notices; the west route bunched its
  events, with the Lock-up attempt and stable return leaving near-minute
  gaps.
- Evidence: W9 tables below, O/../w9-log.json, C/../timing-notes.md,
  C/../play-log.txt.

**W10 Built well: 6** (Opus 6, Codex 7).

- Strength: Roads run from named gates to outposts, signs and level
  labels sit on gates and map, the outpost mast makes a return to town
  immediate, the climb traversal crossed both bridges without a reset,
  and the zone's bot walked every leg asked of it without sticking.
- Weakness: The camera digs into slopes; a ride to Plumb Heights cost 85
  HP from something unseen; shop fronts and loose approaches catch the
  player before an interact prompt shows; the Rock route is hard to
  rejoin from below the boards; the stable approach snagged the horse
  until a town return.
- Evidence: O/12-main-street.png, O/sheet-ride.jpg,
  C/town-street-touch.png, C/mast-arrival.png, C/climb-bridge.png,
  C/rock-vista.png, C/wren-return.png.

**W11 Happenings: 8** (Opus 7, Codex 8).

- Strength: The CRATEFALL supply drop is a proper happening: a freighter
  crosses the sky, a headline, a light beam seen across the zone, a
  countdown in the tracker, "Guarded, N left", named adventurers
  arriving and a channelled pry. Seen from the west, it pulled a player
  back across the map to open it with 25 s left; drops also expired
  during other work, and it runs by day and night.
- Weakness: The end is muted (the crate just disappears), and a guard
  can wander 20 m outside the glow into another pack. A drop far away
  keeps its line in the tracker while the player is busy with an
  unrelated course.
- Evidence: O/25-supply-beam-far.png, O/sheet-drop.jpg,
  O/27b-drop-opened.png, C/supply-approach.png,
  C/guard-last-approach.png, C/supply-resolution.png,
  M/features/zone-event-p.jpg.

**W12 Pillars and signature: 8** (Opus 8, Codex 8).

- Strength: Everything hangs on crates: a loading screen where you stack
  falling crates, crate-bodied robots, crates falling from the sky as
  the zone event, and a fifteen-metre Titan assembled from crates,
  closed with "Fifteen metres of crates, broken". The foundry premise
  also carries the work orders, races and weighted machinery.
- Weakness: The yard's human side (Brasswick's people and their stories)
  is thinner than the crate spectacle, and work orders that are plain
  kill totals let the local characters fade for stretches; the
  connecting ramps between eastern camps have less voice than the west
  courses.
- Evidence: O/01-loading-p.png, O/sheet-titan-a.jpg,
  O/sheet-complete.jpg, C/physics-ball-run.png, C/titan-rising.png,
  C/supply-resolution.png.

### M Good and fun MMO

**M1 Feels alive: 7** (Opus 7, Codex 8).

- Strength: Simulated adventurers chat about what is happening, turn up
  at the supply drop by name (Dace Morrow, Hollis Brae) and answer quick
  replies; Kestrel reacted to a level-up; residents and adventurers pass
  through the square; rares are called out; night shifts, storms and
  supply traffic run without you.
- Weakness: It is a convincing single-player fake: the chat replies
  become recognisable as authored, there is little free interaction, and
  the key NPCs at shops and safe posts mostly stand; no NPC routines
  were seen.
- Evidence: O/34-chat.png, M/features/adventurers-p.jpg, C/chat-p.png,
  C/town-street-touch.png, C/supply-resolution.png.

**M2 Levels and bands: 7** (Opus 7, Codex 7).

- Strength: Kills, camp clears and bounties give visible XP; levels 1 to
  3 came in about 10 minutes; bands are labelled on gates and map ("Lv
  1-3", "Lv 4-6"), givers say their range, and quest offers mark work as
  "needs level 2". Night pursuit puts tougher variants in front of a
  level-3 player.
- Weakness: Con colours on nameplates were not seen. The curve leans on
  hand-ins and course purses more than kills: a 260 XP first hand-in and
  a 90 XP board claim dwarf 8 XP mite kills, and in this merge's bot
  check the riding lap alone took a level-1 player to 27 % of level 2.
- Evidence: O/24-panel-map.png, O/45-complete-1.png,
  C/first-mite-swing.png, C/level-2.png, C/tally-eligible.png,
  X/run-careless-fresh.log.

**M3 Hub: 8** (Opus 8, Codex 8).

- Strength: Brasswick has quest givers who talk (Odell, Brask and more),
  Voss's armoury with weapons, supplies and selling, Pim's workshop
  upgrades, Wren's stable, a contract board, a trophy wall and a fast-
  travel network; each job sits in its own named place. The eastern
  Tallyline post has its own clerk, vendor, board and mast and stays
  useful.
- Weakness: Talking takes many taps, and services behind a conversation
  need an extra menu choice. Finding the usable entrance to the workshop
  or stable took route corrections after the NPC label was visible, and
  outside dialogue the hub NPCs read as props.
- Evidence: O/21-voss-talk.png, O/22-shop-weapons.png, C/odell.png,
  C/voss-shop-p.png, C/pim-entrance.png, C/wren-actual.png,
  C/job-board.png, C/tallyline-safe.png.

**M4 Quests, chat, shops as systems: 7** (Opus 7, Codex 8).

- Strength: Accept, track, waypoint, turn in, collect, buy, equip and
  sell all worked first time for both reviewers, including "sell all
  salvage" (scrip 200 to 256), the three-nest field job and the
  Cratefall hand-in. Chat has tabs, quick replies and emotes.
- Weakness: Friction stacks up: about eight taps to reach Accept, "Quest
  accepted" and "LEVEL 2" banners landing over Odell's face, the scope
  prompt asking for a swap the safe ground suppresses, the Gatecrasher
  gate-direction conflict, and quest-log objective bars that never show
  progress (5/5 draws at about 6 %). Chat replies give it only a small
  role in play.
- Evidence: O/09-accept.png, O/18b-turnin.png, O/23c-sold.png,
  O/34-chat.png, C/quests-p.png, C/field-turned-in.png,
  C/sell-stock.png, C/field-scope-workaround.png.

**M5 Loot and economy: 6** (Opus 6, Codex 7).

- Strength: Salvage drops sell, scrip has sinks (level-locked weapons
  with power deltas, kits, bolts, Pim's forge, plate, cell and boot
  tiers, the cog exchange), rares tune your weapon, the board pays a
  specific job and the supply drop gave a weapon worth equipping.
- Weakness: The economy is flooded early: the first summit clear took 46
  scrip to 1,136, and in this merge's bot check the riding lap paid a
  level-1 player 1,090 scrip in its first minute, so the opening shop
  prices lose all tension; by level 18 Opus held 13.8k scrip with
  nothing pressing to buy. Gear items are weapons only (armour is an
  upgrade tier, not loot), and the pack sits mostly empty.
- Evidence: O/22-shop-weapons.png, O/24-panel-bag.png,
  O/45-complete-1.png, C/summit-cache.png, C/tinker-purchase.png,
  C/voss-bought.png, X/run-careless-fresh.log.

**M6 Core loop: 7** (Opus 7, Codex 8).

- Strength: Fight, collect, turn in, buy or tune, go harder works: the
  first job brought a level, purchases opened ranged play and a stronger
  loadout, and both 15-minute sessions ended on a payoff (Gatecrasher
  down and the gate opening with a camera cut to the docks).
- Weakness: "Get stronger" is thin: upgrades are weapons, perks and stat
  tiers with the same visible costume, and one big course purse buys a
  whole shopping trip, so power reads as numbers rather than earned
  steps. First-band hand-ins send the player back through the same
  crowded blocks.
- Evidence: O/sheet-gatecrasher.jpg, C/level-2.png, C/voss-bought.png,
  C/tinker-purchase.png, C/field-turned-in.png.

**M7 Combat is fun: 7** (Opus 6, Codex 7).

- Strength: The fairness rules are built in and hold: the game lets one
  band-1 camp robot and at most two outdoor robots attack at once
  (bosses aside), and this merge measured never more than one attacker
  at level 1. Orange and red ground rings telegraph attacks, a red edge
  arc warns of off-screen hits, hits are crunchy with streak
  multipliers, and elites and the Titan each ask for a specific answer
  (sweep the brood, overload the pylon, strike the planted fist).
- Weakness: The first band has no bite for a player who fights back: a
  careless attack-only bot took 22 kills from level 1 to 3 for 9 HP of
  damage in total. It punishes hesitation instead: walking through the
  camps aggroes a dozen or more mites that queue up and kill a hero who
  stops in about 18 s, and walls, slopes and the auto-turn can hide the
  attacker while its warning shows. The early elites go down fast (the
  Gatecrasher in 24 s at level 3). Bite arrives late: at level 18 a
  careless bot burned 12 kits in Arc Field and against Foreman Unit 7,
  and could not touch the Titan; under-levelled band entries also hurt
  (Docks at level 3: 89 to 21 HP against three robots).
- Evidence: O/sheet-fight1.jpg, O/sheet-death.jpg, O/sheet-fight2.jpg,
  C/first-mite-tell.png, C/gatecrasher-stagger.png,
  C/pallet-fight-l.png, C/docks-first-entry.png, C/death-plumb.png,
  R/src/systems/mobs.ts (canAttack), X/run-careless-fresh/summary.txt,
  X/idletest.js, X/run-careless-titan/summary.txt.

**M8 Movement and mounts: 7** (Opus 6, Codex 8).

- Strength: Run, jump, dodge, wall climbs, ladder mantles and the
  grapple each have their own pace and respond well. Biscuit comes on a
  button, covers the zone quickly, and carried a full 12-ring, four-
  fence riding lap with acceleration and a meaningful jump timing.
- Weakness: The first fence stopped the horse until a deliberate jump,
  the stable return corner trapped the mount until a town return, and a
  ride to Plumb Heights lost 85 HP to something unseen. Mounted there is
  little feel of speed; hoverboard and zipline were not ridden.
- Evidence: C/climb-wall.png, C/climb-bridge.png, C/mounted-p.png,
  C/riding-finish.png, C/wren-return.png, O/38-horse-call.png,
  O/sheet-ride.jpg, O/sheet-grapple.jpg.

**M9 Camera controls: 7** (Opus 6, Codex 8).

- Strength: The camera rule (third person, first person while the bow is drawn) is met: the blade stays third person, and drawing the
  bow switches to first person with a crosshair and a ranged HUD, then
  back out on release. On desktop a released right-click kept ADS on
  until a second click turned it off, so right-click aim is a toggle.
- Weakness: The first-person bow view model is crude (a flat limb over a
  third of the screen, blob hands, no nocked arrow), aimed and unaimed
  reticles differ only slightly, the follow camera sits low into slopes,
  and getting back to melee from aim or on safe ground adds a stance
  step.
- Evidence: O/31-bow-draw.png, O/31b-bow-loose.png, C/bow-drawn-p.png,
  C/desktop-rmb-first.png, C/desktop-rmb-second.png, C/../layout.log.

**M10 Audio: 8** (Opus ?, Codex 8).

- Strength: Coverage only (the sound itself is unheard): all synthesised
  in Web Audio, no samples. Music has about 17 states (title, town,
  wild, night, combat, dungeon, gauntlet, boss, boss phase 3, storm,
  victory and one per band) with explore, combat and elite layers; about
  220 SFX recipes across hero, robots, world and mechanics with a tell,
  counter and fail cue for every elite and boss mechanic; a tells bus
  that ducks music; ambience beds by band, weather and time; positional
  fountain, lake, camp and machine sources.
- Weakness: How it sounds (tone, hit weight, whether layers fight in a
  busy fight) is `?` until Jake listens; a samples-free synth bank is a
  risk for weight that coverage cannot show.
- Evidence: R/docs/AUDIO.md, R/src/core/audio/director.ts,
  R/src/core/audio/director-content.ts, R/src/core/audio/music.ts,
  R/src/core/audio/sfx-*.ts.

**M11 World systems and return: 8** (Opus 8, Codex 8).

- Strength: Day and night (night fell about 11 minutes in, with night-
  shift enemies), morning rain and storms with a Storm Hour event,
  supply drops appearing and expiring, and many reasons to return:
  course medals and records, the Tally Book, bounties, contracts,
  Overtime and double-time reruns, the Long Shift, and After Hours,
  which Brask opened on the completion save.
- Weakness: Weather mostly changes mood rather than play on the routes
  seen, and the return loops (Overtime, Long Shift) were seen in their
  UI and media, not played.
- Evidence: O/sheet-band3.jpg, C/night-mite.png,
  C/field-scope-workaround.png, C/after-hours-return.png,
  M/features/after-hours-*-p.jpg, M/features/weather-storm-p.jpg.

**M12 Verdict: play another zone?: 7** (Opus 7, Codex 8).

- Strength: Yes, with reservations. Both reviewers would: the opening
  route, a real non-combat lap in the west, the supply drop, the
  Gatecrasher reveal and a Titan that asks you to learn it leave a good
  taste, and the zone-complete card with its stats is a proper ending.
- Weakness: The first band and the early elites ask nothing of a player
  who fights back, one course purse floods the economy, and gear never
  shows on the hero, which makes a second zone of the same loop less
  sure; close-camera failures and repeated small fights weaken the pull
  to replay the road.
- Evidence: O/sheet-complete.jpg, O/sheet-titan-b.jpg,
  C/riding-finish.png, C/gatecrasher-victory.png, C/zone-complete.png,
  C/../titan-retry.log, X/run-careless-titan/summary.txt.

### A Well animated, well detailed

**A1 Main character model: 7** (Opus 7, Codex 7).

- Strength: Rook has layered blue armour, shoulder plates, a red cape
  and scarf, pouches, straps and worn boots, so the silhouette reads
  front and back; the equipped blade, spear or bow shows on the back and
  in the character panel.
- Weakness: The face is plain and doll-like up close and the hands less
  resolved than the body. Forge and plate tiers change stats but not the
  costume, so gear never shows.
- Evidence: O/sheet-ride.jpg, O/30-hud-2slots.png, C/climb-bridge.png,
  C/character-p.png, C/tinker-purchase.png.

**A2 Main character motion: 7** (Opus 6, Codex 7).

- Strength: Starts and stops show acceleration, turns read cleanly in
  third person, the cape and scarf trail a run, and the mantle onto the
  climb deck, the ladder ascent, the swaying-bridge run, the grapple
  pull and the horse mount are each distinct motions.
- Weakness: Against a blocked shop front Rook runs on the spot; a missed
  corner on the Rock stairs left an awkward pose under the decking; the
  grapple frame snapped the camera inside a beam. Feet on slopes were
  not measured.
- Evidence: C/climb-wall.png, C/climb-bridge.png, C/rock-vista.png,
  C/town-street-touch.png, O/sheet-grapple.jpg, O/05-walk-odell.png.

**A3 Combat animations: 6** (Opus 6, Codex 7).

- Strength: Swings carry trails and a short hit-stop; the sword heavy
  holds before contact and lands a visible stagger; enemies burst into
  crate debris; skills (whirlwind, arrow rain, meteor) have their own
  shapes; the bow draw and release are separate.
- Weakness: The first-person bow is crude (flat limb, blob hands, no
  arrow). In third person the hero's swing is small next to the effects,
  mite-scale contact hides behind Rook's body against a wall, and
  repeated break reactions do more work than bespoke deaths.
- Evidence: O/sheet-fight2.jpg, O/31-bow-draw.png, O/media-combat-1.jpg,
  C/first-mite-swing.png, C/bow-drawn-p.png, C/supply-guard-fight.png.

**A4 Enemy models: 8** (Opus 8, Codex 8).

- Strength: Every family has its own silhouette and story: a crate on
  legs, a tracked pallet jack with forks, a quadcopter drone, a masked
  welder, a riveter biped, a tesla sentry tripod; the Gatecrasher is a
  spiked hazard-striped crate with a drill, and the Titan a fifteen-
  metre stack of crates.
- Weakness: Surfaces share one plank-and-metal kit, so close up they
  read as a set; night crews differ from day ones mostly by colour and
  size; small targets hide in dense grass until a nameplate or leap
  shows.
- Evidence: O/media-combat-1.jpg, O/media-combat-3.jpg,
  C/pallet-fight-l.png, C/slag-fight.png, C/riveter-contact.png,
  M/zone/titan-arena-d.jpg.

**A5 Enemy animations: 7** (Opus 7, Codex 7).

- Strength: Movement families read in play: the mite's gather and leap,
  the drone's hover and dive, the pallet jack's angular attack. Attacks
  wind up behind ground rings, the Gatecrasher's shell unpacks into
  brood with a recovery window, the Titan plants its fist and exposes
  its core, and deaths break apart.
- Weakness: Small mites skitter with little weight and get lost under
  nameplates and foliage; hit reactions are less distinct across
  families than attacks; in groups the tells overlap into one red mess.
- Evidence: M/combat/elites/gatecrasher.jpg, O/sheet-titan-a.jpg,
  C/first-mite-tell.png, C/pallet-fight-l.png,
  C/gatecrasher-stagger.png.

**A6 NPC models: 6** (Opus 6, Codex 7).

- Strength: About forty residents, each recognisable by hat, hair,
  beard, glasses, age and colour; Odell's work kit, Tally's glasses and
  Voss's apron say their jobs.
- Weakness: Faces are rubbery and similar under the hats: in the close-
  up dialogue camera Odell has a lopsided smile, a black mouth and
  jagged holes at the rolled sleeve cuffs, and others show glassy eyes
  and planar cheeks and hands; fitted torso proportions flatten ordinary
  residents.
- Evidence: M/remaster/every-resident.jpg, O/07-odell-talk.png,
  O/21-voss-talk.png, C/odell.png, C/field-dialog-current.png.

**A7 NPC animations: 6** (Opus 5, Codex 6).

- Strength: Dialogue uses a close-up camera with idle weight, blinks and
  a greeting or speaking pose; residents idle and turn to the player,
  and passers-by move through the square.
- Weakness: No routines were seen, gestures in dialogue barely go past
  small head motion (Tally's smile and gaze hold over several lines),
  counter NPCs repeat the same small posture changes, and town does not
  react to the drop or the Titan's fall.
- Evidence: O/07-odell-talk.png, O/12-main-street.png,
  C/odell-return.png, C/tally-offer-card.png,
  M/remaster/attending-face-before-after.jpg.

**A8 Mounts and creatures: 7** (Opus 6, Codex 8).

- Strength: Biscuit has a recognisable head, saddle and tack, an
  articulated gallop, and landing motion over fences; the riding lap
  showed acceleration, cornering and jump recovery. The freighter drone
  and the brood larvae fill sky and ground.
- Weakness: The horse is plainer than the robots and has little life
  standing; at a blocked fence its motion reduces to pushing in place,
  and it is awkward to turn near tight return geometry.
- Evidence: C/mounted-p.png, C/riding-jump.png, C/riding-finish.png,
  O/38-horse-call.png, O/sheet-ride.jpg, M/features/horse-p.jpg.

### U UI and HUD

**U1 Title screen: 8** (Opus 7, Codex 8).

- Strength: A live view over Brasswick's clocktower and stepped roofs,
  the CRATEFALL / HIGHLAND FOUNDRY lockup, and one clear "Enter
  Brasswick" button with "Yardmaster Odell waits in the square";
  settings and view choice sit below without muddying it.
- Weakness: The view toggle says "click to switch" on the touch build,
  the dark striated cliff behind the logo is the weakest part of the
  shot, and the footer leaves little room around the secondary controls;
  it sets the place better than what you will do there.
- Evidence: O/02-title-p.png, C/title.png,
  M/golden/now/01-title-screen-p.jpg.

**U2 Loading screen: 8** (Opus 8, Codex 8).

- Strength: Worth watching: a crate-stacking mini-game, zone lore,
  rotating practical tips, a landmark from the opening behind it, and
  per-part progress (engine, cast and robots, surfaces, building the
  zone).
- Weakness: The parts list with sizes and file counts is a developer's
  view that takes the lower third, and under the dark mask the crate toy
  is small and its edges hard to see; at about 4 s locally it barely
  shows.
- Evidence: O/01-loading-p.png, C/loading.png, M/features/loading-p.jpg.

**U3 HUD: 6** (Opus 6, Codex 7).

- Strength: Exploring, the portrait HUD is small: tracker top left,
  minimap top right, a waypoint and the thumb cluster; HP is hidden
  until a fight brings the target, health and break state; context swaps
  the action (GRAPPLE, mount); chat collapses to a badge.
- Weakness: In fights cooldown chips scatter numbers between the stick
  and the cluster; tips, bounty toasts, loot lines and headlines stack;
  the tracked quest, a far-off Cratefall countdown and a course timer
  coexist as separate lines; an event banner drew over the Character
  panel header.
- Evidence: O/sheet-fight2.jpg, O/sheet-titan-a.jpg, O/sheet-panels.jpg,
  C/town-street-touch.png, C/lockup-crate-shove.png,
  C/supply-resolution.png.

**U4 HUD on the phone: ?** (Opus ?, Codex ?).

- Notes: Measured in emulation only (pilot anchor): portrait keeps a
  stick bottom left and one large primary bottom right (76 px at
  402x874) with six round buttons at 44 to 50 px (dodge, two skills,
  jump, camera, more), chat icon bottom left, a potion joining at the
  boss. Landscape (874x402) moves the minimap top left and HP bottom
  centre, with a 72 px primary (about 18 % of height) and five buttons
  at 44 to 50 px.
- Gaps: Overlaps seen: the waypoint label over the tracker in landscape,
  cooldown chips in the play area, and the boss bar and crit numbers
  mid-screen in portrait. A driver-made equip click shifted the clipped
  UI container up 74 px until reset (not shown with real thumbs). Touch
  feel and safe areas need a real phone.
- Evidence: O/sheet-landscape.jpg, O/30-hud-2slots.png,
  C/pallet-fight-l.png, C/boss-hud-p.png, C/map-l.png, C/../layout.log.

**U5 HUD on desktop: 8** (Opus 8, Codex 7).

- Strength: A real MMO HUD: hotbar with keybinds (LMB, Q, R, T, C, H,
  U), HP, energy and XP bars, a chat window with tabs, the tracker on
  the right, a minimap with clock and a micro-menu bottom right, reading
  like GW2; the ranged stance and ADS indicator stay up during the
  right-click toggle with the middle kept clear.
- Weakness: Hotbar icons and chat labels are small and dark against
  textured quarry scenes, chat sits open over the bottom left by
  default, and a busy wave asks the eye to visit several screen edges.
- Evidence: O/36-desk-explore.png, O/36b-desk-fight.png,
  C/desktop-bow-ready.png, C/combat-d.png, M/zone/titan-arena-d.jpg.

**U6 Minimap: 7** (Opus 7, Codex 7).

- Strength: Round, north-marked and readable at a glance, with roads,
  walls, gates, quest pins, enemy dots and the player arrow, plus a
  clock on desktop; it sits in the corner without taking the fight
  centre.
- Weakness: Small in portrait; a dense outpost packs player, pins and
  enemy dots into a few pixels; it does not explain vertical routes like
  the Rock stairs; the "N m via X Gate" waypoint carries more of the
  guidance than the minimap does.
- Evidence: O/sheet-fight2.jpg, O/36-desk-explore.png,
  C/town-street-touch.png, C/tallyline-safe.png, C/rock-vista.png.

**U7 Zone map: 7** (Opus 7, Codex 7).

- Strength: A clear painted map with band names and level ranges, pins,
  a legend, zoom, signal posts with a travel drawer, and "?" for unknown
  places; both reviewers planned routes from it and confirmed a mast
  jump. Single-zone room, so capped at 8.
- Weakness: Labels and pins stack over the Brasswick plaza, the default
  crop takes work to match to the zone's scale, and ledges and
  underground entrances get less local shape than the roads.
- Evidence: O/24-panel-map.png, C/map-p.png, C/mast-travel.png,
  M/zone/map-d.jpg, M/features/fast-travel-p.jpg.

**U8 Character and inventory: 7** (Opus 6, Codex 8).

- Strength: Character has an illustrated hero, overview stats, explicit
  weapon and skill slots, perks and records; the pack splits items and
  gear with salvage counts, and inspect compares a found bow against
  what you hold.
- Weakness: Gear is weapons only, so the pack is mostly empty slots;
  full-height portrait sheets need scrolling to reach lower item
  actions; moving between seller, pack and loadout repeats information;
  a world-event banner overlapped the Character header.
- Evidence: O/24-panel-bag.png, O/24-panel-char.png,
  O/29b-bow-compare.png, O/sheet-panels.jpg, C/character-p.png,
  C/bag-p.png.

**U9 Quest HUD and log: 6** (Opus 6, Codex 7).

- Strength: The tracker always names the next step and the giver, with a
  via-gate routing hint around the wall, and the log has active, open
  and done tabs with track, map and abandon.
- Weakness: Guidance errors: the waypoint over the tracker in landscape,
  the scope prompt asking for an input its own safe-ground lookout
  suppresses, conflicting north and south gate directions for the
  Gatecrasher, and every quest-log objective bar pinned near empty: the
  checkbox rule `.pn-objs i { width: 19px }` (R/src/ui/panels.css:188)
  also sizes the bar's fill, so 5/5 draws at about 6 % and 2/6 at about
  2 %.
- Evidence: O/18b-turnin.png, O/11-quests-tracked.png,
  O/sheet-landscape.jpg, C/quests-p.png, C/field-scope-workaround.png,
  C/gatecrasher-order.png, C/lid-on-it-offer.png, R/src/ui/panels.css.

**U10 Chat and shop UI: 7** (Opus 7, Codex 7).

- Strength: Chat is an icon with a count badge on the phone, opening to
  channels with quick replies and emotes; the shop sells fast (sell one,
  sell all, sell all salvage), the weapons tab shows power deltas and
  level locks, and buying a kit or bow completed through the visible
  controls.
- Weakness: Weapon icons are tiny and dark and padlocks crowd the list;
  the chat drawer takes much of portrait height and mixes system and
  social traffic by default; gear takes a buy, an equip and a close
  before you can try it.
- Evidence: O/34-chat.png, O/22-shop-weapons.png, O/23-shop-sell.png,
  C/chat-p.png, C/sell-stock.png, C/voss-bought.png.

**U11 Hints once, no dev chrome: 7** (Opus 7, Codex 7).

- Strength: Each tip (Getting around, Fighting, Skills, Night shift, Two
  weapons, Ranged weapons) appeared once, near the action that needed
  it, in player terms; the plain play URL shows no developer drawer or
  perf chrome.
- Weakness: There are many hints in the first 15 minutes, the scope
  instruction can stay live beside other alerts, the Lock-up gauge
  misleads, and the grapple course still calls itself "TEST COURSE".
- Evidence: O/../w9-log.json (tips t 10 to 803), O/sheet-grapple.jpg,
  C/first-control.png, C/bow-hip-p.png, C/lockup-crate-shove.png.

### P Polished, no slop

**P1 No placeholder: 7** (Opus 7, Codex 8).

- Strength: No grey boxes, grid floors or stand-ins in anything played
  or in the media: rooms, courses, roads, the riding track and the arena
  all have finished materials and purpose-built dressing.
- Weakness: A "TEST COURSE" label on the grapple course and a dark
  ornate slab lying in the plaza at spawn read as leftovers, and the big
  dark Slagworks floor and the wide hoverboard slab have little break-up
  at character height.
- Evidence: O/sheet-grapple.jpg, O/05-walk-odell.png, C/zone-survey.jpg,
  C/slag-approach.png, M/zone/west-hover-park-d.jpg.

**P2 No slop: 6** (Opus 6, Codex 7).

- Strength: One style everywhere, with the foundry materials recurring
  at the right scales in town, camps and machines; the remaster cleaned
  up faces, cliffs and haze.
- Weakness: Things a finished game would not ship: Odell's sleeve holes
  and lopsided mouth, his nameplate and "!" floating over a bench rather
  than his head, clay hoodoos, repeating cliff strata and joins, the
  crude first-person bow, and first-person views that press coarse
  textures against the lens.
- Evidence: O/07-odell-talk.png, O/05-walk-odell.png, O/31-bow-draw.png,
  C/field-dialog-current.png, C/pim-workshop.png,
  M/remaster/brask-before-after.jpg.

**P3 Every seen m2 polished: 6** (Opus 6, Codex 7).

- Strength: Town, gates and arena hold up from many angles; an orbit of
  the Physics Yard and the elevated walk showed dressed undersides,
  working hardware and landmark silhouettes all round.
- Weakness: The bounding cliffs repeat one texture over long walls, open
  ground between dressed spots is thin, the camera on slopes shows the
  terrain's weakest detail, the pocket under the Rock walkway is rough,
  and the summit-bell cut found the back of a sign.
- Evidence: O/40-band3-1.png, O/16-field-from-gate.png,
  M/zone/outpost-*-d.jpg, C/physics-lockup.png, C/rock-vista.png,
  C/summit-bell.png.

**P4 Physics works: 6** (Opus 6, Codex 6).

- Strength: Collisions held through long sessions; debris flies and
  settles; the Physics Yard ball reached its cradle, crates moved under
  pushing, the grapple pull landed where aimed, and both climb bridges
  and the horse jumps carried the player.
- Weakness: A missed Rock corner pinned the avatar between planks and
  rock, the stable approach snagged the mount, the grapple camera
  clipped into a beam, a ride lost 85 HP to an unseen cause, and first-
  person views can put a wall across nearly the whole frame.
- Evidence: O/sheet-ride.jpg, O/sheet-grapple.jpg,
  C/physics-ball-run.png, C/lockup-crate-shove.png, C/rock-vista.png,
  C/wren-return.png.

**P5 Stability: 7** (Opus 8, Codex 7).

- Strength: No page errors across long sessions with deaths, night,
  supply drops, checkpoint loads, landscape and desktop reflows, mast
  travel, the Titan and the hand-in; no fall through the world, and this
  merge's bot run was clean too.
- Weakness: Two near soft locks needed the town return to recover (below
  the Rock boardwalk, and the mount stuck at the stable corner). The
  zone's own QA lists earlier stalls (vault wave floor, a dock pocket)
  marked fixed but not re-checked. One Codex Titan session ended when
  its server and browser died on the shared host, not attributed to the
  game.
- Evidence: agent-browser errors (Opus) empty, C/../errors.log,
  C/death-plumb.png, C/restart-plumb.png, C/wren-return.png,
  R/docs/AAA-PLAN.md.

**P6 Frame rate: ?** (Opus ?, Codex ?).

- Notes: Emulated on a shared host, so `?`. The overlay read 60 fps
  (16.7 ms, p95 16.7 ms) at q=medium through town, fields, the drop and
  the Titan, with 60 to 280 draw calls and 0.5 to 1.3 M triangles; the
  static world bakes to 3.0 M triangles, 526 meshes. Reported JS heap
  554 MB in the west and 1.45 GB in the Titan sample.
- Gaps: No real phone was used (the zone's own notes say so too), so
  steady-state phone performance, memory pressure (1.45 GB heap is a
  phone risk) and worst-case hitches are unknown.
- Evidence: O/37-perf-town.png, C/../perf.log, R/NEXT.md.

**P7 Sanity check of done: 7** (Opus 7, Codex 7).

- Strength: All three parts seen. Fresh saves played by hand to level 3,
  the Gatecrasher and the Docks; death returns you to Brasswick or the
  last lit outpost at full health with nothing lost; the Titan from the
  zone's own checkpoint (boosted: level 18 and 20) died in about 4 to 5
  minutes of bot play and the Brask hand-in showed a Zone Complete card
  with time, level, kills, elites, medals, drops, Tally % and times
  down.
- Weakness: No unbroken fresh run to the Titan was seen; the zone's own
  full-run record is boosted x10 and at an older SHA (4060d00), and the
  completion card's totals include checkpoint-seeded progress.
- Evidence: O/sheet-death.jpg, O/sheet-complete.jpg, C/death-plumb.png,
  C/restart-plumb.png, C/titan-killed.png, C/zone-complete.png,
  R/docs/AAA-PLAN.md.

## W9 timings

Both lanes timed a fresh save by the game clock, tool pauses left
out, and counted notices by the pilot anchor (loot lines, chat, tips,
bounty toasts and streak pops are not notices). They took different
routes, so both tables are kept.

**Opus route (east: Crate Fields camps, drop, Gatecrasher).** About
200 s of tool pauses before the first accept are subtracted ("play
s").

| Play s | What                                          | Kind      |
|-------:|-----------------------------------------------|-----------|
|      0 | Flyover of Brasswick                          | notice    |
|      7 | Brasswick headline; Odell with "!"            | notice    |
|     70 | Talk to Odell, accept First Day               | interact  |
|     86 | Accept The Grand Tour                         | interact  |
|    115 | Through East Gate: Crate Fields               | notice    |
|    118 | Rare Crate Mite sighted                       | notice    |
|   ~140 | Down; back to Brasswick                       | notice    |
|    185 | Back in Crate Fields, camps                   | notice    |
|    313 | Turn in to Odell, level 2                     | interact  |
|    333 | Mind Your Aim, Waste Not offered              | interact  |
|    392 | Voss: buy and sell                            | interact  |
|    407 | CRATEFALL: freighter, drop headline           | set piece |
|   ~450 | Night falls, night-shift robots               | notice    |
|   ~500 | Other adventurers at the drop                 | notice    |
|    551 | Drop pried open, Trainer Bow                  | interact  |
|    603 | Bow drawn, first person                       | notice    |
|    645 | Second CRATEFALL drop                         | notice    |
|    649 | Gatecrasher at the Pallet Docks gate          | notice    |
|    672 | GATE OPEN cut to the docks                    | set piece |
|    703 | Rare spotted: Lucky Lid                       | notice    |
|    766 | Rare Crate Mite again                         | notice    |

About 13 notices in 766 s (one per ~55 s, under the 20 to 40 s
target), about 8 interactions (one per ~95 s, on target), two set
pieces in 13 minutes (on target).

**Codex route (west courses, then the gate).** 25.7 s of harness
set-up subtracted; the simulation was paused between input groups.

| Game time   | Notices and actions (abridged)               | Set piece  |
|-------------|----------------------------------------------|------------|
| 0:00–0:59   | Freighters, square, Odell, Blast Wall, first | Flyover    |
|             | mites; accept First Day, break five mites    |            |
| 1:00–2:35   | Tallyline mast; buy kit, sell, board job,    |            |
|             | travel, buy and equip a bow                  |            |
| 2:36–5:06   | Range and pop-ups, Physics Yard, ball chute  |            |
| 5:07–7:09   | Climb towers, rope bridges, summit, Rock,    | Summit     |
|             | supply beam                                  | bell       |
| 7:10–9:12   | Night-shift mites, guarded drop, rare        | Drop       |
| 9:13–11:22  | Scope lookouts, burrow job, Gatecrasher      |            |
|             | order, Pim's forge, stable                   |            |
| 11:23–13:31 | Riding lap 12/12 in 1:08.05, stable return   | Riding lap |
| 13:32–15:00 | Gatecrasher, brood, Pallet Docks opens, L4   | Gatecrash. |
|             | pack                                         |            |
| **15:00**   | **23 notices (~39 s each); 21 interaction    | **5**      |
|             | groups (~43 s each)**                        |            |

Merged reading: the zone can meet the notice target on a route that
mixes the west courses with the field, but a player who follows the
main quest east and grinds camps gets a notice only about once a
minute. Interactions and set pieces are on target on both routes.

## Top five strengths

1. One idea carried all the way: crates fall from the sky as the zone event, the robots are built from crates, the boss is a fifteen-metre stack of them and the loading screen is a crate-stacking game.
2. The CRATEFALL supply drop: a freighter, a beam seen across the zone, a countdown, guards, named adventurers and a pry channel; a real public event that pulls you across the map, by day and night, and can expire.
3. A peaceful west as ambitious as the east: a climb with working rope bridges, a summit bell and a hidden chest, a scored riding lap, a timed range and a physics puzzle yard.
4. The Crate Titan and the elite gates: three named phases, a planted fist, pylon shields and an exposed core in a fine foundry hall, ending in a Brask hand-in and a zone-complete card; each band gate held by a named elite with its own mechanic.
5. Depth and systems that work: six bands, 38 quests, a 154-entry Tally Book, a hub with distinct services, fast travel, day and night, weather and return loops; accept, track, turn in, buy and sell all worked first time with no page errors.

## Top ten gaps (by how much fixing each raises W and M)

1. Give the first band bite without traps (M7, W1, W4): fights you take on cost almost nothing (22 kills, 9 HP for a careless bot), yet walking through aggroes a dozen or more mites that kill a hesitating player in about 18 s. Shorten aggro chains, and make camps and the first elite a real test.
2. Make the early elites threaten (M7, W4, W5): the Gatecrasher fell in 24 s at level 3 and the first gates hardly gate; the top end already bites (a careless level-18 bot could not touch the Titan), so pull some of that into bands 1 to 3.
3. Rebalance the early economy (M5, M6): one course purse (1,090 scrip on the riding lap at level 1, 1,090 on the summit) buys a whole shopping trip, and 13.8k scrip sat unspent at level 18. Make upgrades earned in steps, and add gear that shows on the hero.
4. Fix guidance and quest feedback (U9, W3, M4): the scope lookout suppresses the swap it asks for, north and south gate directions conflict for the Gatecrasher, quest-log progress bars read far below their counts, and the waypoint overlaps the tracker in landscape.
5. Readable combat framing in portrait (M7, G4): the auto-turn can frame a wall while the attacker is off to the side, and the Titan fills the view at melee range with boss bar and crit numbers mid-screen.
6. Finish the west courses (W7, W10, P4): the Lock-up counter reads 4/3 without opening, the Rock switchback drops you under the boards with no way back up, the stable corner traps the horse, and the grapple course is labelled "TEST COURSE".
7. Cut dialogue cost (W1, M4, U10): about eight taps to Accept, with banners over the speaker's face; allow skip-to-choice.
8. Land the supply-drop payoff (W11, G6): the crate just vanishes; burst it open, and keep a far-off drop from crowding the tracker during another activity.
9. First-person bow and close-ups (M9, A3, A6, P2): a flat limb over a third of the screen with blob hands and no arrow; Odell's sleeve holes and lopsided mouth in the dialogue camera.
10. Give town life (A7, M1): no NPC routines or reactions to the drop or the Titan's fall; residents mostly stand.

## Fix first

No P criterion scored 0 to 2. Broken mechanics and bugs seen:

- Lock-up puzzle counter reaches 4/3 without the gate opening (C/lockup-crate-shove.png).
- Count the Holes scope lookout sits on safe ground, where the sword-to-bow swap it needs is suppressed (C/field-scope-workaround.png).
- The burrow follow-up says "north gate" while Odell and the map send the player to the south Docks gate for the Gatecrasher (C/gatecrasher-order.png, C/lid-on-it-offer.png).
- Quest-log objective bars never show progress: `.pn-objs i { width: 19px }` (`R/src/ui/panels.css:188`, meant for the checkbox) also sizes the `.pn-bar` fill, so 5/5 draws at about 6 % and 2/6 at about 2 % (O/18b-turnin.png, C/quests-p.png).
- Odell's nameplate and "!" float over a bench, not his head (O/05-walk-odell.png).
- World-event banner draws over the Character panel header (O/sheet-panels.jpg).
- Falling under the Rock boardwalk and the horse at the stable corner both need a town return to recover (C/rock-vista.png, C/wren-return.png).
- Unexplained 85 HP loss while riding to Plumb Heights (O/sheet-ride.jpg).

## Disagreements

Only one criterion differed by 3 or more or had a `?` on one side.
U4 and P6 were `?` in both drafts by the emulation anchor and stay
`?`; nothing to settle there.

| Id  | Opus | Codex | Merged | What settled it                         |
|-----|-----:|------:|-------:|-----------------------------------------|
| M10 |    ? |     8 |      8 | RUBRIC.md says a lane "scores the       |
|     |      |       |        | coverage; the sound itself is `?` until |
|     |      |       |        | Jake listens". Both drafts list the     |
|     |      |       |        | same broad coverage (17 music states,   |
|     |      |       |        | ~220 SFX, tells bus, ambience beds), so |
|     |      |       |        | coverage scores 8 and the sound stays   |
|     |      |       |        | unheard. Checked in `R/docs/AUDIO.md`   |
|     |      |       |        | and `R/src/core/audio/`.                |

**Difficulty pacing (asked for, though no row differed by 3).** Opus
died about 10 s into its first Crate Fields fight at level 1 and found
everything after too easy; Codex beat the first band without trouble
(with the simulation paused between its inputs) and was pushed hard
only entering the Docks under-levelled and in a staged Plumb Heights
sample. The drafts did not settle it, so this merge played it on the
reviewed build:

- **Fight back, level 1:** the room's bot in its `careless` style
  (walk in, tap attack, a kit below 30 %) from a fresh save to level
  3: 22 kills, 0 deaths, 9 HP of damage in total
  (`X/run-careless-fresh/summary.txt`). Straight from the square
  through East Gate into the first five camps at level 1: 6 kills,
  lowest HP 111/120, never more than one attacker (`X/l1test.js`).
- **Hesitate, level 1:** walking through the first camps without
  fighting, then standing still: 13 to 21 robots aggroed, one attacking
  at a time, down in about 18 s (`X/idletest.js`). This matches
  Opus's death, which most likely fell during its tool pauses, with
  the hero standing among the camp.
- **Code:** `canAttack` in `R/src/systems/mobs.ts` caps attackers at 1
  for band-1 camps and 2 outdoors (bosses exempt), so the
  two-attacker rule holds; `alertNear` wakes every idle robot within
  9 m of one that is pulled, so pulls chain through close camps.
- **Later bands:** the Gatecrasher fell in 24 s at level 3 (Opus,
  competent bot) and to Codex by hand; the Titan died to the competent
  bot in 221 s with no deaths, lowest HP 30 %, one kit (Codex report)
  and with no deaths for Opus. The same careless bot from the
  `titan` checkpoint at level 18 (`X/run-careless-titan/summary.txt`)
  burned 12 kits across Arc Field and Foreman Unit 7 (reset once at
  16 %, then killed at 10 % HP) and died five times to the Titan in
  five minutes without taking it off 100 %, each killing blow on
  screen after a 1.4 to 2.2 s tell.

So both were partly right. Opus's "unfair first fight" is a trap
for a hesitating player (a crowd queues up and one at a time kills
you), not a break of the two-attacker rule; its "too easy after" holds
for the first band and the early elites but not for the top end,
where Arc Field, the Foreman and the Titan punish a player who ignores
the mechanics. Codex's W1 8 is borne out for a player who fights.
Merged: W1 7, M7 7, W5 8, M12 7.

**Codex blindness.** Codex saw the opening of an older
first-impression playtest (`docs/PLAYTEST.md`, 2026-11-25, commit
`df0bd13`) before scoring. The rows it could most have leaned are the
fun and difficulty rows (W1, M7, M12) and the bug-hunting rows; those
were settled by this merge's own play above, and on the other two-point
splits the merged score follows the evidence in hand (Codex's played
west courses for W7, W8, M8, A8; Opus's direct frames for P2, P3, A3,
A6, U3, U9), not the higher draft.

**Findings dropped.** Opus listed "the waypoint says via East Gate
while pointing to the west range from the far east" as a guidance bug.
Its own frame (`O/35-land-explore.png`) shows the hero outside the
wall east of town with the marker on the East Gate, which is the
right way to the west range, so it is not counted.

## Launch

The reviewers played a copy of this repo at `f565b75` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

## Verdict

Cratefall is a fun MMO zone that just reaches the bottom of the solid AA band, at 7.0 overall. It has its own identity (crates from the sky, crate robots, a crate Titan), a public event that works, a playable peaceful west, a proper boss and an ending card, and the systems under it (quests, shops, map, chat, day and night, return loops) all work without errors. What stops it is bite and finish: the first band costs nothing if you fight and kills you if you hesitate, the early elites rarely threaten (only Arc Field and the Titan really test you), one course purse floods the economy, quest guidance and the west courses carry small bugs, and close-ups (the first-person bow, Odell's face) show seams the wide shots hide.

```json
{"zone": "Cratefall", "side": "cleanroom", "sha": "f565b754b7a8", "author": "merged", "scores": {"G1": 8, "G2": 7, "G3": 8, "G4": 6, "G5": 7, "G6": 7, "W1": 7, "W2": 8, "W3": 7, "W4": 8, "W5": 8, "W6": 8, "W7": 7, "W8": 7, "W9": 7, "W10": 6, "W11": 8, "W12": 8, "M1": 7, "M2": 7, "M3": 8, "M4": 7, "M5": 6, "M6": 7, "M7": 7, "M8": 7, "M9": 7, "M10": 8, "M11": 8, "M12": 7, "A1": 7, "A2": 7, "A3": 6, "A4": 8, "A5": 7, "A6": 6, "A7": 6, "A8": 7, "U1": 8, "U2": 8, "U3": 6, "U4": null, "U5": 8, "U6": 7, "U7": 7, "U8": 7, "U9": 6, "U10": 7, "U11": 7, "P1": 7, "P2": 6, "P3": 6, "P4": 6, "P5": 7, "P6": null, "P7": 7}, "opus": {"G1": 7, "G2": 7, "G3": 7, "G4": 6, "G5": 7, "G6": 7, "W1": 6, "W2": 8, "W3": 7, "W4": 8, "W5": 7, "W6": 7, "W7": 6, "W8": 6, "W9": 7, "W10": 6, "W11": 7, "W12": 8, "M1": 7, "M2": 7, "M3": 8, "M4": 7, "M5": 6, "M6": 7, "M7": 6, "M8": 6, "M9": 6, "M10": null, "M11": 8, "M12": 7, "A1": 7, "A2": 6, "A3": 6, "A4": 8, "A5": 7, "A6": 6, "A7": 5, "A8": 6, "U1": 7, "U2": 8, "U3": 6, "U4": null, "U5": 8, "U6": 7, "U7": 7, "U8": 6, "U9": 6, "U10": 7, "U11": 7, "P1": 7, "P2": 6, "P3": 6, "P4": 6, "P5": 8, "P6": null, "P7": 7}, "codex": {"G1": 8, "G2": 8, "G3": 8, "G4": 6, "G5": 8, "G6": 7, "W1": 8, "W2": 8, "W3": 8, "W4": 8, "W5": 8, "W6": 8, "W7": 8, "W8": 7, "W9": 7, "W10": 7, "W11": 8, "W12": 8, "M1": 8, "M2": 7, "M3": 8, "M4": 8, "M5": 7, "M6": 8, "M7": 7, "M8": 8, "M9": 8, "M10": 8, "M11": 8, "M12": 8, "A1": 7, "A2": 7, "A3": 7, "A4": 8, "A5": 7, "A6": 7, "A7": 6, "A8": 8, "U1": 8, "U2": 8, "U3": 7, "U4": null, "U5": 7, "U6": 7, "U7": 7, "U8": 8, "U9": 7, "U10": 7, "U11": 7, "P1": 8, "P2": 7, "P3": 7, "P4": 6, "P5": 7, "P6": null, "P7": 7}, "notes": {"G1": {"s": "One painted \"highland foundry\" style holds across the zone: slate gables, the brass clocktower, golden grass, crate-bodied robots in hazard stripes. The opening flyover over the freighters and stone town, Brasswick at night with wet lamp-lit cobbles and the Titan's foundry hall all land as a first-frame wow.", "w": "It is a very good stylised indie look rather than a fully nailed one: the red hoodoo boulders in Plumb Heights read as clay blobs, large exposed quarry faces read as one textured shell with dark striations, and conversation faces are simpler than the rooms around them.", "e": "O/02-title-p.png, O/sheet-intro.jpg, C/arrival.png, C/first-control.png, M/zone/brasswick-night-d.jpg, M/zone/titan-arena-d.jpg, M/zone/plumb-heights-d.jpg"}, "G2": {"s": "Brasswick is dense (market stalls, gear fountain, trophy wall, stable, Voss's counter, signage) and each band carries its own dressing: pallets in Crate Fields, containers and cranes on the docks, survey poles and plumb rigs at Plumb Heights. Timber rails, fasteners and stone courses have clear purpose and scale, and the climb bridges stay detailed at play distance.", "w": "Between the dressed spots there is a lot of plain ground, and the bounding cliffs and quarry floor repeat one high-frequency rock grain over large areas. Up close some surfaces break down: the bench in the scope view becomes a screen of dithered texture.", "e": "M/zone/brasswick-market-d.jpg, M/zone/pallet-docks-d.jpg, O/16-field-from-gate.png, C/voss-shop-p.png, C/climb-bridge.png, C/field-scope-workaround.png, M/remaster/dipping-beds-before-after.jpg"}, "G3": {"s": "A full day cycle that changes the place: golden afternoon, blue moonlit night with stars, warm lamps pooling under Brasswick's walks, rain that wets the ground into reflections, a storm-lit Arc Field and furnace glow in Slagworks. Shadows seat props and the hero on the ground.", "w": "Midday on the big pale cliffs goes flat, and night in the open fields gets murky enough that enemies lose shape at about 15 m. Near rock and distant mountains sometimes share the same hard painted edges, and bright night fixtures can clip to a glaring solid shape in combat.", "e": "M/zone/brasswick-night-d.jpg, M/zone/brasswick-storm-d.jpg, M/zone/arc-field-storm-d.jpg, M/zone/slagworks-dusk-d.jpg, M/features/day-night-p.jpg, C/supply-resolution.png"}, "G4": {"s": "Many views are framed on purpose: named gate arches (East Gate, Pallet Docks), the road through the town gate onto the stacks, landmark towers, the freighter crossing the sky, the Gate Open cut to the dock cranes, and the layered view from the summit chest.", "w": "The zone is a bowl walled by cliffs, so many views end in a rock wall. The camera sits low and points into slopes on hills; the first fight's auto-turn framed the Blast Wall while the attacker slipped behind the frame; the summit-bell cut opened on the back of the LEDGE sign; first-person views at the range and shop fill with nearby geometry.", "e": "O/sheet-gatecrasher.jpg, O/sheet-band3.jpg, M/zone/east-gate-d.jpg, C/first-mite-tell.png, C/summit-bell.png, C/pim-workshop.png"}, "G5": {"s": "Each band reads by colour and shape: golden Crate Fields, grey-blue container docks, layered orange Plumb Heights with red hoodoos, black-and-orange Slagworks, Rivet Row's framed works, Arc Field's cyan storm and white insulators, and the lamp-lit west course park.", "w": "The same pale cliff walls, steel trusses and much the same ground run through every band, so at the edges two stretches can look related until the next landmark shows. Several eastern outposts repeat the same safe ground and compact supply footprint.", "e": "M/zone/crate-fields-d.jpg, M/zone/pallet-docks-d.jpg, M/zone/plumb-heights-d.jpg, M/zone/slagworks-d.jpg, M/zone/rivet-row-d.jpg, M/zone/arc-field-d.jpg, C/zone-survey.jpg, M/zone/outpost-berth-nine-d.jpg"}, "G6": {"s": "Hits have swing trails, sparks, crate debris and damage numbers; mite windups paint a red ground ring; elites throw hex shields and arc lightning; the supply drop's light beam is visible across the zone; death desaturates and slows time; rain, storm and wet reflections read.", "w": "Effects are busy rather than shaped: big crit numbers (\"852!\") cover the Titan's core, the red hit wash and action flash can take more room than a small target on portrait, and the supply crate simply vanishes when opened.", "e": "O/sheet-titan-a.jpg, O/sheet-fight2.jpg, O/25-supply-beam-far.png, O/sheet-death.jpg, O/27b-drop-opened.png, C/first-mite-tell.png, C/target-rush-hit.png, M/combat/elites/gatecrasher.jpg"}, "W1": {"s": "A short freighter flyover, the hero on the street, Odell ten metres off with a yellow \"!\", a \"Find work\" hint and a waypoint. First Day is clear and pays at once (level 2, scrip, kits); Codex accepted it, broke the five mites, turned it in, bought a bow and reached the range inside five minutes, and a careless attack-only bot in this merge took a level-1 save straight through East Gate into the first camps without a scratch worth noting (lowest HP 93 %).", "w": "Odell's dialogue takes about eight taps to reach Accept, and his nameplate and \"!\" float over a bench rather than his head. Walking into Crate Fields pulls a crowd: in this merge's idle check a level-1 hero who walked through the first camps without fighting had 13 to 21 robots aggroed and, standing still, was down in about 18 s, which is how Opus died in its first fight; the first encounter by the Blast Wall also frames the wall rather than the attacker.", "e": "O/sheet-intro.jpg, O/05-walk-odell.png, O/10-accepted.png, O/sheet-fight1.jpg, O/sheet-death.jpg, C/arrival.png, C/accept-first-day.png, C/first-mite-tell.png, C/level-2.png, C/../timing-notes.md, X/l1test.js, X/idletest.js"}, "W2": {"s": "Six level bands from 1 to 20 inside one compact territory, six outposts with signal posts, a training vault and two more dungeons, a three-court gauntlet, the Titan arena, a west park of eight courses, 38 quests and a 154-entry Tally Book. Between them the two reviewers fought in all six bands and played the west courses; none of it felt like filler.", "w": "Open lanes between some eastern camps are mostly traversal or another pull of roaming robots. Neither reviewer played the optional dungeons end to end, and the zone's own notes say two dungeons were never played through by a person.", "e": "O/24-panel-tally.png, O/18b-turnin.png, C/summit-cache.png, C/docks-first-entry.png, C/slag-approach.png, C/rivet-approach.png, C/arc-fight.png, C/gauntlet-play.png, R/NEXT.md"}, "W3": {"s": "A main thread runs from Odell's First Day through salvage, gear and the named Gatecrasher hunt to Brask's Cratefall hand-in and a real zone-complete card. Side quests each teach something (Mind Your Aim, Waste Not, The Grand Tour), and field jobs change the verb: Count the Holes is worked across three scope lookouts and pays before opening the burrow follow-up.", "w": "Most primary steps are still \"break N robots\" or \"go to\". The scope lookout sits on safe ground where the weapon swap it asks for is suppressed, and the follow-up's \"north gate\" contradicts Odell's south-gate order for the Gatecrasher.", "e": "O/08-quest-offer.png, O/sheet-complete.jpg, C/first-reward.png, C/gatecrasher-order.png, C/field-scope-three.png, C/field-turned-in.png, C/lid-on-it-offer.png"}, "W4": {"s": "Six robot families with distinct shapes (crate mite, pallet jack, plumb drone, welder, riveter, arc sentry), night-shift and announced rare variants (Lucky Lid, Rare Crate Mite), mixed packs (the Docks forklift, mite and drone) and 11 elites holding the band gates as soft gates. Later bands change the problem with elevation, flame, fire lanes and arc pressure.", "w": "The first few camps reuse the same small Mite silhouette and behaviour. The first elite gate barely gates: the Gatecrasher fell in 24 s at level 3 to the zone's bot with no deaths, and Codex beat it by hand at level 3. Later bands do test: entering Arc Field by a busy route stacks a named elite on several active camps, and Foreman Unit 7 took a careless level-18 bot to 10 % HP and six kits.", "e": "O/media-combat-1.jpg, O/sheet-gatecrasher.jpg, C/crate-rare.png, C/pallet-fight-l.png, C/plumb-fight-live.png, C/riveter-contact.png, C/arc-fight.png"}, "W5": {"s": "The Crate Titan is a real set piece, taken deliberately through a portal: a foundry hall, three named phases (Stacked, Unpacked, Core exposed), a planted fist to strike, a shield broken by overloading a lit pylon, an exposed-core window and adds, then a strongbox and the Brask hand-in. It is a true skill check: a competent bot killed it in 221 s with no deaths (lowest HP 30 %), while this merge's careless attack-only bot died five times in five minutes without moving it off 100 %, every killing blow on screen with a 1.4 to 2.2 s tell. Named elites carry their own mechanic (the Gatecrasher's brood shell, Foreman Unit 7's deadline).", "w": "Early named elites barely threaten: the Gatecrasher fell in 24 s at level 3 with no deaths, so the first set piece is over before it lands. At melee range in portrait the Titan fills the view, with the boss bar and big crit numbers over its core; the long damage stretches make the pylon and vent changes feel far apart.", "e": "O/sheet-titan-a.jpg, O/sheet-titan-b.jpg, C/gatecrasher-stagger.png, C/gatecrasher-victory.png, C/titan-assembly.png, C/titan-manual-exchange.png, C/titan-watch-p2-shield.png, M/combat/elites/gatecrasher.jpg, X/run-careless-titan/summary.txt"}, "W6": {"s": "Each activity has its own rule: camps with a \"camp cleared\" payoff, three rolling bounties, a break-count board job, a roaming rare, the guarded timed supply drop, the gauntlet's sealed multi-wave court (its first wave played), the vault, the Titan with Overtime and double-time reruns, and the Storm Hour beacons.", "w": "Bounties, board jobs and camps often pay for the same ordinary kills and blur together in the field. The later gauntlet courts, the vault and the long-form reruns were seen in media, not played.", "e": "O/sheet-fight2.jpg, O/sheet-drop.jpg, C/job-board-paid.png, C/supply-resolution.png, C/gauntlet-started.png, C/gauntlet-play.png, M/features/long-shift-wave-p.jpg"}, "W7": {"s": "The west park is playable at the same ambition as the east: a timed weapon-range target course, a Physics Yard with a ball chute and plate puzzle, a climb yard with ladders, two swaying rope bridges and a summit bell, a lakeside riding lap with rings and fences, the grapple course, the Rock lookout, hoverboard park, Movers Run and a zipline.", "w": "Finish is uneven: the Lock-up counter reads 4/3 without the gate opening, a missed turn on the Rock switchback drops you under the boards with no easy way back, and the grapple course still labels itself \"TEST COURSE\". Hoverboard, Movers Run and zipline were seen only in media.", "e": "C/target-rush-hit.png, C/lockup-crate-shove.png, C/summit-bell.png, C/rock-vista.png, C/riding-finish.png, O/sheet-grapple.jpg, M/features/hoverboard-p.jpg"}, "W8": {"s": "Leaving the road pays: the climb route ends in a hidden summit chest with scrip and materials, and the Tally Book lists 52 cogs, 9 vistas, 19 caches, 5 secrets, rares and trophies, each with a hint line, with \"?\" pins on the map and a cog exchange that turns finds into goods.", "w": "Much of the reward vocabulary is a collection entry, a payout or a chest. In plain wandering through the fields nothing turned up, so what exploring pays is clearer in the book than felt on the ground, and the Rock's intended ascent is hard to read once you lose the walkway.", "e": "C/summit-cache.png, C/tally-p.png, C/rock-boardwalk-rim.png, O/24-panel-tally.png, O/24-panel-map.png, M/features/cog-exchange-p.jpg"}, "W9": {"s": "Both 15-minute fresh runs had real ebb and flow: two to five set pieces (opening flyover, CRATEFALL drop, summit bell, riding lap, Gatecrasher with its Gate Open cut), an interaction every one to two minutes, and the timed route ended at the next band. The west route ran a notice about every 39 s, inside the target.", "w": "The camp-grinding route ran real notices only about every 55 s, under the 20 to 40 s target, with quiet stretches filled by tips and bounty toasts that are not notices; the west route bunched its events, with the Lock-up attempt and stable return leaving near-minute gaps.", "e": "W9 tables below, O/../w9-log.json, C/../timing-notes.md, C/../play-log.txt"}, "W10": {"s": "Roads run from named gates to outposts, signs and level labels sit on gates and map, the outpost mast makes a return to town immediate, the climb traversal crossed both bridges without a reset, and the zone's bot walked every leg asked of it without sticking.", "w": "The camera digs into slopes; a ride to Plumb Heights cost 85 HP from something unseen; shop fronts and loose approaches catch the player before an interact prompt shows; the Rock route is hard to rejoin from below the boards; the stable approach snagged the horse until a town return.", "e": "O/12-main-street.png, O/sheet-ride.jpg, C/town-street-touch.png, C/mast-arrival.png, C/climb-bridge.png, C/rock-vista.png, C/wren-return.png"}, "W11": {"s": "The CRATEFALL supply drop is a proper happening: a freighter crosses the sky, a headline, a light beam seen across the zone, a countdown in the tracker, \"Guarded, N left\", named adventurers arriving and a channelled pry. Seen from the west, it pulled a player back across the map to open it with 25 s left; drops also expired during other work, and it runs by day and night.", "w": "The end is muted (the crate just disappears), and a guard can wander 20 m outside the glow into another pack. A drop far away keeps its line in the tracker while the player is busy with an unrelated course.", "e": "O/25-supply-beam-far.png, O/sheet-drop.jpg, O/27b-drop-opened.png, C/supply-approach.png, C/guard-last-approach.png, C/supply-resolution.png, M/features/zone-event-p.jpg"}, "W12": {"s": "Everything hangs on crates: a loading screen where you stack falling crates, crate-bodied robots, crates falling from the sky as the zone event, and a fifteen-metre Titan assembled from crates, closed with \"Fifteen metres of crates, broken\". The foundry premise also carries the work orders, races and weighted machinery.", "w": "The yard's human side (Brasswick's people and their stories) is thinner than the crate spectacle, and work orders that are plain kill totals let the local characters fade for stretches; the connecting ramps between eastern camps have less voice than the west courses.", "e": "O/01-loading-p.png, O/sheet-titan-a.jpg, O/sheet-complete.jpg, C/physics-ball-run.png, C/titan-rising.png, C/supply-resolution.png"}, "M1": {"s": "Simulated adventurers chat about what is happening, turn up at the supply drop by name (Dace Morrow, Hollis Brae) and answer quick replies; Kestrel reacted to a level-up; residents and adventurers pass through the square; rares are called out; night shifts, storms and supply traffic run without you.", "w": "It is a convincing single-player fake: the chat replies become recognisable as authored, there is little free interaction, and the key NPCs at shops and safe posts mostly stand; no NPC routines were seen.", "e": "O/34-chat.png, M/features/adventurers-p.jpg, C/chat-p.png, C/town-street-touch.png, C/supply-resolution.png"}, "M2": {"s": "Kills, camp clears and bounties give visible XP; levels 1 to 3 came in about 10 minutes; bands are labelled on gates and map (\"Lv 1-3\", \"Lv 4-6\"), givers say their range, and quest offers mark work as \"needs level 2\". Night pursuit puts tougher variants in front of a level-3 player.", "w": "Con colours on nameplates were not seen. The curve leans on hand-ins and course purses more than kills: a 260 XP first hand-in and a 90 XP board claim dwarf 8 XP mite kills, and in this merge's bot check the riding lap alone took a level-1 player to 27 % of level 2.", "e": "O/24-panel-map.png, O/45-complete-1.png, C/first-mite-swing.png, C/level-2.png, C/tally-eligible.png, X/run-careless-fresh.log"}, "M3": {"s": "Brasswick has quest givers who talk (Odell, Brask and more), Voss's armoury with weapons, supplies and selling, Pim's workshop upgrades, Wren's stable, a contract board, a trophy wall and a fast-travel network; each job sits in its own named place. The eastern Tallyline post has its own clerk, vendor, board and mast and stays useful.", "w": "Talking takes many taps, and services behind a conversation need an extra menu choice. Finding the usable entrance to the workshop or stable took route corrections after the NPC label was visible, and outside dialogue the hub NPCs read as props.", "e": "O/21-voss-talk.png, O/22-shop-weapons.png, C/odell.png, C/voss-shop-p.png, C/pim-entrance.png, C/wren-actual.png, C/job-board.png, C/tallyline-safe.png"}, "M4": {"s": "Accept, track, waypoint, turn in, collect, buy, equip and sell all worked first time for both reviewers, including \"sell all salvage\" (scrip 200 to 256), the three-nest field job and the Cratefall hand-in. Chat has tabs, quick replies and emotes.", "w": "Friction stacks up: about eight taps to reach Accept, \"Quest accepted\" and \"LEVEL 2\" banners landing over Odell's face, the scope prompt asking for a swap the safe ground suppresses, the Gatecrasher gate-direction conflict, and quest-log objective bars that never show progress (5/5 draws at about 6 %). Chat replies give it only a small role in play.", "e": "O/09-accept.png, O/18b-turnin.png, O/23c-sold.png, O/34-chat.png, C/quests-p.png, C/field-turned-in.png, C/sell-stock.png, C/field-scope-workaround.png"}, "M5": {"s": "Salvage drops sell, scrip has sinks (level-locked weapons with power deltas, kits, bolts, Pim's forge, plate, cell and boot tiers, the cog exchange), rares tune your weapon, the board pays a specific job and the supply drop gave a weapon worth equipping.", "w": "The economy is flooded early: the first summit clear took 46 scrip to 1,136, and in this merge's bot check the riding lap paid a level-1 player 1,090 scrip in its first minute, so the opening shop prices lose all tension; by level 18 Opus held 13.8k scrip with nothing pressing to buy. Gear items are weapons only (armour is an upgrade tier, not loot), and the pack sits mostly empty.", "e": "O/22-shop-weapons.png, O/24-panel-bag.png, O/45-complete-1.png, C/summit-cache.png, C/tinker-purchase.png, C/voss-bought.png, X/run-careless-fresh.log"}, "M6": {"s": "Fight, collect, turn in, buy or tune, go harder works: the first job brought a level, purchases opened ranged play and a stronger loadout, and both 15-minute sessions ended on a payoff (Gatecrasher down and the gate opening with a camera cut to the docks).", "w": "\"Get stronger\" is thin: upgrades are weapons, perks and stat tiers with the same visible costume, and one big course purse buys a whole shopping trip, so power reads as numbers rather than earned steps. First-band hand-ins send the player back through the same crowded blocks.", "e": "O/sheet-gatecrasher.jpg, C/level-2.png, C/voss-bought.png, C/tinker-purchase.png, C/field-turned-in.png"}, "M7": {"s": "The fairness rules are built in and hold: the game lets one band-1 camp robot and at most two outdoor robots attack at once (bosses aside), and this merge measured never more than one attacker at level 1. Orange and red ground rings telegraph attacks, a red edge arc warns of off-screen hits, hits are crunchy with streak multipliers, and elites and the Titan each ask for a specific answer (sweep the brood, overload the pylon, strike the planted fist).", "w": "The first band has no bite for a player who fights back: a careless attack-only bot took 22 kills from level 1 to 3 for 9 HP of damage in total. It punishes hesitation instead: walking through the camps aggroes a dozen or more mites that queue up and kill a hero who stops in about 18 s, and walls, slopes and the auto-turn can hide the attacker while its warning shows. The early elites go down fast (the Gatecrasher in 24 s at level 3). Bite arrives late: at level 18 a careless bot burned 12 kits in Arc Field and against Foreman Unit 7, and could not touch the Titan; under-levelled band entries also hurt (Docks at level 3: 89 to 21 HP against three robots).", "e": "O/sheet-fight1.jpg, O/sheet-death.jpg, O/sheet-fight2.jpg, C/first-mite-tell.png, C/gatecrasher-stagger.png, C/pallet-fight-l.png, C/docks-first-entry.png, C/death-plumb.png, R/src/systems/mobs.ts (canAttack), X/run-careless-fresh/summary.txt, X/idletest.js, X/run-careless-titan/summary.txt"}, "M8": {"s": "Run, jump, dodge, wall climbs, ladder mantles and the grapple each have their own pace and respond well. Biscuit comes on a button, covers the zone quickly, and carried a full 12-ring, four-fence riding lap with acceleration and a meaningful jump timing.", "w": "The first fence stopped the horse until a deliberate jump, the stable return corner trapped the mount until a town return, and a ride to Plumb Heights lost 85 HP to something unseen. Mounted there is little feel of speed; hoverboard and zipline were not ridden.", "e": "C/climb-wall.png, C/climb-bridge.png, C/mounted-p.png, C/riding-finish.png, C/wren-return.png, O/38-horse-call.png, O/sheet-ride.jpg, O/sheet-grapple.jpg"}, "M9": {"s": "The camera rule (third person, first person while the bow is drawn) is met: the blade stays third person, and drawing the bow switches to first person with a crosshair and a ranged HUD, then back out on release. On desktop a released right-click kept ADS on until a second click turned it off, so right-click aim is a toggle.", "w": "The first-person bow view model is crude (a flat limb over a third of the screen, blob hands, no nocked arrow), aimed and unaimed reticles differ only slightly, the follow camera sits low into slopes, and getting back to melee from aim or on safe ground adds a stance step.", "e": "O/31-bow-draw.png, O/31b-bow-loose.png, C/bow-drawn-p.png, C/desktop-rmb-first.png, C/desktop-rmb-second.png, C/../layout.log"}, "M10": {"s": "Coverage only (the sound itself is unheard): all synthesised in Web Audio, no samples. Music has about 17 states (title, town, wild, night, combat, dungeon, gauntlet, boss, boss phase 3, storm, victory and one per band) with explore, combat and elite layers; about 220 SFX recipes across hero, robots, world and mechanics with a tell, counter and fail cue for every elite and boss mechanic; a tells bus that ducks music; ambience beds by band, weather and time; positional fountain, lake, camp and machine sources.", "w": "How it sounds (tone, hit weight, whether layers fight in a busy fight) is `?` until Jake listens; a samples-free synth bank is a risk for weight that coverage cannot show.", "e": "R/docs/AUDIO.md, R/src/core/audio/director.ts, R/src/core/audio/director-content.ts, R/src/core/audio/music.ts, R/src/core/audio/sfx-*.ts"}, "M11": {"s": "Day and night (night fell about 11 minutes in, with night-shift enemies), morning rain and storms with a Storm Hour event, supply drops appearing and expiring, and many reasons to return: course medals and records, the Tally Book, bounties, contracts, Overtime and double-time reruns, the Long Shift, and After Hours, which Brask opened on the completion save.", "w": "Weather mostly changes mood rather than play on the routes seen, and the return loops (Overtime, Long Shift) were seen in their UI and media, not played.", "e": "O/sheet-band3.jpg, C/night-mite.png, C/field-scope-workaround.png, C/after-hours-return.png, M/features/after-hours-*-p.jpg, M/features/weather-storm-p.jpg"}, "M12": {"s": "Yes, with reservations. Both reviewers would: the opening route, a real non-combat lap in the west, the supply drop, the Gatecrasher reveal and a Titan that asks you to learn it leave a good taste, and the zone-complete card with its stats is a proper ending.", "w": "The first band and the early elites ask nothing of a player who fights back, one course purse floods the economy, and gear never shows on the hero, which makes a second zone of the same loop less sure; close-camera failures and repeated small fights weaken the pull to replay the road.", "e": "O/sheet-complete.jpg, O/sheet-titan-b.jpg, C/riding-finish.png, C/gatecrasher-victory.png, C/zone-complete.png, C/../titan-retry.log, X/run-careless-titan/summary.txt"}, "A1": {"s": "Rook has layered blue armour, shoulder plates, a red cape and scarf, pouches, straps and worn boots, so the silhouette reads front and back; the equipped blade, spear or bow shows on the back and in the character panel.", "w": "The face is plain and doll-like up close and the hands less resolved than the body. Forge and plate tiers change stats but not the costume, so gear never shows.", "e": "O/sheet-ride.jpg, O/30-hud-2slots.png, C/climb-bridge.png, C/character-p.png, C/tinker-purchase.png"}, "A2": {"s": "Starts and stops show acceleration, turns read cleanly in third person, the cape and scarf trail a run, and the mantle onto the climb deck, the ladder ascent, the swaying-bridge run, the grapple pull and the horse mount are each distinct motions.", "w": "Against a blocked shop front Rook runs on the spot; a missed corner on the Rock stairs left an awkward pose under the decking; the grapple frame snapped the camera inside a beam. Feet on slopes were not measured.", "e": "C/climb-wall.png, C/climb-bridge.png, C/rock-vista.png, C/town-street-touch.png, O/sheet-grapple.jpg, O/05-walk-odell.png"}, "A3": {"s": "Swings carry trails and a short hit-stop; the sword heavy holds before contact and lands a visible stagger; enemies burst into crate debris; skills (whirlwind, arrow rain, meteor) have their own shapes; the bow draw and release are separate.", "w": "The first-person bow is crude (flat limb, blob hands, no arrow). In third person the hero's swing is small next to the effects, mite-scale contact hides behind Rook's body against a wall, and repeated break reactions do more work than bespoke deaths.", "e": "O/sheet-fight2.jpg, O/31-bow-draw.png, O/media-combat-1.jpg, C/first-mite-swing.png, C/bow-drawn-p.png, C/supply-guard-fight.png"}, "A4": {"s": "Every family has its own silhouette and story: a crate on legs, a tracked pallet jack with forks, a quadcopter drone, a masked welder, a riveter biped, a tesla sentry tripod; the Gatecrasher is a spiked hazard-striped crate with a drill, and the Titan a fifteen-metre stack of crates.", "w": "Surfaces share one plank-and-metal kit, so close up they read as a set; night crews differ from day ones mostly by colour and size; small targets hide in dense grass until a nameplate or leap shows.", "e": "O/media-combat-1.jpg, O/media-combat-3.jpg, C/pallet-fight-l.png, C/slag-fight.png, C/riveter-contact.png, M/zone/titan-arena-d.jpg"}, "A5": {"s": "Movement families read in play: the mite's gather and leap, the drone's hover and dive, the pallet jack's angular attack. Attacks wind up behind ground rings, the Gatecrasher's shell unpacks into brood with a recovery window, the Titan plants its fist and exposes its core, and deaths break apart.", "w": "Small mites skitter with little weight and get lost under nameplates and foliage; hit reactions are less distinct across families than attacks; in groups the tells overlap into one red mess.", "e": "M/combat/elites/gatecrasher.jpg, O/sheet-titan-a.jpg, C/first-mite-tell.png, C/pallet-fight-l.png, C/gatecrasher-stagger.png"}, "A6": {"s": "About forty residents, each recognisable by hat, hair, beard, glasses, age and colour; Odell's work kit, Tally's glasses and Voss's apron say their jobs.", "w": "Faces are rubbery and similar under the hats: in the close-up dialogue camera Odell has a lopsided smile, a black mouth and jagged holes at the rolled sleeve cuffs, and others show glassy eyes and planar cheeks and hands; fitted torso proportions flatten ordinary residents.", "e": "M/remaster/every-resident.jpg, O/07-odell-talk.png, O/21-voss-talk.png, C/odell.png, C/field-dialog-current.png"}, "A7": {"s": "Dialogue uses a close-up camera with idle weight, blinks and a greeting or speaking pose; residents idle and turn to the player, and passers-by move through the square.", "w": "No routines were seen, gestures in dialogue barely go past small head motion (Tally's smile and gaze hold over several lines), counter NPCs repeat the same small posture changes, and town does not react to the drop or the Titan's fall.", "e": "O/07-odell-talk.png, O/12-main-street.png, C/odell-return.png, C/tally-offer-card.png, M/remaster/attending-face-before-after.jpg"}, "A8": {"s": "Biscuit has a recognisable head, saddle and tack, an articulated gallop, and landing motion over fences; the riding lap showed acceleration, cornering and jump recovery. The freighter drone and the brood larvae fill sky and ground.", "w": "The horse is plainer than the robots and has little life standing; at a blocked fence its motion reduces to pushing in place, and it is awkward to turn near tight return geometry.", "e": "C/mounted-p.png, C/riding-jump.png, C/riding-finish.png, O/38-horse-call.png, O/sheet-ride.jpg, M/features/horse-p.jpg"}, "U1": {"s": "A live view over Brasswick's clocktower and stepped roofs, the CRATEFALL / HIGHLAND FOUNDRY lockup, and one clear \"Enter Brasswick\" button with \"Yardmaster Odell waits in the square\"; settings and view choice sit below without muddying it.", "w": "The view toggle says \"click to switch\" on the touch build, the dark striated cliff behind the logo is the weakest part of the shot, and the footer leaves little room around the secondary controls; it sets the place better than what you will do there.", "e": "O/02-title-p.png, C/title.png, M/golden/now/01-title-screen-p.jpg"}, "U2": {"s": "Worth watching: a crate-stacking mini-game, zone lore, rotating practical tips, a landmark from the opening behind it, and per-part progress (engine, cast and robots, surfaces, building the zone).", "w": "The parts list with sizes and file counts is a developer's view that takes the lower third, and under the dark mask the crate toy is small and its edges hard to see; at about 4 s locally it barely shows.", "e": "O/01-loading-p.png, C/loading.png, M/features/loading-p.jpg"}, "U3": {"s": "Exploring, the portrait HUD is small: tracker top left, minimap top right, a waypoint and the thumb cluster; HP is hidden until a fight brings the target, health and break state; context swaps the action (GRAPPLE, mount); chat collapses to a badge.", "w": "In fights cooldown chips scatter numbers between the stick and the cluster; tips, bounty toasts, loot lines and headlines stack; the tracked quest, a far-off Cratefall countdown and a course timer coexist as separate lines; an event banner drew over the Character panel header.", "e": "O/sheet-fight2.jpg, O/sheet-titan-a.jpg, O/sheet-panels.jpg, C/town-street-touch.png, C/lockup-crate-shove.png, C/supply-resolution.png"}, "U4": {"s": "Measured in emulation only (pilot anchor): portrait keeps a stick bottom left and one large primary bottom right (76 px at 402x874) with six round buttons at 44 to 50 px (dodge, two skills, jump, camera, more), chat icon bottom left, a potion joining at the boss. Landscape (874x402) moves the minimap top left and HP bottom centre, with a 72 px primary (about 18 % of height) and five buttons at 44 to 50 px.", "w": "Overlaps seen: the waypoint label over the tracker in landscape, cooldown chips in the play area, and the boss bar and crit numbers mid-screen in portrait. A driver-made equip click shifted the clipped UI container up 74 px until reset (not shown with real thumbs). Touch feel and safe areas need a real phone.", "e": "O/sheet-landscape.jpg, O/30-hud-2slots.png, C/pallet-fight-l.png, C/boss-hud-p.png, C/map-l.png, C/../layout.log"}, "U5": {"s": "A real MMO HUD: hotbar with keybinds (LMB, Q, R, T, C, H, U), HP, energy and XP bars, a chat window with tabs, the tracker on the right, a minimap with clock and a micro-menu bottom right, reading like GW2; the ranged stance and ADS indicator stay up during the right-click toggle with the middle kept clear.", "w": "Hotbar icons and chat labels are small and dark against textured quarry scenes, chat sits open over the bottom left by default, and a busy wave asks the eye to visit several screen edges.", "e": "O/36-desk-explore.png, O/36b-desk-fight.png, C/desktop-bow-ready.png, C/combat-d.png, M/zone/titan-arena-d.jpg"}, "U6": {"s": "Round, north-marked and readable at a glance, with roads, walls, gates, quest pins, enemy dots and the player arrow, plus a clock on desktop; it sits in the corner without taking the fight centre.", "w": "Small in portrait; a dense outpost packs player, pins and enemy dots into a few pixels; it does not explain vertical routes like the Rock stairs; the \"N m via X Gate\" waypoint carries more of the guidance than the minimap does.", "e": "O/sheet-fight2.jpg, O/36-desk-explore.png, C/town-street-touch.png, C/tallyline-safe.png, C/rock-vista.png"}, "U7": {"s": "A clear painted map with band names and level ranges, pins, a legend, zoom, signal posts with a travel drawer, and \"?\" for unknown places; both reviewers planned routes from it and confirmed a mast jump. Single-zone room, so capped at 8.", "w": "Labels and pins stack over the Brasswick plaza, the default crop takes work to match to the zone's scale, and ledges and underground entrances get less local shape than the roads.", "e": "O/24-panel-map.png, C/map-p.png, C/mast-travel.png, M/zone/map-d.jpg, M/features/fast-travel-p.jpg"}, "U8": {"s": "Character has an illustrated hero, overview stats, explicit weapon and skill slots, perks and records; the pack splits items and gear with salvage counts, and inspect compares a found bow against what you hold.", "w": "Gear is weapons only, so the pack is mostly empty slots; full-height portrait sheets need scrolling to reach lower item actions; moving between seller, pack and loadout repeats information; a world-event banner overlapped the Character header.", "e": "O/24-panel-bag.png, O/24-panel-char.png, O/29b-bow-compare.png, O/sheet-panels.jpg, C/character-p.png, C/bag-p.png"}, "U9": {"s": "The tracker always names the next step and the giver, with a via-gate routing hint around the wall, and the log has active, open and done tabs with track, map and abandon.", "w": "Guidance errors: the waypoint over the tracker in landscape, the scope prompt asking for an input its own safe-ground lookout suppresses, conflicting north and south gate directions for the Gatecrasher, and every quest-log objective bar pinned near empty: the checkbox rule `.pn-objs i { width: 19px }` (R/src/ui/panels.css:188) also sizes the bar's fill, so 5/5 draws at about 6 % and 2/6 at about 2 %.", "e": "O/18b-turnin.png, O/11-quests-tracked.png, O/sheet-landscape.jpg, C/quests-p.png, C/field-scope-workaround.png, C/gatecrasher-order.png, C/lid-on-it-offer.png, R/src/ui/panels.css"}, "U10": {"s": "Chat is an icon with a count badge on the phone, opening to channels with quick replies and emotes; the shop sells fast (sell one, sell all, sell all salvage), the weapons tab shows power deltas and level locks, and buying a kit or bow completed through the visible controls.", "w": "Weapon icons are tiny and dark and padlocks crowd the list; the chat drawer takes much of portrait height and mixes system and social traffic by default; gear takes a buy, an equip and a close before you can try it.", "e": "O/34-chat.png, O/22-shop-weapons.png, O/23-shop-sell.png, C/chat-p.png, C/sell-stock.png, C/voss-bought.png"}, "U11": {"s": "Each tip (Getting around, Fighting, Skills, Night shift, Two weapons, Ranged weapons) appeared once, near the action that needed it, in player terms; the plain play URL shows no developer drawer or perf chrome.", "w": "There are many hints in the first 15 minutes, the scope instruction can stay live beside other alerts, the Lock-up gauge misleads, and the grapple course still calls itself \"TEST COURSE\".", "e": "O/../w9-log.json (tips t 10 to 803), O/sheet-grapple.jpg, C/first-control.png, C/bow-hip-p.png, C/lockup-crate-shove.png"}, "P1": {"s": "No grey boxes, grid floors or stand-ins in anything played or in the media: rooms, courses, roads, the riding track and the arena all have finished materials and purpose-built dressing.", "w": "A \"TEST COURSE\" label on the grapple course and a dark ornate slab lying in the plaza at spawn read as leftovers, and the big dark Slagworks floor and the wide hoverboard slab have little break-up at character height.", "e": "O/sheet-grapple.jpg, O/05-walk-odell.png, C/zone-survey.jpg, C/slag-approach.png, M/zone/west-hover-park-d.jpg"}, "P2": {"s": "One style everywhere, with the foundry materials recurring at the right scales in town, camps and machines; the remaster cleaned up faces, cliffs and haze.", "w": "Things a finished game would not ship: Odell's sleeve holes and lopsided mouth, his nameplate and \"!\" floating over a bench rather than his head, clay hoodoos, repeating cliff strata and joins, the crude first-person bow, and first-person views that press coarse textures against the lens.", "e": "O/07-odell-talk.png, O/05-walk-odell.png, O/31-bow-draw.png, C/field-dialog-current.png, C/pim-workshop.png, M/remaster/brask-before-after.jpg"}, "P3": {"s": "Town, gates and arena hold up from many angles; an orbit of the Physics Yard and the elevated walk showed dressed undersides, working hardware and landmark silhouettes all round.", "w": "The bounding cliffs repeat one texture over long walls, open ground between dressed spots is thin, the camera on slopes shows the terrain's weakest detail, the pocket under the Rock walkway is rough, and the summit-bell cut found the back of a sign.", "e": "O/40-band3-1.png, O/16-field-from-gate.png, M/zone/outpost-*-d.jpg, C/physics-lockup.png, C/rock-vista.png, C/summit-bell.png"}, "P4": {"s": "Collisions held through long sessions; debris flies and settles; the Physics Yard ball reached its cradle, crates moved under pushing, the grapple pull landed where aimed, and both climb bridges and the horse jumps carried the player.", "w": "A missed Rock corner pinned the avatar between planks and rock, the stable approach snagged the mount, the grapple camera clipped into a beam, a ride lost 85 HP to an unseen cause, and first-person views can put a wall across nearly the whole frame.", "e": "O/sheet-ride.jpg, O/sheet-grapple.jpg, C/physics-ball-run.png, C/lockup-crate-shove.png, C/rock-vista.png, C/wren-return.png"}, "P5": {"s": "No page errors across long sessions with deaths, night, supply drops, checkpoint loads, landscape and desktop reflows, mast travel, the Titan and the hand-in; no fall through the world, and this merge's bot run was clean too.", "w": "Two near soft locks needed the town return to recover (below the Rock boardwalk, and the mount stuck at the stable corner). The zone's own QA lists earlier stalls (vault wave floor, a dock pocket) marked fixed but not re-checked. One Codex Titan session ended when its server and browser died on the shared host, not attributed to the game.", "e": "agent-browser errors (Opus) empty, C/../errors.log, C/death-plumb.png, C/restart-plumb.png, C/wren-return.png, R/docs/AAA-PLAN.md"}, "P6": {"s": "Emulated on a shared host, so `?`. The overlay read 60 fps (16.7 ms, p95 16.7 ms) at q=medium through town, fields, the drop and the Titan, with 60 to 280 draw calls and 0.5 to 1.3 M triangles; the static world bakes to 3.0 M triangles, 526 meshes. Reported JS heap 554 MB in the west and 1.45 GB in the Titan sample.", "w": "No real phone was used (the zone's own notes say so too), so steady-state phone performance, memory pressure (1.45 GB heap is a phone risk) and worst-case hitches are unknown.", "e": "O/37-perf-town.png, C/../perf.log, R/NEXT.md"}, "P7": {"s": "All three parts seen. Fresh saves played by hand to level 3, the Gatecrasher and the Docks; death returns you to Brasswick or the last lit outpost at full health with nothing lost; the Titan from the zone's own checkpoint (boosted: level 18 and 20) died in about 4 to 5 minutes of bot play and the Brask hand-in showed a Zone Complete card with time, level, kills, elites, medals, drops, Tally % and times down.", "w": "No unbroken fresh run to the Titan was seen; the zone's own full-run record is boosted x10 and at an older SHA (4060d00), and the completion card's totals include checkpoint-seeded progress.", "e": "O/sheet-death.jpg, O/sheet-complete.jpg, C/death-plumb.png, C/restart-plumb.png, C/titan-killed.png, C/zone-complete.png, R/docs/AAA-PLAN.md"}}, "verdict": "Cratefall is a fun MMO zone that just reaches the bottom of the solid AA band, at 7.0 overall. It has its own identity (crates from the sky, crate robots, a crate Titan), a public event that works, a playable peaceful west, a proper boss and an ending card, and the systems under it (quests, shops, map, chat, day and night, return loops) all work without errors. What stops it is bite and finish: the first band costs nothing if you fight and kills you if you hesitate, the early elites rarely threaten (only Arc Field and the Titan really test you), one course purse floods the economy, quest guidance and the west courses carry small bugs, and close-ups (the first-person bow, Odell's face) show seams the wide shots hide.", "top_strengths": ["One idea carried all the way: crates fall from the sky as the zone event, the robots are built from crates, the boss is a fifteen-metre stack of them and the loading screen is a crate-stacking game.", "The CRATEFALL supply drop: a freighter, a beam seen across the zone, a countdown, guards, named adventurers and a pry channel; a real public event that pulls you across the map, by day and night, and can expire.", "A peaceful west as ambitious as the east: a climb with working rope bridges, a summit bell and a hidden chest, a scored riding lap, a timed range and a physics puzzle yard.", "The Crate Titan and the elite gates: three named phases, a planted fist, pylon shields and an exposed core in a fine foundry hall, ending in a Brask hand-in and a zone-complete card; each band gate held by a named elite with its own mechanic.", "Depth and systems that work: six bands, 38 quests, a 154-entry Tally Book, a hub with distinct services, fast travel, day and night, weather and return loops; accept, track, turn in, buy and sell all worked first time with no page errors."], "top_gaps": ["Give the first band bite without traps (M7, W1, W4): fights you take on cost almost nothing (22 kills, 9 HP for a careless bot), yet walking through aggroes a dozen or more mites that kill a hesitating player in about 18 s. Shorten aggro chains, and make camps and the first elite a real test.", "Make the early elites threaten (M7, W4, W5): the Gatecrasher fell in 24 s at level 3 and the first gates hardly gate; the top end already bites (a careless level-18 bot could not touch the Titan), so pull some of that into bands 1 to 3.", "Rebalance the early economy (M5, M6): one course purse (1,090 scrip on the riding lap at level 1, 1,090 on the summit) buys a whole shopping trip, and 13.8k scrip sat unspent at level 18. Make upgrades earned in steps, and add gear that shows on the hero.", "Fix guidance and quest feedback (U9, W3, M4): the scope lookout suppresses the swap it asks for, north and south gate directions conflict for the Gatecrasher, quest-log progress bars read far below their counts, and the waypoint overlaps the tracker in landscape.", "Readable combat framing in portrait (M7, G4): the auto-turn can frame a wall while the attacker is off to the side, and the Titan fills the view at melee range with boss bar and crit numbers mid-screen.", "Finish the west courses (W7, W10, P4): the Lock-up counter reads 4/3 without opening, the Rock switchback drops you under the boards with no way back up, the stable corner traps the horse, and the grapple course is labelled \"TEST COURSE\".", "Cut dialogue cost (W1, M4, U10): about eight taps to Accept, with banners over the speaker's face; allow skip-to-choice.", "Land the supply-drop payoff (W11, G6): the crate just vanishes; burst it open, and keep a far-off drop from crowding the tracker during another activity.", "First-person bow and close-ups (M9, A3, A6, P2): a flat limb over a third of the screen with blob hands and no arrow; Odell's sleeve holes and lopsided mouth in the dialogue camera.", "Give town life (A7, M1): no NPC routines or reactions to the drop or the Titan's fall; residents mostly stand."], "fix_first": ["Lock-up puzzle counter reaches 4/3 without the gate opening (C/lockup-crate-shove.png).", "Count the Holes scope lookout sits on safe ground, where the sword-to-bow swap it needs is suppressed (C/field-scope-workaround.png).", "The burrow follow-up says \"north gate\" while Odell and the map send the player to the south Docks gate for the Gatecrasher (C/gatecrasher-order.png, C/lid-on-it-offer.png).", "Quest-log objective bars never show progress: `.pn-objs i { width: 19px }` (`R/src/ui/panels.css:188`, meant for the checkbox) also sizes the `.pn-bar` fill, so 5/5 draws at about 6 % and 2/6 at about 2 % (O/18b-turnin.png, C/quests-p.png).", "Odell's nameplate and \"!\" float over a bench, not his head (O/05-walk-odell.png).", "World-event banner draws over the Character panel header (O/sheet-panels.jpg).", "Falling under the Rock boardwalk and the horse at the stable corner both need a town return to recover (C/rock-vista.png, C/wren-return.png).", "Unexplained 85 HP loss while riding to Plumb Heights (O/sheet-ride.jpg)."]}
```
