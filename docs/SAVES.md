# Saves

How Cratefall keeps progress on the device, and why a save can never
stand the hero inside the world again.

## What is saved

| Key                     | What                                   | Kind     |
|-------------------------|----------------------------------------|----------|
| `cratefall.save.v3`     | current character sheet                | progress |
| `cratefall.save.v3.boost` | separate character for `?boost` sessions | progress |
| `cratefall.save.v2` and `.v2.boost` | retained import sources | read only |
| `cratefall.living.v2`   | a landed supply drop, 15 minutes max   | progress |
| `cratefall.autotier`    | the auto quality cap                   | pref     |
| `cf.stack.best`         | the loading screen game's best stack   | pref     |

The character sheet (`SaveData`, `src/systems/state.ts`) holds level, XP,
scrip, gear, pack, quests, flags, settings, and where the hero stood:
`pos` (x, y, z), `yaw`, `hour`. It has no mounts, boats or modes; a save
taken in a dungeon keeps the doorstep it was entered from
(`game.capturePos`). Every save also carries:

- `v` carries `SAVE_VERSION` (3).
- `world`: the stamp of the world it was saved in.
- `savedAt`: when.

All nine showcase rooms share one origin, so every key is namespaced
`cratefall.` / `cf.` and nothing here touches another room's keys.

## The world stamp

`src/core/world-stamp.ts` hashes every fixed Rapier collider (shape,
size, pose, mesh data; the terrain sheet included) into 16 hex digits.
Nobody bumps it by hand: change the world and the stamp changes by
itself. `game.stampWorld()` takes it once, in `content.startSystems`
once every world module has started (so the solids the systems build,
the hover-park obstacles, conveyors, chests and the weighbridge, are
in it) and before the living zone restores a landed drop.

Left out (`game.worldStampNow`): colliders that come and go with
progress or time, marked with `physics.toggle` (band gates, dungeon
and gauntlet doors, the locks' gate leaves, the transfer lifts, the
crate bay, the smashable crate, landed supply drops), and every
collider on a mover's body (platforms, bridges, see-saws). So it is the
same across reloads, quality tiers and a new or a finished save
(`tests/built-world.test.ts` builds both). A new collider that opens,
closes or appears with progress must be `physics.toggle`d, or the
stamp moves with progress: that test fails.

## Loading

Continue previews the first occupied slot. Normal play checks v3 then v2.
Boosted play checks v3.boost, v2.boost, v3 and v2 in that order. The first
load copies a valid fallback into the selected v3 slot, preserving the
source bytes. A v2 tab still open can write to its own slot on pagehide
without rolling back the v3 character. Early schema 3 sheets stored under
the old key also import directly. A boosted session writes only its own slot.

New game writes the marker `fresh` to the selected slot. That stops the
search, including after a reload. Deleting the slot instead would bring
back a previous character. The old sheet stays available for recovery.
To recover it manually, first back up both slots, close the game and copy
the matching old sheet into the matching current slot. The next load reads
its schema. Keep normal and boosted backups separate.

1. Before anything reads a save, `nukeLegacySaves()` removes the keys
   older builds wrote: `cratefall.save.v1`, `cratefall.save.v1.boost`,
   `cratefall.living.v1`. Preferences and both v2 character sheets stay.
2. A save with a newer `v` (an older cached build on the shared origin
   meeting what a newer build wrote) is left alone: not loaded, not
   removed, not offered by Continue, never written over, and New game
   does not wipe it (`State.newer`). This session plays fresh.
3. `parseSave()` imports schema 2 through the
   [Last Shift quest table](v4/STORY-SAVES.md) and reads schema 3 directly.
   Unreadable current sheets are removed. Import sources are left alone.
   The parser checks character data, with numbers
   finite and clamped, unknown items, weapons, quests, perks and traits
   dropped, enums fixed.
4. Placing the hero (`placeSaved`, `src/systems/saveguard.ts`):
   - another world's stamp (or none): progress loads, the position does
     not; the hero starts at the field respawn the world picks for
     where they stood (nearest lit post or opened gate, else town);
   - the same stamp: the saved spot, if it is open ground; else the
     nearest open ground (rings out to 10 m); else the respawn.

Open ground (`OpenGround.check`), the one check every spot goes
through: finite, inside the zone, feet no more than 0.3 m under the
terrain, the hero's capsule clear of every fixed solid, not inside a
closed mesh (Rapier sees a trimesh as a surface, so a hero wholly
inside a rock touches nothing: crossings are counted instead), the
feet ball clear (0.2 m, 0.25 m over the feet, inside the capsule by
5 cm: touching, the feet are sunk in a step or a slab though the chest
is clear), and walkable ground within 1.5 m under the feet. The zone
has no swimming: the lake bed is ground. The terrain is a trimesh that
`terrain.h` matches exactly, so the 0.3 m holds; no surface floor lies
0.3-2 m under it (swept in the built world).

`save()` never records a spot that is not open ground, nor one the
hero is pushed going nowhere on (`StuckWatch.suspect`): the last safe
spot instead, else the last spot written.

Quest hand-ins and contract payouts defer nested saves until the whole
reward has been applied, including any level-up, trophy and story effects.
A failed storage write keeps the character dirty for the next autosave.
If storage stays unavailable, progress survives only in memory.

## The rule

- Change the world: the stamp changes by itself. Nothing to do.
- Change what a save holds (rename, remove, retype a field): bump
  `SAVE_VERSION` and migrate the old version in `State.load`, or let it
  drop. Never half-load.
- Every teleport goes through open ground. `Player.teleport` settles
  (`game.settle`): a spot in a solid, with the feet sunk, inside a
  closed mesh or under the land moves to the nearest open ground within
  6 m it can reach. A move mode's end (dismount, step off the board,
  the bench, a climb's top) settles the same way. Only
  `Player.placeUnchecked` (tests, tools) skips it.
- Every place the game puts the hero (`src/world/spots.ts`: arrival,
  town, gate respawns, signal posts, the gauntlet's checkpoint; the
  dungeons' arrivals, checkpoints and ways out) must be open ground at
  the height it is put there. `tests/built-world.test.ts` checks them in
  the world the browser builds (every module's build and start, the
  shipped models), drives every dungeon in and out, every climb to its
  top, the bench, the horse's dismount and Unstuck from the saddle. The
  game also checks the designed spots at boot and warns, which fails
  `tools/release-check.sh`.
- A collider that a quest, a fight or the clock opens, closes or adds:
  `physics.toggle` it (see the stamp).

## Unstuck

`StuckWatch` runs every frame the player has the hero (not dead,
travelling, in a cutscene or a climb/grapple/ride mode):

| Stuck state                              | Way out                     |
|------------------------------------------|-----------------------------|
| NaN position or velocity                 | respawn, at once            |
| outside the zone                         | last safe spot, else respawn|
| under the terrain, not standing, 0.5 s   | last safe spot, else respawn|
| buried in a solid, a closed mesh or 0.3 m| nearest open ground         |
| under the terrain, 0.5 s                 |                             |
| feet sunk and going nowhere, 0.5 s       | nearest open ground         |
| off the ground or sliding, not moving,   | nearest open ground, a step |
| not on open ground, 0.6 s (crease, notch)| away at least               |
| pushed going nowhere 1.5 s, and a trap   | nearest open ground, a step |
| (see below)                              | away at least               |

The no-progress watch (`src/systems/unstuck.ts`, the same file in every
clean room) looks at no geometry: it frees a trap no test sees (a cage
of posts, a mesh with a hole). A wall stops a hero too, so going nowhere
is not enough: dead pushes at least 135 degrees apart, a jump that does
not rise, or the feet in a solid. A hero pushing into a wall, a fence or
a corner has dead pushes 90 degrees apart at most and is never moved
(`tests/no-progress.test.ts`: 10 s each, with the game's controller).

Nearest open ground is open ground the hero can get to: lines at the
knees and the chest from the hero to it, clear of every fixed solid but
the ones the hero stands in (`OpenGround.reach`). A rescue never crosses
a closed gate, a wall or a door, and never lands in a shell. None in
reach: the last safe spot; none: the respawn.

The last safe spot is open ground on the surface the hero stood on and
then walked 0.5 m off (a trap no test sees is never walked off, so never
kept), never taken while going nowhere, cleared by every teleport.
Combat respawns and Return to Brasswick land on open ground too.

The player's own escape: Settings, Game, Stuck or lost, **Unstuck**:
off any mount, then the nearest open ground in reach a step away;
pressed again within 10 s (or with nothing near), the dungeon's
checkpoint or the field respawn. Return to Brasswick stays beside it.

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

## Round two (2026-12-08)

An adversarial review of the first round found four holes here; each is
fixed and held by a test:

- Solids built after the stamp (hover-park obstacles, conveyors,
  chests, the weighbridge): the stamp moved to after the systems start,
  toggled colliders left out. `built-world.test.ts`: the boot stamp is
  the whole fixed world, a chest built at start moves it, a finished
  save stamps like a new one.
- Dungeon checkpoints and the dismount, bench and climb-top teleports
  were unchecked: every teleport settles, and each is driven in the
  built world. The shortcut gate's respawn stood on a 44 degree bank
  (the feet sank 0.1 m): 5 m back now, on level ground.
- Rescues could cross a closed gate: of 6,039 blocked spots within 6 m
  of a gate or a door, 72 rescues crossed a closed one (83 any solid);
  with the reach test, 0 (0).
- Tests built bare terrain only: `tests/built-world.ts` builds the
  browser's world headless (Vite's SSR loader, the shipped GLBs decoded
  in-process), about 7 s.
