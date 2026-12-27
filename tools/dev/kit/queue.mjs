// In the page, from tools/play.js: in which order the models of a place are made after a jump there. Counted, not timed.
//   js=return (await import(new URL('tools/dev/kit/queue.mjs', document.baseURI).href)).watch('mahathat-ayutthaya')   before the jump
//   js=return (await import(...)).seen(x, z, 8)   some time after it: what stands within 8 m of x, z (metres of the place), as [number in the row, name, level]
import { Place } from '../../../js/th/kit/place.js';
let done = [],
  place = null,
  firm = 0; // how many were made when somebody could be put down
export function watch(id) {
  const { order, firm: ask } = Place.prototype;
  Place.prototype.order = function (what, a, f) {
    return order.call(this, what, a, (o) => {
      if (this.spec.id === id) ((place = this), done.push([what, ...a]));
      return f(o);
    });
  };
  Place.prototype.firm = function (x, z) {
    const yes = ask.call(this, x, z);
    if (yes && this.spec.id === id) firm ||= done.length;
    return yes;
  };
  return 'watching ' + id;
}
export function seen(x, z, r = 8) {
  if (!place) return 'nothing made yet';
  const y = place.ground(x, z) + 1.6,
    away = ({ box: b }) => Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[1] - y, 0, y - b[4]), Math.max(b[2] - z, 0, z - b[5])),
    rows = done.map(([what, k, l], i) => what === 'part' && away(place.parts[k]) < r && [i + 1, place.parts[k].name, l]).filter(Boolean); // prettier-ignore
  const all = done
    .map(([what, k, l]) => (what === 'part' ? place.parts[k].name + ' ' + l + ' ' + Math.round(away(place.parts[k])) : what))
    .join(', ');
  return {
    all,
    made: done.length,
    firm,
    finest: rows.filter((q) => q[2] === 2),
    plain: rows.filter((q) => q[2] === 1).map((q) => q[0]),
  };
}
/** jump on foot to a place of the country, as js/play/hud/panels.js does it, and draw until so many seconds have passed */
export async function leap(E, N, seconds = 100) {
  const get = (p) => import(new URL(p, document.baseURI).href),
    [{ play }, { toScene }] = await Promise.all(['js/play/index.js', 'js/land/frame.js'].map(get)),
    [x, z] = toScene(E, N);
  let n = 0,
    landed = null; // [steps, models] when the player stood there
  const from = performance.now(),
    entered = play.enter('foot', { x, z, yaw: 0, sudden: true, again: true, firm: true });
  while (performance.now() - from < seconds * 1000) {
    window.T.step(0.05);
    if (n % 4 === 0) window.T.draw(1);
    n++;
    if (!landed && firm) landed = [n, done.length];
    await new Promise((r) => setTimeout(r, 10));
  }
  return { entered, steps: n, landed, me: [play.me.x, play.me.y, play.me.z] };
}
