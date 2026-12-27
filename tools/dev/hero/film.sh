#!/bin/bash
# The player from behind as a sheet of pictures, six a second, read like a book: tools/dev/hero/film.sh OUT [ground|stairs] [outfit] [from second] [seconds]
# needs stay.cjs, see there
out=$1 kind=${2:-ground} wear=${3:-day} from=${4:-0} long=${5:-4}
q=("(0,eval)(await (await fetch('/hero/tools/dev/hero/film.js')).text()); await film.start('$kind','$wear'); for (let i = 0; i < $from * 6; i++) await film.next(0); await film.next()")
for ((i = 1; i < long * 6; i++)); do q+=("await film.next()"); done
W=${W:-300} H=${H:-440} N=${N:-8} R=1 "$(dirname "$0")/s.sh" "$out" "${q[@]}"
