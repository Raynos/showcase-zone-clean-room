# NEXT

> **26 December 2026:** the list of what to do next is now the V4 plan,
> [`docs/V4-MASTER-PLAN.md`](docs/V4-MASTER-PLAN.md). It is written and not started: begin with its Phase 0,
> and only when Jake says go. What follows is the older hand-over.

Hand-over from the 2026-12-18 graphics round (bible §11.1). It was
merged to main at `764e729` from branch `gfx/wet-water-gi-sky`.

## Shipped in main

- Wet-ground reflections: a march through a half-size frame copy
  (`src/gfx/ssr.ts`, `src/gfx/lighting.ts`). The town square is now
  in the wet system (`src/world/highland.ts`).
- Water: refraction, absorption and reflection (`src/gfx/energy.ts`,
  `src/gfx/vat-water.ts`), plus caustics (`src/gfx/caustics.ts`). The
  vat's planar probe is dropped on medium.
- Eye exposure: a log-luma meter every 8th frame (`src/gfx/exposure.ts`,
  `EYE` in `src/world/environment.ts`). The day top is capped at 1.2.
- Tried and reverted: a single-scattering sky (`93942f8`) and a voxel
  bounce-light grid (`8f0b270`, `3a240f8`). They were barely visible
  outdoors, and the vault was unchanged. They cost a sampler on every
  lit material and 50 ms solves.
- Before/after board: https://claude.ai/artifact/LRJHGFTsqNfFCs4aC7Exr7

## Owed

- A phone reading: does `?q=medium` hold 60 fps on the iPhone 17 Pro
  in the town at night in rain? Every number so far is from an M5 Pro.
- A look in motion: sparkle twinkle, and the reflection edge under
  ripples. Only stills were judged.
- No critic round was run (§11.5).
- `docs/LOOK.md`'s read receipt lacks the fix lane's entries.
- The worst view is over the ceiling before and after this work: 251
  draws and 1.40M triangles on medium in the town.

## Open faults

- The vat bridge reflection has a 2-pixel stair: the copy's texel size.
- Close-up water sparkles are a dense field of flakes, still stylised.
- Shore foam reads as a wide white haze from above. This predates the
  round.
- At dusk the yard sits at eye 1.18, so the 1.2 cap leaves almost no
  adaptation. The dusk key looks low.
- Reflections are screen-space only: nothing off screen is mirrored.
- Interiors, the vault included, are unchanged. The rooms'
  hemisphere fill would need relighting (§2.6b is not applied).
- The vault takes a frame copy though its floor shows no reflection.

## Next round: ideas from three.js's own examples

Ranked by gain per phone cost. All costs are estimates, none measured.

1. KTX2 for the ~60 `public/tex/*.webp` files and model maps
   (`tools/tex/ktx.ts` exists). Use UASTC for normal maps.
2. FXAA in display tones after the grade (§10.1). Also try MSAA 4 on
   medium.
3. A fog-scattering blur by depth from the `SceneCopy` mips, so the far
   ridge falls back (REMASTER first five, item 4).
4. Screen-space sun contact shadows in the obscurance pass.
5. A 3D LUT for the static grade.
6. TAA or TAAU, ported to GLSL (REMASTER first five, item 3).
7. Box-projected interior env maps and prefiltered `.pmrem.ktx2`.
8. `BatchedMesh` per material, if the phone has `WEBGL_multi_draw`.
9. An offline vertex bake of sky visibility and bounce into `aAO`.

Free checks: R11G11B10 targets, and allocate dynamic-resolution
targets once (the §1.8c stall).

## Do not use

FrankenThreeD (frankenthreed.com): its license rider bars Anthropic
and anyone acting for it, so no Claude agent may run, read or analyze
it or its demos. Its demos are three.js examples; study those at
threejs.org instead.

## Bible: what was wrong or missing

- §6.10, §2.13 (`1b090fa`): No `ssr()` on WebGL; a forward march through a frame copy.
- §4.6, §6.8 (`1b090fa`): The town square was never wet; `YARD_GAO` added.
- §6.9 (`fa16453`): The coolant mirror cost ~1.2 ms on medium; dropped there.
- no entry (`315b5e5`): Caustics: single contours read as worms; crossing folds work.
- §6.6 (`aad4450`): A half-res copy needs nearest depth per block, or refraction halos.
- §6.6 (`325e3be`): A per-pixel march jitter saws thin edges; start all pixels together.
- §10.4 (`e4e96b2`): A top key of 0.24 is too low here (sun 0.32–0.42); keys follow the hour.
- §3.1, §3.7 (`93942f8`): Single scattering alone gives a cream halo and no twilight.
- §2.13 (`8f0b270`): No warning that hemisphere ground colour already stands for bounce.
