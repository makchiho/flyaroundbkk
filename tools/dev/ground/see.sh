#!/bin/sh
# see.sh [-r] NAME "{E:..,N:..,up:1.7,yaw:0,pit:0,h:16}" ... : pictures from the page that stage.cjs keeps open -> $S/shots/NAME.png
# -r: a fresh page first, for changes outside js/shade/. A view can also be any piece of js. C: pictures across.
f=false
[ "$1" = -r ] && f=true && shift
n=$1
shift
node -e 'const [f,n,c,...v]=process.argv.slice(1);process.stdout.write(JSON.stringify({fresh:f==="true",name:n,across:+c,views:v}))' "$f" "$n" "${C:-2}" "$@" |
  curl -s --max-time ${M:-110} --data-binary @- "http://127.0.0.1:${PORT:-8811}/"
