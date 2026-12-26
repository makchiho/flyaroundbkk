#!/bin/bash
# Pictures of sky, light, haze, mist and stars over the real land in seconds, without a browser, a graphics card or a queue.
#   tools/dev/sky/sim.sh NAME "[{ name: 'Doi Pui, sunrise', lon: 98.895, lat: 18.83, up: 20, hour: 7, day: [2026, 12, 26], yaw: 105, pit: -4 }, ...]" [columns]
# writes $THAI/shots/NAME.png (THAI: $HOME/thai) with the numbers of the weather under each picture, and says if anything is not a number.
#   lon, lat, up (metres over the ground), yaw (0 north, clockwise), pit (up), fov, hour (Thailand), day [y, m, d]
#   w: 'live' (weather of the place, the season and the hour; the default) or clear, haze, rain, storm, mist, smoke as by hand
#   any field of js/sky/climate.js wins over it: mist: 1, hill: .9, smoke: 1, cover, sheet, rain, cu, cirrus, storms: [{ east, north, r, top, anvil }]
#   dry: 1   there is no data yet and it is not the sea
# W, H: size (480 x 270 is quick), T: threads (1). It runs the page's own js/sky, js/mod/weather.js and shaders (sim.mjs writes down every pass,
# sim.py draws them with Mesa's software rasteriser). The land is a height field with bumps for trees: no houses, roads, trees or rain of the game,
# no antialiasing over time (mist shows its grain) and no bloom. What it shows of sky and haze has agreed with the browser wherever both were looked at.
# Once: pip install moderngl pillow numpy; apt-get install -y libegl1 libgl1-mesa-dri libgles2
here=$(cd "$(dirname "$0")" && pwd); S=${THAI:-$HOME/thai}; d=$(mktemp -d); mkdir -p "$S/shots"
trap 'rm -rf "$d"' EXIT
export W=${W:-480} H=${H:-270}
node "$here/sim.mjs" "$d" "$2" || exit 1
LP_NUM_THREADS=${T:-1} LIBGL_ALWAYS_SOFTWARE=1 python3 "$here/sim.py" "$d" "$S/shots/$1.png" "${3:-2}"
