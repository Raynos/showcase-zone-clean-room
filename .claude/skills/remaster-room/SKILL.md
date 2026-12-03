---
name: remaster-room
description: Remaster this room's graphics to the maximum look and feel by running docs/REMASTER-MANUAL.md on it. One render base, every asset made in code, 92 techniques, a blind critic, then the phone fit. Use for "remaster", "remaster this room", "max the graphics", "run the remaster manual", "make it look AAA" or "PS5 graphics". Not for a render bug, a gameplay fix or a HUD reskin.
---

# Remaster this room

The method is [the remaster manual](../../../docs/REMASTER-MANUAL.md).
This skill is the way in: when a remaster runs, what to read, where the
work goes and when it is done. The 92 techniques live in the manual
only.

## When it runs

A remaster runs when Jake says to remaster this room, in plain words.
Until then the manual is documentation: answer from it and build
nothing.

## Read first, in this order

1. [docs/REMASTER.md](../../../docs/REMASTER.md): this room's starting
   point.
2. Manual §1 to §3: the intent, the six reads, the facts to hold.
3. `README.md`, `ZONE-DESCRIPTION.md`, `NEXT.md`, `docs/media/README.md`
   and the render folder.
4. A research note in `docs/reference/` only when a technique sends you
   there; `docs/2026-12-02-graphics-audit.md` is the audit behind the
   manual.

*Done when* you can say which of the six reads the room fails in each
hero view, before any code changes.

## Where the work goes

- **The code** goes here, in small commits.
- **The look doc** is `docs/LOOK.md`. Keep the loop's state at its top:
  which of the eight steps are done, and the frame numbers.
- **Stills and clips** go in `docs/media/`, shot by `tools/media/`.
- **Boards** go to Jake as claude.ai artifacts.

## The loop

Manual §6, eight steps, in order: baseline, declare, references,
cameras, stage 0 then the groups of §7 on the desktop tier, the blind
critic, the phone fit, the proof. Each step carries its own done-when
there. Three rules decide most arguments:

- **Stage 0 first.** No technique is built on the room's old
  hand-written shaders (§4).
- **Code only.** The build loads no outside model, image, environment,
  animation or sound file; one licensed font family is the exception
  (§5).
- **Look first, then fit.** Build every rung on desktop, then drop
  rungs for the phone; never drop one of the six reads (§1).

## Done

The remaster is done when two fresh critics in a row name nothing from
the manual's hunt list (§8), the phone tier holds 60 fps in the worst
view, and Jake signs the before-and-after board (§6 step 8).

## When the manual is wrong

The manual, the audit, the notes and this skill are copies. Their
source is `docs/graphics/` on the main branch of shard-showcase
(`~/projects/games/wildshard/shard-showcase`; fetch first). Fix a wrong
step there and re-run its `room/room-copy.mjs`, so every room gets the
fix. If this session cannot push there, fix the copy here and say so in
the commit, so the source can follow.
