#!/bin/bash
# How long does the compiler of Windows (Direct3D) take for the sky's shaders? tools/dev/sky/windows.sh [SKY_FS FOG_FS ...]: name, verdict, ms.
# First: tools/dev/sky/glsl.mjs '' win (writes the shaders) and, once, tools/windows-shaders/run.sh (fetches the compiler into CACHE).
# Only numbers from a quiet machine count; the limit is 3000 ms.
S=${THAI:-$HOME/thai}; g=$S/work/sky/glsl; cd "${CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/flyaround-windows}/bin" || exit 2
rm -rf sky; mkdir sky
for f in $g/*.frag; do n=$(basename $f .frag); [ -f $g/$n.vert ] && cp $f sky/$n.f && cp $g/$n.vert sky/$n.v; done
[ $# = 0 ] && set -- $(ls sky/*.f | xargs -n1 basename | sed 's/\.f$//')
wine=${WINE:-$(command -v wine64 || command -v wine || ls /usr/lib/wine/wine64)}
env -i HOME="$HOME" PATH="$PATH" DISPLAY="$DISPLAY" WINEPREFIX="$PWD/../prefix" WINEDEBUG=-all WINEDLLOVERRIDES="d3dcompiler_47=n,b;mscoree=;mshtml=" LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=1 xvfb-run -a "$wine" compile.exe sky "$@" </dev/null 2>/dev/null | tr -d '\r'
