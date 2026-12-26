#!/bin/bash
# look.sh OUT view...: pictures of the checkout `frames` as it is now, from a copy, so that one can go on editing. Views as in render.js.
S=${THAI:-$HOME/thai}
mkdir -p "$S/frames-copy"
for f in js lib index.html style.css play.css load.jpg load.mp4; do rm -rf "$S/frames-copy/$f"; cp -a "$S/frames/$f" "$S/frames-copy/"; done
for f in data th; do [ -e "$S/frames-copy/$f" ] || cp -a "$S/frames/$f" "$S/frames-copy/"; done
node "$S/tools/render.js" frames-copy "$S/shots/$1.png" --lite --w 800 --h 450 --n 5 "${@:2}"
