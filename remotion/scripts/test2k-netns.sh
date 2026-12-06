#!/bin/bash
# 5-frame 2K test: same netns pattern as stills-netns.sh, but render-frames.mjs
# (scale 1.3333 => 1440x2560) for single-frame ranges spread across the video.
# Usage: scripts/test2k-netns.sh <bundleDir> <framesDir> <frames "70,600,...">
set -e
BUNDLE="$1"; FDIR="$2"; FRAMES="$3"
export TEMP=/home/hatch/workspace/molasses-short/remotion/tmp/remotion-tmp TMP=/home/hatch/workspace/molasses-short/remotion/tmp/remotion-tmp REMOTION_TMP=/home/hatch/workspace/molasses-short/remotion/tmp/remotion-tmp
export CHROME_BIN=/home/hatch/workspace/vasa-short/tmp/chrome/chrome-headless-shell-linux64/chrome-headless-shell
unshare -U -n --map-root-user bash -c '
ip link set lo up
python3 -m http.server 8931 --bind 127.0.0.1 --directory "$0" >/tmp/http8931.log 2>&1 &
SRV=$!
sleep 1
for f in ${3//,/ }; do
  echo "=== frame $f ==="
  SERVE_URL=http://127.0.0.1:8931 node scripts/render-frames.mjs "$1" "$f-$f" MolassesShort
done
kill $SRV
' "$BUNDLE" "$FDIR" "unused" "$FRAMES"
