# Cratefall alignment plan

Bring the game in line with its brief (`../README.md`) and its zone
description (`../ZONE-DESCRIPTION.md`). The rows come from the brief,
the two zone reviews (`REVIEW-R1.md`, `REVIEW-R2.md`) and the round-two
build brief (`BORROW-R2.md`). No scoring; a row is done when its
done-when line holds in the running game.

**State:** 2026-12-03. Done: rows 1 to 16, each by the builder's
checks; none is checked on a real phone yet (`PHONE-CHECK.md`). The
remaster's stage 0 was tried, not adopted and then abandoned by the
owner (`LOOK.md`). The round is written up in `ROUND-2.md`. The
owner's decisions are below.

## How to work

- Everything on `main`, committed by path, pushed after each commit.
- Non-visual work goes to Opus subagents. One browser session, closed
  after each look.
- Check each row in a real browser from a fresh save, in phone portrait
  (402 × 874) and on desktop, and keep a shot in `docs/media/`.
- Mark each row here as it lands: `done`, `partial` or `skipped`, with
  its commit. At the end write `docs/ROUND-2.md` as `BORROW-R2.md` asks.

## 1. In line with the brief

1. **Camera rule.** A bow, crossbow or rifle in hand puts the game in
   first person. Holstering or taking a melee weapon returns to third
   person. The switch is smooth, and the right-click toggle stays.
   Today first person comes only from the aim button.
   Done when: drawing each ranged weapon goes first person, and swapping
   to a sword returns, in portrait, landscape and desktop.
   **Partial, 2026-12-02.** The view now follows the weapon in hand
   (`src/systems/view.ts`, `ViewSystem.sync`). Checked in the running
   game on a dev save: bow, rifle and crossbow go first person and the
   sword returns to third, at 402 × 874, 874 × 402 and 1440 × 900; on
   the horse it is third person. Choosing "First person" in Settings
   still gives first person everywhere. Holster is built (`c335ffa`):
   an entry in the quick wheel on a phone and the U key on a desktop
   put the weapon away, with empty hands and the view from behind; an
   attack, a swap or the same entry draws again
   (`media/alignment/holster-402.jpg`). A first-person fight was run
   in each of the six bands in a new game, at the band's level with
   one of its robots and a bow, crossbow or rifle: the view stayed
   first person and the shots landed in all six
   (`media/alignment/first-person-bands.jpg`). The fights were driven
   by a script that aims and fires, not played by hand. Not checked:
   right-click aim with a real mouse (`PHONE-CHECK.md`, last table).
2. **Horse and hoverboard everywhere.** Both can be called from a HUD
   button anywhere outdoors, west and east of the wall.
   - Horse: the whistle already works outdoors on both sides once the
     riding lap is done, but the game says "west of the wall". Fix the
     wording and check every band.
   - Hoverboard: today it is fenced into the park and rides the park's
     own height field. It needs a ride mode for open terrain that
     collides with the world, a call button, and a way to earn the
     board. Tricks, rails and scoring stay in the park.
   - No mounted combat on either one: no attacks from the saddle or
     the board. A hit in combat knocks the rider off, as it throws
     the horse's rider today.
   - Neither goes into the Training Vault or the Titan Works.
   Done when: a fresh save earns both, then crosses town, a western
   course and two eastern bands on each without leaving the mount.
   **Done, 2026-12-02** (`6f97261`, `9c72dee`). Finishing a Trick
   Session earns the board; it is called from the quick wheel on the
   phone (no new thumb button) or Z on desktop, and rides open ground
   with its own terrain-following mode. Riding out of the park gate
   keeps you on it. Attacks, skills and dodges do nothing on either
   mount, a robot's first hit throws the rider, and both are refused
   in the vault and the Titan Works. Checked from a fresh save at
   402 × 874: town, the Weapon Range, the riding course, band 1 and
   band 4 on each. Not ridden: bands 2, 3, 5 and 6, and landscape.
3. **Dead-stop colliders.** The gauntlet's court II to III pier, the
   riding-course gate post, the Rock's planked steps and the summit
   bridge lip slide the hero.
   Done when: walking the guided line through each never stops him.
   **Done, 2026-12-02** (`a1c0178`, `0ff9afd`, `dadaccd`, `648fa78`).
   Gauntlet: the waypoint between waves 4 and 5 goes through the door
   and two 2.5 m gaps at the wall ends are closed (8 walks from court
   II, none stopped). The Rock's boardwalk is one continuous deck. The
   Climb Yard's bridges hang as one walkway with a threshold board at
   each end (48 crossings clean). Movers Run's exit stair is narrower,
   0.3 m north and funnelled by wing rails (40 walks clean). The riding
   gate post did not reproduce in 8 headings and was left alone.
4. **Stale state.** Clear "GATE SEALED" on the Gatecrasher kill, the
   practice targets after Target Rush, the vault tracker that reports
   the Warden dead early, and the wrong place card on resume.
   Done when: each is replayed from a fresh save and reads right.
   **Done, 2026-12-02** (`76cf015`, `13ca4aa`, `5661012`, `d130cb0`,
   `030a78a`, `4055419`). "GATE SEALED" clears on the kill. A selected
   range dummy lets go at 18 m (24 m with a ranged weapon). An open
   single-kill objective reads "0/1". The place card on resume names
   where the hero stands. The hero steps round a speaker he is inside
   of. The title sends a new player to Odell in the square. Replayed
   from checkpoint saves with `?dev`; the place card and title without.
5. **Phone HUD budget.** Seven thumb buttons at most, in every context,
   including mounted and at level 20.
   Done when: a level-20 portrait capture of each context counts seven
   or fewer.
   **Done, 2026-12-02** (`54a9a14`, `c0fd386`). Worst case at level 20
   was 13 (rifle aimed at an interactable); every context now counts
   seven or fewer in portrait and landscape. One context seat above
   jump carries the prompt, dismount, Overdrive, the kit, mount or the
   weapon chip by need; a hold opens the wheel with the rest. Ranged
   skills share one seat (tap skill 1, hold for 2 and 3). Sheets:
   `media/alignment/hud-budget-portrait.jpg`, `hud-budget-landscape.jpg`.
   Counted on a desktop browser at phone size with synthetic touch; a
   real phone is not checked.
6. **Camera framing.** In tight spaces the camera pulls in or swings
   and never fills the frame with wall. Dialogue frames the giver's
   face clear of the hero's weapon. The 15 m Titan is framed whole.
   Done when: the armoury, a Docks container bank, the Rock's bend, a
   gauntlet pillar, Odell, Brask and the Titan each pass in portrait.
   **Done, 2026-12-02.** The camera measures how much of the picture
   is wall and, once the player has not steered for 0.8 s, swings,
   rises or comes in past a post (`src/core/camera.ts`,
   `src/core/camocc.ts`). A giant target is fitted by its width as
   well as its height, so the Titan shows head, arms and feet from
   3.5, 6 and 12 m. In dialogue the hero stands 3.0 m back
   (`src/systems/npcs.ts`). All seven cases pass in portrait
   (`media/alignment/camera-framing-before.jpg`, `-after.jpg`). The
   armoury and the Titan are plain wins. The Docks bank and the
   gauntlet pillar pass with about a third of the frame still wall.
   At the Rock's bend the camera now faces the hero with the town
   behind. Odell and Brask passed before the change: the weapon
   across a face could not be reproduced in twelve approaches. Not
   handled: foliage (it is not in the camera's collision data), and a
   player steering the camera into a wall. Checked in a desktop
   browser at phone size; landscape only for dialogue.

## 2. The look the remaster cost

**Graphics rows follow the remaster manual.** Rows 7 to 12 are
graphics work. Build each one the way `REMASTER-MANUAL.md` says, through
the `remaster-room` skill and this room's `REMASTER.md`, never as a
one-off patch on the old render path. The manual and the skill are an
experiment and nobody has run them yet: each technique may or may not
work. Shoot the same view before and after, write in the row whether
it paid off, and carry on by judgment where a step fails.

7. **One face style.** Every resident is modelled to Rook's grade: no
   photo faces, no head-collar seam, crisp clothing, real hands.
   Done when: Odell, Voss and Brask side by side read as one cast.
   **Partial, 2026-12-02.** Odell was the one resident on his own
   photo-faced model; he now wears the cast model like everyone else,
   so the seam and the second face style are gone
   (`media/remaster/cast-before-after.jpg`).
   **Done, 2026-12-03**, by the builder's judgment and open to the
   owner's: the three close-ups side by side read as one cast
   (`media/alignment/one-cast.jpg`). What looked like the hero
   blocking Brask's close-up was Brask's own pauldron, a dome the
   size of his head; it is now a shallow cop with two lames, and his
   mantle no longer lets the jacket through
   (`media/remaster/brask-before-after.jpg`). Still plain in
   close-up: the shared faces, and shoulders that show their
   facets.
8. **Loading screen.** Replace the painted background with a frame of
   the running game.
   Done when: nothing before the title reads as concept art.
   **Done, 2026-12-02.** The loading screen now shows the town square
   as the game draws it (`public/ui/loading-square*.webp`, landscape
   and portrait); the two painted images are gone from the build.
9. **Skyline.** Real distant forms replace the flat painted card.
   Done when: the skyline shifts with the camera from the town wall.
   **Done, 2026-12-02.** The three painted range cards and their two
   pictures are gone. The alpine wall is now real ground built in code
   (`src/world/vista/ranges.ts`), 215 to 610 m outside the zone, with
   snow, forest and bedded rock, so it shifts against the foothills as
   the camera moves (`media/remaster/skyline-before-after.jpg`). The
   foothills in front of it are still pale and smooth: a remaster item.
10. **Signs.** Words sit on sign objects. No pixel lettering painted on
    walls, in town, at the Rock or in the vault.
    **Done, 2026-12-02.** All 96 signs are set in one family of drawn
    capitals (`src/world/lettering.ts`), through the one helper every
    sign already used. Paid off: `media/remaster/signs-before-after.jpg`.
    The 7 × 7 block icons beside some words are still blocks.
11. **Night in the west.** The courses keep their shapes and colours
    after dark, and the town's warm light carries into the palette.
    Done when: the physics yard and the riding course read as two
    places at midnight.
    2026-12-02, done: each course has its own light after dark
    (`src/world/west/nightlights.ts`). Amber floods on the range, cold
    white on the physics yard, warm white on the climb wall, teal over
    Movers Run, white stadium floods on the hoverboard park, pale blue
    on the grapple course, a ring of low amber lanterns round the
    riding track. Same cameras before and after:
    `media/remaster/night-west-before-after.jpg`. The masts have no
    collider.

## 3. What is thin

12. **Rooms worth entering.** Each of the four vault rooms has its own
    shape and dressing. The Titan lift, the Slagworks floor, the
    hoverboard park and the course backs are dressed toward the town's
    density.
    **Done, 2026-12-02.** The vault's chambers no longer repeat:
    the logic chamber is cold slate under a blue-white lamp ring with
    each plate's colour hung beside it, the combat chamber is red
    brick under ember lamps with a sand ring, bales and sandbags, the
    ascent is a green-lit cast shaft with hoist chains and stores
    (`src/world/vault.ts`, `media/remaster/vault-rooms-before-after.jpg`).
    The rooms keep their plans; nothing added has a collider on the
    fight floor. The hoverboard park's slab now carries its club's
    paint: a dashed jump line and rail line with chevrons, hatched
    boxes at the turn-around walls, each line's name stencilled where a
    rider drops in (`src/world/west/park-paint.ts`,
    `media/remaster/park-paint-before-after.jpg`). The Physics Yard's
    plate carries a bay per heavy crate, a lane to each crate plate, a
    metre ruler and survey crosses (`src/world/west/yard-paint.ts`,
    `media/remaster/yard-paint-before-after.jpg`). Cold slag spills on
    the Slagworks floor were tried twice and did not show; reverted.
    A second approach then closed the three open places (`LOOK.md`
    experiment 18): the Slagworks floor in the ground material (pale
    ash, clinker drifts, cinder haul roads), the Titan lift's landing
    with a bench, notices, steam lines and a painted threshold
    (`src/world/titan-landing.ts`), and stores along the backs of the
    Weapon Range, Climb Yard and Grapple Course
    (`src/world/west/yard-backs.ts`). Still thin: the Weapon Range's
    and Climb Yard's pads are wide plain sand between their fittings.
13. **An ending that lands.** Handing in Cratefall plays a zone-complete
    card with fanfare and the run's numbers, with Rook standing clear
    of Brask.
    **Done, 2026-12-02** (`0a38d6b`, `030a78a`). Collecting Cratefall
    plays a full-screen zone-complete card: the victory sting and
    music, and eight numbers read from the save. It shows once and can
    be replayed from the Tally Book. Talking to anyone now stands the
    hero 2.3 m clear, and a closing shot shows Rook and Brask apart.
    Checked on a staged end-of-quest save at 402 × 874, 874 × 402 and
    1440 × 900 (`media/alignment/ending-card-402.jpg`). Not checked: a
    hand-in at the end of a real full run, and how it sounds.
14. **Supply drops in reach.** A drop lands in the band the player is
    in, so a fresh player reaches the first one.
    **Done, 2026-12-02** (`ef1eec2`). A drop lands 40 to 90 m from the
    player in the band they stand in, on open ground, and the first
    comes within about 15 s of entering the bands at level 2. From a
    fresh save: announced 49 s after level 2, landed 56 m away, opened
    and paid out (`media/alignment/supply-drop-402.jpg`). In the Arc
    Field some land closer, 5 to 31 m, for lack of open ground.

## 4. Bigger builds, the owner's pick

Each is a large build. None starts without a yes.

15. **A grapple that works everywhere.** Hook points across the zone
    and in fights: it moves the hero and pulls an enemy.
    **Done, 2026-12-02** (`5e68c89`). Finishing the Grapple Course
    earns it. 44 hook rings stand on tall landmarks in the town, the
    western courses and all six bands (`src/data/hooks.ts`). A light
    robot is pulled to the hero and stunned; the hero is reeled to a
    heavy one, an elite or a boss. On a phone it takes the context
    seat when a ring or robot is in view; on a desktop it is the Y
    key. Every ring was fired once in the running game and each left
    the hero in the same band. Not checked: earning it by playing the
    course through, and a real phone
    (`media/alignment/grapple-everywhere.jpg`).
16. **Two more mini dungeons.** One up in the quarry cliffs and one
    deep under the docks, so the zone uses the cube's height.
    - **The High Workings, done** (`de9fe78` to `dd11fa3`). A climb
      up the Plumb Heights' west cliff to a mouth at 21 m, then a
      cage up to three rooms 150 m above the zone: a hoist puzzle,
      a fight on four ledges over a pit, and the Counterweight, a
      plated boss cracked by dropping the crane's load on it, in
      two phases. Ilse Marrow at Benchmark Camp gives the quest and
      the map marks the climb. Played through on a phone-size
      screen and on a desktop; a reload resumes at every stage
      (`media/alignment/quarry-dungeon.jpg`).
    - Not checked: the boss's last tuning on the phone screen, a
      person's run (the script took 6 minutes; 8 to 10 is a guess),
      whether a person can read the drop's timing, and handing the
      quest in.
    - A dressing pass after the build: the Crown's blank end wall
      has the down cage's winding sheave, pilasters, a string
      course and banners; the Benches have rock courses, a shored
      pit wall, warm lamps over the pit and the crew's kit at each
      face (`media/alignment/quarry-dungeon-dressing.jpg`: the
      Crown before and after, then the Benches).
    - **The Drowned Locks, done** (`c75f83b` to `d6ed39f`). A
      drainage headwall east of Berth Nine, Culvert Nine: climb it,
      wind up its penstock to let the flood out, go down the
      culvert. Three rooms 60 m under the docks: a lock worked as a
      lock is worked, so a pontoon bridges the upper canal; the
      Bilge, where switchgear arcs into the water every 8 to 10 s
      and hits the hero and the robots alike unless they stand on a
      dry grate; and the Graving Dock, where Old Barnacle, a huge
      Crate Mite, dives and breaches at a marked ring and is
      stranded on its back when the ring is dodged. Marlo Venn at
      Berth Nine gives the quest and the map marks the culvert.
      Played through by touch on a phone-size screen and by keys on
      a desktop, each from taking the quest to handing it in; a
      reload resumes at every stage
      (`media/alignment/docks-dungeon.jpg`).
    - Not checked: a real phone; a person's run (the scripts took
      6 minutes, and a person working out the lock will take
      longer); robots hitting the hero on the ladder; ranged
      weapons fired over the live water. One early desktop run sent
      the hero back to a checkpoint with no death logged, and it
      was not seen again.
    - The builder's choices, all open to the owner: the name, the
      story and Marlo Venn as giver; the eight-step lock with no
      clock; the Bilge's shock at 16% for the hero and 30% for
      robots; the boss's numbers (about 100 s to beat); the rewards
      (610 XP, 300 scrip and a Power Cell from the quest); a
      container pad that stood on the culvert's apron is gone.
    - A dressing pass after the build: the Graving Dock was a bare
      box. It has stone piers and a string course down both walls,
      the caisson gate at the flooded end with draught marks beside
      it, roof girders, a travelling crane over the keel blocks,
      shores leaning in two bays, and more lamps
      (`media/alignment/docks-dungeon-dressing.jpg`: from the door
      and from the side, before then after).

## Decisions, 2026-12-02

The owner's answers, asked one by one. Each is a row of work or a
closed question.

| # | Decision | State |
|---|---|---|
| D1 | Row 15: build it, landmark hooks (40 to 60) | Done |
| D2 | Row 16: the quarry cliffs dungeon first | Done |
| D3 | Quarry dungeon: three rooms and a boss | Done |
| D4 | Docks dungeon: show the first, then ask | Done |
| D5 | Row 1: a holster entry in the hold wheel | Done |
| D6 | New renderer: on a branch, in a worktree | Abandoned |
| D7 | Renderer goal: first true frame, then terrain, sky | Abandoned |
| D8 | Renderer branch is pushed; main is untouched | Closed |
| D9 | Row 7: rework the shared cast head | Partial |
| D10 | Reshape the rock and hills round the edge | Partial |
| D11 | Row 12: Titan lift, course backs, Slagworks floor | Done |
| D12 | Keep the new arrival spot | Closed |
| D13 | Keep night lamps at 1.5 | Closed |
| D14 | Keep the camera's swing as built | Closed |
| D15 | Ranged HUD: the orbit layout, aim a toggle | Done |
| D16 | Target bar: half width for common enemies | Done |
| D17 | Phone pass: the owner tests, by `PHONE-CHECK.md` | With owner |
| D18 | Delete the unused Odell model files | Done |
| D19 | No daily quests: nothing resets by the clock | Done |

- **D6 to D8** are the one exception to "everything on `main`": the
  renderer work lives on the branch `renderer-webgpu` in its own
  worktree until the owner says merge.
  Result, 2026-12-02: with `?gpu` the branch draws the static world,
  the terrain, the sky and the clouds; without it the game is
  unchanged. Not yet ported: grass, water, characters, effects, the
  lamp bake, cloud shadows and every post effect. Seen on a desktop
  only. The write-up is `docs/RENDERER-PORT.md` on the branch.
  **Abandoned, 2026-12-03.** The owner: "lets abandon the webgpu
  experiment for this zone". No more work goes into it. The
  worktree is removed; the branch `renderer-webgpu` is left as it
  was pushed (`c9ebd81`), as the record, and `main` never carried
  any of it.
- **D3:** a climb in through the cliff, a hoist puzzle, a fight on
  ledges and a small boss at the top, about 8 to 10 minutes.
- **D10:** geometry only: benches, cliff bands and ledges in the
  foothill height function and the rim. No collider changes inside
  the zone.
  Result: the rim's outcrops and the wall's stone changed (`LOOK.md`
  experiment 16); ledges that catch light on the rim are not built.
- **D9:** Odell's hard hat, rounder hats, clean brows and resting
  lids are in (`LOOK.md` experiment 17). The face's own forms and the
  flat shoulders are not reworked.
- **D15:** the owner, of the ten variants: "F has potential", then
  "but aim down sights should be a toggle". Built (`0a2e8e9`) as the
  orbit layout: a larger fire with the skills and the context seat
  round it, aim a tap-on, tap-off button in jump's seat, jump and
  reload in the hold wheel. The owner confirmed both the seat and
  the orbit as the phone default; today's layout is in Settings as
  Classic. A desktop keeps Classic unless the player picks Orbit.
  Proof: `media/alignment/ranged-hud-orbit.jpg`. Not checked: thumb
  reach and feel on a real phone.
- **D19:** the owner: "no daily quests", then "cut everything on a
  calendar", with each outpost's board kept as "a job board with
  fixed jobs", done once each per save. Covers the outposts' daily
  boards, the after-hours daily and weekly orders, and the heroic
  runs' and Long Shift's daily and weekly rules.
  Built (`ed1fe83`, `92b171a`): nothing in the game reads the
  calendar. Each outpost has a Job Board of three or four fixed jobs,
  paid once. Backhaul orders, clocking in and the weekly freight track
  are gone; their rewards moved to finishing all six boards and to a
  first Long Shift of 20 waves. A heroic run's rule now moves on one
  step each time a run of that kind ends. An old save loads without
  paying anything twice. Proof: `media/alignment/no-calendar.jpg`.
  Not checked: whether 20 waves in one Long Shift can be reached in
  play. Open to reversal: the rule also moves on after a failed run,
  and "Backhauler" can now be earned before the Titan.
- **D10, later:** asked whether to cut real ledges, the owner chose
  "Yes, outside reach only". Built (`LOOK.md` experiment 23,
  `src/world/ledges.ts`): the walked ground is stepped only where a
  flood with the hero's footing rule never reaches, and the cut is
  checked not to add a place to stand. The mountains' walkable lower
  flanks are unchanged.
- **Overnight, 2026-12-03.** The owner: "From now on autonomous
  overnight building mode" and "no more questions". Calls made
  without asking, each open to reversal:
  - D6 to D8: the owner asked to see a board for the renderer
    branch; it was published and the branch parked. The owner then
    abandoned the experiment (above), which settles it.
  - D4: the docks dungeon is started once the quarry one is in,
    without the "show, then ask" stop.
  - Row 7 marked done on the builder's judgment (see the row).
  - The sword and spear camera leans to show the opponent against
    two robots as well as one (`LOOK.md`, experiment 32). It changes
    how those fights feel.
- **Checks run overnight, 2026-12-03.** After the ranged layout, the
  calendar cut and the ledges, the room's bot played a fresh save for
  45 minutes with touch input only: level 8, twelve quests handed in,
  no deaths and no stalls. It noted one fast travel that did not
  happen and one lookout it could not reach; neither was looked
  into. The release check passed all 21 checks on the pushed head
  after the last graphics change. "The High Workings" pays on
  hand-in (checked through the quest system, not by tapping).
  The release check passed again (21 checks) on the head that holds
  the Drowned Locks and its dressed dock (`9a5d21d`), and Old
  Barnacle's fight was started once more in the dressed room. The
  45-minute bot run was before the Drowned Locks existed.

## Not in this plan

- The peaceful west and combat east stay.
- Reward pacing, the horse model, the minimap, eastern camp jobs,
  particles and frame rate, as `BORROW-R2.md` says.
- Touch feel and frame rate on a real iPhone 17 Pro: these need the
  owner and the phone.
