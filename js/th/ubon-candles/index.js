// The procession of the candles on Luang Road in Ubon, in the evening: five wagons of wax, each drawn on two ropes, with dancers and drummers before it, down
// one side of the street and back along the other. The street is that of the open map. Made up: the wagons, the order, the number of people; and the real
// procession goes once through the whole town, by day as well.
// Where everybody is follows from the clock. Near the eye they are people (js/th/folk), further off doubles of the kit take their places.
import { country, guests } from '../andaman-life.js';
import { LEN } from '../thung-si-mueang/wagon.js';
import { candles } from './day.js';
import { double, rope as drawn } from './figures.js';
import { WAGONS } from './wagons.js';
import { between, GO, head, L, lane, LONG, PACE, road } from './road.js';
export { place } from './place.js';
const { sin, hypot, PI, abs } = Math;
const HOURS = [17.6, 22.2], N = WAGONS.length, ROPE = [5.7, 12.9], GONE = [0, -60, 0, 0, 0.001]; // prettier-ignore
const SHIRTS = [0x44567c, 0x8a3a3a, 0xc8b890, 0x3f6a5a, 0xb07a3a, 0x5a4a6a],
  CLOTH = [
    [0xf0e2c0, 0x7a1f4a],
    [0xf4e8d0, 0x9a4a1c],
    [0xece4d0, 0x1f5f4a],
    [0xeee2d8, 0x4a2060],
    [0xf0e0b8, 0x8a2420],
  ]; // as in dance.js // prettier-ignore
// who goes with a wagon: what they do, metres before its middle, metres to the left; the last place on the right-hand rope is free for the player
const BACK = LEN / 2 + 0.52;
const FREE = [12.1, -0.78];
const WITH = [
  ...[7.2, 8.8, 10.4].flatMap((s, i) => [['rope', s, 0.78 + 0.04 * i], ['rope', s + 0.3, -0.78 - 0.03 * i]]),
  ['rope', 12.0, 0.8],
  ...[0, 1, 2, 3].flatMap((i) => [['fon', 15.6 + i * 1.9, 0.85], ['fon', 15.6 + i * 1.9, -0.85]]),
  ['drum', 24, 0.95], ['drum', 24.5, 0], ['drum', 24, -0.95],
  ['push', -BACK, 0.62], ['push', -BACK, -0.62], // at its back
]; // prettier-ignore
const KINDS = ['rope', 'fon', 'drum', 'push'];
const rope = (g) => drawn(g, ROPE[1] - ROPE[0]);
export function build(P) {
  const wagons = WAGONS.map(([f, [name]]) => P.copies(name, { near: 46, close: 11, far: 420, solid: false }, f, [GONE]));
  const ropes = P.copies('ropes', { near: 40, close: 10, far: 90, solid: false, cast: false }, rope, Array(N).fill(GONE));
  const people = KINDS.map((k) => P.copies('doubles, ' + k, { near: 26, far: 220, solid: false }, (g) => double(g, k), Array(N * WITH.filter((w) => w[0] === k).length).fill(GONE))); // prettier-ignore
  const index = KINDS.map(() => 0),
    all = WAGONS.flatMap((_, i) => WITH.map(([kind, s, d], j) => ({ i, j, kind, s, d, k: KINDS.indexOf(kind), row: index[KINDS.indexOf(kind)]++ }))); // prettier-ignore
  let D = null, folk = null, shown = false, tug = null; // prettier-ignore
  const near = new Map(); // place in `all` -> { id, act, api }
  P.here(() => {
    if (D || typeof document === 'undefined') return;
    D = {};
    import('./dance.js').then((m) => (D = m)).catch((e) => console.error('ubon-candles', e.message)); // prettier-ignore
    import('./tug.js').then((m) => (tug = m.tug(P, FREE))).catch((e) => console.warn('ubon-candles', e.message));
  }); // prettier-ignore
  P.tick((dt, eye, time, hour) => {
    if (hour < HOURS[0] || hour >= HOURS[1]) {
      if (shown) for (const c of [...wagons, ropes, ...people]) for (let i = 0; i < c.n; i++) c.set(i, GONE);
      shown = false;
      tug?.let();
      return;
    }
    shown = true;
    const [S, f] = head(time), go = f < GO, at = (i) => S - (i * L) / N; // prettier-ignore
    for (let i = 0; i < N; i++) {
      const [x, z, t] = between(at(i) - 3.2, at(i) + 3.2), [u, v, w] = between(at(i) + ROPE[0], at(i) + ROPE[1]); // prettier-ignore
      wagons[i].set(0, [x, P.ground(x, z), z, t, 1]);
      ropes.set(i, [u, P.ground(u, v), v, w, 1]);
    }
    const most = P.small ? 9 : 20, reach = P.small ? 14 : 20; // prettier-ignore
    for (const [n, q] of all.entries()) {
      const own = sin(n * 2.4 + 1), s = at(q.i) + q.s + (q.kind === 'fon' ? 0.12 : 0.06) * own; // prettier-ignore
      [q.x, q.z, q.t] = lane(s, q.d + 0.05 * own);
      q.far = hypot(q.x - eye.x, q.z - eye.z) - (near.has(n) ? 2.5 : 0);
    }
    // the nearest are people; who is one already stays it a little longer
    const line = all.map((q, n) => n).filter((n) => all[n].far < reach).sort((a, b) => all[a].far - all[b].far).slice(0, most); // prettier-ignore
    const real = new Set(folk && D?.look ? line : []);
    for (const [n, q] of all.entries()) {
      const { x, z, t } = q, y = P.ground(x, z); // prettier-ignore
      // while they stand the dancers turn half to those who watch
      const turn = t + (q.kind === 'fon' && !go ? (q.d > 0 ? 1 : -1) * 50 * ease((f - GO) / 3) * ease((54 - f) / 2) : 0);
      const act = `candle ${q.kind}${q.kind !== 'rope' ? '' : q.d > 0 ? 'R' : 'L'} ${go ? 'go' : 'stand'}`;
      let p = near.get(n);
      if (real.has(n)) {
        const c = country(P, x, y, z, turn);
        if (!p) near.set(n, (p = { id: 'ubon candles ' + n, act, api: folk.put({ ...c, id: 'ubon candles ' + n, same: true, mute: true, star: 16, act, ...D.look(q.kind, q.i, q.j) }) })); // prettier-ignore
        p.api.move(c.E, c.N, c.y, c.yaw);
        if (p.act !== act) p.api.act((p.act = act));
      } else if (p) {
        p.api.remove();
        near.delete(n);
        p = null;
      }
      const there = p && (folk.minds?.get(p.id)?.shown ?? 0) > 0.5, b = (time / 1.24 + n * 0.01) * PI * 2; // prettier-ignore
      const colour = q.kind === 'fon' ? CLOTH[q.i][1] : q.kind === 'drum' ? 0x27365a : SHIRTS[(q.i * 3 + q.j) % 6];
      people[q.k].set(q.row, there ? GONE : [x, y + 0.02 * abs(sin(b)), z, turn + (q.kind === 'fon' ? 9 : 4) * sin(b), 0.95 + 0.04 * sin(n), colour]); // prettier-ignore
    }
    tug?.step(dt, at, N, go ? PACE : 0);
  });
  guests(P, road(LONG / 2), HOURS, (f, say, own) => {
    folk = f;
    own({ remove: () => { for (const p of near.values()) p.api.remove(); near.clear(); folk = null; } }); // prettier-ignore
  });
  street(P);
}
const ease = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
function street(P) {
  P.flood(0xffe4c4, 1.1, 9);
  // strings of bulbs from side to side, on poles of bamboo
  const bulbs = [], poles = []; // prettier-ignore
  for (let s = 5; s < LONG; s += 19) {
    const a = road(s, 7.7), b = road(s, -7.7), A = P.ground(a[0], a[1]), B = P.ground(b[0], b[1]); // prettier-ignore
    poles.push([a, A], [b, B]);
    const at = (k) => [a[0] + (b[0] - a[0]) * k, A + (B - A) * k + 7.1 - 3.2 * k * (1 - k), a[1] + (b[1] - a[1]) * k];
    bulbs.push(at);
    const m = road(s);
    P.lamp(m[0], P.ground(m[0], m[1]) + 6, m[1], 1.5, 0xffd49a);
  }
  P.part('poles and strings of bulbs', { near: 170, close: 0, solid: false, cast: false }, (g) => {
    for (const [[x, z], y] of poles) g.ink('bamboo', undefined, { age: 0.4 }).tube([[x, y - 0.3, z, 0.06], [x + 0.04, y + 3.6, z, 0.05], [x, y + 7.2, z, 0.035]], g.sides(7, 4)); // prettier-ignore
    for (const at of bulbs) {
      g.ink('cloth', 0x2a2a2c).tube(Array.from({ length: g.level ? 11 : 4 }, (_, i) => [...at(i / (g.level ? 10 : 3)), 0.012]), 3); // prettier-ignore
      const n = g.level ? 22 : 9;
      for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n); g.ink('lamp', 0xffd890).ball(x, y - 0.09, z, 0.06, 0.075, 0.06, g.level ? 7 : 4); } // prettier-ignore
    }
  });
  // on both sides, looking at the street; behind them somebody sells something
  for (const [s, d, n] of [
    [3, 8.6, 5],
    [9, -8.6, 6],
    [16, 6.3, 6],
    [24, -6.5, 6],
    [31, 6.4, 7],
    [38, -6.3, 7],
    [46, 6.5, 6],
    [53, -6.4, 6],
    [60, 6.3, 7],
    [67, -6.5, 7],
    [75, 6.6, 7],
    [82, -6.3, 7],
    [90, 6.4, 6],
    [99, -8.6, 6],
    [106, 8.6, 5],
  ]) {
    // prettier-ignore
    const [x, z, t] = road(s, d);
    P.crowd(x, z, n, 1.5, { turn: t + (d > 0 ? 90 : -90), hours: HOURS, snap: { share: 0.45, hours: HOURS } });
  }
  const mid = road(LONG / 2);
  P.sound('night market', mid[0], P.ground(mid[0], mid[1]) + 1.5, mid[1], { r: 60 });
  // the drummers walk before every wagon
  P.moving = [{ kind: 'candle drums', r: 40, at: (time) => (candles() ? WAGONS.map((_, i) => lane(head(time)[0] - (i * L) / N + 24).slice(0, 2)) : []) }]; // prettier-ignore
  P.point({ id: 'candles', name: 'The candle procession', local: 'ขบวนแห่เทียนพรรษา', x: road(70, 5.4)[0], z: road(70, 5.4)[1], r: 6, kind: 'view', about: { en: 'Five quarters of the town, five stories in wax. There is always room for one more on the rope.', th: 'ห้าคุ้มวัด ห้าเรื่องราวในเนื้อเทียน ใครอยากช่วยดึงเชือกก็เชิญ ที่ว่างมีเสมอ' } }); // prettier-ignore
}
