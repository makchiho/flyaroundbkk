#!/bin/bash
# The same moment on the screens of two players, side by side: tools/dev/online/two.sh /abs/out.png [walk] [seat] [drive]
# Each word is a row of the picture. Needs the page server on 8800 (tools/dev/setup.sh). Two to five minutes: the shaders of both halves are made ready
# first. The checkout has to be called `online` in $THAI; change CO if it is not. Text on the console: who sees whom, how far away, drawn how.
S=${THAI:-$HOME/thai}
H=$(cd "$(dirname "$0")" && pwd)
out=${1:?where to, e.g. $HOME/thai/shots/two.png}
shift
"$H/server.sh" start || exit 1
help='
window.nap = (ms) => new Promise((r) => setTimeout(r, ms));
window.tellme = (w) => both(async (p, i) => console.log(w, i, p.online.state, JSON.stringify(p.online.levels), JSON.stringify(p.online.near.map((o) => ({ n: o.name.en, d: +o.d.toFixed(2), v: o.vehicle })))));
window.meet = async () => { for (let k = 0; k < 60; k++) { let n = 0; await both(async (p) => { n += p.online.near.length > 0; }); if (n === 2) return; await nap(250); } };
window.ready ??= (async () => {
  await both(async (p, i) => { p.go({ E: p.E0 + i * 1.6, N: p.N0, yaw: 0, v: 0, mode: "foot" }); p.camera({ back: 4.2, up: 1.7, yaw: i ? -0.6 : 0.6 }); });
  await both(async (p) => p.garage());
  await both(async (p) => p.see(1));
})();
await window.ready; await meet();'
row() {
  case $1 in
    walk) echo "$help"'
await both(async (p) => p.go({ v: 1.4 })); await nap(2500);
await both(async (p, i) => { if (i === 0) p.online.say(p.online.groups[0].say[0]); }); await nap(700);
await tellme("walk"); await both(async (p) => p.see(1));' ;;
    seat) echo "$help"'
await both(async (p, i) => p.go(i ? { mode: "foot", E: p.E0 + 2, N: p.N0 + 60, v: 0 } : { E: p.E0, N: p.N0 + 60, yaw: 0, v: 0, mode: "drive", id: "tuktuk", colour: [0.02, 0.15, 0.5] }));
await nap(2500); await both(async (p, i) => { if (i === 1) p.online.sit(p.online.near[0].id); }); await nap(1500);
await both(async (p, i) => { if (i === 0) p.go({ v: 6, turn: 0.05 }); p.camera({ back: 5, up: 2.2, yaw: i ? -2.4 : 2.4 }); }); await nap(2500);
await tellme("seat"); await both(async (p) => p.see(2));' ;;
    drive) echo "$help"'
await both(async (p, i) => { if (i && p.play.mode === "guest") p.play.enter("foot"); });
await both(async (p, i) => { p.go({ mode: "drive", id: i ? "scooter" : "tuktuk", colour: i ? [0.5, 0.03, 0.02] : [0.02, 0.15, 0.5], E: p.E0 + i * 3, N: p.N0 + 120, yaw: 0, v: 12, turn: 0 }); p.camera({ back: 7, up: 2.4, yaw: i ? -0.7 : 0.7 }); });
await nap(5000); await tellme("drive"); await both(async (p) => p.see(2));' ;;
  esac
}
rows=()
for r in "${@:-walk}"; do rows+=("$(row "$r")"); done
[ $# = 0 ] && rows=("$(row walk)" "$(row seat)")
node "$S/tools/page.js" "${CO:-online}" "$out" "js/play/online/test.html?online=8791" --w 1000 --h 460 --n 1 --max 300 "${rows[@]}"
"$H/server.sh" stop
