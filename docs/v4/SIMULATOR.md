# Cratefall V4 · Simulator and WebKit

**Phase 0 remains open.** The short native drive checks title entry, simultaneous
contact delivery, rotation and background recovery. See [the phone gate](TESTS.md#4-tests-that-cover-the-whole-zone),
[U4 and P6](TESTS.md#5-the-56-rows) and [the machine plan](../V4-MASTER-PLAN.md#45-what-it-is-tested-on).

## Safari story route · 27 December 2026

The [R12 route](STORY-RUN.md#safari-at-medium--r12) reached the card in Safari
on an **iPhone 17 Pro Simulator running iOS 27.0** on a MacBook with an M5 Max.
The page reported 402 × 714 CSS pixels at 3×. The controller used Medium
quality, normal XP and the complete production game. It read state to choose
actions. The test covers browser play, storage and loading a character after
three interruptions. The two-finger and frame-time checks below have separate
requirements.

The separate R12.1 run used module `index-DrZYESPn.js` from
`d690df5f2cc7`. Its private archive `shots/playthrough/safari-r12-1-20261227`
contains four titles and 735 progress reports across the same three
deliberate reloads. The samples contain no page faults. All three
`interruption-*.json` comparisons returned no issues and matched stored
and loaded summaries. This run stopped during wave three at level 16
before the end card. One three-minute gameplay stall was recorded.

Keep the two failed starts below with the R12 result.

1. The regular iOS 27.2 Simulator on the Mac mini could no longer open an
   ordinary page. The server received no game request. The system log showed
   the WebContent, Networking and GPU processes exiting while loading
   `WebKit.framework/WebKit` with “no dyld cache”. A second new 27.2
   Simulator behaved the same way. No production JavaScript ran there.
2. On the MacBook, the first R12 title on port 6558 logged **WebGL context
   lost** about 21 seconds after launch. The automatic reload found the
   existing slot. The fresh-start guard rejected it before the first job.
   This remains a graphics reliability issue with an unknown cause.

The retry used a fresh origin on port 6559 and kept its own evidence.
The MacBook used a private Simulator device set. Only a temporary copy of
the driver selected that set and its unique device ID and name. The checked-in
driver still selects the original device. The instrumented page on 6559 used
worker `c20e5c44ab6b` for the document containing the controller. Its game
module and all other game assets matched production `70ed0e6a6f1e`.

On the same Simulator, the [Gauntlet check](BUILD.md#the-gauntlet-warning)
reproduced the warning overlap in the R12 module and checked the repair in
R12.1. Each test loaded its own build and waited for the fonts. Of 18 changes
to the target display, 12 left too little room in R12 and none did in R12.1.

## WebKit opening route · 27 December 2026

A MacBook with an M5 Max and a logged-in Aqua session ran headless Playwright
WebKit 27.2 (revision 2388, playwright-core 1.65.0). On R9 `d2e88add3b53`,
R10 `57ad52cb9ea4`, R11 `0d5c8bd78e99` and R12 `70ed0e6a6f1e`, both
Medium layouts reached Brasswick, moved over
three metres to Odell, opened and closed the Atlas and entered his dialogue.
Each used a new profile and the production HTML. Both runs retained the
entry module, audio and WebGL context. WebKit warned about the timing of
the module preload. The page error lists were empty.

The desktop route used W, M, Escape and E at 1280 × 720. The touch route
used WebKit taps for the map, close and conversation buttons. It used
synthetic pointers for the walk and for simultaneous stick, look and
action checks with both thumb layouts. The viewport went from 402 × 874
to 874 × 402 and back. This tests page layout and input binding. The
native driver below covers actual rotation and touch delivery in Simulator.

The first R9 text check compared the mixed-case name to uppercase screen
text. The captured dialogue was open. Reading the underlying name fixed
that false failure. A first R10 capture caught a blurred transition as
soon as the name appeared. The final check waits for the camera blend,
then resizes the same conversation twice. The speaker and shot stayed
the same. The eye midpoint was 49.2%, 33.2% and 49.1% across the screen
in those three phone views and 49.6% on desktop, clear of the name,
speech and choices. The script records each projection in `summary.json`.
A passing opening leaves longer play and performance for separate tests.

Run from a logged-in session with the matching Playwright runtime and
WebKit already installed. Point `PLAYWRIGHT_CORE` at that installation
and `PLAYWRIGHT_BROWSERS_PATH` at its browser cache if needed.

```sh
node tools/v4/ios-webkit-smoke.mjs "$work/site" desktop medium --input
node tools/v4/ios-webkit-smoke.mjs "$work/site" portrait medium --input
```

## Headless Playwright WebKit · 26 December 2026

The routing and motion logs show different symptoms. Routing's wrapper exited
with 143 after termination. Motion's sample shows the Playwright process in
the AppKit event loop. Two clean blank launches on this Mac reproduced a
stall before navigation. With `DEBUG=pw:browser,pw:protocol`, Playwright
1.66.1 / WebKit 2413 and 1.65.0 / 2388 both sent `Playwright.enable` and
received no reply within 15 s. The 2413 process logged a SkyLight session
port failure and denial of window-system access. `launchctl managername`
returned `Background`, and `stat -f %Su /dev/console` returned `root`.
Use a logged-in Aqua terminal for a Mac retest or an isolated Linux worker.
Changing the game URL cannot fix a failure before the browser connects.

### Local smoke

Build into a new temporary directory and use Node 24. On a Linux test worker
with the Playwright WebKit system dependencies, run from the repository root.
For a clean disposable Ubuntu 24.04 VM, use `install --with-deps webkit`
inside that VM in place of `install webkit`. This installs guest OS packages.

```sh
work=$(mktemp -d /tmp/cf4-wk.XXXXXXXX)
node_modules/.bin/vite build --outDir "$work/site"
node tools/v4/ios.mjs audit "$work/site"
npm install --prefix "$work" --cache "$work/npm" --no-audit --no-fund playwright-core@1.66.1
export PLAYWRIGHT_CORE="$work/node_modules/playwright-core"
export PLAYWRIGHT_BROWSERS_PATH="$work/browsers"
node "$PLAYWRIGHT_CORE/cli.js" install webkit
LP_NUM_THREADS=2 node tools/v4/ios-webkit-smoke.mjs "$work/site" portrait medium --boot-only
LP_NUM_THREADS=2 node tools/v4/ios-webkit-smoke.mjs "$work/site" portrait low
```

For an isolated guest, the build can be copied by value alongside
`tools/v4/ios*.mjs`. Re-run the audit on the guest and compare versions.
Use an unmounted temporary disk and keep the browser profile separate from
the host. The smoke starts a new headless browser, a fresh nonpersistent
context and a loopback server on an ephemeral port. It serves the audited
HTML and worker without observer injection. No shared preview is required.
The other arguments are `desktop` for 1280 × 720 and `medium` for the
regular quality setting. Portrait uses 402 × 874 at DPR 1.

The first command checks loading only. It taps a loading tip and checks
for a change, the game's own `#c` canvas and a live WebGL 2 context. Inspect
`loading.png` and `summary.json` in the printed temporary directory.
For the second command require `scope: gameplay`, a successful exit,
`game.png`, `passed: true`, no page errors, the expected
layout, entry and tier, an active WebGL 2 context, advancing simulation
time and renderer frames, and a positive draw count after the title action.
This smoke does not measure phone performance or cover native multitouch.

**Observed on build `8b4b1b159753`.** An isolated Ubuntu 24.04 ARM64
guest with three vCPUs, 5 GiB RAM and two llvmpipe threads launched
Playwright 1.66.1 WebKit 27.2 (2413). The medium loading-only run passed
with an active game WebGL 2 context during Building Brasswick, changed
tip text and no page errors. The full smoke remained incomplete. Medium
timed out waiting for title entry at 90 s. Low reached the Ready loading
label but still timed out at 170 s. The current runner allows 170 s.
These are software-rendering results on a busy host. A failure in game
code was not established. Retest gameplay in a quiet Aqua login or a
Linux worker with more rendering capacity.

Temporary evidence is in `/tmp/cf4-webkit.tzkrfeHv`. The Mac logs are
`2413.log`, `2388.log` and `native.log`. Under `evidence/`, see
`cf4-webkit-smoke-Zr3PoF` for the loading pass,
`cf4-webkit-smoke-FC1mzl` for medium and
`cf4-webkit-smoke-bRbcRP` for low. The guest, its browser profiles and
installation caches were removed.

## Isolated release checks · 26 December 2026

Use this path for new runs. It needs no shared production server. Each new
build or observer revision gets an unused port from 6500 through 6599 and
its own home-screen icon, named for that port. Keep the same build directory
and port for installation and subsequent checks. Keep the dedicated
`cratefall-17-pro` simulator exclusive to one test at a time. Substitute
fresh ports for the examples below. Ports 6541–6551 have already been used.

```sh
build=$(mktemp -d /tmp/cf4-phone.XXXXXXXX)
node_modules/.bin/vite build --outDir "$build/site"
node tools/v4/ios.mjs audit "$build/site"
node --import tsx --test tools/v4/ios.test.mjs
node tools/v4/ios.mjs share-control 6550
node tools/v4/ios.mjs install "$build/site" 6551
node tools/v4/ios.mjs drive "$build/site" 6551
node tools/v4/ios.mjs rehearse "$build/site" 6551
```

The preview reads the audited production tree into memory before boot,
including optional recordings and texture fallbacks. It serves only that
snapshot on loopback. The diagnostic HTML adds the observer. For isolated
runs, the server recomputes the HTML inventory hash and the diagnostic worker
version in memory, including the optional audio packs. This preserves worker
logic and byte verification. The entry, manifest and build on disk stay intact.
`build.version` identifies the original production artifact and
`build.workerVersion` identifies the instrumented precache. Each document
reports the entry path, worker's version reply, navigation type and observer
fingerprint. The run fails
on a mismatched version, missing controller reply, unexpected reload or
rejected report. The initial navigation can precede worker activation.
No command clears caches, deletes web clips or changes device settings.

The isolated `drive` also taps the installed portrait Dodge and first skill
buttons before rotation and again after returning from Home. A trusted
pointer release must reach the intended HUD action, with a safe, hittable
centre and a later neutral sample with advancing frames. This is a check
of input delivery. Damage and animation outcomes are outside its scope.

### Portrait and interaction checks

Build `6a3328601f40` completed the rehearsal (91 reports in
`/tmp/cf4hardware-znXZ0O`) and repeat drive (62 reports in
`/tmp/cf4hardware-Gi6caA`) with no gameplay faults. The repeat measured
the menu at 44 × 44 CSS pixels. The interaction prompt was 263 × 44 in
portrait and 232 × 44 in landscape. All five portrait and two landscape
prompt samples per mode were safe and hit at centre. Both modes still
recorded quality drops and frame intervals over 100 ms.

The four installed portrait attachments showed 186 solid bottom rows
of `#14171c` at DPR 3 despite a 402 × 874 canvas. In a disposable
diagnostic session (`/tmp/cf4hardware-yIfaMT`), a fixed blue test strip
stopped at 812 CSS pixels and the remaining 62 followed the body background.
Expanding the document and allowing overflow restored the strip through
874 pixels. The next build `6e8cd1bd2d64` alternated between 812 and 874
without a turn, moving the attack button by 62 points between XCTest
observations (`/tmp/cf4hardware-ZzdJpe`). That drive failed. Its new
precache verification also caught the observer's changed HTML bytes,
prompting the separate diagnostic inventory described above.

The initial `100vh` rule in `1f869352378c` removed the strip. A separate
observer fault undercounted held actions with negative WebKit pointer IDs.
The observer now uses the HUD's exact idle value of `-1`. Both the latched
build `64c07b83a1f8` (`/tmp/cf4hardware-2XBxlW`) and simplified CSS build
`54e5c937dd4f` (`/tmp/cf4hardware-dC2gON`) passed with the corrected checks.
The latter had 88 reports, no faults or gaps and matching diagnostic worker
`28e6f6872261`. The installed portrait viewport stayed at 874 pixels, with
two window resizes for the two turns. The portrait and resumed screenshots
had zero solid bottom rows. Dodge at y=790 and Skill 1 at y=778 both
registered and released before rotation and after Home. Safari recorded 11
foreground intervals over 100 ms (worst 372 ms) and installed recorded six
(worst 526 ms). Both dropped resolution. Host load was uncontrolled.

### Share triage

Two minimal-page XCUITests reproduced Safari's **Script error.** on iOS 27.2.
The only page code was a timestamped error listener and reporting timer.
There was no game script, canvas, service worker or manifest. Both events
were trusted with an empty filename, line and column zero, no error object
and no stack. They arrived 389 and 368 ms after the recorded Share action
(`/tmp/cf4hardware-Wh7Dis` and `/tmp/cf4hardware-B6bZgi`). The game produced
the same signature at 504 and 613 ms on build `a4f9750759cd` and 544 ms on
`6a3328601f40`. This reproduces the symptom independently of the game. The
source of the exception is unavailable.

Installation runs separately from gameplay. Only a single matching event in
the first 1.2 seconds after the native Share action on a visible, pre-play
page is classified as the control observation. It remains in `faults` and
`events.jsonl`. The timing window starts immediately before XCTest taps Share.
Every gameplay error still fails. The control opens the sheet, takes a
screenshot and closes Safari without choosing a recipient.

### WebGL and reload safety

The earlier spontaneous pre-play loss remains unexplained. Simulator logs near
the failure include WebKit GPU faults with unavailable message text. They
cannot establish a memory, shader or game failure. The isolated short drive
on `a4f9750759cd` passed with 69 reports and no faults or evidence gaps
(`/tmp/cf4hardware-hCh3oc`). Safari was closed before the installed launch.

To test recovery use a **separate disposable origin**. Install there and
make `recover` the first installed launch. Keep this origin out of normal drives.

```sh
node tools/v4/ios.mjs install-recover "$build/site" 6552
node tools/v4/ios.mjs recover "$build/site" 6552
```

Only the recovery fixture requests one loss on the actual gameplay canvas
through `WEBGL_lose_context` after the opening film and a matching worker
reply. The local server grants it once. The fixture requests restoration
one second later and leaves saving and reloading to the game. In
`/tmp/cf4hardware-n5jEGt`, the game saved after the loss, restored, reloaded
once and resumed via Continue. Both installed documents reported worker
`a4f9750759cd`, entry `assets/index-B9wZqJBC.js`, world
`e0a4d86b3cbf48b6`, level 1, save version 3 and 12.212 s of play at the
loss and reloaded title. Frames and draw calls advanced afterward. This
test checks same-build recovery after play begins. Early boot loss and
cross-deploy migration remain separate risks. A second controlled check on
`6a3328601f40` retained 12.201 s on reload in `/tmp/cf4hardware-yIfaMT`.
The colour markers in that disposable check were added only after Continue.

### Scheduled endurance run

Run `node tools/v4/ios.mjs compile-soak` to compile the long branch without booting or driving a device. After install, the short drive and a rehearsal on one isolated origin, use `node tools/v4/ios.mjs soak "$build/site" "$port"` on that same origin.

Reserve 75–85 minutes of exclusive simulator time, a quiet host with Xcode
and Node 24, a free loopback port, and about 3 GB of free temporary disk
space for the build, Xcode recording and logs. This is a planning allowance.
XCTest has an 80-minute limit and the outer process has 85 minutes. The
two modes run sequentially for at least 30 foreground minutes each. Six
alternating five-minute blocks per mode request one two-finger melee tap
every 30 seconds, followed by Home and return. The rehearsal runs two
blocks with two taps each, spaced five seconds apart.

Keep the host awake and on power. Schedule the run away from other builds,
GPU captures, browser benchmarks and Simulator jobs. Run the memory fixture
separately. For the existing `54e5c937dd4f` snapshot, the directory is
`/tmp/cf4-ios-isolated.4S7OPvpY/simple`. Its regular test icon uses 6550,
and the memory fixture uses 6551. Repeat the short checks before scheduling
either longer run. These temporary paths may disappear after a reboot.

Require `completed: true`, empty `gaps`, and inspect the raw samples and
screenshots. Duration validation checks every tap, release, angular turn,
sequence number and sampled frame progress. The long gate also fails on
any recorded foreground gap over 100 ms or quality drop. The route stays
near the initial spawn. Equal town–west–Titan–town laps, page footprint,
audible sound and independent movement plus combat still need separate
coverage. This run alone cannot close the phone gate.

### R8 endurance and recovery · 27 December 2026

**Both drives completed. Timing and quality failed in both modes.** XCUITest passed its input checks. The evidence checker returned exit code 1 for a foreground gap over 100 ms and a scale reduction in each mode. It reported no other gaps or faults. These were sequential runs on `cratefall-17-pro` running iOS 27.2 at Medium. Build `96a8bbef292c`, entry `index-YX7iTuW_.js`, and instrumented worker `dc2630ff5dea` matched. No other browser tests, builds or simulator work ran alongside the long drive.

| Mode | Foreground seconds | Frame intervals | p50 / p95 / p99 in ms | Over 100 ms | Worst in ms | Two-finger presses and releases |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| Safari | 1,824.816 | 109,109 | 17 / 17 / 18 | 9 | 836 | 60 / 60 |
| Installed | 1,825.331 | 109,221 | 17 / 17 / 19 | 6 | 1,428 | 60 / 60 |

Each mode held one document through six alternating blocks, 30 two-finger actions per orientation and a return from Home. Frames advanced again, audio reported ready and neither mode lost its WebGL context. Both recorded a startup reduction from 1.00 to 0.90. Long gaps also occurred away from launch and rotation. Both streams recorded one at about 692 seconds after document start. Their save clocks differed, and the observer cannot identify the blocking operation. The drive stays near the starting square. It does not measure full-route stability, audio quality or physical phone speed. The raw local archive is `/tmp/cf4hardware-CwSvzn`.

A separate disposable install used worker `bd213755a8ed`. Native Share produced the known opaque message after 428 ms during setup. In the recovery test the observer deliberately requested WebGL loss once in installed play. Exactly one reload returned to the same entry and worker. The title retained all 11.908 seconds at the loss and the resumed character advanced to 19.088 seconds. The recovery checker passed in `/tmp/cf4hardware-teHLg4`. The cause of the earlier spontaneous loss is still open.

### Memory checkpoints

Use another unused origin. `install-laps` puts the lap fixture in its own
diagnostic precache. The short check uses one circuit per mode.

```sh
node tools/v4/ios.mjs install-laps "$build/site" 6553
node tools/v4/ios.mjs check-laps "$build/site" 6553
```

When scheduled, `node tools/v4/ios.mjs laps "$build/site" 6553` requests
three circuits per mode. Each checkpoint settles for ten seconds in the
three-lap run and two in the short check. The fixture places the player
at the town square and west gate, enters the arena through game travel,
checks the waiting Titan, leaves and places the player back at the square.
This isolates scene loading. It skips the connecting walks and boss fight.
Use the same build for all four checkpoints and inspect `laps.jsonl` for
position, quality, render scale and the process samples.

The host finds WebContent processes under the pinned Simulator app's
`launchd_sim`. It looks for one process accumulating at least 150 ms CPU
over a 1.1 s sampling window and checks for process churn. Ambiguity or
a PID change between checkpoints invalidates the measurement. macOS
`footprint` supplies physical bytes and process peak. The peak includes
startup. This is a WebContent process proxy. It can include other activity
and excludes separate GPU and networking processes. Page-only footprint
remains null. Check the three return readings in `summary.json` and treat
growth as a follow-up signal. These numbers cannot certify the 0.72 GB gate.

### Three return trips on R7 · 27 December 2026

Build `b27e04ee13e3` completed the three-lap check on `cratefall-17-pro`
in Medium. The release inventory passed verification before the diagnostic
install. The observer had its own inventory, `d7e7d6ab8b26`. The installation
reported the previously isolated Share error at +453 ms. The short circuit
and the full measurement subsequently completed. The full run reported zero
faults or missing samples, all 24 ten-second checkpoints and one stable
WebContent process per mode.

| Mode | Return 1, 2, 3 in decimal MB | Highest Titan sample in MB | Process peak including startup in MB | Frame p50 / p95 / p99 in ms | Intervals over 100 ms | Worst in ms |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Safari | 505.75, 526.03, 507.42 | 551.69 | 1142.49 | 17 / 17 / 22 | 6 of 9,268 | 430 |
| Installed | 703.88, 659.46, 659.46 | 712.63 | 1108.30 | 17 / 17 / 21 | 5 of 9,369 | 221 |

The three returns show no steady rise. The page-only readings remain null.
Both modes briefly reduced scale to 0.90, then returned to 1.00 by the first
settled checkpoint. Every interval over 100 ms occurred within the first
47 seconds of observation. The first lap includes loading the destination
scenes. These gaps still count. The sample cannot establish a 0.72 GB page
or heap limit, a leak-free long session, or performance on a physical phone.

Local records are `/tmp/cf4hardware-YaXU1u` for installation,
`/tmp/cf4hardware-QPOGRa` for the short check and
`/tmp/cf4hardware-qj3U62` for the full run. Retain the full summary,
`events.jsonl` and `laps.jsonl` together when investigating stalls.

**Interrupted rehearsal** · In `/tmp/cf4hardware-iV0FXu`, Safari visited all
four checkpoints with one WebContent PID. The Titan checkpoint settled for
8.796 s with a 6.812 s frame interval, despite a 2 s requested wait. The
host was busy and render scale dropped to 0.55. The installed circuit was
stopped after the town and west readings to free the simulator. Its summary
correctly records `completed: false`. No growth conclusion is available.

## Earlier baseline comparison · 26 December 2026

Only `cratefall-17-pro`, iPhone 17 Pro, iOS 27.2,
`6726756B-4FCF-4990-9950-D6D035B673D8`, was used. Both direct URLs showed
the expected title in portrait. The candidate reads **Last Shift**. The
baseline reads **Highland Foundry**.

| Build | URL on localhost | Worker | Precache + optional audio | Direct screenshot |
|---|---|---|---|---|
| Baseline | [5863](http://localhost:5863/showcase-zone-clean-room/?q=medium) | `6195d160cf4a` | 218 + 0 | `/tmp/cf4hardware-qlLhtT/baseline.png` |
| Candidate | [5865](http://localhost:5865/showcase-zone-clean-room/?q=medium) | `f40734457339` | 221 + 15 | `/tmp/cf4hardware-YwDKe6/candidate.png` |

The matching disk audits verified the worker inventory, icon dimensions and files.
The baseline totaled 26,715,148 raw bytes. The candidate totaled 34,559,228,
including the optional files. Those files contribute to the deploy identity
even though they are outside the precache. Live preflight reads the pack names
from this checkout's `public/score` and `public/voice`, then hashes the bytes
from the selected server. Different pack names in a concurrent build can make
preflight fail. Extra local recordings missing on the server are skipped only
when the remaining names and bytes reproduce the worker version exactly.
An audit uses the supplied build directory alone.

### Native results

**Both short repeat drives passed with existing icons.** The final runner
passed XCUITest with zero reported faults or evidence gaps on the baseline
(`/tmp/cf4hardware-CTcWQG`, 58 reports) and candidate
(`/tmp/cf4hardware-ozF3T2`, 68 reports). Each directory has six screenshots
in `attachments/` and the original `Drive.xcresult`. Raw events confirm two
overlapping trusted pointers on `attack` in each orientation, both released
with `pointerup`, neutral controls and advancing frames after Home. All four
documents selected medium and reported audio ready. Installed launches ran
fullscreen without the query.

| Final drive | Foreground seconds | Frame p50 / p95 / p99 (ms) | Worst (ms) | Over 100 ms | Lowest observed scale |
|---|---:|---:|---:|---:|---:|
| Baseline Safari | 24.3 | 17 / 24 / 59 | 286 | 5 | 0.81 |
| Candidate Safari | 26.6 | 17 / 37 / 86 | 335 | 8 | 0.56 |
| Baseline installed | 26.1 | 17 / 29 / 48 | 317 | 5 | 0.81 |
| Candidate installed | 27.1 | 17 / 33 / 65 | 424 | 7 | 0.66 |

These single passes include startup and turns, with concurrent host activity
and different saves. The candidate had longer frame intervals at p95 and
lower rendering scales in both modes. Recheck on matched routes before
assigning a performance regression to the build.

**First install needs investigation.** In `/tmp/cf4hardware-nGAR5x` Xcode
finished, but the observer correctly failed the candidate. Safari reported
`Script error.` during Share. The installed game lost its WebGL context at
23.17 s before gameplay and reloaded. The next document completed the gestures.
The repeat drive closed Safari before opening the icon and reused cached files
and a save. Those differences prevent attributing the recovery to one change.
The baseline also reported `Script error.` during Share in
`/tmp/cf4hardware-lANHlI`. The report contains no stack or file attribution.
That run installed and started the game, then a changing button count invalidated
the runner’s live list. The revised test reads one accessibility snapshot and
rechecks the selected button’s frame immediately before tapping.

### Findings for gameplay and UI

- In Safari, the candidate's 874 × 292 landscape viewport showed a 39 × 39
  menu and a 121 × 39 interaction prompt. Both fall below the 44 CSS pixel
  target. The menu and prompt also
  measured 39 px high on the baseline. Check the landscape UI scale at short
  heights in `src/ui/layout.ts`. The candidate's portrait swap control
  measured 22 × 22 once near startup. Verify the transition separately.
- The candidate's gold objective diamond covers part of Yardmaster Odell's
  name and quest line in the portrait and installed landscape captures. Check
  label placement at 3–5 m. Both builds' installed portrait captures show a dark
  strip below the game. The reported viewport was 402 × 812 on a 402 × 874
  screen, with 62 px top and 34 px bottom safe insets.
- In an earlier passing candidate run (`/tmp/cf4hardware-4z4Y5w`, 71 reports),
  the installed game showed a 2,590 ms foreground gap just after entering
  landscape, before the landscape tap. The gap ended at page time 27,245 ms.
  It did not recur at that magnitude in the final pass.

All 16 Node tests passed, including modeled melee, classic shooter and orbit
shooter on both hands in both layouts. The negative controls reject a stale
build, mixed pack content, reload, synthetic or repeated contacts, missing
installation, a CSS-only turn and stalled or stuck returns. The observer
detects the planted 1,200 ms gap and scale change from 1 to 0.81.

## Earlier shared-server workflow

Use Node 24, the installed dependencies and Xcode. The two production servers
must already be available. Run the simulator commands one at a time from the
repository root. Omitting a target selects the baseline.

```sh
node --import tsx --test tools/v4/ios.test.mjs
node tools/v4/ios.mjs compile candidate
node tools/v4/ios.mjs check baseline
node tools/v4/ios.mjs check candidate
node tools/v4/ios.mjs safari baseline
node tools/v4/ios.mjs safari candidate
node tools/v4/ios.mjs drive baseline
node tools/v4/ios.mjs drive candidate
```

- `audit DIRECTORY` checks an existing production directory. `compile` builds
  the runner against the generic Simulator SDK without booting any device.
- `check` verifies the selected production index, manifest and worker. It rejects
  a missing, duplicated, renamed, unavailable or different phone. Every device
  command uses the pinned UDID and the Swift test checks it again.
- `safari` opens the direct URL via `simctl openurl` and takes a screenshot after
  15 seconds. This alone cannot verify input or installation.
- `drive` owns a temporary loopback Vite preview, port 6404 for baseline and 6405
  for candidate. It checks fetched inventory files and adds the observer to HTML.
  The production scripts, manifest and worker are unchanged. Separate origins
  isolate saves and service workers. The observer and proxy affect timing.
- On this phone, Safari exposes the title action in uppercase. XCTest matches
  **Enter Brasswick** and **Continue** case-insensitively and waits for the
  opening film to finish. The viewport extends behind Safari's bars. A gesture
  on the full WebView failed coordinate computation. The test now requires a
  unique melee action sized 76 pt in portrait and 72 pt in landscape. Check
  `pairs` in the event log for the actual touch targets. A different saved
  stance or button scale can block this fixture.
- On first use the test goes through **Page Menu → Share → View More → Add to
  Home Screen** before starting gameplay. It leaves Open as Web App unchanged.
  It names only the new candidate icon **CF4 Candidate** to keep it separate
  from **CRATEFALL**. It reuses existing icons and never clears storage,
  deletes an icon, forces New Game or changes preferences. The normal game
  autosave can advance. An unrelated icon or a localized menu can block the run.
- Each mode turns from portrait to landscape and back, backgrounds via Home,
  then reopens the game. The runner closes Safari after its return check and
  closes the standalone app after its own check on this dedicated simulator.
  It restores orientation on normal exit. The Node process closes its preview
  in a finally block. Shared production servers are left running.

Each drive prints a `/tmp/cf4hardware-*` directory with `xcode.log`,
`Drive.xcresult` including screenshots, `events.jsonl` and `summary.json`.
Require both a successful XCUITest and empty `gaps`. A previous tab may send a
few beacons as Safari opens. The raw log retains them. Summary field `prelude`
counts reports before the first new Safari document, sequence 1. A subsequent
reload, page error or context loss still fails. Check raw `error` events even
for pages which never reached play.

Each mode must report a continuous document, a matching HUD layout and device
angle, two distinct overlapping trusted touch pointers, releases, idle controls,
a visibility interruption and advancing frames after return. Installed mode
requires `navigator.standalone === true`. Home and return exercise backgrounding.
A successful run with an existing icon cannot establish a clean first install.
The manifest starts at `./`, so check the actual launch URL and quality before
comparing the two modes.

### Browser diagnostics

For a browser-only sample, start `node tools/v4/ios.mjs serve` in its own terminal
with 5863 already available. For the candidate use `serve candidate`, 5865,
preview port 6405 and the `candidate` argument to `runWebKit`. Use this only
while `drive` is stopped. In a second terminal run the following isolated
session. Stop this preview with Ctrl-C when
finished. It prints the per-document readings.

```sh
(
  set -e
  export AGENT_BROWSER_SESSION=v4safari
  trap 'agent-browser close' EXIT
  agent-browser set viewport 402 874 2
  agent-browser open 'http://localhost:6404/showcase-zone-clean-room/?q=medium'
  agent-browser wait --fn '!!document.querySelector("[data-t=go]") && !document.querySelector("#boot")'
  agent-browser tap '[data-t=go]'
  agent-browser wait --fn 'window.cf4Snapshot?.().frames > 12'
  agent-browser eval 'window.cf4Snapshot()'
  agent-browser set viewport 874 402 2
  agent-browser wait --fn 'window.game?.hud?.layout?.form === "landscape"'
  agent-browser eval 'window.cf4Snapshot()'
)
```

Record the actual engine. The installed agent-browser CLI lists Chrome and
Lightpanda as engines. A viewport change in that session cannot establish a
native turn or a headless WebKit result.

[The WebKit adapter](../../tools/v4/ios-webkit.mjs) exports
`runWebKit(browser, target)` for an existing local Playwright WebKit test fixture. It
refuses another engine, owns only its fresh contexts and does no browser launch
or installation. With the same preview running, an owning suite can collect
the matrix as follows.

```js
import { runWebKit } from './tools/v4/ios-webkit.mjs'
const reports = await runWebKit(browser, 'baseline')
console.log(JSON.stringify(reports, null, 2))
if (reports.some(r => r.issues.length)) throw Error('Inspect WebKit readings')
```

It starts via the title, samples 402×874 → 874×402 → 402×874 at DPR 2 in one
document and 1920×1080 at DPR 1 in a second. Its two-pointer exercise uses
synthetic PointerEvents and temporarily mirrors the HUD in a single task. It
restores the layout without writing settings. Inspect `synthetic` for absent
aim, fire or kit seats. A missing action still needs a run where it is available.
The Node suite ran the adapter’s pointer exercise against modeled surfaces.
No headless browser was used for these simulator results.

## Reading limits

- Foreground frame intervals are cumulative by document. Percentiles use
  0.1 ms buckets capped at 2 seconds. Worst gap, count over 100 ms and the
  longest eight retain uncapped durations. Hidden time is excluded. A terminal
  stall can leave no final sample, so check for missing returns or a stopped
  sequence. Samples include draw calls, triangles, controls, safe insets, audio
  context state, quality changes and the three Last Shift flags when present.
- A target warning means a blocked centre, a side below 44 CSS pixels or a
  rectangle outside the HUD safe area. Inspect actual screenshots for the
  notch and home indicator. Audio context readiness cannot prove audible sound.
  JavaScript heap is recorded only when exposed. Page footprint stays unknown
  without a separate measurement. Never compare heap with page footprint.
- The native gesture checks simultaneous delivery. Independent movement plus
  aim, fire and heal on both hands still needs native gameplay. The short drive
  cannot pass the two 30-minute runs, three equal town–west–Titan–town laps,
  interruption suite or unboosted finisher. U4, P6 and P7 remain open.
  Simulator rendering cannot establish phone frame rate, heat, battery life
  or the feel of touch on glass. Independent replay is still required.
