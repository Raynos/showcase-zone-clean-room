# Remaster: Cratefall

A graphics remaster takes this room to the maximum look and feel, by
`docs/HOW-TO-GRAPHICS-BIBLE.md`: its ten laws first, then each area's
section whole before building in it. A next round starts when Jake
says so, not before. This room has had one remaster already (the night
of 2026-12-02, `0386cf2` to `f565b75`, on `WebGLRenderer`); much of
the bible's proven form and lamp code comes from it. Start from where
it left off, below.

## Keep

The textured town, the wet nights and the hero's presence. Cratefall is
the best-looking of the nine rooms and its quality is the bar for the
other eight; its art direction is its own.

## What reads as prototype

Graphics scored 7.7 of 10 at `5b8326f`, the highest of the nine; the
blind re-review after the remaster scored graphics 7.17 (flat) and the
room 7.02. What it still names: no motion work at all (feet on slopes,
small gestures, a small swing), the image chain untouched (no temporal
AA, no depth of field, constant exposure), eyelids that do not wrap
the eye, night depth (the far ridge as crisp as the near cliff), rain
of one width, the same pale cliffs in every band.

## Where the picture is made today

- `src/gfx/`: `renderer.ts`, `lighting.ts`, `material.ts`, `surface.ts`,
  `sky.ts` and the rest, on three's standard material. No other room
  builds on it.
- 37 hand-written `ShaderMaterial` uses in 19 files remain, on three's
  `WebGLRenderer`, three 0.187. The port was sized at 18 to 22
  sessions and stopped; follow bible §1.8 (fix the data first, name
  the patches, port lighting as a lighting model) or keep building on
  WebGL.
- `art/`: a scripted Blender pipeline makes the hero, the people and
  the props. Port them to code in the order of bible §11.7.

## Numbers to hold

The ceiling is 900k triangles and 280 draws in the worst view, at
60 fps on Jake's iPhone 17 Pro.

## Already in the room

- `docs/LOOK.md` is the look bible and `docs/AAA-PLAN.md` holds Jake's
  settled decisions. The remaster's ten declared lines go at the top of
  `docs/LOOK.md`; bring the two into line, never keep two look docs.
- `tools/media/` shoots `docs/media/`; `CLAUDE.md` says how to look at
  the game and which test server to leave running.

## Jake's picks, 2026-12-02

- Desktop runs three's newer renderer (`WebGPURenderer`); the phone is
  measured and falls back only if it cannot hold 60 fps.
- A bake of the room's own code may ship.
- One licensed font family is the only outside file.

## First five from the bible

1. **Bible §8.4, motion**: two-bone IK foot planting on slopes, spring
   bones for cape and scarf, breathing and weight-shift layers, wind-up
   and follow-through on attacks. The run made no motion commits.
2. **Bible §10.11, depth of field in dialogue**: a half-res gather on
   the depth texture the final pass already binds.
3. **Bible §10.11, temporal AA**: jitter and a neighbourhood clamp;
   the scope view's dithered bench is likely aliasing.
4. **Bible §3.7, night aerial depth**: haze in the moon's colour so
   the far ridge falls back (law 8).
5. **Bible §4.12, a rock detail normal**: a second, 1 to 2 m scale on
   the cliffs, faded by distance; then a tint and strata per band.

## Traps that apply

- Judging motion from stills (bible §11.2): shoot the first-play.
- Painted shade on faces instead of light (bible §7.7, law 3).
- Posing through broken skin weights (bible §7.3).
- A renderer port without fixing the data first (bible §1.7).

## One night, in order

1. Read the bible's §11; record the first-play; write the receipt
   for §8 and §10.
2. Foot IK and idle layers; shoot the first-play again.
3. Dialogue depth of field; shoot golden 05.
4. Night aerial haze; shoot the gate and the Proving Yard at night.
5. Rock detail normal; shoot the cliffs at noon.
6. A blind critic round with the first-play sheets; hand over per
   §11.1.
