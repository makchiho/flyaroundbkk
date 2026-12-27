// In the page, from tools/play.js: the boat round Ayutthaya.  const T = await import('/ayutthaya/tools/dev/ayutthaya/afloat.mjs')
//   T.where()        where its four boats are, and where the player is
//   T.on(no)         on to boat `no`, wherever it is, on a seat
//   T.at('Phanan')   seconds until a boat lies at that stop, and which
import { transit } from '../../../js/th/transit/index.js';
import { boat, aboard } from '../../../js/th/transit/ride.js';
import { play } from '../../../js/play/index.js';
import { toCountry, toScene } from '../../../js/land/frame.js';
const line = () => transit.boats.find((v) => v.id === 'ayutthaya');
export function where() {
  const v = line(), t = transit.time(), out = []; // prettier-ignore
  v.each(t, (no, way, k, s, sp) => {
    const p = v.place(way, s, { v });
    out.push([no, way, Math.round(p.E), Math.round(p.N), +sp.toFixed(1), v.ahead(no, way, t)[0]?.station.en]);
  });
  return JSON.stringify({ out, me: play.me && toCountry(play.me.x, play.me.z).map(Math.round), y: play.me?.y, mode: play.mode, offer: play.offer?.en, trip: transit.riding?.()?.trip.key });
}
export function on(no, seat = true) {
  const v = line(), way = v.where(no, transit.time())[0]; // prettier-ignore
  aboard(boat(v, no, way), { part: 0, seat });
  return where();
}
export function at(name) {
  const v = line(), q = v.stations.find((s) => s.en.includes(name)); // prettier-ignore
  return JSON.stringify(v.arrivals(q, transit.time(), 4).map((a) => [a.no, Math.round(a.in)]));
}
/** on the pontoon of a stop */
export function pier(name) {
  const q = line().stations.find((s) => s.en.includes(name)), d = q.jetty + 3, [x, z] = toScene(q.E0 + Math.cos(q.out) * d, q.N0 + Math.sin(q.out) * d); // prettier-ignore
  play.enter('foot', { x, z, y: 4, yaw: Math.PI / 2 - q.out });
  return where();
}
