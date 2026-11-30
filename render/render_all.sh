#!/bin/sh
# Render every exercise clip into assets/demos/. Usage: render/render_all.sh [exercise ...]
set -e
cd "$(dirname "$0")/.."
B=${BLENDER:-~/Applications/Blender.app/Contents/MacOS/Blender}
node render/export_demos.mjs > render/out/demos.json 2>/dev/null
for ex in ${@:-$(node -e "console.log(Object.keys(require('./render/out/demos.json')).join(' '))")}; do
  "$B" -b --python render/render_demo.py -- render/out/human.blend render/out/demos.json "$ex" "$PWD/render/out/$ex.mp4" > render/out/$ex.log 2>&1
  cp "render/out/$ex.mp4" "assets/demos/$ex.mp4" && echo "done $ex"
done
