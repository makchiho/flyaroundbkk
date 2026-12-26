#!/bin/bash
# What the sound needs beside tools/dev/setup.sh: a real Web Audio for Node, in $HOME/thai/work/sound. Once; safe to run again.
set -e
W=${THAI:-$HOME/thai}/work/sound
mkdir -p "$W/nwa" "$W/pw"
cd "$W/nwa"
[ -d node_modules/node-web-audio-api ] || (npm init -y >/dev/null && npm i --silent node-web-audio-api@2)
# its library wants this one to be there, though nothing is ever played through it
if ! ldconfig -p | grep -q libpipewire-0.3 && [ ! -d "$W/pw/x" ]; then
  cd "$W/pw"
  # a fresh machine has no lists of packages
  apt-cache show libpipewire-0.3-0t64 >/dev/null 2>&1 || apt-get update -qq >/dev/null 2>&1 || true
  apt-get download libpipewire-0.3-0t64 libspa-0.2-modules >/dev/null
  for f in *.deb; do dpkg -x "$f" x; done
fi
python3 -c 'import numpy, scipy, matplotlib' || python3 -m pip install -q --break-system-packages numpy scipy matplotlib
. "$(dirname "${BASH_SOURCE[0]}")/env.sh" 2>/dev/null || true
echo "ready: $W"
