# CRATEFALL media library

Pictures and short videos of the game as it is, organised so an agent
arriving cold can see what CRATEFALL is, how it looks and plays, and why it
is built that way, before reading any code.

## The game in one paragraph

CRATEFALL is a single-player action RPG made to feel like logging into an
MMO zone when nobody else is online. It is one hand-made 500 x 500 m zone,
mobile first (an iPhone held upright, 402x874, touch), with landscape and
desktop layouts too; TypeScript, three.js on WebGL2, Rapier physics, Vite.
The hero, Rook, starts at level 1 in the walled town of Brasswick. West of
town is peaceful: a weapon range, a riding course, a physics yard, climbing,
a hoverboard park and a long zipline. East of the Blast Wall are six combat
bands of robots, levels 1 to 20 (Crate Fields, Pallet Docks, Plumb Heights,
the Slagworks, Rivet Row, the Arc Field), each with a field outpost and a
gate elite. There is a four-room mini dungeon (the Training Vault and its
Vault Warden), a five-wave gauntlet, and a raid-style final boss, the 15 m
Crate Titan. Around that: field quests, bounties and kill contracts, a
collection log (the Tally Book), after-hours challenges, simulated
adventurers and zone chat, a supply-drop zone event, a day cycle, rain and
storms, first person, a horse and a hoverboard. The brief is
`../../README.md`, the zone spec `../../ZONE-DESCRIPTION.md`, the roadmap and
the owner's decisions `../AAA-PLAN.md`.

## Playable Highland Foundry

| Gallery | What is in it |
| --- | --- |
| [Zone](zone/README.md) | 41 views, Brasswick to the Titan foundry |
| [Golden](golden/README.md) | 25 frames beside their targets |
| [HUD](hud/README.md) | 36 interface states in 106 takes |
| [Combat](combat/README.md) | 27 scenes of weapons and hits in 81 takes |
| [Elites](combat/elites/README.md) | 13 mechanic sheets, near and far |
| [Features](features/README.md) | 29 scenes in 87 takes |
| [Clips](clips/README.md) | 18 silent clips at 30 fps, with posters |
| [Trailers](trailer/README.md) | 15 s and 30 s cuts, both aspects, stereo |
| [Alignment](alignment/README.md) | 14 proof sheets, kept as made |

The 158 gameplay and interface scenes have 472 captures across portrait, landscape and desktop. The quick wheel and left-handed controls each have two touch captures. Each row in a gallery links directly to the full-size images.

The [204-frame art register](../highland/frames.json) pairs each gallery
still and film poster with a concept image. Its `source` paths for the
original stills name the images the galleries carried
before they were shot in three views (`<name>.jpg`, kept in the history
at `8aab767`, where `tools/highland/package-review.py` reads them); the
portrait take (`<name>-p.jpg`) is the same view. The additional mechanic
sheets show successive states of the same fight. Individual
conversation portraits, the repaired forge film and the approved quarry
comparison are in the [remaster review](../highland/REMASTER.md).

## How it was shot

The December 3 gallery contains **507 JPEGs and 22 videos**, all shot on
one production build, `f565b75`, served locally. Every still, golden
frame, mechanic sheet, clip and trailer shot was taken again on it; no
take from an older build is left in those sections. Up to four browser
sessions shot against the one server at once, each a section or a view
at a time. The takes were judged on contact sheets after an automatic
check for black and flat frames, and a caption was rewritten only where
the new take differs from it.

Portrait (`<name>-p.jpg`, 402 × 874) and landscape (`<name>-l.jpg`, 874 × 402) use touch controls in emulated Chromium viewports at device ratio 2, then scale down. Desktop (`<name>-d.jpg`, 1440 × 900) uses mouse and keyboard. Each layout has its own HUD. The stills use JPEG quality 80. A section README shows a shot's
takes side by side in one row, each linked to its full-size file. The
golden frames keep the HUD on, as the November start frames and the
Highland concepts they are measured against do. A lens framed for an
upright phone can lose its subject on a wide screen, so a shot may carry
a per-view lens (`lens` in `shots.js`).

The 13 mechanic sheets come from the encounter rigs in `tools/vfx/`, in
landscape, scaled to 1700 px wide. The trailers keep their edit and
their original stereo mixes over re-recorded shots.
[Trailer edit and shot list](trailer/README.md)

Not re-shot: the [alignment](alignment/README.md) and `remaster/` sheets.
Each is the proof of one change, made by a script not kept in `tools/`,
on the build that made the change.

Since the alignment plan's first row, every ranged weapon is held in
first person, so the bow, crossbow and rifle stills (combat and HUD) now
look down the weapon instead of over Rook's shoulder.

The right-hand side of the quarry comparison is a frame from the game.
The left-hand side is the approved concept. Some detail views use higher
resolution. Portrait gameplay clips are 540 × 1174, landscape 1174 × 540.
Trailers are 1080p in their respective orientations.

Most gallery scenes use the seeded 60 Hz review clock to place the
camera, choose weather and stage an encounter. The gameplay clips sample
every second simulation frame. CSS timers in the HUD use the browser
clock. For evidence of an unstaged return to town, equipment purchases
and the effect on the next fight, see the
[expedition record](../highland/PLAYTEST.md).

Coordinates are metres, with east along +x and south along +z. Hours use
the in-game 24-hour clock.

## What is not here yet

- The original register omits the swap strike and a separate still for
  each Warden phase.
- Foliage frames the right edge of the wide Rock Lookout views.
- Captions that start "Weak:" mark frames kept because they are the best
  available, with what is wrong in them. On this build: the Titan Works
  freight lift shows shut (zone); the first-person ranged shots, where
  the Pallet Jack charges to point-blank or out of the lens (combat
  bow-draw, crossbow-burst, rifle-shot, skill-concussion), the shock
  chain, the meteor crater and the telegraph (combat); Riveting Rita's
  sheet, where a tree in her yard blocks the fixed cameras (elites); and
  the empty street in one clip.
- `tools/vfx/mech.sh` stages more mechanics than the 13 sheets kept
  here (among them Champion Grudge, Overseer Volt and Proctor Slagjaw);
  the library has no sheet for them yet.

## Single-view shots

The two touch-only HUD states have portrait and landscape captures.

- `hud/quick-wheel`: The quick wheel is a touch control, opened from the weapon chip; a desktop has hotbar keys and the micro menu instead (docs/HUD.md).
- `hud/lefty`: Left-handed controls are a touch setting (Settings, Touch): a desktop has keys and a mouse, with no stick or thumb cluster to mirror.

## Below the floor

None: every section is at or above its floor.

One file has its own size cap: `cratefall-trailer-30s.mp4`, the polished
30 s landscape cut, is encoded at about 10.5 Mbps so water, sparks and fast
moves never block, which puts it near 41 MB. `floors.json` gives it a 45 MB
cap (`trailers.capMB`); every other trailer keeps the 15 MB cap.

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
| `trailer/` | Trailer shots, edits, card, soundtrack and cut |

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
node tools/media/shoot.mjs trailer              # shots, card, soundtrack, cut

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

The media check validates every required layout against the shot list and the per-view floors.

The gallery occupies about 153 MB in Git working files, the alignment and remaster sheets included. Its 22 videos account for about 69 MB. The average desktop JPEG is 247 KB. The stills retain their original output dimensions. The per-clip target is about 3 MB and the gallery exceeds its 120 MB target. These review files live under `docs/media` and ship separately from the playable game.
