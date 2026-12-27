// Who sits in the boats of a place: guests in the minds of js/th/folk, like the passengers of the trains. From afar they are people of the crowd, near by
// they have the player's own kind of body, look about, take pictures, and some wave to whoever stands on the bank. Only for the page.
//   board(P, boats)    boats: [{ key, pose(time) -> { p: [x, y, z], turn }, crew: [{ at: [x, y, z], role, base, stands }] }]   metres of the boat, its
//                      bow to +z; y: the feet
import { folk } from '../folk/index.js';
import { Person } from '../folk/mind.js';
import { dressFor, whoIs } from '../folk/cast.js';
import { clock, dice } from '../../play/online/clock.js';
import { play } from '../../play/index.js';
import { seller } from '../market/folk.js';
const { sin, cos, atan2, hypot, PI, floor } = Math;
const COME = 230, GO = 260, SEAT = 0.42; // prettier-ignore
function person(id, seed, c) {
  const row = new Float32Array(24);
  let k = 0;
  row.set(c.role === 'boatman' ? seller(seed) : dressFor(() => dice(seed, 4, k++), c.role, 'stand'), 12);
  row[8] = dice(seed, 5);
  row[10] = c.stands ? 2 : 3;
  const p = new Person(id, row, 0, whoIs(row, 12, row[8], c.role === 'boatman' ? 'market' : c.role, folk.region?.() ?? 'central'), [0, 0, 0]);
  Object.assign(p, { a: null, base: c.base ?? null, ridden: true, mute: true, place: [0, 0, 0], dry: true });
  if (!c.stands) p.seat = SEAT;
  folk.minds.guests.set(id, p);
  return p;
}
function leave(p) {
  p.gone = true;
  folk.close?.forget(p);
  folk.minds.guests.delete(p.id);
}
export function board(P, boats) {
  const on = boats.map(() => null);
  const empty = (i) => (on[i]?.forEach(leave), (on[i] = null));
  const step = (dt, eye) => {
    if (P.state === 'gone' || P.hidden) {
      boats.forEach((_, i) => empty(i));
      if (P.state === 'gone') folk.carried.splice(folk.carried.indexOf(step), 1);
      return;
    }
    if (!folk.minds) return;
    const t = clock.time(), me = play.me; // prettier-ignore
    boats.forEach((b, i) => {
      const { p: o, turn } = b.pose(t), [X, Z] = P.toScene(o[0], o[2]), d = hypot(X - eye.x, Z - eye.z); // prettier-ignore
      if (o[1] < -20 || d > (on[i] ? GO : COME)) return empty(i);
      on[i] ??= b.crew.map((c, k) => person(`${P.spec.id} ${b.key} ${k}`, i * 97 + k * 31 + 5, c));
      const a = (turn * PI) / 180 + P.site.turn, s = sin(a), c = cos(a), yaw = PI / 2 - atan2(-c, s); // prettier-ignore
      on[i].forEach((p, k) => {
        const [x, y, z] = b.crew[k].at;
        p.x = X + c * x + s * z;
        p.z = Z - s * x + c * z;
        p.y = P.y0 + o[1] + y;
        p.yaw = p.home = yaw;
        p.place = [p.x, p.y, p.z];
        p.along = play.mode === 'aboard' && d < 7; // see js/th/folk/close.js
        // to the temple and the banks, now and then at whoever looks on
        const g = floor(t / 6 + dice(k, i, 8) * 6), r = dice(k + i * 13, 9, g); // prettier-ignore
        if (b.crew[k].stands) {
          p.see(X + s * 30, p.y + 1.2, Z + c * 30, 1);
        } else if (r < 0.6) {
          const w = yaw + (dice(k, i, 10, g) - 0.5) * 2.4;
          p.see(p.x + sin(w) * 40, p.y + 4, p.z - cos(w) * 40, 1);
        } else if (r > 0.85 && me && p.d < 12) p.see(me.x, me.y + 1.5, me.z, 1);
        if (play.mode === 'foot' && p.d < 18 && !p.greeted && !b.crew[k].stands) {
          p.greeted = true;
          if (dice(k, i, 51, floor(t / 60)) < 0.5) (p.see(me.x, me.y + 1.5, me.z, 3), p.do('wave'), (p.mood = 'glad'));
        } else if (p.d > 40) p.greeted = false;
      });
    });
  };
  folk.carried.push(step);
}
