// The railway market of Mae Klong (Samut Songkhram): stalls on both sides of a metre-gauge line whose awnings are folded back for each train.
// Ground plan of rail, roads, market hall and rows after open map data; heights, stalls and the station's looks are my own reading of how it is generally described.
import { stepAside } from './aside.js';
import { dice } from '../kit/ruins.js';
import { COPY } from '../kit/mats.js';
import { awning, bulb, crates, hanging, parasol, scales, spread, stool, strut, table, CLOTHS, PLASTIC } from '../market/stalls.js'; // prettier-ignore
import { BOARDS, LOW, ROWS, STALLS } from './stock.js';
import { beside, byRail, track } from './track.js';
import { RUST } from './rust.js';
import { drawnBack, listen, trains } from './train.js';
import { station, tracks, dummy } from './station.js';
import { hall, HALL, tint } from './hall.js';
import { town } from './town.js';
export { place } from './place.js';
const { abs, floor, max, min } = Math;
const HINGE = 2.35,
  HIGH = 2.55,
  BOARD = 2.12,
  DEEP = 1.0; // of the awnings; width and depth of a board of goods // prettier-ignore
const SEEN = { near: 13, far: 13, close: 2.6 }; // goods one by one; from further off a dab of colour on the board stands for them
const DABS = {
  veg: 0x5f8a34,
  herbs: 0x7a8a3c,
  fruit: 0xd8902c,
  mackerel: 0xa8b0b0,
  sea: 0xb8b0a8,
  eggs: 0xcf9e72,
  sweets: 0xd8a860,
  food: 0xb87838,
};
export function build(P) {
  P.skin(RUST);
  listen(P);
  const ground = (g) => {
    // worn concrete beside the rail, wet where the fish is sold
    const N = 24, edge = (side, d) => Array.from({ length: N + 1 }, (_, i) => { const [x, , z] = beside(-60 + (i * 152) / N, side, 0, 0, -d); return [x, z]; }); // prettier-ignore
    const S = [edge(-1, 6.2), edge(-1, 0.62), edge(1, 0.62), edge(1, 6.2)];
    g.ink('concrete', 0x8c867a, { age: 0.75, p: 0.2 });
    for (const [a, b] of [[S[0], S[1]], [S[2], S[3]]])
      for (let i = 0; i < N; i++) g.quad([b[i][0], 0.045, b[i][1]], [b[i + 1][0], 0.045, b[i + 1][1]], [a[i + 1][0], 0.045, a[i + 1][1]], [a[i][0], 0.045, a[i][1]].map((v) => v), { E: false, N: [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]] }); // prettier-ignore
  };
  tracks(P, ground);
  station(P);
  hall(P);
  town(P);

  // ---- what stays where it is, two dozen metres of it to a part ----
  const LONG = 24;
  for (let k = 0; k * LONG - 58 < 88; k++) {
    const mine = STALLS.filter((s) => floor((s.u + 58) / LONG) === k);
    if (mine.length) P.part('stalls ' + k, { near: 60, close: 0 }, (g) => mine.forEach((s) => byRail(g, s.u, s.side, (g) => stand(P, g, s)))); // prettier-ignore
  }

  const T0 = trains(P),
    now = STALLS.map((s) => drawnBack(T0, s.u, s.late)); // how far each has drawn itself back

  // ---- goods: the same boards on tables, on the little carts that run back on rails, and in the hall ----
  const rows = BOARDS.map(() => []),
    low = ROWS.map(() => []),
    carts = [];
  for (const [i, s] of STALLS.entries()) {
    s.at = rows[s.low].length;
    rows[s.low].push(cart(s, now[i], 0.44));
    rows[s.high].push([...beside(s.u, s.side, -0.14, 0.88, -2.95)]);
    if (s.row >= 0 && s.cover !== 'parasol') low[s.row].push(beside(s.u, s.side, 0, 0.05, -1.1));
    carts.push([...cart(s, now[i], 0), 1, DABS[BOARDS[s.low][0]] ?? 0x9a8a5a]);
  }
  for (const [b, row] of HALL) rows[b].push(row);
  ROWS.forEach(([theme, seed], i) => P.copies('row ' + theme, SEEN, (g) => g.fine && spread(g, theme, BOARD, 0.42, seed, { R: 0.18, tags: P, low: true }), low[i])); // prettier-ignore
  const boards = BOARDS.map(([theme, seed], i) =>
    P.copies('goods ' + theme + seed, SEEN, (g) => g.fine && spread(g, theme, BOARD, DEEP, seed, { tags: P, step: 0.05, low: i < LOW }), rows[i])); // prettier-ignore
  const wheels = P.copies('carts', { near: 60, far: 60 }, (g) => g.fine && cartModel(g), carts);

  // ---- cloth over the rail ----
  const at = (s) => now[STALLS.indexOf(s)],
    plain = STALLS.filter((s) => s.cover === 'awning'),
    striped = STALLS.filter((s) => s.cover === 'striped'),
    shades = STALLS.filter((s) => s.cover === 'parasol'),
    roofed = [...plain, ...striped];
  const A = P.copies('awnings', { near: 24, far: 900 }, (g) => awning(g), plain.map((s) => cloth(s, at(s)))),
    B = P.copies('striped awnings', { near: 24, far: 900 }, (g) => awning(g, true), striped.map((s) => cloth(s, at(s)))),
    C = P.copies('parasols', { near: 440, far: 440 }, (g) => g.fine && parasol(g), shades.map((s) => cloth(s, at(s)))),
    D = P.copies('struts', { near: 70, far: 70 }, (g) => g.fine && strut(g), roofed.flatMap((s) => [-1, 1].map((e) => pole(s, at(s), e)))); // prettier-ignore
  plain.forEach((s, i) => ((s.set = A), (s.i = i)));
  striped.forEach((s, i) => ((s.set = B), (s.i = i)));
  shades.forEach((s, i) => ((s.set = C), (s.i = i)));
  roofed.forEach((s, i) => (s.poles = i * 2));
  // the talk of the market, there and there along the rail: it falls while the train goes by and comes back behind it
  for (const [x, r] of [[0, 60], [40, 50]]) P.sound('market', x, 1.5, 0, { r }); // prettier-ignore
  let way = null, veils = null; // prettier-ignore
  if (!P.flat) import('../../play/solid.js').then((m) => (veils = m.veils)).catch(() => {});
  if (!P.flat) import('../../mod/people.js').then((m) => (way = m.makeWay)).catch(() => {});
  let aside = null;
  if (!P.flat) import('../../play/index.js').then((m) => (aside = stepAside(P, m))).catch(() => {});
  P.tick((dt, eye) => {
    const T = trains(P);
    aside?.(T);
    for (const q of P.rows.sounds) if (q.kind === 'market') q.gain = 1 - 0.72 * drawnBack(T, q.x, 0.5);
    STALLS.forEach((s, i) => {
      const c = drawnBack(T, s.u, s.late);
      if (abs(c - now[i]) < 0.002) return;
      now[i] = c;
      s.set.set(s.i, cloth(s, c));
      if (s.poles !== undefined) for (const e of [0, 1]) D.set(s.poles + e, pole(s, c, e * 2 - 1));
      boards[s.low].set(s.at, cart(s, c, 0.44));
      wheels.set(i, [...cart(s, c, 0), 1, carts[i][5]]);
    });
    // the camera keeps out of cloth that hangs folded beside the rail
    if (veils) {
      const L = STALLS.flatMap((s, i) => {
        const c = now[i], [x, , z, t] = beside(s.u, s.side, 0, 0, -HINGE + reach(s, c) / 2); // prettier-ignore
        if (c < 0.3 || s.cover === 'parasol' || abs(x - eye.x) > 12) return [];
        const [X, Z] = P.toScene(x, z);
        return [[X, Z, (t * Math.PI) / 180 + P.site.turn, s.w / 2 + 0.12, reach(s, c) / 2 + 0.12, P.y0 + HIGH - 0.45 - 0.38 * sag(c), P.y0 + HIGH + 0.1]];
      }); // prettier-ignore
      L.length ? veils.set(P.id, L) : veils.delete(P.id);
    }
    if (!way || !T.length) return;
    // people step out of its way along the stretch it is about to pass
    const [a, b, v, to] = T[0], from = max(-62, to > 0 ? a - 4 : a - 24), till = min(90, to > 0 ? b + 24 : b + 4); // prettier-ignore
    if (till - from < 6 || v < 0.3) return;
    const mid = (from + till) / 2, p = track(max(from, mid - 45)), q = track(min(till, mid + 45)); // prettier-ignore
    way(...P.toScene(p[0], p[1]), ...P.toScene(q[0], q[1]), 1.68, min(1, (till - from - 6) / 14));
  });
  if (P.flat) dummy(P);

  // ---- people: buyers on the track, sellers behind their tables ----
  const r = dice(77);
  for (let u = -54; u < 84; u += 3.4 + (u > 44 ? 3 : 0)) { const [x, z] = track(u); P.crowd(x, z + (r() - 0.5) * 0.9, r() < 0.7 ? 2 : 3, 0.85); } // prettier-ignore
  P.walk(Array.from({ length: 13 }, (_, i) => { const [x, z] = track(-66 + i * 12.5); return [x, z]; }), { width: 0.9, perMetre: 0.22 }); // prettier-ignore
  for (const s of STALLS) if (s.seed % 4) { const [x, , z, t] = beside(s.u, s.side, 0.3, 0, -4); P.crowd(x, z, 1, 0.15, { turn: t }); } // prettier-ignore
  for (const s of STALLS) if (s.seed % 2) { const [x, y, z] = beside(s.u, s.side, -0.4, 2.1, -2.7); P.lamp(x, y, z, 0.16, 0xffe0b0, { spark: false, r: 4 }); } // prettier-ignore
  P.point({ id: 'rail', name: 'The market on the railway', local: 'ตลาดร่มหุบ', x: 8, z: 0, r: 7, kind: 'view', about: 'Its Thai name means the market that folds its umbrellas. A train comes every twenty minutes here; in the real town it is a few a day. Step aside when you hear the horn.' }); // prettier-ignore
  P.point({ id: 'mackerel', name: 'Mackerel of Mae Klong', local: 'ปลาทูแม่กลอง', x: -46, z: 1.5, r: 5, kind: 'food', about: 'Steamed in small round baskets, with their heads bent down so that they fit: face bent, neck broken, as people here say.' }); // prettier-ignore
}

// a stall's little cart: c: how far it is drawn back; y: of its goods
function cart(s, c, y) {
  return beside(s.u, s.side, 0, y, -1.84 - 0.56 * c);
}
// its awning or parasol
function cloth(s, c) {
  if (s.cover === 'parasol') {
    const [x, y, z, t] = beside(s.u, s.side, 0, 2.0 + 0.1 * c, -2.05 - 0.3 * c);
    return [x, y, z, t, [1.42 - 1.18 * c, 0.42 + 0.75 * c, 1.42 - 1.18 * c], s.colour];
  }
  const [x, y, z, t] = beside(s.u, s.side, 0, HIGH - 0.1 * s.late, -HINGE);
  return [x, y, z, t, [s.w, sag(c), reach(s, c)], s.colour, 0.3 + 0.4 * s.late];
}
const reach = (s, c) => (2.3 + 0.25 * s.late) * (1 - c) + 0.4 * c,
  sag = (c) => 0.95 + 1.9 * c * c;
// the pole that holds its front edge up; e: -1 or 1, which side of it
function pole(s, c, e) {
  const top = HIGH - 0.1 * s.late - 0.38 * sag(c);
  return [...beside(s.u, s.side, e * (s.w / 2 - 0.12), 0.96, -2.4), [1, top - 0.96, 0.05 + reach(s, c)]];
}
function cartModel(g) {
  g.ink('plain', COPY).box(0, 0.436, 0, 2.0, 0.03, 0.9);
  g.ink('teak', 0x8a6a48, { q: 1, age: 0.7 }).box(0, 0.4, 0, 2.2, 0.035, 1.04, { under: true });
  g.ink('metal', 0x5a6a70, { age: 0.7 }).both((g) => g.box(0.98, 0.08, 0.42, 0.045, 0.32, 0.045, { no: 'Y' }).box(0.98, 0.08, -0.42, 0.045, 0.32, 0.045, { no: 'Y' }).box(0.98, 0.1, 0, 0.04, 0.04, 0.9, { under: true })); // prettier-ignore
  g.box(0, 0.34, 0.47, 2.1, 0.05, 0.035, { under: true });
  for (const x of [-0.98, 0.98]) for (const z of [-0.42, 0.42]) g.ink('plain', 0x1c1c1c).at(x, 0.05, z, 0, 1, (g) => g.roll(90).round([[0.05, -0.015], [0.05, 0.015], [0, 0.015]], 10)); // prettier-ignore
  return g;
}
// posts, roof, table, lamps, what hangs and what is stacked behind; the rail is at z = 0
function stand(P, g, s) {
  const { w, seller, seed } = s, r = dice(seed * 7 + (s.side > 0 ? 500 : 0)), tin = r() < 0.45; // prettier-ignore
  if (!g.fine) {
    g.ink('plain', tint(s.high)).box(0, 0.8, -2.95, 2.1, 0.24, 1);
    return g.ink(tin ? 'iron' : 'plain', tin ? undefined : CLOTHS[(seed * 3) % CLOTHS.length], { age: 0.7 }).quad([-w / 2, 2.6, -2.3], [w / 2, 2.6, -2.3], [w / 2, 3.02, -5], [-w / 2, 3.02, -5]); // prettier-ignore
  }
  // the little rails the cart runs on, let into the floor
  g.ink('metal', 0x6a5a4a, { age: 0.8 }).both((g) => g.box(0.98, 0.045, -2.1, 0.04, 0.018, 1.7));
  g.ink(r() < 0.5 ? 'bamboo' : 'metal', r() < 0.5 ? 0x9a8a68 : 0x7a8488, { age: 0.6 });
  for (const e of [-1, 1]) g.box(e * (w / 2 - 0.02), 0, -2.4, 0.05, 2.62, 0.05, { no: 'Y' }).box(e * (w / 2 - 0.02), 0, -4.9, 0.05, 3.0, 0.05, { no: 'Y' }); // prettier-ignore
  g.beam([-w / 2, 2.58, -2.4], [w / 2, 2.58, -2.4], 0.05, 0.05).beam([-w / 2, 2.2, -2.46], [w / 2, 2.2, -2.46], 0.03, 0.03);
  g.push().solid(false);
  if (tin) g.ink('iron', undefined, { age: 0.75 });
  else g.ink('cloth', CLOTHS[(seed * 3) % CLOTHS.length], { age: 0.4 });
  g.quad([-w / 2 - 0.05, 2.6, -2.25], [w / 2 + 0.05, 2.6, -2.25], [w / 2 + 0.05, 3.02, -5.05], [-w / 2 - 0.05, 3.02, -5.05], { E: false }); // prettier-ignore
  if (r() < 0.6) g.ink('cloth', CLOTHS[(seed * 5 + 2) % CLOTHS.length], { age: 0.4 }).quad([-w / 2, 0.9 + r() * 0.5, -4.98], [w / 2, 1 + r() * 0.4, -4.98], [w / 2, 3, -5], [-w / 2, 3, -5], { p: [0.04, 0.04, 0, 0], E: false }); // prettier-ignore
  g.pop();
  g.at(0, 0, -2.95, 0, 1, (g) => table(g, w - 0.3, 1.12, 0.88, { colour: [0x8a6a48, 0x9a7a50, 0x7a6a58][seed % 3] }));
  g.at(w / 2 - 0.27, 0.88, -2.72, -8, 0.82, (g) => scales(g, [0xd8641a, 0x2f7a5a, 0x3a6a9a][seed % 3]));
  if (!g.close) g.ink('plain', tint(s.high)).box(-0.14, 0.87, -2.95, 1.9, 0.06, 0.8);
  // bulbs under red shades over the front of the table
  for (let i = 0; i < 2; i++) g.at((i - 0.5) * w * 0.5, 2.62, -2.75, 0, 1, (g) => bulb(g, 0.42 + 0.12 * r(), ['sea', 'mackerel'].includes(seller.is) || r() < 0.6 ? 0xc8281c : 0x2f7a4a)); // prettier-ignore
  if (seller.hang) g.at(0, 2.18, seller.hang === 'shirts' ? -2.62 : -2.5, 0, 1, (g) => hanging(g, w * 0.86, seller.hang, seed));
  // crates and boxes behind, a stool, a bag of bags
  const n = 1 + floor(r() * 2);
  for (let i = 0; i <= n; i++) g.at((i - n / 2) * 0.68 - 0.1, 0.045, -4.68, (r() - 0.5) * 8, 1, (g) => crates(g, 2 + floor(r() * 4), seed * 5 + i)); // prettier-ignore
  g.at(-w / 2 + 0.42, 0.045, -3.86, r() * 40, 1, (g) => stool(g, PLASTIC[seed % PLASTIC.length]));
  if (seed % 5 === 0) g.at(0, 2.86, -2.36, 0, 1, (g) => P.sign(g, [seller.name], min(w - 0.2, 0.32 * [...seller.name].length * 0.42 + 0.5), 0.36, { back: [0xf4ecd8, 0xc83428, 0x2a6a4a][seed % 3], ink: seed % 3 ? 0xfff4d8 : 0xb01c18, thick: 0.03 })); // prettier-ignore
  if (['sea', 'mackerel'].includes(seller.is))
    g.at(w / 2 - 0.3, 0.045, -3.8, 0, 1, (g) =>
      g
        .ink('plain', 0x2a62a8, { age: 0.3 })
        .round(
          [
            [0.2, 0],
            [0.25, 0.5],
            [0.26, 0.52],
            [0.23, 0.5],
          ],
          14,
        )
        .ink('water', 0x3a4a44)
        .round(
          [
            [0.235, 0.42],
            [0, 0.42],
          ],
          12,
        ),
    ); // a tub of water // prettier-ignore
  return g;
}
