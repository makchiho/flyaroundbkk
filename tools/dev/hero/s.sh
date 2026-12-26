#!/bin/bash
# see stay.cjs
out=$1; shift
python3 - "$out" "$@" <<'P' | curl -s --max-time ${WAIT:-280} --data-binary @- http://127.0.0.1:${PORT:-8811}/
import sys,json,os
e=os.environ
o={'out':sys.argv[1],'js':sys.argv[2:],'w':int(e.get('W',480)),'h':int(e.get('H',600)),'n':int(e.get('N',4)),'again':bool(e.get('R'))}
if e.get('PAGE'):o['page']=e['PAGE']
print(json.dumps(o))
P
