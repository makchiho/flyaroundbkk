// Waits for the ferry of Chaiwatthanaram, for play.js: goes on with the game, picture by picture of nothing, until the round of the boats (125 s from
// landing to landing, the first 35 at rest) has come to a second, and tells where one is, in metres of the place, and what is offered.
//   js=return (await import('/NAME/tools/dev/ayutthaya/ferry.mjs')).until(20)
// spots(list of [x, z]) tells how high the ground is there and whether it is water; put(x, z) sets one down there.
import { site } from '../../../js/th/site.js';
import { toScene } from '../../../js/land/frame.js';
import { place } from '../../../js/th/chaiwatthanaram/place.js';
const S = site(place),
  f = (v) => +v.toFixed(2);
export function where() {
  const { me } = play,
    [E0, N0] = [toScene(0, 0)[0], toScene(0, 0)[1]],
    [x, z] = S.toPlace(me.x - E0, N0 - me.z);
  return JSON.stringify({ x: f(x), y: f(me.y - place.level), z: f(z), mode: play.mode, seat: !!play.transit.me?.seat, offer: play.offer?.say?.en || play.offer?.en, at: f(play.transit.time() % 125) }); // prettier-ignore
}
// the clock of the boats is everybody's and goes on by itself: this waits as long as it takes
export async function until(s) {
  const left = () => (s - (play.transit.time() % 125) + 125) % 125,
    end = performance.now() + left() * 1000;
  while (performance.now() < end) {
    T.step(1 / 30);
    await new Promise((r) => setTimeout(r, 25));
  }
  return where();
}
// the river from above, 5 m a letter: ~ water, # land above the quay, . land below it
export const plan = (x0 = -230, x1 = 230, z0 = 116, z1 = 250) => { const out = []; for (let z = z0; z <= z1; z += 4) { let l = String(z).padEnd(4); for (let x = x0; x <= x1; x += 5) { const [X, Z] = toScene(...S.toCountry(x, z)), g = solid.ground(X, Z, place.level + 1); l += g.kind === 'water' ? '~' : g.y > place.level ? '#' : '.'; } out.push(l); } return out.join('|'); }; // prettier-ignore
export const spots = (L) => JSON.stringify(L.map((p) => { const [x, z] = toScene(...S.toCountry(...p)), g = solid.ground(x, z, place.level + 1); return [...p, f(g.y - place.level), g.kind]; })); // prettier-ignore
export const put = (x, z, y = 2) => (window.walk.put(...toScene(...S.toCountry(x, z)), 0, place.level + y), where());
