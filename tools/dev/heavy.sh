#!/bin/bash
# heavy.sh COMMAND ... : runs something that computes for more than half a minute or needs more than 700 MB, politely.
# Two at a time for everybody together and one at a time for each builder (told by the folder it is started from), at low priority,
# and only while 2.5 GB are free.
D=$(cd "$(dirname "$0")" && pwd)/slots; mkdir -p "$D"
who=${PWD##*/}; case $who in work/*) who=${who#work/};; esac; who=${who%%/*}; case $who in land) who=landdata;; map) who=mapdata;; esac
exec 8>"$D/of-${who//[^a-z]/}"; flock 8
while :; do
  for i in 0 1; do
    exec 9>"$D/heavy$i"
    if flock -n 9; then
      if [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -gt 2500 ]; then exec nice -n 12 "$@"; fi
      flock -u 9
    fi
  done
  sleep 2
done
