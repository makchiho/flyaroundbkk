// How far the camera is from the eyes of the player's own body, in metres, over some steps of the game: aboard it should be next to nothing.
//   js=return (await import('/NAME/tools/dev/ayutthaya/eyes.mjs')).apart(60)
import { play } from '../../../js/play/index.js';
import * as camera from '../../../js/play/camera.js';
export function apart(n = 1) {
  const L = [];
  for (let i = 0; i < n; i++) {
    if (n > 1) T.step(1 / 30);
    const v = camera.view, e = play.hero?.points?.eyes, p = play.at?.() ?? play.body, r = (q) => +q.toFixed(2); // prettier-ignore
    L.push({ d: e ? r(Math.hypot(v.x - (e.x ?? e[0]), v.y - (e.y ?? e[1]), v.z - (e.z ?? e[2]))) : null, eyes: v.eyes, me: [play.me.x, play.me.z].map(r), cam: [v.x, v.z].map(r), body: p && [p.x, p.z].map((q) => q && r(q)) }); // prettier-ignore
  }
  return JSON.stringify(n > 4 ? [L[0], L[n >> 1], L[n - 1]] : L);
}
/** pictures aboard something under way: play.js moves the boat with the clock between its frames, which take seconds here, and leaves the camera behind. After this it steps first and then only draws, like the page */
export function steady() {
  const { E, C } = B;
  T.settle = async () => {};
  T.draw = (n) => {
    for (let i = 0; i < 8; i++) T.step(1 / 60);
    for (let k = 0; k < n; k++) E.frame(k ? 0 : 0.016, C.t, C.d);
    return { calls: E.stat.calls, tris: E.stat.tris };
  };
}
