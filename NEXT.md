# Cratefall V4 · Last Shift handoff

**27 December 2026 · R15 on main · [95% of the plan](docs/V4-MASTER-PLAN.md#integration-review--27-december).**
All eight changes from the last pass are in the game. The percentage estimates
work completed. The latest two [ten-minute trials](docs/v4/PLAYTESTS.md#the-first-ten-minutes--r13)
both rated controls 6/10, **before** the R14 and R15 changes. No fresh player
score is available for R15.

## Which build to use

| Where | What was verified on 27 December |
| --- | --- |
| This repository | Last game change `96f78947`. The [R15 report](docs/v4/BUILD.md#r15--27-december) at `0899ecea` records the results. The local production build used `index-DwY964-b.js` and worker `193b6f3e19ca`. |
| [Progress site and gallery](https://cratefall-v4-last-shift.raynos.chatgpt.site/#r15) | Eight illustrated sequences and the desktop gallery. The gallery predates the last two Titan fixes. |
| [Public game](https://showcase.wildshard.io/showcase/) | [Wildshard](https://showcase.wildshard.io/zone/showcase/) lists V3. The game served `index-CpwkBOpe.js` and worker `78ad00af3bb1`. |

GitHub Pages redirects to Wildshard. GitHub reports the [Pages workflow](.github/workflows/pages.yml)
as manually disabled. It replaces the redirect branch when run. Pushing
`main` leaves the Wildshard release separate. Check the served HTML and
`sw.js` before reporting a deployment.

## Start with ten minutes of play

Use a fresh profile on the production preview. Keep the HUD on, normal XP
and the default camera. Let the player discover the controls unaided. Keep
the checkpoints below out of the player brief.

1. **First Day.** Record which gate the player takes after the theft, how
   they recover around the fountain, and time to the first payment at Tally.
2. **First pack.** Watch which machine a tap selects during a pounce.
   Can the player tell a dodge from a counter and find the road after combat?
   Record any forced turn, lost target or accidental action.
3. **Back at Odell.** If the player gets there, record the XP shortfall and
   whether they find the range drill or an earned hand-in. Stop at ten minutes
   and keep the actual stopping point. Log the build, device, orientation,
   input, audio and any interruptions with the [opening trials](docs/v4/PLAYTESTS.md).

## Highest-value follow-ups

- **Camera.** All 1,860 scripted warnings started clear. Seven later samples
  failed. Reproduce the full [five-camp groups](docs/v4/BUILD.md#limits-of-the-measurements)
  before changing the camera. Watch seed 273 at 60 Hz in reverse and seed
  77 at 120 Hz forward with the HUD visible. One reverse roll trial at
  seed 307 reached 30 seconds with a machine left.
- **Phone feel and frame time.** On a physical iPhone, try both hands, rotate
  while steering, open a cold outfit preview and enter the Titan hall. Record
  frame gaps, scale and context loss in Safari and installed mode. Keep
  [Simulator results](docs/v4/SIMULATOR.md) separate.
- **Finishing and saves.** Preserve the [single payment rules](docs/v4/STORY-SAVES.md)
  for the strongbox and Brask. Check both exits from the stamped card.
  Independent finishes and a fresh [comparison](docs/v4/COMPARISON.md) on
  one candidate remain open. See [faults](docs/v4/FAULTS.md) and the
  [56 checks](docs/v4/EVIDENCE.md) before changing a verdict.

## Reproduce locally

Use Node 24 for parity with the local check. Run these from the repository
root in a fresh checkout. Open the printed preview URL with `?q=medium`.
Only serve the build output. Keep private playtest captures out of commits.

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

The last full run passed 845 automated tests, 74 camera cases, 81 guided
legs and all 32 release checks. The release script needs `agent-browser`
and builds in a temporary directory. The existing `dist/` can be stale.

```sh
npm test
node --import tsx tools/v4/route-camera.mts
ROUTE_TURNS=1 node --import tsx tools/v4/route.mts
./tools/release-check.sh --session r15-check
```

The [V4 master plan](docs/V4-MASTER-PLAN.md) sets the priorities. The
[earlier handoffs](docs/NEXT.md) preserve the graphics experiments.
