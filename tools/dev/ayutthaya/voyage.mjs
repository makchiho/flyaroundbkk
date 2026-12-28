// In the page, from tools/play.js: a boat line looked at from its boats without waiting for them. Their clock is that of the world and cannot be hurried, so the line is
// moved instead: js=return (await import('/ayutthaya/tools/dev/ayutthaya/voyage.mjs')).sit('ayutthaya-round', 600)   aboard, 600 s after leaving the first pier
import { transit } from '../../../js/th/transit/index.js';
import { boat, aboard } from '../../../js/th/transit/ride.js';
import { play } from '../../../js/play/index.js';
import { toCountry, toScene } from '../../../js/land/frame.js';
export function sit(id, s, seat = true) {
  const v = transit.boats.find((q) => q.id === id), t = transit.time(); // prettier-ignore
  v.phase = t - s;
  const [way, m, sp] = v.where(0, t), p = v.place(way, m, { v }); // prettier-ignore
  if (!transit.riding?.()) aboard(boat(v, 0, way), { part: 0, seat });
  return JSON.stringify({ way, m: Math.round(m), sp: +sp.toFixed(1), at: [Math.round(p.E), Math.round(p.N)], next: v.ahead(0, way, t)[0]?.station.en, mode: play.mode, riding: !!transit.riding?.() });
}
/** on the pontoon of a stop, `along` metres off its middle, looking out over the water (turn: degrees from that) */
export function pier(id, name, along = 0, turn = 0) {
  const q = transit.boats.find((v) => v.id === id).stations.find((s) => s.en.includes(name)), d = q.jetty + 3; // prettier-ignore
  const [x, z] = toScene(q.E0 + Math.cos(q.out) * d - Math.sin(q.out) * along, q.N0 + Math.sin(q.out) * d + Math.cos(q.out) * along);
  play.enter('foot', { x, z, y: 4, yaw: Math.PI / 2 - q.out + (turn * Math.PI) / 180 });
  return say();
}
/** where one is, what is offered, and the boats that lie near by for the taking */
export function say() {
  const { me } = play, L = play.vehicles.stands.filter((s) => Math.hypot(s.x - me.x, s.z - me.z) < 70).map((s) => [s.id, Math.round(Math.hypot(s.x - me.x, s.z - me.z)), s.rank]); // prettier-ignore
  return JSON.stringify({ at: toCountry(me.x, me.z).map(Math.round), y: +me.y.toFixed(2), mode: play.mode, offer: play.offer?.en, L });
}
/** takes the nearest boat that lies there for the taking */
export function beside() {
  const { me } = play, s = play.vehicles.stands.filter((s) => s.id === 'longtail').sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; // prettier-ignore
  play.enter('drive', { ride: { from: 'stand', v: s, id: s.id } });
  return say();
}
/** in a boat of one's own before the n-th thing of a kind ('table', 'barge', 'raft', 'house') of js/th/river-ID, so many metres out, looking at it past the bow */
export async function before(id, kind, n = 0, out = 26, aside = 30) {
  const { BANKS, KINDS } = await import('../../../js/th/ayutthaya/banks-data.js'), { site } = await import('../../../js/th/site.js'), { place } = await import(`../../../js/th/river-${id}/place.js`); // prettier-ignore
  const [, x, z, turn] = BANKS[id].rows.filter((r) => KINDS[r[0]] === kind)[n], a = (turn * Math.PI) / 180, S = site(place), f = (u, w) => S.toCountry(x + u * Math.cos(a) + w * Math.sin(a), z - u * Math.sin(a) + w * Math.cos(a)); // prettier-ignore
  const p = f(aside, out), q = f(0, 4), [X, Z] = toScene(...p); // prettier-ignore
  play.enter('foot', { x: X, z: Z, y: 3, yaw: 0 }); // out of the one before
  play.enter('drive', { ride: 'longtail', x: X, z: Z, yaw: Math.atan2(q[0] - p[0], q[1] - p[1]) });
  return say();
}
/** a boat of the line lies at its first pier now, `s` seconds after it came to rest there */
export function lies(id, s = 5) {
  transit.boats.find((q) => q.id === id).phase = transit.time() - s;
  return say();
}
