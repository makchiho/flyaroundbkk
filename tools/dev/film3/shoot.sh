#!/bin/bash
# Films a scene with other players in it: tools/dev/film3/shoot.sh NAME SCENE "last step" play.js options...
#   tools/dev/film3/shoot.sh fly fly "film=120" --at 100.4925,13.7395,-40 --hour 17.6 --clear --w 1280 --h 720
# SCENE: a file of scenes/, one step a line (steps as in tools/dev/play.js, but a line may hold ;). "film=N words": N pictures a 30th of a second apart into
# $THAI/shots/NAME1.mp4, the name tags beside it in NAME1.names (they are drawn on in the cut), pictures 0, 20, 40 ... as NAME1-K.jpg to look at at once.
# The other players come through the server of tools/dev/online/server.sh; from freeze() on everybody's time is that of the film. First "film=2" at --w 960 --h 540.
S=${THAI:-$HOME/thai}
H=$(cd "$(dirname "$0")" && pwd)
N=$1 F=$2 L=$3
shift 3
curl -s -m 2 -o /dev/null localhost:8791/day || "$H/../online/server.sh" start
cd "$S" || exit 1
rm -f "$S/shots/$N.log" "$S/shots/${N}1"[.-]*
NODE_PATH=$(npm root -g) setsid nohup timeout 5400 node "$H/filmplay.js" main "$S/shots/$N.png" --most 85 "$@" --blocks '&online=8791&hud' --js "$(cat "$H/friends-f.js" "$H/friends-film.js")" "$(cat "$H/scenes/$F.txt"; echo "$L")" >"$S/shots/$N.log" 2>&1 </dev/null &
echo "$S/shots/$N.log"
