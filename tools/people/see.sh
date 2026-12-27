#!/bin/bash
# pictures of the heads in the game's light: tools/people/see.sh OUT "{who:'man',yaw:35,light:'side'}" ... (see js/th/heads/test.js); needs tools/dev/hero/stay.cjs
o=$1; shift; J=(); for q in "$@"; do J+=("return await show($q)"); done
R=${R:-1} W=${W:-460} H=${H:-560} N=${N:-4} PAGE=js/th/heads/test.html "$(dirname "$0")/../dev/hero/s.sh" "$o" "${J[@]}"
