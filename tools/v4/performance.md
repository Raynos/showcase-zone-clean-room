# Local gameplay performance route

Use Node 24, the installed project dependencies and Chrome. Run from the repository root with port 6576 free. Set `CHROME` to the executable if needed. Use one audit at a time. Close other browsers, builds and GPU jobs before making comparisons.

```sh
node tools/v4/performance.mjs --frames 36 --warm 18 --control
node tools/v4/performance.mjs --frames 180 --warm 60 --laps 3 --control
```

The runner prints a fresh directory under `/tmp/v4-perf-matrix`. It builds the working tree there, serves that build on loopback only and starts one headless Chrome with a disposable profile. It closes its Chrome and preview server on exit. No shared browser, save or repo dist is used. For retries, substitute the printed directory below. Preserve the build between runs to avoid concurrent changes. The manifest digest in run.json identifies the asset set.

```sh
node tools/v4/performance.mjs --build /tmp/v4-perf-matrix/run-EXAMPLE/build --cells p1,l1,p4,l4 --control
node tools/v4/performance.mjs --build /tmp/v4-perf-matrix/run-EXAMPLE/build --cells p1,l1,p4,l4 --bare
node tools/v4/performance-report.mjs /tmp/v4-perf-matrix/run-EXAMPLE
```

The first two commands use 45 warm and 120 measured frames per checkpoint by default. Bare mode retains frame counters and route checks while omitting subsystem and per-draw wrappers. Compare those runs to estimate probe overhead. Alternate cell order on repeat runs. Browser and driver shader caches may be warmer in later cells even when storage is cleared. Preserve run.json, frames.jsonl, summary.json and report.md together.

## Fresh arrival check

Run `node tools/v4/performance.mjs --opening-only --cells l1,p4 --frames 6` to check two launches quickly. Use `--build` to verify a specific frozen build. After each short sample this deliberately leaves a distinguishable 30-second, 11 AM save in the isolated profile. The next cell must start with new placement, empty stores, level one, zero play time, hour 7.5 and position (−30, 0.1, 6). The camera and draw counts can differ by aspect. Older logs without init.spawn cannot establish matched arrivals. Check the runner with `node --test tools/v4/performance.test.mjs`.

## What runs

- p and l select 402×874 and 874×402 CSS pixels. 1 and 4 select Chrome CDP CPU slowdown before navigation. The Medium drawing buffer must stay 603×1311 or 1311×603 with DPR 1.5 and render scale 1. The probe disables dynamic resolution. It rejects hidden pages, wrong buffers, inactive play, missing drop guards, missing riding and wrong Titan phases.
- Each cell clears origin data via CDP, then clears local and session storage in the incoming document before the first game script. The cell header records storage counts, placement, initial character and clock. The runner rejects a resumed game, nonzero play time, wrong starting level, position or hour. HTTP caching and the service worker are disabled. The production bundle runs with dev controls to skip the title, keep the player alive and stage encounters. The third-person camera, game loop, HUD, weather rendering, mobs and physics run normally. The opening starts with the first instrumented game frame and includes the late model load. `cratefall-ready` is a boot mark, before the first drawn frame.
- See performance-page.mjs for coordinates. Each checkpoint places the player or travels through an interior hook. Steps include a square turn, movement toward Odell, gate walk, mite encounter, a guarded supply drop, six bands, Gauntlet, western courses including riding, lake, dusk, rain, storm, Titan yard and four interiors. The arena fight starts directly. Health thresholds trigger the real phase transitions. The probe holds attack during combat checkpoints. This samples gameplay cost at known positions. It does not prove route traversal, progression, a boss victory or deterministic AI. Short runs cover less movement and fewer attacks. Inspect xyz, camera, mount, guards, mobs, aggro, action and stage in raw rows.
- Additional laps repeat the same route in the same save after the opening. Compare equivalent returns and successive heap low points. Stochastic spawns, fight timing, resource upgrades and garbage collection vary. A single lap cannot establish a growth trend.
- `--control` injects a 1.2 s freeze followed by scale 0.8 and restores 1 after the route. The last control object must pass in each cell. Its frames stay outside the route summaries. This tests the probe, separate from exercising the in-game recording UI.

## Reading the evidence

Each frames.jsonl line is one checkpoint, cell header or control. A partial run can be summarized using the last command. Check run.json complete, exceptions.jsonl if present, host load, GPU backend and control results first. A complete collection can still fail every performance gate.

- Raw gap is uncapped time between callback starts. Raw raf uses animation timestamps. Reports assign each gap to the preceding callback, leaving the last interval unmeasured. Entire route includes first use, travel, setup, CDP boundaries and transitions. The play table excludes pre-roll. First is shown separately and excluded from pooled play. New shaders can still appear during play. Use return and repeated laps for settled comparisons. Quantiles use nearest rank. Small samples make p99 effectively the maximum.
- CPU totals come from Performance.getMetrics for the renderer main thread with threadTicks when available. ThreadTime covers the entire checkpoint window including instrumentation, warm-up, script, layout and protocol work. The opening was already running when the first metrics request arrived. A timeTicks fallback gives elapsed task time. Per-subsystem ms are exclusive synchronous wall spans inside Game.frame. They include scheduling, GC, CPU slowdown and any waits inside WebGL. A long GL call identifies where the JS thread waited. It does not measure GPU execution or prove a driver cause. No gl.finish or blocking readback is added.
- Draw and triangle totals use Three's counters plus the floor mirror, matching the HUD. passes.world includes shadows. Do not add shadow a second time. groups assigns renderBufferDirect deltas by ancestor, including shadows and reflection. Other includes unclassified objects. Check unassigned against totals. Matrix time covers scene.updateMatrixWorld including its descendants, potentially twice with a mirror. System numbers map to the methods or update text in the cell header.
- Review peak frames against 280 calls and 900,000 triangles. Check the 16.7 ms p95 and >100 ms foreground gaps independently. Heap is Chrome JS bytes, decimal MB in the table. Compare Titan to 720 MB separately. Page footprint, physical phone FPS, GPU duration, battery and thermals remain unmeasured. CPU slowdown is a local stress test.
