# Remaster: Cratefall

A graphics remaster takes this room to the maximum look and feel. The
method is `docs/REMASTER-MANUAL.md`; the `remaster-room` skill is the
way in. It starts when Jake says to remaster this room, not before.
The audit and the research notes behind the manual are in `docs/` and
`docs/reference/`.

## Keep

The textured town, the wet nights and the hero's presence. Cratefall is
the best-looking of the nine rooms and its quality is the bar for the
other eight; its art direction is its own.

## What reads as prototype

Graphics scored 7.7 of 10 at `5b8326f`, the highest of the nine; the
room has moved on since. The audit's read: noon light and faceted
cliffs. The weakest groups of the manual's §7 are **A** (direction),
**C** (atmosphere, sky, weather), **E** (form, terrain, distance),
**G** (motion) and **I** (camera and lens).

## Where the picture is made today

- `src/gfx/`: `renderer.ts`, `lighting.ts`, `material.ts`, `surface.ts`,
  `sky.ts` and the rest, on three's standard material. No other room
  builds on it, and the manual names this folder as the nearest worked
  example of its shared render base (§4.4).
- 37 hand-written `ShaderMaterial` uses in 19 files remain, on three's
  `WebGLRenderer`, three 0.187. Stage 0 (manual §4) moves the room to
  the newer renderer and node materials.
- `art/`: a scripted Blender pipeline makes the hero, the people and
  the props. The remaster rebuilds them in the room's own code (§5);
  it is done only when the build loads no model file.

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

## First steps

Manual §6, steps 1 to 4: the baseline, the ten declared lines, the
references, the cameras. Then stage 0.
