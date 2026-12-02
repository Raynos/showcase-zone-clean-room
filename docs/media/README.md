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

| Gallery | Coverage |
| --- | --- |
| [Zone](zone/README.md) | 41 views from Brasswick, the western courses and six eastern bands through the Titan foundry, each in portrait, landscape and desktop |
| [Golden comparisons](golden/README.md) | 25 current gameplay frames in portrait, landscape and desktop, with the source composition and approved direction |
| [HUD](hud/README.md) | 36 interface states in 59 phone and desktop captures |
| [Combat](combat/README.md) | 27 views of weapons, attacks, hits and recoveries |
| [Elite and boss mechanics](combat/elites/README.md) | 13 labelled sequences at fighting distance and from farther away |
| [Features](features/README.md) | 29 views including quests, riding, equipment and weather |
| [Gameplay clips](clips/README.md) | 18 silent clips at 30 fps, each with a poster |
| [Trailers](trailer/README.md) | 15- and 30-second cuts in portrait and landscape, with stereo sound |

**Which sections have three views.** The zone and the golden frames are
shot three times, once per layout: portrait, landscape and desktop. The
HUD, combat and features are kept as they were shot before the library
moved to three views: combat and features in portrait only, the HUD in
the layouts where it differs (see each section's README). `floors.json`
marks those three sections `asShot`, so `check.mjs` asks one file per
shot of them, not three. A re-shoot of any section takes all three views.

In all: 158 shots. Zone 41 and golden 25 are 66 shots in 198 takes (about
29 MB); the HUD's 36 shots are 59 captures, combat 27 and features 29
one each. With the 13 mechanic sheets, 18 clips and 4 trailers, the
library is about 131 MB (125 MiB).

The [204-frame art register](../highland/frames.json) pairs each gallery
still and film poster with a concept image. Its `source` paths for the
zone and golden frames name the one-view stills those sections had
before they were shot in three views (`<name>.jpg`, kept in the history
at `8aab767`, where `tools/highland/package-review.py` reads them); the
portrait take (`<name>-p.jpg`) is the same view. The additional mechanic
sheets show successive states of the same fight. Individual
conversation portraits, the repaired forge film and the approved quarry
comparison are in the [remaster review](../highland/REMASTER.md).

## How it was shot

The zone and golden takes were shot from the production build of commit
`511d70c`, served locally, on 1 December 2026, in three views:
`<name>-p.jpg` portrait 402x874 and `<name>-l.jpg` landscape 874x402
(both touch, simulated Chromium viewports at device ratio 2, scaled
down), and `<name>-d.jpg` desktop 1440x900 (mouse and keys), each with
that layout's own HUD, JPEG quality 80. A section README shows a shot's
takes side by side in one row, each linked to its full-size file. The
golden frames keep the HUD on, as the November start frames and the
Highland concepts they are measured against do. A lens framed for an
upright phone can lose its subject on a wide screen, so a shot may carry
a per-view lens (`lens` in `shots.js`).

The HUD, combat, features, the mechanic sheets, the clips and the
trailers are the December 1 Highland remaster of the original register,
captured on production build `49dccb9`. The landscape title and loading
images were refreshed after the small-screen layout fix in `9e5f0c9`.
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

- The HUD, combat and features in all three views: they keep the views
  they were shot in (see "Which sections have three views" above).
- The original register omits the swap strike and a separate still for
  each Warden phase.
- Two wide takes are weak: on the riding course (`zone/west-riding-course`
  and golden frame 19) a dark post covers the left fifth of the landscape
  and desktop takes, and from the Rock lookout (`zone/west-rock-lookout`
  and golden frame 18) foliage fills the right of the wide takes.
- Captions that start "Weak:" mark frames kept because they are the best
  available, with what is wrong in them.

## Single-view shots

Every still shot in three views has all three takes, except these two,
which show controls the game has on touch only (both are in the HUD,
which is kept as shot; a re-shoot takes them in portrait and landscape):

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

The scripts are in `tools/media/`:

| File | What it does |
|---|---|
| `shots.js` | The stills as data: staging and captions |
| `clips.js` | The clips: the same plus a length and an action |
| `lib.js` | In-page runner: stages an item, steps the clock |
| `cdp.mjs` | A small DevTools client on the browser session |
| `shoot.mjs` | Shoots stills and clips into `docs/media` |
| `readme.mjs` | Regenerates the section READMEs from the lists |
| `check.mjs` | Checks the library: floors, takes, links, formats |
| `floors.json` | Floors per section and view, the formats, and the sections kept as shot |

Many items borrow their staging from the existing scene sets instead of
copying it: the golden frames (`tools/golden/scenes.js`, `use:
'golden:<name>'`; the `golden/now/` items borrow all 25, each with its
scene's own seed), the HUD matrix (`tools/hud-matrix/states.js` and
`panels.js`, `use: 'hm:<state>'`, `use: 'pn:<panel>'`). The elite tell
sheets come from `tools/vfx/mech.sh`.

```sh
# 1. build a committed HEAD in a scratch worktree, outside the repo
git worktree add --detach /tmp/cf-media HEAD
ln -s "$PWD/node_modules" /tmp/cf-media/node_modules
(cd /tmp/cf-media && npx vite build)
node tools/release/serve.mjs --dir /tmp/cf-media/dist --port 5211 --base / &

# 2. shoot (one agent-browser session, "media", closed at the end;
#    MEDIA_SESSION=<name> for another). Every still is shot in p, l and d;
#    a long section goes in runs of under 40 ids, one view at a time.
node tools/media/shoot.mjs list                 # every id and its views
node tools/media/shoot.mjs --view l zone/       # one view of a section
node tools/media/shoot.mjs zone/ hud/bag        # sections and/or ids, all views
node tools/media/shoot.mjs clips                # all clips

# 3. the golden frames' now row (there is no separate golden script now)
#    and the elite tell sheets
node tools/media/shoot.mjs golden/
VFX_SESSION=media MECH_URL=http://localhost:5211 tools/vfx/mech.sh /tmp/mech all
#    then scale each sheet into docs/media/combat/elites/ (README there)

# 4. captions: edit shots.js / clips.js after looking, then
node tools/media/readme.mjs
node tools/media/check.mjs --allow-name cratefall   # the game's own name is on its word list

# 5. clean up
kill %1; git worktree remove --force /tmp/cf-media
```

Judge every picture before committing it: reject a black or loading frame,
a clipped hero, debug overlays, or a frame that does not show what its
caption says. If an item's staging breaks after a game change, `shoot.mjs`
prints the page error and the item id; fix the setup in `shots.js` or
`clips.js`.

When a section kept as shot is re-shot in three views, delete its
one-view `<name>.jpg` files and drop its `asShot` line from `floors.json`
(and give it per-view floors): `check.mjs` then fails on any one-view
file left behind, and on any still missing a take.

Sizes: the repo is public and this folder is in git, so keep stills at
phone resolution (JPEG q80; a desktop take is 1440x900), clips under
about 3 MB each, and the whole folder under 120 MB. It is over that now,
at about 131 MB: a desktop take of this zone's busy scenes averages
about 280 KB, and the clips and trailers alone are about 85 MB.
