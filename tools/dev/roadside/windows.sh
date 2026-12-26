#!/usr/bin/env bash
# The shaders of the page that live.sh keeps open, through the compiler Windows uses (see tools/windows-shaders/run.sh, which must have
# run far enough once to fetch it).   windows.sh [part of a mesh's or program's name ...]   prints milliseconds and ok or FAILED
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
CACHE=${CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/flyaround-windows}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/shaders"
"$here/live.sh" js "$(cat <<'J'
const { renderer, scene } = await import(new URL('js/engine.js', document.baseURI).href), gl = renderer.getContext(), out = {};
scene.traverse((o) => {
  for (const m of [o.material, o.customDepthMaterial].flat()) {
    if (!m || !/roadside|road/.test(o.name + m.name)) continue;
    const p = renderer.properties?.get(m)?.currentProgram;
    if (p) out[(o.name || m.name).replace(/\W+/g, '_') + '-' + p.id] = gl.getAttachedShaders(p.program).map((s) => gl.getShaderSource(s));
  }
});
return out;
J
)" >"$work/all.json"
python3 -I - "$work" "$@" <<'P'
import json, sys, os
w = sys.argv[1]
t = open(w + '/all.json').read()
d = json.loads(t[t.index('{'):])
n = [k for k in d if not sys.argv[2:] or any(a in k for a in sys.argv[2:])]
for k in n:
    v, f = sorted(d[k], key=lambda s: 'gl_Position' not in s)
    open(f'{w}/shaders/{k}.v', 'w').write(v)
    open(f'{w}/shaders/{k}.f', 'w').write(f)
open(w + '/shaders/names.txt', 'w').write('\n'.join(n) + '\n')
P
cp -r "$CACHE/bin/." "$work/"
cd "$work"
# shellcheck disable=SC2046
xvfb-run -a bash -c 'env -i DISPLAY="$DISPLAY" XAUTHORITY="$XAUTHORITY" "$@"' _ HOME="$HOME" PATH="$PATH" WINEPREFIX="$CACHE/prefix" WINEDEBUG=-all \
  WINEDLLOVERRIDES="d3dcompiler_47=n,b;mscoree=;mshtml=" LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=1 \
  "${WINE:-$(command -v wine64 || echo /usr/lib/wine/wine64)}" compile.exe shaders $(cat shaders/names.txt) </dev/null | tr -d '\r'
