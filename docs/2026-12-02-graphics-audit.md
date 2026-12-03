# Graphics audit: nine clean rooms, 22 browser demos, seven reference games

> Written by: Claude

> **State:** current, 2026-12-02. A point-in-time audit. The manual it feeds, now in its second edition, is
> [REMASTER-MANUAL.md](REMASTER-MANUAL.md); the research behind it is in [reference/](reference/). Moved here from
> meta `docs/graphics/` at `7dc63601` on Jake's word.

Jake, 2026-12-02: *"Why is the showcase demo looking better then all the
other demos"*, *"What other techniques are missing"*, *"I know deep
down, there are so many techinques for making games look and feel
amazing, with top tier AAA PS5 level graphics. And we are not using any
of those techniques."*

## How this was done

- **The rooms:** the nine repos in
  `~/projects/game-demos/<slug>-clean-room`, read at the commits in the
  table below. Six desktop stills per room from each room's
  `docs/media/zone/` (shot 2026-12-01), the showcase room's
  target-against-now sheets in `docs/golden/sheets/`, and a pattern
  count over every room's `src/`.
- **The scores:** the zone review's merged scores, shard-showcase
  `06c7fefb`,
  `docs/plans-jake/CLEANROOM-SAGA/support/zone-review/board/data.json`.
  Each number is the mean of that category's criteria, out of 10. The
  showcase room's round-2 review was still open when this was written.
- **The 22 posts:** each post's text and video were fetched and frames
  cut. A second pass (Jake: *"reserach all 22 to the same depth"*)
  hunted for every build and repository, read what ships, and wrote each
  post to the same 15 headings:
  [reference/x-demos.md](reference/x-demos.md). Nine have source or a
  shipped bundle read; thirteen have no readable build, and each says
  why.
- **The reference games:** developer talks and reverse-engineering
  write-ups, each with its URL.
- Marks: *(inference)* is my reading of code or stills; *(estimate)* is
  unmeasured.

## 1. The short answers

1. **Cratefall (the showcase room) looks better because it was
   remastered and the other eight were not.** All nine began as
   one-shots. Cratefall's own audit on 2026-11-25 called its one-shot "a
   responsive, well-instrumented prototype with a strong UI" with weak
   lighting, surfaces and characters (`docs/AAA-PLAN.md` §1). It then
   got a plan, a look bible, 25 targets with side-by-side sheets and 752
   commits. The other rooms have 63 to 241 commits and are still where
   Cratefall was on 2026-11-25.
2. **What that work bought is information at every scale.** Cratefall's
   surfaces have texture, relief and wear. Its characters are sculpted,
   skinned meshes with painted atlases. Its light has occlusion, lamp
   pools and cloud shadow. The other eight are flat colour on faceted
   shapes, lit by a sun and an ambient term.
3. **"We are not using any of those techniques" is half right.** Every
   room already has bloom, fog, wind, camera shake, weapon trails and
   telegraphs. No room has temporal anti-aliasing, probe-based bounce
   light, lined-up reflections, depth of field, clip blending or a
   distance-driven walk cycle. The three.js every room has installed
   (0.187.0) ships most of the missing rendering pieces, and no room
   imports one of them (§2.3). The manual's first stage puts each one to
   use on the desktop tier and measures what the phone can keep (manual
   §4.1).
4. **The best outside demos win on light, air and process, not on
   effects.** The Golden Line, the best-looking all-code three.js demo
   in the set, allows itself three post effects. Its look is a low sun,
   one atmosphere model and a critic loop against real photos (§3).
   Elden Ring's renderer is ordinary; its frames are composed (§4).
5. **Even Cratefall is far from the references.** It scores 7.7 for
   graphics on our own rubric. Against the best demos and the seven
   games it is lit at noon, has little haze between near and far, bare
   mid-ground, faceted cliffs, flat shade and stiff motion (§2.5).

## 2. The nine rooms

### 2.1 Scores

| Room | Commit | Gfx | World | MMO | Anim | UI | Polish | All |
|---|---|---|---|---|---|---|---|---|
| Cratefall | `5b8326f0` | 7.7 | 7.4 | 7.2 | 6.9 | 6.8 | 6.5 | 7.1 |
| Nine Dragon | `5aba34b3` | 6.5 | 6.9 | 6.2 | 6.0 | 5.7 | 5.5 | 6.2 |
| Nalati | `67c24b9d` | 6.3 | 7.1 | 6.4 | 5.9 | 4.9 | 6.3 | 6.2 |
| Brasscap Mesa | `549e32ab` | 6.7 | 6.9 | 5.9 | 6.1 | 5.4 | 6.0 | 6.2 |
| Signal Dunes | `48708d7d` | 6.0 | 6.9 | 6.2 | 5.5 | 5.5 | 5.5 | 6.0 |
| Sky Reach | `6471a38c` | 6.3 | 6.5 | 5.5 | 5.9 | 5.5 | 5.3 | 5.9 |
| Mossgate | `48918184` | 5.7 | 6.2 | 6.3 | 6.1 | 5.1 | 5.2 | 5.8 |
| Driftwood | `1df69731` | 6.7 | 6.2 | 5.4 | 6.2 | 4.9 | 5.3 | 5.8 |
| Pine Hollow | `e167901b` | 5.8 | 6.1 | 5.4 | 4.2 | 5.5 | 5.3 | 5.4 |

Cratefall leads every category. Its smallest lead is in world content
and its largest in UI. The scores were given before the rooms' commits
above, so they date from the review, not from these exact trees.

### 2.2 What the stills show *(inference, six desktop stills per room)*

| Room | Its strength | What reads as prototype |
|---|---|---|
| Cratefall | Textured town, real hero | Noon light, faceted cliffs |
| Brasscap | Sunset colour, long shadows | No texture, bare ground, toy trees |
| Driftwood | Shallow water, foam, depth colour | Toy islands, faceted clouds |
| Mossgate | Glowing cave, soft palette | Banded hills, flat light |
| Nalati | Dense grass, herds, dusk | Flat figures, noisy sky, box rooms |
| Nine Dragon | Neon rain, wet reflections | Box buildings, empty plazas |
| Pine Hollow | Fog, light shafts, forest mood | Blob hero, key legend on HUD |
| Signal Dunes | Sand ripples, strata, scale | Empty mid-ground, robe hero |
| Sky Reach | One pastel look, cloud sea | Toy trees and houses, flat grass |

The eight are closer to each other than to Cratefall. Each has one idea
that works (a colour, a water shader, a mood) on a world of untextured
low-poly shapes. Several of those ideas are better than Cratefall's
equivalent: Brasscap's sun, Driftwood's water and Nine Dragon's night
are the ones to carry forward.

### 2.3 What the code shows

Counts of source files that match a pattern, so read them as presence,
not quality *(inference)*.

| Technique | Cratefall | The other eight |
|---|---|---|
| Physically based materials | yes | no: own flat or toon shaders |
| Sculpted skinned models, painted atlas | yes | no (Pine Hollow: one model) |
| Tiling texture arrays with relief | yes | no; three have triplanar ground |
| Wear written into the shader | yes | no |
| Shadow cascades | 2 | 1 map each; Pine Hollow more |
| Depth-based occlusion pass | yes | Pine Hollow only |
| Baked occlusion and lamp light | yes | vertex occlusion in three |
| Environment map for reflections | yes | Pine Hollow, Signal Dunes |
| Cloud shadows, wet-floor streaks | yes | wetness terms in most |
| Level of detail on models | yes | three rooms, lightly |
| Bloom, vignette, dynamic resolution | yes | all eight |
| Fog with haze terms, wind, weather | yes | all eight |
| Shake, trails, telegraphs, hit-stop | yes | all but Pine Hollow's hit-stop |
| Temporal or post anti-aliasing | no | no |
| Probe-based bounce light | no | no |
| Depth of field, per-object motion blur | no | no |
| Clip playback or blend trees | no | no: all motion is code |

Two facts matter more than any row:

- **Every room is its own engine.** Each one-shot wrote its own
  renderer, materials and animation from nothing, and none shares a line
  with another. Cratefall alone builds on three's standard material,
  patched (`src/gfx/lighting.ts`, `src/gfx/material.ts`), so three's
  lights, shadows and environment maps work for it.
- **The installed three.js already ships the missing pieces.**
  `node_modules/three/examples/jsm/tsl/display/` in 0.187.0 holds
  `GTAONode`, `SSGINode`, `SSRNode`, `SSSNode` (contact shadows),
  `TRAANode`, `TAAUNode`, `FSR1Node`, `DepthOfFieldNode`, `MotionBlur`,
  `GodraysNode` and `Lut3DNode`; `examples/jsm/lighting/` holds
  `LightProbeGrid` and clustered lights; `examples/jsm/csm/` holds
  cascades. No room imports any of these. Most need three's WebGPU
  renderer path, which no room uses
  ([reference/threejs-ecosystem.md](reference/threejs-ecosystem.md)).

### 2.4 Why Cratefall looks better, in order of weight

1. **A process that compares.** An audit, a plan (`docs/AAA-PLAN.md`), a
   look bible derived from 25 targets (`docs/LOOK.md`),
   now-against-target sheets, three-view media and two reviews. Causes 2
   to 6 are its output.
2. **Surfaces carry three scales.** Tiling textures with relief, then
   wear with a cause: plaster fallen at the foot of walls, rising damp,
   rust under fixtures, chipped hazard paint (`src/gfx/surface.ts`). The
   other rooms have one colour per face.
3. **Characters are made, not stacked.** A scripted Blender pipeline
   (`art/build.py`, one script per model) sculpts, skins and paints the
   hero, townsfolk and robots into `public/models/`. The other rooms
   assemble primitives. What this proves is that made characters matter,
   not that Blender is needed: the manual builds them in code (manual
   §5; Jake, 2026-12-02: *"Im worried about blender and really think
   maxxing the procedural mathematical approach is king"*).
4. **Light has structure.** Two cascades, baked lamp pools and ground
   occlusion from top-down maps, per-vertex occlusion at wall feet and
   eaves, a depth occlusion pass, cloud shadows, a warm shadow edge,
   hero point lights and lamp streaks on wet floors
   (`src/gfx/lighting.ts`).
5. **The image is graded to a written look.** Linear HDR, a hue-keeping
   tone map, lifted coloured shadows, vibrance, bloom that hugs its
   source, adaptive sharpening (`src/gfx/renderer.ts`).
6. **The town is dressed.** Brasswick has stalls, signs, string lights,
   scaffolds and leaf litter. The other rooms have wide undressed ground
   between their set pieces.

### 2.5 Where Cratefall still falls short

From the zone review's notes, the two post lanes' baseline reads and the
target sheets *(inference)*:

- **Light:** most frames are near noon. Shade is one flat ambient with
  no bounce. The dusk grade goes heavy purple.
- **Air:** far hills are as sharp and contrasty as near walls. There are
  few depth planes.
- **Terrain:** cliffs are faceted with one stretched texture; ground
  tiling shows; the mid-ground is bare.
- **Vegetation:** sparse grass and few species; meadows read as textured
  planes.
- **Sky:** cumulus is a flat card layer.
- **Characters:** the hero is small and seen from behind; no face is
  ever framed; the cape is one stiff panel.
- **Motion:** feet plant, but the upper body does not counter-rotate,
  hits have no readable anticipation or hold, and big enemies move
  stiffly.
- **Camera:** it sits inside rock and inside the boss; no frame is
  composed.
- **HUD:** busy, by the review's count sixteen lines a minute.
- **Image:** no temporal anti-aliasing; roughness is nearly uniform
  across stone, wood and metal.

## 3. The 22 posts

Index, corrections and one file per post:
[reference/x-demos.md](reference/x-demos.md).

### 3.1 What each one is worth

| Post | Read from | Worth |
|---|---|---|
| @prasenx Golden Line | Source | Top: light, air, trees |
| @Ainthropos Nacre | Shipped file | Top: characters in code |
| @Ainthropos "2 hour world" | Shipped file | Crowds, terrain in code |
| @apekshik Zero Point Zero | Shipped bundle | Top: grime formulas |
| @scottstts Exponential | Shipped bundle | Wear, baked bounce |
| @synthwavedd Horizon Drive | Shipped bundle | Wet roads, our renderer |
| @KaladinOG cylinder | Shipped bundle | Baked terrain light |
| @vladkrutenyuk impostors | Source | Far forests, full maths |
| @gokayfem cloud city | Source | Wind and wear functions |
| @ozmant four poses | Frames, talk, code | Locomotion maths |
| @shmopixbzn tank | Frames, code on screen | Modelling in code |
| @Ainthropos creator (2) | Frames | A person as 130 numbers |
| @Ainthropos voiced man | Frames | 21 feelings, 39 actions |
| @Ainthropos salt village | Frames | Little: paused as not fun |
| @MengTo village, driving | Frames, skill texts | Numbers from his skills |
| @niorasa47 port (@threejs) | Frames, product page | Baked lamp shadows |
| @theparuchh BUNKER | Frames | Signs that cast light |
| @Izkimar Serpent's Sun | Frames | Art direction |
| @hakimieiqbal street | Frames | Unreal: a target only |
| @SockRotenCorpse | Frames | Not evidence |

**One post is not what it says.** The @SockRotenCorpse clip, "an
open-world action adventure game using Claude and fal MCP in a day", is
Crimson Desert footage, near certain. The clip is another account's
Crimson Desert post from 28 November, every place name and skill on
screen belongs to that game, and the poster later wrote "I regret making
this post". Treat it as a picture of the target, never as proof of what
an agent builds in a day.

**What the second pass changed.** Three demos the first pass said had no
build do have one, and two of them run our exact three.js version with
readable source. The best finding is how much is made by code alone:
Nacre builds whole bodies from blended capsules, meshes them and
computes their skin weights in one function; the Golden Line grows its
trees, lofts its train and paints its textures at load; Zero Point
Zero's grime is about 25 formulas.

### 3.2 What the best ones share, ranked by how much of the look it explains

1. **One atmosphere model.** Sky, fog, environment map and far ridges
   read the same colours, so distance turns things the colour of the sky
   behind them. Extinction is per channel, so blue goes first. Haze
   warms toward the sun. Fog starts tens of metres out, so the subject
   keeps its contrast. Read in code in three demos.
2. **A low sun, on purpose.** Golden hour is held longest. The Golden
   Line's sun never rises above 11 degrees and it has code written for
   that angle: a diffuse lift for grazing ground, light through grass
   blades, baked ridge shadows, cascades sized for shadows ten times a
   tree's height.
3. **A filmic tone map and a real grade.** AgX or ACES on linear HDR, a
   small S-curve, cool shadows and warm highlights, a lifted black,
   about 1.6% grain, a dither.
4. **A few hot lights in a dark frame.** Emitters far above white, bloom
   only above a threshold (1.35 to 1.6 in linear light, strength 0.05 to
   0.2). Every frame that looks bad in the set has heavy bloom.
5. **Indirect light that is baked, never a flat ambient.** A probe grid
   with one bounce baked at load (Exponential), Blender lightmaps and
   probe cubes (0p0), occlusion from 64 sky directions (the tank).
6. **Varied surfaces.** Roughness that changes, wear, grime by height,
   puddles. One uniform roughness is the commonest tell of amateur work.
7. **Colour scripted per place.** One hue and one accent per biome.
   Nacre enforces it in its light code.
8. **Dense, varied, lit vegetation.** Several species with their own
   shapes and hues, dark roots and bright tips, wind, trails the player
   cuts, stand-in trees at range.
9. **Reflections that line up.** Room-shaped cube reflections, wet
   streaks, sun glitter on water.
10. **A measured loop.** The Golden Line ran a critic loop against
    downloaded photos. The port scene ran about 20 rounds with a blind
    critic naming the five worst giveaways. The tank renders from the
    reference photo's camera. The impostor work measures outline
    overlap.

Items 1, 2, 3, 4 and 7 are art direction written as numbers. They cost
almost nothing per frame.

### 3.3 Characters and motion in the posts

- **Faces act through continuous blends.** An emotion wheel gives
  weights over about 20 face poses. A smile also lifts the cheeks and
  lower lids. Blinks, a gaze target, breath and small idle habits run
  all the time.
- **Walks from four poses.** The cycle's phase comes from distance
  travelled, as if a wheel rolled under the hips, so feet cannot slide
  at any speed. Two mirrored poses per gait, eased, blended by speed.
- **Hands meet props.** BUNKER's character grips the valve he turns.
- **Characters are the weak point of every all-code world** in the set.
  The good-looking worlds keep people small, far or absent.

## 4. The seven reference games

Full notes and sources:
[reference/reference-games.md](reference/reference-games.md).

| Game | What makes it read as AAA | Evidence |
|---|---|---|
| Genshin Impact | One style applied to everything | Developer talks |
| Breath of the Wild | Three distance bands, nothing baked | Developer talks |
| Elden Ring | Composed vistas, directed fog | Developer talks |
| The Witcher 3 | Layered vegetation, weather, fog | Talks, shader study |
| Guild Wars 2 | Painterly art in world and UI | Interviews |
| Black Desert | Material contrast, lens effects | One interview |
| Crimson Desert | Traced light, simulated water | Press coverage |

What recurs across them:

1. Fog and sky tuned for looks: colour by sun angle or compass
   direction, bands by distance.
2. Light that moves with time of day from a small parameter set. Breath
   of the Wild cut 200 look parameters to 50.
3. Grading as a blend of colour tables by time and region.
4. Clouds, rain shafts and landmark light shafts as cheap textured
   geometry.
5. A landmark always on the skyline, and layout that controls what is
   seen next.
6. Contrast by brightness before hue, with the destination lit.
7. Weather that reaches everything: wind on grass, cloth and hair, wet
   surfaces.
8. Characters shaded by artist rules: face shadow masks, tinted shadows,
   a light floor on foliage.
9. Readable combat: a tell of at least about 340 ms, a visible end pose,
   telegraphs that fade near the camera.
10. One visual language across HUD, menus and loading screens, with
    information only when needed.

Three findings change what to build:

- **Elden Ring's renderer is ordinary** (a simple tone map, few detail
  levels; the Erdtree's rays are a transparent mesh). Its look is fog
  colour by compass direction, a sky darkened behind the landmark, and
  written layout rules.
- **Breath of the Wild precomputes no lighting** and has 1,440 looks
  from weather, time and grade.
- **Genshin's stated rule** was mature, practical techniques that fit
  the style over flashy ones that fight it.

Only Crimson Desert's look depends on hardware a phone lacks. The rest
is craft that transfers.

## 5. What is missing, by size of gap

For every room. The last column is the part of the manual's second
edition that covers the gap. Covered means the manual says what to build
and how to check it; nothing is fixed until a room is remastered with
it. The last three rows are the causes under the rest (§2.3, §2.4),
which Jake asked to have fixed by name on 2026-12-02.

| Gap | The eight | Cratefall | Manual |
|---|---|---|---|
| A loop that compares to references | missing | has one | §6 |
| Low sun, keys, colour script | partly (Brasscap) | missing | A |
| One atmosphere, depth planes | partly | missing | C |
| Tone map, grade, restrained bloom | partly | has | K |
| Occlusion, contact, bounce light | missing | partly, no bounce | B |
| Surfaces at three scales, wear | missing | has | D |
| Made characters with faces | missing | partly, no faces | F, §5 |
| Terrain and cliff form | missing | missing | E |
| Vegetation variety and light | partly (Nalati) | missing | E |
| Walks with weight, planted feet | missing | partly | G |
| Cloth, hair and tail motion | partly | partly | F |
| Composed camera, no clipping | missing | missing | I |
| Stable image, no shimmer | missing | missing | K |
| Quiet HUD in one language | partly | partly | J |
| Far distance without pop | missing | partly | E |
| One shared render base | missing | partly | §4 |
| three.js's shipped pieces in use | missing | missing | §4.1 |
| Every asset made in code | primitives only | Blender | §5 |
