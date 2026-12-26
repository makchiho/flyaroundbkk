#!/bin/bash
# tools/dev/ayutthaya/plan.sh chai|maha|sans|yai|sam [RADIUS] : the ground plan from the open map in the frame of the place (x right, z towards you) -> S/shots/ayutthaya-plan-NAME.png and .json
S=${THAI:-$HOME/thai}
declare -A P=([chai]=chaiwatthanaram [maha]=mahathat-ayutthaya [sans]=si-sanphet [yai]=yai-chai-mongkhon [sam]=sam-yot)
f="$(dirname "$0")/../../../js/th/${P[$1]:?which place?}/place.js"
v() { sed -n "s/^ *$1: \([0-9.]*\),.*/\1/p" "$f"; }
exec python3 "$S/tools/plan.py" "$(v lon)" "$(v lat)" "${2:-140}" "$S/shots/ayutthaya-plan-$1.png" --yaw "$(v yaw)"
