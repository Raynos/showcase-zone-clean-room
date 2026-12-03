# Renderer port: the world on WebGPURenderer

A second render path, on the branch `renderer-webgpu`. Add `?gpu` to
the URL (`?dev&gpu`, `?dev&gpu&q=medium`) and three's `WebGPURenderer`
draws the frame instead of the game's `WebGLRenderer`. Without `?gpu`
nothing changes: the default path is the one the game always had.

Everything below was seen in desktop Chrome on an Apple Metal GPU, not
on a phone. Frames called "phone size" are the phone's viewport
(402 × 874 at scale 2, `?q=medium`) in that desktop browser.

## Where it stands

**First true frame: reached.** The static world (the packed chunk
meshes and every loose mesh that wears the world material, 836 meshes)
draws on the WebGPU backend from the game's own camera with the same
texture-array albedo, vertex colour, emission and window response, sun
and hemisphere light, sun shadow and height fog.

![Town square, desktop](media/remaster/renderer-port-1-town-desktop.jpg)

![Town square, phone size](media/remaster/renderer-port-1-town-phone.jpg)

Both frames: the arrival street, noon, clear weather, the same camera.
The left frame is the game's own renderer with everything the new path
does not draw yet hidden (characters, grass, effects) and its bloom,
occlusion and god rays off. Its sky and terrain still show where the new
path has only the fog colour; those are the next two pieces below.

**Terrain: drawn.** The ground's 25 slabs draw with their own material
in nodes (`gfx/gpu/terrain.ts`), and pick their fine or coarse triangles
and their shadow casters as they do on WebGL.

![Ridge over the Crate Fields, desktop](media/remaster/renderer-port-2-terrain-desktop.jpg)

The ridge east of the town at noon, looking over the Crate Fields:
terrain and static world on both sides, grass and characters hidden on
the left. The grass field, the slag ground, the road and the far rock
read the same. The near crag differs: on the left it carries moss and
weathering from the surface detail and darker faces from the baked
occlusion, neither of which the new path has yet.

**Sky: drawn.** The dome and the cumulus cards draw in nodes
(`gfx/gpu/sky.ts`), from the WebGL sky's own uniforms each frame, and
the sky is taken into a small light probe (64 px, sun at a quarter, as
the default path does) that lights the world and the ground.

![Evening by the gate, desktop](media/remaster/renderer-port-3-sky-desktop.jpg)

![Evening by the gate, phone size](media/remaster/renderer-port-3-sky-phone.jpg)

Half past five, clear weather, looking up past the gantry at the town
gate: sky, clouds, far ranges, terrain and static world on both sides.
The clouds, their lit and shaded sides, the gradient and the painted
ranges match. The WebGL sky is warmer and more lilac low down; the
streaks of light on the ground on the left are the lamp bake, which the
new path does not have. The drone is in different places because it
flies.

## Why the spike stalled

`tools/remaster/gpu-spike.js` drew the loose meshes but stopped for over
100 seconds once 30 or more chunk meshes were added. Two separate
faults, both measured:

1. **The spike handed WebGPU empty buffers.** `world/chunks.ts` lets go
   of every chunk's CPU arrays as soon as WebGL has uploaded them
   (`onUpload` swaps each array for `new Uint8Array(0)`). The spike
   copied meshes out of the running game, after that upload, so all 538
   chunk geometries had zero-length positions, attributes and indices
   while their draw ranges still asked for thousands of indices.
   Measured: with 5 such chunks the spike returned in 2 s; with 30 the
   page stopped answering, a CPU profile showed 26 s of 27 in native
   code with WebGPU uncaptured errors, and nothing more ran. The same
   30 empty chunks with the game's WebGL drawing switched off stalled
   the same way. With the arrays kept (below), the spike took all 460
   meshes it copies through in 3 s without a stall.
2. **Integer and float positions shared one shader.** Most chunks store
   position as three shorts on a millimetre grid; leaves, interiors and
   buffers too wide for the grid stay in float. Three's WebGPU path keys
   a program by attribute names and sizes, not types, so a shader built
   for integer positions was reused for float ones. Measured with the
   arrays kept: every frame failed pipeline validation ("Attribute base
   type Float … does not match the shader's base type Sint") and its
   whole command buffer was thrown away, so nothing drew, without a
   stall.

The fixes, in the port:

- `?gpu` keeps the chunk arrays (`KEEP_CPU` in `world/chunks.ts`). The
  newer renderer never reports an upload and reads each array's type
  again whenever it builds a pipeline, so the arrays cannot go. The
  path then marks the chunks uploaded itself after its first frame,
  which the chunk LOD needs. Cost: the CPU copies stay, about the
  static world's 138 MB of vertex and index data, and three widens the
  short positions to 32-bit integers on upload.
- One GPU material per world material and position type, with the type
  in its program key (`gfx/gpu/world.ts`).

Not the cause, checked on the way: the normalised byte formats
(`snorm8x4`, `unorm8x4`) work as they are, the attribute count and
stride are fine, sampling the texture arrays by a per-vertex layer
works, and the shadow pass draws the chunks with their own caster cut
(`onBeforeShadow` is honoured).

## What draws now

| Piece | File | State |
|---|---|---|
| Static world chunks | `gfx/gpu/index.ts` | drawn, LOD shared |
| Loose world meshes | `gfx/gpu/index.ts` | drawn |
| World material | `gfx/gpu/world.ts` | nodes, see below |
| Sun and hemisphere | `gfx/gpu/index.ts` | from the game |
| Sun shadow | `gfx/gpu/index.ts` | one map, 120 m |
| Height fog | `gfx/gpu/fog.ts` | the yard's fog |
| Terrain | `gfx/gpu/terrain.ts` | nodes, see below |
| Sky and clouds | `gfx/gpu/sky.ts` | nodes, see below |
| Light probe | `gfx/gpu/index.ts` | sky, 64 px |
| Grade | `gfx/gpu/grade.ts` | tone map and grade |

- The path is a second scene of stand-ins: each shares its source
  mesh's geometry (and so the draw range the chunk LOD sets each frame),
  its culling box and its shadow caster cut, and copies its matrix and
  visibility every frame. The game runs unchanged and only its draw
  call is swapped (`src/game.ts`, three small edits).
- The world material in nodes: albedo and normal from the arrays by
  layer, vertex colour, emission and the window response, the tone
  drift, edge wear, decals, fallen-leaf drifts, leaf cards with their
  alpha cut and the wind sway. It is written as plain expressions with
  one mask for the cut-outs, so every branch is sampled for every pixel.
- The terrain material in nodes: colour and splat maps; grass, dirt,
  gravel and sand on their own rotated grids with ragged edges between
  them; far re-tiling; biplanar rock with painted beds and the survey
  basin's strata; leaf litter; the Arc Field's fused glass; ground
  stories (wear, oil, scorch, tyre ruts with tread); and the normal
  built from all of them, faceted on near rock. Its branches are
  weights: each effect is applied scaled by how much of it there is.
  The tyre-track map is three bytes a texel, which WebGPU has no format
  for, so the path keeps an RGBA copy of it.
- The sky in nodes: gradient, sun, halo, stars, moon, aurora, cirrus,
  the overcast and storm deck with sheet lightning, the painted far
  ranges and the haze, and the cumulus cards lit from their
  six-direction atlas. Both draw at the far plane from the camera's
  turn alone. The shader's gated parts are all computed and kept or
  dropped with `select`. The probe is taken again when the hour moves
  by a fifth of an hour or the cloud cover changes, as on WebGL.
- The grade: exposure, the brightest-channel tone map, vibrance,
  saturation, contrast, tints, vignette, display encode and the toe.

## Numbers

Desktop Chrome, Apple Metal, the arrival street at noon, the frames
above. "Processor" is the median processor time of the render call over
120 frames (90th percentile in brackets). Both paths ran at the
display's 60 Hz, so frame time is not a measure of either; the graphics
processor's time was not measured. Draws and triangles include the
shadow passes and the full-screen passes.

| Desktop, 1440 × 900 | Processor | Draws | Triangles |
|---|---|---|---|
| WebGL, world only | 2.2 (2.6) ms | 204 | 844 k |
| WebGPU, no shadow | 0.9 (1.0) ms | 93 | 490 k |
| WebGPU, shadow | 2.0 (2.8) ms | 172 | 753 k |

| Ridge, 1440 × 900 | Processor | Draws | Triangles |
|---|---|---|---|
| WebGL, world and ground | 3.1 (3.6) ms | 215 | 784 k |
| WebGPU, world and ground | 2.4 (3.1) ms | 197 | 766 k |

| Phone size, `q=medium` | Processor | Draws | Triangles |
|---|---|---|---|
| WebGL, world only | 2.4 (3.5) ms | 128 | 727 k |
| WebGPU, shadow | 1.4 (2.2) ms | 138 | 706 k |

| Gate, evening | Processor | Draws | Triangles |
|---|---|---|---|
| WebGL, desktop | 5.8 (6.8) ms | 259 | 1,284 k |
| WebGPU, desktop | 5.6 (6.8) ms | 445 | 1,283 k |
| WebGL, phone size | 4.0 (4.3) ms | 214 | 1,062 k |
| WebGPU, phone size | 4.0 (5.0) ms | 400 | 1,126 k |

- The gate frames have world, terrain, sky and clouds on both paths.
  The new path's extra draws there are its one wide shadow map, which
  takes more casters than WebGL's fitted cascades, and the shadow
  pass's own per-chunk draws. On the desktop WebGL frame the game's
  own resolution scaler had dropped to 0.95.

- First frame on the new path: 81 ms desktop (112 ms with the
  terrain, 219 ms with terrain and sky at the gate), 97 ms phone size
  (170 ms at the gate): the processor time of the first render call,
  with every pipeline and the first light probe built in it. The WebGL
  path compiles its programs at boot; its first frame was not measured
  on the same terms.
- WebGL draws two shadow cascades fitted to the view; the new path one
  120 m map, so its shadow counts are not like for like.

## What does not match yet

- Sky: the evening sky is cooler and bluer low down than on WebGL,
  which is warmer and more lilac there; the cause was not found. The
  light probe is taken from the dome only, without the clouds, as on
  WebGL. Indoors, the probe and the sky are not checked.
- Surface detail (`gfx/surface.ts`): ground stories, weathering, moss
  on the tracks, rivets, patina. The moss on the wooden track is the
  plainest gap in the frames above.
- Everything `gfx/lighting.ts` patches into three's lighting: the baked
  lamp light, cloud shadows, baked foot and eave occlusion and the
  ground contact map, the warm shadow edge, wet sheen and puddles,
  lamp streaks, the two hero lights and the flash lights.
- Shadows: one map following the view, where WebGL fits two cascades
  and redraws the far one every other frame. Softness and reach differ.
- Anti-aliasing: four samples on every tier (WebGPU has no two-sample
  mode); `q=medium` uses two on WebGL.
- Post: bloom, screen-space occlusion, god rays, sharpening, dither,
  hurt, flash and fade are not ported.
- The near-lens dissolve, the hole crowns open round the hero, and the
  hit flash on world meshes.
- Terrain: the scanned cliff exposures (`world/escarpment.ts`), which
  wear their own copy of the ground material, are not drawn; the
  ground contact map and the wet-soil sheen come with the lighting.
- Not drawn at all: grass, water, characters, effects.

## The rest of the port, estimated

Estimates, in working sessions of the kind that produced this frame,
not measurements. They assume the WebGPU backend and the approach above
(stand-ins and node materials, the game logic untouched).

| Piece | Sessions | What it is |
|---|---|---|
| Terrain | done | (one session) |
| Sky | done | (one session) |
| Grass | 2 | instanced blades, wind |
| Water | 1–2 | lake, vertex-animated |
| Characters | 3–4 | skinned, rim, models |
| Effects | 3–4 | particles, ribbons |
| Lamp bake | 3 | the lighting patch |
| Post effects | 2 | bloom, AO, rays |
| Surface detail | 1 | `gfx/surface.ts` |
| Cascades | 1 | `CSMShadowNode` |
| Interiors | 1 | rooms, mirror floor |
| On a phone | 1–2 | measure, then tune |

- Characters include the 37 hand-written materials beyond the world
  material; effects are `gfx/fx.ts` and `gfx/vfx/`, about 3,200 lines.
- The lamp bake is the largest single shader: about 600 lines of
  patched lighting reading six top-down maps.
- In all, about 18 to 22 more sessions before the `?gpu` path draws
  what the default path draws, and only then can the phone answer
  whether it should be the default.

## Running it

- `?dev&gpu` (desktop), `?dev&gpu&q=medium` (phone tier). The HUD and
  input are the game's own; the new canvas sits over the WebGL one and
  takes no input.
- `window.game.gpu.stats`: first-frame time, processor time of the last
  render call, number of stand-ins. `game.gpu.renderer.info.render`:
  draws and triangles of the last frame.
