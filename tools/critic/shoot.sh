#!/bin/bash
# shoot.sh <outdir> <shot>...   shots from tools/critic/scenes.js at phone size (402x874@2), as JPEG.
# Needs the test server on port 5174: npx vite --config vite.test.config.ts. Do not edit source while it runs.
# NOHUD=1 hides the HUD. EVAL="<js>" prints the last line of an expression evaluated in the page after each shot.
ROOM="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$1"; shift; mkdir -p "$OUT"
export AGENT_BROWSER_SESSION="${GOLDEN_SESSION:-critic}" AGENT_BROWSER_INIT_SCRIPTS="$ROOM/tools/golden/init.js"
agent-browser close >/dev/null 2>&1; agent-browser open about:blank >/dev/null 2>&1; agent-browser set viewport 402 874 2 >/dev/null 2>&1
for f in "$@"; do
  agent-browser open "http://localhost:5174/?golden&dev&q=${Q:-medium}&s=$f" >/dev/null 2>&1; sleep 1
  { echo '(() => {'; cat "$ROOM/tools/golden/lib.js" "$ROOM/tools/critic/scenes.js"; echo '})()'; } | agent-browser eval --stdin >/dev/null 2>&1
  agent-browser eval "GOLDEN.start('$f')" >/dev/null 2>&1
  for i in $(seq 1 240); do st="$(agent-browser eval "window.GOLDEN ? GOLDEN.status : 'noload'" 2>/dev/null | tr -d '"')"; case "$st" in done|error) break;; esac; sleep 0.5; done
  [ "$st" = done ] || echo "$f $st $(agent-browser eval "window.GOLDEN ? GOLDEN.error : ''" 2>/dev/null | cut -c1-160)"
  [ -n "$NOHUD" ] && agent-browser eval "document.getElementById('ui').style.visibility='hidden'" >/dev/null 2>&1
  [ -n "$EVAL" ] && agent-browser eval "$EVAL" 2>&1 | tail -1
  sleep 0.3; agent-browser screenshot "$OUT/$f.png" >/dev/null 2>&1; magick "$OUT/$f.png" -quality 88 "$OUT/$f.jpg"
done
agent-browser close >/dev/null 2>&1
