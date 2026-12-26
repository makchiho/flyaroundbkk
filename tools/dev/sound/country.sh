#!/bin/bash
# The sound in the real game without a browser, fifteen seconds at each of ten places (tools/sound/whole.mjs). A minute and 1.5 GB for each pair.
# country.sh [bkk|park|north|forest|beach|isan ...]; the sounds go to $W/whole-*.wav
. "$(dirname "$0")/env.sh"
cd "$R"
run() { echo "== $1, $2 o'clock"; tools/dev/heavy.sh node tools/sound/whole.mjs "$W/whole-$1.wav" "$2" "${@:3}" 2>&1 | grep -v '^stat' | cut -c1-600; python3 tools/dev/sound/alive.py "$W/whole-$1.wav"; }
for k in ${@:-bkk park north forest beach isan}; do
  case $k in
    bkk) run bkk 17.4 100.5347,13.7445,2 100.5130,13.7400,2 ;;
    park) run park 8 100.5413,13.7306,2 ;;
    north) run north 6.2 98.9870,18.7880,2 98.9200,18.8050,2 ;;
    forest) run forest 6 101.3700,14.4400,2 101.3900,14.4300,2 ;;
    beach) run beach 17 98.2950,7.8960,2 98.3000,7.8900,2 ;;
    isan) run isan 21 103.6500,16.0500,2 103.6600,16.0300,2 ;;
  esac
done
