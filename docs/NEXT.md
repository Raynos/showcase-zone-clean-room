# Next

> **26 December 2026:** the list of what to do next is now the V4 plan,
> [`V4-MASTER-PLAN.md`](V4-MASTER-PLAN.md). It is written and not started: begin with its Phase 0,
> and only when Jake says go. What follows is the older hand-over.

**State:** 2026-12-03. The alignment plan is built and the remaster is
at step 6 of 8. The building session ended here; this is what is left,
in the order I would take it. Written by Claude (claude-fable-5-2).

- Head: `72575f7` plus the commit that adds this file. Release check GO
  (21 checks) and all 24 standard stills re-shot on `72575f7`.
- Proof board: https://claude.ai/artifact/91fo9nRkAjrqqEhY1ZvGHt
- Full account: `ROUND-2.md`. Every experiment and critic round:
  `LOOK.md`. Decisions: `ALIGNMENT-PLAN.md`.

## 1. The owner's steps

Nobody else can do these, and the remaster is not finished without
them.

| # | Step | How |
|---|---|---|
| 1 | Phone check (remaster step 7) | Walk `PHONE-CHECK.md` on a phone |
| 2 | Sign the board (step 8) | Read the board, say yes or what to change |
| 3 | The pass rule | Keep it, change it, or close step 6 as is |
| 4 | Odell's face | Say whether it is his |
| 5 | Fight camera | Say whether it lifts over the hero by default |

- **1.** Nothing was run on a real phone. Frame rate is unmeasured.
  The test server is `npx vite --config vite.test.config.ts` (port
  5174, no hot reload); open it from the phone with `?q=medium`.
- **3.** The rule is two rounds in a row with nothing from the hunt
  list. Thirty-eight rounds ran; the best named one item and the
  eighteen since named between two and four. Each round found real faults
  and the room is better for them, but a critic asked for its five
  worst frames always has five. My view: close step 6 on the board and
  the phone, not on the count. That is the owner's call.
- **4.** Experiments 106 to 108 changed every resident's face and the
  fight after the last critic round. No critic has seen them.
- **5.** The lift exists and is off until a player asks for it. It
  changes how every fight feels.

## 2. Graphics work still open

Ranked by how often a critic named it. Each is a form or asset change;
pose and colour changes on these frames have been tried.

| # | Frame | Fault | Named |
|---|---|---|---|
| 1 | Odell close-up | Lids do not wrap the eye; no gaze | Every round |
| 2 | Odell close-up | Smile does not reach cheeks, lower lids | Round 38 |
| 3 | Slagworks floor | Cliff streaks, no small fracture | Round 38 |
| 4 | Proving Yard, night | Near cliff as crisp as the far ridge | 37, 38 |
| 5 | Storm beacon | Rain streaks all one width | Round 36 |
| 6 | Vault, combat room | Floor: fine even grain, then slab seams | Round 35 |

- **1.** The lids are shells on a sphere (`art/people/head.py`,
  `lid_grid` and `lid_edge`); the fitted head's own lid loops are
  weighted in `art/people/anatomy.py`. A lid with thickness that
  follows the ball, and an eye that turns a few degrees toward the
  hero, is the change. Rebuild with
  `blender -b --factory-startup -P art/build.py -- folk` (about 46 s).
- **2.** The greeting's cheek and lid values are in
  `src/entities/humanoid/rig.ts`. Re-judge them first: until
  experiment 106 the shader's cheek, lip and socket regions sat 2 cm
  too high, so every earlier judgment of this pose was made on a face
  shaded in the wrong places.
- **3.** Fallen rock under the beds was tried and did not show at
  60 m: wall-coloured stones on a wall-coloured slope (experiment
  100). A second, smaller scale in the cliff's own surface is untried.
- **4 to 6.** Not started.

After any change to a face, shoot every resident, not Odell alone:

```bash
tools/critic/shoot.sh tmp/residents $(for i in $(seq 0 37); do
  echo "$((400 + i))-resident-$i"; done)
```

## 3. Left on purpose

Named by critics in nearly every round, and not faults of the room.

- **The bowl camera** (frame 11 of the critic's twelve). My own probe
  camera, stood against the bowl's outer bank. Moving it would be
  fitting the camera to the critic.
- **The signpost in the Plumb Heights view.** It is the standard
  still's camera; the post is where the path forks.
- **The size of the fight's warning ring.** It is the leap's true
  reach. The robot winding up now glows the ring's red (experiment
  108), which answers "easier to find than its source" another way.

## 4. Plan decisions marked Partial

- **D9, rework the shared cast head.** Hats, brows, lids at rest, the
  smile and the shading are done. The face's own forms and the flat
  shoulders are not reworked. Item 1 above is the rest of it.
- **D10, reshape the rock and hills round the edge.** Outcrops, wall
  stone and ledges out of reach are built. Ledges on the rim that
  catch light are not.

## 5. Built but not checked

- Frame rate and thumb reach on a real phone.
- A person's run of either dungeon, the High Workings or the Drowned
  Locks. Neither has been played through by a person.
- Whether 20 waves in one Long Shift can be reached in play.
- Residents were looked at as a sheet of 38 thumbnails
  (`media/remaster/every-resident.jpg`), not one by one at full size.

## 6. Running another critic round

The kit is in `tools/critic/`. With the test server up:

```bash
tools/critic/round.sh tmp/round-39
```

It shoots the twelve cameras, builds the two sheets and writes a fresh
critic's answer to `critic.txt` (the `codex` CLI, read-only, given only
the sheets and `prompt.txt`). `NO_CRITIC=1` stops after the sheets;
that path was run on `72575f7`. The critic call itself is the one used
for all thirty-eight rounds but has not been run from this script.

Record a round in `LOOK.md` under step 6 and update the counts in
`ROUND-2.md`. Do not edit source while a shoot is running: the server
has no hot reload and a reload picks up half an edit. Before pushing a
code change, run `tools/release-check.sh --tiers medium,high` on a
clean copy of the commit.
