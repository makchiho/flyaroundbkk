#!/bin/bash
# views.sh CHECKOUT OUT [extra arguments of render.js]: the five places of Bangkok by which it is judged that the city still looks as it did.
# Before: views.sh bkk before   (setup.sh puts the live city there)   After: views.sh frames after   Then: compare.py before after
S=${THAI:-$HOME/thai}
node "$S/tools/render.js" "$1" "$S/shots/$2.png" --lite --n 4 --w 800 --h 450 "${@:3}" \
  "100.5398,13.7440,420,30,18,20 @10.5 ratchaprasong" \
  "100.5095,13.7405,160,-60,8,8 @20.5 yaowarat" \
  "100.4889,13.7437,420,-120,9,34 @17.4 wat-arun" \
  "100.6040,13.6690,900,20,25,0 @8 bangna" \
  "100.5290,13.7270,5200,-20,14,60 @17.9 skyline"
