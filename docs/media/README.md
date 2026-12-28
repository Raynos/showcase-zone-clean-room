# CRATEFALL media library

Pictures and short videos of the game as it is, organised so an agent
arriving cold can see what CRATEFALL is, how it looks and plays, and why it
is built that way, before reading any code.

## The game in one paragraph

CRATEFALL is a single-player action RPG made to feel like logging into an
MMO zone when nobody else is online. It is one hand-made 500 x 500 m zone,
mobile first (an iPhone held upright, 402x874, touch), with landscape and
desktop layouts too; TypeScript, three.js on WebGL2, Rapier physics, Vite.
The hero, Rook, starts at level 1 in the walled town of Brasswick, and the
main story, Last Shift, begins at once: the yardmaster counts one crate
short, crate 412 walks off on a robot's back, and thirteen main jobs follow it to
the bottom of the yard. Twelve short films, played by the game's own people
in the live world and skippable, carry it, and a Route mark leads to the
next job. West of town is peaceful: a weapon range, a riding course, a
physics yard, climbing, a hoverboard park and a long zipline. East of the
Blast Wall are six combat bands of robots, levels 1 to 20 (Crate Fields,
Pallet Docks, Plumb Heights, the Slagworks, Rivet Row, the Arc Field), each
with its own cliffs, a field outpost and a gate elite. There are three mini
dungeons, each with a boss (the Drowned Locks under the docks, the High
Workings up in the cliffs, and the Training Vault with its Vault Warden), a
gauntlet, and a raid-style final boss, the 15 m Crate Titan, beaten with
jacks as much as with a sword. Around that: field quests, bounties and kill
contracts, a rescue at the broken bridge, a town clock to repair, a
collection log (the Tally Book), after-hours challenges, simulated
adventurers and zone chat, a supply-drop zone event, maps of the zone and
the world, a day cycle, rain and storms, first person, a horse and a
hoverboard. The brief is `../../README.md`, the zone spec
`../../ZONE-DESCRIPTION.md`, the roadmap and the owner's decisions
`../AAA-PLAN.md`, and what the newest version changed `../v4/BUILD.md`.

## Playable Highland Foundry

| Gallery | What is in it |
| --- | --- |
| [Zone](zone/README.md) | 58 views in 174 takes, dungeons and cliffs included |
| [Golden](golden/README.md) | 25 frames beside their targets |
| [HUD](hud/README.md) | 39 interface states in 115 takes |
| [Combat](combat/README.md) | 37 scenes of weapons, robots and bosses in 111 takes |
| [Elites](combat/elites/README.md) | 18 mechanic sheets, near and far |
| [Features](features/README.md) | 49 scenes in 147 takes; the last is a spoiler |
| [Clips](clips/README.md) | 26 silent clips at 30 fps, with posters |
| [Trailer](trailer/README.md) | The 30 s trailer, with sound |
| [Alignment](alignment/README.md) | 14 proof sheets, kept as made |

The 183 gameplay and interface scenes have 547 captures across portrait, landscape and desktop. The quick wheel and left-handed controls each have two touch captures. Each row in a gallery links directly to the full-size images.

The [204-frame art register](../highland/frames.json) was made before V4. It
pairs each still and film poster the gallery had then with a concept image;
the 48 stills V4 added are not in it. Its `source` paths for the
original stills name the images the galleries carried
before they were shot in three views (`<name>.jpg`, kept in the history
at `8aab767`, where `tools/highland/package-review.py` reads them); the
portrait take (`<name>-p.jpg`) is the same view. The four film posters it
names belong to the first trailers and are in the history too. The
additional mechanic sheets show successive states of the same fight.
Individual conversation portraits, the repaired forge film and the approved quarry
comparison are in the [remaster review](../highland/REMASTER.md).

## How it was shot

The December 27 gallery contains **667 JPEGs and 29 videos**, all of the
game's fourth version, V4 (Last Shift), whose code last changed at
`96f78947`. Every still, golden frame and mechanic sheet was taken again on
one production build, `c4a1ff89`, served locally; no take from an older
build is left in those sections. The clips and the trailer were shot the
same way the same day: the trailer is one video in three files (the master,
a web copy and a silent loop) and a poster. Every take was looked at on contact sheets,
the doubtful ones at full size, and every caption was written again from
what the new frame shows.

Portrait (`<name>-p.jpg`, 402 × 874) and landscape (`<name>-l.jpg`, 874 × 402) use touch controls in emulated Chromium viewports at device ratio 2, then scale down. Desktop (`<name>-d.jpg`, 1440 × 900) uses mouse and keyboard. Each layout has its own HUD. The stills use JPEG quality 80. A section README shows a shot's
takes side by side in one row, each linked to its full-size file. The
golden frames keep the HUD on, as the November start frames and the
Highland concepts they are measured against do. A lens framed for an
upright phone can lose its subject on a wide screen, so a shot may carry
a per-view lens (`lens` in `shots.js`).

The 18 mechanic sheets come from the encounter rigs in `tools/vfx/`, in
landscape, scaled to 1700 px wide. The trailer is recorded at 1920 × 1080
with the HUD off, cut on the beat of the game's own score, and mastered
over a layer of booms, risers and hits.
[Trailer files and shot list](trailer/README.md)

Not re-shot: the [alignment](alignment/README.md) and `remaster/` sheets.
Each is the proof of one change, made by a script not kept in `tools/`,
on the build that made the change.

Since the alignment plan's first row, every ranged weapon is held in
first person, so the bow, crossbow and rifle stills (combat and HUD) now
look down the weapon instead of over Rook's shoulder.

The right-hand side of the quarry comparison is a frame from the game.
The left-hand side is the approved concept. Some detail views use higher
resolution. Portrait gameplay clips are 540 × 1174, landscape 1174 × 540.
The trailer is 1080p, landscape.

Most gallery scenes use the seeded 60 Hz review clock to place the
camera, choose weather and stage an encounter. The gameplay clips sample
every second simulation frame. CSS timers in the HUD use the browser
clock. For evidence of an unstaged return to town, equipment purchases
and the effect on the next fight, see the
[expedition record](../highland/PLAYTEST.md).

Coordinates are metres, with east along +x and south along +z. Hours use
the in-game 24-hour clock.

## What is not here yet

- Stills of the last film and of how the Titan's fight ends. The one still
  that gives the ending away, `features/ending-card`, says SPOILER in its
  title; the clips and the trailer stop before it.
- A tree still stands at the right edge of the wide Rock Lookout views.
- Captions with "Weak:" mark frames kept because they are the best
  available, with what is wrong in them. On this build: the crossbow's
  bolts, too quick to see in a still (`combat/crossbow-burst`); Riveting
  Rita's sheet, where a tree in her yard blocks the 15 metre rows and the
  fail column; the Titan's sheet, whose far row plays its last three
  columns after the fist is already free; and one riding clip, where dark
  track fills the lower half.
- `tools/vfx/mech.sh` stages three more robots than the 18 sheets kept
  here. Glimmer and the diving drones are hidden by boulders and Staccato
  by a crate from the fixed cameras, so they have no sheet.
- `tools/vfx/mech.sh warden-exam` does not reach the exam on this build:
  the Warden now stops at each phase, and the script takes its health off
  in two big hits. The sheet here was made with a copy of `mech.js` that
  lowers it 4% at a time, as `MS.warden` in `shots.js` does.

## Single-view shots

The two touch-only HUD states have portrait and landscape captures.

- `hud/quick-wheel`: The quick wheel is a touch control, opened from the weapon chip; a desktop has hotbar keys and the micro menu instead (docs/HUD.md).
- `hud/lefty`: Left-handed controls are a touch setting (Settings, Touch): a desktop has keys and a mouse, with no stick or thumb cluster to mirror.

## Below the floor

None: every section is at or above its floor.

## Hooks added

None. Everything is staged from the page through the golden harness
(`tools/golden/init.js`, `tools/golden/lib.js`) and the dev handles the
game already has behind `?dev`; no game source was changed for this
library.

## Re-shooting it

The scripts are in `tools/media/`. Most of them are a shared media kit that
knows nothing about the game (its own `README.md` says how it works);
`adapter.js` is the one file that knows CRATEFALL.

| File | What it does |
|---|---|
| `adapter.js` | The game's verbs: boot, layout, clock, weather, camera |
| `shots.js` | The stills as data: staging and captions |
| `clips.js` | The clips: the same plus a length and an action |
| `init.js` | Fixed 60 Hz clock, seeded RNG, fresh save, touch |
| `runner.js` | In-page runner: stages an item, steps the clock |
| `cdp.mjs`, `pool.mjs` | DevTools client; N browsers on one queue |
| `shoot.mjs` | Shoots stills, clips and the trailer |
| `serve.mjs` | Serves the build, stores trailer frames |
| `readme.mjs` | Writes the section READMEs from the lists |
| `readme.room.mjs` | Runs it, then the golden and elites pages |
| `check.mjs` | Checks the library: floors, takes, links, formats |
| `floors.json` | Floors per section and view, formats, sheet folders |
| `trailer/` | The trailer: shots, edit, card, sound, cut, review |

The adapter stands on the golden harness (`tools/golden/lib.js`, the
`G` in every setup) and borrows staging from the existing scene sets
instead of copying it: the golden frames (`tools/golden/scenes.js`, `use:
'golden:<name>'`; the `golden/now/` items borrow all 25, each with its
scene's own seed), the HUD matrix (`tools/hud-matrix/states.js` and
`panels.js`, `use: 'hm:<state>'`, `use: 'pn:<panel>'`). The elite tell
sheets come from `tools/vfx/mech.sh`.

```sh
# 1. build a committed HEAD in a scratch folder, outside the repo, and serve it
mkdir /tmp/cf-media && git archive HEAD | tar -x -C /tmp/cf-media
ln -s "$PWD/node_modules" /tmp/cf-media/node_modules
(cd /tmp/cf-media && npx vite build)
node tools/media/serve.mjs --dir /tmp/cf-media/dist --out /tmp/cf-media/frames --port 5211 &

# 2. shoot. One command runs N browsers (--workers, default 6: agent-browser
#    sessions media-1..N; MEDIA_SESSION=<name> for others) on one queue of
#    takes. Every still is shot in p, l and d.
node tools/media/shoot.mjs list                 # every id and its views
node tools/media/shoot.mjs stills               # every still
node tools/media/shoot.mjs zone/ hud/bag        # sections and/or ids
node tools/media/shoot.mjs --view l zone/       # one view of a section
node tools/media/shoot.mjs clips                # all clips

#    the trailer, all of it: records its 18 shots and the card, then the
#    score, the cut, the sound design, the review, the web copy and the loop
AUDIO_PORT=5232 node tools/media/shoot.mjs --workers 2 trailer
#    again from the same frames, after a change to the edit or the sound
node tools/media/trailer/make.mjs --from /tmp/cf-media/frames

# 3. the elite tell sheets
VFX_SESSION=media MECH_URL=http://localhost:5211 tools/vfx/mech.sh /tmp/mech --land all
#    then scale each sheet into docs/media/combat/elites/ (README there)

# 4. captions: edit shots.js / clips.js after looking, then
node tools/media/readme.room.mjs
node tools/media/check.mjs --allow-name cratefall   # the game's own name is on its word list

# 5. clean up
kill %1; rm -rf /tmp/cf-media
```

Judge every picture before committing it: reject a black or loading frame,
a clipped hero, debug overlays, or a frame that does not show what its
caption says. If an item's staging breaks after a game change, `shoot.mjs`
prints the page error and the item id; fix the setup in `shots.js` or
`clips.js`.

The trailer's files change only when its review passes; its strips are in
`tmp/trailer-make/review`. Add `--out tmp/try` to the trailer command to
try it away from this folder.

The media check validates every required layout against the shot list and the per-view floors.

The gallery occupies about 167 MB in Git working files, the alignment and remaster sheets included; the seven sections shot from the game are just under 150 MB, their limit. The 26 clips account for about 17 MB and the trailer, in three files, for about 42 MB: the master is 27.9 MB at about 7.2 Mbps. `floors.json` (`trailers.files`) caps the master at 30 MB, the web copy at 9 MB and the loop at 4.5 MB. The web copy was made smaller to keep the library under its limit, and softens in the fastest shots; judge the picture on the master. The average desktop JPEG is 262 KB. The stills retain their original output dimensions. A clip may be 3.5 MB at most. These review files live under `docs/media` and ship separately from the playable game.
