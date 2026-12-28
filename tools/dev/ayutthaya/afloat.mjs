// In the page, from tools/play.js: the boat round Ayutthaya.  const T = await import('/ayutthaya/tools/dev/ayutthaya/afloat.mjs')
//   T.where()        where its four boats are, and where the player is
//   T.on(no)         on to boat `no`, wherever it is, on a seat
//   T.at('Phanan')   seconds until a boat lies at that stop, and which
import * as solid from '../../../js/play/solid.js';
import { transit } from '../../../js/th/transit/index.js';
import { boat, aboard } from '../../../js/th/transit/ride.js';
import { play } from '../../../js/play/index.js';
import { toCountry, toScene } from '../../../js/land/frame.js';
let id = 'ayutthaya';
/** the other line round the island: T.use('ayutthaya-round') */
export const use = (which) => (id = which);
const line = () => transit.boats.find((v) => v.id === id);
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
/** waits until a boat lies at a stop and steps to its door. Start the job at that stop: no frame is drawn while a script waits, so a pier
 *  one is only just set down at is not built yet, and one falls through */
export async function meet(name) {
  const v = line(), best = v.stations.filter((q) => q.en.includes(name)).flatMap((q) => v.arrivals(q, transit.time(), 4).map((a) => [a.in, q])).filter((a) => a[0] > 8).sort((a, b) => a[0] - b[0])[0]; // prettier-ignore
  const q = best[1], until = transit.time() + best[0] + 6;
  while (transit.time() < until) await new Promise((r) => setTimeout(r, 500));
  // to the edge, before the door
  const w = Array.from({ length: line().boats }, (_, no) => no).map((no) => { const [way, s] = v.where(no, transit.time()); return v.place(way, s, { v }); }).sort((a, b) => Math.hypot(a.E - q.E0, a.N - q.N0) - Math.hypot(b.E - q.E0, b.N - q.N0))[0]; // prettier-ignore
  const d = v.boat.door[0], side = q.jetty + 4.6, E = w.E + Math.cos(w.a) * d, N = w.N + Math.sin(w.a) * d, off = side - ((E - q.E0) * Math.cos(q.out) + (N - q.N0) * Math.sin(q.out)); // prettier-ignore
  const [x, z] = toScene(E + Math.cos(q.out) * off, N + Math.sin(q.out) * off);
  play.enter('foot', { x, z, y: solid.ground(x, z, 5).y + 0.05, yaw: Math.PI / 2 - q.out });
  await new Promise((r) => setTimeout(r, 1500));
  return q.en + ' ' + where();
}
/** heights across the pontoon of a stop, from the water to the land: is there a deck one can stand on? */
export async function deck(id, name) {
  const v = transit.boats.find((v) => v.id === id), q = v.stations.find((s) => s.en.includes(name)), [x0, z0] = toScene(q.E0 + Math.cos(q.out) * (q.jetty + 3), q.N0 + Math.sin(q.out) * (q.jetty + 3)); // prettier-ignore
  play.enter('foot', { x: x0, z: z0, y: 6, yaw: Math.PI / 2 - q.out });
  const seen = [];
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 2500));
    seen.push(+play.me.y.toFixed(2));
  }
  const rows = [];
  for (let d = -4; d <= q.jetty + 9; d += 1) {
    const [x, z] = toScene(q.E0 + Math.cos(q.out) * d, q.N0 + Math.sin(q.out) * d), g = solid.ground(x, z, 5); // prettier-ignore
    rows.push([d, +g.y.toFixed(2), g.kind]);
  }
  return JSON.stringify({ q: { en: q.en, own: q.own, jetty: q.jetty, berth: q.berth }, seen, rows });
}
/** waits until a boat of the round lies at a stop */
export async function lies(name) {
  const v = line(), q = v.stations.find((s) => s.en.includes(name)), a = v.arrivals(q, transit.time(), 4).map((a) => a.in).filter((s) => s > 3).sort((a, b) => a - b)[0]; // prettier-ignore
  const end = transit.time() + a + 12;
  while (transit.time() < end) await new Promise((r) => setTimeout(r, 500));
  return where();
}
/** goes on with the game, step by step, for some seconds or until the boat one rides in lies at a stop; so camera and bodies keep up */
export async function sail(to) {
  const t0 = transit.time(), v = line(), q = typeof to === 'string' && v.stations.find((s) => s.en.includes(to)); // prettier-ignore
  for (;;) {
    const s = transit.time() - t0;
    if (q ? Math.hypot(play.me.x + 0 - toScene(q.E, q.N)[0], play.me.z - toScene(q.E, q.N)[1]) < 9 && s > 20 : s > to) break;
    if (s > 560) return 'never came: ' + where();
    T.step(1 / 30);
    await new Promise((r) => setTimeout(r, 25));
  }
  return Math.round(transit.time() - t0) + ' s ' + where();
}
/** stands on the boat whose next stop is this one on the way down the river, at most so many seconds before it is there */
export async function bow(name, before = 60) {
  for (let i = 0; i < 1600; i++) {
    const v = line(), t = transit.time(); // prettier-ignore
    for (const no of Array.from({ length: line().boats }, (_, no) => no)) {
      const [way, s] = v.where(no, t), a = v.ahead(no, way, t)[0];
      if (way !== -1 || !a?.station.en.includes(name)) continue;
      const p = v.place(way, s, { v }), far = Math.hypot(p.E - a.station.E0, p.N - a.station.N0);
      if (far > before * 5) continue;
      aboard(boat(v, no, way), { part: 0, seat: false });
      return no + ', ' + Math.round(far) + ' m to go';
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return 'none ' + where();
}
/** on to a seat of the boat whose next stop is this one on the way up; waits until there is one */
export async function toward(name) {
  for (let i = 0; i < 1200; i++) {
    const v = line(), t = transit.time(), no = Array.from({ length: line().boats }, (_, no) => no).find((no) => { const [way] = v.where(no, t); return way === 1 && v.ahead(no, way, t)[0]?.station.en.includes(name); }); // prettier-ignore
    if (no !== undefined) return on(no);
    await new Promise((r) => setTimeout(r, 500));
  }
  return 'none ' + where();
}
/** the timetable is put forward so that a boat comes in at this stop in `s` seconds */
export function soon(name, s = 30) {
  const v = line(), t = transit.time(), a = v.arrivals(v.stations.find((q) => q.en.includes(name)), t, 1)[0]; // prettier-ignore
  v.phase -= a.in - s;
  return Math.round(a.in) + ' s';
}
