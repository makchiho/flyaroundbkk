// The old town before the shops open: folding doors still shut, breakfast on the pavement and in Soi Romanee (dim sum in towers of bamboo,
// dough fried in twos, coffee through a cloth, noodles), monks on their round. All by the game's clock; when it is over it lies under the ground.
import { stool } from '../market/stalls.js';
import { stall } from '../kit/houses.js';
import { WAY } from './house.js';
import { west, east } from './market.js';
const { sin, cos, PI, floor, atan2, round, hypot, abs, min, max } = Math;
const any = (n, k) => { const x = sin(n * 53.9 + k * 27.1) * 43758.5453; return x - floor(x); }; // prettier-ignore
export const HOURS = [5.6, 9.3];
const MONKS = [6, 7.8], SHUT = [[22.4, 7.6], [22.4, 8.6], [22.4, 9.4]]; // prettier-ignore
const CLOTH = [0xc8402c, 0x2a6a9a, 0xe0a030, 0x3a8a5a, 0xe8dcc4, 0x8a3a5a];
const within = (h, [a, b]) => (a < b ? h >= a && h < b : h >= a || h < b);
/** towers of bamboo steamers, w wide over the table; the lids off here and there */
function towers(g, n, s) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.42, high = 3 + floor(any(i + s, 1) * 5), open = any(i + s, 2) < 0.45; // prettier-ignore
    g.at(x, 0, any(i + s, 3) * 0.1, 0, 1, (g) => {
      for (let k = 0; k < high; k++) g.ink('bamboo', 0xc89a5c, { age: 0.3 }).round([[0.17, k * 0.095], [0.175, k * 0.095 + 0.085], [0.155, k * 0.095 + 0.085]], g.sides(14, 8)); // prettier-ignore
      const y = high * 0.095;
      if (!open) return void g.ink('bamboo', 0xd8b070, { age: 0.2 }).round([[0.18, y], [0.18, y + 0.03], [0.1, y + 0.065], [0, y + 0.07]], g.sides(14, 8)); // prettier-ignore
      g.ink('leaf', 0x6a8a4a).round(
        [
          [0.155, y - 0.05],
          [0, y - 0.05],
        ],
        8,
      );
      for (let k = 0; k < 4; k++) g.ink('plain', [0xf2ead8, 0xe8c070, 0xf0e0d0][(i + s) % 3]).ball(0.075 * cos((k * PI) / 2 + 0.7), y - 0.025, 0.075 * sin((k * PI) / 2 + 0.7), 0.045, 0.035, 0.045, 7); // prettier-ignore
    });
  }
}
// what is cooked: things on a table 0.78 high and 1.9 m wide, guests at +z. Where it steams: [x, y, z, strength, kind]
const COOK = {
  dimsum: [(g, s) => {
    g.at(-0.35, 0, 0, 0, 1, (g) => towers(g, 3, s)).ink('steel', 0xb4b8ba).box(0.62, 0, 0, 0.56, 0.12, 0.62);
    for (let i = 0; i < 6; i++) g.ink('glaze', 0xf4f2ea).round([[0.05, 0.13 + i * 0.012], [0.085, 0.142 + i * 0.012]], 9); // prettier-ignore
    for (const [x, z] of [[0.5, -0.15], [0.72, -0.15], [0.5, 0.12], [0.72, 0.12]]) g.ink('plain', [0xe8b050, 0xf2ead8][(x > 0.6) ^ (z > 0)]).ball(x, 0.15, z, 0.08, 0.05, 0.08, 7); // prettier-ignore
  }, [[-0.75, 0.6, 0, 0.9], [-0.35, 0.7, 0, 1], [0.05, 0.6, 0, 0.8]]],
  dough: [(g, s) => {
    g.ink('steel', 0x9a9c9c, { age: 0.3 }).box(-0.5, 0, 0, 0.7, 0.16, 0.7).ink('metal', 0x2a2826).round([[0.1, 0.17], [0.3, 0.28], [0.36, 0.34], [0.34, 0.34], [0.28, 0.27], [0, 0.26]].map(([r, y]) => [r, y]), 14); // prettier-ignore
    g.at(-0.5, 0, 0, 0, 1, (g) => { g.ink('glaze', 0xb87820).round([[0.29, 0.285], [0, 0.285]], 12); for (let i = 0; i < 5; i++) g.ink('plain', 0xe0a040).ball(0.17 * cos(i * 1.26), 0.3, 0.17 * sin(i * 1.26), 0.03, 0.03, 0.09, 6); }); // prettier-ignore
    g.ink('steel', 0xb8bcbe).box(0.38, 0, 0, 0.9, 0.04, 0.6);
    for (let i = 0; i < 16; i++) g.at(0.06 + (i % 8) * 0.095, 0.07 + 0.05 * floor(i / 8), 0.06 * any(i, s), 10 * any(i, 4) - 5, 1, (g) => g.ink('plain', [0xd89838, 0xe4ac50, 0xc88428][i % 3]).box(0, 0, 0, 0.075, 0.05, 0.34, { top: [0.7, 0.95] })); // prettier-ignore
  }, [[-0.5, 0.35, 0, 0.6]]],
  coffee: [(g) => {
    g.ink('steel', 0xc0c4c6, { age: 0.15 }).box(-0.55, 0, -0.1, 0.62, 0.5, 0.5).round([[0.07, 0.5], [0.07, 0.62], [0.05, 0.62]], 10); // prettier-ignore
    for (const x of [-0.7, -0.45]) g.ink('steel', 0xd0d4d6).at(x, 0.5, -0.1, 0, 1, (g) => g.round([[0.09, 0], [0.09, 0.26], [0.1, 0.27], [0.08, 0.27]], 11).tube([[0.09, 0.22, 0, 0.012], [0.17, 0.2, 0, 0.012], [0.17, 0.08, 0, 0.012], [0.09, 0.05, 0, 0.012]], 4)); // prettier-ignore
    g.ink('cloth', 0x6a4a30).at(-0.05, 0.42, 0.05, 0, 1, (g) => g.round([[0, -0.24], [0.05, -0.16], [0.08, 0]], 8)).ink('steel').tube([[-0.05, 0.42, 0.13, 0.01], [-0.05, 0.44, 0.4, 0.012]], 4); // prettier-ignore
    for (let i = 0; i < 10; i++) g.at(0.2 + (i % 5) * 0.12, 0, i < 5 ? -0.12 : 0.05, 0, 1, (g) => g.ink('glass', 0xc8d4d8, { p: 0.5 }).round([[0.03, 0], [0.036, 0.11]], 8).ink('plain', i % 3 ? 0xc89868 : 0x3a2014).round([[0.029, 0.01], [0.034, 0.085], [0, 0.085]], 8)); // prettier-ignore
    for (let i = 0; i < 6; i++) g.ink('paint', i % 2 ? 0xf0ece0 : 0x2a5aa0).at(0.24 + i * 0.09, 0, -0.32, 0, 1, (g) => g.round([[0.038, 0], [0.038, 0.09], [0, 0.09]], 9)); // prettier-ignore
  }, [[-0.7, 0.8, -0.1, 0.5], [-0.45, 0.8, -0.1, 0.5]]],
  noodles: [(g, s) => {
    g.ink('steel', 0xb4b8ba, { age: 0.2 }).box(-0.45, 0, 0, 0.8, 0.14, 0.66);
    for (const x of [-0.64, -0.24]) g.at(x, 0.14, 0, 0, 1, (g) => g.ink('steel', 0xc4c8ca).round([[0.17, 0], [0.18, 0.3], [0.2, 0.31], [0.17, 0.3]], 14).ink('glaze', x < -0.5 ? 0xb06a30 : 0xd8b880).round([[0.17, 0.26], [0, 0.265]], 12)); // prettier-ignore
    for (let i = 0; i < 9; i++) g.ink('plain', 0xf4eede).ball(0.2 + (i % 3) * 0.13, 0.05, -0.16 + floor(i / 3) * 0.13, 0.06, 0.04, 0.05, 7);
    for (let i = 0; i < 4; i++) g.ink('glaze', [0x4a8a3a, 0xc83a24, 0xe8e0c8, 0x7aa850][(i + s) % 4]).ball(0.72, 0.05, -0.24 + i * 0.15, 0.07, 0.04, 0.06, 7); // prettier-ignore
    for (let i = 0; i < 5; i++) g.at(0.38, 0.02 + i * 0.035, 0.33, 0, 1, (g) => g.ink('glaze', 0x3a6a9a).round([[0.05, 0], [0.09, 0.05], [0.08, 0.05]], 10));
  }, [[-0.64, 0.5, 0, 0.9], [-0.24, 0.5, 0, 0.7]]],
}; // prettier-ignore
/** a stand for breakfast; cover: a broad parasol, or nothing under an arcade */
function stand(g, kind, s, cover) {
  const w = 1.9;
  g.ink('steel', 0xa8acac, { age: 0.3 }).box(0, 0.74, 0, w, 0.04, 0.8, { under: true });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(a * (w / 2 - 0.05), 0, b * 0.35, 0.04, 0.74, 0.04, { no: 'yY' }); // prettier-ignore
  g.ink('cloth', CLOTH[s % 6], { p: 0.05, age: 0.3 }).quad(
    [-w / 2, 0.16, 0.41],
    [w / 2, 0.16, 0.41],
    [w / 2, 0.76, 0.41],
    [-w / 2, 0.76, 0.41],
  );
  // gas under the table, a bucket, a box of ice
  g.ink('paint', 0x3a7a5a, { age: 0.5 }).at(-0.6, 0, -0.05, 0, 1, (g) => g.round([[0.17, 0], [0.18, 0.05], [0.18, 0.4], [0.1, 0.5], [0.06, 0.56], [0, 0.56]], 10)); // prettier-ignore
  g.ink('plain', 0xd8d4c8).box(1.25, 0, -0.1, 0.5, 0.36, 0.36).ink('plain', 0xc03428).box(1.25, 0.36, -0.1, 0.52, 0.06, 0.38);
  g.at(0, 0.78, 0, 0, 1, (g) => COOK[kind][0](g, s));
  if (cover) {
    const n = 8, c = CLOTH[(s + 1) % 6]; // prettier-ignore
    g.ink('steel', 0xc0c4c4).box(0.95, 0, -0.5, 0.045, 2.5, 0.045);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, p = [0.4 + 1.45 * cos(a), 2.18, -0.15 + 1.45 * sin(a)], q = [0.4 + 1.45 * cos(b), 2.18, -0.15 + 1.45 * sin(b)], t = [0.4, 2.62, -0.15]; // prettier-ignore
      g.ink('cloth', i % 2 ? c : 0xf2ecdc, { glow: 0.4, p: 0.04 })
        .tri(q, p, t)
        .tri(p, q, t);
    }
  }
}
/** a folding table of steel with four stools, bowls and glasses on it */
function eaters(g, s) {
  g.ink('steel', 0xc4c8c8, { age: 0.25 }).box(0, 0.7, 0, 0.8, 0.03, 0.8, { under: true });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(a * 0.34, 0, b * 0.34, 0.03, 0.7, 0.03, { no: 'yY' }); // prettier-ignore
  for (const [x, z] of [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]]) g.at(x, 0, z, 0, 1, (g) => stool(g, [0xc83428, 0x2a62a8, 0x2f8a4a][s % 3])); // prettier-ignore
  for (const [x, z] of [[0.24, 0.05], [-0.24, -0.04]]) g.at(x, 0.73, z, 0, 1, (g) => g.ink('glaze', 0xf0ece0).round([[0.05, 0], [0.09, 0.055], [0.08, 0.055]], 10).ink('plain', 0xe0b060).round([[0.08, 0.045], [0, 0.05]], 8)); // prettier-ignore
  g.at(0, 0.73, 0.22, 0, 1, (g) => g.ink('bamboo', 0xc89a5c).round([[0.11, 0], [0.115, 0.06], [0.1, 0.06]], 10).ink('plain', 0xf2ead8).ball(-0.04, 0.05, 0, 0.04, 0.03, 0.04, 6).ball(0.04, 0.05, 0.01, 0.04, 0.03, 0.04, 6)); // prettier-ignore
  g.at(0.05, 0.73, -0.24, 0, 1, (g) =>
    g.ink('plain', 0xc89868).round(
      [
        [0.03, 0],
        [0.036, 0.1],
        [0, 0.1],
      ],
      8,
    ),
  );
}
/** H: the houses; out(h, x, z): a point in the frame of a house, before it z > 0; road(x): z of the middle of Thalang Road */
export function morning(P, H, out, road) {
  const y = P.ground;
  // ---- folding doors before the shops that are not open yet ----
  const shops = H.filter((h) => h.shop.front === 'open' && !['food', 'cafe'].includes(h.shop.trade) && !h.shop.live);
  // side: only the leaves of that half, for doors on the move
  const doors = (g, h, side = 0) => {
    const w = h.w - 0.5, n = 2 * round(w / 1.3), l = w / n, high = h.h1 - 1.15; // prettier-ignore
    g.ink('paint', h.shutter, { age: 0.5, glow: 0.3 });
    if (!side) g.box(0, high, 0, w, 0.12, 0.1, { under: true });
    for (let i = side > 0 ? n / 2 : 0; i < (side < 0 ? n / 2 : n); i++) g.at((i - (n - 1) / 2) * l, 0, 0.02, i % 2 ? 7 : -7, 1, (g) => { g.box(0, 0.02, 0, l * 1.02, high - 0.02, 0.045); for (const [a, b] of [[0.06, 0.3], [0.36, 0.62], [0.68, 0.94]]) g.box(0, high * a, 0.02, l * 0.7, high * (b - a), 0.045, { no: 'z' }); }); // prettier-ignore
    if (!side) g.ink('metal', 0x8a7a3a).box(0, 1.05, 0.08, 0.09, 0.12, 0.05);
  };
  const groups = SHUT.flatMap((hours, k) => [-1, 1].map((s) => [hours, shops.filter((h, i) => i % 3 === k && (h.x > -30 ? 1 : -1) === s)])).filter((q) => q[1].length); // prettier-ignore
  const thing = (name, hours, x, z, far, model) => {
    const y0 = y(x, z);
    P.moves(name, { at: [x, y0 - 60, z], far, cast: false }, (g) => model(g.push().move(-x, -y0, -z)), (o) => o.position.set(x, within(hour, hours) ? y0 : y0 - 60, z)); // prettier-ignore
  };
  let hour = 0;
  P.tick((dt, eye, time, h) => (hour = h));
  groups.forEach(([hours, some], i) => {
    const x = some.reduce((s, h) => s + h.x, 0) / some.length, z = some.reduce((s, h) => s + h.z, 0) / some.length; // prettier-ignore
    const y0 = y(x, z);
    // whoever stands before a shop when its hour comes sees the leaves drawn aside, or together, in some seconds
    // (on a phone they are only open or shut: ninety-six leaves that show for ten seconds of a day would take their room all day)
    const FOLD = P.small ? 1e-3 : 5, s = { to: null, at: -1e9, moving: false, shut: 0 }, leaves = []; // prettier-ignore
    P.tick((dt, eye, time, h) => {
      const to = within(h, hours) ? 1 : 0;
      if (s.to !== to) s.at = s.to === null || abs(h - s.hour) > 0.1 ? -1e9 : time; // at once when the clock was set
      s.to = to;
      s.hour = h;
      const k = min(1, max(0, (time - s.at) / FOLD)), e = k * k * (3 - 2 * k); // prettier-ignore
      s.moving = k < 1;
      s.shut = to ? e : 1 - e;
      for (const m of leaves) m.far = s.moving ? 60 : 0; // else they are not drawn at all
    });
    P.moves('doors ' + (i + 1), { at: [x, y0 - 60, z], far: 170, cast: false }, (g) => {
      g.push().move(-x, -y0, -z);
      for (const h of some) { const q = out(h, 0, -WAY + 0.1); g.at(q[0], h.y + 0.2, q[1], h.turn, 1, (g) => doors(g, h)); } // prettier-ignore
      g.pop();
    }, (o) => o.position.set(x, s.to && !s.moving ? y0 : y0 - 60, z)); // prettier-ignore
    for (const h of P.small ? [] : some)
      for (const side of [-1, 1]) {
        const e = h.w / 2 - 0.25,
          q = out(h, side * e, -WAY + 0.1); // the post against which the leaves are folded; prettier-ignore
        leaves.push(P.moves(`leaves ${h.row} ${h.n} ${side}`, { at: [q[0], h.y + 0.2, q[1]], far: 0, cast: false }, (g) => (g.push().move(-side * e, 0, 0), doors(g, h, side), g.pop()), (o) => {
          o.position.set(q[0], h.y + 0.2, q[1]);
          o.rotation.y = (h.turn * PI) / 180;
          o.scale.set(0.1 + 0.9 * s.shut, 1, 1 + 2.5 * (1 - s.shut));
        })); // prettier-ignore
      }
  });
  // ---- breakfast: along the west wall of the lane, and before a few houses in Thalang Road ----
  const S = [[-19.6, 'dimsum'], [-23.4, 'dough'], [-27.2, 'coffee'], [-37, 'noodles'], [-41, 'dimsum']].map(([z, kind], s) => { const x = west(z) + 1.25; return { x, z, y: y(x, z) + 0.06, turn: 90, kind, s, cover: true }; }); // prettier-ignore
  const eat = H.filter((h) => (h.row === 'north' || h.row === 'south') && !h.shop.live && ['food', 'cafe'].includes(h.shop.trade)).sort((a, b) => a.x - b.x); // prettier-ignore
  let last = -1e9;
  for (const h of eat) {
    if (h.x - last < 30) continue;
    last = h.x;
    const [x, z] = out(h, 0.2, 0.62);
    S.push({ x, z, y: y(x, z) + 0.12, turn: h.turn, kind: ['dimsum', 'coffee', 'noodles', 'dough'][S.length % 4], s: S.length });
  }
  const T = [-36.4, -39.6, -43.2, -46.6].map((z, s) => { const x = east(z) - 1.35; return { x, z, y: y(x, z) + 0.06, turn: 12 * (s % 3) - 8, s }; }); // prettier-ignore
  // greens and flowers from the gardens
  const G = [[-45, 'veg'], [-48.6, 'flowers']].map(([z, goods], s) => { const x = west(z) + 1.3; return { x, z, y: y(x, z) + 0.06, goods, s }; }); // prettier-ignore
  const inLane = (q) => q.z < 0;
  for (const [name, on] of [
    ['breakfast in the lane', true],
    ['breakfast in the road', false],
  ]) {
    const some = S.filter((q) => inLane(q) === on);
    if (!some.length) continue;
    const x = some.reduce((s, q) => s + q.x, 0) / some.length, z = some.reduce((s, q) => s + q.z, 0) / some.length; // prettier-ignore
    thing(name, HOURS, x, z, 150, (g) => {
      for (const q of some) g.at(q.x, q.y, q.z, q.turn, 1, (g) => stand(g, q.kind, q.s, q.cover));
      if (!on) return;
      for (const q of T) g.at(q.x, q.y, q.z, q.turn, 1, (g) => eaters(g, q.s));
      for (const q of G) g.at(q.x, q.y, q.z, 90, 1, (g) => stall(g, 2, { goods: q.goods, cover: 'none', seed: q.s }));
    });
  }
  // steam over what is hot
  const steam = S.flatMap((q) => COOK[q.kind][1].map(([a, h, b, k]) => { const t = (q.turn * PI) / 180; return [q.x + a * cos(t) + b * sin(t), q.y + 0.78 + h, q.z - a * sin(t) + b * cos(t), k, 0]; })); // prettier-ignore
  // ---- monks, barefoot and in single file; they keep to the side of the road ----
  for (const [a, b, e, n, at] of [[-150, 40, -3.4, 5, 0], [118, 6, 3.4, 3, 40]]) P.file([a, y(a, road(a) + e) + 0.05, road(a) + e], [b, y(b, road(b) + e) + 0.05, road(b) + e], n, { who: 'monk', gap: 1.9, pace: 0.62, at, hours: MONKS }); // prettier-ignore
  if (P.rough) return;
  P.here(() => {
    if (typeof document === 'undefined' || !document.baseURI) return;
    let air = null, folk = null, solid = null, lit = null, there = []; // prettier-ignore
    const closed = new Set(); // groups of doors one cannot walk through now
    import('../market/smoke.js').then((m) => P.state !== 'gone' && (air = m.smoke(P, steam))).catch((e) => console.error('steam', e.message)); // prettier-ignore
    import('../folk/index.js').then((m) => m.folk.up.then(() => (folk = m.folk))).catch((e) => console.error('breakfast', e.message));
    import('../../play/solid.js').then((m) => (solid = m)).catch((e) => console.error('doors', e.message));
    const id = (i) => `${P.id}:doors ${i}`;
    // whoever is inside when it is time to shut is not locked in: that shop stays open to them
    const shut = (i, eye) =>
      solid.add(id(i), { x: P.at[0], y: P.y0, z: P.at[1], yaw: P.site.turn, walls: new Float32Array(groups[i][1].flatMap((h) => {
        const [cx, cz] = out(h, 0, -WAY - 4), w = h.w / 2 - 0.1; // prettier-ignore
        return hypot(cx - eye.x, cz - eye.z) < 7 ? [] : [...out(h, -w, -WAY + 0.1), ...out(h, w, -WAY + 0.1), h.y, h.y + 3.2];
      })) }); // prettier-ignore
    // the place may be taken down at any hour: nobody and nothing stays behind
    const watch = setInterval(() => {
      if (P.state !== 'gone') return;
      clearInterval(watch);
      for (const i of closed) solid.remove(id(i));
      for (const p of there) p?.remove();
    }, 1000);
    // people as js/th/folk has them, who look up and answer
    const put = (q, a, b, o) => {
      const t = (q.turn * PI) / 180, p = [q.x + a * cos(t) + b * sin(t), q.z - a * sin(t) + b * cos(t)], f = t + (o.look ?? 0), E = P.site.toCountry(...p), F = P.site.toCountry(p[0] + sin(f), p[1] + cos(f)); // prettier-ignore
      return folk.put({
        id: `${P.id} morning ${there.length}`,
        y: P.y0 + q.y,
        ...o,
        E: E[0],
        N: E[1],
        yaw: atan2(F[0] - E[0], F[1] - E[1]),
      });
    };
    P.tick((dt, eye, time, h) => {
      const on = within(h, HOURS);
      if (solid)
        groups.forEach(([hours], i) => {
          const now = within(h, hours);
          if (now === closed.has(i)) return;
          if (now) (closed.add(i), shut(i, eye));
          else (closed.delete(i), solid.remove(id(i)));
        });
      if (air && lit !== on) {
        lit = on;
        steam.forEach(([a, b, c], i) => air.set(i, a, on ? b : b - 60, c));
      }
      if (folk && on !== there.length > 0) {
        for (const p of there) p?.remove();
        there = [];
        if (!on) return;
        for (const q of S) {
          there.push(put(q, 0, -0.72, { role: 'cook', act: q.kind === 'coffee' ? null : 'cook' }));
          if (q.s % 2 === 0) there.push(put(q, 0.3, 1, { look: PI }));
        }
        for (const q of G) there.push(put({ ...q, turn: 90 }, 0, -0.8, { role: q.goods === 'flowers' ? 'flower' : 'market' }));
        for (const q of T)
          for (const [a, b, look] of [[0.62, 0, -PI / 2], [-0.62, 0, PI / 2], [0, 0.62, PI], [0, -0.62, 0]]) if (any(q.s * 4 + a + b * 2, 9) < 0.72) there.push(put(q, a, b, { look, sit: 0.42, act: any(q.s + a, b) < 0.6 ? 'eat' : 'drink' })); // prettier-ignore
        // those who wait with rice for the monks
        for (const [x, side] of [
          [-64, -4.9],
          [22, -4.9],
          [74, 4.9],
        ]) {
          const E = P.site.toCountry(x, road(x) + side),
            F = P.site.toCountry(x, road(x));
          there.push(folk.scene('alms', { E: E[0], N: E[1], y: P.y0 + y(x, road(x) + side) + 0.12, yaw: atan2(E[0] - F[0], E[1] - F[1]), key: `${P.id} alms ${x}` })); // prettier-ignore
        }
      }
    });
  });
}
