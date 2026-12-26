# to be sourced: where the real Web Audio for Node lies, and where sounds are written
W=${THAI:-$HOME/thai}/work/sound
export NWA=$W/nwa LD_LIBRARY_PATH=$(ls -d "$W"/pw/x/usr/lib/*-linux-gnu 2>/dev/null)
R=$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)
