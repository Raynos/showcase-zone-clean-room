#!/bin/bash
# round.sh <outdir>   one blind-critic round: the twelve cameras, two sheets, a fresh critic's answer in <outdir>/critic.txt.
# NO_CRITIC=1 stops after the sheets. The critic is the codex CLI, read-only, given only the two sheets and prompt.txt.
# The step passes when two rounds in a row name nothing from the prompt's hunt list (docs/REMASTER-MANUAL.md, step 6).
set -u
ROOM="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$(mkdir -p "$1" && cd "$1" && pwd)"
export GOLDEN_SESSION="${GOLDEN_SESSION:-critic}"
cd "$ROOM" && tools/golden.sh 2 11 8 5 6 17 --out "$OUT" 2>&1 | grep -i "fail\|error"
tools/critic/shoot.sh "$OUT" 72-n-physics 74-n-hover 92-v-logic 93-v-combat 113-t-hover-c 114-t-slag-a
cd "$OUT" || exit 1
i=0
for f in 02-first-frame 11-plumb-heights-vista 08-crate-fields-fight 05-dialogue-closeup 06-town-night 17-storm-beacon 72-n-physics 74-n-hover 92-v-logic 93-v-combat 113-t-hover-c 114-t-slag-a; do
  i=$((i + 1))
  [ -f "$f.jpg" ] || { echo "missing $f.jpg"; exit 1; }
  magick "$f.jpg" -resize '500x1087!' -font "/System/Library/Fonts/Supplemental/Arial Bold.ttf" -pointsize 36 -fill white -stroke black -strokewidth 2 -annotate +16+96 "$i" "tile-$(printf %02d $i).png"
done
magick montage tile-0[1-6].png -tile 3x2 -geometry +4+4 -quality 88 hero.jpg
magick montage tile-0[7-9].png tile-1[0-2].png -tile 3x2 -geometry +4+4 -quality 88 more.jpg
rm -f tile-*.png
[ -n "${NO_CRITIC:-}" ] && { echo "sheets: $OUT/hero.jpg $OUT/more.jpg"; exit 0; }
codex exec --skip-git-repo-check -s read-only -i hero.jpg -i more.jpg - < "$ROOM/tools/critic/prompt.txt" > critic.txt 2> critic.err
echo "critic: $OUT/critic.txt"
