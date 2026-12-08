# Saves

How Cratefall keeps progress on the device, and why a save can never
stand the hero inside the world again.

## What is saved

| Key                     | What                                   | Kind     |
|-------------------------|----------------------------------------|----------|
| `cratefall.save.v2`     | the character sheet (below)            | progress |
| `cratefall.save.v2.boost` | the same, for `?boost` sessions      | progress |
| `cratefall.living.v2`   | a landed supply drop, 15 minutes max   | progress |
| `cratefall.autotier`    | the auto quality cap                   | pref     |
| `cf.stack.best`         | the loading screen game's best stack   | pref     |

The character sheet (`SaveData`, `src/systems/state.ts`) holds level, XP,
scrip, gear, pack, quests, flags, settings, and where the hero stood:
`pos` (x, y, z), `yaw`, `hour`. It has no mounts, boats or modes; a save
taken in a dungeon keeps the doorstep it was entered from
(`game.capturePos`). Every save also carries:

- `v`: `SAVE_VERSION` (2).
- `world`: the stamp of the world it was saved in.
- `savedAt`: when.

All nine showcase rooms share one origin, so every key is namespaced
`cratefall.` / `cf.` and nothing here touches another room's keys.

## The world stamp

`src/core/world-stamp.ts` hashes every fixed Rapier collider (shape,
size, pose, mesh data; the terrain sheet included) into 16 hex digits.
Nobody bumps it by hand: change the world and the stamp changes by
itself. `game.stampWorld()` takes it once, in `content.startSystems`
right after the escarpments, when the static world is complete and
before anything the save unlocked (doors, chests, gates, crates) adds
colliders. It is the same across reloads, quality tiers and a new or a
finished save.

## Loading

1. Before anything reads a save, `nukeLegacySaves()` removes the keys
   older builds wrote: `cratefall.save.v1`, `cratefall.save.v1.boost`,
   `cratefall.living.v1`. Preferences stay. Everybody starts clean once.
2. `parseSave()`: a save of another `v` (or garbage) is dropped and its
   key removed, never half-loaded. Every field is checked: numbers
   finite and clamped, unknown items, weapons, quests, perks and traits
   dropped, enums fixed.
3. Placing the hero (`placeSaved`, `src/systems/saveguard.ts`):
   - another world's stamp (or none): progress loads, the position does
     not; the hero starts at the field respawn the world picks for
     where they stood (nearest lit post or opened gate, else town);
   - the same stamp: the saved spot, if it is open ground; else the
     nearest open ground (rings out to 10 m); else the respawn.

Open ground (`OpenGround.check`): finite, inside the zone, not under the
terrain, the hero's capsule clear of every fixed solid, not inside a
closed mesh (Rapier sees a trimesh as a surface, so a hero wholly inside
a rock touches nothing: crossings are counted instead), and walkable
ground within 1.5 m under the feet. The zone has no swimming: the lake
bed is ground.

`save()` never records a spot that is not open ground: the last safe
spot instead, else the last spot written.

## The rule

- Change the world: the stamp changes by itself. Nothing to do.
- Change what a save holds (rename, remove, retype a field): bump
  `SAVE_VERSION` and migrate the old version in `State.load`, or let it
  drop. Never half-load.
- Every place the game puts the hero (`src/world/spots.ts`: arrival,
  town, gate respawns, signal posts, the gauntlet's checkpoint) must be
  open ground. The suite checks them on the terrain; the game checks
  them on the whole built world at boot and warns, which fails
  `tools/release-check.sh`.

## Unstuck

`StuckWatch` runs every frame the player has the hero (not dead,
travelling, in a cutscene or a climb/grapple/ride mode):

| Stuck state                              | Way out                     |
|------------------------------------------|-----------------------------|
| NaN position or velocity                 | respawn, at once            |
| outside the zone                         | last safe spot, else respawn|
| under the terrain, not standing, 0.5 s   | last safe spot, else respawn|
| buried in a solid or a closed mesh, 0.5 s| nearest open ground         |
| off the ground or sliding, not moving,   | nearest open ground, a step |
| not on open ground, 0.6 s (crease, notch)| away at least               |

The last safe spot is taken only standing on open ground on the surface.
Combat respawns and Return to Brasswick land on open ground too.

The player's own escape: Settings, Game, Stuck or lost, **Unstuck**:
the nearest open ground a step away; pressed again within 10 s (or with
nothing near), the dungeon's checkpoint or the field respawn. Return to
Brasswick stays beside it.

## The audit (2026-12-08)

The save was `cratefall.save.v1` (v 1) from the first shipped pin
(3afcd88) to 0da5f8c, schema unchanged, a raw `pos` restored with only a
NaN/bounds/under-ground check. The world changed a lot between pins:
12,292 walkable spots of the 3afcd88 world tested in the 0da5f8c world
gave 311 buried in a solid, 105 with no ground, 98 on steep ground; in
a sample of 20 buried ones the hero could not move at all from 3. From
the last world-changing pin (298fc23): 41 buried. The same test of the
current world against itself after a reload: 0. The gate g23 respawn
stood on a 52 degree bank (now 6 m back, on the apron).
