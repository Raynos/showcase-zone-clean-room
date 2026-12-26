#!/bin/bash
# Regression playthrough: a bot plays CRATEFALL from a fresh level-1 save to the Crate Titan
# with no cheats (virtual stick, action buttons and real menu taps only) and reports how it went.
#
#   tools/playthrough.sh [--url <base>] [--from <checkpoint>] [--max-minutes N]
#
#   --url          game URL, default http://localhost:5174/?q=medium
#   --from         fresh (default) | resume | l4-docks | l7-heights | l10-slag | vault |
#                  l12-slagboss | l13-rivet | l16-arc | gauntlet | titan
#                  Checkpoints are written with dev cheats (tools/bot/checkpoints.js), then the
#                  page reloads without ?dev and everything after is played. The report says
#                  which kind of run it was.
#   --max-minutes  real-time limit, default 180
#   --story        take only Last Shift main quests through the completion card
#   --through-level N continue past the card when needed to reach level N
#   --archive-state  save progress.ndjson and state snapshots under --out
#   --boost N      multiply XP on a dedicated review save, excluding this run from pacing checks
#   --rejoin       with --from resume, continue a matching unfinished run in the same session
#   --keep-open    keep this browser session for inspection or a following --from resume
#   --reload-at N  reload the page N minutes in (checks that the run resumes from the save)
#   --out <dir>    default shots/playthrough/<run id>/ (git-ignored): report.json, summary.txt,
#                  and one screenshot per stall
#
# Uses its own agent-browser session ("playthrough-bot"; override with PLAYTHROUGH_SESSION).
# PLAYTHROUGH_CDP can point to a dedicated local test browser. Fresh and checkpoint starts
# reset the chosen slot, so never point this at a personal profile.
# Exit status: 0 Cratefall was handed in and the card shown, 2 stopped short, 1 runner error.
exec node "$(dirname "$0")/bot/run.mjs" "$@"
