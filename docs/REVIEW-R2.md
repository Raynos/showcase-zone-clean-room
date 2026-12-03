# Zone review, round 2: Cratefall

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-02 at commit
`5b8326f`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Round 1 is `REVIEW-R1.md`. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R2.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its `docs/media/`.

## How it was played

**Opus.** Production build (`vite build` + `vite preview` on 5230),
402x874 portrait, 874x402 landscape, 1440x900 desktop. A fresh save
from the title by hand through the virtual stick, buttons and menus for
about 17 minutes of save clock (to level 2), steering with small in-page
helpers and the zone's bot library for walking and fights, every goal
chosen by hand. Later bands from the zone's own checkpoints
(`tools/bot/checkpoints.js`: `l4-docks`, `vault`, `gauntlet`, `titan`),
then played through the stick and buttons after a reload without `?dev`;
one teleport after the Titan to reach Brask for the turn-in.

**Codex.** Production build on 5231. A fresh, unboosted portrait run
with the game's touch layout, timed by the game clock with the loop
paused for tool work: 900 active seconds by hand, then the first two
bands and Gatecrasher on that save (Gatecrasher by hand at L3).
Bands 3-6 from the shipped DEV menu in a separate `?boost=2` slot,
fought with ordinary damage; the gauntlet (two waves) and the Titan
from the archived checkpoint harness. The Titan's opening by hand, the
later phases and the hand-in by the zone's combat bot.

**Merge.** An archive of `5b8326f` served on 5232, session
`zr-cratefall-r2-merge`, 402x874 portrait. The zone's `gauntlet`
checkpoint, god mode on (to reach the door, not to judge combat),
waves 1-4 fought by the zone's bot `fight()`, then the court II to III
door walked by setting the bot's stick direction only (no pathing):
once on the waypoint's straight line, once through the door mouth.

## Scores at a glance

Op = opus draft, Cx = codex draft, Mg = merged.

| Id  | Op | Cx | Mg | Id  | Op | Cx | Mg | Id  | Op | Cx | Mg |
|-----|---:|---:|---:|-----|---:|---:|---:|-----|---:|---:|---:|
| G1  |  7 |  8 |  7 | M2  |  7 |  7 |  7 | U1  |  8 |  8 |  8 |
| G2  |  6 |  8 |  7 | M3  |  8 |  8 |  8 | U2  |  8 |  8 |  8 |
| G3  |  7 |  8 |  8 | M4  |  8 |  8 |  8 | U3  |  6 |  6 |  6 |
| G4  |  5 |  7 |  6 | M5  |  7 |  7 |  7 | U4  |  ? |  ? |  ? |
| G5  |  7 |  8 |  8 | M6  |  7 |  7 |  7 | U5  |  8 |  8 |  8 |
| G6  |  7 |  8 |  7 | M7  |  7 |  8 |  8 | U6  |  7 |  7 |  7 |
| W1  |  7 |  8 |  7 | M8  |  7 |  8 |  8 | U7  |  7 |  8 |  7 |
| W2  |  8 |  8 |  8 | M9  |  7 |  6 |  6 | U8  |  8 |  7 |  8 |
| W3  |  7 |  8 |  8 | M10 |  7 |  8 |  8 | U9  |  7 |  8 |  7 |
| W4  |  7 |  8 |  8 | M11 |  8 |  8 |  8 | U10 |  8 |  8 |  8 |
| W5  |  8 |  8 |  8 | M12 |  7 |  8 |  7 | U11 |  7 |  7 |  7 |
| W6  |  8 |  7 |  8 | A1  |  7 |  8 |  8 | P1  |  7 |  8 |  7 |
| W7  |  7 |  8 |  8 | A2  |  6 |  7 |  6 | P2  |  6 |  8 |  6 |
| W8  |  6 |  8 |  8 | A3  |  7 |  8 |  8 | P3  |  6 |  7 |  6 |
| W9  |  7 |  7 |  7 | A4  |  8 |  8 |  8 | P4  |  5 |  7 |  6 |
| W10 |  5 |  6 |  5 | A5  |  7 |  8 |  8 | P5  |  6 |  8 |  7 |
| W11 |  8 |  7 |  8 | A6  |  5 |  7 |  5 | P6  |  ? |  ? |  ? |
| W12 |  8 |  8 |  8 | A7  |  6 |  7 |  6 | P7  |  6 |  7 |  6 |
| M1  |  8 |  7 |  8 | A8  |  6 |  8 |  6 |     |    |    |    |

## Category and overall scores

| Category                         | Score | `?` | Opus | Codex |
|----------------------------------|------:|----:|-----:|------:|
| G Graphics                       |  7.17 |   0 | 6.50 |  7.83 |
| W Good zone, content, world      |  7.58 |   0 | 7.17 |  7.58 |
| M Good and fun MMO               |  7.50 |   0 | 7.33 |  7.50 |
| A Well animated, well detailed   |  6.88 |   0 | 6.50 |  7.62 |
| U UI and HUD                     |  7.40 |   1 | 7.40 |  7.50 |
| P Polished, no slop              |  6.33 |   1 | 6.00 |  7.50 |
| **Overall**                      |  7.14 |   2 | 6.82 |  7.59 |

Category scores average the measured criteria; the overall score
averages the six categories at equal weight.

## G: Graphics

**G1 Look and feel: 7** (opus 7, codex 8).
Strength: The first live frame is a real wow: the title renders the
brass armillary fountain and bell tower over a timber-and-stone square
with a clean serif wordmark, and the flyover sweeps the smokestacks with
drones carrying crates. Highland stone, machined brass, orange cloth and
cyan energy give the town and the machines one coherent identity of
stone town, iron derricks, cranes and robots made of crates.
Weakness: Style drifts at the edges: the loading screen's painted
background reads like AI concept art, NPC faces are photo textures on
low-poly bodies, the distant skyline is a flat painted card, and pixel
block lettering ('BRASSWICK', 'THE ROCK') draws the eye more than the
surfaces it sits on. Away from the framed approaches some grass valleys
and concrete courses look plain, and the spec's warm orange-and-grey
workshop palette is now mostly grey stone and blue night.
Evidence: O:01-loading-p.png, O:02-loading-a.png, O:04-intro-sheet.jpg,
O:03-enter-p.png, C:brasswick-spawn.png, C:north-return.png,
C:rock-hairpin.png, C:media-places.jpg,
media/zone/skyline-from-town-d.jpg

**G2 Detail of the zone: 7** (opus 6, codex 8).
Strength: Brasswick is dense: half-timbered houses, banners, hanging
shop signs, lamps, market stalls, barrels, leaf litter, the clock's
bracket, water outlets, inlaid traces, drains, chipped paving and
planted joints round the fountain. The bands and courses carry their own
kit (Berth Nine containers and cranes, slag ladles, Rivet Row gantries,
arc coils, the range and lock-up apparatus with rails, housings, lamps
and signage).
Weakness: Density falls off away from town: the Training Vault tiles the
same stone-wall room with pixel-font words painted on the walls, the
hoverboard park is a bare concrete pad, the Slagworks floor reads as an
open dirt plain, and stretches between western courses are thinly
dressed. Timber siding and rock textures repeat at close range.
Evidence: O:06-odell.png, O:10-after-accept.png, O:46-vault-portal.png,
O:sheet-vault1.jpg, C:brasswick-spawn.png, C:range-night.png,
C:physics-lockup.png, C:climb-trail.png, C:media-places.jpg,
media/zone/slagworks-p.jpg, media/features/hoverboard-p.jpg

**G3 Light and image: 8** (opus 7, codex 8).
Strength: A day cycle that turns to a starry night, wet reflections and
a visible sheen on cobbles and roofs in rain, lamp pools on a blue
night, bloom and god rays, and warm shafts through the Titan hall's
clerestory. The opening tower and awnings cast directional shadows onto
the paving, shadows ground the hero and props, and dawn gives the Rock a
different mood in the same run.
Weakness: Night goes very blue-dark and flat in the western courses (the
physics yard and riding course read as one blue tone) and costs
mid-distance readability round the climbs and fences. Daytime far
terrain and some mountains are hazed, washed and flat beyond the nearer
material and shadow work.
Evidence: O:sheet-torange.jpg, O:sheet-physics2.jpg, O:sheet-ride2.jpg,
O:39-land-town.png, O:sheet-titan-intro.jpg, C:brasswick-spawn.png,
C:range-gate.png, C:rock-approach.png, C:riding-shed-rain.png,
C:titan-assembled.png

**G4 Composition: 6** (opus 5, codex 7).
Strength: Authored views are framed well: clock tower, mountain and
orrery layer from the opening camera, the intro flyover and the Titan
assembly cut are composed, and the east-gate and northern roads and rope
bridges lead the eye on. Big Pallet stands in front of the Plumb Heights
gate sign, and the town silhouette still reads from outside its gate.
Weakness: The free camera often frames walls: both reviewers hit it,
against the armoury, a shipping container, a tree at the Rock, a
gauntlet pillar, the Rock sign and boardwalk underside, and the
Gatecrasher's gate wall. Dialogue shots are blocked by the hero's own
weapon or shoulder (Odell, Brask), the 15 m Titan is framed at belly
height on a phone, and the skyline is a flat painted backdrop.
Evidence: O:07-talk-odell.png, O:65-complete-1.png,
O:44-bigpallet-approach.png, O:sheet-rock-orbit.jpg, O:sheet-titan1.jpg,
C:brasswick-spawn.png, C:north-return.png, C:climb-bridge.png,
C:rock-hairpin.png, C:riding-shed-rain.png

**G5 Biomes look distinct: 8** (opus 7, codex 8).
Strength: Each band reads at a glance by shape, colour and light: Crate
Fields' golden grass and derricks, Pallet Docks' freight yard of
containers and cranes, Plumb Heights' red-orange quarry with surveying
gantries, the Slagworks' hot industrial cut and grey ladles, Rivet Row's
building-scale gantries and the Arc Field's cold cyan coils in storm.
The western courses each have a sign and a shape.
Weakness: The Slagworks and Arc Field share the same grey rock walls,
and secondary terrain and prop materials repeat between approaches. From
some enclosed service roads you have to reach the main landmark before
the band is unmistakable, and the western courses at night all collapse
into one blue.
Evidence: media/zone/plumb-heights-p.jpg, media/zone/rivet-row-p.jpg,
media/zone/slagworks-p.jpg, media/zone/arc-field-storm-p.jpg,
O:sheet-elite1.jpg, C:band-2-docks.png, C:band-3-approach.png,
C:band-4-line.png, C:band-5-approach.png, C:band-6-line.png,
C:media-places.jpg

**G6 Effects: 7** (opus 7, codex 8).
Strength: Swing arcs and weapon trails, hit sparks, crit numbers, BROKEN
and DODGED tags, Mite landing rings and ram telegraphs, the Warden's
laser and red zones, the bow's release, bell sparks and the summit ring
all read at walking distance. Rain splashes, roll dust, the riding rings
and the fountain's water arcs and ripples finish the world effects.
Weakness: The effects lean on flat HUD-like decals (rings, arcs) and
broad glows and gold flashes more than particles with volume, and
several combat and activity beats reuse the same bright rings. Hit
flashes are small for robots this size, and in a packed portrait frame
the overlays compete with the machine or ground the player needs to
read.
Evidence: O:19-fight-4.png, O:sheet-elite1.jpg, O:sheet-warden.jpg,
O:sheet-warden3.jpg, O:sheet-titan2.jpg, C:brasswick-spawn.png,
C:riding-shed-rain.png, C:mite-fight.png, C:climb-bell.png,
C:bow-draw-touch.png

## W: Good zone, good content, good world

**W1 First five minutes: 7** (opus 7, codex 8).
Strength: Title, a short skippable flyover, a one-line move hint and a
waypoint to Odell's yellow '!' 33 m away hand off to a playable square
with an orrery and a working street. His first job names the gate, the
target and the ring to dodge, and five Crate Mites are waiting just
outside the east gate.
Weakness: The title says 'Meet Yardmaster Odell at the east gate' but he
stands past the fountain in the square. The first load shows a lot
before the start button, and two Mites jump you the moment you clear the
gate, so the first fight starts before you have looked at the band; the
gate ambush killed one reviewer at level 1.
Evidence: O:01-loading-p.png, O:04-intro-sheet.jpg, O:07-talk-odell.png,
O:sheet-tmp.jpg, O:sheet-fight1.jpg, C:brasswick-spawn.png, C:odell.png,
C:accept.png, C:crate-fields-entry.png

**W2 Zone depth: 8** (opus 8, codex 8).
Strength: Six bands L1-18, each with an outpost and a gate elite; a west
of distinct trips (range, physics yard, climb course, lake lap, Movers
Run, board park, grapple, the Rock); a four-chamber vault, a five-wave
gauntlet and the Titan's underground arena. 36 quests, a 155-entry Tally
Book (52 cogs, 9 vistas, 19 caches, 5 secrets) and after-hours content
fill the 500 m map with varied objectives and scale changes.
Weakness: Some courses are thin set pieces (the hoverboard park is a
concrete pad), and the repeatable east leans on the same camp-and-bounty
shape, reconnecting at the next signal post. On foot, much of the ground
between western courses is the return leg from the last one.
Evidence: O:13-map-out-p.png, O:11-questlog-p.png, O:sheet-panels.jpg,
O:41-board-p.png, C:w9-ledger.md, C:map-legend.png, C:band-2-docks.png,
C:band-4-line.png, C:band-6-line.png, C:play-log.md

**W3 Zone quests: 8** (opus 7, codex 8).
Strength: A main chain of about twenty quests from 'First Day on the
Yard' to 'Cratefall' across three givers by tier, with reasons in their
voice ('put them back in their boxes'). First Day, Mind Your Aim and
Waste Not each send you somewhere different before Odell points you at
the Gatecrasher; the Grand Tour makes the peaceful courses a parallel
route, and bows, titles and the elite gate make the payoffs concrete.
Weakness: Some steps are chores: 'Waste Not' was complete the moment it
was taken (the salvage was already in the pack) and 'Find the Weapon
Range' is a walk. Early hand-ins route back through the same portrait
conversation with a tap per line, and the long bounty progress bars are
more functional than authored.
Evidence: O:09-accept.png, O:21-turnin.png, O:11-questlog-p.png,
C:accept.png, C:first-day-reward.png, C:gatecrasher-quest.png,
C:contract-board-live.png, C:w9-ledger.md

**W4 Zone enemies: 8** (opus 7, codex 8).
Strength: A distinct robot per band (mite, pallet jack, plumb drone,
welder, riveter, arc sentry), mixed camps that change roles (a night
Pallet Jack with a Drone and Mite; Plumb shots over a Welder group),
rares (Rare Plumb Drone, Rare Arc Sentry with a Staticline mechanic),
night variants and named elites. Played by hand, Gatecrasher's brood
immunity was a real rule, took a fresh L3 Rook to 9 HP and opened a real
gate.
Weakness: Elites as soft gates are soft for strong play: the L6 Big
Pallet fell to a level-4 checkpoint kit under the zone's competent bot
without taking damage (34 kills, 53 damage taken in that band). Mite
packs carry the early bands, and crate-shaped variants at first differ
more by plates and thresholds than by silhouette.
Evidence: O:42-docks-2.png, O:sheet-bp.jpg, O:sheet-riveter.jpg,
O:sheet-gaunt1.jpg, C:crate-fields-entry.png, C:band-2-outcome.json,
C:band-3-line.json, C:band-5-fight.png, C:band-6-fight.png,
C:gatecrasher.webm

**W5 Special bosses: 8** (opus 8, codex 8).
Strength: The Vault Warden is a set piece: a named intro card, three
phases, drone adds and a phase-3 'strike the lamps in order' puzzle. The
Crate Titan has its own lift and hall, assembles itself from crates in a
cutscene, and fights in three phases (fist planted, a shield that turns
the fight into a pylon run, the exposed core and Meteor Drive) with mite
adds; Gatecrasher has a marked gate and a brood rule. All sit behind
portals or gates; none is met by accident.
Weakness: The Titan is hard to read at phone size: the camera holds on
its legs and torso, its arms and the giant silhouette go off-frame, the
floor tell is hard to read while the camera tracks the upper body, and
its first health interval is long. Gatecrasher's camera is squeezed by
the wall when it drifts back into the gate.
Evidence: O:sheet-climb.jpg, O:sheet-warden.jpg, O:sheet-warden3.jpg,
O:sheet-titan-intro.jpg, O:sheet-titan1.jpg, O:sheet-titan2.jpg,
C:gatecrasher.webm, C:titan-intro.png, C:titan-manual.webm,
C:titan-pylon.png, C:titan-watch.ndjson

**W6 Combat activities: 8** (opus 8, codex 7).
Strength: A contract board with three rotating bounties (kill counts,
timed camp clears, streaks), hunts and wanted posters, camp clears, the
guarded supply drop, and a five-wave gauntlet over three sealed courts
with named waves ('Swarm', 'Crossfire', 'The Shift Lead', 'The
Overseer', 'All Hands') and named mid-elites. The merge ran it through
wave 5 in court III: each court plays differently, from small bodies on
all sides to hovering shots under Welder pressure.
Weakness: Ordinary hunts and bounties read as several counters on the
same field kill, and bounty kinds repeat band to band. Neither reviewer
finished the gauntlet: one stopped after two waves, the other stalled at
the court II to III door (see W10).
Evidence: O:41-board-p.png, O:sheet-gaunt1.jpg, O:sheet-afterclose.jpg,
O:sheet-physics.jpg, C:contract-board-live.png, C:gauntlet-wave1.png,
C:gauntlet-fighting.png, C:gauntlet-coverage.json, X:pier-jump.json,
X:shots/door-through-2.png

**W7 Non-combat activities: 8** (opus 7, codex 8).
Strength: Played by hand: weapon-range dummies and Target Rush (ten
targets, 23.45 s), the physics yard's winch, ball and two-crate lock-up
(20.98 s), the Summit Climb from wall to ladder to suspended bridges
(51.23 s), a full 12-ring riding lap, a grapple swing, the Movers
conveyor and a timed hover session. Each course has a sign and records a
best time.
Weakness: Course exits look like walkable lines until a fence or lip
stops you, and the second climb bridge needs a jump onto the summit with
no cue where you meet it. The riding course gate post snagged the zone's
own bot on the horse, and the hoverboard park looks bare.
Evidence: O:23-dummy-2.png, O:sheet-physics2.jpg, O:sheet-ride.jpg,
O:sheet-ride2.jpg, C:target-rush-finish.png, C:physics-two-crates.png,
C:climb-bridge.png, C:climb-bell.png, C:horse-finish.png,
C:landscape-board.png, media/features/hoverboard-p.jpg

**W8 Exploring pays: 8** (opus 6, codex 8).
Strength: The Tally Book hints at each find ('High up, on top of
something tall, close by Jetty's End'), every band has chests and the
map shows '?' for unknown outposts. Played: a cache behind the lock-up
gate pays off solving what you can see (140 Scrip), the crow's nest
hides a cog for going up, and the summit bell and chest turn the climb
into a discovery with a view and a reward.
Weakness: Several finds sit at the end of a narrow course route and
share one cache interaction, and early guidance calls out the course
more readily than the side discoveries. No off-route Tally Book find was
found by hand by either reviewer.
Evidence: O:sheet-panels.jpg, O:13-map-out-p.png, C:physics-cache.png,
C:climb-nest.png, C:climb-bell.png, C:climb-cache.png, C:play-log.md

**W9 Density and flow: 7** (opus 7, codex 7).
Strength: Timed by hand on a fresh save: 24 distinct notices, 22
interaction episodes and four set pieces in 900 active seconds, a median
notice gap of 26.1 s and an interaction start every 29.5 s (Codex);
about 11 notices, 9 interactions and two set pieces in 17 minutes of
save clock (Opus). The supply drop arrives as a set piece around minute
10-11, and the west's courses bring variety back after the starter hunt.
Weakness: It is front-loaded: 14 of 22 interactions fall in the first
five minutes, and later the horse lap, the physics-to-climb approach and
the Rock search leave 2-minute notice gaps. The walks between western
courses are long (180-440 m waypoints) with little on the way.
Evidence: C:w9-ledger.md, C:manual-opening.json, C:w9-end.png,
O:sheet-physics2.jpg, O:sheet-ride.jpg, W9 table below

**W10 Built well: 5** (opus 5, codex 6).
Strength: Roads read, the east gate clearly splits town from combat,
waypoints route 'via East Gate' or 'via Stable Gate', gates carry band
signs with level ranges, and signal posts soften the long return leg.
Walks to town, range, physics yard and the docks went through cleanly,
and the shipped navigator came back from the hover park through the
south gate.
Weakness: Snags at real decision points, from both reviewers: the trophy
wall's direct return line, the Rock's planked approach, the final summit
bridge lip, the Movers exit rail and the riding course gate post that
stopped the loaner horse. In the gauntlet the waypoint points straight
at court III's centre, and that line meets the door's south pier, which
stops the hero dead with no slide toward the 5 m door: the zone's bot
sat there over 100 s, and the merge reproduced the stop at (47.9,
-207.4) and saw jumping not clear it, while a line through the door
mouth took 1.9 s. Camera and signage rarely say which walk is valid.
Evidence: O:55-gaunt-30.png, O:56-gaunt-unstuck.png, O:58-courtC-b.png,
O:60-doorC.png, O:27-ride-lap2.png, C:east-gate.png, C:map-travel.png,
C:rock-hairpin.png, C:climb-bell.png, C:movers-approach.png,
C:bot-walk-1.json, X:pier-jump.json, X:shots/door-direct-2.png,
X:shots/door-through-2.png

**W11 Happenings: 8** (opus 8, codex 7).
Strength: The Cratefall supply drop runs on a visible timer with
distance and 'Guarded, 3 left', is carried in by drones you can see in
the sky, and zone chat talks about it. Its fail branch was seen to play
out (the freighter reclaimed an unclaimed drop), so time has a
consequence; night elites are announced as sightings, and storm hour and
beacons exist.
Weakness: Both drops a fresh player saw landed deep in the peaceful
west, the first about 287 m away during a climb, so the contested
landing stayed across the zone and only the countdown and expiry were
felt. The timer lives only in the tracker.
Evidence: O:sheet-physics.jpg, O:sheet-ride2.jpg, O:42-docks-2.png,
O:36-chat-p.png, C:climb-nest.png, C:rock-approach.png,
C:horse-south-shore.png, C:w9-ledger.md, media/zone/storm-beacon-p.jpg

**W12 Pillars and signature: 8** (opus 8, codex 8).
Strength: Crates are everywhere and mean something: Crate Mites, crate
drops, a crate-stacking game on the loading screen, shoving crates into
the lock-up, and a 15 m Crate Titan that assembles itself from crates
under the hall's clerestory. Brasswick's working orrery states the
test-yard identity before the first fight, and the tone is warm and
funny ('Mostly Unbitten', 'Forklift Certified').
Weakness: The repeated camp-clearing beats say less about that identity
than the puzzles and the boss, and long course approaches pull attention
away from it. The Highland stone-town remaster softens the original
orange-grey workshop look the spec asks for.
Evidence: O:02-loading-a.png, O:sheet-titan-intro.jpg, O:42-docks-2.png,
C:brasswick-spawn.png, C:physics-two-crates.png, C:titan-intro.png,
C:titan-assembled.png

## M: Good and fun MMO

**M1 Feels alive: 8** (opus 8, codex 7).
Strength: Simulated adventurers with names and titles walk the square
and fight beside you ('Hollis Brae, Mostly Unbitten'), townsfolk walk
routes carrying crates, and zone chat runs Trade, Zone and Group lines
that react to the drop, the storm and a Big Pallet sighting. A supply
drop arrived and expired without waiting for the player.
Weakness: Interaction with the adventurers is a canned reply or emote,
the trade channel sounds like an economy that you never trade in, and
displayed groups are ambient simulation. The adventurers are scattered;
neither reviewer saw a group run or one react to an emote.
Evidence: O:42-docks-2.png, O:36-chat-p.png, O:40-desk-town.png,
media/features/adventurers-p.jpg, C:brasswick-spawn.png,
C:chat-sent.png, C:climb-nest.png, C:horse-south-shore.png

**M2 Levels and bands: 7** (opus 7, codex 7).
Strength: Levels 1-20 across six bands of three levels with gate elites,
level numbers on every nameplate, yellow '!' and '?' givers, 'New job,
level 1' tags in dialogue, and a map that makes the bands and their gate
order explicit. The first level-up came with a clear route to
level-gated gear and the next elite.
Weakness: No grey '!' for an outgrown quest and no clear con colours
were seen (levels are white numbers). First Day paid 260 XP against 59
XP from its five kills, and the peaceful courses alone took a fresh Rook
to level 3, so the opening is quest- and course-led rather than kill-led
and the first gate is easy to outlevel.
Evidence: O:10-after-accept.png, O:21-turnin.png, O:14-map-legend-p.png,
C:first-day-reward.png, C:map-legend.png, C:crate-fields-entry.png,
C:climb-bell.png

**M3 A hub: 8** (opus 8, codex 8).
Strength: Brasswick has three quest givers by tier, Armourer Voss, Pim
the Tinker, a stable hand, a contract board, a trophy wall and many
named folk; givers talk in short lines with personality. Tallyline adds
another conversation, supplies, daily work and a signal post at the
first hunting ground.
Weakness: The hub is spread along streets, so a turn-in plus two shops
is several walks and conversations. The trophy wall's counters say 'long
grind' more clearly than the order to tackle them in.
Evidence: O:07-talk-odell.png, O:29-armourer.png, O:37-tinker-p.png,
O:41-board-p.png, C:odell.png, C:voss-talk.png, C:turnin-menu.png,
C:tallyline-post.png

**M4 Systems work: 8** (opus 8, codex 8).
Strength: Accept, track, turn in, abandon and map-pin all worked through
the real buttons; Voss sold and slotted a bow after a wire sale, the
Tinker sold a permanent upgrade, 'Sell all' cleared salvage, and a quick
reply appeared in the live chat channel. Everything worked first time.
Weakness: Dialogue pages one line at a time with a tap each, slow for
return visits, and Odell's quest branch takes several taps through the
typewriter and reward flow. Chat offers only preset replies and emotes.
Evidence: O:09-accept.png, O:30-shop-p.png, O:32-sell-p.png,
O:38-tinker-bought.png, O:36-chat-p.png, C:accept.png, C:quest-log.png,
C:first-day-reward.png, C:shop-sell.png, C:shop-buy.png, C:chat-sent.png

**M5 Loot and economy: 7** (opus 7, codex 7).
Strength: Kills drop Scrip, plating and wire that feed tinker upgrades
and forge tiers; weapons unlock by level and show their power delta
('+14 on yours'); merchants show real level and material gates, and
course rewards and caches feed the same economy.
Weakness: Course payouts dwarf the fighting economy (31 Scrip after the
bow, 521 after Target Rush, 1,611 after the lock-up, before its cache),
and Scrip piles up late (over 6,500 at level 18 on the checkpoint path),
so purchases stop mattering.
Evidence: O:30-shop-p.png, O:37-tinker-p.png, O:sheet-titan2.jpg,
C:shop-sell.png, C:shop-buy.png, C:target-rush-finish.png,
C:physics-two-crates.png

**M6 Core loop: 7** (opus 7, codex 7).
Strength: Fight, XP, level, a new bow, a tinker upgrade, the next band:
five kills led to a hand-in, a level, a sale and a weapon before the
next trip, and a first session ended on level 2, a new weapon and a
permanent upgrade. The same kit can then train at the range, chase a
boss hunt or spend a peaceful session for real rewards.
Weakness: The early payoff is small, course windfalls remove the need to
hunt for gear, and the route to the next gate splits across town trips
and optional systems. Fights felt easy for a competent player, and the
finale is quiet (see P7).
Evidence: O:21-turnin.png, O:38-tinker-bought.png,
C:first-day-reward.png, C:shop-buy.png, C:target-rush-finish.png,
C:gatecrasher-quest.png, C:w9-ledger.md

**M7 Combat is fun: 8** (opus 7, codex 8).
Strength: Ground telegraphs before hits, off-screen red arrows, dodge,
counter, break and finisher, and per-elite mechanics with a one-line
hint. By hand, the sword kit chains and cancels into a dodge,
Gatecrasher's shell and larvae forced target switches and sweeps, a
sampled run peaked at two attackers winding up at once, and a kit plus a
dodged tell recovered the fight from 9 HP.
Weakness: Difficulty is low for strong play: under the competent bot Big
Pallet at level 4 and the Warden at level 10 cost almost nothing. The
gauntlet's first wave drops nine robots at once, terrain and low light
can hide the floor tell when a lunge turns the camera, and a later mixed
pack can bring attackers from the route in faster than the nameplates
explain.
Evidence: O:19-fight-4.png, O:sheet-bp.jpg, O:sheet-riveter.jpg,
C:mite-fight.png, C:landscape-combat.png, C:gatecrasher.webm,
C:gatecrasher-late.png, C:band-2-docks.png, C:band-3-line.json,
src/world/east.ts WAVES at 5b8326f

**M8 Movement and mounts: 8** (opus 7, codex 8).
Strength: Rook is quick on clear ground; sprint, roll, jump, wall climb,
ladder, grapple swing and hoverboard tricks feel distinct. The horse is
fast (about 15 m/s, a lap in about 26 s at a gallop), with a gathered
jump, response to braking and a riding HUD that drops to two buttons;
the loaner cleared all twelve rings.
Weakness: Snags on gate posts and pillars, and some stairs and bridge
lips take several tries to find. The horse's turning radius makes
hurdles at the portrait camera's edge hard to line up, and mounting is a
walk to the stable before any lap.
Evidence: O:sheet-ride.jpg, O:sheet-ride2.jpg, O:28-ride-end.png,
O:sheet-climb.jpg, C:climb-wall.png, C:grapple-swing.png,
C:horse-jump.png, C:horse-finish.png, C:landscape-board.png

**M9 Camera controls: 6** (opus 7, codex 6).
Strength: Third person by default with a smooth follow; on desktop a
right click is a tap toggle into a first-person sight and a second tap
leaves it, and in first-person aim the crosshair, hands and weapon give
a clear sightline. The aim button on touch does the same.
Weakness: the camera rule (third person, first person while the bow is drawn) is missed: a fully drawn bow stays over the shoulder
(draw=1, eye=0) and a drawn rifle stays at the hip until you press aim;
the first-person frame one reviewer saw in the docks came from the
separate aim button, not the draw. In the archive's shooter.ts, adsEye
is set only by aim.
Evidence: C:bow-draw-touch.png, C:desktop-rifle-hip.png,
C:desktop-rifle-aim.png, C:desktop-rifle-lowered.png,
O:sheet-desk-aim.jpg, O:sheet-elite1.jpg (frame 5, aim button lit),
src/systems/shooter.ts lines 167-183 at 5b8326f

**M10 Audio (coverage; sound unheard): 8** (opus 7, codex 8).
Strength: Coverage is wide: a synthesized score with 17 music states
(title, town, wild, night, storm, dungeon, gauntlet, boss phases, and
per-band explore, combat and elite layers), about 134 SFX ids including
footsteps, mounts, handling, combat and separate warning, counter and
fail cues for elite and boss mechanics, and 27 ambient loops (market,
fountain, clock, lake, rain on metal, docks, slag).
Weakness: Everything is procedural, and the mix, transitions and impact
are unheard: the sound itself is `?` until Jake listens. The score is
for coverage only.
Evidence: src/core/audio/music.ts, src/core/audio/loops.ts,
src/core/audio/sfx-*.ts, src/core/audio/director.ts,
src/core/audio/director-mech.ts, docs/AUDIO.md at 5b8326f

**M11 World systems and return: 8** (opus 8, codex 8).
Strength: Day and night, rain and storm were all seen in play;
night-shift robots and night elites appear on the road; after the Titan,
'After Hours' opens backhaul orders, overtime at the portals and the
Long Shift. Rotating bounties, personal bests, the trophy wall and the
Tally Book give at least three concrete reasons to come back.
Weakness: Several return goals are long kill counters or solo PB
improvements, and the first supply drop can expire while you are across
the wall. Neither reviewer played an after-hours mode.
Evidence: O:sheet-torange.jpg, O:sheet-ride2.jpg,
O:sheet-afterclose.jpg, media/features/after-hours-*-p.jpg,
C:range-night.png, C:riding-shed-rain.png,
C:landscape-elite-approach.png, C:horse-finish.png,
C:contract-board-live.png

**M12 Verdict: 7** (opus 7, codex 8).
Strength: Yes, with reservations: the mix of a specific place,
consequential field fights and real peaceful activities makes another
zone appealing, and the Titan assembling and changing the rules with
pylons and vents pays off the opening's small mechanical toys.
Weakness: The soft difficulty for strong play and an ending that is a
dialogue plus a banner would make a player hesitate, and the long
conventional camp loop is less distinctive than the time spent solving
the yard's problems. Tighter route guidance is needed.
Evidence: O:sheet-titan2.jpg, O:sheet-afterclose.jpg, C:w9-ledger.md,
C:gatecrasher.webm, C:titan-manual.webm, C:titan-proof.jpg,
C:titan-watch.ndjson

## A: Well animated, well detailed

**A1 Main character model: 8** (opus 7, codex 8).
Strength: Rook reads at running distance: a readable face, blue layered
armour and plates, a draped rust cloth cape, a belt bag, and the loadout
shown on the back (sword, spear, bow, rail rifle). The bow and sword
take distinct poses and show on the model.
Weakness: The armour is a little plasticky up close, with large flat
panels simpler than the town's stonework, and the cape clips through the
back weapon. Early gear changes show mostly as weapons while the body
silhouette stays fixed.
Evidence: C:brasswick-spawn.png, C:character.png, C:bow-draw-touch.png,
C:mite-fight.png, O:sheet-physics2.jpg, O:33-char-p.png,
O:56-gaunt-unstuck.png

**A2 Main character motion: 6** (opus 6, codex 7).
Strength: Starts and direction changes read through Rook's body and
cape, with a lean into runs, roll dust, mounting and riding poses,
separate wall and ladder climb poses, a jump that lands into a clear
stance and a grapple that carries momentum through its release.
Weakness: Wedged against a wall the hero holds a climbing pose while
rising in place, tight start-stop turns slide the planted foot, and the
wall-to-platform handoff and hops over low furniture are abrupt. Neither
reviewer saw feet adapt to slopes.
Evidence: O:55-gaunt-30.png, O:sheet-climb.jpg, O:sheet-ride.jpg,
C:north-road.png, C:climb-wall.png, C:climb-top.png,
C:grapple-release.png, X:door-direct-2.png

**A3 Combat animations: 8** (opus 7, codex 8).
Strength: Rook plants into the heavy sword swing, follows through on a
lunge and has a separate crouched reset out of the dodge; broad trailed
swings, spear thrusts, the drawn bow, crossbow shots and Welder hits
separate windup, contact and reaction on video. Hit numbers, BROKEN
breaks and a death to a grey 'DOWN' screen round it out.
Weakness: Hit reactions on robots are small and hit-stop is not obvious
in stills. Root motion can carry the sword on a short trip round an
enemy and swing the camera, and fast tap chains repeat their cadence
quickly on big health pools.
Evidence: C:mite-fight.png, C:bow-draw-touch.png, C:gatecrasher.webm,
C:band-3-fight.png, C:band-4-fight.png, O:19-fight-4.png,
O:sheet-elite1.jpg, media/clips/sword-string-finisher.mp4,
media/hud/death-l.jpg

**A4 Enemy models: 8** (opus 8, codex 8).
Strength: Each robot has its own silhouette at combat distance: a crate
on spider legs, a tracked forklift pallet jack, a hovering drone with a
plumb bob, a bulky welder, a tripod arc sentry. Gatecrasher scales the
Mite's hinge-and-lid logic into a readable boss, and the Warden and the
Crate Titan are detailed and chunky.
Weakness: Materials repeat (the same crate texture on many kinds), rare
and night variants rely on colour and attachments at first glance, and
busy, similarly rusted surroundings hide some smaller parts.
Evidence: O:19-fight-4.png, O:sheet-elite1.jpg, O:sheet-riveter.jpg,
O:sheet-warden.jpg, O:sheet-titan1.jpg, C:gatecrasher-brood.png,
C:band-2-docks.png, C:band-4-fight.png, C:titan-intro.png

**A5 Enemy animations: 8** (opus 7, codex 8).
Strength: Mite lids wind up before their pounces and land on a ring,
Pallet Jacks charge from a distinct posture behind a cone, Welder
windups make the tool head the danger, sentries charge a coil and the
Warden fires a tracked laser. Gatecrasher shelters behind larvae, opens,
flinches and breaks apart with a visible change of motion and state.
Weakness: Idles and deaths are quick, small attacks get lost in grass or
when the camera cuts against the gate, and ordinary impacts share a
short stagger-and-spark response.
Evidence: C:gatecrasher.webm, C:band-2-docks.png, C:band-4-fight.png,
O:sheet-bp.jpg, O:sheet-warden3.jpg, media/clips/elite-gatecrasher.mp4,
media/combat/elites/big-pallet.jpg

**A6 NPC models: 5** (opus 5, codex 7).
Strength: Each giver is recognisable at a glance by face, hat, colour,
apron and posture (Odell's flat cap and vest, Voss's beard and apron,
Brask's red cap and pauldron), and the townsfolk vary. Close portraits
go further than a recycled head with a floating marker.
Weakness: Faces are photo textures on low-poly heads and bodies: Odell's
head shows a visible seam where it meets his collar, clothing textures
are blurry, hands and shoulders are angular, and Brask reads toon-like
beside him, so the NPCs do not share one style. Checked in both drafts'
close-ups.
Evidence: O:21-turnin.png, O:07-talk-odell.png, O:65-complete-1.png,
C:odell.png, C:voss-talk.png, C:first-day-offer.png

**A7 NPC animations: 6** (opus 6, codex 7).
Strength: Town NPCs walk routes carrying crates, adventurers fight, and
givers turn toward you, nod and move mouth, head and arms in the
dialogue camera, with distinct stances for Odell and Voss.
Weakness: Dialogue poses are stiff and small lip and eye loops are easy
to spot in the close camera; repeat visits show few new reactions. At
the Cratefall turn-in the hero stood inside Brask, heads overlapping.
Evidence: O:sheet-complete.jpg, O:sheet-afterclose.jpg, O:06-odell.png,
C:odell.png, C:voss-talk.png, C:first-day-offer.png

**A8 Mounts and creatures: 6** (opus 6, codex 8).
Strength: The loaner horse has a textured head, bridle, saddle and tack,
distinct gaits, a collected takeoff and a clean landing, and gallops at
speed. The hoverboard has its own silhouette with lean, jump and
airborne motion that carried through rotation to landscape.
Weakness: Seen from behind for the whole ride, the horse's body is
smooth and plasticky with blocky legs, well below the hero and the
robots. It can hold an awkward stalled gait at a hurdle, and tight board
turns show the lean loop.
Evidence: O:sheet-ride.jpg, O:28-ride-end.png,
media/features/horse-p.jpg, C:horse-mounted.png, C:horse-track.png,
C:horse-jump.png, C:horse-finish.png, C:landscape-board.png

## U: UI and HUD well designed

**U1 Title screen: 8** (opus 8, codex 8).
Strength: A slow in-engine render of the brass armillary over the
square, a large Cratefall wordmark, a clear 'Enter Brasswick' with the
first goal under it, settings and a camera choice before entering. It
sets the tone.
Weakness: The goal line sends you to the east gate while Odell stands in
the square, and the view selector is much quieter than the primary
button.
Evidence: O:01-loading-p.png, C:title-desktop.png, C:title-continue.png,
C:brasswick-spawn.png

**U2 Loading screen: 8** (opus 8, codex 8).
Strength: Detailed and worth watching: the square's clockwork art,
rotating local tips, a playable crate-stacking mini game, and progress
by real work (engine, cast and robots, painted surfaces, building the
zone) with sizes and 'saved for offline play'.
Weakness: The background painting reads as AI concept art, the file and
byte breakdown fills the lower half on a phone, and the flat arcade
crate and hook have less material than the scene behind them.
Evidence: O:02-loading-a.png, O:02-loading-b.png, C:loading-attempt.png,
C:loading-portrait.png

**U3 HUD minimal: 6** (opus 6, codex 6).
Strength: Exploring is clean: minimap, menu, chat badge, one waypoint
and the thumb cluster; HP and contextual buttons come back with combat,
the primary is visually first, the lower centre stays readable, and
riding drops to two buttons.
Weakness: Quest, event, bounty and loot lines all stack in the upper
portrait view (the Grand Tour alone is six lines, plus the Cratefall
timer); combat stacks cooldown numbers round the attack button; late
game the phone cluster reaches nine to eleven buttons. Stale state
lingers: a practice target stays selected after its course, and on the
Gatecrasher kill 'GATE SEALED, defeat Gatecrasher' still shows while the
quest says hand in.
Evidence: O:36-chat-p.png, O:sheet-warden3.jpg, O:sheet-rock-orbit.jpg,
O:sheet-afterclose.jpg, C:brasswick-spawn.png, C:mite-fight.png,
C:riding-shed-rain.png, C:gatecrasher-result.png,
C:portrait-combat-layout.json

**U4 HUD on the phone: ?** (opus ?, codex ?).
Strength: Measured in emulation (per the anchor, `?` for every lane):
portrait and landscape share slots; seven visible combat actions in
402x874 portrait and six in 874x402 landscape melee early on, primary
about 76 px portrait and 72 px landscape (about 150 of 874 device px),
secondaries 44-50 px; minimap top right in portrait, top left in
landscape.
Weakness: Late game the cluster holds 9 to 11 buttons, over the
seven-button budget; in landscape the waypoint label overlapped the
tracker's first line; 'Esc' and 'Space' keyboard chips show on touch
panels; course, combat and shooter contexts change the thumb population.
Touch feel, safe-area cutouts and grip are unmeasured.
Evidence: C:portrait-combat-layout.json, C:landscape-combat-layout.json,
C:band-4-fight.png, C:landscape-combat.png, C:landscape-board.png,
O:39-land-town.png, O:sheet-afterclose.jpg, O:sheet-rock-orbit.jpg,
media/hud/busy-fight-l.jpg

**U5 HUD on desktop: 8** (opus 8, codex 8).
Strength: At 1440x900 a full MMO desk: chat pane with tabs and quick
replies, a numbered and lettered hotbar with key labels, unit frame, XP
bar, minimap with clock and zone, tracker and a micro menu. The centre
leaves aiming room, and a weapon change reuses the same hotbar slots.
Weakness: Tracker text is very small at 1440x900; late pursuit fills the
right side with the quest list and a bounty, and the fixed chat pane
repeats battle lines that also show as toasts.
Evidence: O:40-desk-town.png, media/zone/skyline-from-town-d.jpg,
C:desktop-ranged-hip.png, C:band-2-outcome.png, C:desktop-layout.json

**U6 Minimap: 7** (opus 7, codex 7).
Strength: Round, north-up, with facing, roads, buildings, terrain
classes, quest diamonds and robot dots, the zone name under it, and a
colour language that matches the map; it reads in either phone
orientation.
Weakness: Small at phone size (72 px) and busy in Brasswick and at the
blast wall where posts and pins crowd; interiors show nearly nothing,
and an off-road or gate route still needs the big map or the waypoint.
Evidence: O:06-odell.png, O:19-fight-4.png, O:47-vault-a.png,
C:brasswick-spawn.png, C:range-gate.png, C:landscape-combat.png

**U7 Zone map (single zone, cap 8): 7** (opus 7, codex 8).
Strength: Bands with level ranges and colours, roads and trails, locked
gates, '?' for unknown posts, objectives, a legend, zoom, the tracked
quest and signal-post travel (Tallyline's mast took a fresh Rook home).
Scored as a zone map, capped at 8.
Weakness: Zoomed in it blurs and loses your position, the portrait
layout leaves a large empty band, the legend and travel sheets cover
much of it in portrait, and dense clusters round town and the wall need
a zoom or a tap.
Evidence: O:13-map-out-p.png, O:14-map-legend-p.png, O:12-map-p.png,
O:59-gauntlet-map.png, C:map-portrait.png, C:map-legend.png,
C:map-travel.png

**U8 Character and inventory: 8** (opus 8, codex 7).
Strength: A portrait card with title and XP, attributes that say where
each comes from ('Pim's plate lining adds more'), equipment slots,
loadout, perks and records tabs; a 16-slot pack with clear illustrated
stacks, item values, occupancy and a sort, reused by Voss's sell screen.
Weakness: Important stat and equipment detail sits below the fold in
portrait, the empty pack wastes space, and the gear tab and item details
need a tap to discover.
Evidence: O:sheet-panels.jpg, C:character.png, C:bag.png,
C:shop-sell.png

**U9 Quest HUD and log: 7** (opus 7, codex 8).
Strength: The next step is always named with a waypoint ('via East Gate,
38 m'), the ready state switches to 'Return to Yardmaster Odell',
gate-aware waypoints pick the right exit, and the log shows objectives,
rewards, track, map and abandon.
Weakness: Multi-step quests and bounties flood the small tracker, the
one tracked branch lets the other goals recede, and states go stale or
early: the vault tracker showed 'Vault Warden defeated' before he was,
and the gauntlet waypoint points straight at the court centre through a
pier.
Evidence: O:11-questlog-p.png, O:16-eastgate.png, O:47-vault-a.png,
C:quest-log.png, C:range-gate.png, C:mite-fight.png, X:door-direct-2.png

**U10 Chat and shop UI: 8** (opus 8, codex 8).
Strength: Chat rests as an icon with a badge and opens to channel tabs,
scrollback and quick replies; shops are quick, with level locks, power
deltas and selling one, a stack or one-tap 'Sell all'.
Weakness: Open chat covers the bottom half in portrait and hides most
reply chips without a sideways scroll, the armoury is a long scroll of
descriptions, prices and locks, and the Supplies tab sells one item.
Evidence: O:36-chat-p.png, O:30-shop-p.png, O:32-sell-p.png,
C:chat-sent.png, C:shop-weapons.png, C:shop-buy.png, C:shop-sell.png

**U11 Hints once, no dev chrome: 7** (opus 7, codex 7).
Strength: Hints come once and in context ('Getting around', 'Cyan
buttons are skills', dodge, ranged draw), elite mechanics get a one-line
tip, and the player page carries no debug chrome (dev controls only on
the ?dev launch).
Weakness: 'Esc' and 'Space' keyboard chips show on phone panels, a
first-use hint can land while the top slot is already busy, the last
Rush Target or Training Dummy can stay on the HUD after leaving, and
resuming a save in the Slagworks or Arc Field shows a 'Brasswick, The
Proving Yard' place card.
Evidence: O:04-intro-sheet.jpg, O:46-vault-portal.png,
O:sheet-titan-intro.jpg, O:30-shop-p.png, C:brasswick-spawn.png,
C:mite-fight.png, C:bow-draw-touch.png, C:horse-track.png

## P: Polished and detailed, no slop

**P1 No placeholder: 7** (opus 7, codex 8).
Strength: No grid floors, size stencils or grey stand-ins anywhere
either reviewer played: the town is fabricated stone with lit windows
and object-specific surfaces, and course stripes, chalk lines, loot
props and portal signs all have a player-facing purpose.
Weakness: A few things sit a grade below: the skyline is a painted card
with a plain, smeared-texture block wall in front of it, the vault's and
courses' signs are pixel-font text on walls, the hoverboard park and
some course pads are plain concrete, long grass surfaces are flat, and
the loading mini game uses simple arcade art.
Evidence: media/zone/skyline-from-town-d.jpg, O:sheet-vault1.jpg,
media/features/hoverboard-p.jpg, C:brasswick-spawn.png,
C:range-night.png, C:hover-approach.png, C:loading-portrait.png,
C:media-places.jpg

**P2 No slop: 6** (opus 6, codex 8).
Strength: One Highland look across town, bands and UI: stone, riveted
steel, workshop lettering and bright mechanical cues agree across
buildings, machinery, vendors and the world map, and the range, riding
rail and pressure-plate puzzle look built for how they play.
Weakness: Several things do not sit right, seen in both drafts'
captures: photo-faced NPCs with a head-collar seam beside toon-like
ones, the hero's weapon or head blocking the dialogue camera, the hero
standing inside Brask at the final turn-in, AI-looking loading art,
cramped camera compositions at the Rock sign, riding shed and course
edges, and reward and prompt states that keep stale context.
Evidence: O:07-talk-odell.png, O:21-turnin.png, O:65-complete-1.png,
O:02-loading-a.png, O:sheet-afterclose.jpg, C:odell.png,
C:voss-talk.png, C:rock-hairpin.png, C:gatecrasher-result.png

**P3 Every m2 polished: 6** (opus 6, codex 7).
Strength: The town holds up from many angles; walking away from the hero
angle showed convincing facades, side lanes, course backs, silhouettes
from both sides of the wall and a dressed climb from below, and band
entrances are dressed. A four-direction orbit at the Titan lift held up
with worked masonry, crate dressing and a clear portal.
Weakness: The backs and sides of many routes are broad grass or concrete
with much less detail than the fronts, open band floors are sparse, and
the vault's rooms repeat. The orbit's own lift walls are plain repeated
stone; at the Rock approach a plausible angle exposes planks from below,
and a tree fills the frame there.
Evidence: O:sheet-rock-orbit.jpg, O:sheet-vault1.jpg,
O:46-vault-portal.png, C:west-gate.png, C:north-return.png,
C:rock-boardwalk.png, C:climb-bridge.png, C:arena-orbit.jpg,
C:media-places.jpg

**P4 Physics: 6** (opus 5, codex 7).
Strength: Physics toys behave: the ball stays in its channel, two heavy
crates each depress a plate before the lock-up gate opens, the horse
pulls up at an obstacle and jumps on retry, missed Movers jumps reset to
the last pad without damage, and hits, rolls and knockback never
floated.
Weakness: Collision snags are common and stop the capsule dead instead
of sliding it: the bridge lip, the Rock steps, the riding-course gate
post (horse), and the court II to III gauntlet pier, where the merge
reproduced the reviewer's wedge at (47.9, -207.4) by walking the
waypoint's straight line. The camera clips into walls and foliage or
hides behind signs and beams, and the hero clipped into Brask.
Evidence: O:55-gaunt-30.png, O:60-doorC.png, O:sheet-afterclose.jpg,
O:27-ride-lap2.png, O:44-bigpallet-approach.png, C:physics-lever.png,
C:physics-two-crates.png, C:physics-cache.png, C:horse-jump.png,
C:movers-recovery.png, C:rock-hairpin.png, X:door-direct-2.png,
X:pier-jump.json

**P5 Stability: 7** (opus 6, codex 8).
Strength: No console or page errors in about two hours of play on one
lane, an empty error log on the other, and none in the merge's gauntlet
session. The production build loaded, rotated between three layouts,
crossed the zone and entered an interior; saves resumed after each
reload, and normal combat defeats returned the hero to safety at full
health.
Weakness: One lane left a gauntlet run stuck 'between' waves 4 and 5,
reporting the hero outside the sealed courts; the merge did not
reproduce a way out by play (the door wedge is real, see W10), and the
code stands the run down once the player walks about 33 m away, so it is
a lost run rather than a hard lock. A wrong 'Brasswick, The Proving
Yard' place card shows on resume in the Slagworks or Arc Field, and
expired prompts (GATE SEALED, practice targets) mislead. Backgrounding
and long sessions are only sampled.
Evidence: C:build.log, C:opening-errors.txt, C:bot-walk-2.json,
C:defeat-probe.json, C:respawn-live.png, C:arena-entry.json,
O:58-courtC-b.png, O:60-doorC.png, X:pier-jump.json

**P6 Frame rate: ?** (opus ?, codex ?).
Strength: Measured headless, not on a phone: the built-in overlay gave
60.0 fps over 30 s in portrait (p50 and p95 16.7 ms, no frames over 25
ms) peaking at 254 draw calls, 905k triangles, 447 MB heap at quality
high; a second sample at quality medium in town at night gave a 16.6 ms
median, 19.2 ms p95, 20.8 ms worst, 245 draw calls, 1.28 M triangles,
1,051 geometries, 122 textures and a 471 MB JS heap.
Weakness: Shared-machine headless Chrome, not the phone; the 450-470 MB
heap is large for a phone. Frame rate on the device stays `?` until Jake
plays it.
Evidence: C:perf-portrait.txt, Opus play log in-page measurement

**P7 Sanity check of done: 6** (opus 6, codex 7).
Strength: Death and restart work: the gate ambush killed a fresh level-1
Rook ('DOWN, returning to safety', full health in town), and a staged
Arc Field defeat restored full HP at the safe post. The fresh save
reached the first elite and band 2 through real play, and from the
zone's titan checkpoint both reviewers beat the Titan (destruction
banner, strongbox) and handed in Cratefall, opening After Hours.
Weakness: No reviewer ran fresh to the boss; both used the zone's own
checkpoint cheats, and the zone's QA record (AAA-PLAN, 2026-11-26) shows
only a fresh x10-XP Titan clear at an older SHA (4060d00). The 'zone
complete' moment is a quiet dialogue plus an 'After Hours' banner, with
the hero standing inside Brask, no card and no fanfare.
Evidence: O:sheet-tmp.jpg, media/hud/death-l.jpg, O:sheet-titan2.jpg,
O:sheet-complete.jpg, O:sheet-afterclose.jpg, C:manual-opening.json,
C:gatecrasher-result.png, C:defeat-probe.json, C:respawn-live.png,
C:titan-clear.png, C:titan-complete.png, C:titan-final.json,
src/docs/AAA-PLAN.md

## W9 timings

Both lanes timed a fresh save by hand. Codex counted 900 active game
seconds with tool pauses left out (the anchor's clock); Opus counted
about 17 minutes of save clock, which kept running while its tools
worked, so its gaps are roughly double the real ones. Notices only per
the anchor: loot, chat, streak pops and repeat toasts left out.

Codex, by five-minute block (C:w9-ledger.md, C:manual-opening.json):

| Active time | Notices | Interactions | Set pieces |
|-------------|--------:|-------------:|-----------:|
| 00:00-04:59 |      11 |           14 |          2 |
| 05:00-09:59 |       8 |            4 |          1 |
| 10:00-15:00 |       5 |            4 |          1 |
| Whole run   |      24 |           22 |          4 |

Median spacing: notices 26.1 s, interaction starts 29.5 s, set-piece
starts 4:10.5. Longest notice gaps: 1:59.6 (lock-up to the Climb Yard)
and 2:11.9 (the lake lap). Set pieces: the flyover, the lock-up, the
summit climb, the lake lap.

Opus, by beat (save clock):

| Clock | What                                         | Kind         |
|------:|----------------------------------------------|--------------|
|  0:00 | Intro flyover: Brasswick, stacks, drones     | set piece    |
|  0:06 | The square and its armillary fountain        | notice       |
|  0:59 | Odell's first jobs                           | interaction  |
|  3:50 | Main street, trophy wall, east gate          | notice       |
|  4:20 | Crate Fields title, two-mite ambush          | notice+fight |
|  6:50 | Camp cleared, streak, skills hint            | interaction  |
|  8:40 | Turn-in, level 2, two new jobs               | interaction  |
|  9:45 | Weapon Range title; night falls              | notice       |
| 10:25 | Dummies knocked flat                         | interaction  |
| 10:50 | Physics Yard, winch, lock-up timer           | interaction  |
| 10:50 | Cratefall supply drop timer appears          | set piece    |
| 11:20 | Sighting: Sir Nibbles out in Crate Fields    | notice       |
| 11:40 | Stable, loaner horse, riding course          | interaction  |
| 13:20 | Rain starts during the lap                   | notice       |
| 14:40 | Turn-ins, Armoury, Pim's upgrade             | interaction  |
| 16:40 | Contract board, trophy wall                  | interaction  |

Read together: a notice about every 26-40 s of real play, an
interaction every 30-90 s, a set piece every 4-5 minutes, all inside
the GW2 bands. It is front-loaded (14 of Codex's 22 interactions in the
first five minutes) and the later gaps are long walks or one long
activity, not designed rests. W9 stays 7.

## Top five strengths

Ranked by what they give W and M.

1. A real MMO hub and loop where every verb works first time: three
   tiered quest givers, Armourer Voss, Pim's permanent upgrades, a
   contract board with rotating bounties and a trophy wall; accept,
   track, turn in, buy, sell, chat and signal-post travel all worked
   through the real buttons.
2. Boss set pieces with rules worth reading, none met by accident:
   Gatecrasher's brood immunity (earned by hand at L3, down to 9 HP),
   the Vault Warden's three phases and lamp puzzle, and the Crate Titan
   assembling from crates and turning into a pylon run.
3. A west of distinct peaceful toys with real payoffs and PBs: Target
   Rush, the ball-and-crate lock-up and its cache, the Summit Climb with
   its bell and hidden cog, a 12-ring lake lap, grapple, Movers Run and
   a hoverboard session.
4. A world that moves without you: named adventurers fighting beside
   you, chat that reacts to the drop and the storm, a supply drop
   carried in by visible drones with a timer and a fail branch, and day,
   night, rain and storm in one session.
5. A first frame and a pillar that land: Brasswick's working orrery and
   bell tower, six bands that read at a glance, and crates as the zone's
   idea from the loading-screen mini game to the 15 m Crate Titan.

## Top ten gaps

Ranked by how much fixing each would raise W and M.

1. Traversal snags at decision points (W10, W6, M8, P4): the gauntlet's
   waypoint line meets the court II to III pier and stops the hero dead
   (the zone's bot sat there 100+ s; the merge reproduced it); the Rock
   steps, the final summit bridge lip, the Movers rail and the
   riding-course gate post do the same.
2. Fights and rewards outrun the gates (W4, M7, M5, M6): Big Pallet (L6)
   fell to a level-4 kit without damage under the competent bot, and the
   first rush and lock-up turn 31 Scrip into 1,611 before the next
   combat purchase matters.
3. The camera in tight spaces and big fights (G4, W5, P4): walls, trees,
   signs and pillars fill the portrait frame, the Titan is framed at
   belly height, and the hero's weapon blocks the dialogue shot.
4. Eastern camps repeat one objective (W2, W6, W12): give more bands a
   short job that changes how a camp plays, and drop chores like 'Waste
   Not' completing on accept.
5. The phone HUD outgrows its budget and keeps stale state (U3, U4, U9,
   U11): 9 to 11 thumb buttons late game, a six-line tour tracker plus
   timer, bounty and loot lines, 'GATE SEALED' after the Gatecrasher
   kill, a vault tracker that reports the Warden dead early, the wrong
   place card on resume, and a title that sends you to the east gate for
   Odell.
6. A quiet ending (P7, M6, M12): handing in Cratefall is a dialogue and
   an 'After Hours' banner with the hero standing inside Brask; no
   zone-complete card, no fanfare.
7. Supply drops land out of a fresh player's reach (W11, M1): both drops
   one reviewer saw fell deep in the west, the first 287 m away
   mid-climb, so only the countdown and expiry were felt.
8. NPC faces in two styles (A6, A7, P2): photo-textured faces on
   low-poly bodies with a head-collar seam beside toon-like NPCs, stiff
   dialogue poses.
9. the camera rule (third person, first person while the bow is drawn) (M9): a drawn bow or rifle stays over the shoulder; first person
   comes only with the separate aim button.
10. Uneven dressing away from town (G2, P1, P3): the vault's repeated
    rooms and pixel-font wall words, the bare hoverboard park, a sparse
    Slagworks floor, plain course backs and a painted skyline card.

## Fix-first

- No P criterion scored 0-2.
- Broken traversal: the gauntlet's court II to III door. The south pier
  near (48, -207) sits on the waypoint's straight line and stops the
  hero dead with no slide, and jumping does not clear it; make the pier
  slide the capsule or route the waypoint through the door mouth. One
  lane reported a run left stuck between waves 4 and 5 with the hero
  outside the courts; the merge could not reproduce a way out, but it
  needs a re-check.
- Broken traversal (minor): the riding-course gate post near (-120, 81)
  stops a mounted rider; the Rock's planked approach and the final
  summit bridge lip need a visible line or a cue for the jump.
- Stale or wrong state: clear 'GATE SEALED, defeat Gatecrasher' on the
  kill, clear practice targets after Target Rush, fix the vault tracker
  that reports the Warden defeated early, and the 'Brasswick' place card
  on resume outside town.
- the camera rule (third person, first person while the bow is drawn): make drawing a ranged weapon go first person, keeping the
  right-click toggle that already works.

## Disagreements

No criterion differed by 3 or more, and U4 and P6 are `?` in both
drafts (kept `?` per the rubric: touch feel and device frame rate need
a phone). Every remaining two-point gap was checked against the
evidence, and so was M9, where the drafts contradict each other on a
fact. The overall gap (opus 6.82, codex 7.59) sits mostly in G and P.

| Id  | Opus | Codex | Merged | Settled by                           |
|-----|-----:|------:|-------:|--------------------------------------|
| U4  |    ? |     ? |      ? | rubric: touch feel needs a phone     |
| P6  |    ? |     ? |      ? | rubric: device frame rate unmeasured |
| G2  |    6 |     8 |      7 | both captures: town dense, rest thin |
| G4  |    5 |     7 |      6 | both lanes hit walls; views framed   |
| W8  |    6 |     8 |      8 | Codex found the caches; 6 was a cap  |
| A6  |    5 |     7 |      5 | close-ups: seam, photo faces         |
| A8  |    6 |     8 |      6 | horse body plain from behind         |
| P2  |    6 |     8 |      6 | seam, weapon in face, hero in Brask  |
| P4  |    5 |     7 |      6 | merge reproduced the gauntlet wedge  |
| P5  |    6 |     8 |      7 | soft lock not reproduced; no errors  |
| M9  |    7 |     6 |      6 | code: first person only on aim       |

**The gauntlet: W10, P4, P5 (the biggest P dispute).** Opus reported
the zone's bot wedged at the court II to III door for 100+ s and a run
left stuck between waves 4 and 5 with the hero outside the sealed
courts; Codex stopped after wave 2 and saw no errors. The merge played
the archive from the `gauntlet` checkpoint: waves 1-4 cleared, the
court I to II door passed cleanly, and walking the waypoint's straight
line from court II to court III's centre stopped the hero dead at
(47.9, -207.4), the reviewer's own spot, for the full 20 s; 24 jumps did
not clear it. Lined up on the door mouth, the hero went through in
1.9 s and wave 5 spawned with the door sealed behind (X:pier-jump.json,
X:shots/door-direct-2.png, X:shots/door-through-2.png). So the wedge is
real and sits on the guided line (W10 5, P4 6), but no way out of the
courts was found by play, the code resets a run once the player walks
about 33 m off, and neither lane nor the merge saw a console error: P5
is a 7, between a soft lock (6) and a clean run (8).

**Graphics: G1, G2, G4.** Opus averaged 6.5, Codex 7.83. Both drafts'
captures agree on what is there: Brasswick's square is dense and
crafted (C:brasswick-spawn.png), and away from town the vault tiles one
room, the hoverboard park is a concrete pad and the Slagworks floor is
plain (O:sheet-vault1.jpg, C:media-places.jpg, media/zone/slagworks-p.jpg),
which Codex's own weakness concedes. G2 7 splits that honestly. G4:
both lanes hit wall-filled portrait frames (O:44-bigpallet-approach.png,
C:rock-hairpin.png), and the Odell and Brask dialogue shots are blocked
by the hero's weapon (O:07-talk-odell.png, O:65-complete-1.png); the
authored views are good, so 6. G1 holds at 7 for the same style drift
(photo faces, painted loading art and skyline, pixel lettering). G3 and
G5 go to Codex's 8 on the rain, Titan-hall and band frames.

**NPCs and slop: A6, P2.** Codex read Odell and Voss as distinct and
well made; Opus saw photo faces on low-poly bodies. Both drafts'
close-ups show the same thing: Odell's head has a hard seam at the
collar and a photo face over a blurry, angular jacket (O:21-turnin.png,
C:odell.png), Voss is angular and smeared (C:voss-talk.png), and Brask
is a different, toon-like make (O:65-complete-1.png). With the hero
standing inside Brask at the final turn-in (O:sheet-afterclose.jpg),
A6 takes Opus's 5 and P2 Opus's 6.

**M9.** Opus credited a bow that "drew into first person"; Codex saw a
fully drawn bow stay over the shoulder. Opus's frame (O:sheet-elite1.jpg,
frame 5) has the aim button lit, and `src/systems/shooter.ts` at the
SHA sets the first-person eye only from aim. Per the anchor a drawn bow
that stays over the shoulder misses the camera rule (third person, first person while the bow is drawn): 6.

**W8.** Opus's 6 was the rubric's played-or-not cap; Codex found and
opened the lock-up cache, the crow's nest cog and the summit chest by
hand, so 8. **A8.** The horse is seen from behind for every ride, and
its body is smooth and plain with blocky legs in both lanes' frames
(O:sheet-ride.jpg, C:horse-jump.png); the gaits and the board are good,
so 6.

The one-point rows were merged to the draft with the stronger played
evidence: Codex's hand-played fights, courses and video for W4, W7,
M7, M8, A3, A5 and W11 (the drop's fail branch); Opus's longer run and
captures for W1 (the gate ambush that killed a level-1 hero), M1, M12,
U8 and U9 (the vault tracker reporting the Warden dead early).

## Launch

The reviewers played a copy of this repo at `5b8326f` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

## Verdict

Cratefall at 5b8326f is a fun MMO zone in miniature and close to the
bar: a busy, charming hub where every system works, simulated
adventurers and chat that make it feel inhabited, six bands that read at
a glance, a west of peaceful toys with real payoffs, a supply-drop
happening with a fail branch, and boss fights with rules worth reading.
What stops it being nailed is polish at the seams: colliders that stop
you dead at decision points (the gauntlet's court door worst of all), a
camera that fills with walls and cannot frame the Titan, elites and
early rewards that outrun the gates, a phone HUD that outgrows its
button budget and keeps stale prompts, NPC faces in two styles, and an
ending that whispers. Fix the snags and the camera first, then the
difficulty and reward curve; those move the fun most.

```json
{
 "zone": "Cratefall",
 "side": "cleanroom",
 "sha": "5b8326f0d9394081a4149c21d8939b447abf566d",
 "author": "merged",
 "scores": {
  "G1": 7,
  "G2": 7,
  "G3": 8,
  "G4": 6,
  "G5": 8,
  "G6": 7,
  "W1": 7,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 8,
  "W6": 8,
  "W7": 8,
  "W8": 8,
  "W9": 7,
  "W10": 5,
  "W11": 8,
  "W12": 8,
  "M1": 8,
  "M2": 7,
  "M3": 8,
  "M4": 8,
  "M5": 7,
  "M6": 7,
  "M7": 8,
  "M8": 8,
  "M9": 6,
  "M10": 8,
  "M11": 8,
  "M12": 7,
  "A1": 8,
  "A2": 6,
  "A3": 8,
  "A4": 8,
  "A5": 8,
  "A6": 5,
  "A7": 6,
  "A8": 6,
  "U1": 8,
  "U2": 8,
  "U3": 6,
  "U4": null,
  "U5": 8,
  "U6": 7,
  "U7": 7,
  "U8": 8,
  "U9": 7,
  "U10": 8,
  "U11": 7,
  "P1": 7,
  "P2": 6,
  "P3": 6,
  "P4": 6,
  "P5": 7,
  "P6": null,
  "P7": 6
 },
 "opus": {
  "G1": 7,
  "G2": 6,
  "G3": 7,
  "G4": 5,
  "G5": 7,
  "G6": 7,
  "W1": 7,
  "W2": 8,
  "W3": 7,
  "W4": 7,
  "W5": 8,
  "W6": 8,
  "W7": 7,
  "W8": 6,
  "W9": 7,
  "W10": 5,
  "W11": 8,
  "W12": 8,
  "M1": 8,
  "M2": 7,
  "M3": 8,
  "M4": 8,
  "M5": 7,
  "M6": 7,
  "M7": 7,
  "M8": 7,
  "M9": 7,
  "M10": 7,
  "M11": 8,
  "M12": 7,
  "A1": 7,
  "A2": 6,
  "A3": 7,
  "A4": 8,
  "A5": 7,
  "A6": 5,
  "A7": 6,
  "A8": 6,
  "U1": 8,
  "U2": 8,
  "U3": 6,
  "U4": null,
  "U5": 8,
  "U6": 7,
  "U7": 7,
  "U8": 8,
  "U9": 7,
  "U10": 8,
  "U11": 7,
  "P1": 7,
  "P2": 6,
  "P3": 6,
  "P4": 5,
  "P5": 6,
  "P6": null,
  "P7": 6
 },
 "codex": {
  "G1": 8,
  "G2": 8,
  "G3": 8,
  "G4": 7,
  "G5": 8,
  "G6": 8,
  "W1": 8,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 8,
  "W6": 7,
  "W7": 8,
  "W8": 8,
  "W9": 7,
  "W10": 6,
  "W11": 7,
  "W12": 8,
  "M1": 7,
  "M2": 7,
  "M3": 8,
  "M4": 8,
  "M5": 7,
  "M6": 7,
  "M7": 8,
  "M8": 8,
  "M9": 6,
  "M10": 8,
  "M11": 8,
  "M12": 8,
  "A1": 8,
  "A2": 7,
  "A3": 8,
  "A4": 8,
  "A5": 8,
  "A6": 7,
  "A7": 7,
  "A8": 8,
  "U1": 8,
  "U2": 8,
  "U3": 6,
  "U4": null,
  "U5": 8,
  "U6": 7,
  "U7": 8,
  "U8": 7,
  "U9": 8,
  "U10": 8,
  "U11": 7,
  "P1": 8,
  "P2": 8,
  "P3": 7,
  "P4": 7,
  "P5": 8,
  "P6": null,
  "P7": 7
 },
 "notes": {
  "G1": {
   "s": "The first live frame is a real wow: the title renders the brass armillary fountain and bell tower over a timber-and-stone square with a clean serif wordmark, and the flyover sweeps the smokestacks with drones carrying crates. Highland stone, machined brass, orange cloth and cyan energy give the town and the machines one coherent identity of stone town, iron derricks, cranes and robots made of crates.",
   "w": "Style drifts at the edges: the loading screen's painted background reads like AI concept art, NPC faces are photo textures on low-poly bodies, the distant skyline is a flat painted card, and pixel block lettering ('BRASSWICK', 'THE ROCK') draws the eye more than the surfaces it sits on. Away from the framed approaches some grass valleys and concrete courses look plain, and the spec's warm orange-and-grey workshop palette is now mostly grey stone and blue night.",
   "e": "O:01-loading-p.png, O:02-loading-a.png, O:04-intro-sheet.jpg, O:03-enter-p.png, C:brasswick-spawn.png, C:north-return.png, C:rock-hairpin.png, C:media-places.jpg, media/zone/skyline-from-town-d.jpg"
  },
  "G2": {
   "s": "Brasswick is dense: half-timbered houses, banners, hanging shop signs, lamps, market stalls, barrels, leaf litter, the clock's bracket, water outlets, inlaid traces, drains, chipped paving and planted joints round the fountain. The bands and courses carry their own kit (Berth Nine containers and cranes, slag ladles, Rivet Row gantries, arc coils, the range and lock-up apparatus with rails, housings, lamps and signage).",
   "w": "Density falls off away from town: the Training Vault tiles the same stone-wall room with pixel-font words painted on the walls, the hoverboard park is a bare concrete pad, the Slagworks floor reads as an open dirt plain, and stretches between western courses are thinly dressed. Timber siding and rock textures repeat at close range.",
   "e": "O:06-odell.png, O:10-after-accept.png, O:46-vault-portal.png, O:sheet-vault1.jpg, C:brasswick-spawn.png, C:range-night.png, C:physics-lockup.png, C:climb-trail.png, C:media-places.jpg, media/zone/slagworks-p.jpg, media/features/hoverboard-p.jpg"
  },
  "G3": {
   "s": "A day cycle that turns to a starry night, wet reflections and a visible sheen on cobbles and roofs in rain, lamp pools on a blue night, bloom and god rays, and warm shafts through the Titan hall's clerestory. The opening tower and awnings cast directional shadows onto the paving, shadows ground the hero and props, and dawn gives the Rock a different mood in the same run.",
   "w": "Night goes very blue-dark and flat in the western courses (the physics yard and riding course read as one blue tone) and costs mid-distance readability round the climbs and fences. Daytime far terrain and some mountains are hazed, washed and flat beyond the nearer material and shadow work.",
   "e": "O:sheet-torange.jpg, O:sheet-physics2.jpg, O:sheet-ride2.jpg, O:39-land-town.png, O:sheet-titan-intro.jpg, C:brasswick-spawn.png, C:range-gate.png, C:rock-approach.png, C:riding-shed-rain.png, C:titan-assembled.png"
  },
  "G4": {
   "s": "Authored views are framed well: clock tower, mountain and orrery layer from the opening camera, the intro flyover and the Titan assembly cut are composed, and the east-gate and northern roads and rope bridges lead the eye on. Big Pallet stands in front of the Plumb Heights gate sign, and the town silhouette still reads from outside its gate.",
   "w": "The free camera often frames walls: both reviewers hit it, against the armoury, a shipping container, a tree at the Rock, a gauntlet pillar, the Rock sign and boardwalk underside, and the Gatecrasher's gate wall. Dialogue shots are blocked by the hero's own weapon or shoulder (Odell, Brask), the 15 m Titan is framed at belly height on a phone, and the skyline is a flat painted backdrop.",
   "e": "O:07-talk-odell.png, O:65-complete-1.png, O:44-bigpallet-approach.png, O:sheet-rock-orbit.jpg, O:sheet-titan1.jpg, C:brasswick-spawn.png, C:north-return.png, C:climb-bridge.png, C:rock-hairpin.png, C:riding-shed-rain.png"
  },
  "G5": {
   "s": "Each band reads at a glance by shape, colour and light: Crate Fields' golden grass and derricks, Pallet Docks' freight yard of containers and cranes, Plumb Heights' red-orange quarry with surveying gantries, the Slagworks' hot industrial cut and grey ladles, Rivet Row's building-scale gantries and the Arc Field's cold cyan coils in storm. The western courses each have a sign and a shape.",
   "w": "The Slagworks and Arc Field share the same grey rock walls, and secondary terrain and prop materials repeat between approaches. From some enclosed service roads you have to reach the main landmark before the band is unmistakable, and the western courses at night all collapse into one blue.",
   "e": "media/zone/plumb-heights-p.jpg, media/zone/rivet-row-p.jpg, media/zone/slagworks-p.jpg, media/zone/arc-field-storm-p.jpg, O:sheet-elite1.jpg, C:band-2-docks.png, C:band-3-approach.png, C:band-4-line.png, C:band-5-approach.png, C:band-6-line.png, C:media-places.jpg"
  },
  "G6": {
   "s": "Swing arcs and weapon trails, hit sparks, crit numbers, BROKEN and DODGED tags, Mite landing rings and ram telegraphs, the Warden's laser and red zones, the bow's release, bell sparks and the summit ring all read at walking distance. Rain splashes, roll dust, the riding rings and the fountain's water arcs and ripples finish the world effects.",
   "w": "The effects lean on flat HUD-like decals (rings, arcs) and broad glows and gold flashes more than particles with volume, and several combat and activity beats reuse the same bright rings. Hit flashes are small for robots this size, and in a packed portrait frame the overlays compete with the machine or ground the player needs to read.",
   "e": "O:19-fight-4.png, O:sheet-elite1.jpg, O:sheet-warden.jpg, O:sheet-warden3.jpg, O:sheet-titan2.jpg, C:brasswick-spawn.png, C:riding-shed-rain.png, C:mite-fight.png, C:climb-bell.png, C:bow-draw-touch.png"
  },
  "W1": {
   "s": "Title, a short skippable flyover, a one-line move hint and a waypoint to Odell's yellow '!' 33 m away hand off to a playable square with an orrery and a working street. His first job names the gate, the target and the ring to dodge, and five Crate Mites are waiting just outside the east gate.",
   "w": "The title says 'Meet Yardmaster Odell at the east gate' but he stands past the fountain in the square. The first load shows a lot before the start button, and two Mites jump you the moment you clear the gate, so the first fight starts before you have looked at the band; the gate ambush killed one reviewer at level 1.",
   "e": "O:01-loading-p.png, O:04-intro-sheet.jpg, O:07-talk-odell.png, O:sheet-tmp.jpg, O:sheet-fight1.jpg, C:brasswick-spawn.png, C:odell.png, C:accept.png, C:crate-fields-entry.png"
  },
  "W2": {
   "s": "Six bands L1-18, each with an outpost and a gate elite; a west of distinct trips (range, physics yard, climb course, lake lap, Movers Run, board park, grapple, the Rock); a four-chamber vault, a five-wave gauntlet and the Titan's underground arena. 36 quests, a 155-entry Tally Book (52 cogs, 9 vistas, 19 caches, 5 secrets) and after-hours content fill the 500 m map with varied objectives and scale changes.",
   "w": "Some courses are thin set pieces (the hoverboard park is a concrete pad), and the repeatable east leans on the same camp-and-bounty shape, reconnecting at the next signal post. On foot, much of the ground between western courses is the return leg from the last one.",
   "e": "O:13-map-out-p.png, O:11-questlog-p.png, O:sheet-panels.jpg, O:41-board-p.png, C:w9-ledger.md, C:map-legend.png, C:band-2-docks.png, C:band-4-line.png, C:band-6-line.png, C:play-log.md"
  },
  "W3": {
   "s": "A main chain of about twenty quests from 'First Day on the Yard' to 'Cratefall' across three givers by tier, with reasons in their voice ('put them back in their boxes'). First Day, Mind Your Aim and Waste Not each send you somewhere different before Odell points you at the Gatecrasher; the Grand Tour makes the peaceful courses a parallel route, and bows, titles and the elite gate make the payoffs concrete.",
   "w": "Some steps are chores: 'Waste Not' was complete the moment it was taken (the salvage was already in the pack) and 'Find the Weapon Range' is a walk. Early hand-ins route back through the same portrait conversation with a tap per line, and the long bounty progress bars are more functional than authored.",
   "e": "O:09-accept.png, O:21-turnin.png, O:11-questlog-p.png, C:accept.png, C:first-day-reward.png, C:gatecrasher-quest.png, C:contract-board-live.png, C:w9-ledger.md"
  },
  "W4": {
   "s": "A distinct robot per band (mite, pallet jack, plumb drone, welder, riveter, arc sentry), mixed camps that change roles (a night Pallet Jack with a Drone and Mite; Plumb shots over a Welder group), rares (Rare Plumb Drone, Rare Arc Sentry with a Staticline mechanic), night variants and named elites. Played by hand, Gatecrasher's brood immunity was a real rule, took a fresh L3 Rook to 9 HP and opened a real gate.",
   "w": "Elites as soft gates are soft for strong play: the L6 Big Pallet fell to a level-4 checkpoint kit under the zone's competent bot without taking damage (34 kills, 53 damage taken in that band). Mite packs carry the early bands, and crate-shaped variants at first differ more by plates and thresholds than by silhouette.",
   "e": "O:42-docks-2.png, O:sheet-bp.jpg, O:sheet-riveter.jpg, O:sheet-gaunt1.jpg, C:crate-fields-entry.png, C:band-2-outcome.json, C:band-3-line.json, C:band-5-fight.png, C:band-6-fight.png, C:gatecrasher.webm"
  },
  "W5": {
   "s": "The Vault Warden is a set piece: a named intro card, three phases, drone adds and a phase-3 'strike the lamps in order' puzzle. The Crate Titan has its own lift and hall, assembles itself from crates in a cutscene, and fights in three phases (fist planted, a shield that turns the fight into a pylon run, the exposed core and Meteor Drive) with mite adds; Gatecrasher has a marked gate and a brood rule. All sit behind portals or gates; none is met by accident.",
   "w": "The Titan is hard to read at phone size: the camera holds on its legs and torso, its arms and the giant silhouette go off-frame, the floor tell is hard to read while the camera tracks the upper body, and its first health interval is long. Gatecrasher's camera is squeezed by the wall when it drifts back into the gate.",
   "e": "O:sheet-climb.jpg, O:sheet-warden.jpg, O:sheet-warden3.jpg, O:sheet-titan-intro.jpg, O:sheet-titan1.jpg, O:sheet-titan2.jpg, C:gatecrasher.webm, C:titan-intro.png, C:titan-manual.webm, C:titan-pylon.png, C:titan-watch.ndjson"
  },
  "W6": {
   "s": "A contract board with three rotating bounties (kill counts, timed camp clears, streaks), hunts and wanted posters, camp clears, the guarded supply drop, and a five-wave gauntlet over three sealed courts with named waves ('Swarm', 'Crossfire', 'The Shift Lead', 'The Overseer', 'All Hands') and named mid-elites. The merge ran it through wave 5 in court III: each court plays differently, from small bodies on all sides to hovering shots under Welder pressure.",
   "w": "Ordinary hunts and bounties read as several counters on the same field kill, and bounty kinds repeat band to band. Neither reviewer finished the gauntlet: one stopped after two waves, the other stalled at the court II to III door (see W10).",
   "e": "O:41-board-p.png, O:sheet-gaunt1.jpg, O:sheet-afterclose.jpg, O:sheet-physics.jpg, C:contract-board-live.png, C:gauntlet-wave1.png, C:gauntlet-fighting.png, C:gauntlet-coverage.json, X:pier-jump.json, X:shots/door-through-2.png"
  },
  "W7": {
   "s": "Played by hand: weapon-range dummies and Target Rush (ten targets, 23.45 s), the physics yard's winch, ball and two-crate lock-up (20.98 s), the Summit Climb from wall to ladder to suspended bridges (51.23 s), a full 12-ring riding lap, a grapple swing, the Movers conveyor and a timed hover session. Each course has a sign and records a best time.",
   "w": "Course exits look like walkable lines until a fence or lip stops you, and the second climb bridge needs a jump onto the summit with no cue where you meet it. The riding course gate post snagged the zone's own bot on the horse, and the hoverboard park looks bare.",
   "e": "O:23-dummy-2.png, O:sheet-physics2.jpg, O:sheet-ride.jpg, O:sheet-ride2.jpg, C:target-rush-finish.png, C:physics-two-crates.png, C:climb-bridge.png, C:climb-bell.png, C:horse-finish.png, C:landscape-board.png, media/features/hoverboard-p.jpg"
  },
  "W8": {
   "s": "The Tally Book hints at each find ('High up, on top of something tall, close by Jetty's End'), every band has chests and the map shows '?' for unknown outposts. Played: a cache behind the lock-up gate pays off solving what you can see (140 Scrip), the crow's nest hides a cog for going up, and the summit bell and chest turn the climb into a discovery with a view and a reward.",
   "w": "Several finds sit at the end of a narrow course route and share one cache interaction, and early guidance calls out the course more readily than the side discoveries. No off-route Tally Book find was found by hand by either reviewer.",
   "e": "O:sheet-panels.jpg, O:13-map-out-p.png, C:physics-cache.png, C:climb-nest.png, C:climb-bell.png, C:climb-cache.png, C:play-log.md"
  },
  "W9": {
   "s": "Timed by hand on a fresh save: 24 distinct notices, 22 interaction episodes and four set pieces in 900 active seconds, a median notice gap of 26.1 s and an interaction start every 29.5 s (Codex); about 11 notices, 9 interactions and two set pieces in 17 minutes of save clock (Opus). The supply drop arrives as a set piece around minute 10-11, and the west's courses bring variety back after the starter hunt.",
   "w": "It is front-loaded: 14 of 22 interactions fall in the first five minutes, and later the horse lap, the physics-to-climb approach and the Rock search leave 2-minute notice gaps. The walks between western courses are long (180-440 m waypoints) with little on the way.",
   "e": "C:w9-ledger.md, C:manual-opening.json, C:w9-end.png, O:sheet-physics2.jpg, O:sheet-ride.jpg, W9 table below"
  },
  "W10": {
   "s": "Roads read, the east gate clearly splits town from combat, waypoints route 'via East Gate' or 'via Stable Gate', gates carry band signs with level ranges, and signal posts soften the long return leg. Walks to town, range, physics yard and the docks went through cleanly, and the shipped navigator came back from the hover park through the south gate.",
   "w": "Snags at real decision points, from both reviewers: the trophy wall's direct return line, the Rock's planked approach, the final summit bridge lip, the Movers exit rail and the riding course gate post that stopped the loaner horse. In the gauntlet the waypoint points straight at court III's centre, and that line meets the door's south pier, which stops the hero dead with no slide toward the 5 m door: the zone's bot sat there over 100 s, and the merge reproduced the stop at (47.9, -207.4) and saw jumping not clear it, while a line through the door mouth took 1.9 s. Camera and signage rarely say which walk is valid.",
   "e": "O:55-gaunt-30.png, O:56-gaunt-unstuck.png, O:58-courtC-b.png, O:60-doorC.png, O:27-ride-lap2.png, C:east-gate.png, C:map-travel.png, C:rock-hairpin.png, C:climb-bell.png, C:movers-approach.png, C:bot-walk-1.json, X:pier-jump.json, X:shots/door-direct-2.png, X:shots/door-through-2.png"
  },
  "W11": {
   "s": "The Cratefall supply drop runs on a visible timer with distance and 'Guarded, 3 left', is carried in by drones you can see in the sky, and zone chat talks about it. Its fail branch was seen to play out (the freighter reclaimed an unclaimed drop), so time has a consequence; night elites are announced as sightings, and storm hour and beacons exist.",
   "w": "Both drops a fresh player saw landed deep in the peaceful west, the first about 287 m away during a climb, so the contested landing stayed across the zone and only the countdown and expiry were felt. The timer lives only in the tracker.",
   "e": "O:sheet-physics.jpg, O:sheet-ride2.jpg, O:42-docks-2.png, O:36-chat-p.png, C:climb-nest.png, C:rock-approach.png, C:horse-south-shore.png, C:w9-ledger.md, media/zone/storm-beacon-p.jpg"
  },
  "W12": {
   "s": "Crates are everywhere and mean something: Crate Mites, crate drops, a crate-stacking game on the loading screen, shoving crates into the lock-up, and a 15 m Crate Titan that assembles itself from crates under the hall's clerestory. Brasswick's working orrery states the test-yard identity before the first fight, and the tone is warm and funny ('Mostly Unbitten', 'Forklift Certified').",
   "w": "The repeated camp-clearing beats say less about that identity than the puzzles and the boss, and long course approaches pull attention away from it. The Highland stone-town remaster softens the original orange-grey workshop look the spec asks for.",
   "e": "O:02-loading-a.png, O:sheet-titan-intro.jpg, O:42-docks-2.png, C:brasswick-spawn.png, C:physics-two-crates.png, C:titan-intro.png, C:titan-assembled.png"
  },
  "M1": {
   "s": "Simulated adventurers with names and titles walk the square and fight beside you ('Hollis Brae, Mostly Unbitten'), townsfolk walk routes carrying crates, and zone chat runs Trade, Zone and Group lines that react to the drop, the storm and a Big Pallet sighting. A supply drop arrived and expired without waiting for the player.",
   "w": "Interaction with the adventurers is a canned reply or emote, the trade channel sounds like an economy that you never trade in, and displayed groups are ambient simulation. The adventurers are scattered; neither reviewer saw a group run or one react to an emote.",
   "e": "O:42-docks-2.png, O:36-chat-p.png, O:40-desk-town.png, media/features/adventurers-p.jpg, C:brasswick-spawn.png, C:chat-sent.png, C:climb-nest.png, C:horse-south-shore.png"
  },
  "M2": {
   "s": "Levels 1-20 across six bands of three levels with gate elites, level numbers on every nameplate, yellow '!' and '?' givers, 'New job, level 1' tags in dialogue, and a map that makes the bands and their gate order explicit. The first level-up came with a clear route to level-gated gear and the next elite.",
   "w": "No grey '!' for an outgrown quest and no clear con colours were seen (levels are white numbers). First Day paid 260 XP against 59 XP from its five kills, and the peaceful courses alone took a fresh Rook to level 3, so the opening is quest- and course-led rather than kill-led and the first gate is easy to outlevel.",
   "e": "O:10-after-accept.png, O:21-turnin.png, O:14-map-legend-p.png, C:first-day-reward.png, C:map-legend.png, C:crate-fields-entry.png, C:climb-bell.png"
  },
  "M3": {
   "s": "Brasswick has three quest givers by tier, Armourer Voss, Pim the Tinker, a stable hand, a contract board, a trophy wall and many named folk; givers talk in short lines with personality. Tallyline adds another conversation, supplies, daily work and a signal post at the first hunting ground.",
   "w": "The hub is spread along streets, so a turn-in plus two shops is several walks and conversations. The trophy wall's counters say 'long grind' more clearly than the order to tackle them in.",
   "e": "O:07-talk-odell.png, O:29-armourer.png, O:37-tinker-p.png, O:41-board-p.png, C:odell.png, C:voss-talk.png, C:turnin-menu.png, C:tallyline-post.png"
  },
  "M4": {
   "s": "Accept, track, turn in, abandon and map-pin all worked through the real buttons; Voss sold and slotted a bow after a wire sale, the Tinker sold a permanent upgrade, 'Sell all' cleared salvage, and a quick reply appeared in the live chat channel. Everything worked first time.",
   "w": "Dialogue pages one line at a time with a tap each, slow for return visits, and Odell's quest branch takes several taps through the typewriter and reward flow. Chat offers only preset replies and emotes.",
   "e": "O:09-accept.png, O:30-shop-p.png, O:32-sell-p.png, O:38-tinker-bought.png, O:36-chat-p.png, C:accept.png, C:quest-log.png, C:first-day-reward.png, C:shop-sell.png, C:shop-buy.png, C:chat-sent.png"
  },
  "M5": {
   "s": "Kills drop Scrip, plating and wire that feed tinker upgrades and forge tiers; weapons unlock by level and show their power delta ('+14 on yours'); merchants show real level and material gates, and course rewards and caches feed the same economy.",
   "w": "Course payouts dwarf the fighting economy (31 Scrip after the bow, 521 after Target Rush, 1,611 after the lock-up, before its cache), and Scrip piles up late (over 6,500 at level 18 on the checkpoint path), so purchases stop mattering.",
   "e": "O:30-shop-p.png, O:37-tinker-p.png, O:sheet-titan2.jpg, C:shop-sell.png, C:shop-buy.png, C:target-rush-finish.png, C:physics-two-crates.png"
  },
  "M6": {
   "s": "Fight, XP, level, a new bow, a tinker upgrade, the next band: five kills led to a hand-in, a level, a sale and a weapon before the next trip, and a first session ended on level 2, a new weapon and a permanent upgrade. The same kit can then train at the range, chase a boss hunt or spend a peaceful session for real rewards.",
   "w": "The early payoff is small, course windfalls remove the need to hunt for gear, and the route to the next gate splits across town trips and optional systems. Fights felt easy for a competent player, and the finale is quiet (see P7).",
   "e": "O:21-turnin.png, O:38-tinker-bought.png, C:first-day-reward.png, C:shop-buy.png, C:target-rush-finish.png, C:gatecrasher-quest.png, C:w9-ledger.md"
  },
  "M7": {
   "s": "Ground telegraphs before hits, off-screen red arrows, dodge, counter, break and finisher, and per-elite mechanics with a one-line hint. By hand, the sword kit chains and cancels into a dodge, Gatecrasher's shell and larvae forced target switches and sweeps, a sampled run peaked at two attackers winding up at once, and a kit plus a dodged tell recovered the fight from 9 HP.",
   "w": "Difficulty is low for strong play: under the competent bot Big Pallet at level 4 and the Warden at level 10 cost almost nothing. The gauntlet's first wave drops nine robots at once, terrain and low light can hide the floor tell when a lunge turns the camera, and a later mixed pack can bring attackers from the route in faster than the nameplates explain.",
   "e": "O:19-fight-4.png, O:sheet-bp.jpg, O:sheet-riveter.jpg, C:mite-fight.png, C:landscape-combat.png, C:gatecrasher.webm, C:gatecrasher-late.png, C:band-2-docks.png, C:band-3-line.json, src/world/east.ts WAVES at 5b8326f"
  },
  "M8": {
   "s": "Rook is quick on clear ground; sprint, roll, jump, wall climb, ladder, grapple swing and hoverboard tricks feel distinct. The horse is fast (about 15 m/s, a lap in about 26 s at a gallop), with a gathered jump, response to braking and a riding HUD that drops to two buttons; the loaner cleared all twelve rings.",
   "w": "Snags on gate posts and pillars, and some stairs and bridge lips take several tries to find. The horse's turning radius makes hurdles at the portrait camera's edge hard to line up, and mounting is a walk to the stable before any lap.",
   "e": "O:sheet-ride.jpg, O:sheet-ride2.jpg, O:28-ride-end.png, O:sheet-climb.jpg, C:climb-wall.png, C:grapple-swing.png, C:horse-jump.png, C:horse-finish.png, C:landscape-board.png"
  },
  "M9": {
   "s": "Third person by default with a smooth follow; on desktop a right click is a tap toggle into a first-person sight and a second tap leaves it, and in first-person aim the crosshair, hands and weapon give a clear sightline. The aim button on touch does the same.",
   "w": "the camera rule (third person, first person while the bow is drawn) is missed: a fully drawn bow stays over the shoulder (draw=1, eye=0) and a drawn rifle stays at the hip until you press aim; the first-person frame one reviewer saw in the docks came from the separate aim button, not the draw. In the archive's shooter.ts, adsEye is set only by aim.",
   "e": "C:bow-draw-touch.png, C:desktop-rifle-hip.png, C:desktop-rifle-aim.png, C:desktop-rifle-lowered.png, O:sheet-desk-aim.jpg, O:sheet-elite1.jpg (frame 5, aim button lit), src/systems/shooter.ts lines 167-183 at 5b8326f"
  },
  "M10": {
   "s": "Coverage is wide: a synthesized score with 17 music states (title, town, wild, night, storm, dungeon, gauntlet, boss phases, and per-band explore, combat and elite layers), about 134 SFX ids including footsteps, mounts, handling, combat and separate warning, counter and fail cues for elite and boss mechanics, and 27 ambient loops (market, fountain, clock, lake, rain on metal, docks, slag).",
   "w": "Everything is procedural, and the mix, transitions and impact are unheard: the sound itself is `?` until Jake listens. The score is for coverage only.",
   "e": "src/core/audio/music.ts, src/core/audio/loops.ts, src/core/audio/sfx-*.ts, src/core/audio/director.ts, src/core/audio/director-mech.ts, docs/AUDIO.md at 5b8326f"
  },
  "M11": {
   "s": "Day and night, rain and storm were all seen in play; night-shift robots and night elites appear on the road; after the Titan, 'After Hours' opens backhaul orders, overtime at the portals and the Long Shift. Rotating bounties, personal bests, the trophy wall and the Tally Book give at least three concrete reasons to come back.",
   "w": "Several return goals are long kill counters or solo PB improvements, and the first supply drop can expire while you are across the wall. Neither reviewer played an after-hours mode.",
   "e": "O:sheet-torange.jpg, O:sheet-ride2.jpg, O:sheet-afterclose.jpg, media/features/after-hours-*-p.jpg, C:range-night.png, C:riding-shed-rain.png, C:landscape-elite-approach.png, C:horse-finish.png, C:contract-board-live.png"
  },
  "M12": {
   "s": "Yes, with reservations: the mix of a specific place, consequential field fights and real peaceful activities makes another zone appealing, and the Titan assembling and changing the rules with pylons and vents pays off the opening's small mechanical toys.",
   "w": "The soft difficulty for strong play and an ending that is a dialogue plus a banner would make a player hesitate, and the long conventional camp loop is less distinctive than the time spent solving the yard's problems. Tighter route guidance is needed.",
   "e": "O:sheet-titan2.jpg, O:sheet-afterclose.jpg, C:w9-ledger.md, C:gatecrasher.webm, C:titan-manual.webm, C:titan-proof.jpg, C:titan-watch.ndjson"
  },
  "A1": {
   "s": "Rook reads at running distance: a readable face, blue layered armour and plates, a draped rust cloth cape, a belt bag, and the loadout shown on the back (sword, spear, bow, rail rifle). The bow and sword take distinct poses and show on the model.",
   "w": "The armour is a little plasticky up close, with large flat panels simpler than the town's stonework, and the cape clips through the back weapon. Early gear changes show mostly as weapons while the body silhouette stays fixed.",
   "e": "C:brasswick-spawn.png, C:character.png, C:bow-draw-touch.png, C:mite-fight.png, O:sheet-physics2.jpg, O:33-char-p.png, O:56-gaunt-unstuck.png"
  },
  "A2": {
   "s": "Starts and direction changes read through Rook's body and cape, with a lean into runs, roll dust, mounting and riding poses, separate wall and ladder climb poses, a jump that lands into a clear stance and a grapple that carries momentum through its release.",
   "w": "Wedged against a wall the hero holds a climbing pose while rising in place, tight start-stop turns slide the planted foot, and the wall-to-platform handoff and hops over low furniture are abrupt. Neither reviewer saw feet adapt to slopes.",
   "e": "O:55-gaunt-30.png, O:sheet-climb.jpg, O:sheet-ride.jpg, C:north-road.png, C:climb-wall.png, C:climb-top.png, C:grapple-release.png, X:door-direct-2.png"
  },
  "A3": {
   "s": "Rook plants into the heavy sword swing, follows through on a lunge and has a separate crouched reset out of the dodge; broad trailed swings, spear thrusts, the drawn bow, crossbow shots and Welder hits separate windup, contact and reaction on video. Hit numbers, BROKEN breaks and a death to a grey 'DOWN' screen round it out.",
   "w": "Hit reactions on robots are small and hit-stop is not obvious in stills. Root motion can carry the sword on a short trip round an enemy and swing the camera, and fast tap chains repeat their cadence quickly on big health pools.",
   "e": "C:mite-fight.png, C:bow-draw-touch.png, C:gatecrasher.webm, C:band-3-fight.png, C:band-4-fight.png, O:19-fight-4.png, O:sheet-elite1.jpg, media/clips/sword-string-finisher.mp4, media/hud/death-l.jpg"
  },
  "A4": {
   "s": "Each robot has its own silhouette at combat distance: a crate on spider legs, a tracked forklift pallet jack, a hovering drone with a plumb bob, a bulky welder, a tripod arc sentry. Gatecrasher scales the Mite's hinge-and-lid logic into a readable boss, and the Warden and the Crate Titan are detailed and chunky.",
   "w": "Materials repeat (the same crate texture on many kinds), rare and night variants rely on colour and attachments at first glance, and busy, similarly rusted surroundings hide some smaller parts.",
   "e": "O:19-fight-4.png, O:sheet-elite1.jpg, O:sheet-riveter.jpg, O:sheet-warden.jpg, O:sheet-titan1.jpg, C:gatecrasher-brood.png, C:band-2-docks.png, C:band-4-fight.png, C:titan-intro.png"
  },
  "A5": {
   "s": "Mite lids wind up before their pounces and land on a ring, Pallet Jacks charge from a distinct posture behind a cone, Welder windups make the tool head the danger, sentries charge a coil and the Warden fires a tracked laser. Gatecrasher shelters behind larvae, opens, flinches and breaks apart with a visible change of motion and state.",
   "w": "Idles and deaths are quick, small attacks get lost in grass or when the camera cuts against the gate, and ordinary impacts share a short stagger-and-spark response.",
   "e": "C:gatecrasher.webm, C:band-2-docks.png, C:band-4-fight.png, O:sheet-bp.jpg, O:sheet-warden3.jpg, media/clips/elite-gatecrasher.mp4, media/combat/elites/big-pallet.jpg"
  },
  "A6": {
   "s": "Each giver is recognisable at a glance by face, hat, colour, apron and posture (Odell's flat cap and vest, Voss's beard and apron, Brask's red cap and pauldron), and the townsfolk vary. Close portraits go further than a recycled head with a floating marker.",
   "w": "Faces are photo textures on low-poly heads and bodies: Odell's head shows a visible seam where it meets his collar, clothing textures are blurry, hands and shoulders are angular, and Brask reads toon-like beside him, so the NPCs do not share one style. Checked in both drafts' close-ups.",
   "e": "O:21-turnin.png, O:07-talk-odell.png, O:65-complete-1.png, C:odell.png, C:voss-talk.png, C:first-day-offer.png"
  },
  "A7": {
   "s": "Town NPCs walk routes carrying crates, adventurers fight, and givers turn toward you, nod and move mouth, head and arms in the dialogue camera, with distinct stances for Odell and Voss.",
   "w": "Dialogue poses are stiff and small lip and eye loops are easy to spot in the close camera; repeat visits show few new reactions. At the Cratefall turn-in the hero stood inside Brask, heads overlapping.",
   "e": "O:sheet-complete.jpg, O:sheet-afterclose.jpg, O:06-odell.png, C:odell.png, C:voss-talk.png, C:first-day-offer.png"
  },
  "A8": {
   "s": "The loaner horse has a textured head, bridle, saddle and tack, distinct gaits, a collected takeoff and a clean landing, and gallops at speed. The hoverboard has its own silhouette with lean, jump and airborne motion that carried through rotation to landscape.",
   "w": "Seen from behind for the whole ride, the horse's body is smooth and plasticky with blocky legs, well below the hero and the robots. It can hold an awkward stalled gait at a hurdle, and tight board turns show the lean loop.",
   "e": "O:sheet-ride.jpg, O:28-ride-end.png, media/features/horse-p.jpg, C:horse-mounted.png, C:horse-track.png, C:horse-jump.png, C:horse-finish.png, C:landscape-board.png"
  },
  "U1": {
   "s": "A slow in-engine render of the brass armillary over the square, a large Cratefall wordmark, a clear 'Enter Brasswick' with the first goal under it, settings and a camera choice before entering. It sets the tone.",
   "w": "The goal line sends you to the east gate while Odell stands in the square, and the view selector is much quieter than the primary button.",
   "e": "O:01-loading-p.png, C:title-desktop.png, C:title-continue.png, C:brasswick-spawn.png"
  },
  "U2": {
   "s": "Detailed and worth watching: the square's clockwork art, rotating local tips, a playable crate-stacking mini game, and progress by real work (engine, cast and robots, painted surfaces, building the zone) with sizes and 'saved for offline play'.",
   "w": "The background painting reads as AI concept art, the file and byte breakdown fills the lower half on a phone, and the flat arcade crate and hook have less material than the scene behind them.",
   "e": "O:02-loading-a.png, O:02-loading-b.png, C:loading-attempt.png, C:loading-portrait.png"
  },
  "U3": {
   "s": "Exploring is clean: minimap, menu, chat badge, one waypoint and the thumb cluster; HP and contextual buttons come back with combat, the primary is visually first, the lower centre stays readable, and riding drops to two buttons.",
   "w": "Quest, event, bounty and loot lines all stack in the upper portrait view (the Grand Tour alone is six lines, plus the Cratefall timer); combat stacks cooldown numbers round the attack button; late game the phone cluster reaches nine to eleven buttons. Stale state lingers: a practice target stays selected after its course, and on the Gatecrasher kill 'GATE SEALED, defeat Gatecrasher' still shows while the quest says hand in.",
   "e": "O:36-chat-p.png, O:sheet-warden3.jpg, O:sheet-rock-orbit.jpg, O:sheet-afterclose.jpg, C:brasswick-spawn.png, C:mite-fight.png, C:riding-shed-rain.png, C:gatecrasher-result.png, C:portrait-combat-layout.json"
  },
  "U4": {
   "s": "Measured in emulation (per the anchor, `?` for every lane): portrait and landscape share slots; seven visible combat actions in 402x874 portrait and six in 874x402 landscape melee early on, primary about 76 px portrait and 72 px landscape (about 150 of 874 device px), secondaries 44-50 px; minimap top right in portrait, top left in landscape.",
   "w": "Late game the cluster holds 9 to 11 buttons, over the seven-button budget; in landscape the waypoint label overlapped the tracker's first line; 'Esc' and 'Space' keyboard chips show on touch panels; course, combat and shooter contexts change the thumb population. Touch feel, safe-area cutouts and grip are unmeasured.",
   "e": "C:portrait-combat-layout.json, C:landscape-combat-layout.json, C:band-4-fight.png, C:landscape-combat.png, C:landscape-board.png, O:39-land-town.png, O:sheet-afterclose.jpg, O:sheet-rock-orbit.jpg, media/hud/busy-fight-l.jpg"
  },
  "U5": {
   "s": "At 1440x900 a full MMO desk: chat pane with tabs and quick replies, a numbered and lettered hotbar with key labels, unit frame, XP bar, minimap with clock and zone, tracker and a micro menu. The centre leaves aiming room, and a weapon change reuses the same hotbar slots.",
   "w": "Tracker text is very small at 1440x900; late pursuit fills the right side with the quest list and a bounty, and the fixed chat pane repeats battle lines that also show as toasts.",
   "e": "O:40-desk-town.png, media/zone/skyline-from-town-d.jpg, C:desktop-ranged-hip.png, C:band-2-outcome.png, C:desktop-layout.json"
  },
  "U6": {
   "s": "Round, north-up, with facing, roads, buildings, terrain classes, quest diamonds and robot dots, the zone name under it, and a colour language that matches the map; it reads in either phone orientation.",
   "w": "Small at phone size (72 px) and busy in Brasswick and at the blast wall where posts and pins crowd; interiors show nearly nothing, and an off-road or gate route still needs the big map or the waypoint.",
   "e": "O:06-odell.png, O:19-fight-4.png, O:47-vault-a.png, C:brasswick-spawn.png, C:range-gate.png, C:landscape-combat.png"
  },
  "U7": {
   "s": "Bands with level ranges and colours, roads and trails, locked gates, '?' for unknown posts, objectives, a legend, zoom, the tracked quest and signal-post travel (Tallyline's mast took a fresh Rook home). Scored as a zone map, capped at 8.",
   "w": "Zoomed in it blurs and loses your position, the portrait layout leaves a large empty band, the legend and travel sheets cover much of it in portrait, and dense clusters round town and the wall need a zoom or a tap.",
   "e": "O:13-map-out-p.png, O:14-map-legend-p.png, O:12-map-p.png, O:59-gauntlet-map.png, C:map-portrait.png, C:map-legend.png, C:map-travel.png"
  },
  "U8": {
   "s": "A portrait card with title and XP, attributes that say where each comes from ('Pim's plate lining adds more'), equipment slots, loadout, perks and records tabs; a 16-slot pack with clear illustrated stacks, item values, occupancy and a sort, reused by Voss's sell screen.",
   "w": "Important stat and equipment detail sits below the fold in portrait, the empty pack wastes space, and the gear tab and item details need a tap to discover.",
   "e": "O:sheet-panels.jpg, C:character.png, C:bag.png, C:shop-sell.png"
  },
  "U9": {
   "s": "The next step is always named with a waypoint ('via East Gate, 38 m'), the ready state switches to 'Return to Yardmaster Odell', gate-aware waypoints pick the right exit, and the log shows objectives, rewards, track, map and abandon.",
   "w": "Multi-step quests and bounties flood the small tracker, the one tracked branch lets the other goals recede, and states go stale or early: the vault tracker showed 'Vault Warden defeated' before he was, and the gauntlet waypoint points straight at the court centre through a pier.",
   "e": "O:11-questlog-p.png, O:16-eastgate.png, O:47-vault-a.png, C:quest-log.png, C:range-gate.png, C:mite-fight.png, X:door-direct-2.png"
  },
  "U10": {
   "s": "Chat rests as an icon with a badge and opens to channel tabs, scrollback and quick replies; shops are quick, with level locks, power deltas and selling one, a stack or one-tap 'Sell all'.",
   "w": "Open chat covers the bottom half in portrait and hides most reply chips without a sideways scroll, the armoury is a long scroll of descriptions, prices and locks, and the Supplies tab sells one item.",
   "e": "O:36-chat-p.png, O:30-shop-p.png, O:32-sell-p.png, C:chat-sent.png, C:shop-weapons.png, C:shop-buy.png, C:shop-sell.png"
  },
  "U11": {
   "s": "Hints come once and in context ('Getting around', 'Cyan buttons are skills', dodge, ranged draw), elite mechanics get a one-line tip, and the player page carries no debug chrome (dev controls only on the ?dev launch).",
   "w": "'Esc' and 'Space' keyboard chips show on phone panels, a first-use hint can land while the top slot is already busy, the last Rush Target or Training Dummy can stay on the HUD after leaving, and resuming a save in the Slagworks or Arc Field shows a 'Brasswick, The Proving Yard' place card.",
   "e": "O:04-intro-sheet.jpg, O:46-vault-portal.png, O:sheet-titan-intro.jpg, O:30-shop-p.png, C:brasswick-spawn.png, C:mite-fight.png, C:bow-draw-touch.png, C:horse-track.png"
  },
  "P1": {
   "s": "No grid floors, size stencils or grey stand-ins anywhere either reviewer played: the town is fabricated stone with lit windows and object-specific surfaces, and course stripes, chalk lines, loot props and portal signs all have a player-facing purpose.",
   "w": "A few things sit a grade below: the skyline is a painted card with a plain, smeared-texture block wall in front of it, the vault's and courses' signs are pixel-font text on walls, the hoverboard park and some course pads are plain concrete, long grass surfaces are flat, and the loading mini game uses simple arcade art.",
   "e": "media/zone/skyline-from-town-d.jpg, O:sheet-vault1.jpg, media/features/hoverboard-p.jpg, C:brasswick-spawn.png, C:range-night.png, C:hover-approach.png, C:loading-portrait.png, C:media-places.jpg"
  },
  "P2": {
   "s": "One Highland look across town, bands and UI: stone, riveted steel, workshop lettering and bright mechanical cues agree across buildings, machinery, vendors and the world map, and the range, riding rail and pressure-plate puzzle look built for how they play.",
   "w": "Several things do not sit right, seen in both drafts' captures: photo-faced NPCs with a head-collar seam beside toon-like ones, the hero's weapon or head blocking the dialogue camera, the hero standing inside Brask at the final turn-in, AI-looking loading art, cramped camera compositions at the Rock sign, riding shed and course edges, and reward and prompt states that keep stale context.",
   "e": "O:07-talk-odell.png, O:21-turnin.png, O:65-complete-1.png, O:02-loading-a.png, O:sheet-afterclose.jpg, C:odell.png, C:voss-talk.png, C:rock-hairpin.png, C:gatecrasher-result.png"
  },
  "P3": {
   "s": "The town holds up from many angles; walking away from the hero angle showed convincing facades, side lanes, course backs, silhouettes from both sides of the wall and a dressed climb from below, and band entrances are dressed. A four-direction orbit at the Titan lift held up with worked masonry, crate dressing and a clear portal.",
   "w": "The backs and sides of many routes are broad grass or concrete with much less detail than the fronts, open band floors are sparse, and the vault's rooms repeat. The orbit's own lift walls are plain repeated stone; at the Rock approach a plausible angle exposes planks from below, and a tree fills the frame there.",
   "e": "O:sheet-rock-orbit.jpg, O:sheet-vault1.jpg, O:46-vault-portal.png, C:west-gate.png, C:north-return.png, C:rock-boardwalk.png, C:climb-bridge.png, C:arena-orbit.jpg, C:media-places.jpg"
  },
  "P4": {
   "s": "Physics toys behave: the ball stays in its channel, two heavy crates each depress a plate before the lock-up gate opens, the horse pulls up at an obstacle and jumps on retry, missed Movers jumps reset to the last pad without damage, and hits, rolls and knockback never floated.",
   "w": "Collision snags are common and stop the capsule dead instead of sliding it: the bridge lip, the Rock steps, the riding-course gate post (horse), and the court II to III gauntlet pier, where the merge reproduced the reviewer's wedge at (47.9, -207.4) by walking the waypoint's straight line. The camera clips into walls and foliage or hides behind signs and beams, and the hero clipped into Brask.",
   "e": "O:55-gaunt-30.png, O:60-doorC.png, O:sheet-afterclose.jpg, O:27-ride-lap2.png, O:44-bigpallet-approach.png, C:physics-lever.png, C:physics-two-crates.png, C:physics-cache.png, C:horse-jump.png, C:movers-recovery.png, C:rock-hairpin.png, X:door-direct-2.png, X:pier-jump.json"
  },
  "P5": {
   "s": "No console or page errors in about two hours of play on one lane, an empty error log on the other, and none in the merge's gauntlet session. The production build loaded, rotated between three layouts, crossed the zone and entered an interior; saves resumed after each reload, and normal combat defeats returned the hero to safety at full health.",
   "w": "One lane left a gauntlet run stuck 'between' waves 4 and 5, reporting the hero outside the sealed courts; the merge did not reproduce a way out by play (the door wedge is real, see W10), and the code stands the run down once the player walks about 33 m away, so it is a lost run rather than a hard lock. A wrong 'Brasswick, The Proving Yard' place card shows on resume in the Slagworks or Arc Field, and expired prompts (GATE SEALED, practice targets) mislead. Backgrounding and long sessions are only sampled.",
   "e": "C:build.log, C:opening-errors.txt, C:bot-walk-2.json, C:defeat-probe.json, C:respawn-live.png, C:arena-entry.json, O:58-courtC-b.png, O:60-doorC.png, X:pier-jump.json"
  },
  "P6": {
   "s": "Measured headless, not on a phone: the built-in overlay gave 60.0 fps over 30 s in portrait (p50 and p95 16.7 ms, no frames over 25 ms) peaking at 254 draw calls, 905k triangles, 447 MB heap at quality high; a second sample at quality medium in town at night gave a 16.6 ms median, 19.2 ms p95, 20.8 ms worst, 245 draw calls, 1.28 M triangles, 1,051 geometries, 122 textures and a 471 MB JS heap.",
   "w": "Shared-machine headless Chrome, not the phone; the 450-470 MB heap is large for a phone. Frame rate on the device stays `?` until Jake plays it.",
   "e": "C:perf-portrait.txt, Opus play log in-page measurement"
  },
  "P7": {
   "s": "Death and restart work: the gate ambush killed a fresh level-1 Rook ('DOWN, returning to safety', full health in town), and a staged Arc Field defeat restored full HP at the safe post. The fresh save reached the first elite and band 2 through real play, and from the zone's titan checkpoint both reviewers beat the Titan (destruction banner, strongbox) and handed in Cratefall, opening After Hours.",
   "w": "No reviewer ran fresh to the boss; both used the zone's own checkpoint cheats, and the zone's QA record (AAA-PLAN, 2026-11-26) shows only a fresh x10-XP Titan clear at an older SHA (4060d00). The 'zone complete' moment is a quiet dialogue plus an 'After Hours' banner, with the hero standing inside Brask, no card and no fanfare.",
   "e": "O:sheet-tmp.jpg, media/hud/death-l.jpg, O:sheet-titan2.jpg, O:sheet-complete.jpg, O:sheet-afterclose.jpg, C:manual-opening.json, C:gatecrasher-result.png, C:defeat-probe.json, C:respawn-live.png, C:titan-clear.png, C:titan-complete.png, C:titan-final.json, src/docs/AAA-PLAN.md"
  }
 },
 "verdict": "Cratefall at 5b8326f is a fun MMO zone in miniature and close to the bar: a busy, charming hub where every system works, simulated adventurers and chat that make it feel inhabited, six bands that read at a glance, a west of peaceful toys with real payoffs, a supply-drop happening with a fail branch, and boss fights with rules worth reading. What stops it being nailed is polish at the seams: colliders that stop you dead at decision points (the gauntlet's court door worst of all), a camera that fills with walls and cannot frame the Titan, elites and early rewards that outrun the gates, a phone HUD that outgrows its button budget and keeps stale prompts, NPC faces in two styles, and an ending that whispers. Fix the snags and the camera first, then the difficulty and reward curve; those move the fun most.",
 "top_strengths": [
  "A real MMO hub and loop where every verb works first time: three tiered quest givers, Armourer Voss, Pim's permanent upgrades, a contract board with rotating bounties and a trophy wall; accept, track, turn in, buy, sell, chat and signal-post travel all worked through the real buttons.",
  "Boss set pieces with rules worth reading, none met by accident: Gatecrasher's brood immunity (earned by hand at L3, down to 9 HP), the Vault Warden's three phases and lamp puzzle, and the Crate Titan assembling from crates and turning into a pylon run.",
  "A west of distinct peaceful toys with real payoffs and PBs: Target Rush, the ball-and-crate lock-up and its cache, the Summit Climb with its bell and hidden cog, a 12-ring lake lap, grapple, Movers Run and a hoverboard session.",
  "A world that moves without you: named adventurers fighting beside you, chat that reacts to the drop and the storm, a supply drop carried in by visible drones with a timer and a fail branch, and day, night, rain and storm in one session.",
  "A first frame and a pillar that land: Brasswick's working orrery and bell tower, six bands that read at a glance, and crates as the zone's idea from the loading-screen mini game to the 15 m Crate Titan."
 ],
 "top_gaps": [
  "Traversal snags at decision points (W10, W6, M8, P4): the gauntlet's waypoint line meets the court II to III pier and stops the hero dead (the zone's bot sat there 100+ s; the merge reproduced it); the Rock steps, the final summit bridge lip, the Movers rail and the riding-course gate post do the same.",
  "Fights and rewards outrun the gates (W4, M7, M5, M6): Big Pallet (L6) fell to a level-4 kit without damage under the competent bot, and the first rush and lock-up turn 31 Scrip into 1,611 before the next combat purchase matters.",
  "The camera in tight spaces and big fights (G4, W5, P4): walls, trees, signs and pillars fill the portrait frame, the Titan is framed at belly height, and the hero's weapon blocks the dialogue shot.",
  "Eastern camps repeat one objective (W2, W6, W12): give more bands a short job that changes how a camp plays, and drop chores like 'Waste Not' completing on accept.",
  "The phone HUD outgrows its budget and keeps stale state (U3, U4, U9, U11): 9 to 11 thumb buttons late game, a six-line tour tracker plus timer, bounty and loot lines, 'GATE SEALED' after the Gatecrasher kill, a vault tracker that reports the Warden dead early, the wrong place card on resume, and a title that sends you to the east gate for Odell.",
  "A quiet ending (P7, M6, M12): handing in Cratefall is a dialogue and an 'After Hours' banner with the hero standing inside Brask; no zone-complete card, no fanfare.",
  "Supply drops land out of a fresh player's reach (W11, M1): both drops one reviewer saw fell deep in the west, the first 287 m away mid-climb, so only the countdown and expiry were felt.",
  "NPC faces in two styles (A6, A7, P2): photo-textured faces on low-poly bodies with a head-collar seam beside toon-like NPCs, stiff dialogue poses.",
  "the camera rule (third person, first person while the bow is drawn) (M9): a drawn bow or rifle stays over the shoulder; first person comes only with the separate aim button.",
  "Uneven dressing away from town (G2, P1, P3): the vault's repeated rooms and pixel-font wall words, the bare hoverboard park, a sparse Slagworks floor, plain course backs and a painted skyline card."
 ],
 "fix_first": [
  "No P criterion scored 0-2.",
  "Broken traversal: the gauntlet's court II to III door. The south pier near (48, -207) sits on the waypoint's straight line and stops the hero dead with no slide, and jumping does not clear it; make the pier slide the capsule or route the waypoint through the door mouth. One lane reported a run left stuck between waves 4 and 5 with the hero outside the courts; the merge could not reproduce a way out, but it needs a re-check.",
  "Broken traversal (minor): the riding-course gate post near (-120, 81) stops a mounted rider; the Rock's planked approach and the final summit bridge lip need a visible line or a cue for the jump.",
  "Stale or wrong state: clear 'GATE SEALED, defeat Gatecrasher' on the kill, clear practice targets after Target Rush, fix the vault tracker that reports the Warden defeated early, and the 'Brasswick' place card on resume outside town.",
  "the camera rule (third person, first person while the bow is drawn): make drawing a ranged weapon go first person, keeping the right-click toggle that already works."
 ]
}
```

## Round 1 to round 2

Round 1 merged `26d30fc`; round 2 merged `5b8326f`. Round 1's review
was read only after every round 2 score was set.

| Category                         |  R1  |  R2  | Change |
|----------------------------------|-----:|-----:|-------:|
| G Graphics                       | 7.67 | 7.17 |  -0.50 |
| W Good zone, content, world      | 7.42 | 7.58 |  +0.17 |
| M Good and fun MMO               | 7.17 | 7.50 |  +0.33 |
| A Well animated, well detailed   | 6.88 | 6.88 |   0.00 |
| U UI and HUD                     | 6.80 | 7.40 |  +0.60 |
| P Polished, no slop              | 6.50 | 6.33 |  -0.17 |
| **Overall**                      | 7.07 | 7.14 |  +0.07 |

25 criteria moved: 16 up, 9 down, none by more than 2.

Up the most:

- **M7 6 to 8.** Round 1 saw three or more attackers as normal; round 2
  sampled at most two winding up at once and a fair Gatecrasher by hand.
- **U11 5 to 7.** Round 1's green FPS readout for every player is gone,
  and hints no longer arrive several a minute.
- **U3 5 to 6.** No FPS counter, chat lines or lingering "Tuning found"
  badge in quiet play; the tracker and late button count still crowd it.
- **W9 6 to 7.** Round 1's HUD log never ebbed (16 lines a minute);
  round 2 counted notices by the anchor and found real lulls.
- **M2 6 to 7.** Same quest-led XP, but levels, gates and the band map
  read more clearly; con colours and grey "!" are still missing.

Down the most:

- **A6 7 to 5.** Round 1 saw one shared rig with similar faces; round
  2's close-ups show photo-textured faces with a head-collar seam
  beside toon-like NPCs.
- **G4 7 to 6.** The camera still crams into walls, and now the
  dialogue shots are blocked by the hero's own weapon and the Titan is
  framed at the belly.
- **P2 7 to 6.** The new photo-faced NPCs, the hero inside Brask and
  stale prompts are more slop than round 1's concrete backs.
- **M9 7 to 6.** The same miss (first person only on aim, not on the
  draw), now scored by the round 2 anchor that calls it a the camera rule (third person, first person while the bow is drawn) miss.
- **W10 6 to 5.** The snags remain, and the gauntlet's court II to III
  pier now stops the hero dead on the guided line.
