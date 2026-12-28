# Zone review, round 4: Cratefall

> Written by: Claude (Opus merger lane)

A review of this game as an MMO zone, made 2026-12-27 at commit
`c4a1ff8`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R4.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its `docs/media/`.

## How far this was played

**Unaided, by hand:** Opus went from level 1 to 4 in about 30 minutes. Codex
played 15 minutes from a fresh start, in two saves, to level 2. That is all
the unaided play there is.

**The full story was seen only through a bot with boosted XP:** ×4 in the
Opus run, ×50 in the Codex run. Both started from an empty save and reached
the completion card.

**Later areas were reached by checkpoints or staging.** Late-band and boss
fights by hand began from forged levels, gear or positions, and some of
Codex's used god mode. The Titan was never beaten by hand; the Warden was,
once, at level 18. Opus played both side dungeons to the end on the bot's
finished save; Codex played the first puzzle of each.

**Rows that lean on staged or bot play:** W2, W4, W5, W6, M7, M10, M12, A3,
A4, A5 and P7 for the later bands; W7 and M11 for the side dungeons and
after-story work; M5 for the last two clock payments; P3 for its placed
views.

**The merger** played the served build to settle P5, the Warden, the death
card and several close rows. The Vault test used a save edited to say the
first two rooms were passed; the page, door, prompt and touch stick were
normal.

## Scores

| Category                              |    Score | `?` | Opus | Codex |
|---------------------------------------|---------:|----:|-----:|------:|
| G Graphics                            |     7.50 |   0 | 7.50 |  7.50 |
| W Good zone, good content, good world |     7.50 |   0 | 7.83 |  7.25 |
| M Good and fun MMO                    |     7.50 |   0 | 7.25 |  7.58 |
| A Well animated, well detailed        |     7.25 |   0 | 7.25 |  6.88 |
| U UI and HUD well designed            |     7.50 |   1 | 7.40 |  7.10 |
| P Polished and detailed, no slop      |     5.67 |   1 | 6.17 |  6.00 |
| **Overall**                           | **7.15** |   2 | 7.23 |  7.05 |

Each category is the mean of its scored rows, and the overall is the mean of
the six. U4 and P6 stay `?`: both need a real phone.

## G: Graphics

### G1 · Look and feel · 8

Strength: A brass-and-timber freight town under sharp blue peaks, with its
own signs, lamps and machines. The clock over the bunting gives Brasswick an
identity at once, and numbered cargo on insect legs is an excellent first
joke. The style holds through dusk, night and rain, and the Titan and
cage-lift views are real wows.

Weakness: Close-ups are rougher than the wide shots promise: ground and rock
lose their finish, and Odell's fingers and collar seams look carved. The red
Heights rocks clash with the painted cliffs beside them.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{01-title,03a,ck5,64w1,r2a,l6b,ck1}.jpg`,
`cratefall-r4-cleanroom-codex/{start,square,crate,accept,newtitle}.png`.

### G2 · Detail of the zone · 7

Strength: The town and the Docks are densely dressed: bunting, planters,
crates, working cranes, lit windows. Cobbles, drain seams, a gauge on a
loose pin and the trophy wall reward a close look, and the side dungeons
have their own machines and gauges.

Weakness: Cliff and wall textures blur or stretch at arm's length and some
ground is noisy speckle. Open fields repeat the same leaves, Rivet Row has
flat teal boards, and the backs of the seal rack and obstacle ramps get much
less care.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{ck3,t1a,g6a,28a,99b,w2f0,y1a}.jpg`,
`cratefall-r4-cleanroom-codex/{square,pursue,watch-5,hay,cases,ramp,startpad}.png`.

### G3 · Light and image · 8

Strength: Morning light catches the facades, dusk and lamplit night change
the same street, and Storm Hour turns the paving into long yellow
reflections with single rain rings. Haze layers the peaks and the supply
beam reads against any sky.

Weakness: Night fields and rain on dark stone go murky, and unlit rock faces
turn flat. The timber zipline decks are almost black in daylight, and Rook
sometimes looks evenly lit in shade.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{61b,64w1,80a,91a,ck4,bb5d}.jpg`,
`cratefall-r4-cleanroom-codex/{square,brock,stormfront,stormrun,beacons}.png`.

### G4 · Composition · 6

Strength: Gates, towers and chimneys are placed to be seen down the roads:
the bell, the gate and the first marker stack on the main street. The
zipline, the cages and the approach to Tallyline frame the zone well, and
boss entries pull the camera back.

Weakness: The camera is the weak part. At gate corners, walls and arena
corners it drops to a top-down view of shoulders, sits against the hero's
back or goes inside geometry, often mid-fight. The first talk with Odell
cropped most of his face before it settled.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{bb4b,l6b,r2a,12e,59f0,q3f6,q5f1,bot/0144,bot/0179}.jpg`,
`cratefall-r4-cleanroom-codex/{square,eastroad,odell,first,past,plank}.png`.

### G5 · Biomes look distinct · 8

Strength: Crate Fields, Docks, Plumb Heights, Slagworks, Rivet Row and Arc
Field each have their own ground, skyline and light, and each can be named
from one still. In the Vault, blue tiles, red masonry and a green shaft tell
you which test you're in.

Weakness: The middle bands share a grey-brown ground and Rivet Row is the
least dressed. The outdoor changes come quickly through similar walls, and
in darkness the later yards are hard to tell apart.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{38b,t1a,u2a,v2f0,w2a,y2a}.jpg`,
`cratefall-r4-cleanroom-codex/{eastroad,botdocks,heightbot,hotwork,rivetprops,arcwire,watch-16,watch-17,shaft}.png`.

### G6 · Effects · 8

Strength: Red ground fans, whirl rings, plate cracks, lasers and shock rings
are bold, have a clear length and shape, and match the style. Rain rings,
the falling crate and its beam all work.

Weakness: In big fights damage numbers, loot glints, blades and labels pile
up over the target, so you read the floor and not the machine. One load drew
glitch bars across the ground.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{59f4,u4f1,q6f1,99c,29a,v2f1,r1b}.jpg`,
`cratefall-r4-cleanroom-codex/{mite,rescue,seal2,wave,break,stormrun,beacons}.png`.

## W: Good zone, good content, good world

### W1 · First five minutes · 8

Strength: A drone brings the freight in, crate 412 walks off at 22 seconds,
and the crooked number makes chasing it obvious. With films skipped the
first fight is at 30 seconds, the first payoff at 60, and a crate falls from
the sky at two minutes.

Weakness: Three jobs, a tour and bounties arrive almost together, and with
the films watched the start is slow and full of text. The trophy wall can
catch you where the carrier turns, and one reviewer ran back to the fountain
by mistake.

Evidence: `cratefall-r4-cleanroom-opus/shots/{02a,09b,13_0,24x}.jpg`,
`cratefall-r4-cleanroom-codex/{begin,film3,job,east,pursue,fields,back}.png`,
`cratefall-r4-merge/play/shots/{de0,dg3}.jpg`.

### W2 · Zone depth · 8

Strength: Six level bands, a town, a course district, the Training Vault,
three courts, two side dungeons and a Titan arena. The side dungeons are not
filler: one is a working canal lock, the other a crane, a climb and a boss,
and both were played to the end.

Weakness: The later bands lean on camps that reuse the same machines, and
many journeys lead back to the same few desks: one bot run made twenty fast
trips. The side dungeons stay at levels 6 and 9, so they were trivial at
level 20.

Evidence: `cratefall-r4-cleanroom-opus/shots/{33map,g7a,h2f4,k1a,l5f5}.jpg`,
`cratefall-r4-cleanroom-codex/{locks,pontoonout,hoist,benches,watch-16,court3}.png`,
`cratefall-r4-cleanroom-opus/botrun/summary.txt`,
`cratefall-r4-cleanroom-codex/story/summary.txt`.

### W3 · Zone quests · 8

Strength: "Last Shift" is a 13-job story about a missing crate, with 12
films and a real ending. The wedge that saves Hob and the bypass that holds
the load give each gate a reason, and Brask's admission changes the opening
film. Jobs vary: scope nests, relight relays, work a lock, power a jack.

Weakness: Levels gate the story hard, with a wall at main jobs 4 and 5, and
several chapters send you straight back to the same town contacts. The Grand
Tour pays for touching a yard's edge. Mind Your Aim cost about 100 seconds
because its practice sleds steal the target.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{36a,54a,30b,63b,66a,68c,bot/0206,bot/0397}.jpg`,
`cratefall-r4-cleanroom-codex/{film,watch-5,botdocks,hotwork,botlamps,range,climb}.png`,
`cratefall-r4-cleanroom-codex/story/progress.ndjson`.

### W4 · Zone enemies · 7

Strength: Six field machines, each with its own tell and counter: mites,
Pallet Jacks, laser drones, plated welders, riveters and sentries. From the
Docks on, camps mix a tank, a rusher and a shooter. Rares have a trick of
their own, and one turns up in the first camp.

Weakness: The first band is mites only, so a new player meets one body for
the whole opening, and variants reuse an outline with a tiny label to tell
them apart. The late bands are tanky, so long fights repeat one answer, and
rail rifle targets mostly stand and shoot.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{13_2,45x,t1f3,u4f1,v5f0,w2f0,y2f0}.jpg`,
`cratefall-r4-cleanroom-codex/{case,wave,gatebot,heightbot,botpallet,primebot}.png`,
`cratefall-r4-merge/play/shots/de3.jpg`.

### W5 · Special bosses · 8

Strength: The Warden is a proper exam: shield, quake, rings, drones, then
lamps struck in order. The Titan is huge, with a fist to break, a jack to
power and crew to free. Prime's beam, Foreman's deadline ring, Old Barnacle
and the Counterweight each have one good idea.

Weakness: The Warden can be stranded behind the chest platform (see P4).
Losing to the Titan resets it to full health and phase 1, and its legs and
the jack column often hide the windup. Gate fights admit ordinary camp
traffic.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{q6f1,q6f2,r1a,r3f0,r6f2,s1f0,h2f4,l5f5,bot/0339}.jpg`,
`cratefall-r4-cleanroom-codex/{primehit,deadline,ward2,legstrike,fist,boss2,gatebot}.png`,
`cratefall-r4-merge/play/measurements.txt`.

### W6 · Combat activities · 8

Strength: Supply drops, job boards, camps, a rare hunt, Vault waves, lock
waves and Roll Drill were played by hand and feel different; Roll Drill can
be failed and teaches dodging. The Gauntlet adds heat and linked enemies to
its waves, and Target Rush is a shooting job.

Weakness: Board jobs are mostly "break N of these", close to extra pay for
old kills, and the Gauntlet's roster overlaps the road. Nobody played the
Gauntlet or the Shifts replays by hand. Target Rush ends without explaining
a missed shot.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{28f5,47a,48a,86a,87c,o3f0,h1f0,e2b,bot/0290}.jpg`,
`cratefall-r4-cleanroom-codex/{court,court2,court3,court5,ward3,rushstart,shoot,belt}.png`.

### W7 · Non-combat activities · 8

Strength: A horse lap, hoverboard tricks, Target Rush, Physics Yard, Climb
Yard, Grapple Course and a 150 m zipline, plus a lock to drain and six tons
to balance over the quarry. The board and the wire are fun in themselves,
and the puzzles have legible wrong answers.

Weakness: The Grapple Course and Physics Yard are fiddly by touch. The Tour
gives credit without putting you on the start deck, waiting out the trick
timer at zero points earns the same board, and the riding clock runs on
after you leave.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{74a,80a,83b,92b,97d,99d,a4c,bb4b,bb4d,k2a}.jpg`,
`cratefall-r4-cleanroom-codex/{paddle,gateopen,raise,pontoonout,hoist,benches,rings,trialresult}.png`.

### W8 · Exploring pays · 7

Strength: 154 finds in 12 kinds, each cog with a written hint, and sets that
pay titles, scrip and a perk point. A glint above Balance pulled one
reviewer into a jump, a cog sits under the Movers deck, and the wire
registers a vista.

Weakness: Finds rarely pull you off the road: one chest of 14 and few cogs
turned up in normal play. The hints name a landmark but the map doesn't
help, and the ledger gives the search pattern away early.

Evidence: `cratefall-r4-cleanroom-opus/shots/{85a,e1c,e2a,e2c,bb4e}.jpg`,
`cratefall-r4-cleanroom-codex/{climbway,cog,chatwide,under,tallybook}.png`.

### W9 · Density and flow · 7

Strength: On the main road it flows: 14 interactions and three set pieces in
892 seconds, with town, field, shop, elite, then dusk and a quiet night
walk. Going west instead gave something new to look at every 37.5 seconds,
and the falling crate pulled both reviewers off their route.

Weakness: The two halves don't meet. The main-road run logged a new sight
only every 89 seconds and had 108 flat seconds on the practice range. The
other run lost minutes to repeated mite packs and had one set piece in 15
minutes, and the west has many signs and few obvious starts.

Evidence: `cratefall-r4-cleanroom-opus/shots/{19_0,24x,48f0,59f8,64w1}.jpg`,
`cratefall-r4-cleanroom-codex/{event,land,yard,trialresult}.png`,
`cratefall-r4-cleanroom-codex/opening.md`,
`cratefall-r4-cleanroom-codex/west.md`.

### W10 · Built well · 5

Strength: Roads lead somewhere, gates are named and signal posts make
crossing quick. Route turns you to the next leg and draws it on the ground:
16 legs in a row round the western courses never met a wall.

Weakness: Two doorways on the Vault's only path drop you out of the world
(see P5). In the field you can wedge between walls and fences, one straight
map leg pushed into masonry, a fall from a high bench costs the whole climb,
and fast travel lands you facing the post.

Evidence: `cratefall-r4-merge/play/shots/{c1,c2,h1,f1}.jpg`,
`cratefall-r4-cleanroom-opus/shots/{49a,51t,82d,l2a,l2b,28a}.jpg`,
`cratefall-r4-cleanroom-codex/{back,align,cases,moat,routetest,corner}.png`,
`cratefall-r4-merge/play/measurements.txt`.

### W11 · Happenings · 8

Strength: The supply drop has a countdown, a beam seen across the zone,
guards, and a freighter that takes the crate back if you don't come. Storm
Hour gives the same roads another purpose, with beacons that count up, and
Storm Drop is a third version.

Weakness: A drop comes about every 210 seconds, so it turns into background,
and one 398 m away is still advertised in the middle of another event.
Missing one costs nothing, and only a chat line mentions it.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{24x,28f8,61b,29a,99c,bot/0092,bot/0104}.jpg`,
`cratefall-r4-cleanroom-codex/{event,land,face,stormrun,beacons}.png`,
`cratefall-r4-cleanroom-codex/watch.ndjson`.

### W12 · Pillars and signature moment · 8

Strength: Living machines, falling freight and one lost crate run through
everything. A pin slipping out of a beam, a silent robot holding its post,
the Titan's rise and Hob ringing the bell by hand are the zone's own
moments.

Weakness: Few of the best moments happen in the first hour. The western
courses carry the yard's paint but not its story, and the clock payoff sits
behind a scrip price after the ending.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{09b,r2a,bot/0333,bot/0415,bot/0421,e2d,bb3e}.jpg`,
`cratefall-r4-cleanroom-codex/{job,east,watch-5,watch-14,rear,watch-43}.png`,
`cratefall-r4-cleanroom-codex/west.md`.

## M: Good and fun MMO

### M1 · Feels alive like an MMO · 7

Strength: Townsfolk walk and react, named adventurers turn up at drops, and
drops happen without you. Chat calls out night enemies and events, and
answered "On my way" with a line about holding the guards.

Weakness: The adventurers are few and chat is short stock phrases; some
greetings repeat word for word. A call for a group has no way to join
anyone.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{29a,34chat,54a,ck5,73b,e1b}.jpg`,
`cratefall-r4-cleanroom-codex/{chats,chatwide,chatans,town,watch-15}.png`.

### M2 · Levels and bands · 7

Strength: Bands are signed at their gates and on the map, names carry
levels, and grey and yellow "!" givers show in town. A grey job became a
reason to level, and kills, jobs and boards all pay.

Weakness: The late curve is steep: level 18 needs 120,380 XP while the last
main jobs pay 11,000 to 16,000. The zone's own pacing table adds up to about
4.3 hours of bot play to level 20. Bodies look alike from one level to the
next.

Evidence: `cratefall-r4-cleanroom-opus/shots/{ck1,33map,63b,b1c,z1f}.jpg`,
`cratefall-r4-cleanroom-codex/{brock,hand,clear,inspect,stack,botpallet}.png`,
`cratefall-r4-cleanroom-opus/botrun/summary.txt`.

### M3 · A hub · 8

Strength: Brasswick has quest givers, a tinker, an armourer with try-on, a
contract board, a trophy wall, a stable and a clock to repair. The tower,
fountain and named counters make it a home you recognise.

Weakness: The circuit of turn-in, claim and shop becomes mechanical, and
several givers stand still. The clock hatch blends into the street, and
out-of-town posts have one clerk and a board.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{55a,57a,46a,ck3,ck6,bb2a}.jpg`,
`cratefall-r4-cleanroom-codex/{square,desktop,resumevault,card,clockbuy,botnext}.png`.

### M4 · Quests, chat and shops as systems · 8

Strength: Accepting, tracking, turning in, buying, selling, equipping and
using a kit all worked without a snag in both reviews. A reload in the
middle of a job kept place, level and quest, and chat answered the phrase
chosen.

Weakness: Buying one 12-scrip kit takes a speaker, a shop and a confirm box.
The travel refusal reads oddly: "Cannot travel now · Not in a fight". Chat
has a small phrase set and no party behind it.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{42a,44a,44b,45a,43a,49b,f5t,f5x}.jpg`,
`cratefall-r4-cleanroom-codex/{activelog,reward,sell,sold,bought,chatans}.png`.

### M5 · Loot and economy · 8

Strength: Scrip, parts, cogs, tunings and gear tiers all have a use, and new
armour shows on the hero. Selling surplus shows the exact price and warns
which cores the forge will need. The clock is a real sink, and each paid
part appears in the works behind the hatch.

Weakness: The clock's prices jump from 1,250 to 9,000, and the last two
parts total 42,500. After the story one reviewer had paid three parts and
was 13,667 short of the fourth, with little guidance on earning it. The
other's last two payments used scrip added by a debug tool.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{bb2a,bb3a,bb3e,90a,57a,e2c}.jpg`,
`cratefall-r4-cleanroom-codex/{salvage,sold,clockbuy,clocktwo,clockthree,clockshort,clock5buy,repaired}.png`.

### M6 · Core loop · 7

Strength: Fight, hand in, upgrade, go harder works well for the first four
levels: the first kill opens the shop and the board, and one 15-minute
session ended on an elite and a level. The board makes even a quiet session
pay.

Weakness: From mid-game it slows into camps for XP. Failing the Titan or a
Vault room pays nothing for the time, and the second job can bog down in
repeated pulls round the same cases.

Evidence: `cratefall-r4-cleanroom-opus/shots/{60f0,45a,63b,o5a,s2x}.jpg`,
`cratefall-r4-cleanroom-codex/{reward,seals,trialresult}.png`,
`cratefall-r4-cleanroom-codex/opening.md`,
`cratefall-r4-cleanroom-codex/west.md`.

### M7 · Combat is fun · 7

Strength: Wind-ups glow, rolls and counters have clear windows, and an arrow
warns of attackers off screen. "Get behind cover" and "Strike the glowing
fist" say exactly what to do, and rolling too early against the forks costs
you.

Weakness: Auto-target picks the wrong thing, worst with the pike. Repeated
aggro round Gallery 1 pulls the view off a 3 m goal, attackers can sit
behind the camera in the Vault, and in the late bands the level gap decides
more than skill. The first fight teaches little about countering.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{59f4,t1f6,u4f1,r6f2,66a,o4f3,v5x}.jpg`,
`cratefall-r4-cleanroom-codex/{case,wave,newpack,ram,forkend,primehit}.png`.

### M8 · Movement and mounts · 7

Strength: Running, rolling and jumping respond well. The horse is quick and
carries speed into its rings, the hoverboard has a scored trick set, and the
zipline swings the hero properly with a long view into town.

Weakness: Climbing is slow and a slip costs a lot, and the grapple is hard
to line up on a phone. Fences and the climb yard's rim snag you on foot, and
the board clips into props.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{80a,83a,83b,bb4c,99d,a3b,l2a,82d}.jpg`,
`cratefall-r4-cleanroom-codex/{biscuit,horserun,rings,ollie,glide,glide2,plank}.png`.

### M9 · Camera controls · 8

Strength: Bow, crossbow and rail rifle go to first person when drawn and
return to third when holstered, and V switches views at any time. On desktop
right-click aim is a toggle, as asked.

Weakness: The bow's phone layout drops the Jump button, though the jump
itself works. The crossbow's spare barrels cover much of the right side at
the hip, and melee framing keeps turning after the goal has changed until
you switch it off in Settings.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{91a,bot/0074,z1a,z1e,z2a,z2b,z2c}.jpg`,
`cratefall-r4-cleanroom-codex/{draw,rushstart,ads,shoot,chat,camera}.png`,
`cratefall-r4-merge/play/shots/g1.jpg`,
`cratefall-r4-merge/play/measurements.txt`.

### M10 · Audio, coverage only · 8

Strength: The build ships 14 score files, 13 foley files and 89 voice files,
with captions. The live log showed music for town, six bands, night, storm,
dungeon, boss phases and victory, and sounds for hooves, cable, spear, laser
lock and the Warden being hurt.

Weakness: Nobody has heard it, so mix, voice quality and weight are
unjudged. Part of the log comes from a bot whose sound was suspended, so it
proves the request and not the playback. The room's own audio note says it
uses no samples, which is out of date.

Evidence: `cratefall-r4-cleanroom-opus/shots/{02b,09b}.jpg`,
`cratefall-r4-cleanroom-codex/skiphold.png`,
`cratefall-r4-cleanroom-codex/watch.ndjson`.

### M11 · World systems and return · 8

Strength: Day, night, rain and storms change the zone, and night adds
sightings. After the ending there are find sets, timed Shifts with medals,
overtime bosses, the clock, contracts and two side dungeons.

Weakness: Much of the return list is a tally to fill, and the best
leftovers, the side dungeons, don't scale to your level. Hob's hand bell
closes the story so well that the clock repair loses its urgency.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{64w1,91a,e1c,e2b,e2c,bb1a,bot/0426}.jpg`,
`cratefall-r4-cleanroom-codex/{beacons,watch-15,chats,glide2,stamp,complete,tallybook}.png`.

### M12 · Verdict: another zone? · 7

Strength: Yes, from both reviewers. The workers and machines give the last
fight meaning, the story ends properly, and the lock and crane puzzles left
both wanting more of that kind.

Weakness: The Titan's full reset, the late XP grind and another run of desk
returns would lose some players first. The kinder verdict came from a run at
50 times the XP, which never met the grind.

Evidence: `cratefall-r4-cleanroom-opus/shots/{s1f0,s2x,e2d,l6b}.jpg`,
`cratefall-r4-cleanroom-codex/{watch-43,phase3,clockend,stamp,repaired,pontoonout}.png`,
`cratefall-r4-cleanroom-opus/botrun/summary.txt`,
`cratefall-r4-cleanroom-codex/story/summary.txt`.

## A: Well animated, well detailed

### A1 · Main character model · 8

Strength: Rook reads at once: red scarf, blue coat, layered brass shoulder
plates, a long weapon. Armour tiers, weapons and small trophies show on the
body, on horseback and in the turning preview.

Weakness: The face is stiff and a bit waxy up close, and scarf and forearms
have hard edges. The shoulder plates look oversized from above.

Evidence: `cratefall-r4-cleanroom-opus/shots/{bb1a,ck1,57a,90a,ck2}.jpg`,
`cratefall-r4-cleanroom-codex/{film,char,wear,worn,biscuit,hoist}.png`.

### A2 · Main character motion · 7

Strength: Run, roll, jump, ride, board, ladder and zipline have their own
poses, and the scarf trails with speed. A hard reversal plants and kicks up
dust, a jump brings the arms out, and board tricks read clearly.

Weakness: Climbing and ledge poses are plain. Pushing against an obstruction
runs on the spot, feet don't sit on narrow rails, and one still has a leg
through a beam.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{80a,83b,bb4b,j4a,98a,28a}.jpg`,
`cratefall-r4-cleanroom-codex/{chevron,find,past,board,parklook}.png`,
`cratefall-r4-merge/play/shots/m-walk.jpg`.

### A3 · Combat animations · 7

Strength: Sword and spear swings have reach and follow-through, the spear
drives Rook through the target, and heavy strikes flash and recoil. The
counter feels strong, staggers show in the enemy's body, and the Warden can
knock Rook flat.

Weakness: The bow and its draw are plain in first person, and long fights
show the same few swings. The dash can end past the target, and damage
numbers often cover the point of impact.

Evidence: `cratefall-r4-cleanroom-opus/shots/{59f4,60f0,t1f4,q6f3,91a}.jpg`,
`cratefall-r4-cleanroom-codex/{breakdown,openroad,ward1,botexam,ward3,titanhand}.png`.

### A4 · Enemy models · 8

Strength: The machines are the zone's best models: forked loaders, plated
furnace workers, sentries, a barnacled pump boss, a Warden whose shield
echoes the door behind it. Silhouettes separate the families before you read
a label.

Weakness: Small mites blend together in the grass, and versions within a
family differ only by plate and colour. Some Rivet Row and Arc Field robots
share a build, and labels cover the model in a fight.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{59f4,t1f3,v5f0,h2f3,q6f1,r3f0,v2f1}.jpg`,
`cratefall-r4-cleanroom-codex/{gateplay,botpallet,primebot,watch-29,check}.png`.

### A5 · Enemy animations · 8

Strength: Tells are big and readable: the mite's crouch and lunge, the
plated slam, the laser aim, the Titan planting its fist. Even mites react
when hit: up close they flash, get thrown, fold their legs and break apart.
Old Reliable and the Warden move with real mass.

Weakness: From the normal camera, small reactions vanish in the grass, so
you watch the floor marker and the numbers. Small robots come apart in much
the same way.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{t1f5,t1f7,u4f1,v5f0,r6f2}.jpg`,
`cratefall-r4-cleanroom-codex/{mite,hit,wave,direction,rear,botexam,botfinalexam}.png`,
`cratefall-r4-merge/play/shots/m-fight.jpg`.

### A6 · NPC models · 7

Strength: The speaking cast are easy to tell apart by dress, age and tools:
Odell's hat and chain, Tally's spectacles and clipboard. Close-ups hold up
in talk scenes.

Weakness: Eyes are glassy, mouths look odd when open, and hands have broad
stiff fingers. Hair is a solid cap up close, and ordinary townsfolk are
simpler and repeat.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{54a,09b,bot/0068,ck5,ck6}.jpg`,
`cratefall-r4-cleanroom-codex/{accept,hand,brock}.png`.

### A7 · NPC animations · 6

Strength: People walk the streets, turn to you and speak. Odell gestures up
into frame, Tally looks down at the sheet between lines, and the ending
gathers the cast.

Weakness: Talk is a short cycle of the same gestures over a standing pose,
and alarm or reward comes from the words and not the face. Few people are
seen doing their job.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{54a,ck5,ck6,bot/0417,bot/0419}.jpg`,
`cratefall-r4-cleanroom-codex/{arrival,square,first,accept,reward,eleven,card,completed}.png`.

### A8 · Mounts and creatures · 7

Strength: The horse has tack, bags, a moving tail and a convincing gallop
with a weight change at the jump. The board leaves a clean trail, and
freighter drones cross the sky all day.

Weakness: The horse's rounded body is simpler than Rook's kit, and at the
gate the lens shows a dithered rider and cropped hindquarters. There is
little animal life beyond horses, and the board sinks into barrels.

Evidence: `cratefall-r4-cleanroom-opus/shots/{80a,80r0,83b,ck4,82d}.jpg`,
`cratefall-r4-cleanroom-codex/{biscuit,horserun,rings}.png`.

## U: UI and HUD well designed

### U1 · Title screen · 8

Strength: A descent toward the bell gives the title a home, with a clear
logo and one obvious start. Continue shows your name, time and current job
without another menu, and it works on desktop.

Weakness: It is calm more than striking and sells the town better than the
conflict. The small settings and view choices under Continue are easy to
miss. Nobody shot it in phone landscape.

Evidence: `cratefall-r4-cleanroom-opus/shots/{01-title,y2t}.jpg`,
`cratefall-r4-cleanroom-codex/{start,continue2,replay,newtitle}.png`,
`cratefall-r4-merge/play/shots/c0.jpg`.

### U2 · Loading screen · 9

Strength: It is a small game that belongs to this zone: crate 412 swings
from a hook and a tap drops it on the stack. The merger played it and
toppled it, and a best stack survives a reload. Tips and four named progress
lines sit under it.

Weakness: A fast load ends it in seconds, sometimes mid-drop. "Ready" at
100% can linger long enough to look like it wants a click, and the smallest
labels sink into the dark lower edge.

Evidence: `cratefall-r4-cleanroom-opus/shots/{00-load-a,00-load-b}.jpg`,
`cratefall-r4-cleanroom-codex/{load,title,loadtap,continue}.png`,
`cratefall-r4-merge/play/shots/{d0,d1}.jpg`.

### U3 · HUD minimal · 6

Strength: The middle stays mostly clear, health hides out of combat, and
quest text fades to one chip. Riding and boarding swap in their own buttons
in place.

Weakness: A fight shows nine round controls, four with word labels, against
a budget of seven. The Grand Tour keeps six lines on screen, and an event, a
streak, an enemy frame, a boss line and toasts can overlap.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{59f4,80a,u2f0,bb4b,bot/0134,bot/0299,99d}.jpg`,
`cratefall-r4-cleanroom-codex/{square,wide,gatebot,rent}.png`.

### U4 · HUD on the phone · `?`

Strength: Emulation only, so not scored. The controls stayed put in portrait
and landscape. The landscape primary is about 72 px on a 402 px high view,
with secondary circles of roughly 44 to 52 px and no button collisions.

Weakness: The count is over the seven-button budget, the kit button touches
the bottom edge in portrait, toasts clip at the left, and the Tour list
takes a chunk of the left edge in landscape. Reach needs a real phone.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{59f0,bb2a,u2f0,v1f0,27w0}.jpg`,
`cratefall-r4-cleanroom-codex/{square,wide,rent,botwatch,glide2}.png`.

### U5 · HUD on desktop · 7

Strength: A real desktop layout: a grouped hotbar with keycaps, ammunition
and resources, a row of menu keys, the minimap top right and quests beneath.
The shop uses a left rail, and keyboard and mouse covered everything tried.

Weakness: Quest, event and hotbar text is very small at 1440 × 900. Older
chat competes with aiming, and the layout switches only after a reload.

Evidence: `cratefall-r4-cleanroom-opus/shots/{bb1a,y2a,y3f,z1f,z1g}.jpg`,
`cratefall-r4-cleanroom-codex/{draw,rushstart,chats,shopdesk}.png`.

### U6 · Minimap · 7

Strength: Round, north-marked and crisp, with roads, gates, buildings, room
plans indoors, the route as a dashed line and goal arrows on the rim. The
facing wedge always tells you which way you turned.

Weakness: It is small on a phone and shows too little to see both sides of
the town wall, so the west needs the atlas. Goal, drop and shop marks are
near-identical small diamonds.

Evidence: `cratefall-r4-cleanroom-opus/shots/{38b,bb4d,ck5,y2a,g7c}.jpg`,
`cratefall-r4-cleanroom-codex/{back,align,westmap,wide}.png`,
`cratefall-r4-merge/play/shots/f1.jpg`.

### U7 · World map and zone map · 8

Strength: The Freight Atlas is lovely: painted districts with level ranges,
locks on closed gates, a legend, an index, height change and a travel list.
A route planned on it is drawn on the ground, and there is a world map as
well as the zone map, so the single-map cap doesn't apply.

Weakness: The world map is mostly a picture of towns you can't visit, and
its Show Route sends you to your current local job. There is no fog, find
hints aren't pinned, and a straight leg can hide an obstruction.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{33map,34map,34leg,33world,y3e,64w1}.jpg`,
`cratefall-r4-cleanroom-codex/{atlas,world,white,plan,post,westmap,routetest}.png`.

### U8 · Character and inventory · 8

Strength: Pack, gear, wear, skills, traits and tunings are clearly split,
with good icons and a turning hero. The sheet says where each stat comes
from, comparing and equipping took two taps, and keepsakes have a preview
and a story.

Weakness: There are many layers for a phone, and similar metal parts look
alike in the grid. The world keeps running behind the panels: a rare killed
one reviewer behind the map.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{32pack,88b,89a,90a,90b,z1f,y3a}.jpg`,
`cratefall-r4-cleanroom-codex/{char,bag,wear,worn,supplies}.png`.

### U9 · Quest HUD and log · 8

Strength: One line says the next step, the marker names the gate, and Route
shows the way. In a fight the chip still gives the step and the distance.
The log counts the main story and says what level it waits for.

Weakness: The six Tour lines hold the corner long after you accept, and
forty-one jobs make a long list. Some step text is cut off with an ellipsis,
and up close the marker doesn't say which side of an object to stand on.

Evidence: `cratefall-r4-cleanroom-opus/shots/{bb4b,64w1,b1c,z1g,g7c}.jpg`,
`cratefall-r4-cleanroom-codex/{tour,wide,newpack,closer,botdocks,hotwork,activelog,log}.png`,
`cratefall-r4-merge/play/shots/{dg1,dg3}.jpg`.

### U10 · Chat and shop UI · 7

Strength: Chat is one small icon that opens channels, coloured names and
thumb-sized replies. The shop has a counter, a ×5 button and a clear
receipt, and the sale sheet totals surplus and protects job stock.

Weakness: The confirm step is right for a bulk sale and heavy for one cheap
kit, and backing out returns to the speaker. System lines swamp the chat.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{34chat,44a,44b,45a,43a,r8b}.jpg`,
`cratefall-r4-cleanroom-codex/{chatwide,chatans,salvage,sold,purchase,bought}.png`.

### U11 · Hints once, no dev chrome · 7

Strength: Hints come once, when needed: finding work, ranged weapons, supply
drops, laser cover, the low-health kit. With real touch they use touch
words, and no developer panel shows in normal play.

Weakness: The death card can print a raw number: "−2.9983199999989267 HP" on
a fresh save. Some hints cut off or sit under other text. A narrow desktop
window teaches mouse and Tab beside thumb buttons, and the first lesson
leaves the roll to be found.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{91a,24x,u4f1,o4a,g7c,27w0}.jpg`,
`cratefall-r4-cleanroom-codex/{road,escape,ride,options,ridekeys}.png`,
`cratefall-r4-merge/play/shots/{death2,dd2}.jpg`.

## P: Polished and detailed, no slop

### P1 · No placeholder · 7

Strength: No grey boxes, grid floors or missing models in any band walked.
Crates have lids, fittings and serials that matter to the story, and the
climbing machines share the factory's worn paint.

Weakness: The flat teal boards in Rivet Row, the bare red rock faces, the
big flat wedge at Balance and some cut-rock rectangles look like stand-ins,
though they are the shipped art. A few wall backs are unfinished.

Evidence: `cratefall-r4-cleanroom-opus/shots/{ck3,t1a,y1a,y2b,ck1}.jpg`,
`cratefall-r4-cleanroom-codex/{job,cases,ramp,cliff,shaft,rivetbot}.png`.

### P2 · No slop · 6

Strength: Town, UI and machines share one hand, from broken pins to
oversized switches, and the crest, ledger and warm metal frames carry
through the menus. The two side dungeons feel finished.

Weakness: Red rocks show striped side faces and hard facets, sandbags hang
above their own shadow in the first field, and text is cut in several
places, all on main roads. Hands are coarser than the cloth beside them, and
some markers look pasted on.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{ck1,ck2,u3b,38b,39a,w2a,27w0,j3b}.jpg`,
`cratefall-r4-cleanroom-codex/{watch-5,accept,atlas,face,climbway}.png`.

### P3 · Every m² polished, 360° orbit · 5

Strength: A full turn in Brasswick's square holds up on every side. The
western exit keeps its composition under the aqueduct, and the wire gives a
convincing angle on wall and roofs.

Weakness: The field doesn't hold. In the Heights two of three standing views
were filled by raw rock, four near the western edge showed bare facets and
smears, and cliffs smear at arm's length round the climb yard. Both sets of
views were placed by tool, so some spots may be hard to reach on foot.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{ck3,ck4,ck5,ck6,ck1,ck2,bb5f,98a,99b}.jpg`,
`cratefall-r4-cleanroom-codex/{westexit,glide2,edgeview,orbit0,orbit1,orbit2,orbit3}.png`.

### P4 · Physics works · 5

Strength: Falling crates, sleds, pressure plates and the crane load behave.
A pounce pushes Rook back, the board carries momentum off a ramp, and fences
stop you.

Weakness: The camera enters walls and gets trapped at the well, the Movers
sign and the arch rail. The Warden can strand itself behind the raised chest
platform for over two minutes while you stand at the back wall. Sandbags
hang in the air and the board clips into barrels.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{96a,k1a,38b,82d,q3f6,q3f14,u4f2}.jpg`,
`cratefall-r4-cleanroom-codex/{loss,breakdown,street,past,plank,park,kick}.png`,
`cratefall-r4-merge/play/measurements.txt`.

### P5 · Stability · 4

Strength: Opus's first 15 minutes logged no errors, two bot stories reached
the end, and saves survive a reload; reloading in the Vault keeps finished
rooms. After the fall below the game puts you back in about six seconds with
full health and the same progress.

Weakness: You can fall out of the world on the main story path, because two
Vault doorways have a gap beside the floor. The climb room's restart spot
stands on that line: one push left, toward the first step, drops you 190 m
through empty black and back to the same spot. With the real touch stick
that push fell, and so did 5 of 16 more.

Evidence: `cratefall-r4-merge/play/shots/{c1,c2,c3,c4,h1}.jpg`,
`cratefall-r4-cleanroom-codex/{wardenintro,abyss,exam,continue2}.png`,
`cratefall-r4-cleanroom-opus/shots/{f5t,f5x,p5a}.jpg`,
`cratefall-r4-merge/play/measurements.txt`,
`cratefall-r4-cleanroom-codex/story/report.json`,
`cratefall-r4-cleanroom-opus/botrun/summary.txt`.

### P6 · Steady frame rate · `?`

Strength: Not scored. The game has a built-in frame estimate, but every
reading came from a shared headless Mac.

Weakness: One reviewer read 29 fps at Low and 55% scale, and a dip to 4 in a
fight, with long stalls from the machine. It needs a real phone.

Evidence: `cratefall-r4-cleanroom-codex/{display,hurt,event}.png`,
`cratefall-r4-cleanroom-codex/opening.md`.

### P7 · Sanity check of done · 7

Strength: Two bots took an empty save through all 13 jobs to the Titan and
the completion card, and one reviewer stamped the card by hand. Death costs
no gear, scrip or XP, puts you back in about 8 seconds, and a reload keeps
the job.

Weakness: Both runs had boosted XP, ×4 and ×50, and nobody has shown an
unboosted one. The ×50 run fell out of the Vault once and needed two save
restores after its browser was lost. By hand, unaided play stops at level 4.

Evidence:
`cratefall-r4-cleanroom-opus/shots/{bot/0411,bot/0415,e2d,o5a}.jpg`,
`cratefall-r4-cleanroom-codex/{breakdown,return,continue2,saved,ending,stamp,complete}.png`,
`cratefall-r4-cleanroom-opus/botrun/summary.txt`,
`cratefall-r4-cleanroom-codex/story/summary.txt`.

## W9 timings

Game clock, tool pauses left out. Opus followed the main road in one
unbroken run with films skipped. Codex joined two fresh starts, 367 and 533
seconds, and spent the second in the west. Rates are recounted from each
draft's own table.

| What          | Target         | Opus             | Codex              |
|---------------|----------------|------------------|--------------------|
| Time covered  | 15 min         | 892 s            | 900 s              |
| New sights    | 1 per 20–40 s  | 10, one per 89 s | 24, one per 37.5 s |
| Interactions  | 1 per 1–2 min  | 14, one per 64 s | 19, one per 47 s   |
| Set pieces    | 1 per 5–15 min | 3, one per 297 s | 1 in 900 s         |
| Control       |                | 8 s              | after the film     |
| First fight   |                | 30 s             | about 64 s         |
| First hand-in |                | 60 s             | about 118 s        |
| Flat stretch  |                | 760–868 s        | 240–299 s          |

Opus wrote "something new every 20 to 60 seconds". That holds only with
interactions and set pieces counted together: 27 entries, one per 33
seconds. Opus also logged few places as sights, so its first rate reads low.

The Opus run, moment by moment:

| Time      | What happened                   | Kind        |
|-----------|---------------------------------|-------------|
| 22 s      | Crate 412 walks off             | sight       |
| 30–42 s   | First mites                     | interaction |
| 60 s      | First hand-in                   | interaction |
| 85 s      | Docks gate, Gatecrasher sighted | sight       |
| 120 s     | Supply drop inbound             | sight       |
| 160–187 s | Guards beaten, crate opened     | set piece   |
| 338–393 s | Rare Lucky Lid seen and beaten  | set piece   |
| 500–585 s | Gatecrasher elite               | set piece   |
| 629–665 s | Dusk, third drop, night         | sight       |
| 760–868 s | Practice dummies                | flat        |

## Top five strengths

1. Depth with an ending. Six bands, a vault, two hand-built side dungeons, a
   course district and a Titan, tied to a 13-job story whose lost crate pays
   off.
2. Readable fights. Tells, counters and prompts such as laser cover and the
   glowing fist teach without a manual, and the late fights ask for
   different actions.
3. Its own world. Brass town, freight sky, dusk and rain, and machines with
   character that you start by fighting and end by rescuing.
4. Things to do without a fight. The canal lock and crane puzzles, the
   hoverboard, the horse and the zipline.
5. Reasons to stay after the boss. The ledger, wearable trophies, the clock
   works, overtime and medals.

## Top ten gaps, by how much they'd raise W and M

1. The Vault doorways drop you out of the world on the main story path. Fill
   the gap, move the restart spot, and catch a fall at once. (W10, P5, P7)
2. The camera in tight places. It goes top-down or into walls at corners,
   benches and in the Vault, and hides attackers and the Titan's hand. (M7,
   W5, G4, P4)
3. The late XP curve. Raise late quest pay or lower levels 12 to 19, then
   prove one unboosted run. (M2, M6, M12, P7)
4. The Titan retry. Keep phase progress, or restart at the last phase. (W5,
   M6, M12)
5. The first field. Add a second machine to the mite band, and give the seal
   stand a quiet moment once its guards are down. (W4, W9, M6)
6. Targeting and the first counter. Respect the locked target with the pike
   and practice sleds, and let the first mite teach a roll and a counter.
   (M7, W3)
7. Desk returns. Move more hand-ins to the outposts, and save the trips to
   town for scenes that change the story. (W2, W3, M6)
8. The west needs starts, not signs. Give each Tour stop a clear start pad
   and a small skill goal, and pay for doing it. (W7, W9)
9. Drops and finds. Show what happens when a drop is lost, favour near ones,
   and pin hinted finds on the map. (W8, W11, U7)
10. Side dungeons and people. Scale the side dungeons after the story, and
    give townsfolk jobs, more greetings and a way to answer a group call.
    (W2, M1, M11, A7)

## Fix first

No P row scored 0 to 2. Broken mechanics and visible bugs, worst first:

- Vault doorways, both of them: end walls 0.8 m apart with floor only 3.1 m
  either side of the middle. Fill the gap to the full wall width, and move
  the climb room's restart spot off the line.
- The fall safety net: it waits until y −260, five to six seconds of black.
  Inside a dungeon, catch the hero a few metres under the floor.
- The Vault Warden stranded behind the chest platform when the hero stands
  at the back wall.
- The death card prints unrounded health. Round the number.
- Practice sleds steal the pike's target in Mind Your Aim.
- The camera enters geometry in arena corners, at the well fence and under
  the Movers sign.
- Sandbags float in the first field.
- Text is cut or overlaps on the phone HUD.

## Disagreements

One row differed by 3 or more. U4 and P6 were `?` in both drafts and stay
so.

| Row | Opus | Codex | Merged | What settled it                      |
|-----|-----:|------:|-------:|--------------------------------------|
| P5  |    7 |     4 |      4 | Played: real, easy, on the main path |

**P5.** Codex's bot fell at (192.74, −71.39, −10.01). Opus had skipped that
room with a saved flag, so that draft never tested it. The spot is the
middle of a gap between two rooms' end walls: 0.8 m wide, with a hero 0.72 m
across. The floor covers the doorway and 0.6 m past each side, and then
there is none.

Can a player fall? Yes. The game restarts you on that exact line, with the
first climb step marked to the left. One 0.9 second push left on the touch
stick fell, and so did 5 of 16 more pushes beside the door posts. Running
straight through is safe. In a stepped test, pressing along a door post at
45 degrees or more fell 169 times in 181, and at 20 degrees or less never.
One of the two bot stories fell. These counts rank the risk; they aren't a
rate for real players.

Does the game put them back? Yes, after about six seconds of black, with
full health and progress kept, on the same line. The doorway between the
lights room and the combat hall drops the hero too; that test was staged,
and it returned the hero to the Vault's start.

### Closer rows

These rows were settled on a missed fault or strength, not an average.

| Row | Opus | Codex | Merged | Why                                            |
|-----|-----:|------:|-------:|------------------------------------------------|
| W2  |    9 |     8 |      8 | Both drafts say the later camps repeat         |
| W4  |    8 |     7 |      7 | The first band has mites only                  |
| W6  |    8 |     7 |      8 | Seven kinds played by hand, one can be failed  |
| W9  |    8 |     6 |      7 | Each run met the target the other missed       |
| W10 |    6 |     5 |      5 | Opus missed the Vault gap; Route held up       |
| W11 |    8 |     7 |      8 | Drops expire: the freighter takes them back    |
| M5  |    7 |     8 |      8 | Paid parts do show in the clock works          |
| M9  |    7 |     8 |      8 | First-person jump works; phone lacks a button  |
| M10 |    7 |     8 |      8 | The live log shows more than a file count      |
| M12 |    7 |     8 |      7 | The 8 never met the late grind                 |
| A2  |    7 |     6 |      7 | Filmed: reversals plant and jumps read         |
| A5  |    8 |     7 |      8 | Filmed: mites do react when hit                |
| A8  |    7 |     6 |      7 | Gallop holds up; the bad view is the camera    |
| U2  |    8 |     9 |      9 | The loading game was played and works          |
| U6  |    7 |     6 |      7 | Crisp and shows the route; only reach is short |
| U7  |    8 |     7 |      8 | 16 Route legs met no wall; two maps, no cap    |
| U9  |    8 |     7 |      8 | The fight chip keeps the step, not just metres |
| U11 |    7 |     6 |      7 | Mouse hints came from mouse emulation          |
| P2  |    6 |     7 |      6 | Codex missed floating sandbags and cut text    |
| P7  |    7 |     8 |      7 | Both runs boosted; one fell out of the world   |

### Claims checked

- **The Warden stuck for over 110 seconds: confirmed, but not on a pillar.**
  With the hero at the back wall it stalls behind the raised chest platform,
  and in a 150 second test it never came nearer than 13.9 m. Behind any of
  the eight pillars it was held 5.3 seconds at most. It frees itself when
  you move, so it is a stall and not a soft lock. It counts in P4 and W5.
- **The death card's "−1.3561280000006946 HP": confirmed.** The merger got
  "−2.9983199999989267 HP" on a fresh normal save, on the second death. It
  shows when health has partly healed before the last hit. A first death
  read "−7 HP".
- **"Four clock repairs of five" in the Opus draft is wrong.** Three were
  paid; "4 / 5" is the part on offer.
- **"The clock showed no change" in the Opus draft is wrong for the works.**
  New wheels appear behind the hatch as parts are paid.
- **"No jump in first person" in the Opus draft is wrong.** The jump works
  with a bow in hand; the phone's bow layout has no button for it.
- **"I never fell through the world" in the Opus draft is true but untested
  in the Vault,** because the climb room was skipped.
- **Mouse and Tab hints beside thumb buttons in the Codex draft** came from
  a phone-sized window driven by a mouse. Real touch shows touch words.

## Launch

The reviewers played a copy of this repo at `c4a1ff8` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

## Verdict

Yes, this is a fun MMO zone, and in depth and identity it clears a solid
indie bar. It has a story that ends, bosses with ideas, two side dungeons
worth replaying, and a town and machines you remember. What stops it is
finish. The main story's own dungeon has a hole in the world where it
restarts you, the camera fails where fights are tightest, and the late
levels ask for a grind that both reviewers only saw passed with boosted XP.
Fix the Vault first; it is a small job and the worst thing in the zone.

```json
{
 "zone": "Cratefall",
 "side": "cleanroom",
 "sha": "c4a1ff89e1abd96fb2e59e4c7a4dff92198f0817",
 "author": "merged",
 "scores": {
  "G1": 8,
  "G2": 7,
  "G3": 8,
  "G4": 6,
  "G5": 8,
  "G6": 8,
  "W1": 8,
  "W2": 8,
  "W3": 8,
  "W4": 7,
  "W5": 8,
  "W6": 8,
  "W7": 8,
  "W8": 7,
  "W9": 7,
  "W10": 5,
  "W11": 8,
  "W12": 8,
  "M1": 7,
  "M2": 7,
  "M3": 8,
  "M4": 8,
  "M5": 8,
  "M6": 7,
  "M7": 7,
  "M8": 7,
  "M9": 8,
  "M10": 8,
  "M11": 8,
  "M12": 7,
  "A1": 8,
  "A2": 7,
  "A3": 7,
  "A4": 8,
  "A5": 8,
  "A6": 7,
  "A7": 6,
  "A8": 7,
  "U1": 8,
  "U2": 9,
  "U3": 6,
  "U4": null,
  "U5": 7,
  "U6": 7,
  "U7": 8,
  "U8": 8,
  "U9": 8,
  "U10": 7,
  "U11": 7,
  "P1": 7,
  "P2": 6,
  "P3": 5,
  "P4": 5,
  "P5": 4,
  "P6": null,
  "P7": 7
 },
 "opus": {
  "G1": 8,
  "G2": 7,
  "G3": 8,
  "G4": 6,
  "G5": 8,
  "G6": 8,
  "W1": 8,
  "W2": 9,
  "W3": 8,
  "W4": 8,
  "W5": 8,
  "W6": 8,
  "W7": 8,
  "W8": 7,
  "W9": 8,
  "W10": 6,
  "W11": 8,
  "W12": 8,
  "M1": 7,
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
  "A1": 8,
  "A2": 7,
  "A3": 7,
  "A4": 8,
  "A5": 8,
  "A6": 7,
  "A7": 6,
  "A8": 7,
  "U1": 8,
  "U2": 8,
  "U3": 6,
  "U4": null,
  "U5": 7,
  "U6": 7,
  "U7": 8,
  "U8": 8,
  "U9": 8,
  "U10": 7,
  "U11": 7,
  "P1": 7,
  "P2": 6,
  "P3": 5,
  "P4": 5,
  "P5": 7,
  "P6": null,
  "P7": 7
 },
 "codex": {
  "G1": 8,
  "G2": 7,
  "G3": 8,
  "G4": 6,
  "G5": 8,
  "G6": 8,
  "W1": 8,
  "W2": 8,
  "W3": 8,
  "W4": 7,
  "W5": 8,
  "W6": 7,
  "W7": 8,
  "W8": 7,
  "W9": 6,
  "W10": 5,
  "W11": 7,
  "W12": 8,
  "M1": 7,
  "M2": 7,
  "M3": 8,
  "M4": 8,
  "M5": 8,
  "M6": 7,
  "M7": 7,
  "M8": 7,
  "M9": 8,
  "M10": 8,
  "M11": 8,
  "M12": 8,
  "A1": 8,
  "A2": 6,
  "A3": 7,
  "A4": 8,
  "A5": 7,
  "A6": 7,
  "A7": 6,
  "A8": 6,
  "U1": 8,
  "U2": 9,
  "U3": 6,
  "U4": null,
  "U5": 7,
  "U6": 6,
  "U7": 7,
  "U8": 8,
  "U9": 7,
  "U10": 7,
  "U11": 6,
  "P1": 7,
  "P2": 7,
  "P3": 5,
  "P4": 5,
  "P5": 4,
  "P6": null,
  "P7": 8
 },
 "notes": {
  "G1": {
   "s": "A brass-and-timber freight town under sharp blue peaks, with its own signs, lamps and machines. The clock over the bunting gives Brasswick an identity at once, and numbered cargo on insect legs is an excellent first joke. The style holds through dusk, night and rain, and the Titan and cage-lift views are real wows.",
   "w": "Close-ups are rougher than the wide shots promise: ground and rock lose their finish, and Odell's fingers and collar seams look carved. The red Heights rocks clash with the painted cliffs beside them.",
   "e": "cratefall-r4-cleanroom-opus/shots/{01-title,03a,ck5,64w1,r2a,l6b,ck1}.jpg, cratefall-r4-cleanroom-codex/{start,square,crate,accept,newtitle}.png"
  },
  "G2": {
   "s": "The town and the Docks are densely dressed: bunting, planters, crates, working cranes, lit windows. Cobbles, drain seams, a gauge on a loose pin and the trophy wall reward a close look, and the side dungeons have their own machines and gauges.",
   "w": "Cliff and wall textures blur or stretch at arm's length and some ground is noisy speckle. Open fields repeat the same leaves, Rivet Row has flat teal boards, and the backs of the seal rack and obstacle ramps get much less care.",
   "e": "cratefall-r4-cleanroom-opus/shots/{ck3,t1a,g6a,28a,99b,w2f0,y1a}.jpg, cratefall-r4-cleanroom-codex/{square,pursue,watch-5,hay,cases,ramp,startpad}.png"
  },
  "G3": {
   "s": "Morning light catches the facades, dusk and lamplit night change the same street, and Storm Hour turns the paving into long yellow reflections with single rain rings. Haze layers the peaks and the supply beam reads against any sky.",
   "w": "Night fields and rain on dark stone go murky, and unlit rock faces turn flat. The timber zipline decks are almost black in daylight, and Rook sometimes looks evenly lit in shade.",
   "e": "cratefall-r4-cleanroom-opus/shots/{61b,64w1,80a,91a,ck4,bb5d}.jpg, cratefall-r4-cleanroom-codex/{square,brock,stormfront,stormrun,beacons}.png"
  },
  "G4": {
   "s": "Gates, towers and chimneys are placed to be seen down the roads: the bell, the gate and the first marker stack on the main street. The zipline, the cages and the approach to Tallyline frame the zone well, and boss entries pull the camera back.",
   "w": "The camera is the weak part. At gate corners, walls and arena corners it drops to a top-down view of shoulders, sits against the hero's back or goes inside geometry, often mid-fight. The first talk with Odell cropped most of his face before it settled.",
   "e": "cratefall-r4-cleanroom-opus/shots/{bb4b,l6b,r2a,12e,59f0,q3f6,q5f1,bot/0144,bot/0179}.jpg, cratefall-r4-cleanroom-codex/{square,eastroad,odell,first,past,plank}.png"
  },
  "G5": {
   "s": "Crate Fields, Docks, Plumb Heights, Slagworks, Rivet Row and Arc Field each have their own ground, skyline and light, and each can be named from one still. In the Vault, blue tiles, red masonry and a green shaft tell you which test you're in.",
   "w": "The middle bands share a grey-brown ground and Rivet Row is the least dressed. The outdoor changes come quickly through similar walls, and in darkness the later yards are hard to tell apart.",
   "e": "cratefall-r4-cleanroom-opus/shots/{38b,t1a,u2a,v2f0,w2a,y2a}.jpg, cratefall-r4-cleanroom-codex/{eastroad,botdocks,heightbot,hotwork,rivetprops,arcwire,watch-16,watch-17,shaft}.png"
  },
  "G6": {
   "s": "Red ground fans, whirl rings, plate cracks, lasers and shock rings are bold, have a clear length and shape, and match the style. Rain rings, the falling crate and its beam all work.",
   "w": "In big fights damage numbers, loot glints, blades and labels pile up over the target, so you read the floor and not the machine. One load drew glitch bars across the ground.",
   "e": "cratefall-r4-cleanroom-opus/shots/{59f4,u4f1,q6f1,99c,29a,v2f1,r1b}.jpg, cratefall-r4-cleanroom-codex/{mite,rescue,seal2,wave,break,stormrun,beacons}.png"
  },
  "W1": {
   "s": "A drone brings the freight in, crate 412 walks off at 22 seconds, and the crooked number makes chasing it obvious. With films skipped the first fight is at 30 seconds, the first payoff at 60, and a crate falls from the sky at two minutes.",
   "w": "Three jobs, a tour and bounties arrive almost together, and with the films watched the start is slow and full of text. The trophy wall can catch you where the carrier turns, and one reviewer ran back to the fountain by mistake.",
   "e": "cratefall-r4-cleanroom-opus/shots/{02a,09b,13_0,24x}.jpg, cratefall-r4-cleanroom-codex/{begin,film3,job,east,pursue,fields,back}.png, cratefall-r4-merge/play/shots/{de0,dg3}.jpg"
  },
  "W2": {
   "s": "Six level bands, a town, a course district, the Training Vault, three courts, two side dungeons and a Titan arena. The side dungeons are not filler: one is a working canal lock, the other a crane, a climb and a boss, and both were played to the end.",
   "w": "The later bands lean on camps that reuse the same machines, and many journeys lead back to the same few desks: one bot run made twenty fast trips. The side dungeons stay at levels 6 and 9, so they were trivial at level 20.",
   "e": "cratefall-r4-cleanroom-opus/shots/{33map,g7a,h2f4,k1a,l5f5}.jpg, cratefall-r4-cleanroom-codex/{locks,pontoonout,hoist,benches,watch-16,court3}.png, cratefall-r4-cleanroom-opus/botrun/summary.txt, cratefall-r4-cleanroom-codex/story/summary.txt"
  },
  "W3": {
   "s": "\"Last Shift\" is a 13-job story about a missing crate, with 12 films and a real ending. The wedge that saves Hob and the bypass that holds the load give each gate a reason, and Brask's admission changes the opening film. Jobs vary: scope nests, relight relays, work a lock, power a jack.",
   "w": "Levels gate the story hard, with a wall at main jobs 4 and 5, and several chapters send you straight back to the same town contacts. The Grand Tour pays for touching a yard's edge. Mind Your Aim cost about 100 seconds because its practice sleds steal the target.",
   "e": "cratefall-r4-cleanroom-opus/shots/{36a,54a,30b,63b,66a,68c,bot/0206,bot/0397}.jpg, cratefall-r4-cleanroom-codex/{film,watch-5,botdocks,hotwork,botlamps,range,climb}.png, cratefall-r4-cleanroom-codex/story/progress.ndjson"
  },
  "W4": {
   "s": "Six field machines, each with its own tell and counter: mites, Pallet Jacks, laser drones, plated welders, riveters and sentries. From the Docks on, camps mix a tank, a rusher and a shooter. Rares have a trick of their own, and one turns up in the first camp.",
   "w": "The first band is mites only, so a new player meets one body for the whole opening, and variants reuse an outline with a tiny label to tell them apart. The late bands are tanky, so long fights repeat one answer, and rail rifle targets mostly stand and shoot.",
   "e": "cratefall-r4-cleanroom-opus/shots/{13_2,45x,t1f3,u4f1,v5f0,w2f0,y2f0}.jpg, cratefall-r4-cleanroom-codex/{case,wave,gatebot,heightbot,botpallet,primebot}.png, cratefall-r4-merge/play/shots/de3.jpg"
  },
  "W5": {
   "s": "The Warden is a proper exam: shield, quake, rings, drones, then lamps struck in order. The Titan is huge, with a fist to break, a jack to power and crew to free. Prime's beam, Foreman's deadline ring, Old Barnacle and the Counterweight each have one good idea.",
   "w": "The Warden can be stranded behind the chest platform (see P4). Losing to the Titan resets it to full health and phase 1, and its legs and the jack column often hide the windup. Gate fights admit ordinary camp traffic.",
   "e": "cratefall-r4-cleanroom-opus/shots/{q6f1,q6f2,r1a,r3f0,r6f2,s1f0,h2f4,l5f5,bot/0339}.jpg, cratefall-r4-cleanroom-codex/{primehit,deadline,ward2,legstrike,fist,boss2,gatebot}.png, cratefall-r4-merge/play/measurements.txt"
  },
  "W6": {
   "s": "Supply drops, job boards, camps, a rare hunt, Vault waves, lock waves and Roll Drill were played by hand and feel different; Roll Drill can be failed and teaches dodging. The Gauntlet adds heat and linked enemies to its waves, and Target Rush is a shooting job.",
   "w": "Board jobs are mostly \"break N of these\", close to extra pay for old kills, and the Gauntlet's roster overlaps the road. Nobody played the Gauntlet or the Shifts replays by hand. Target Rush ends without explaining a missed shot.",
   "e": "cratefall-r4-cleanroom-opus/shots/{28f5,47a,48a,86a,87c,o3f0,h1f0,e2b,bot/0290}.jpg, cratefall-r4-cleanroom-codex/{court,court2,court3,court5,ward3,rushstart,shoot,belt}.png"
  },
  "W7": {
   "s": "A horse lap, hoverboard tricks, Target Rush, Physics Yard, Climb Yard, Grapple Course and a 150 m zipline, plus a lock to drain and six tons to balance over the quarry. The board and the wire are fun in themselves, and the puzzles have legible wrong answers.",
   "w": "The Grapple Course and Physics Yard are fiddly by touch. The Tour gives credit without putting you on the start deck, waiting out the trick timer at zero points earns the same board, and the riding clock runs on after you leave.",
   "e": "cratefall-r4-cleanroom-opus/shots/{74a,80a,83b,92b,97d,99d,a4c,bb4b,bb4d,k2a}.jpg, cratefall-r4-cleanroom-codex/{paddle,gateopen,raise,pontoonout,hoist,benches,rings,trialresult}.png"
  },
  "W8": {
   "s": "154 finds in 12 kinds, each cog with a written hint, and sets that pay titles, scrip and a perk point. A glint above Balance pulled one reviewer into a jump, a cog sits under the Movers deck, and the wire registers a vista.",
   "w": "Finds rarely pull you off the road: one chest of 14 and few cogs turned up in normal play. The hints name a landmark but the map doesn't help, and the ledger gives the search pattern away early.",
   "e": "cratefall-r4-cleanroom-opus/shots/{85a,e1c,e2a,e2c,bb4e}.jpg, cratefall-r4-cleanroom-codex/{climbway,cog,chatwide,under,tallybook}.png"
  },
  "W9": {
   "s": "On the main road it flows: 14 interactions and three set pieces in 892 seconds, with town, field, shop, elite, then dusk and a quiet night walk. Going west instead gave something new to look at every 37.5 seconds, and the falling crate pulled both reviewers off their route.",
   "w": "The two halves don't meet. The main-road run logged a new sight only every 89 seconds and had 108 flat seconds on the practice range. The other run lost minutes to repeated mite packs and had one set piece in 15 minutes, and the west has many signs and few obvious starts.",
   "e": "cratefall-r4-cleanroom-opus/shots/{19_0,24x,48f0,59f8,64w1}.jpg, cratefall-r4-cleanroom-codex/{event,land,yard,trialresult}.png, cratefall-r4-cleanroom-codex/opening.md, cratefall-r4-cleanroom-codex/west.md"
  },
  "W10": {
   "s": "Roads lead somewhere, gates are named and signal posts make crossing quick. Route turns you to the next leg and draws it on the ground: 16 legs in a row round the western courses never met a wall.",
   "w": "Two doorways on the Vault's only path drop you out of the world (see P5). In the field you can wedge between walls and fences, one straight map leg pushed into masonry, a fall from a high bench costs the whole climb, and fast travel lands you facing the post.",
   "e": "cratefall-r4-merge/play/shots/{c1,c2,h1,f1}.jpg, cratefall-r4-cleanroom-opus/shots/{49a,51t,82d,l2a,l2b,28a}.jpg, cratefall-r4-cleanroom-codex/{back,align,cases,moat,routetest,corner}.png, cratefall-r4-merge/play/measurements.txt"
  },
  "W11": {
   "s": "The supply drop has a countdown, a beam seen across the zone, guards, and a freighter that takes the crate back if you don't come. Storm Hour gives the same roads another purpose, with beacons that count up, and Storm Drop is a third version.",
   "w": "A drop comes about every 210 seconds, so it turns into background, and one 398 m away is still advertised in the middle of another event. Missing one costs nothing, and only a chat line mentions it.",
   "e": "cratefall-r4-cleanroom-opus/shots/{24x,28f8,61b,29a,99c,bot/0092,bot/0104}.jpg, cratefall-r4-cleanroom-codex/{event,land,face,stormrun,beacons}.png, cratefall-r4-cleanroom-codex/watch.ndjson"
  },
  "W12": {
   "s": "Living machines, falling freight and one lost crate run through everything. A pin slipping out of a beam, a silent robot holding its post, the Titan's rise and Hob ringing the bell by hand are the zone's own moments.",
   "w": "Few of the best moments happen in the first hour. The western courses carry the yard's paint but not its story, and the clock payoff sits behind a scrip price after the ending.",
   "e": "cratefall-r4-cleanroom-opus/shots/{09b,r2a,bot/0333,bot/0415,bot/0421,e2d,bb3e}.jpg, cratefall-r4-cleanroom-codex/{job,east,watch-5,watch-14,rear,watch-43}.png, cratefall-r4-cleanroom-codex/west.md"
  },
  "M1": {
   "s": "Townsfolk walk and react, named adventurers turn up at drops, and drops happen without you. Chat calls out night enemies and events, and answered \"On my way\" with a line about holding the guards.",
   "w": "The adventurers are few and chat is short stock phrases; some greetings repeat word for word. A call for a group has no way to join anyone.",
   "e": "cratefall-r4-cleanroom-opus/shots/{29a,34chat,54a,ck5,73b,e1b}.jpg, cratefall-r4-cleanroom-codex/{chats,chatwide,chatans,town,watch-15}.png"
  },
  "M2": {
   "s": "Bands are signed at their gates and on the map, names carry levels, and grey and yellow \"!\" givers show in town. A grey job became a reason to level, and kills, jobs and boards all pay.",
   "w": "The late curve is steep: level 18 needs 120,380 XP while the last main jobs pay 11,000 to 16,000. The zone's own pacing table adds up to about 4.3 hours of bot play to level 20. Bodies look alike from one level to the next.",
   "e": "cratefall-r4-cleanroom-opus/shots/{ck1,33map,63b,b1c,z1f}.jpg, cratefall-r4-cleanroom-codex/{brock,hand,clear,inspect,stack,botpallet}.png, cratefall-r4-cleanroom-opus/botrun/summary.txt"
  },
  "M3": {
   "s": "Brasswick has quest givers, a tinker, an armourer with try-on, a contract board, a trophy wall, a stable and a clock to repair. The tower, fountain and named counters make it a home you recognise.",
   "w": "The circuit of turn-in, claim and shop becomes mechanical, and several givers stand still. The clock hatch blends into the street, and out-of-town posts have one clerk and a board.",
   "e": "cratefall-r4-cleanroom-opus/shots/{55a,57a,46a,ck3,ck6,bb2a}.jpg, cratefall-r4-cleanroom-codex/{square,desktop,resumevault,card,clockbuy,botnext}.png"
  },
  "M4": {
   "s": "Accepting, tracking, turning in, buying, selling, equipping and using a kit all worked without a snag in both reviews. A reload in the middle of a job kept place, level and quest, and chat answered the phrase chosen.",
   "w": "Buying one 12-scrip kit takes a speaker, a shop and a confirm box. The travel refusal reads oddly: \"Cannot travel now · Not in a fight\". Chat has a small phrase set and no party behind it.",
   "e": "cratefall-r4-cleanroom-opus/shots/{42a,44a,44b,45a,43a,49b,f5t,f5x}.jpg, cratefall-r4-cleanroom-codex/{activelog,reward,sell,sold,bought,chatans}.png"
  },
  "M5": {
   "s": "Scrip, parts, cogs, tunings and gear tiers all have a use, and new armour shows on the hero. Selling surplus shows the exact price and warns which cores the forge will need. The clock is a real sink, and each paid part appears in the works behind the hatch.",
   "w": "The clock's prices jump from 1,250 to 9,000, and the last two parts total 42,500. After the story one reviewer had paid three parts and was 13,667 short of the fourth, with little guidance on earning it. The other's last two payments used scrip added by a debug tool.",
   "e": "cratefall-r4-cleanroom-opus/shots/{bb2a,bb3a,bb3e,90a,57a,e2c}.jpg, cratefall-r4-cleanroom-codex/{salvage,sold,clockbuy,clocktwo,clockthree,clockshort,clock5buy,repaired}.png"
  },
  "M6": {
   "s": "Fight, hand in, upgrade, go harder works well for the first four levels: the first kill opens the shop and the board, and one 15-minute session ended on an elite and a level. The board makes even a quiet session pay.",
   "w": "From mid-game it slows into camps for XP. Failing the Titan or a Vault room pays nothing for the time, and the second job can bog down in repeated pulls round the same cases.",
   "e": "cratefall-r4-cleanroom-opus/shots/{60f0,45a,63b,o5a,s2x}.jpg, cratefall-r4-cleanroom-codex/{reward,seals,trialresult}.png, cratefall-r4-cleanroom-codex/opening.md, cratefall-r4-cleanroom-codex/west.md"
  },
  "M7": {
   "s": "Wind-ups glow, rolls and counters have clear windows, and an arrow warns of attackers off screen. \"Get behind cover\" and \"Strike the glowing fist\" say exactly what to do, and rolling too early against the forks costs you.",
   "w": "Auto-target picks the wrong thing, worst with the pike. Repeated aggro round Gallery 1 pulls the view off a 3 m goal, attackers can sit behind the camera in the Vault, and in the late bands the level gap decides more than skill. The first fight teaches little about countering.",
   "e": "cratefall-r4-cleanroom-opus/shots/{59f4,t1f6,u4f1,r6f2,66a,o4f3,v5x}.jpg, cratefall-r4-cleanroom-codex/{case,wave,newpack,ram,forkend,primehit}.png"
  },
  "M8": {
   "s": "Running, rolling and jumping respond well. The horse is quick and carries speed into its rings, the hoverboard has a scored trick set, and the zipline swings the hero properly with a long view into town.",
   "w": "Climbing is slow and a slip costs a lot, and the grapple is hard to line up on a phone. Fences and the climb yard's rim snag you on foot, and the board clips into props.",
   "e": "cratefall-r4-cleanroom-opus/shots/{80a,83a,83b,bb4c,99d,a3b,l2a,82d}.jpg, cratefall-r4-cleanroom-codex/{biscuit,horserun,rings,ollie,glide,glide2,plank}.png"
  },
  "M9": {
   "s": "Bow, crossbow and rail rifle go to first person when drawn and return to third when holstered, and V switches views at any time. On desktop right-click aim is a toggle, as asked.",
   "w": "The bow's phone layout drops the Jump button, though the jump itself works. The crossbow's spare barrels cover much of the right side at the hip, and melee framing keeps turning after the goal has changed until you switch it off in Settings.",
   "e": "cratefall-r4-cleanroom-opus/shots/{91a,bot/0074,z1a,z1e,z2a,z2b,z2c}.jpg, cratefall-r4-cleanroom-codex/{draw,rushstart,ads,shoot,chat,camera}.png, cratefall-r4-merge/play/shots/g1.jpg, cratefall-r4-merge/play/measurements.txt"
  },
  "M10": {
   "s": "The build ships 14 score files, 13 foley files and 89 voice files, with captions. The live log showed music for town, six bands, night, storm, dungeon, boss phases and victory, and sounds for hooves, cable, spear, laser lock and the Warden being hurt.",
   "w": "Nobody has heard it, so mix, voice quality and weight are unjudged. Part of the log comes from a bot whose sound was suspended, so it proves the request and not the playback. The room's own audio note says it uses no samples, which is out of date.",
   "e": "cratefall-r4-cleanroom-opus/shots/{02b,09b}.jpg, cratefall-r4-cleanroom-codex/skiphold.png, cratefall-r4-cleanroom-codex/watch.ndjson"
  },
  "M11": {
   "s": "Day, night, rain and storms change the zone, and night adds sightings. After the ending there are find sets, timed Shifts with medals, overtime bosses, the clock, contracts and two side dungeons.",
   "w": "Much of the return list is a tally to fill, and the best leftovers, the side dungeons, don't scale to your level. Hob's hand bell closes the story so well that the clock repair loses its urgency.",
   "e": "cratefall-r4-cleanroom-opus/shots/{64w1,91a,e1c,e2b,e2c,bb1a,bot/0426}.jpg, cratefall-r4-cleanroom-codex/{beacons,watch-15,chats,glide2,stamp,complete,tallybook}.png"
  },
  "M12": {
   "s": "Yes, from both reviewers. The workers and machines give the last fight meaning, the story ends properly, and the lock and crane puzzles left both wanting more of that kind.",
   "w": "The Titan's full reset, the late XP grind and another run of desk returns would lose some players first. The kinder verdict came from a run at 50 times the XP, which never met the grind.",
   "e": "cratefall-r4-cleanroom-opus/shots/{s1f0,s2x,e2d,l6b}.jpg, cratefall-r4-cleanroom-codex/{watch-43,phase3,clockend,stamp,repaired,pontoonout}.png, cratefall-r4-cleanroom-opus/botrun/summary.txt, cratefall-r4-cleanroom-codex/story/summary.txt"
  },
  "A1": {
   "s": "Rook reads at once: red scarf, blue coat, layered brass shoulder plates, a long weapon. Armour tiers, weapons and small trophies show on the body, on horseback and in the turning preview.",
   "w": "The face is stiff and a bit waxy up close, and scarf and forearms have hard edges. The shoulder plates look oversized from above.",
   "e": "cratefall-r4-cleanroom-opus/shots/{bb1a,ck1,57a,90a,ck2}.jpg, cratefall-r4-cleanroom-codex/{film,char,wear,worn,biscuit,hoist}.png"
  },
  "A2": {
   "s": "Run, roll, jump, ride, board, ladder and zipline have their own poses, and the scarf trails with speed. A hard reversal plants and kicks up dust, a jump brings the arms out, and board tricks read clearly.",
   "w": "Climbing and ledge poses are plain. Pushing against an obstruction runs on the spot, feet don't sit on narrow rails, and one still has a leg through a beam.",
   "e": "cratefall-r4-cleanroom-opus/shots/{80a,83b,bb4b,j4a,98a,28a}.jpg, cratefall-r4-cleanroom-codex/{chevron,find,past,board,parklook}.png, cratefall-r4-merge/play/shots/m-walk.jpg"
  },
  "A3": {
   "s": "Sword and spear swings have reach and follow-through, the spear drives Rook through the target, and heavy strikes flash and recoil. The counter feels strong, staggers show in the enemy's body, and the Warden can knock Rook flat.",
   "w": "The bow and its draw are plain in first person, and long fights show the same few swings. The dash can end past the target, and damage numbers often cover the point of impact.",
   "e": "cratefall-r4-cleanroom-opus/shots/{59f4,60f0,t1f4,q6f3,91a}.jpg, cratefall-r4-cleanroom-codex/{breakdown,openroad,ward1,botexam,ward3,titanhand}.png"
  },
  "A4": {
   "s": "The machines are the zone's best models: forked loaders, plated furnace workers, sentries, a barnacled pump boss, a Warden whose shield echoes the door behind it. Silhouettes separate the families before you read a label.",
   "w": "Small mites blend together in the grass, and versions within a family differ only by plate and colour. Some Rivet Row and Arc Field robots share a build, and labels cover the model in a fight.",
   "e": "cratefall-r4-cleanroom-opus/shots/{59f4,t1f3,v5f0,h2f3,q6f1,r3f0,v2f1}.jpg, cratefall-r4-cleanroom-codex/{gateplay,botpallet,primebot,watch-29,check}.png"
  },
  "A5": {
   "s": "Tells are big and readable: the mite's crouch and lunge, the plated slam, the laser aim, the Titan planting its fist. Even mites react when hit: up close they flash, get thrown, fold their legs and break apart. Old Reliable and the Warden move with real mass.",
   "w": "From the normal camera, small reactions vanish in the grass, so you watch the floor marker and the numbers. Small robots come apart in much the same way.",
   "e": "cratefall-r4-cleanroom-opus/shots/{t1f5,t1f7,u4f1,v5f0,r6f2}.jpg, cratefall-r4-cleanroom-codex/{mite,hit,wave,direction,rear,botexam,botfinalexam}.png, cratefall-r4-merge/play/shots/m-fight.jpg"
  },
  "A6": {
   "s": "The speaking cast are easy to tell apart by dress, age and tools: Odell's hat and chain, Tally's spectacles and clipboard. Close-ups hold up in talk scenes.",
   "w": "Eyes are glassy, mouths look odd when open, and hands have broad stiff fingers. Hair is a solid cap up close, and ordinary townsfolk are simpler and repeat.",
   "e": "cratefall-r4-cleanroom-opus/shots/{54a,09b,bot/0068,ck5,ck6}.jpg, cratefall-r4-cleanroom-codex/{accept,hand,brock}.png"
  },
  "A7": {
   "s": "People walk the streets, turn to you and speak. Odell gestures up into frame, Tally looks down at the sheet between lines, and the ending gathers the cast.",
   "w": "Talk is a short cycle of the same gestures over a standing pose, and alarm or reward comes from the words and not the face. Few people are seen doing their job.",
   "e": "cratefall-r4-cleanroom-opus/shots/{54a,ck5,ck6,bot/0417,bot/0419}.jpg, cratefall-r4-cleanroom-codex/{arrival,square,first,accept,reward,eleven,card,completed}.png"
  },
  "A8": {
   "s": "The horse has tack, bags, a moving tail and a convincing gallop with a weight change at the jump. The board leaves a clean trail, and freighter drones cross the sky all day.",
   "w": "The horse's rounded body is simpler than Rook's kit, and at the gate the lens shows a dithered rider and cropped hindquarters. There is little animal life beyond horses, and the board sinks into barrels.",
   "e": "cratefall-r4-cleanroom-opus/shots/{80a,80r0,83b,ck4,82d}.jpg, cratefall-r4-cleanroom-codex/{biscuit,horserun,rings}.png"
  },
  "U1": {
   "s": "A descent toward the bell gives the title a home, with a clear logo and one obvious start. Continue shows your name, time and current job without another menu, and it works on desktop.",
   "w": "It is calm more than striking and sells the town better than the conflict. The small settings and view choices under Continue are easy to miss. Nobody shot it in phone landscape.",
   "e": "cratefall-r4-cleanroom-opus/shots/{01-title,y2t}.jpg, cratefall-r4-cleanroom-codex/{start,continue2,replay,newtitle}.png, cratefall-r4-merge/play/shots/c0.jpg"
  },
  "U2": {
   "s": "It is a small game that belongs to this zone: crate 412 swings from a hook and a tap drops it on the stack. The merger played it and toppled it, and a best stack survives a reload. Tips and four named progress lines sit under it.",
   "w": "A fast load ends it in seconds, sometimes mid-drop. \"Ready\" at 100% can linger long enough to look like it wants a click, and the smallest labels sink into the dark lower edge.",
   "e": "cratefall-r4-cleanroom-opus/shots/{00-load-a,00-load-b}.jpg, cratefall-r4-cleanroom-codex/{load,title,loadtap,continue}.png, cratefall-r4-merge/play/shots/{d0,d1}.jpg"
  },
  "U3": {
   "s": "The middle stays mostly clear, health hides out of combat, and quest text fades to one chip. Riding and boarding swap in their own buttons in place.",
   "w": "A fight shows nine round controls, four with word labels, against a budget of seven. The Grand Tour keeps six lines on screen, and an event, a streak, an enemy frame, a boss line and toasts can overlap.",
   "e": "cratefall-r4-cleanroom-opus/shots/{59f4,80a,u2f0,bb4b,bot/0134,bot/0299,99d}.jpg, cratefall-r4-cleanroom-codex/{square,wide,gatebot,rent}.png"
  },
  "U4": {
   "s": "Emulation only, so not scored. The controls stayed put in portrait and landscape. The landscape primary is about 72 px on a 402 px high view, with secondary circles of roughly 44 to 52 px and no button collisions.",
   "w": "The count is over the seven-button budget, the kit button touches the bottom edge in portrait, toasts clip at the left, and the Tour list takes a chunk of the left edge in landscape. Reach needs a real phone.",
   "e": "cratefall-r4-cleanroom-opus/shots/{59f0,bb2a,u2f0,v1f0,27w0}.jpg, cratefall-r4-cleanroom-codex/{square,wide,rent,botwatch,glide2}.png"
  },
  "U5": {
   "s": "A real desktop layout: a grouped hotbar with keycaps, ammunition and resources, a row of menu keys, the minimap top right and quests beneath. The shop uses a left rail, and keyboard and mouse covered everything tried.",
   "w": "Quest, event and hotbar text is very small at 1440 × 900. Older chat competes with aiming, and the layout switches only after a reload.",
   "e": "cratefall-r4-cleanroom-opus/shots/{bb1a,y2a,y3f,z1f,z1g}.jpg, cratefall-r4-cleanroom-codex/{draw,rushstart,chats,shopdesk}.png"
  },
  "U6": {
   "s": "Round, north-marked and crisp, with roads, gates, buildings, room plans indoors, the route as a dashed line and goal arrows on the rim. The facing wedge always tells you which way you turned.",
   "w": "It is small on a phone and shows too little to see both sides of the town wall, so the west needs the atlas. Goal, drop and shop marks are near-identical small diamonds.",
   "e": "cratefall-r4-cleanroom-opus/shots/{38b,bb4d,ck5,y2a,g7c}.jpg, cratefall-r4-cleanroom-codex/{back,align,westmap,wide}.png, cratefall-r4-merge/play/shots/f1.jpg"
  },
  "U7": {
   "s": "The Freight Atlas is lovely: painted districts with level ranges, locks on closed gates, a legend, an index, height change and a travel list. A route planned on it is drawn on the ground, and there is a world map as well as the zone map, so the single-map cap doesn't apply.",
   "w": "The world map is mostly a picture of towns you can't visit, and its Show Route sends you to your current local job. There is no fog, find hints aren't pinned, and a straight leg can hide an obstruction.",
   "e": "cratefall-r4-cleanroom-opus/shots/{33map,34map,34leg,33world,y3e,64w1}.jpg, cratefall-r4-cleanroom-codex/{atlas,world,white,plan,post,westmap,routetest}.png"
  },
  "U8": {
   "s": "Pack, gear, wear, skills, traits and tunings are clearly split, with good icons and a turning hero. The sheet says where each stat comes from, comparing and equipping took two taps, and keepsakes have a preview and a story.",
   "w": "There are many layers for a phone, and similar metal parts look alike in the grid. The world keeps running behind the panels: a rare killed one reviewer behind the map.",
   "e": "cratefall-r4-cleanroom-opus/shots/{32pack,88b,89a,90a,90b,z1f,y3a}.jpg, cratefall-r4-cleanroom-codex/{char,bag,wear,worn,supplies}.png"
  },
  "U9": {
   "s": "One line says the next step, the marker names the gate, and Route shows the way. In a fight the chip still gives the step and the distance. The log counts the main story and says what level it waits for.",
   "w": "The six Tour lines hold the corner long after you accept, and forty-one jobs make a long list. Some step text is cut off with an ellipsis, and up close the marker doesn't say which side of an object to stand on.",
   "e": "cratefall-r4-cleanroom-opus/shots/{bb4b,64w1,b1c,z1g,g7c}.jpg, cratefall-r4-cleanroom-codex/{tour,wide,newpack,closer,botdocks,hotwork,activelog,log}.png, cratefall-r4-merge/play/shots/{dg1,dg3}.jpg"
  },
  "U10": {
   "s": "Chat is one small icon that opens channels, coloured names and thumb-sized replies. The shop has a counter, a ×5 button and a clear receipt, and the sale sheet totals surplus and protects job stock.",
   "w": "The confirm step is right for a bulk sale and heavy for one cheap kit, and backing out returns to the speaker. System lines swamp the chat.",
   "e": "cratefall-r4-cleanroom-opus/shots/{34chat,44a,44b,45a,43a,r8b}.jpg, cratefall-r4-cleanroom-codex/{chatwide,chatans,salvage,sold,purchase,bought}.png"
  },
  "U11": {
   "s": "Hints come once, when needed: finding work, ranged weapons, supply drops, laser cover, the low-health kit. With real touch they use touch words, and no developer panel shows in normal play.",
   "w": "The death card can print a raw number: \"−2.9983199999989267 HP\" on a fresh save. Some hints cut off or sit under other text. A narrow desktop window teaches mouse and Tab beside thumb buttons, and the first lesson leaves the roll to be found.",
   "e": "cratefall-r4-cleanroom-opus/shots/{91a,24x,u4f1,o4a,g7c,27w0}.jpg, cratefall-r4-cleanroom-codex/{road,escape,ride,options,ridekeys}.png, cratefall-r4-merge/play/shots/{death2,dd2}.jpg"
  },
  "P1": {
   "s": "No grey boxes, grid floors or missing models in any band walked. Crates have lids, fittings and serials that matter to the story, and the climbing machines share the factory's worn paint.",
   "w": "The flat teal boards in Rivet Row, the bare red rock faces, the big flat wedge at Balance and some cut-rock rectangles look like stand-ins, though they are the shipped art. A few wall backs are unfinished.",
   "e": "cratefall-r4-cleanroom-opus/shots/{ck3,t1a,y1a,y2b,ck1}.jpg, cratefall-r4-cleanroom-codex/{job,cases,ramp,cliff,shaft,rivetbot}.png"
  },
  "P2": {
   "s": "Town, UI and machines share one hand, from broken pins to oversized switches, and the crest, ledger and warm metal frames carry through the menus. The two side dungeons feel finished.",
   "w": "Red rocks show striped side faces and hard facets, sandbags hang above their own shadow in the first field, and text is cut in several places, all on main roads. Hands are coarser than the cloth beside them, and some markers look pasted on.",
   "e": "cratefall-r4-cleanroom-opus/shots/{ck1,ck2,u3b,38b,39a,w2a,27w0,j3b}.jpg, cratefall-r4-cleanroom-codex/{watch-5,accept,atlas,face,climbway}.png"
  },
  "P3": {
   "s": "A full turn in Brasswick's square holds up on every side. The western exit keeps its composition under the aqueduct, and the wire gives a convincing angle on wall and roofs.",
   "w": "The field doesn't hold. In the Heights two of three standing views were filled by raw rock, four near the western edge showed bare facets and smears, and cliffs smear at arm's length round the climb yard. Both sets of views were placed by tool, so some spots may be hard to reach on foot.",
   "e": "cratefall-r4-cleanroom-opus/shots/{ck3,ck4,ck5,ck6,ck1,ck2,bb5f,98a,99b}.jpg, cratefall-r4-cleanroom-codex/{westexit,glide2,edgeview,orbit0,orbit1,orbit2,orbit3}.png"
  },
  "P4": {
   "s": "Falling crates, sleds, pressure plates and the crane load behave. A pounce pushes Rook back, the board carries momentum off a ramp, and fences stop you.",
   "w": "The camera enters walls and gets trapped at the well, the Movers sign and the arch rail. The Warden can strand itself behind the raised chest platform for over two minutes while you stand at the back wall. Sandbags hang in the air and the board clips into barrels.",
   "e": "cratefall-r4-cleanroom-opus/shots/{96a,k1a,38b,82d,q3f6,q3f14,u4f2}.jpg, cratefall-r4-cleanroom-codex/{loss,breakdown,street,past,plank,park,kick}.png, cratefall-r4-merge/play/measurements.txt"
  },
  "P5": {
   "s": "Opus's first 15 minutes logged no errors, two bot stories reached the end, and saves survive a reload; reloading in the Vault keeps finished rooms. After the fall below the game puts you back in about six seconds with full health and the same progress.",
   "w": "You can fall out of the world on the main story path, because two Vault doorways have a gap beside the floor. The climb room's restart spot stands on that line: one push left, toward the first step, drops you 190 m through empty black and back to the same spot. With the real touch stick that push fell, and so did 5 of 16 more.",
   "e": "cratefall-r4-merge/play/shots/{c1,c2,c3,c4,h1}.jpg, cratefall-r4-cleanroom-codex/{wardenintro,abyss,exam,continue2}.png, cratefall-r4-cleanroom-opus/shots/{f5t,f5x,p5a}.jpg, cratefall-r4-merge/play/measurements.txt, cratefall-r4-cleanroom-codex/story/report.json, cratefall-r4-cleanroom-opus/botrun/summary.txt"
  },
  "P6": {
   "s": "Not scored. The game has a built-in frame estimate, but every reading came from a shared headless Mac.",
   "w": "One reviewer read 29 fps at Low and 55% scale, and a dip to 4 in a fight, with long stalls from the machine. It needs a real phone.",
   "e": "cratefall-r4-cleanroom-codex/{display,hurt,event}.png, cratefall-r4-cleanroom-codex/opening.md"
  },
  "P7": {
   "s": "Two bots took an empty save through all 13 jobs to the Titan and the completion card, and one reviewer stamped the card by hand. Death costs no gear, scrip or XP, puts you back in about 8 seconds, and a reload keeps the job.",
   "w": "Both runs had boosted XP, ×4 and ×50, and nobody has shown an unboosted one. The ×50 run fell out of the Vault once and needed two save restores after its browser was lost. By hand, unaided play stops at level 4.",
   "e": "cratefall-r4-cleanroom-opus/shots/{bot/0411,bot/0415,e2d,o5a}.jpg, cratefall-r4-cleanroom-codex/{breakdown,return,continue2,saved,ending,stamp,complete}.png, cratefall-r4-cleanroom-opus/botrun/summary.txt, cratefall-r4-cleanroom-codex/story/summary.txt"
  }
 },
 "verdict": "Yes, this is a fun MMO zone, and in depth and identity it clears a solid indie bar. It has a story that ends, bosses with ideas, two side dungeons worth replaying, and a town and machines you remember. What stops it is finish. The main story's own dungeon has a hole in the world where it restarts you, the camera fails where fights are tightest, and the late levels ask for a grind that both reviewers only saw passed with boosted XP. Fix the Vault first; it is a small job and the worst thing in the zone.",
 "top_strengths": [
  "Depth with an ending. Six bands, a vault, two hand-built side dungeons, a course district and a Titan, tied to a 13-job story whose lost crate pays off.",
  "Readable fights. Tells, counters and prompts such as laser cover and the glowing fist teach without a manual, and the late fights ask for different actions.",
  "Its own world. Brass town, freight sky, dusk and rain, and machines with character that you start by fighting and end by rescuing.",
  "Things to do without a fight. The canal lock and crane puzzles, the hoverboard, the horse and the zipline.",
  "Reasons to stay after the boss. The ledger, wearable trophies, the clock works, overtime and medals."
 ],
 "top_gaps": [
  "The Vault doorways drop you out of the world on the main story path. Fill the gap, move the restart spot, and catch a fall at once. (W10, P5, P7)",
  "The camera in tight places. It goes top-down or into walls at corners, benches and in the Vault, and hides attackers and the Titan's hand. (M7, W5, G4, P4)",
  "The late XP curve. Raise late quest pay or lower levels 12 to 19, then prove one unboosted run. (M2, M6, M12, P7)",
  "The Titan retry. Keep phase progress, or restart at the last phase. (W5, M6, M12)",
  "The first field. Add a second machine to the mite band, and give the seal stand a quiet moment once its guards are down. (W4, W9, M6)",
  "Targeting and the first counter. Respect the locked target with the pike and practice sleds, and let the first mite teach a roll and a counter. (M7, W3)",
  "Desk returns. Move more hand-ins to the outposts, and save the trips to town for scenes that change the story. (W2, W3, M6)",
  "The west needs starts, not signs. Give each Tour stop a clear start pad and a small skill goal, and pay for doing it. (W7, W9)",
  "Drops and finds. Show what happens when a drop is lost, favour near ones, and pin hinted finds on the map. (W8, W11, U7)",
  "Side dungeons and people. Scale the side dungeons after the story, and give townsfolk jobs, more greetings and a way to answer a group call. (W2, M1, M11, A7)"
 ],
 "fix_first": [
  "Vault doorways, both of them: end walls 0.8 m apart with floor only 3.1 m either side of the middle. Fill the gap to the full wall width, and move the climb room's restart spot off the line.",
  "The fall safety net: it waits until y −260, five to six seconds of black. Inside a dungeon, catch the hero a few metres under the floor.",
  "The Vault Warden stranded behind the chest platform when the hero stands at the back wall.",
  "The death card prints unrounded health. Round the number.",
  "Practice sleds steal the pike's target in Mind Your Aim.",
  "The camera enters geometry in arena corners, at the well fence and under the Movers sign.",
  "Sandbags float in the first field.",
  "Text is cut or overlaps on the phone HUD."
 ]
}
```
