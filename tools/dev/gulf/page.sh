#!/bin/bash
# One page that stays open (tools/dev/sukhothai/stage.mjs), with the helpers of look.sh in it: a picture costs seconds.
#   page.sh open PLACE [--train]      the place on the real land
#   page.sh shot out.png [--w 860 --h 500 --n 2] "js" "js" ...      page.sh again (after a change in the code)      page.sh close
port=${PORT:-8811} d=$(dirname "$0") S=$d/../sukhothai/stage.mjs keep=/tmp/gulf-page-${PORT:-8811}
c=$1; shift
[ $c = shot ] || (cd "$d/../../.." && node tools/places.mjs >/dev/null) # the pads of the places, for the workers; js/th/list.js is not to be committed
pre() { node "$S" shot x --port $port "= $(sed -n "s/^pre+\?='\(.*\)'$/\1/p" "$d/look.sh")$(cat $keep.train 2>/dev/null)" | grep -v '^null\|^undefined\|queue'; }
case $c in
  open)
    rm -f $keep.train
    echo "$@" >$keep.place
    [ "$2" = --train ] && echo 'await (await import("/gulf/tools/dev/gulf/train.js")).default(P);' >$keep.train
    node "$S" shot x --port $port close >/dev/null 2>&1
    setsid nohup node "$S" open "../gulf/js/th/view.html?place=$1&land=1" $port </dev/null >$keep.log 2>&1 &
    sleep 3; pre ;;
  again) exec "$0" open $(cat $keep.place) ;; # a new browser: the workers' store keeps old modules through a reload
  close) node "$S" shot x --port $port close >/dev/null 2>&1 ;;
  shot) o=$1; shift; node "$S" shot "$o" --port $port --w 860 --h 500 "$@" ;;
esac
