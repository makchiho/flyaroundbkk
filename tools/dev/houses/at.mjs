// For play.js: sets one down at a point of a place of js/th, in metres of the place, and lets everything near come.
//   js=return (await import('/houses/tools/dev/houses/at.mjs')).put('ko-samet',7.6,-5.4,219)
import { site } from '../../../js/th/site.js';
import { toScene } from '../../../js/land/frame.js';
let S, of;
export async function put(name, x, z, yaw = 0, y = 2) {
  if (of !== name) ((of = name), (S = site((await import(`../../../js/th/${name}/place.js`)).place)), (S.level = (await import(`../../../js/th/${name}/place.js`)).place.level ?? 0)); // prettier-ignore
  const [X, Z] = toScene(...S.toCountry(x, z));
  window.walk.put(X, Z, 0, S.level + y);
  Object.assign(window.camera, {});
  await window.T.settle(150);
  return where(yaw);
}
export function where() {
  const { me } = window.play,
    o = toScene(0, 0),
    [x, z] = S.toPlace(me.x - o[0], o[1] - me.z);
  return JSON.stringify({ x: +x.toFixed(2), y: +(me.y - S.level).toFixed(2), z: +z.toFixed(2), mode: window.play.mode, act: window.walk.body.act, offer: window.play.offer?.say?.en || window.play.offer?.en });
} // prettier-ignore
