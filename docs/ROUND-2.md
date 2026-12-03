# Cratefall, round two: what was built

**State:** 2026-12-02. The work asked for in `ALIGNMENT-PLAN.md`, row
by row, and the graphics remaster run by `REMASTER-MANUAL.md`. The
plan holds the detail of each row; `LOOK.md` holds each graphics
experiment and whether it paid off. This page is the short account.

Everything here was checked in a desktop browser at phone size
(402 × 874) with synthetic touch. **No real phone was used.**

## The plan, row by row

| Row | What | State | Commits |
|---|---|---|---|
| 1 | Camera rule: ranged weapon is first person | Done | `cc07981`, `c335ffa` |
| 2 | Horse and hoverboard everywhere | Done | `6f97261`, `9c72dee` |
| 3 | Dead-stop colliders | Done | `a1c0178` and three more |
| 4 | Stale state | Done | `76cf015` and five more |
| 5 | Phone HUD budget of seven | Done | `54a9a14`, `c0fd386` |
| 6 | Camera framing | Done | `3681f42`, `9c75be4` |
| 7 | One face style | Done | `25beaea` |
| 8 | Loading screen | Done | `c7fe437` |
| 9 | Skyline | Done | `718cc1a` |
| 10 | Signs | Done | `f88bdb0` |
| 11 | Night in the west | Done | `444dd13`, `0c0e036` |
| 12 | Rooms worth entering | Done | `b0d6750`, `9d3a539` |
| 13 | An ending that lands | Done | `0a38d6b` |
| 14 | Supply drops in reach | Done | `ef1eec2` |
| 15 | Grapple everywhere | Done | `5e68c89` |
| 16 | Two more mini dungeons | Done, both | `de9fe78`, `c75f83b` |

What "partial" leaves open:

- **Row 1** is done by a scripted first-person fight in each band
  (`media/alignment/first-person-bands.jpg`). Not played by hand,
  and right-click aim with a real mouse is not checked.
- **Row 7** is done by its own line: Odell, Voss and Brask side by
  side read as one cast (`media/alignment/one-cast.jpg`). The faces'
  own forms and the shoulders are still plain next to Rook.
- **Row 12** is done; the Weapon Range's and Climb Yard's pads are
  still open ground between their fittings, now with worn tracks.
- **Row 3.** The riding-course gate post did not reproduce in eight
  headings and was left alone.
- **Row 6** is done by its seven cases, with two weak passes: the
  Docks container bank and the gauntlet pillar still give about a
  third of the frame to wall.

Shots, same camera before and after:

| Row | Shot |
|---|---|
| 5 | `media/alignment/hud-budget-portrait.jpg`, `hud-budget-landscape.jpg` |
| 6 | `media/alignment/camera-framing-before.jpg`, `-after.jpg` |
| 7 | `media/remaster/cast-before-after.jpg` |
| 9 | `media/remaster/skyline-before-after.jpg` |
| 10 | `media/remaster/signs-before-after.jpg` |
| 11 | `media/remaster/night-west-before-after.jpg` |
| 12 | `media/remaster/vault-rooms-before-after.jpg` |
| 12 | `media/remaster/park-paint-before-after.jpg` |
| 12 | `media/remaster/yard-paint-before-after.jpg` |
| 13 | `media/alignment/ending-card-402.jpg` |
| 14 | `media/alignment/supply-drop-402.jpg` |

## The remaster, step by step

The manual is an experiment. This is how far its loop got.

| Step | State |
|---|---|
| 1. Baseline | Done: six hero frames at `cc07981`, reads written |
| 2. Declare | Done: the look in ten lines, `LOOK.md` |
| 3. References | The 25 target images in `highland/targets/` |
| 4. Cameras | The 25 golden frames, `tools/golden.sh` |
| 5. Stage 0 | Tried, not adopted |
| 5. Techniques | A hundred and eight experiments: 53 yes, 43 partly, 12 no |
| 6. Blind critic | Thirty-eight rounds run; not passed |
| 7. Fit the phone | Not run: no phone. Desktop cost held |
| 8. Proof | Board published to the owner; not signed |

**Stage 0** (the newer renderer). A measured spike drew the room's
loose meshes on `WebGPURenderer`, then stopped for over 100 seconds
when 30 of the static world's packed chunks were added. The game's 123
shader programs would each need rewriting. A second try on a branch
drew the static world, the terrain and the sky. The owner abandoned
the experiment for this zone on 2026-12-03; `main` never carried it.
Numbers and the tool: `LOOK.md`, `tools/remaster/gpu-spike.js`.

**What paid off**, in the order a player would notice:

1. The first frame of a new game: 22 m west, facing the clock tower in
   the sun (`media/remaster/arrival-target-before-now.jpg`).
2. The far range as real ground in place of painted cards.
3. Every sign in one family of drawn capitals.
4. The western courses told apart by light at midnight.
5. The vault's chambers each their own stone and lamp colour.
6. The loading screen as a frame of the game.
7. The board park's painted lines.

**What did not:** a lower midday sun; more firs on the foothills;
stronger beds on rock faces; cold slag spills on the Slagworks floor.
Each was reverted.

**The blind critic's five**, from twelve current frames: the pale hill
behind the board park has no size; the fight HUD swamps a small robot;
Odell has doll eyes; the physics yard is bare plate at night (now
painted, a partial gain); the combat chamber's sand read as an insert
(fixed). A second round on the same cameras dropped the plate, the
sand and the pale hill, and named Odell's face, faceted cliff over the
lock-up at night, the fight's long target bar, the park's even night
light (fixed) and the Slagworks hill's one-size wrinkles. A third
round, after the rim rock, the heads, the Slagworks floor and the
shorter target bar, dropped the cliff over the lock-up and the bar,
and named the Slagworks mountain's form, Odell's stare, the hero
hiding a small robot in the fight frame, the park's blue night shade
and the vault combat room's symmetry. The open graphics items are
still two: the residents' faces (now the eyes), and the mountains'
lower flanks. Real ledges are now cut above a player's reach; the
flanks below are walkable ground and were left as they are.

**Hero frames against their targets.** Frame 02 (arrival) moved most.
Frame 06 (town at night) is warmer and still bluer and emptier than
its target. Frames 05, 08, 11 and 17 changed only in lettering and
Odell's model. Frame 11 (Plumb Heights) is the furthest from its
target: flat front light, bare foreground, an empty middle distance.

**Cost.** Against the baseline commit, on eight frames in a desktop
browser at phone size: draw calls within three, triangles up 1 to 4
per cent, no new shader program (`LOOK.md`, "Draw cost against the
baseline"). Measured again on `b267ce8` after the night's rounds:
calls within three, triangles up 1 to 4 per cent and 7 in the board
park at night. Frame rate on a phone was not measured.

## Decisions

The owner answered every open question on 2026-12-02. They are listed
in `ALIGNMENT-PLAN.md` under "Decisions" (D1 to D18) and the work they
start is tracked there.
