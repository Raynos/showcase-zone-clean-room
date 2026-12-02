#!/usr/bin/env bash
# From the repository root, pass a running Vite test server URL.
set -euo pipefail
base_url="${1:-http://127.0.0.1:5197}"
export AGENT_BROWSER_SESSION="${HIGHLAND_SESSION:-highland-landscape-$$}"
export AGENT_BROWSER_INIT_SCRIPTS="$PWD/tools/golden/init.js"
dest="$PWD/docs/highland/captures"
mkdir -p "$dest"
trap 'agent-browser close >/dev/null 2>&1 || true' EXIT
agent-browser open about:blank >/dev/null
agent-browser set viewport 1440 900 1 >/dev/null
shots=(instrument-court loaded-forks foundry-approach freight-salvage)
if (( $# > 1 )); then shots=("${@:2}"); fi
for shot in "${shots[@]}"; do
  agent-browser open "$base_url/?golden&dev&q=high&s=$shot" >/dev/null
  cat tools/golden/lib.js tools/highland/frames.js | agent-browser eval --stdin >/dev/null
  agent-browser eval "GOLDEN.start('$shot')" >/dev/null
  state=idle
  for _ in $(seq 1 135); do
    state=$(agent-browser eval 'GOLDEN.status' | tr -d '"')
    [[ "$state" = done || "$state" = error ]] && break
    sleep 1
  done
  if [[ "$state" != done ]]; then agent-browser eval 'GOLDEN.error'; exit 1; fi
  agent-browser screenshot --screenshot-format jpeg --screenshot-quality 89 "$dest/$shot.jpg" >/dev/null
done
