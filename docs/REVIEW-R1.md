# Zone review, round 1: Cratefall

The [Highland Foundry follow-up](highland/REMASTER.md) shows the playable changes against this review.

> Written by: Claude (Opus 5.5, merger). Drafts by Claude (Opus 5.5)
> and Codex (GPT 6.2 sol), each blind.

A review of this game as an MMO zone, made 2026-12-01 at commit
`26d30fc`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next.

| Field   | Value                                                    |
|---------|----------------------------------------------------------|
| Zone    | Cratefall: The Proving Yard (Showcase zone)              |
| Side    | cleanroom                                                |
| Repo    | ~/projects/game-demos/showcase-zone-clean-room           |
| SHA     | 26d30fcb348449077632d7ba2daedcae1879bcee (both drafts)   |
| Status  | clean and level with origin/main when both lanes began   |
| Authors | an Opus and a Codex draft, merged by Claude              |
| Date    | drafts 2026-11-30 to 12-01; merge 2026-12-01             |
| Overall | 7.07 / 10, 2 criteria `?`                                |

Both drafts reviewed the same SHA, so there is no newer one to prefer.
No criterion differed by 3 or more; three criteria had a `?` on one or
both sides (U4, P6, P7) and are settled below, and three two-point gaps
with a factual conflict between the drafts (M9, W7, U7) were checked
against the captures and the zone's code too. No browser was opened for
the merge (the machine's browser slots were busy); everything here is
settled from the two lanes' captures, logs and the zone's source at the
SHA.

**Evidence paths.** `O/`, `C/` and `X/` are the Opus reviewer's
shots, the Codex reviewer's captures and the Codex reviewer's logs and
state dumps; they are kept outside this repo. `M/` is this repo's
`docs/media/` and `Z/` is this repo, both at the commit above.

## How it was played

**Opus.** Production build (`vite build` + `vite preview`), phone
portrait 402x874 with touch emulated by the zone's
`tools/playtest/init.js` (`?pt=touch`), landscape 874x402, desktop
1440x900 with real CDP mouse clicks. First 15 minutes by hand on a fresh
save, with a notice logger recording every HUD text line. Then `?dev`
checkpoints for one fight in every band (L4, L7, L10, L13, L16), Big
Pallet (killed), Foreman Unit 7 (engaged), the Vault Warden (killed,
three phases) and the Crate Titan twice (a clumsy fight loop died to it;
then the zone's competent bot had it at 45 % in phase 2 when the session
was killed from outside). Every screen opened.

**Codex.** Vite dev server, same three viewports. First 15 wall minutes
by hand on an empty save, continued to 900 game seconds; died once on
the first gate approach. Then checkpoint saves reloaded without `?dev`
for fights at L4, L7, L10, Shift Boss Slag at L12 (died), L13 and L16
plus Gauntlet wave 1. The Titan was entered by hand from the L18
checkpoint and finished by the zone's bot: killed in 226 game s,
strongbox, Cratefall turned in. Two fresh boost-50 runs reached L7 and
L8 before outside kills of the server. Played Target Rush, the ball run,
the Rock's secret and the horse course. Every screen opened.

## Scores

| Id  | Criterion                  | Merged | Opus | Codex |
|-----|----------------------------|-------:|-----:|------:|
| G1  | Look and feel              |      8 |    8 |     8 |
| G2  | Detail of the zone         |      7 |    7 |     8 |
| G3  | Light and image            |      8 |    8 |     8 |
| G4  | Composition                |      7 |    7 |     7 |
| G5  | Biomes look distinct       |      8 |    8 |     8 |
| G6  | Effects                    |      8 |    8 |     7 |
| W1  | First five minutes         |      8 |    8 |     8 |
| W2  | Zone depth                 |      8 |    8 |     8 |
| W3  | Zone quests                |      8 |    8 |     7 |
| W4  | Zone enemies               |      7 |    7 |     7 |
| W5  | Special bosses             |      8 |    8 |     8 |
| W6  | Combat activities          |      7 |    7 |     8 |
| W7  | Non-combat activities      |      7 |    6 |     8 |
| W8  | Exploring pays             |      8 |    7 |     8 |
| W9  | Density and flow           |      6 |    6 |     7 |
| W10 | Built well                 |      6 |    6 |     6 |
| W11 | Happenings                 |      8 |    8 |     8 |
| W12 | Pillars and signature      |      8 |    8 |     8 |
| M1  | Feels alive                |      8 |    8 |     8 |
| M2  | Levels and bands           |      6 |    7 |     6 |
| M3  | A hub                      |      8 |    8 |     8 |
| M4  | Systems work               |      7 |    8 |     7 |
| M5  | Loot and economy           |      7 |    7 |     7 |
| M6  | Core loop                  |      7 |    8 |     7 |
| M7  | Combat is fun and fair     |      6 |    7 |     6 |
| M8  | Movement and mounts        |      7 |    7 |     7 |
| M9  | Camera controls            |      7 |    8 |     6 |
| M10 | Audio (coverage)           |      8 |    7 |     8 |
| M11 | World systems and return   |      8 |    8 |     8 |
| M12 | Verdict                    |      7 |    7 |     7 |
| A1  | Main character model       |      7 |    7 |     7 |
| A2  | Main character motion      |      6 |    6 |     7 |
| A3  | Combat animations          |      7 |    7 |     8 |
| A4  | Enemy models               |      8 |    8 |     8 |
| A5  | Enemy animations           |      7 |    7 |     7 |
| A6  | NPC models                 |      7 |    7 |     7 |
| A7  | NPC animations             |      6 |    6 |     6 |
| A8  | Mounts and creatures       |      7 |    6 |     7 |
| U1  | Title screen               |      8 |    8 |     8 |
| U2  | Loading screen             |      8 |    8 |     8 |
| U3  | HUD minimal                |      5 |    5 |     5 |
| U4  | HUD on the phone           |      ? |    7 |     ? |
| U5  | HUD on desktop             |      7 |    8 |     7 |
| U6  | Minimap                    |      6 |    7 |     6 |
| U7  | World and zone map         |      7 |    8 |     6 |
| U8  | Character and inventory    |      8 |    8 |     7 |
| U9  | Quest HUD and log          |      7 |    7 |     7 |
| U10 | Chat and shop UI           |      7 |    8 |     7 |
| U11 | Hints once; no dev chrome  |      5 |    6 |     5 |
| P1  | No placeholder             |      7 |    7 |     8 |
| P2  | No slop                    |      7 |    7 |     7 |
| P3  | Every seen m2 polished     |      6 |    6 |     6 |
| P4  | Physics works              |      6 |    6 |     6 |
| P5  | Stability                  |      7 |    7 |     7 |
| P6  | Frame rate                 |      ? |    ? |     ? |
| P7  | Sanity check of done       |      6 |    6 |     ? |

### G: Graphics

**G1 Look and feel: 8.**
Strength: A clear, owned toy-workshop style: chunky stylised hero,
orange tile roofs, the Brasswick clock tower, cyan neon and hazard
stripes. It wows from the title's live 3D town and the opening fly-over
over cranes and cargo drones, and holds at night on the neon Blast Wall;
nothing reads as AI-concept slop.
Weakness: The cliffs and crags are broad, flat-faced low-poly blocks
with a stretched, blurry rock texture, and the west yards fall back to
bare concrete slabs, so the style is nailed in town and thinner at the
edges. Cold blue night spill can flatten faces and surfaces in narrow
scenes.
Evidence: O/p-01-title.png, O/p-04-open-8.png, O/d-01-title.png,
O/p-35-drop.png, O/b3-strip.jpg, C/02-start.png, C/03-first-frame.png,
C/04-arrival.png, C/80-cave-squeeze.png, C/media-world-board.jpg

**G2 Detail of the zone: 7.**
Strength: Brasswick is dense: relief cobbles, weathered stucco and roof
tile, shop signs, stalls, string lights, forge, benches, scaffolds and
leaf litter. The fields carry crates, outpost stalls, derricks,
smelters, signal towers and pallet racking that look like things people
use.
Weakness: The west courses (Physics Yard, hoverboard park) are wide flat
concrete pads with a few props and long uninterrupted surfaces, and
rocks seen close (Plumb Heights, the Rock) are one stretched texture on
a big polyhedron. Repeated cliff strata and barriers show once you leave
the dressed routes.
Evidence: O/p-08-quest-tracked.png, O/p-30.png, O/p-40-post2.png,
O/b3-strip.jpg, C/04-arrival.png, C/65-physics-yard.png,
C/73-physics-orbit-e.png, M/zone/west-physics-yard.jpg,
M/zone/west-hover-park.jpg, M/zone/brasswick-market.jpg

**G3 Light and image: 8.**
Strength: A real day cycle (noon, dusk, starry night in under ten
minutes), rain with splash rings and wet reflective cobbles, warm lamp
pools, clock lights and neon bloom at night. Shadows sit the hero and
robots on the ground and the warm sun makes the town's shapes read.
Weakness: The dusk-to-night grade swings to a heavy purple-blue that
flattens the fields, and very bright emissives erase local contrast.
Bloom plus the red low-health vignette can wash a fight out, and cave
walls collapse to one dark or cyan value when the camera closes in.
Evidence: O/p-17.png, O/p-31.png, O/p-35-drop.png, O/l-02-fight.png,
O/b4-strip.jpg, C/03-first-frame.png, C/65-physics-yard.png,
C/82-grotto-visible.png, M/zone/brasswick-storm.jpg,
M/zone/slagworks-dusk.jpg

**G4 Composition: 7.**
Strength: The title, the opening fly-over, the main street to the blast
gate and the Titan intro are framed shots; the clock tower and gate
frame the town route, ridge and spire layers give depth, and a glowing
slit at the Rock leads the eye off the road. Outposts read as places
from the road.
Weakness: The follow camera crams itself into geometry: inside rocks in
Rivet Row and the Rock's squeeze (only rock on screen), inside the
weapons stall, against Docks container walls and inside the Titan's
legs. The backs of the west yards are cut off by large barriers.
Evidence: O/p-04-open-strip.jpg, O/t-in-strip.jpg, O/p-29-camclip.png,
O/b5-strip.jpg, O/b5-f5.png, O/b2-gstrip.jpg, C/04-arrival.png,
C/14-east-gate.png, C/73-physics-orbit-e.png, C/76-physics-orbit-n.png,
C/78-rock-entrance.png, C/80-cave-squeeze.png

**G5 Biomes look distinct: 8.**
Strength: Each band reads at a glance by silhouette before its label:
gold grass Crate Fields, container stacks of Pallet Docks, orange mesas
and plumb derricks of Plumb Heights, wet black Slagworks with smelters,
grey Rivet Row crags, cyan crystal Arc Field with tesla coils; plus the
town, the steel vault and the Titan's hall.
Weakness: The six eastern bands are variations of one industrial region:
Crate Fields and Rivet Row share the same layered cliff kit, and shared
paving, crates and ridges soften the seams. The west's concrete
exercises look alike at a distance.
Evidence: O/p-33-strip.jpg, O/b2-gstrip.jpg, O/b3-strip.jpg,
O/b4-strip.jpg, O/b5-67.jpg, O/b6-strip2.jpg, O/v-00-01.jpg,
C/media-world-board.jpg, C/101-docks-gate.png, M/zone/plumb-heights.jpg,
M/zone/slagworks.jpg, M/zone/arc-field.jpg

**G6 Effects: 8.**
Strength: Slash arcs, hit sparks, BROKEN stamps, guard breaks, telegraph
rings and cones, the vault's laser sweeps, the supply drop's gold sky
beam (read from the road), loot cubes, rain glare and puddle splashes
all speak the same language as the robots and weapons.
Weakness: Effects stack into noise in a crowd: glow rings and bloom
cover the target and Rook's feet when a combo meets several enemies, and
combat text overprints itself ("OUT OF TIME" over "BROKEN"). Bright
arena lines and decorative lights compete for the same glance.
Evidence: O/p-12-fight-strip.jpg, O/e1-bp-strip.jpg, O/v-w-strip.jpg,
O/v-w-strip2.jpg, O/p-36-dropopen.png, C/16-first-kills.png,
C/37-cratefall-guards.png, C/38-cratefall-combat.png, M/clips/storm.mp4,
M/clips/warden-exam.mp4

### W: Good zone, content, world

**W1 First five minutes: 8.**
Strength: START to control in about 8 s after a short fly-over that
sells the yard, a "Getting around" tip, and Yardmaster Odell's yellow
"!" in the first frame. His east-gate job becomes a tracked objective:
fighting outside the gate by 2.5 min, level 2 at 3.5 to 4.3 min.
Weakness: Odell hands two quests at once and the tracker follows the
last one (The Grand Tour, 183 m the other way). The first talk prompt is
a nearer bystander (Dobbin, or Lotte Brandt off screen) and both
reviewers took a wrong turn; several dialogue pages come before the
first choice, and the first camp converges fast for a newcomer.
Evidence: O/p-04-open-strip.jpg, O/p-06-talk.png,
O/p-08-quest-tracked.png, O/p-14-turnin.png, C/03-first-frame.png,
C/04-arrival.png, C/10-quest-step.png, C/15-mite-pounce.png,
C/25-level-up-and-reward.png, X/w9-timings.txt

**W2 Zone depth: 8.**
Strength: Levels 1-20 over six banded combat regions with outposts, a
credible hub, eight west courses, a four-room vault, a five-wave
gauntlet, the Titan arena, storm-hour beacons and a Tally Book of 155
finds. One session moved from fighting and trading to practice, a
physics puzzle and a secret.
Weakness: The bands are mostly the same camp fight in a new set, and the
course pads make the west feel like an exhibition of features. Some
stretches between fixtures are plain crossings, especially when the
objective sends you back the other way.
Evidence: O/p-22-map-out.png, O/p-21-panels.jpg, O/p-10-questlog.png,
C/18-zone-map.png, C/27-quest-log.png, C/65-physics-yard.png,
C/86-cave-secret.png, C/media-world-board.jpg, M/zone/

**W3 Zone quests: 8.**
Strength: 36 quests: a chained main line (Odell's jobs to the named
gates, the Vault, the Gauntlet and Cratefall), side jobs with voiced
reasons and rewards (range practice, salvage, the Grand Tour), and Tally
Brock's field quests with their own verbs (scope nests in first person,
sabotage, escort, timed lamps).
Weakness: The early jobs are plain kill and collect, and later steps
rhyme with the previous band's paperwork, so dialogue does much of the
differentiating. Waste Not completed the moment it was taken, from
salvage already in the pack.
Evidence: O/p-07-after-accept.png, O/p-10-questlog.png,
O/p-40-post2.png, C/25-level-up-and-reward.png, C/27-quest-log.png,
C/50-daily-board.png, C/51-board-rewards.png,
M/features/field-puzzle.jpg, M/features/field-scope.jpg,
Z/src/data/quests.ts

**W4 Zone enemies: 7.**
Strength: Six robot families that ask for different answers (the Mite's
pounce, the Pallet Jack's charge strip, the diving Plumb Drone, the
Riveter's mortar, Sentries), mixed camps (Docks at L4 had Jacks, Mites
and Drones), rares, night-shift variants that clock on at dusk, and a
gate elite on each band.
Weakness: Rares are far too common (the first gate camp was all "Rare
Crate Mite"), rare and night forms share chassis and motion, the first
band is one silhouette for a long stretch, and the Arc Field holds only
Arc Sentries (19 plus Foreman Unit 7).
Evidence: O/p-12-fight-strip.jpg, O/b2-gstrip.jpg, C/15-mite-pounce.png,
C/106-landscape-combat.png, C/111-heights-combat.png,
C/120-riveter-combat.png, C/124-sentry-result.png,
C/media-models-board.jpg, Z/src/data/enemies.ts

**W5 Special bosses: 8.**
Strength: The Crate Titan is entered by a deliberate portal, assembles
from crates in a letterboxed intro and fights in three named phases
(Stacked, Unpacked, Core Exposed) with a planted-fist window and a
shielded pylon cycle. The Vault Warden runs a three-phase laser exam,
Big Pallet has a telegraphed ram, Shift Boss Slag's armour is a real
gate test, and night elites (Sir Nibbles) are called out in chat.
Weakness: In the fight the Titan mostly shows as two crate legs over the
hero's head, so its silhouette is lost. Foreman Unit 7 pulled into a
live Arc Sentry camp from the side in both runs, which blurs camp and
elite, and Slag killed a level-12 Rook in the first exchange at about 9
% damage.
Evidence: O/t-in-strip.jpg, O/td-strip.jpg, O/v-w-strip.jpg,
O/v-w-strip2.jpg, O/e1-bp-strip.jpg, O/b6-strip2.jpg,
C/117-shift-boss-slag.png, C/118-slag-exchange.png,
C/124-sentry-result.png, C/133-titan-intro.png,
C/138-titan-shielded.png, C/140-titan-p3.png, C/141-titan-collapse.png,
X/titan-bot-summary.json

**W6 Combat activities: 7.**
Strength: Guarded supply drops with a guard clear and a protected
channel, bounties, a kill-contract board, a five-wave gauntlet that
seals three courts (started by hand, wave 1 cleared), the vault,
Overtime runs and the Long Shift.
Weakness: Most of it is the same "clear the set" against ordinary robots
in different wrappers. Three bounties paid themselves out mid-fight with
no choice noticed, and the Gauntlet's porch-to-court approach tripped
the navigation bot.
Evidence: O/p-34-drop.png, O/p-36-dropopen.png, O/w9-notices.tsv (t
597-604), C/37-cratefall-guards.png, C/44-cratefall-channel.png,
C/128-gauntlet-live.png, C/129-gauntlet-live-result.png,
X/gauntlet-live-result.json, M/zone/gauntlet-wave.jpg,
M/features/after-hours-overtime.jpg

**W7 Non-combat activities: 7.**
Strength: The quiet west half has real toys that work: Target Rush
(started, a target hit), a ball-run lever whose ball moved the Lock-up
Puzzle to 1/3, heavy crates on pressure plates, a riding course with a
live timer, the weapon range, hoverboard park, climb yard, grapple
course, zipline and the Rock's vistas, each with a personal best.
Weakness: The courses sit on wide, sparsely dressed concrete slabs, so
they read as test rigs or demonstrations, each opened by its own sign.
Getting round the ball run hit two blocked directions before the
perimeter exit.
Evidence: O/p-17.png, O/p-19-dummy.png, C/62-target-rush.png,
C/63-target-rush-play.png, C/67-ball-roll.png, C/72-physics-snag.jpg,
C/77-trail-around-yard.png, C/146-riding-live.png,
M/zone/west-physics-yard.jpg, M/clips/hoverboard.mp4, M/clips/riding.mp4

**W8 Exploring pays: 8.**
Strength: Hinted secrets that pay: the Rock's glow is seen from outside,
and its squeeze led to Squeeze Cave (60 XP) and the Climber's Stash (140
XP, 180 scrip). The Tally Book tracks 52 brass cogs, 19 caches, 9
vistas, 5 secrets, 6 rares, medals and signal posts with hints; a cog
dropped in the first fights.
Weakness: The hints are formulaic ("Low down, tucked in beside
something, south of..." five times in a row). At the cave bend the wall
swallows the camera, and the stash was visible long before the route to
it was.
Evidence: O/p-21-panels.jpg, O/w9-notices.tsv (t 605.7),
C/78-rock-entrance.png, C/80-cave-squeeze.png, C/86-cave-secret.png,
C/87-cache-opened.png, X/opening-events.json

**W9 Density and flow: 6.**
Strength: Never a dead stretch: an interaction every 35-90 s (talk,
accept, fight, travel, shop, range, drop, course) and a designed set
piece every few minutes (fly-over, supply drop and its fail branch,
nightfall, a night-elite sighting, the grotto). Grouped by new beats,
notices land at a 31 s median.
Weakness: It never ebbs: the raw HUD log has 16 text lines a minute (7
of them chat) and never more than 17 s of quiet. Set pieces come every
2-4 min by the HUD log, and the lulls that exist are walks (88 s notice
gap, 163 s interaction gap) rather than designed rests.
Evidence: W9 tables below; O/w9-notices.tsv, X/w9-timings.txt,
X/manual-log.txt, C/37-cratefall-guards.png, C/82-grotto-visible.png

**W10 Built well: 6.**
Strength: Roads, lit gates, route labels and Signal Posts make the
zone's shape legible; roads run from the gates to each band's outpost,
and the waypoint leads through town cleanly.
Weakness: The walks snag: a fence on the range path, the Blast Wall when
cutting across, a signal post, a boulder in Plumb Heights, narrow Docks
container alleys, the Physics Yard's blocked rear and the Rock's bend.
The quest arrow is a straight line through buildings and course walls,
and the zone's own QA notes band gates can be walked round.
Evidence: O/p-20.png, O/p-31.png, O/l-02-fight.png, O/b3-strip.jpg,
O/b2-gstrip.jpg, C/12-town-street.png, C/14-east-gate.png,
C/19-tallyline-post.png, C/72-physics-snag.jpg,
C/77-trail-around-yard.png, C/80-cave-squeeze.png; Z/docs/AAA-PLAN.md
"Band gates can be walked around"

**W11 Happenings: 8.**
Strength: The Cratefall supply drop has a countdown, a gold beam seen
across the zone, three guards, a channel, a payout, other adventurers
converging, and a fail branch ("The freighter reclaimed the supply
drop") with a chat reaction. The night shift clocks on with tougher
robots and night elites, and storm hour needs four beacons.
Weakness: The event card ticks every second in the tracker and repeats
"Gold Crate" banners over other toasts, sharing the HUD with quest and
course timers so you must work out which clock matters. The repeat drop
is weaker once the guard-and-channel pattern is learned.
Evidence: O/p-28-chat.png, O/p-34-drop.png, O/w9-notices.tsv (t 480-522,
611, 641), O/b2-strip.jpg, C/35-cratefall-announcement.png,
C/37-cratefall-guards.png, C/44-cratefall-channel.png,
C/45-cratefall-payout.png, C/83-chat-open.png, M/zone/storm-beacon.jpg

**W12 Pillars and signature: 8.**
Strength: One idea throughout: crates from the sky. The supply drop is
the early signature (landmark, robots, adventurers and reward in one
beat), echoed by the crate-stacking loading toy and a raid boss made of
crates. The charm is in the names and jokes (Forklift Certified, Sir
Nibbles, "Three metres of reach welded to a bad attitude").
Weakness: The west half's exercises sit apart from progression and carry
less charm than the east, so a levelling route skims the zone's best
contrasts, and the grind spreads the bespoke beats out.
Evidence: O/p-00-loading.png, O/t-in-strip.jpg, O/p-25-shop.png,
O/e1-bp-strip.jpg, C/03-first-frame.png, C/37-cratefall-guards.png,
C/65-physics-yard.png, M/combat/titan-intro.jpg, M/zone/titan-arena.jpg

### M: Good and fun MMO

**M1 Feels alive: 8.**
Strength: 38 town and outpost NPCs, porters on routes, named simulated
adventurers with levels and titles who fight beside you and gather at
the drop, zone/trade/group chat with LFG, "ding! grats" on a level, and
the freighter and night shift running without you.
Weakness: Chat runs at about seven lines a minute, too busy to read as
people, and Group and Trade talk promises actions the quick replies
can't give. Lines and poses repeat within one session, revealing one
script.
Evidence: O/p-34-drop.png, O/p-28-chat.png, O/p-04-open-strip.jpg,
O/w9-notices.tsv (t 207.8, 210.7), C/04-arrival.png,
C/40-cratefall-last-guard.png, C/83-chat-open.png, C/84-chat-reply.png,
M/clips/town-life.mp4

**M2 Levels and bands: 6.**
Strength: Levels 1-20 over six three-level bands, level numbers on every
nameplate, band levels on the map, level gates on offers and vendor
stock, kill XP and a level-up that restores resources; givers show "!"
by level.
Weakness: Quest XP carries the levelling: the first camp gave 72 XP and
Odell's hand-in 260 (the zone's own QA says the same). Con colour is not
obvious (names white, rares purple) and no grey "!" was seen.
Evidence: O/p-11-walk-east.png, O/p-23-map-legend.png, O/p-06-talk.png,
C/17-after-first-camp.png, C/25-level-up-and-reward.png,
C/31-weapons-shop.png, C/101-docks-gate.png, Z/src/data/balance.ts

**M3 A hub: 8.**
Strength: Brasswick has three quest givers by tier, an armoury, a
tinker, a stable hand, a contract board and a trophy wall around a
legible clock plaza; each conversation is a framed close-up with lines
and offers, and outposts carry small versions of the same services.
Weakness: The givers stand in a cluster with overlapping nameplates, so
the "!" floats over the wrong NPC from a distance and proximity offers a
bystander first. Long dialogue and separate counters add friction when
several jobs are ready.
Evidence: O/p-05-odell.png, O/p-06-talk.png, O/p-24-voss.png,
O/p-30.png, C/04-arrival.png, C/22-return-fast-travel.png,
C/30-weapons-conversation.png, C/50-daily-board.png,
M/hud/contract-board.jpg

**M4 Systems work: 7.**
Strength: Accept, track, turn in, buy, sell and chat all worked by
touch: a 60 scrip bow bought and equipped, Copper Wire sold in both runs
(scrip 227 to 230; wire 8 to 7 for 3 scrip), a chat quick reply posted,
and a manual track change took.
Weakness: The tracker silently swaps to the newest quest and once
vanished on the walk back, and bounties pay out on their own while
saying "Ready at Tallyline Post's board". Selling has two routes (shop
and conversation) that look different.
Evidence: O/p-10-questlog.png, O/p-26-sell.png, O/p-26b-sold.png,
O/p-27-supplies.png, O/p-28-chat.png, C/33-bow-purchase.png,
C/84-chat-reply.png, C/148-sell-confirm-after.png,
C/149-quest-track-switch.png, X/sale-before.json, X/sale-after.json,
X/quest-track.json

**M5 Loot and economy: 7.**
Strength: Scrip, salvage parts with sell prices, weapons unlocked by
level, tinker upgrades, forge tiers, tunings and epic finds; the first
drop paid 52 scrip, the Rock stash 180, and a 60 scrip bow changed how
the game plays.
Weakness: Scrip floods (1,658 by level 3 at 15 min) with little to spend
it on early, the bought bow competes with the next quest's reward, and
"Tuning found, 2 waiting" never says what to do. Several payouts at once
are hard to parse.
Evidence: O/p-25-shop.png, O/p-26-sell.png, O/p-35-drop.png,
C/16-first-kills.png, C/33-bow-purchase.png, C/45-cratefall-payout.png,
C/90-cave-exit.png, M/hud/tinker.jpg

**M6 Core loop: 7.**
Strength: Fight, loot, hand in, level, buy or unlock a weapon, push to
the next band: within eight minutes a hunt, a level, a new attack style
and the first drop opened, and both 15-minute sessions ended on a payoff
(a drop opened, a cave stash).
Weakness: Early fights are little threat and quest XP does more than
kills (the zone's own QA: "Combat is no threat"), while the first gate
approach swings to a death. Several systems unlock together at level 2
and compete for one clean next step.
Evidence: O/p-36-dropopen.png, C/25-level-up-and-reward.png,
C/33-bow-purchase.png, C/45-cratefall-payout.png,
C/49-respawn-tallyline.png, C/87-cache-opened.png; W9 tables;
Z/docs/AAA-PLAN.md "Combat is no threat"

**M7 Combat is fun and fair: 6.**
Strength: Telegraph rings and cones, off-screen attacker arrows at the
screen edge, a stagger meter with BROKEN and a finisher, dodge-roll,
weapon swap strikes, "playing dead" mites, and elite mechanics with a
tell and an answer.
Weakness: More than two attackers is normal: three attack slots on the
first gate road (downed seconds later), four or more at the gate camp,
drop guards plus a camp, Foreman plus sentries. Tight portrait framing
and stacked sparks lose the threatening bodies even with edge arrows.
Evidence: O/p-12-fight-strip.jpg, O/p-34-drop.png, O/b2-gstrip.jpg,
O/b6-strip2.jpg, O/v-w-strip2.jpg, C/15-mite-pounce.png,
C/49-respawn-tallyline.png, C/106-landscape-combat.png,
X/opening-events.json, Z/src/systems/mobs.ts

**M8 Movement and mounts: 7.**
Strength: Run, sprint, jump and roll change routes quickly (town to gate
in about 10 s), the Rock's squeeze answers a sideways step, and the
loaner horse mounted reliably and ran the lakeside course with a live
timer; a hoverboard, zipline and grapple exist.
Weakness: Small turns are easy to miss at speed while auto-follow and
the camera both adjust; the first timed rings were missed on the mounted
jump and turn. A fence on a waypoint path needed a jump the guide did
not show, and climbing was not played by hand.
Evidence: O/p-11-walk-east.png, O/p-20.png, C/12-town-street.png,
C/85-cave-turn.png, C/145-riding-mounted.png, C/146-riding-live.png,
X/mount-start.json, X/mount-end.json, M/features/hoverboard.jpg,
M/clips/zipline-into-town.jpg

**M9 Camera controls: 7.** Strength: The aim camera works: third person
over the shoulder, and aiming a bow (right click on desktop, the target
button on touch) takes the lens to the eyes with first-person arms. On
desktop right-click aim is a toggle by default ("Click: stays aimed",
hold is a setting); V switches the base view. Weakness: A bow drawn from
the hip stays over the shoulder (first person comes with aim, not with
the draw). The follow camera has weak collision: it sits inside rock in
Rivet Row and the Rock's squeeze with only rock on screen, and inside
stalls and the Titan's legs. Evidence: O/d-03-aimsettings.png,
O/d-04-bow.png, O/d-05-aim.png, O/d-06-07.jpg, O/b5-f5.png,
O/p-29-camclip.png, C/58-bow-shoulder.png, C/59-bow-first-person.png,
C/80-cave-squeeze.png, C/95-desktop-ads.png, Z/src/systems/shooter.ts
(adsEye), Z/src/core/camera.ts

**M10 Audio (coverage): 8.**
Strength: Coverage is broad, all synthesised Web Audio: music for town,
explore, six bands, night, storm, dungeon, gauntlet, combat intensity,
boss phases and victory; surface footsteps, weapon, reload and robot
SFX; a tells bus for every elite mechanic; wind, rain, birds, machinery
and positional fountain, market and pylon sources.
Weakness: There are no recorded samples, and neither lane could hear it:
weight, mix and phone-speaker sound stay `?` until Jake listens.
Evidence: Z/docs/AUDIO.md, Z/src/core/audio/director.ts,
Z/src/core/audio/director-content.ts, Z/src/core/audio/director-mech.ts,
Z/src/core/audio/music.ts, Z/src/core/audio/sfx-robots.ts

**M11 World systems and return: 8.**
Strength: A fast day cycle into a starry night, rain and storms,
night-only elites and variants, a recurring supply drop with variants, a
daily board, the Tally Book, personal bests and after hours (backhaul
orders, Overtime under a daily rule with medals, the Long Shift).
Weakness: Many return reasons are counters or reward variants in
familiar places. After hours lives in the Tally Book's Shifts tab, where
the zone's own playtest found it hard to find, and storm and after-hours
breadth was seen mostly in media.
Evidence: O/p-17.png, O/b2-strip.jpg, O/l-01-post.png, C/04-arrival.png,
C/61-physics-arrival.png, C/144a-after-hours-tally.png,
X/opening-events.json, M/features/tally-book.jpg,
M/features/after-hours-overtime.jpg; Z/docs/PLAYTEST.md "Endgame"

**M12 Verdict: 7.**
Strength: Yes, both would play another zone like it: the town, the drops
and the boss intros pull you on, and the first drop and the Titan are
two ends of one theme with enough quiet play between.
Weakness: What would stop them is the noise (chat, toasts, badges), long
repeat stretches between set pieces, and a camera that loses the hero or
the next turn in tight places.
Evidence: The play logs; O/t-in-strip.jpg, O/b5-f5.png,
C/37-cratefall-guards.png, C/137-titan-rifle-result.png,
C/142-titan-victory.png, C/144-cratefall-turned-in.png

### A: Well animated, well detailed

**A1 Main character model: 7.**
Strength: Rook is a detailed chunky figure with a readable silhouette:
goggles, a streaming cloth scarf, a blue-lit backpack, layered padding
and boots. The weapon in hand and on the back changes with the loadout,
and first person shows bow and hands.
Weakness: Armour upgrades do not show on the body, so Rook looks the
same at level 1 and level 20, and face and limbs are less expressive at
play distance than the pack and weapons.
Evidence: O/p-04-open-8.png, O/p-21-panels.jpg, O/b6-strip.jpg,
O/td-strip.jpg, C/04-arrival.png, C/28-character.png,
C/59-bow-first-person.png, C/97-desktop-melee.png

**A2 Main character motion: 6.**
Strength: Starts, stops, run, sprint, hop, jump and roll read and
respond, with a convincing held run; the scarf, pack and weapon follow
the motion, and the step across a sloped yard reads in pose and speed.
Weakness: No slope foot-planting was seen and neither lane climbed by
hand. Fast heading changes swing view and model at different speeds, and
Rook got wedged into a Plumb Heights boulder and lost at prop edges and
the cave squeeze.
Evidence: O/p-16.png, O/p-33-strip.jpg, O/b3-strip.jpg,
C/12-town-street.png, C/65-physics-yard.png, C/75-physics-orbit-w.png,
C/80-cave-squeeze.png, M/clips/town-life.mp4

**A3 Combat animations: 7.**
Strength: A sword chain builds to deliberate impacts with recoil,
guard-break slack and a swap strike; spear thrusts, a bow draw with
windup and release, knockdown on a big hit, a finisher, and robots that
stagger, lie down and collapse.
Weakness: Hit-stop was not measured by either lane, and at phone size
the brightest hit effects and converging enemies bury the point of
contact and the strongest poses.
Evidence: O/p-12-fight-strip.jpg, O/v-w-strip.jpg, O/d-05-aim.png,
C/16-first-kills.png, C/57-training-dummies.png, C/60-bow-shot.png,
C/106-landscape-combat.png, M/clips/sword-string-finisher.mp4,
M/clips/bow-full-draw.mp4

**A4 Enemy models: 8.**
Strength: Each robot has its own silhouette and the workshop palette:
crate spider Mites, a front-heavy forklift Pallet Jack, a quadcopter
Drone, a squat Welder with a fuel tank, a bipedal Riveter, a coil-heavy
tripod Sentry, the Big Pallet truck, the Warden's shielded cube and the
Titan of crates.
Weakness: Rares and night-shift variants are mostly a tint or glow, not
a new shape, and several small overlapping copies in a camp read as one
mass on a phone.
Evidence: O/e1-bp-strip.jpg, O/b4-strip.jpg, O/b5-67.jpg,
O/b6-strip2.jpg, O/v-w-strip.jpg, C/media-models-board.jpg,
C/15-mite-pounce.png, C/106-landscape-combat.png,
M/combat/robot-night.jpg, M/combat/robot-rare.jpg

**A5 Enemy animations: 7.**
Strength: Idle hovering and scuttling, Mites that coil, lunge and play
dead, Jacks that wind up before a marked charge, drones that telegraph
from above, a telegraphed ram and fist slam, and broken and death poses
that end into scrap and loot cubes.
Weakness: Big enemies move stiffly and the Titan's motion is hidden by
the camera at its feet. In groups a lunge and a recoil read the same,
especially off the phone frame, and variant motion follows the family,
not the livery.
Evidence: O/e1-bp-strip.jpg, O/p-12-fight-strip.jpg, O/t-f-strip.jpg,
C/15-mite-pounce.png, C/16-first-kills.png, C/106-landscape-combat.png,
C/111-heights-combat.png, M/clips/night-shift.mp4

**A6 NPC models: 7.**
Strength: NPCs are on style and each has a hat, colour, prop or job kit
(Odell's hard hat, Tally Brock's glasses, Dobbs's apron, Voss at the
armoury); simulated adventurers carry gear and titles that set them
apart from vendors.
Weakness: The bodies share one rig, and the conversation close-up shows
similar faces and proportions under different outfits, with stiff claw
hands; side characters lean on nameplates in a crowd.
Evidence: O/p-06-talk.png, O/p-40-post2.png, O/p-14-turnin.png,
C/07-quest-giver.png, C/30-weapons-conversation.png,
C/40-cratefall-last-guard.png, M/features/adventurers.jpg

**A7 NPC animations: 6.**
Strength: Idles, a talk pose with small mouth and head motion, porters
walking routes through the street, an adventurer resting on a bench, and
adventurers walking to the live drop with purpose.
Weakness: No reactions to the player beyond the conversation camera, the
close-up talk pose barely moves and repeats, and supporting characters
have less business than the places they work in.
Evidence: O/p-04-open-strip.jpg, O/p-14-turnin.png, C/06-odell.png,
C/10-quest-step.png, C/30-weapons-conversation.png,
C/40-cratefall-last-guard.png, M/clips/town-life.mp4

**A8 Mounts and creatures: 7.**
Strength: Biscuit the loaner horse has a saddle, harness and warm hide
on style; horse and Rook read as a pair when riding, with gait changes
and a mount jump on the live course; a hoverboard adds a second ride.
Weakness: One horse and one board is a modest range, and the horse has
fewer expressive beats than the humanoids.
Evidence: C/145-riding-mounted.png, C/146-riding-live.png,
M/features/horse.jpg, M/features/hoverboard.jpg, M/clips/riding.mp4,
M/clips/hoverboard.mp4

### U: UI and HUD

**U1 Title screen: 8.**
Strength: The live 3D town behind a bold brass-orange CRATEFALL
wordmark, one large START ("Level 1 in Brasswick to the Crate Titan"),
settings and a view toggle, and a returning card with level, quest and
time played.
Weakness: On desktop the clock tower sits behind "THE PROVING YARD"; the
support text is small in portrait, and a camera setting is offered
before the player knows what it changes.
Evidence: O/p-01-title.png, O/d-01-title.png, C/02-start.png,
M/hud/title-l.jpg, M/hud/title-d.jpg

**U2 Loading screen: 8.**
Strength: A playable crate-stacking toy, rotating lore tips and named
stage bars (engine, cast, surfaces, construction); its icon and palette
are Cratefall's before the terrain loads. Worth watching.
Weakness: It is a dark panel stack, not a picture of the zone, and the
megabyte counts take more attention than a player needs (about 29.5 MB
on a cold dev launch).
Evidence: O/p-00-loading.png, C/01-loading.png, M/features/loading.jpg

**U3 HUD minimal: 5.**
Strength: The action set is icons with one large attack button, HP is a
slim bar, the minimap sits at the edge, chat opens from an icon with a
badge, and context changes for aim, skills and interact are small.
Weakness: It is busy: a multi-line quest tracker, chat lines printed on
the HUD, a ticking event card, a course timer that lingered into the
Rock's cave, a "Tuning found" badge that stayed 10+ minutes, health and
an FPS counter in quiet play, and toasts stacked in the middle third.
Evidence: O/p-08-quest-tracked.png, O/p-16.png, O/p-40-post2.png,
O/l-01-post.png, O/w9-notices.tsv, C/04-arrival.png,
C/16-first-kills.png, C/65-physics-yard.png, C/80-cave-squeeze.png,
C/92-landscape-explore.png

**U4 HUD on the phone: ?.**
Strength: Layout measured in both emulated forms: portrait and landscape
use the same slots; seven fight buttons in landscape, attack 72 px
(about 18 % of 402 px), the rest 44-50 px, all icons; nothing fights the
stick and the right-thumb set stays put. On layout alone this reads
about 7.
Weakness: Toasts collide ("GOLD CRATE" under the Tuning badge, "SET
COMPLETE" under it again) and quest, event and course timers compete for
the first glance. Touch feel, thumb reach and safe area need a real
phone, so the score is `?` per the rubric.
Evidence: O/p-04-open-8.png, O/l-01-post.png, O/l-02-fight.png,
O/b2-strip.jpg, O/t-intro-strip.jpg, C/92-landscape-explore.png,
C/106-landscape-combat.png, X/landscape-layout.json,
X/landscape-combat-layout.json

**U5 HUD on desktop: 7.**
Strength: A full MMO HUD: unit frame, centred action bar with key
labels, a chat window with tabs, quest tracker, minimap with clock, a
menu bar with hotkeys and an XP bar; mouse aim and keyboard actions work
with no touch buttons over the play space.
Weakness: Tracker, chat and minimap text is very small at 1440x900, and
the permanent task list and peripheral frames are a working MMO base
rather than a tuned hierarchy (the anchors' "appears when it changes" is
not met).
Evidence: O/d-02-hud.png, O/d-04-bow.png, C/94-desktop-map.png,
C/95-desktop-ads.png, C/97-desktop-melee.png, M/hud/fighting-d.jpg

**U6 Minimap: 6.**
Strength: A round parchment minimap with north, heading, roads, quest
and POI pips, the zone name and clock; the tracked waypoint, a Signal
Post and the event can be followed without opening the map.
Weakness: It is small in portrait for close-set points, it is a black
disc inside the vault, and in tight geometry it gave less route help
than the main map.
Evidence: O/p-08-quest-tracked.png, O/v-00-01.jpg, C/04-arrival.png,
C/19-tallyline-post.png, C/78-rock-entrance.png,
C/92-landscape-explore.png

**U7 World and zone map: 7.**
Strength: A parchment zone map you can plan a route on: band levels,
roads, gate locks, quest and POI pins, fog over the unseen, a legend,
zoom, pan and Signal Post travel with confirm, working at all three
viewports.
Weakness: There is no world map beyond the Proving Yard, so half the
criterion is missing. The phone view opens on a zoomed slice, the travel
list covers much of it, and zoomed out the top third is empty.
Evidence: O/p-21-panels.jpg, O/p-22-map-out.png, O/p-23-map-legend.png,
C/18-zone-map.png, C/20-travel-view.png, C/21-travel-confirm.png,
C/89-map-legend.png, C/93-landscape-map.png, C/94-desktop-map.png

**U8 Character and inventory: 8.**
Strength: The pack is an icon grid with counts, sort and item choices;
the character sheet shows a portrait, loadout, slots and every stat with
its source ("Pim's plate lining adds more"); shop and gear carry
consistent weapon and currency cues.
Weakness: The pack opens at half height while the other panels are full
height, small labels and icon-only tabs take an extra glance in
portrait, and slot management arrives with the second weapon before the
player knows two stances.
Evidence: O/p-21-panels.jpg, C/28-character.png, C/29-inventory.png,
C/33-bow-purchase.png, M/hud/bag-gear.jpg, M/hud/loadout.jpg

**U9 Quest HUD and log: 7.**
Strength: The log is clean: active, open and done tabs, objectives with
checkboxes and counts, rewards and giver names up front, Track, Map and
Abandon; the tracker gives a waypoint with a distance and made the First
Day hand-in clear.
Weakness: The tracker switched to the last-accepted quest and once
vanished on the walk back, and its arrow is a straight line through
fences, buildings and course walls, so the next physical turn is less
clear than the next objective.
Evidence: O/p-10-questlog.png, O/p-08-quest-tracked.png, O/p-20.png,
C/17-after-first-camp.png, C/27-quest-log.png, C/55-range-arrival.png,
C/72-physics-snag.jpg

**U10 Chat and shop UI: 7.**
Strength: Chat is an icon with a badge that opens to tabs and one-tap
replies and emotes (a Thanks was posted). The shop lists level, power,
cost and class, and sells "1" or "ALL" per item in one tap.
Weakness: The badge sits at "9+" all the time, so it stops meaning
anything, and chat lines still preview on the HUD, so chat is not light.
Buying and selling route through two different-looking views.
Evidence: O/p-28-chat.png, O/p-26-sell.png, O/p-25-shop.png,
C/31-weapons-shop.png, C/32-sell-salvage.png, C/33-bow-purchase.png,
C/83-chat-open.png, C/84-chat-reply.png, C/148-sell-confirm-after.png

**U11 Hints once; no dev chrome: 5.**
Strength: Hints fire once at the moment they matter (Getting around,
quest marks, attacks, repair kits, Ranged weapons, Scope it, Gate elite,
Bounties), short and tied to a trigger; `?dev` controls stay off the
normal URL.
Weakness: A green FPS readout shows to every player: `fps: true` is the
default setting. Tips arrive several a minute in the first ten minutes,
and timer chips and guidance keep their place after the moment has
passed.
Evidence: O/p-04-open-8.png, O/d-02-hud.png, O/w9-notices.tsv,
C/04-arrival.png, C/58-bow-shoulder.png, C/64-portrait-perf.png,
C/82-grotto-visible.png, Z/src/systems/state.ts line 131

### P: Polished, no slop

**P1 No placeholder: 7.**
Strength: No grid floors, stencils or grey boxes anywhere either lane
went; the playable space looks authored, with diegetic floor markings
and course plates and gear that look like built equipment.
Weakness: The west course floors are broad plain concrete slabs with
repeated boxes, and some boulders are one stretched texture, which reads
close to blockout at distance.
Evidence: O/b3-strip.jpg, C/04-arrival.png, C/65-physics-yard.png,
C/68-heavy-crate-before.png, C/73-physics-orbit-e.png,
M/zone/west-physics-yard.jpg, M/zone/west-hover-park.jpg

**P2 No slop: 7.**
Strength: One style across town, bands, vault, arena and interface:
palette, sign lettering, crate wood and robot fittings share the
workshop identity across materials and scale.
Weakness: Half-done corners: the west yards' concrete backs and
barriers, the stretched cliffs and cave texture, busy bloom, and HUD
text that overprints itself.
Evidence: O/b3-strip.jpg, O/v-w-strip2.jpg, C/04-arrival.png,
C/72-physics-snag.jpg, C/80-cave-squeeze.png,
C/106-landscape-combat.png, M/zone/west-physics-yard.jpg

**P3 Every seen m2 polished: 6.**
Strength: Town and outposts hold up from all sides, and a four-way spin
in the Physics Yard showed real assets, surfaces and skyline all round.
Weakness: Close to rock it falls apart (blurry faces, the camera inside
it), the Docks' container walls are flat panels at arm's length, and the
yard perimeter repeats plain barrier backs.
Evidence: O/b5-strip.jpg, O/b5-f5.png, O/b3-strip.jpg, O/b2-gstrip.jpg,
C/73-physics-orbit-e.png, C/74-physics-orbit-s.png,
C/75-physics-orbit-w.png, C/76-physics-orbit-n.png,
C/80-cave-squeeze.png

**P4 Physics works: 6.**
Strength: Knockback, robots that lie down, loot that pops and falls, a
ball run and cradle that move the puzzle counter, heavy crates that stay
seated on the plates, and respawn on solid ground; no floating props.
Weakness: The camera clips into geometry often, Rook wedged into a Plumb
Heights boulder and held against the Rock's collider with the view in
the wall, and the Physics Yard's blocked rear took several tries to tell
from an exit.
Evidence: O/p-29-camclip.png, O/b3-strip.jpg, O/b5-f5.png,
C/66-ball-run-lever.png, C/67-ball-roll.png,
C/68-heavy-crate-before.png, C/69-heavy-crate-push.png,
C/72-physics-snag.jpg, C/80-cave-squeeze.png

**P5 Stability: 7.**
Strength: Long sessions in both lanes (about 45 minutes in one) across
every band, the vault, the gauntlet and the arena, three layouts and
Signal travel with no crash, soft lock or fall through the world; zero
uncaught page errors; death returns you safe.
Weakness: The zone's own QA records falls through the vault floor (now
caught by a safety net; cause not found). A vault checkpoint save
reloaded with no robots outside (a dev path), and the bot's first
Gauntlet route failed where a hand route worked.
Evidence: O/t-f-strip.jpg, C/49-respawn-tallyline.png,
C/86-cave-secret.png, C/128-gauntlet-live.png, X/browser-errors.txt;
Z/docs/AAA-PLAN.md "The vault stall, found"

**P6 Frame rate: ?.**
Strength: Headless portrait, high preset, DPR 3 at renderer ratio 2:
56.8 fps average over 30 s, p95 16.7 ms, 234 peak draw calls, 725k peak
triangles, 378 MB heap; the in-game counter read 56-60 under load in
every lane frame.
Weakness: Four frames over 25 ms and a 583 ms max in that run, on a
shared host with screenshots. No phone reading, so `?` until Jake plays
it on a device.
Evidence: C/64-portrait-perf.png, X/portrait-perf.txt,
O/p-04-open-8.png, O/b4-strip.jpg, O/td-strip.jpg

**P7 Sanity check of done: 6.**
Strength: Death and restart work ("DOWN, nothing is lost", back at the
lit post at full health). At this SHA, from the level-18 checkpoint, a
hand entry plus the zone's competent bot killed the Titan in 226 game
seconds with no deaths, opened the strongbox and turned in Cratefall. A
fresh boost-50 run went level 1 to 8 with no deaths or stalls before the
runner was killed, and the zone's own QA records a fresh boosted run to
a Titan kill and hand-in at 4060d00.
Weakness: No lane saw a fresh save reach the Titan at this SHA (both
lanes' servers were killed from outside), so the unforged chain is
cited, not measured. The zone-complete moment is a banner and a
strongbox; after the hand-in play just carries on at the armoury.
Evidence: O/t-f-strip.jpg, O/td-strip.jpg, C/49-respawn-tallyline.png,
C/142-titan-victory.png, C/144-cratefall-turned-in.png,
X/titan-bot-summary.json, X/fresh-retry/report.json,
X/runner-interruption.txt; Z/docs/AAA-PLAN.md "Full run, boosted x10";
Z/src/world/arena.ts line 972

## Category and overall scores

| Category                         | Score | `?` | Opus | Codex |
|----------------------------------|------:|----:|-----:|------:|
| G Graphics                       |  7.67 |   0 |  7.7 |  7.67 |
| W Good zone, content, world      |  7.42 |   0 |  7.3 |  7.58 |
| M Good and fun MMO               |  7.17 |   0 |  7.5 |  7.08 |
| A Well animated, well detailed   |  6.88 |   0 |  6.8 |  7.12 |
| U UI and HUD                     |  6.80 |   1 |  7.3 |  6.60 |
| P Polished, no slop              |  6.50 |   1 |  6.5 |  6.80 |
| **Overall**                      |  7.07 |   2 |  7.2 |  7.14 |

Category scores average the measured criteria; the overall score
averages the six categories at equal weight.

## W9 timings (first 15 minutes, portrait, fresh save)

Two methods, kept side by side because they disagree on what a "notice"
is. Opus logged every HUD text line with its game
time; Codex grouped new beats by capture time, wall clock, tool pauses
included.

| t (s) | Beat (Opus log)                                 | Kind        |
|------:|-------------------------------------------------|-------------|
|     3 | Opening fly-over, "tap to skip"                 | notice      |
|     8 | Control; "Getting around" tip; Odell "!" seen   | notice      |
|    87 | First Day on the Yard and Grand Tour accepted   | interaction |
|   132 | Through the east gate; rare mite camp; telegraph | notice      |
|   147 | First kill                                      | interaction |
|   178 | Camp cleared; Jackpot loot; tuning found        | notice      |
|   207 | Hand-in; level 2; chat "ding! grats"            | interaction |
|   223 | Rain rolls in                                   | notice      |
|   236 | Weapon Range found; dummies knocked flat        | interaction |
|   355 | Hand-in; Trainer Bow                            | interaction |
|   420 | Armoury: browse, sell, supplies; chat opened    | interaction |
|   480 | CRATEFALL supply drop, 0:36 on the clock        | set piece   |
|   522 | Drop reclaimed (fail branch, missed)            | set piece   |
|   597 | Three bounties paid; brass cog                  | notice      |
|   611 | Second drop inbound, Crate Fields               | set piece   |
|   641 | Night shift clocks on                           | set piece   |
|   680 | Sir Nibbles sighted                             | notice      |
|   759 | Level 3; drop guards down                       | interaction |
|   787 | Supply drop opened                              | set piece   |
|   850 | Tallyline Post; Count the Holes accepted        | interaction |

| Measure        | Target         | Opus (HUD log)  | Codex (beats)    |
|----------------|----------------|-----------------|------------------|
| Notice         | 1 per 20-40 s  | 16 per min      | median 31 s      |
| (chat lines)   |                | 7 per min       | not counted      |
| Longest quiet  |                | 16.7 s          | 88 s             |
| Interaction    | 1 per 1-2 min  | 1 per 40-90 s   | median 65 s      |
| Set piece      | 1 per 5-15 min | 1 per 2-4 min   | 6:18 and 8:17    |
| Level at 15 m  |                | 3               | 2 (died once)    |

Codex's beats, wall clock from START: Odell marker 00:46, first fight
02:34, Signal travel 03:21, level 2 04:16, bow bought 05:48, supply drop
06:20 (opened 07:43), gate death 08:33, range 10:16, Target Rush 11:21,
ball lever 12:00, cave glow 14:11, grotto 14:37. Sources:
`O/../w9-notices.tsv`, `X/w9-timings.txt`.

## Top five strengths

1. Happenings with a clock and a fail branch: the Cratefall supply drop
   (countdown, a beam seen across the zone, guards, a channel, a payout,
   adventurers converging, a reclaim if missed), the night shift and
   storm hour change the zone without you (W11, W12, M1).
2. A style it owns and a strong first frame: the live 3D title, the
   fly-over and Brasswick's street carry one workshop identity into
   robots, NPC clothes, cranes and loot crates (G1, U1, M3).
3. Bosses and elites as set pieces: the Titan's crate-assembly intro and
   three phases, the Warden's laser exam, Slag's armour, elite tells
   with answers (W5).
4. Real MMO systems that all work by touch: givers, quest log, buy and
   sell, chat replies, a fogged zone map with travel, the Tally Book,
   and early rewards that change play (a 60 scrip bow, Signal Posts)
   (M3, M4, U7, U8).
5. A west side worth leaving the road for: Target Rush, a working
   physics puzzle, the horse course and the Rock's hinted secret that
   pays in the same economy as fighting (W7, W8).

## Top ten gaps (ranked by what fixing them adds to W and M)

1. **Fights are crowds.** Three to four or more attackers is normal
   (first gate road, gate camp, drop guards plus a camp, Foreman plus
   sentries); cap ordinary attack slots at two and make edge warnings
   readable against the effect stack (M7, W5).
2. **Noise, no ebb.** Sixteen HUD lines a minute, seven of them chat, a
   stuck Tuning badge, a 9+ chat badge, ticking event cards and stale
   course timers; cut chat on the HUD, retire stale chips and let quiet
   happen (W9, U3, U10, U11, M1).
3. **Camera collision.** The camera sits inside rock (Rivet Row, the
   Rock's bend), stalls and the Titan's legs and loses the hero; a Rivet
   Row fight was fought blind (M9, G4, P3, P4).
4. **Traversal and wayfinding.** Fences, the Blast Wall, boulders,
   container pockets and the Physics Yard's blocked rear, with a
   straight-line arrow through them; route the guide round walls and
   entrances (W10, U9, M8).
5. **Levelling by quest, not kills.** Quest XP carries the climb (72 XP
   from the first camp, 260 from Odell), early fights are no threat, and
   con colours are unclear; let kills and band goals drive levels (M2,
   M6).
6. **The west toys look like rigs.** Working toys on wide plain concrete
   slabs; dress them like the town and tie two or three of them to the
   combat path (W7, G2, P1, W12).
7. **First elite reads.** Gatecrasher's road and Slag's first exchange
   kill before the answer is learned; Foreman Unit 7 pulls into a live
   camp. Give a low-risk opening and a clean pull (W5, M7).
8. **Quest hand-holding.** The tracker jumps to the newest quest and
   once vanished; bounties pay themselves while pointing at the board;
   Waste Not completes on accept (U9, M4, W1, W3).
9. **Economy without a sink.** 1,658 scrip at level 3 with little to
   buy, and "Tuning found, 2 waiting" never says what to do (M5).
10. **A zone-complete moment and variety.** After the Titan, a banner
    and a strongbox, then play carries on at the armoury; rares too
    common, Arc Field all sentries, night variants a tint (P7, W4, A4).

## Fix-first

No P criterion scored 0-2. Broken mechanics to fix first:

- The follow camera ends up inside rock with the hero out of view, mid
  fight in Rivet Row and at the Rock's bend (O/b5-f5.png,
  C/80-cave-squeeze.png).
- An FPS readout shows to every player: `fps: true` is the default in
  `Z/src/systems/state.ts` line 131 (O/p-04-open-8.png,
  C/64-portrait-perf.png).
- More than two ordinary attackers engage at once
  (C/49-respawn-tallyline.png, X/opening-events.json, O/p-34-drop.png).
- The quest tracker swaps to the newest quest on accept and once
  vanished on the walk back (O/p-08-quest-tracked.png, O/p-20.png).
- Stale HUD state: the Lock-up Puzzle timer stays up after leaving the
  course, and "Tuning found, 2 waiting" stays 10+ minutes and collides
  with banners (C/82-grotto-visible.png, O/l-01-post.png,
  O/b2-strip.jpg).
- Bounties pay out on their own while saying "Ready at Tallyline Post's
  board" (O/w9-notices.tsv t 597-604).
- Toast and combat text overprint each other ("OUT OF TIME" over
  "BROKEN", "GOLD CRATE" under the badge) (O/v-w-strip2.jpg).
- Band gates can be walked round at level 1, per the zone's own QA
  (Z/docs/AAA-PLAN.md, from an earlier commit; not re-checked here).

## Disagreements

No criterion differed by 3 or more. These rows had a `?` on one or both
sides; below them, the two-point gaps where the drafts contradicted each
other on a fact, checked the same way.

| Id  | Opus | Codex | Merged | Settled by                           |
|-----|-----:|------:|-------:|--------------------------------------|
| U4  |    7 |     ? |      ? | rubric: touch feel needs a phone     |
| P6  |    ? |     ? |      ? | both `?`; no device reading          |
| P7  |    6 |     ? |      6 | evidence covers most of P7; re-check |
| M9  |    8 |     6 |      7 | zone code + both lanes' captures     |
| W7  |    6 |     8 |      7 | Codex played the toys; slabs real    |
| U7  |    8 |     6 |      7 | map is good; no world map at all     |

**U4 (7 vs `?`, merged `?`).** Both lanes measured the same layout:
seven landscape fight buttons, attack 72 px (about 18 % of 402), the
rest 44-50 px, one slot system over portrait and landscape
(X/landscape-combat-layout.json, O/l-02-fight.png). Opus scored the
layout and marked touch feel `?` inside a 7; Codex held the whole
criterion `?`. The rubric says "Touch feel (U4) and the frame rate on
the device (P6) stay `?` until Jake plays it", so the merge keeps `?`,
with the layout read (about 7) in the notes.

**P6 (`?` vs `?`, merged `?`).** Both measured headless numbers (56-60
fps; Codex's overlay: p95 16.7 ms, 234 draw calls, 725k triangles, 378
MB) and both held `?` for want of a phone. Kept.

**P7 (6 vs `?`, merged 6).** Codex's `?` rested on no fresh save
reaching the finale. But Codex itself measured most of P7 at this SHA:
death and restart (C/49-respawn-tallyline.png), the Titan killed from a
checkpoint with no deaths, the strongbox and the Cratefall hand-in
(X/titan-bot-summary.json, C/144-cratefall-turned-in.png), and a clean
fresh chain to level 8 (X/fresh-retry/report.json, no deaths or stalls)
cut only by outside kills (X/runner-interruption.txt). The zone's own QA
records a fresh boosted run to the Titan and hand-in at 4060d00, 81
commits earlier. That is evidence for a score; the unmeasured fresh
chain and a weak zone-complete beat hold it at 6. Listed under re-check.

**M9 (8 vs 6, merged 7).** The drafts contradicted each other: Codex
said aiming a bow from third person stays over the shoulder until V. The
code says aim goes to the eyes: `cr.adsEye = this.ads && ...` in
`Z/src/systems/shooter.ts`, documented in `Z/src/core/camera.ts` as
"Aiming down sights always goes to the eyes". Opus's O/d-05-aim.png and
Codex's own C/95-desktop-ads.png both show first-person arms on
right-click aim; Codex's `view: "third"` in desktop-ads-on.json is the
base-view setting, not the lens. What Codex did see is real: a bow drawn
from the hip (C/58-bow-shoulder.png) stays over the shoulder. With both
lanes' camera-inside-rock frames (O/b5-f5.png, C/80-cave-squeeze.png),
7.

**W7 (6 vs 8, merged 7).** Opus played only the range and scored the
rest from media; Codex played Target Rush, the ball run and Lock-up
Puzzle, the heavy crates and the horse course, so the toys work. Codex's
own frames (C/65-physics-yard.png, C/73-physics-orbit-e.png) confirm
Opus's point that they sit on plain concrete slabs and read as rigs. 7.

**U7 (8 vs 6, merged 7).** The zone map has everything a route plan
needs (O/p-22-map-out.png, C/18-zone-map.png: band levels, locks, pins,
fog, legend, zoom, travel). Both drafts note there is no world map
beyond the Proving Yard, which is half the criterion's name. 7.

Other one- and two-point gaps were merged on the stronger evidence:
Codex's played secret for W8 (8), Opus's quest count and field verbs for
W3 (8), the rubric's two-attacker line for M7 (6), coverage only for M10
(8; sound is `?`), the confirmed default FPS readout for U11 (5), and
both drafts' stated weaknesses for G2, M2, M4, M6, A2, A3, A8, U5, U6,
U8, U10 and P1.

## Needs a re-check in play

- **P7.** One fresh save at this SHA to the Titan kill and the Cratefall
  hand-in, uninterrupted (`tools/playthrough.sh --from fresh` with a
  stated boost), and a look at what the zone-complete beat shows.
  Codex's two fresh runs were killed from outside at levels 7 and 8, and
  Opus's Titan run mid-fight.
- **C/95-desktop-ads.png.** The frame is split down the middle: the left
  half is the first-person bow at a wall, the right half a third-person
  view of the clock plaza. It is likely a capture taken mid-transition,
  but it could be a render fault on entering aim; one desktop
  right-click aim would settle it.
- **U4 and P6** stay `?` until Jake plays on a real phone (not a lane
  re-check).

## Launch

The reviewers' commands that worked, from a scratch folder outside the
repo:

```sh
S=$TMPDIR/cratefall-review/src
mkdir -p $S && git -C ~/projects/game-demos/showcase-zone-clean-room \
  archive 26d30fcb348449077632d7ba2daedcae1879bcee | tar -x -C $S
cd $S && npm ci --no-audit --no-fund   # repo has no node_modules
# production (Opus):
npx vite build && npx vite preview --port 5210 --strictPort
# dev (Codex):
npx vite --port 5211 --strictPort --host 127.0.0.1
# play: agent-browser --session <name>, 402x874 portrait,
# ?pt=touch with tools/playtest/init.js for touch; ?dev for
# checkpoints (tools/bot/checkpoints.js); the zone's bot is
# tools/playthrough.sh --from fresh|checkpoint --boost N
```

Both lanes lost their server and browser session to outside kills (exit
143/144) during long runs, so keep runs short or retry with a persistent
browser profile in scratch.

## Verdict

Cratefall is a fun MMO zone near the bar, at 7.07. It looks finished and
owned, Brasswick is a real hub, every system works by touch, and the
supply drop, night shift and bosses give it happenings and set pieces
most zones lack; both reviewers would play another zone like it. What
stops it is polish under pressure, not missing content: fights that
routinely pile three or four robots on you, a HUD and chat that never go
quiet, a follow camera that loses the hero inside rock, snags on the
walk under a straight-line arrow, levelling carried by quests rather
than kills, and west-side toys that work but look like test rigs. Fix
the crowds, the noise and the camera and it reads as a solid AA zone.

```json
{
 "zone": "Cratefall",
 "side": "cleanroom",
 "sha": "26d30fcb348449077632d7ba2daedcae1879bcee",
 "author": "merged",
 "scores": {
  "G1": 8,
  "G2": 7,
  "G3": 8,
  "G4": 7,
  "G5": 8,
  "G6": 8,
  "W1": 8,
  "W2": 8,
  "W3": 8,
  "W4": 7,
  "W5": 8,
  "W6": 7,
  "W7": 7,
  "W8": 8,
  "W9": 6,
  "W10": 6,
  "W11": 8,
  "W12": 8,
  "M1": 8,
  "M2": 6,
  "M3": 8,
  "M4": 7,
  "M5": 7,
  "M6": 7,
  "M7": 6,
  "M8": 7,
  "M9": 7,
  "M10": 8,
  "M11": 8,
  "M12": 7,
  "A1": 7,
  "A2": 6,
  "A3": 7,
  "A4": 8,
  "A5": 7,
  "A6": 7,
  "A7": 6,
  "A8": 7,
  "U1": 8,
  "U2": 8,
  "U3": 5,
  "U4": null,
  "U5": 7,
  "U6": 6,
  "U7": 7,
  "U8": 8,
  "U9": 7,
  "U10": 7,
  "U11": 5,
  "P1": 7,
  "P2": 7,
  "P3": 6,
  "P4": 6,
  "P5": 7,
  "P6": null,
  "P7": 6
 },
 "opus": {
  "G1": 8,
  "G2": 7,
  "G3": 8,
  "G4": 7,
  "G5": 8,
  "G6": 8,
  "W1": 8,
  "W2": 8,
  "W3": 8,
  "W4": 7,
  "W5": 8,
  "W6": 7,
  "W7": 6,
  "W8": 7,
  "W9": 6,
  "W10": 6,
  "W11": 8,
  "W12": 8,
  "M1": 8,
  "M2": 7,
  "M3": 8,
  "M4": 8,
  "M5": 7,
  "M6": 8,
  "M7": 7,
  "M8": 7,
  "M9": 8,
  "M10": 7,
  "M11": 8,
  "M12": 7,
  "A1": 7,
  "A2": 6,
  "A3": 7,
  "A4": 8,
  "A5": 7,
  "A6": 7,
  "A7": 6,
  "A8": 6,
  "U1": 8,
  "U2": 8,
  "U3": 5,
  "U4": 7,
  "U5": 8,
  "U6": 7,
  "U7": 8,
  "U8": 8,
  "U9": 7,
  "U10": 8,
  "U11": 6,
  "P1": 7,
  "P2": 7,
  "P3": 6,
  "P4": 6,
  "P5": 7,
  "P6": null,
  "P7": 6
 },
 "codex": {
  "G1": 8,
  "G2": 8,
  "G3": 8,
  "G4": 7,
  "G5": 8,
  "G6": 7,
  "W1": 8,
  "W2": 8,
  "W3": 7,
  "W4": 7,
  "W5": 8,
  "W6": 8,
  "W7": 8,
  "W8": 8,
  "W9": 7,
  "W10": 6,
  "W11": 8,
  "W12": 8,
  "M1": 8,
  "M2": 6,
  "M3": 8,
  "M4": 7,
  "M5": 7,
  "M6": 7,
  "M7": 6,
  "M8": 7,
  "M9": 6,
  "M10": 8,
  "M11": 8,
  "M12": 7,
  "A1": 7,
  "A2": 7,
  "A3": 8,
  "A4": 8,
  "A5": 7,
  "A6": 7,
  "A7": 6,
  "A8": 7,
  "U1": 8,
  "U2": 8,
  "U3": 5,
  "U4": null,
  "U5": 7,
  "U6": 6,
  "U7": 6,
  "U8": 7,
  "U9": 7,
  "U10": 7,
  "U11": 5,
  "P1": 8,
  "P2": 7,
  "P3": 6,
  "P4": 6,
  "P5": 7,
  "P6": null,
  "P7": null
 },
 "notes": {
  "G1": {
   "s": "A clear, owned toy-workshop style: chunky stylised hero, orange tile roofs, the Brasswick clock tower, cyan neon and hazard stripes. It wows from the title's live 3D town and the opening fly-over over cranes and cargo drones, and holds at night on the neon Blast Wall; nothing reads as AI-concept slop.",
   "w": "The cliffs and crags are broad, flat-faced low-poly blocks with a stretched, blurry rock texture, and the west yards fall back to bare concrete slabs, so the style is nailed in town and thinner at the edges. Cold blue night spill can flatten faces and surfaces in narrow scenes.",
   "e": "O/p-01-title.png, O/p-04-open-8.png, O/d-01-title.png, O/p-35-drop.png, O/b3-strip.jpg, C/02-start.png, C/03-first-frame.png, C/04-arrival.png, C/80-cave-squeeze.png, C/media-world-board.jpg"
  },
  "G2": {
   "s": "Brasswick is dense: relief cobbles, weathered stucco and roof tile, shop signs, stalls, string lights, forge, benches, scaffolds and leaf litter. The fields carry crates, outpost stalls, derricks, smelters, signal towers and pallet racking that look like things people use.",
   "w": "The west courses (Physics Yard, hoverboard park) are wide flat concrete pads with a few props and long uninterrupted surfaces, and rocks seen close (Plumb Heights, the Rock) are one stretched texture on a big polyhedron. Repeated cliff strata and barriers show once you leave the dressed routes.",
   "e": "O/p-08-quest-tracked.png, O/p-30.png, O/p-40-post2.png, O/b3-strip.jpg, C/04-arrival.png, C/65-physics-yard.png, C/73-physics-orbit-e.png, M/zone/west-physics-yard.jpg, M/zone/west-hover-park.jpg, M/zone/brasswick-market.jpg"
  },
  "G3": {
   "s": "A real day cycle (noon, dusk, starry night in under ten minutes), rain with splash rings and wet reflective cobbles, warm lamp pools, clock lights and neon bloom at night. Shadows sit the hero and robots on the ground and the warm sun makes the town's shapes read.",
   "w": "The dusk-to-night grade swings to a heavy purple-blue that flattens the fields, and very bright emissives erase local contrast. Bloom plus the red low-health vignette can wash a fight out, and cave walls collapse to one dark or cyan value when the camera closes in.",
   "e": "O/p-17.png, O/p-31.png, O/p-35-drop.png, O/l-02-fight.png, O/b4-strip.jpg, C/03-first-frame.png, C/65-physics-yard.png, C/82-grotto-visible.png, M/zone/brasswick-storm.jpg, M/zone/slagworks-dusk.jpg"
  },
  "G4": {
   "s": "The title, the opening fly-over, the main street to the blast gate and the Titan intro are framed shots; the clock tower and gate frame the town route, ridge and spire layers give depth, and a glowing slit at the Rock leads the eye off the road. Outposts read as places from the road.",
   "w": "The follow camera crams itself into geometry: inside rocks in Rivet Row and the Rock's squeeze (only rock on screen), inside the weapons stall, against Docks container walls and inside the Titan's legs. The backs of the west yards are cut off by large barriers.",
   "e": "O/p-04-open-strip.jpg, O/t-in-strip.jpg, O/p-29-camclip.png, O/b5-strip.jpg, O/b5-f5.png, O/b2-gstrip.jpg, C/04-arrival.png, C/14-east-gate.png, C/73-physics-orbit-e.png, C/76-physics-orbit-n.png, C/78-rock-entrance.png, C/80-cave-squeeze.png"
  },
  "G5": {
   "s": "Each band reads at a glance by silhouette before its label: gold grass Crate Fields, container stacks of Pallet Docks, orange mesas and plumb derricks of Plumb Heights, wet black Slagworks with smelters, grey Rivet Row crags, cyan crystal Arc Field with tesla coils; plus the town, the steel vault and the Titan's hall.",
   "w": "The six eastern bands are variations of one industrial region: Crate Fields and Rivet Row share the same layered cliff kit, and shared paving, crates and ridges soften the seams. The west's concrete exercises look alike at a distance.",
   "e": "O/p-33-strip.jpg, O/b2-gstrip.jpg, O/b3-strip.jpg, O/b4-strip.jpg, O/b5-67.jpg, O/b6-strip2.jpg, O/v-00-01.jpg, C/media-world-board.jpg, C/101-docks-gate.png, M/zone/plumb-heights.jpg, M/zone/slagworks.jpg, M/zone/arc-field.jpg"
  },
  "G6": {
   "s": "Slash arcs, hit sparks, BROKEN stamps, guard breaks, telegraph rings and cones, the vault's laser sweeps, the supply drop's gold sky beam (read from the road), loot cubes, rain glare and puddle splashes all speak the same language as the robots and weapons.",
   "w": "Effects stack into noise in a crowd: glow rings and bloom cover the target and Rook's feet when a combo meets several enemies, and combat text overprints itself (\"OUT OF TIME\" over \"BROKEN\"). Bright arena lines and decorative lights compete for the same glance.",
   "e": "O/p-12-fight-strip.jpg, O/e1-bp-strip.jpg, O/v-w-strip.jpg, O/v-w-strip2.jpg, O/p-36-dropopen.png, C/16-first-kills.png, C/37-cratefall-guards.png, C/38-cratefall-combat.png, M/clips/storm.mp4, M/clips/warden-exam.mp4"
  },
  "W1": {
   "s": "START to control in about 8 s after a short fly-over that sells the yard, a \"Getting around\" tip, and Yardmaster Odell's yellow \"!\" in the first frame. His east-gate job becomes a tracked objective: fighting outside the gate by 2.5 min, level 2 at 3.5 to 4.3 min.",
   "w": "Odell hands two quests at once and the tracker follows the last one (The Grand Tour, 183 m the other way). The first talk prompt is a nearer bystander (Dobbin, or Lotte Brandt off screen) and both reviewers took a wrong turn; several dialogue pages come before the first choice, and the first camp converges fast for a newcomer.",
   "e": "O/p-04-open-strip.jpg, O/p-06-talk.png, O/p-08-quest-tracked.png, O/p-14-turnin.png, C/03-first-frame.png, C/04-arrival.png, C/10-quest-step.png, C/15-mite-pounce.png, C/25-level-up-and-reward.png, X/w9-timings.txt"
  },
  "W2": {
   "s": "Levels 1-20 over six banded combat regions with outposts, a credible hub, eight west courses, a four-room vault, a five-wave gauntlet, the Titan arena, storm-hour beacons and a Tally Book of 155 finds. One session moved from fighting and trading to practice, a physics puzzle and a secret.",
   "w": "The bands are mostly the same camp fight in a new set, and the course pads make the west feel like an exhibition of features. Some stretches between fixtures are plain crossings, especially when the objective sends you back the other way.",
   "e": "O/p-22-map-out.png, O/p-21-panels.jpg, O/p-10-questlog.png, C/18-zone-map.png, C/27-quest-log.png, C/65-physics-yard.png, C/86-cave-secret.png, C/media-world-board.jpg, M/zone/"
  },
  "W3": {
   "s": "36 quests: a chained main line (Odell's jobs to the named gates, the Vault, the Gauntlet and Cratefall), side jobs with voiced reasons and rewards (range practice, salvage, the Grand Tour), and Tally Brock's field quests with their own verbs (scope nests in first person, sabotage, escort, timed lamps).",
   "w": "The early jobs are plain kill and collect, and later steps rhyme with the previous band's paperwork, so dialogue does much of the differentiating. Waste Not completed the moment it was taken, from salvage already in the pack.",
   "e": "O/p-07-after-accept.png, O/p-10-questlog.png, O/p-40-post2.png, C/25-level-up-and-reward.png, C/27-quest-log.png, C/50-daily-board.png, C/51-board-rewards.png, M/features/field-puzzle.jpg, M/features/field-scope.jpg, Z/src/data/quests.ts"
  },
  "W4": {
   "s": "Six robot families that ask for different answers (the Mite's pounce, the Pallet Jack's charge strip, the diving Plumb Drone, the Riveter's mortar, Sentries), mixed camps (Docks at L4 had Jacks, Mites and Drones), rares, night-shift variants that clock on at dusk, and a gate elite on each band.",
   "w": "Rares are far too common (the first gate camp was all \"Rare Crate Mite\"), rare and night forms share chassis and motion, the first band is one silhouette for a long stretch, and the Arc Field holds only Arc Sentries (19 plus Foreman Unit 7).",
   "e": "O/p-12-fight-strip.jpg, O/b2-gstrip.jpg, C/15-mite-pounce.png, C/106-landscape-combat.png, C/111-heights-combat.png, C/120-riveter-combat.png, C/124-sentry-result.png, C/media-models-board.jpg, Z/src/data/enemies.ts"
  },
  "W5": {
   "s": "The Crate Titan is entered by a deliberate portal, assembles from crates in a letterboxed intro and fights in three named phases (Stacked, Unpacked, Core Exposed) with a planted-fist window and a shielded pylon cycle. The Vault Warden runs a three-phase laser exam, Big Pallet has a telegraphed ram, Shift Boss Slag's armour is a real gate test, and night elites (Sir Nibbles) are called out in chat.",
   "w": "In the fight the Titan mostly shows as two crate legs over the hero's head, so its silhouette is lost. Foreman Unit 7 pulled into a live Arc Sentry camp from the side in both runs, which blurs camp and elite, and Slag killed a level-12 Rook in the first exchange at about 9 % damage.",
   "e": "O/t-in-strip.jpg, O/td-strip.jpg, O/v-w-strip.jpg, O/v-w-strip2.jpg, O/e1-bp-strip.jpg, O/b6-strip2.jpg, C/117-shift-boss-slag.png, C/118-slag-exchange.png, C/124-sentry-result.png, C/133-titan-intro.png, C/138-titan-shielded.png, C/140-titan-p3.png, C/141-titan-collapse.png, X/titan-bot-summary.json"
  },
  "W6": {
   "s": "Guarded supply drops with a guard clear and a protected channel, bounties, a kill-contract board, a five-wave gauntlet that seals three courts (started by hand, wave 1 cleared), the vault, Overtime runs and the Long Shift.",
   "w": "Most of it is the same \"clear the set\" against ordinary robots in different wrappers. Three bounties paid themselves out mid-fight with no choice noticed, and the Gauntlet's porch-to-court approach tripped the navigation bot.",
   "e": "O/p-34-drop.png, O/p-36-dropopen.png, O/w9-notices.tsv (t 597-604), C/37-cratefall-guards.png, C/44-cratefall-channel.png, C/128-gauntlet-live.png, C/129-gauntlet-live-result.png, X/gauntlet-live-result.json, M/zone/gauntlet-wave.jpg, M/features/after-hours-overtime.jpg"
  },
  "W7": {
   "s": "The quiet west half has real toys that work: Target Rush (started, a target hit), a ball-run lever whose ball moved the Lock-up Puzzle to 1/3, heavy crates on pressure plates, a riding course with a live timer, the weapon range, hoverboard park, climb yard, grapple course, zipline and the Rock's vistas, each with a personal best.",
   "w": "The courses sit on wide, sparsely dressed concrete slabs, so they read as test rigs or demonstrations, each opened by its own sign. Getting round the ball run hit two blocked directions before the perimeter exit.",
   "e": "O/p-17.png, O/p-19-dummy.png, C/62-target-rush.png, C/63-target-rush-play.png, C/67-ball-roll.png, C/72-physics-snag.jpg, C/77-trail-around-yard.png, C/146-riding-live.png, M/zone/west-physics-yard.jpg, M/clips/hoverboard.mp4, M/clips/riding.mp4"
  },
  "W8": {
   "s": "Hinted secrets that pay: the Rock's glow is seen from outside, and its squeeze led to Squeeze Cave (60 XP) and the Climber's Stash (140 XP, 180 scrip). The Tally Book tracks 52 brass cogs, 19 caches, 9 vistas, 5 secrets, 6 rares, medals and signal posts with hints; a cog dropped in the first fights.",
   "w": "The hints are formulaic (\"Low down, tucked in beside something, south of...\" five times in a row). At the cave bend the wall swallows the camera, and the stash was visible long before the route to it was.",
   "e": "O/p-21-panels.jpg, O/w9-notices.tsv (t 605.7), C/78-rock-entrance.png, C/80-cave-squeeze.png, C/86-cave-secret.png, C/87-cache-opened.png, X/opening-events.json"
  },
  "W9": {
   "s": "Never a dead stretch: an interaction every 35-90 s (talk, accept, fight, travel, shop, range, drop, course) and a designed set piece every few minutes (fly-over, supply drop and its fail branch, nightfall, a night-elite sighting, the grotto). Grouped by new beats, notices land at a 31 s median.",
   "w": "It never ebbs: the raw HUD log has 16 text lines a minute (7 of them chat) and never more than 17 s of quiet. Set pieces come every 2-4 min by the HUD log, and the lulls that exist are walks (88 s notice gap, 163 s interaction gap) rather than designed rests.",
   "e": "W9 tables below; O/w9-notices.tsv, X/w9-timings.txt, X/manual-log.txt, C/37-cratefall-guards.png, C/82-grotto-visible.png"
  },
  "W10": {
   "s": "Roads, lit gates, route labels and Signal Posts make the zone's shape legible; roads run from the gates to each band's outpost, and the waypoint leads through town cleanly.",
   "w": "The walks snag: a fence on the range path, the Blast Wall when cutting across, a signal post, a boulder in Plumb Heights, narrow Docks container alleys, the Physics Yard's blocked rear and the Rock's bend. The quest arrow is a straight line through buildings and course walls, and the zone's own QA notes band gates can be walked round.",
   "e": "O/p-20.png, O/p-31.png, O/l-02-fight.png, O/b3-strip.jpg, O/b2-gstrip.jpg, C/12-town-street.png, C/14-east-gate.png, C/19-tallyline-post.png, C/72-physics-snag.jpg, C/77-trail-around-yard.png, C/80-cave-squeeze.png; Z/docs/AAA-PLAN.md \"Band gates can be walked around\""
  },
  "W11": {
   "s": "The Cratefall supply drop has a countdown, a gold beam seen across the zone, three guards, a channel, a payout, other adventurers converging, and a fail branch (\"The freighter reclaimed the supply drop\") with a chat reaction. The night shift clocks on with tougher robots and night elites, and storm hour needs four beacons.",
   "w": "The event card ticks every second in the tracker and repeats \"Gold Crate\" banners over other toasts, sharing the HUD with quest and course timers so you must work out which clock matters. The repeat drop is weaker once the guard-and-channel pattern is learned.",
   "e": "O/p-28-chat.png, O/p-34-drop.png, O/w9-notices.tsv (t 480-522, 611, 641), O/b2-strip.jpg, C/35-cratefall-announcement.png, C/37-cratefall-guards.png, C/44-cratefall-channel.png, C/45-cratefall-payout.png, C/83-chat-open.png, M/zone/storm-beacon.jpg"
  },
  "W12": {
   "s": "One idea throughout: crates from the sky. The supply drop is the early signature (landmark, robots, adventurers and reward in one beat), echoed by the crate-stacking loading toy and a raid boss made of crates. The charm is in the names and jokes (Forklift Certified, Sir Nibbles, \"Three metres of reach welded to a bad attitude\").",
   "w": "The west half's exercises sit apart from progression and carry less charm than the east, so a levelling route skims the zone's best contrasts, and the grind spreads the bespoke beats out.",
   "e": "O/p-00-loading.png, O/t-in-strip.jpg, O/p-25-shop.png, O/e1-bp-strip.jpg, C/03-first-frame.png, C/37-cratefall-guards.png, C/65-physics-yard.png, M/combat/titan-intro.jpg, M/zone/titan-arena.jpg"
  },
  "M1": {
   "s": "38 town and outpost NPCs, porters on routes, named simulated adventurers with levels and titles who fight beside you and gather at the drop, zone/trade/group chat with LFG, \"ding! grats\" on a level, and the freighter and night shift running without you.",
   "w": "Chat runs at about seven lines a minute, too busy to read as people, and Group and Trade talk promises actions the quick replies can't give. Lines and poses repeat within one session, revealing one script.",
   "e": "O/p-34-drop.png, O/p-28-chat.png, O/p-04-open-strip.jpg, O/w9-notices.tsv (t 207.8, 210.7), C/04-arrival.png, C/40-cratefall-last-guard.png, C/83-chat-open.png, C/84-chat-reply.png, M/clips/town-life.mp4"
  },
  "M2": {
   "s": "Levels 1-20 over six three-level bands, level numbers on every nameplate, band levels on the map, level gates on offers and vendor stock, kill XP and a level-up that restores resources; givers show \"!\" by level.",
   "w": "Quest XP carries the levelling: the first camp gave 72 XP and Odell's hand-in 260 (the zone's own QA says the same). Con colour is not obvious (names white, rares purple) and no grey \"!\" was seen.",
   "e": "O/p-11-walk-east.png, O/p-23-map-legend.png, O/p-06-talk.png, C/17-after-first-camp.png, C/25-level-up-and-reward.png, C/31-weapons-shop.png, C/101-docks-gate.png, Z/src/data/balance.ts"
  },
  "M3": {
   "s": "Brasswick has three quest givers by tier, an armoury, a tinker, a stable hand, a contract board and a trophy wall around a legible clock plaza; each conversation is a framed close-up with lines and offers, and outposts carry small versions of the same services.",
   "w": "The givers stand in a cluster with overlapping nameplates, so the \"!\" floats over the wrong NPC from a distance and proximity offers a bystander first. Long dialogue and separate counters add friction when several jobs are ready.",
   "e": "O/p-05-odell.png, O/p-06-talk.png, O/p-24-voss.png, O/p-30.png, C/04-arrival.png, C/22-return-fast-travel.png, C/30-weapons-conversation.png, C/50-daily-board.png, M/hud/contract-board.jpg"
  },
  "M4": {
   "s": "Accept, track, turn in, buy, sell and chat all worked by touch: a 60 scrip bow bought and equipped, Copper Wire sold in both runs (scrip 227 to 230; wire 8 to 7 for 3 scrip), a chat quick reply posted, and a manual track change took.",
   "w": "The tracker silently swaps to the newest quest and once vanished on the walk back, and bounties pay out on their own while saying \"Ready at Tallyline Post's board\". Selling has two routes (shop and conversation) that look different.",
   "e": "O/p-10-questlog.png, O/p-26-sell.png, O/p-26b-sold.png, O/p-27-supplies.png, O/p-28-chat.png, C/33-bow-purchase.png, C/84-chat-reply.png, C/148-sell-confirm-after.png, C/149-quest-track-switch.png, X/sale-before.json, X/sale-after.json, X/quest-track.json"
  },
  "M5": {
   "s": "Scrip, salvage parts with sell prices, weapons unlocked by level, tinker upgrades, forge tiers, tunings and epic finds; the first drop paid 52 scrip, the Rock stash 180, and a 60 scrip bow changed how the game plays.",
   "w": "Scrip floods (1,658 by level 3 at 15 min) with little to spend it on early, the bought bow competes with the next quest's reward, and \"Tuning found, 2 waiting\" never says what to do. Several payouts at once are hard to parse.",
   "e": "O/p-25-shop.png, O/p-26-sell.png, O/p-35-drop.png, C/16-first-kills.png, C/33-bow-purchase.png, C/45-cratefall-payout.png, C/90-cave-exit.png, M/hud/tinker.jpg"
  },
  "M6": {
   "s": "Fight, loot, hand in, level, buy or unlock a weapon, push to the next band: within eight minutes a hunt, a level, a new attack style and the first drop opened, and both 15-minute sessions ended on a payoff (a drop opened, a cave stash).",
   "w": "Early fights are little threat and quest XP does more than kills (the zone's own QA: \"Combat is no threat\"), while the first gate approach swings to a death. Several systems unlock together at level 2 and compete for one clean next step.",
   "e": "O/p-36-dropopen.png, C/25-level-up-and-reward.png, C/33-bow-purchase.png, C/45-cratefall-payout.png, C/49-respawn-tallyline.png, C/87-cache-opened.png; W9 tables; Z/docs/AAA-PLAN.md \"Combat is no threat\""
  },
  "M7": {
   "s": "Telegraph rings and cones, off-screen attacker arrows at the screen edge, a stagger meter with BROKEN and a finisher, dodge-roll, weapon swap strikes, \"playing dead\" mites, and elite mechanics with a tell and an answer.",
   "w": "More than two attackers is normal: three attack slots on the first gate road (downed seconds later), four or more at the gate camp, drop guards plus a camp, Foreman plus sentries. Tight portrait framing and stacked sparks lose the threatening bodies even with edge arrows.",
   "e": "O/p-12-fight-strip.jpg, O/p-34-drop.png, O/b2-gstrip.jpg, O/b6-strip2.jpg, O/v-w-strip2.jpg, C/15-mite-pounce.png, C/49-respawn-tallyline.png, C/106-landscape-combat.png, X/opening-events.json, Z/src/systems/mobs.ts"
  },
  "M8": {
   "s": "Run, sprint, jump and roll change routes quickly (town to gate in about 10 s), the Rock's squeeze answers a sideways step, and the loaner horse mounted reliably and ran the lakeside course with a live timer; a hoverboard, zipline and grapple exist.",
   "w": "Small turns are easy to miss at speed while auto-follow and the camera both adjust; the first timed rings were missed on the mounted jump and turn. A fence on a waypoint path needed a jump the guide did not show, and climbing was not played by hand.",
   "e": "O/p-11-walk-east.png, O/p-20.png, C/12-town-street.png, C/85-cave-turn.png, C/145-riding-mounted.png, C/146-riding-live.png, X/mount-start.json, X/mount-end.json, M/features/hoverboard.jpg, M/clips/zipline-into-town.jpg"
  },
  "M9": {
   "s": "The aim camera works: third person over the shoulder, and aiming a bow (right click on desktop, the target button on touch) takes the lens to the eyes with first-person arms. On desktop right-click aim is a toggle by default (\"Click: stays aimed\", hold is a setting); V switches the base view.",
   "w": "A bow drawn from the hip stays over the shoulder (first person comes with aim, not with the draw). The follow camera has weak collision: it sits inside rock in Rivet Row and the Rock's squeeze with only rock on screen, and inside stalls and the Titan's legs.",
   "e": "O/d-03-aimsettings.png, O/d-04-bow.png, O/d-05-aim.png, O/d-06-07.jpg, O/b5-f5.png, O/p-29-camclip.png, C/58-bow-shoulder.png, C/59-bow-first-person.png, C/80-cave-squeeze.png, C/95-desktop-ads.png, Z/src/systems/shooter.ts (adsEye), Z/src/core/camera.ts"
  },
  "M10": {
   "s": "Coverage is broad, all synthesised Web Audio: music for town, explore, six bands, night, storm, dungeon, gauntlet, combat intensity, boss phases and victory; surface footsteps, weapon, reload and robot SFX; a tells bus for every elite mechanic; wind, rain, birds, machinery and positional fountain, market and pylon sources.",
   "w": "There are no recorded samples, and neither lane could hear it: weight, mix and phone-speaker sound stay `?` until Jake listens.",
   "e": "Z/docs/AUDIO.md, Z/src/core/audio/director.ts, Z/src/core/audio/director-content.ts, Z/src/core/audio/director-mech.ts, Z/src/core/audio/music.ts, Z/src/core/audio/sfx-robots.ts"
  },
  "M11": {
   "s": "A fast day cycle into a starry night, rain and storms, night-only elites and variants, a recurring supply drop with variants, a daily board, the Tally Book, personal bests and after hours (backhaul orders, Overtime under a daily rule with medals, the Long Shift).",
   "w": "Many return reasons are counters or reward variants in familiar places. After hours lives in the Tally Book's Shifts tab, where the zone's own playtest found it hard to find, and storm and after-hours breadth was seen mostly in media.",
   "e": "O/p-17.png, O/b2-strip.jpg, O/l-01-post.png, C/04-arrival.png, C/61-physics-arrival.png, C/144a-after-hours-tally.png, X/opening-events.json, M/features/tally-book.jpg, M/features/after-hours-overtime.jpg; Z/docs/PLAYTEST.md \"Endgame\""
  },
  "M12": {
   "s": "Yes, both would play another zone like it: the town, the drops and the boss intros pull you on, and the first drop and the Titan are two ends of one theme with enough quiet play between.",
   "w": "What would stop them is the noise (chat, toasts, badges), long repeat stretches between set pieces, and a camera that loses the hero or the next turn in tight places.",
   "e": "The play logs; O/t-in-strip.jpg, O/b5-f5.png, C/37-cratefall-guards.png, C/137-titan-rifle-result.png, C/142-titan-victory.png, C/144-cratefall-turned-in.png"
  },
  "A1": {
   "s": "Rook is a detailed chunky figure with a readable silhouette: goggles, a streaming cloth scarf, a blue-lit backpack, layered padding and boots. The weapon in hand and on the back changes with the loadout, and first person shows bow and hands.",
   "w": "Armour upgrades do not show on the body, so Rook looks the same at level 1 and level 20, and face and limbs are less expressive at play distance than the pack and weapons.",
   "e": "O/p-04-open-8.png, O/p-21-panels.jpg, O/b6-strip.jpg, O/td-strip.jpg, C/04-arrival.png, C/28-character.png, C/59-bow-first-person.png, C/97-desktop-melee.png"
  },
  "A2": {
   "s": "Starts, stops, run, sprint, hop, jump and roll read and respond, with a convincing held run; the scarf, pack and weapon follow the motion, and the step across a sloped yard reads in pose and speed.",
   "w": "No slope foot-planting was seen and neither lane climbed by hand. Fast heading changes swing view and model at different speeds, and Rook got wedged into a Plumb Heights boulder and lost at prop edges and the cave squeeze.",
   "e": "O/p-16.png, O/p-33-strip.jpg, O/b3-strip.jpg, C/12-town-street.png, C/65-physics-yard.png, C/75-physics-orbit-w.png, C/80-cave-squeeze.png, M/clips/town-life.mp4"
  },
  "A3": {
   "s": "A sword chain builds to deliberate impacts with recoil, guard-break slack and a swap strike; spear thrusts, a bow draw with windup and release, knockdown on a big hit, a finisher, and robots that stagger, lie down and collapse.",
   "w": "Hit-stop was not measured by either lane, and at phone size the brightest hit effects and converging enemies bury the point of contact and the strongest poses.",
   "e": "O/p-12-fight-strip.jpg, O/v-w-strip.jpg, O/d-05-aim.png, C/16-first-kills.png, C/57-training-dummies.png, C/60-bow-shot.png, C/106-landscape-combat.png, M/clips/sword-string-finisher.mp4, M/clips/bow-full-draw.mp4"
  },
  "A4": {
   "s": "Each robot has its own silhouette and the workshop palette: crate spider Mites, a front-heavy forklift Pallet Jack, a quadcopter Drone, a squat Welder with a fuel tank, a bipedal Riveter, a coil-heavy tripod Sentry, the Big Pallet truck, the Warden's shielded cube and the Titan of crates.",
   "w": "Rares and night-shift variants are mostly a tint or glow, not a new shape, and several small overlapping copies in a camp read as one mass on a phone.",
   "e": "O/e1-bp-strip.jpg, O/b4-strip.jpg, O/b5-67.jpg, O/b6-strip2.jpg, O/v-w-strip.jpg, C/media-models-board.jpg, C/15-mite-pounce.png, C/106-landscape-combat.png, M/combat/robot-night.jpg, M/combat/robot-rare.jpg"
  },
  "A5": {
   "s": "Idle hovering and scuttling, Mites that coil, lunge and play dead, Jacks that wind up before a marked charge, drones that telegraph from above, a telegraphed ram and fist slam, and broken and death poses that end into scrap and loot cubes.",
   "w": "Big enemies move stiffly and the Titan's motion is hidden by the camera at its feet. In groups a lunge and a recoil read the same, especially off the phone frame, and variant motion follows the family, not the livery.",
   "e": "O/e1-bp-strip.jpg, O/p-12-fight-strip.jpg, O/t-f-strip.jpg, C/15-mite-pounce.png, C/16-first-kills.png, C/106-landscape-combat.png, C/111-heights-combat.png, M/clips/night-shift.mp4"
  },
  "A6": {
   "s": "NPCs are on style and each has a hat, colour, prop or job kit (Odell's hard hat, Tally Brock's glasses, Dobbs's apron, Voss at the armoury); simulated adventurers carry gear and titles that set them apart from vendors.",
   "w": "The bodies share one rig, and the conversation close-up shows similar faces and proportions under different outfits, with stiff claw hands; side characters lean on nameplates in a crowd.",
   "e": "O/p-06-talk.png, O/p-40-post2.png, O/p-14-turnin.png, C/07-quest-giver.png, C/30-weapons-conversation.png, C/40-cratefall-last-guard.png, M/features/adventurers.jpg"
  },
  "A7": {
   "s": "Idles, a talk pose with small mouth and head motion, porters walking routes through the street, an adventurer resting on a bench, and adventurers walking to the live drop with purpose.",
   "w": "No reactions to the player beyond the conversation camera, the close-up talk pose barely moves and repeats, and supporting characters have less business than the places they work in.",
   "e": "O/p-04-open-strip.jpg, O/p-14-turnin.png, C/06-odell.png, C/10-quest-step.png, C/30-weapons-conversation.png, C/40-cratefall-last-guard.png, M/clips/town-life.mp4"
  },
  "A8": {
   "s": "Biscuit the loaner horse has a saddle, harness and warm hide on style; horse and Rook read as a pair when riding, with gait changes and a mount jump on the live course; a hoverboard adds a second ride.",
   "w": "One horse and one board is a modest range, and the horse has fewer expressive beats than the humanoids.",
   "e": "C/145-riding-mounted.png, C/146-riding-live.png, M/features/horse.jpg, M/features/hoverboard.jpg, M/clips/riding.mp4, M/clips/hoverboard.mp4"
  },
  "U1": {
   "s": "The live 3D town behind a bold brass-orange CRATEFALL wordmark, one large START (\"Level 1 in Brasswick to the Crate Titan\"), settings and a view toggle, and a returning card with level, quest and time played.",
   "w": "On desktop the clock tower sits behind \"THE PROVING YARD\"; the support text is small in portrait, and a camera setting is offered before the player knows what it changes.",
   "e": "O/p-01-title.png, O/d-01-title.png, C/02-start.png, M/hud/title-l.jpg, M/hud/title-d.jpg"
  },
  "U2": {
   "s": "A playable crate-stacking toy, rotating lore tips and named stage bars (engine, cast, surfaces, construction); its icon and palette are Cratefall's before the terrain loads. Worth watching.",
   "w": "It is a dark panel stack, not a picture of the zone, and the megabyte counts take more attention than a player needs (about 29.5 MB on a cold dev launch).",
   "e": "O/p-00-loading.png, C/01-loading.png, M/features/loading.jpg"
  },
  "U3": {
   "s": "The action set is icons with one large attack button, HP is a slim bar, the minimap sits at the edge, chat opens from an icon with a badge, and context changes for aim, skills and interact are small.",
   "w": "It is busy: a multi-line quest tracker, chat lines printed on the HUD, a ticking event card, a course timer that lingered into the Rock's cave, a \"Tuning found\" badge that stayed 10+ minutes, health and an FPS counter in quiet play, and toasts stacked in the middle third.",
   "e": "O/p-08-quest-tracked.png, O/p-16.png, O/p-40-post2.png, O/l-01-post.png, O/w9-notices.tsv, C/04-arrival.png, C/16-first-kills.png, C/65-physics-yard.png, C/80-cave-squeeze.png, C/92-landscape-explore.png"
  },
  "U4": {
   "s": "Layout measured in both emulated forms: portrait and landscape use the same slots; seven fight buttons in landscape, attack 72 px (about 18 % of 402 px), the rest 44-50 px, all icons; nothing fights the stick and the right-thumb set stays put. On layout alone this reads about 7.",
   "w": "Toasts collide (\"GOLD CRATE\" under the Tuning badge, \"SET COMPLETE\" under it again) and quest, event and course timers compete for the first glance. Touch feel, thumb reach and safe area need a real phone, so the score is `?` per the rubric.",
   "e": "O/p-04-open-8.png, O/l-01-post.png, O/l-02-fight.png, O/b2-strip.jpg, O/t-intro-strip.jpg, C/92-landscape-explore.png, C/106-landscape-combat.png, X/landscape-layout.json, X/landscape-combat-layout.json"
  },
  "U5": {
   "s": "A full MMO HUD: unit frame, centred action bar with key labels, a chat window with tabs, quest tracker, minimap with clock, a menu bar with hotkeys and an XP bar; mouse aim and keyboard actions work with no touch buttons over the play space.",
   "w": "Tracker, chat and minimap text is very small at 1440x900, and the permanent task list and peripheral frames are a working MMO base rather than a tuned hierarchy (the anchors' \"appears when it changes\" is not met).",
   "e": "O/d-02-hud.png, O/d-04-bow.png, C/94-desktop-map.png, C/95-desktop-ads.png, C/97-desktop-melee.png, M/hud/fighting-d.jpg"
  },
  "U6": {
   "s": "A round parchment minimap with north, heading, roads, quest and POI pips, the zone name and clock; the tracked waypoint, a Signal Post and the event can be followed without opening the map.",
   "w": "It is small in portrait for close-set points, it is a black disc inside the vault, and in tight geometry it gave less route help than the main map.",
   "e": "O/p-08-quest-tracked.png, O/v-00-01.jpg, C/04-arrival.png, C/19-tallyline-post.png, C/78-rock-entrance.png, C/92-landscape-explore.png"
  },
  "U7": {
   "s": "A parchment zone map you can plan a route on: band levels, roads, gate locks, quest and POI pins, fog over the unseen, a legend, zoom, pan and Signal Post travel with confirm, working at all three viewports.",
   "w": "There is no world map beyond the Proving Yard, so half the criterion is missing. The phone view opens on a zoomed slice, the travel list covers much of it, and zoomed out the top third is empty.",
   "e": "O/p-21-panels.jpg, O/p-22-map-out.png, O/p-23-map-legend.png, C/18-zone-map.png, C/20-travel-view.png, C/21-travel-confirm.png, C/89-map-legend.png, C/93-landscape-map.png, C/94-desktop-map.png"
  },
  "U8": {
   "s": "The pack is an icon grid with counts, sort and item choices; the character sheet shows a portrait, loadout, slots and every stat with its source (\"Pim's plate lining adds more\"); shop and gear carry consistent weapon and currency cues.",
   "w": "The pack opens at half height while the other panels are full height, small labels and icon-only tabs take an extra glance in portrait, and slot management arrives with the second weapon before the player knows two stances.",
   "e": "O/p-21-panels.jpg, C/28-character.png, C/29-inventory.png, C/33-bow-purchase.png, M/hud/bag-gear.jpg, M/hud/loadout.jpg"
  },
  "U9": {
   "s": "The log is clean: active, open and done tabs, objectives with checkboxes and counts, rewards and giver names up front, Track, Map and Abandon; the tracker gives a waypoint with a distance and made the First Day hand-in clear.",
   "w": "The tracker switched to the last-accepted quest and once vanished on the walk back, and its arrow is a straight line through fences, buildings and course walls, so the next physical turn is less clear than the next objective.",
   "e": "O/p-10-questlog.png, O/p-08-quest-tracked.png, O/p-20.png, C/17-after-first-camp.png, C/27-quest-log.png, C/55-range-arrival.png, C/72-physics-snag.jpg"
  },
  "U10": {
   "s": "Chat is an icon with a badge that opens to tabs and one-tap replies and emotes (a Thanks was posted). The shop lists level, power, cost and class, and sells \"1\" or \"ALL\" per item in one tap.",
   "w": "The badge sits at \"9+\" all the time, so it stops meaning anything, and chat lines still preview on the HUD, so chat is not light. Buying and selling route through two different-looking views.",
   "e": "O/p-28-chat.png, O/p-26-sell.png, O/p-25-shop.png, C/31-weapons-shop.png, C/32-sell-salvage.png, C/33-bow-purchase.png, C/83-chat-open.png, C/84-chat-reply.png, C/148-sell-confirm-after.png"
  },
  "U11": {
   "s": "Hints fire once at the moment they matter (Getting around, quest marks, attacks, repair kits, Ranged weapons, Scope it, Gate elite, Bounties), short and tied to a trigger; `?dev` controls stay off the normal URL.",
   "w": "A green FPS readout shows to every player: `fps: true` is the default setting. Tips arrive several a minute in the first ten minutes, and timer chips and guidance keep their place after the moment has passed.",
   "e": "O/p-04-open-8.png, O/d-02-hud.png, O/w9-notices.tsv, C/04-arrival.png, C/58-bow-shoulder.png, C/64-portrait-perf.png, C/82-grotto-visible.png, Z/src/systems/state.ts line 131"
  },
  "P1": {
   "s": "No grid floors, stencils or grey boxes anywhere either lane went; the playable space looks authored, with diegetic floor markings and course plates and gear that look like built equipment.",
   "w": "The west course floors are broad plain concrete slabs with repeated boxes, and some boulders are one stretched texture, which reads close to blockout at distance.",
   "e": "O/b3-strip.jpg, C/04-arrival.png, C/65-physics-yard.png, C/68-heavy-crate-before.png, C/73-physics-orbit-e.png, M/zone/west-physics-yard.jpg, M/zone/west-hover-park.jpg"
  },
  "P2": {
   "s": "One style across town, bands, vault, arena and interface: palette, sign lettering, crate wood and robot fittings share the workshop identity across materials and scale.",
   "w": "Half-done corners: the west yards' concrete backs and barriers, the stretched cliffs and cave texture, busy bloom, and HUD text that overprints itself.",
   "e": "O/b3-strip.jpg, O/v-w-strip2.jpg, C/04-arrival.png, C/72-physics-snag.jpg, C/80-cave-squeeze.png, C/106-landscape-combat.png, M/zone/west-physics-yard.jpg"
  },
  "P3": {
   "s": "Town and outposts hold up from all sides, and a four-way spin in the Physics Yard showed real assets, surfaces and skyline all round.",
   "w": "Close to rock it falls apart (blurry faces, the camera inside it), the Docks' container walls are flat panels at arm's length, and the yard perimeter repeats plain barrier backs.",
   "e": "O/b5-strip.jpg, O/b5-f5.png, O/b3-strip.jpg, O/b2-gstrip.jpg, C/73-physics-orbit-e.png, C/74-physics-orbit-s.png, C/75-physics-orbit-w.png, C/76-physics-orbit-n.png, C/80-cave-squeeze.png"
  },
  "P4": {
   "s": "Knockback, robots that lie down, loot that pops and falls, a ball run and cradle that move the puzzle counter, heavy crates that stay seated on the plates, and respawn on solid ground; no floating props.",
   "w": "The camera clips into geometry often, Rook wedged into a Plumb Heights boulder and held against the Rock's collider with the view in the wall, and the Physics Yard's blocked rear took several tries to tell from an exit.",
   "e": "O/p-29-camclip.png, O/b3-strip.jpg, O/b5-f5.png, C/66-ball-run-lever.png, C/67-ball-roll.png, C/68-heavy-crate-before.png, C/69-heavy-crate-push.png, C/72-physics-snag.jpg, C/80-cave-squeeze.png"
  },
  "P5": {
   "s": "Long sessions in both lanes (about 45 minutes in one) across every band, the vault, the gauntlet and the arena, three layouts and Signal travel with no crash, soft lock or fall through the world; zero uncaught page errors; death returns you safe.",
   "w": "The zone's own QA records falls through the vault floor (now caught by a safety net; cause not found). A vault checkpoint save reloaded with no robots outside (a dev path), and the bot's first Gauntlet route failed where a hand route worked.",
   "e": "O/t-f-strip.jpg, C/49-respawn-tallyline.png, C/86-cave-secret.png, C/128-gauntlet-live.png, X/browser-errors.txt; Z/docs/AAA-PLAN.md \"The vault stall, found\""
  },
  "P6": {
   "s": "Headless portrait, high preset, DPR 3 at renderer ratio 2: 56.8 fps average over 30 s, p95 16.7 ms, 234 peak draw calls, 725k peak triangles, 378 MB heap; the in-game counter read 56-60 under load in every lane frame.",
   "w": "Four frames over 25 ms and a 583 ms max in that run, on a shared host with screenshots. No phone reading, so `?` until Jake plays it on a device.",
   "e": "C/64-portrait-perf.png, X/portrait-perf.txt, O/p-04-open-8.png, O/b4-strip.jpg, O/td-strip.jpg"
  },
  "P7": {
   "s": "Death and restart work (\"DOWN, nothing is lost\", back at the lit post at full health). At this SHA, from the level-18 checkpoint, a hand entry plus the zone's competent bot killed the Titan in 226 game seconds with no deaths, opened the strongbox and turned in Cratefall. A fresh boost-50 run went level 1 to 8 with no deaths or stalls before the runner was killed, and the zone's own QA records a fresh boosted run to a Titan kill and hand-in at 4060d00.",
   "w": "No lane saw a fresh save reach the Titan at this SHA (both lanes' servers were killed from outside), so the unforged chain is cited, not measured. The zone-complete moment is a banner and a strongbox; after the hand-in play just carries on at the armoury.",
   "e": "O/t-f-strip.jpg, O/td-strip.jpg, C/49-respawn-tallyline.png, C/142-titan-victory.png, C/144-cratefall-turned-in.png, X/titan-bot-summary.json, X/fresh-retry/report.json, X/runner-interruption.txt; Z/docs/AAA-PLAN.md \"Full run, boosted x10\"; Z/src/world/arena.ts line 972"
  }
 },
 "verdict": "Cratefall is a fun MMO zone near the bar, at 7.07. It looks finished and owned, Brasswick is a real hub, every system works by touch, and the supply drop, night shift and bosses give it happenings and set pieces most zones lack; both reviewers would play another zone like it. What stops it is polish under pressure, not missing content: fights that routinely pile three or four robots on you, a HUD and chat that never go quiet, a follow camera that loses the hero inside rock, snags on the walk under a straight-line arrow, levelling carried by quests rather than kills, and west-side toys that work but look like test rigs. Fix the crowds, the noise and the camera and it reads as a solid AA zone.",
 "top_strengths": [
  "Happenings with a clock and a fail branch: the Cratefall supply drop (countdown, a beam seen across the zone, guards, a channel, a payout, adventurers converging, a reclaim if missed), the night shift and storm hour change the zone without you (W11, W12, M1).",
  "A style it owns and a strong first frame: the live 3D title, the fly-over and Brasswick's street carry one workshop identity into robots, NPC clothes, cranes and loot crates (G1, U1, M3).",
  "Bosses and elites as set pieces: the Titan's crate-assembly intro and three phases, the Warden's laser exam, Slag's armour, elite tells with answers (W5).",
  "Real MMO systems that all work by touch: givers, quest log, buy and sell, chat replies, a fogged zone map with travel, the Tally Book, and early rewards that change play (a 60 scrip bow, Signal Posts) (M3, M4, U7, U8).",
  "A west side worth leaving the road for: Target Rush, a working physics puzzle, the horse course and the Rock's hinted secret that pays in the same economy as fighting (W7, W8)."
 ],
 "top_gaps": [
  "Fights are crowds. Three to four or more attackers is normal (first gate road, gate camp, drop guards plus a camp, Foreman plus sentries); cap ordinary attack slots at two and make edge warnings readable against the effect stack (M7, W5).",
  "Noise, no ebb. Sixteen HUD lines a minute, seven of them chat, a stuck Tuning badge, a 9+ chat badge, ticking event cards and stale course timers; cut chat on the HUD, retire stale chips and let quiet happen (W9, U3, U10, U11, M1).",
  "Camera collision. The camera sits inside rock (Rivet Row, the Rock's bend), stalls and the Titan's legs and loses the hero; a Rivet Row fight was fought blind (M9, G4, P3, P4).",
  "Traversal and wayfinding. Fences, the Blast Wall, boulders, container pockets and the Physics Yard's blocked rear, with a straight-line arrow through them; route the guide round walls and entrances (W10, U9, M8).",
  "Levelling by quest, not kills. Quest XP carries the climb (72 XP from the first camp, 260 from Odell), early fights are no threat, and con colours are unclear; let kills and band goals drive levels (M2, M6).",
  "The west toys look like rigs. Working toys on wide plain concrete slabs; dress them like the town and tie two or three of them to the combat path (W7, G2, P1, W12).",
  "First elite reads. Gatecrasher's road and Slag's first exchange kill before the answer is learned; Foreman Unit 7 pulls into a live camp. Give a low-risk opening and a clean pull (W5, M7).",
  "Quest hand-holding. The tracker jumps to the newest quest and once vanished; bounties pay themselves while pointing at the board; Waste Not completes on accept (U9, M4, W1, W3).",
  "Economy without a sink. 1,658 scrip at level 3 with little to buy, and \"Tuning found, 2 waiting\" never says what to do (M5).",
  "A zone-complete moment and variety. After the Titan, a banner and a strongbox, then play carries on at the armoury; rares too common, Arc Field all sentries, night variants a tint (P7, W4, A4)."
 ],
 "fix_first": [
  "The follow camera ends up inside rock with the hero out of view, mid fight in Rivet Row and at the Rock's bend (O/b5-f5.png, C/80-cave-squeeze.png).",
  "An FPS readout shows to every player: `fps: true` is the default in `Z/src/systems/state.ts` line 131 (O/p-04-open-8.png, C/64-portrait-perf.png).",
  "More than two ordinary attackers engage at once (C/49-respawn-tallyline.png, X/opening-events.json, O/p-34-drop.png).",
  "The quest tracker swaps to the newest quest on accept and once vanished on the walk back (O/p-08-quest-tracked.png, O/p-20.png).",
  "Stale HUD state: the Lock-up Puzzle timer stays up after leaving the course, and \"Tuning found, 2 waiting\" stays 10+ minutes and collides with banners (C/82-grotto-visible.png, O/l-01-post.png, O/b2-strip.jpg).",
  "Bounties pay out on their own while saying \"Ready at Tallyline Post's board\" (O/w9-notices.tsv t 597-604).",
  "Toast and combat text overprint each other (\"OUT OF TIME\" over \"BROKEN\", \"GOLD CRATE\" under the badge) (O/v-w-strip2.jpg).",
  "Band gates can be walked round at level 1, per the zone's own QA (Z/docs/AAA-PLAN.md, from an earlier commit; not re-checked here)."
 ]
}
```
