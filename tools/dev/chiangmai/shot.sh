#!/bin/bash
# shot.sh PORT /abs/out.png "js" "js" ...: pictures from the page that live.mjs keeps open
port=$1 out=$2; shift 2
python3 -c 'import json,sys;print(json.dumps({"out":sys.argv[1],"list":sys.argv[2:]}))' "$out" "$@" | curl -s --max-time 600 --data-binary @- "http://127.0.0.1:$port/"
