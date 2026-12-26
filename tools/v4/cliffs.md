# B4 and G5 visual sampling

Run at the repository root with installed project dependencies, Node 22+, agent-browser, Git, tar, ImageMagick 7 and zip. Set CLIFFS_FONT to a local bold TrueType file if neither Arial nor DejaVu Sans is installed. Choose a fresh output directory. Reserve the local v4vault session and port 6572 for the capture.

```sh
out=$(mktemp -d /tmp/v4cliffs-XXXXXX)
nice -n 10 node tools/v4/cliffs.mjs "$out"
nice -n 10 node tools/v4/cliffs.mjs "$out" --replay
nice -n 10 node tools/v4/cliffs-report.mjs "$out"
```

The first command after setup freezes the working source and a Git archive of eef6244 in the output directory. It serves each in turn, using one low-priority browser and one page. Both use the installed dependencies. The optional replay reuses those sources and the first capture's exact lenses for a second set of measurements. A new source comparison needs a new directory. Each capture closes its own browser session and Vite server.

## Capture and checks

- The 32 exterior positions in cliffs-spots.mjs cover all six bands, including cliff views 01, 07, 12, 17, 23 and 28. Coordinates are metres. The target sets bearing. Pitch is in radians.
- The repository media harness starts a fresh seeded game, disables camera shake and tutorials, and advances at 60 Hz. Damage immunity keeps the same player available throughout. Enemies, effects and the normal HUD remain active. No free camera is used.
- Medium quality, desktop 960 × 540 at DPR 1, fixed resolution, clear noon and 18:30. The native player camera at 1× zoom settles for 32 frames at noon. Replay its position, quaternion and projection after the rig updates at dusk and on the baseline. Dusk steps 14 frames after setting the weather and clock. The report checks all poses and projections to 1e-8, both player positions within 5 cm, grounded state, zone, zoom and backing size. A large baseCameraShift in pairs.csv indicates where the old native framing would have differed.
- Sample the completed frame's WebGL renderer calls and triangles, including the separate mirror pass if present. Deltas are current minus baseline. Percentages compare totals. Inspect individual increases, including those that persist in repeat.csv. Actors, shadows and load timing can move the counts even with the same lens. This measures submitted work. It does not estimate FPS.
- The four pair sheets each show eight positions in order. For each light the baseline comes first. Parentheses show changes and amber marks increases. The ground sheet samples 60 equal-area cell centres per noon frame in reading order. Check whether more than 30 fall on bare ground or repeated rock. Inspect borderline cases at full resolution in current/. Assess route continuity, undersides and the 25 m spacing rule separately in play.

## Blind review

While each current frame is frozen, the harness also captures the scene without HTML overlays. The report blurs the remaining in-world lettering on copies, then shuffles each light independently. Inspect A.jpg, B.jpg and the full-size copies for new signs before distribution. Update the 560 × 315 reference rectangles in cliffs-report.mjs when landmarks change. The report can be regenerated from the frozen images. Keep the two packaging directories free of unrelated files.

Give reviewers only blind.zip. Extract it and open blind/index.html locally. Each picture appears for two seconds before the answer buttons. The viewer exports a CSV without an identifier. For a manual review use the sheets in row-major order A01–A32 and B01–B32. Keep review.zip private until guesses are recorded. It includes the answer key, camera data, cost comparisons and contact sheets. Report results per band in both lights and use five independent viewers for the four-of-five criterion. A capture alone cannot establish G5.
