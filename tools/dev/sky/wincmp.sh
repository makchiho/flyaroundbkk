#!/bin/bash
# wincmp.sh OUT DIR_A DIR_B [names] : milliseconds of the programs of two folders (wincol.cjs) in the compiler of Windows, in turn, twice.
# Needs what tools/windows-shaders/run.sh fetches, and a display without a key: Xvfb :97 -ac &   Only a quiet machine gives true numbers:
# compare with SKY_FS (windows.sh), 1.3 s on a good day
out=$1; A=$2; B=$3; shift 3; C=${CACHE:-$HOME/.cache/flyaround-windows}; w=$(mktemp -d); cp -r $C/bin/. $w/; cp -r $A $w/a; cp -r $B $w/b
sed -i '/GL_ANGLE_multi_draw/d' $w/a/*.v $w/b/*.v; cd $w
c() { env -i HOME="$HOME" PATH="$PATH" DISPLAY=${DISPLAY:-:97} WINEPREFIX=$C/prefix WINEDEBUG=-all WINEDLLOVERRIDES="d3dcompiler_47=n,b;mscoree=;mshtml=" LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=1 $(command -v wine64 || command -v wine) compile.exe "$@" </dev/null 2>/dev/null | tr -d '\r' | grep -E '^[0-9]+ \S+ (ok|FAILED)'; }
N=${*:-$(cat a/names.txt)}; : > $out
for r in 1 2; do c a $N | sed 's/^/A /' >> $out; c b $N | sed 's/^/B /' >> $out; done; echo done >> $out
