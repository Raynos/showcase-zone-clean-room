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
| [Zone](zone/README.md) | 42 views from Brasswick, the western courses and six eastern bands through the Titan foundry |
| [Golden comparisons](golden/README.md) | 25 current gameplay frames with the source composition and approved direction |
| [HUD](hud/README.md) | 59 phone and desktop interface captures |
| [Combat](combat/README.md) | 27 views of weapons, attacks, hits and recoveries |
| [Elite and boss mechanics](combat/elites/README.md) | 13 labelled sequences at fighting distance and from farther away |
| [Features](features/README.md) | 29 views including quests, riding, equipment and weather |
| [Gameplay clips](clips/README.md) | 18 silent clips at 30 fps, each with a poster |
| [Trailers](trailer/README.md) | 15- and 30-second cuts in portrait and landscape, with stereo sound |

The 182 current gallery stills and 22 film posters each have a concept image in the [204-frame art register](../highland/frames.json). The additional mechanic sheets show successive states of the same fight. Individual conversation portraits, the repaired forge film and the approved quarry comparison are in the [remaster review](../highland/REMASTER.md).

## How it was shot

The December 1 Highland remaster of the original register was captured on production build `49dccb9`. The landscape title and loading images were refreshed after the small-screen layout fix in `9e5f0c9`. The right-hand side of the quarry comparison is a frame from the game. The left-hand side is the approved concept. The phones are simulated Chromium viewports. Portrait stills are generally 402 × 874, landscape 874 × 402, desktop 1440 × 900. Some detail views use higher resolution. Portrait gameplay clips are 540 × 1174, landscape 1174 × 540. Trailers are 1080p in their respective orientations.

Most gallery scenes use the seeded 60 Hz review clock to place the camera, choose weather and stage an encounter. The gameplay clips sample every second simulation frame. CSS timers in the HUD use the browser clock. For evidence of an unstaged return to town, equipment purchases and the effect on the next fight, see the [expedition record](../highland/PLAYTEST.md).

The library covers the registered scenes. The original register omits the swap strike and a separate still for each Warden phase. Every section retains its individual capture notes. Coordinates are metres, with east along +x and south along +z. Hours use the in-game 24-hour clock.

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
| `check.mjs` | Checks staged media against the gallery formats in `floors.json` |

Many items borrow their staging from the existing scene sets instead of
copying it: the golden frames (`tools/golden/scenes.js`, `use:
'golden:<name>'`), the HUD matrix (`tools/hud-matrix/states.js` and
`panels.js`, `use: 'hm:<state>'`, `use: 'pn:<panel>'`). The elite tell
sheets come from `tools/vfx/mech.sh`.

```sh
# 1. build a committed HEAD in a scratch worktree, outside the repo
git worktree add --detach /tmp/cf-media HEAD
ln -s "$PWD/node_modules" /tmp/cf-media/node_modules
(cd /tmp/cf-media && npx vite build)
node tools/release/serve.mjs --dir /tmp/cf-media/dist --port 5211 --base / &

# 2. shoot (one agent-browser session, "media", closed at the end)
node tools/media/shoot.mjs list                 # every id
node tools/media/shoot.mjs zone/ hud/bag     # sections and/or ids
node tools/media/shoot.mjs clips                # all clips
node tools/media/shoot.mjs all                  # all registered stills and gameplay clips

# 3. golden "now" and the elite tell sheets
node tools/media/shoot.mjs golden/ --url http://localhost:5211
VFX_SESSION=media MECH_URL=http://localhost:5211 tools/vfx/mech.sh /tmp/mech all
#    then scale each sheet into docs/media/combat/elites/ (README there)

# 4. captions: edit shots.js / clips.js after looking, then
node tools/media/readme.mjs

# 5. clean up
kill %1; git worktree remove --force /tmp/cf-media
```

Judge every picture before committing it: reject a black or loading frame,
a clipped hero, debug overlays, or a frame that does not show what its
caption says. If an item's staging breaks after a game change, `shoot.mjs`
prints the page error and the item id; fix the setup in `shots.js` or
`clips.js`.

The library occupies roughly 114 MiB on disk at `9e5f0c9`, including roughly 42 MiB for the four trailers, posters and trailer notes. The stills, mechanic sheets and short clips together fit the original 80 MiB gallery target.
