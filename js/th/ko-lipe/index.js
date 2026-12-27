// Walking Street of Ko Lipe with its shops, lights and people, the floating pier on Pattaya Beach, boats before both beaches, Ko Kra and Ko Usen.
// The beaches themselves are the land's (js/th/beach) and the houses behind the shops the map's. The single shops and their names are made up.
import { granite, block, boulder, over, strewn } from '../granite.js';
import { within } from '../karst-field.js';
import { fleet, lane, bulbs, walkway } from '../andaman.js';
import { barbecue } from '../hua-hin-night/index.js';
import { place, STREET, SIDE, KRA, USEN } from './place.js';
export { place };
const { floor, max, sin, cos, atan2, hypot, PI } = Math;
const SHAPES = [3, 14, 21].map(block);
// n places along a line, evenly: f(x, z, ux, uz, i)
const along = (L, n, f) => {
  const S = L.slice(1).map((b, i) => hypot(b[0] - L[i][0], b[1] - L[i][1])), all = S.reduce((a, b) => a + b, 0); // prettier-ignore
  return Array.from({ length: n }, (_, i) => {
    let t = ((i + 0.5) / n) * all, k = 0; // prettier-ignore
    while (k < S.length - 1 && t > S[k]) t -= S[k++];
    const u = (L[k + 1][0] - L[k][0]) / S[k], v = (L[k + 1][1] - L[k][1]) / S[k]; // prettier-ignore
    return f(L[k][0] + u * t, L[k][1] + v * t, u, v, i);
  });
};
// crushed ice in a tray on legs, and what the boats brought: red snapper, mackerel, prawns, squid
function tray(g) {
  g.ink('steel', 0xb0b4b8, { age: 0.3 }).box(0, 0.62, 0, 1.9, 0.2, 0.78, { under: true });
  if (!g.fine) return;
  g.both((g) => g.box(0.88, 0, 0.32, 0.05, 0.62, 0.05).box(0.88, 0, -0.32, 0.05, 0.62, 0.05));
  g.solid(false).ink('plain', 0xe4eef2, { glow: 0.15 }).flat([[-0.9, -0.34], [0.9, -0.34], [0.9, 0.34], [-0.9, 0.34]], 0.825); // prettier-ignore
  for (let i = 0; i < 13; i++) {
    const x = -0.78 + i * 0.13, k = floor(i / 3.4); // prettier-ignore
    if (k < 2) {
      g.ink('glaze', k ? 0x7f929c : 0xc65f50).ball(x, 0.86, 0.03, 0.05, 0.04, 0.2, g.close ? 12 : 7);
      g.quad([x - 0.012, 0.86, -0.15], [x + 0.012, 0.86, -0.15], [x + 0.06, 0.87, -0.27], [x - 0.06, 0.87, -0.27]);
    } else
      for (const z of [-0.22, -0.07, 0.08, 0.23])
        g.ink('glaze', k === 2 ? 0xe0906c : 0xe2d6da).ball(x, 0.85, z, 0.045, 0.028, 0.07, 6);
  }
  g.solid(true);
}
export function build(P) {
  P.skin({ main: granite({ dark: '.25, .22, .18', light: '.43, .385, .32', own: 0.5 }) });
  const y = (x, z) => P.ground(x, z),
    sea = (x, z) => max(-1.6, P.ground(x, z));
  // ---- the street ----
  P.part('street', { near: 160, close: 0 }, (g) =>
    P.path(g, STREET, 4.6, { mat: 'brick', colour: 0xb08a72, lift: 0.05, step: 2.5 }),
  );
  const shops = lane(P, 'shops', STREET, { off: 3.1, seed: 44, y, w: [5, 8], d: 5.4, fill: 0.95, piece: 60, skip: [[0, 9]], open: SIDE, night: 0.16 }); // prettier-ignore
  bulbs(P, 'bulbs', [STREET.slice(1)], { y, h: 4.1, zig: 2.5, every: 9, light: 0.2 });
  // who sells, cooks and eats there: [across the shop, out of its front] in shares of its width and in metres
  const at = ([X, Z, t], a, b, h = 0, more = 0) => ((r) => [X + a * cos(r) + b * sin(r), y(X, Z) + h, Z - a * sin(r) + b * cos(r), t + more])((t * PI) / 180); // prettier-ignore
  const kitchens = shops.filter((q) => q[3] === 'food'),
    EVENING = [16.5, 23.5];
  P.copies('catch', { near: 26, close: 5, far: 130, solid: true }, tray, kitchens.map((q) => at(q, -q[4] * 0.2, 0.42))); // prettier-ignore
  P.copies('grills', { near: 26, close: 5, far: 70, solid: true }, (g) => g.fine && barbecue(g), kitchens.map((q) => at(q, q[4] * 0.32, 0.4))); // prettier-ignore
  for (const [i, q] of shops.entries()) {
    const kind = q[3], w = q[4], one = (a, b, h, turn, hours) => { const [x, yy, z, t] = at(q, a, b, h, turn); P.crowd(x, z, 1, 0.05, { y: yy, turn: t, hours }); }; // prettier-ignore
    if (kind === 'food') {
      one(w * 0.32, -0.25, 0.25, 0, EVENING);
      // at the tables that shack() puts there: stools 0.85 m to either side
      const seats = [[-w * 0.27, -1.1], [w * 0.2, -1.2], [-w * 0.05, -2.8]].flatMap(([a, b], k) => [-1, 1].filter((_, j) => (i + k + j) % 4).map((s) => at(q, a + s * 0.85, b, 0.75, -90 * s))); // prettier-ignore
      P.seat(seats, { hours: EVENING });
    } else if (kind !== 'rest') one(0, -1.9, 0.25, 0, [9, 23]);
    else one(w * 0.3, -0.7, 0.25, 0, [10, 23]);
  }
  P.part('gate', { near: 220 }, (g) => {
    const [x, z] = [36, 172];
    g.at(x, y(x, z), z, 321, 1, (g) => {
      g.ink('teak', 0x6a4a2c, { age: 0.45 }).both((g) => g.box(2.9, -0.5, 0, 0.32, 4.9, 0.32));
      g.box(0, 4.1, 0, 6.6, 0.26, 0.26);
      for (const s of [0, 180]) {
        g.push().turn(s).move(0, 3, 0.2);
        P.sign(g, ['ถนนคนเดินหลีเป๊ะ', 'WALKING STREET', 'KO LIPE'], 5, 1.05, { back: 0x1f4a52, ink: 0xf6e2b0, night: true });
        g.pop();
      }
    });
  });
  // ---- the pier: boxes of plastic that rise and sink with the tide, and the boats tied to it ----
  const u = -0.59, v = 0.807, A = [84, 233], turn = (atan2(u, v) * 180) / PI, on = (d, s) => [A[0] + u * d - v * s, A[1] + v * d + u * s]; // prettier-ignore
  let dry = 0;
  while (dry < 60 && y(...on(dry, 0)) > 0.1) dry += 1;
  const from = dry + 3,
    end = from + 62;
  P.part('pier', { near: 200 }, (g) => {
    const h0 = y(...on(from - 9, 0));
    walkway(g, [[on(from - 9, 0)[0], h0 + 0.06, on(from - 9, 0)[1]], [on(from, 0)[0], 0.62, on(from, 0)[1]]], { w: 2.4, mat: 'teak', colour: 0x8a7354, rail: 0, pile: 0 }); // prettier-ignore
    const [x, z] = on(0, 0);
    g.at(x, 0, z, turn, 1, (g) => {
      for (let d = from; d < end; d += 2)
        g.ink('plain', (d - from) % 8 < 2 ? 0xd87a28 : 0x2f62a0).box(0, -0.15, d + 1, 2.96, 0.75, 1.94);
      for (let s = -9; s < 10; s += 2) g.ink('plain', 0x2f62a0).box(s, -0.15, end + 1.5, 1.94, 0.75, 2.94);
      if (g.fine) for (let d = from + 3; d < end; d += 8) for (const s of [-1.6, 1.6]) g.ink('metal', 0xd8d8d2).tube([[s, -2.5, d, 0.05], [s, 1.7, d, 0.05]], 6); // prettier-ignore
    });
  });
  const beside = (d, s, t, c) => [...on(d, s), turn + t, c];
  fleet(P, 'speedboats', 'speedboat', [beside(from + 22, 3.2, 0), beside(from + 36, -3.3, 180), beside(from + 50, 3.2, 180), beside(end + 14, -16, 40), beside(end + 40, 22, 70), beside(end + 18, 40, 95), [720, -260, 80], [742, 120, 110]]); // prettier-ignore
  // long-tails: bows to the sand before Pattaya, at anchor in the clear water of Sunrise
  fleet(P, 'longtails', 'longtail', [
    ...along([[-420, 92], [-200, 92], [-90, 118], [28, 192]], 17, (x, z, u, v, i) => { const o = 20 + 13 * (i % 3) + 3 * sin(i * 2.1); return [x - v * o, z + u * o, (atan2(v, -u) * 180) / PI + 12 * sin(i * 1.7)]; }),
    ...along([[130, 262], [200, 330], [256, 440]], 8, (x, z, u, v, i) => { const o = 22 + 13 * (i % 2); return [x - v * o, z + u * o, (atan2(v, -u) * 180) / PI + 12 * sin(i * 1.9)]; }),
    ...along([[612, -520], [650, -420], [672, -240], [680, -48], [712, 150], [736, 330]], 22, (x, z, u, v, i) => { const o = 24 + 15 * (i % 3) + 4 * sin(i * 3.1); return [x + v * o, z - u * o, (atan2(-v, u) * 180) / PI + 22 * sin(i * 1.3)]; }),
  ], { near: 70 }); // prettier-ignore
  // ---- the islets: granite round their feet ----
  const slabs = SHAPES.map(() => []), all = SHAPES.map(() => []); // prettier-ignore
  [KRA, USEN].forEach((L, i) => {
    const X = L.map((p) => p[0]), Z = L.map((p) => p[1]), box = [Math.min(...X) - 12, Math.min(...Z) - 12, max(...X) + 12, max(...Z) + 12], on = (x, z) => within(L, x, z) < 11 && within(L, x, z) > -7; // prettier-ignore
    strewn(SHAPES, box, { on, step: 13, size: [6, 10], flat: [0.4, 0.6], high: 0, ground: sea, seed: 51 + i }).forEach((l, k) =>
      slabs[k].push(...l),
    );
    const top = (x, z) => slabs.reduce((m, l, k) => l.reduce((m, q) => max(m, over(SHAPES[k], q, x, z)), m), sea(x, z));
    strewn(SHAPES, box, { on, step: 8.5, size: [2, 5.5], high: 0.35, ground: top, share: 0.7, seed: 61 + i }).forEach((l, k) =>
      all[k].push(...l),
    );
  });
  SHAPES.forEach((s, k) =>
    P.copies(`granite ${k}`, { near: 24, close: 4, far: 700, solid: true }, boulder(s), [...slabs[k], ...all[k]]),
  );
  // ---- people ----
  P.walk(STREET, { width: 3.4, perMetre: 0.07, who: 'beach', hours: [7, 17] });
  P.walk(STREET, { width: 3.6, perMetre: 0.26, hours: [17, 23.5] });
  P.walk([from - 12, from + 20, end].map((d) => { const [x, z] = on(d, 0); return [x, max(0.6, y(x, z)), z]; }), { width: 1.4, perMetre: 0.12, who: 'beach', hours: [7, 18.5] }); // prettier-ignore
  {
    const [x, z] = on(from, 0);
    P.sound('water', x, 0.5, z, { r: 90 });
    P.sound('night market', 66, y(66, 137) + 1.6, 137, { r: 45 });
    P.sound('night market', 116, y(116, 112) + 1.6, 112, { r: 40, gain: 0.8 });
    P.sound('night market', 170, y(170, 85) + 1.6, 85, { r: 40, gain: 0.8 });
    P.sound('beach bar', 34, y(34, 172) + 2.2, 172);
  }
  P.point({ id: 'walking-street', name: 'Walking Street', local: 'ถนนคนเดินหลีเป๊ะ', x: 62.5, z: 139, r: 6, kind: 'food', about: 'Roti with banana, fish on ice, a massage. It is quiet by day and full after sunset, when the boats are in.' }); // prettier-ignore
  P.point({ id: 'kra', name: 'Ko Kra', local: 'เกาะกระ', x: 660, z: -215, r: 7, kind: 'view', about: 'The islet off Sunrise Beach. At low tide the coral before it comes close under the surface: swim round it, never stand on it.' }); // prettier-ignore
}
