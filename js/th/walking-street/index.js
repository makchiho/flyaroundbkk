// A street of Chiang Mai on the evening that belongs to those who walk: two rows of stalls back to back along its middle, a way on either side,
// chairs for tired feet and musicians in the gaps, cooks in the yards of the temples beside it. market(P, o) builds it for a place whose x runs
// along the street. The place as a whole stands only while the street is closed (`street` in its place.js, asked by js/th/index.js): 16 to 23 h.
// Nothing comes or goes before one's eyes: the market is made of sections, each with its own time for setting up and packing away (after 16, before 23),
// and a section changes only behind the player's back or far off. What does not stand is not solid either, and nobody sits at it.
// Whoever keeps looking until just before 23 sees it packed up: the lights go out, a minute later the goods go, then the frames are folded.
//   o: line   [[x, z], ...] the middle of the street, x growing
//      half   half the width of its asphalt
//      cross  [[x, half width], ...] streets that meet it: no stall stands there
//      sorts  what is sold, in the order in which it comes again and again: names of KINDS in goods.js
//      rests  [[x, 'massage' | 'music'], ...] gaps in the rows
//             ('show': a gap only, for something of the place's own)
//      edge   so many metres from the middle the tables stand along both sides, looking inwards, and people walk between them; without it they stand
//             back to back in the middle. A grill smokes in every gap then, and there are no wires
//      keep   [[x, side, r], ...] so much either way of x on that side (-1 or 1) stays free of stalls: something else stands there
//      bare   true: the street has a paving of its own that takes the light, no asphalt is laid over it
//      hours  [16, 23] when the street is closed
//      yards  [{ x, z, w, d, name }] where the cooks are, x and z the middle
import { lantern } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { spread } from '../market/stalls.js';
import { barbecue, stand, supper, wire } from '../hua-hin-night/index.js';
import { canopy, instrument, KINDS, lamps, recliner, stall, VARIANTS, wares } from './goods.js';
const { floor, hypot, atan2, sin, cos, PI, abs } = Math;
const EACH = 2.3, // metres from stall to stall
  ROW = 0.98, // the middle of a table from the middle of the street
  STREET = 0.04; // the asphalt lies so high above the land
const CANVAS = [0xb8b4a4, 0x9a3a30, 0x2a5f8a, 0xd8cdb0, 0x2f6a4a];
const SECTION = 7, // metres of street that are set up together
  FAR = 62; // so far off a section may come or go in sight
const FRAME = 1,
  GOODS = 2,
  LIGHTS = 3; // so much of a section stands; 0 is the bare street
const REST = { massage: 7.6, music: 4, show: 7.5 }; // half the length of a gap
export function market(
  P,
  { line, half, cross, sorts, rests, yards = [], seed = 1, edge = 0, keep = [], bare = false, hours: [H0, H1] = [16, 23] },
) {
  // ---- the street as a ruler: x along it, off metres to the side (+ towards +z) ----
  const on = (x, off = 0) => {
    let i = 1;
    while (i < line.length - 1 && line[i][0] < x) i++;
    const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz), t = (x - a[0]) / dx; // prettier-ignore
    return [a[0] + dx * t - (dz / l) * off, a[1] + dz * t + (dx / l) * off, (atan2(-dz, dx) * 180) / PI];
  };
  const put = (x, off, face = 0) => { const [X, Z, a] = on(x, off); return [X, P.ground(X, Z) + STREET, Z, a + face]; }; // prettier-ignore
  const A = line[0][0] + 9, B = line.at(-1)[0] - 9; // prettier-ignore
  const free = (x, r) => cross.every(([c, w]) => abs(x - c) > w + r) && rests.every(([c, k]) => abs(x - c) > REST[k] + r);
  // ---- sections: what is set up and packed away together ----
  const r0 = dice(seed * 53), sections = [], section = (x, z, r) => sections.push({ x, z, r, copies: [], folk: [], boxes: [], posts: [], fires: [], open: H0 + 0.05 + 0.7 * r0(), close: H1 - 0.8 + 0.7 * r0(), late: H1 - 0.1 + 0.045 * r0(), up: 0 }) - 1; // prettier-ignore
  for (let x = A; x < B + SECTION; x += SECTION) { const [X, Z] = on(x, 0); section(X, Z, 6.5); } // prettier-ignore
  const of = (x) => Math.max(0, Math.round((x - A) / SECTION));
  const copies = (stage, name, o, model, rows, ks) => {
    const c = P.copies(name, o, model, rows);
    rows.forEach((row, i) => sections[ks[i]].copies.push([c, i, row, stage]));
  };
  // people of a section: nobody is there until it is set up. Number n of all that this place says about people
  let n = 0;
  const HOURS = [0, 0], folk = (k, what, ...a) => { P[what](...a.slice(0, -1), { ...a.at(-1), hours: HOURS }); sections[k].folk.push([n++, what]); }; // prettier-ignore
  // ---- which stall stands where ----
  const STALLS = [], gaps = []; // prettier-ignore
  for (const side of [-1, 1]) {
    const r = dice(seed * 97 + side);
    let n = side < 0 ? 0 : floor(sorts.length / 2);
    for (let x = A; x < B; x += EACH) {
      if (!free(x, EACH / 2) || keep.some(([c, s, r]) => s === side && abs(x - c) < r + EACH / 2)) continue;
      n++;
      if (n % 11 === 7) {
        gaps.push([x, side]);
        continue;
      } // a way through to the other side; prettier-ignore
      STALLS.push({ k: of(x), x: x + (r() - 0.5) * 0.12, side, is: sorts[n % sorts.length], n: STALLS.length, q: r() });
    }
  }
  const at = (s) => (edge ? put(s.x, s.side * edge, s.side > 0 ? 180 : 0) : put(s.x, s.side * ROW, s.side > 0 ? 0 : 180));
  // ---- the ground: the light of the lamps lies on it ----
  // the asphalt once more, a finger's breadth over that of the map, which does not take the light of a place
  // with the line in its middle, and not where streets cross
  const slabs = [];
  for (let x = A - 5; x < B + 5; x += 3.5) if (cross.every(([c, w]) => abs(x - c) > w + 1)) slabs.push(x);
  // four kinds of slab: joints, patches of younger tar, cracks, oil, what is left of the white lines
  for (let v = 0; v < 4 && !bare; v++) {
    const mine = slabs.filter((_, i) => (i * 7 + (i >> 2)) % 4 === v);
    copies(LIGHTS, 'asphalt ' + v, { near: 60, far: 300 }, (g) => {
      const r = dice(seed * 13 + v), W = half - 0.05, flat = (w, d, y) => g.quad([-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d]), any = () => [(r() - 0.5) * 2.4, (r() - 0.5) * 1.7 * W]; // prettier-ignore
      // n corners, not quite round
      const blot = (x, z, a, b, y, n = 16) => { const L = Array.from({ length: n }, (_, k) => { const t = (-k / n) * 2 * PI, q = 0.86 + 0.16 * sin(t * 2 + x * 9) + 0.06 * r(); return [x + cos(t) * a * q, y, z + sin(t) * b * q]; }); for (let k = 1; k + 2 < n; k += 2) g.quad(L[0], L[k], L[k + 1], L[k + 2]); }; // prettier-ignore
      const bar = (x0, z0, x1, z1, w, y) => { const l = hypot(x1 - x0, z1 - z0) || 1, a = ((z1 - z0) / l) * w, b = ((x1 - x0) / l) * w; g.quad([x0 - a, y, z0 + b], [x1 - a, y, z1 + b], [x1 + a, y, z1 - b], [x0 + a, y, z0 - b]); }; // prettier-ignore
      g.solid(false).ink('plain', [0x4b4b4e, 0x474749, 0x4f4e4f, 0x49494d][v], { age: 0.3 });
      flat(1.76, W, 0.025);
      if (g.fine) {
        // younger tar, cut out square
        if (v % 2) { const [x, z] = [(r() - 0.5) * 1.2, (r() < 0.5 ? -1 : 1) * W * 0.62]; g.ink('plain', 0x414144, { age: 0.4 }).quad([x - 0.7, 0.0275, z + 0.55], [x + 0.8, 0.0275, z + 0.5], [x + 0.75, 0.0275, z - 0.55], [x - 0.72, 0.0275, z - 0.5]); } // prettier-ignore
        g.ink('plain', 0x444447, { age: 0.5 });
        for (let k = 0; k < 4; k++) { const [x, z] = any(); blot(x, z, 0.08 + 0.34 * r() ** 2, 0.06 + 0.16 * r(), 0.028 + k * 0.0004); } // prettier-ignore
        // a crack that somebody has sealed
        g.ink('plain', 0x29292b);
        let [x, z] = [-1.75, (r() - 0.5) * W * 1.5];
        while (x < 1.7) { const X = Math.min(1.75, x + 0.25 + 0.4 * r()), Z = z + (r() - 0.5) * 0.35; bar(x, z, X, Z, 0.012 + 0.008 * r(), 0.0296); [x, z] = [X, Z]; } // prettier-ignore
        // every second slab ends in a joint
        if (v < 2) bar(1.73, -W, 1.73, W, 0.018, 0.0296);
        // white lines along the kerbs, worn away in places
        g.ink('plain', 0x9a9994, { age: 0.8 });
        for (const s of [-1, 1]) for (let x = -1.76; x < 1.7; x += 0.44) if (r() < 0.9) bar(x, s * (W - 0.22), x + (r() < 0.8 ? 0.442 : 0.2 + 0.2 * r()), s * (W - 0.22), 0.045, 0.03); // prettier-ignore
      }
      g.ink('plain', 0xb4923a, { age: 0.5 });
      if (!g.fine) flat(1.76, 0.055, 0.031);
      else for (let x = -1.76; x < 1.7; x += 0.44) if (r() < 0.95) bar(x, 0, x + (r() < 0.85 ? 0.442 : 0.25), 0, 0.055, 0.031);
    }, mine.map((x) => put(x, 0)), mine.map(of)); // prettier-ignore
  }
  // ---- stalls ----
  copies(FRAME, 'stalls', { near: 30, close: 7, far: 420 }, stall, STALLS.map((s) => [...at(s), 1, KINDS[s.is].cloth, 0.15 + 0.3 * s.q]), STALLS.map((s) => s.k)); // prettier-ignore
  copies(LIGHTS, 'lamps of the stalls', { near: 30, close: 7, far: 34 }, lamps, STALLS.map((s) => at(s)), STALLS.map((s) => s.k)); // prettier-ignore
  for (const s of STALLS) { const [x, y, z, a] = at(s); sections[s.k].boxes.push([x, z, a, 0.98, 0.42, y, y + 0.8]); } // prettier-ignore
  const covered = STALLS.filter((s) => (s.n * 7 + floor(s.x / 31)) % 5 < 2);
  copies(FRAME, 'canopies', { near: 34, close: 0, far: 500 }, canopy, covered.map((s) => [...at(s), 1, CANVAS[floor(s.q * CANVAS.length)], 0.2]), covered.map((s) => s.k)); // prettier-ignore
  Object.keys(KINDS).forEach((is, i) => {
    const all = STALLS.filter((s) => s.is === is), many = VARIANTS[is] ?? 1; // prettier-ignore
    for (let v = 0; v < many; v++) {
      const mine = all.filter((_, k) => k % many === v), name = 'wares ' + is + (v ? ' ' + (v + 1) : ''); // prettier-ignore
      if (mine.length) copies(is === 'lanterns' ? LIGHTS : GOODS, name, { near: 13, close: 3.2, far: 150 }, (g) => wares(P, g, is, i, v), mine.map((s) => { const [x, y, z, a] = at(s); return [x, y + 0.78, z, a]; }), mine.map((s) => s.k)); // prettier-ignore
    }
  });
  // one lamp for two stalls that stand back to back, warm over lanterns, whiter over silver
  for (const s of STALLS) if ((edge || s.side > 0) && s.n % 2) { const [x, y, z] = put(s.x, s.side * edge); P.lamp(x, y + 2, z, 0.5, KINDS[s.is].lit ?? 0xffcc90, { spark: false, r: 7 }); } // prettier-ignore
  // ---- strings of bulbs from side to side ----
  const wires = [];
  for (let x = A + 6; x < B && !edge; x += 28) if (cross.every(([c, w]) => abs(x - c) > w + 1.5)) wires.push(x);
  copies(LIGHTS, 'wires', { near: 50, far: 300 }, wire, wires.map((x) => { const [X, y, Z, a] = put(x, 0); return [X, y + 4.3, Z, a]; }), wires.map(of)); // prettier-ignore
  for (const x of wires) for (const e of [-5.2, 5.2]) { const [X, y, Z] = put(x, e); sections[of(x)].posts.push([X, Z, 0.06, y, y + 4.3]); } // prettier-ignore
  // ---- rests ----
  const chairs = [], bands = []; // prettier-ignore
  for (const [x, k] of rests) {
    if (k === 'music') bands.push(x);
    else if (k === 'massage') for (const s of [-1, 1]) for (let i = 0; i < 9; i++) chairs.push([x - 6.4 + i * 1.6, s]);
  }
  const chairAt = ([x, s]) => put(x, s * 1.02, s > 0 ? 0 : 180);
  copies(FRAME, 'chairs', { near: 26, close: 6, far: 200 }, recliner, chairs.map((c, i) => [...chairAt(c), 1, [0x2f6a5a, 0x8a2a3a, 0xc88a3a][floor(i / 18) % 3]]), chairs.map(([x]) => of(x))); // prettier-ignore
  const seats = new Map(), seat = (k, row) => (seats.has(k) ? seats.get(k).push(row) : seats.set(k, [row])); // prettier-ignore
  for (const c of chairs) {
    const k = of(c[0]);
    { const [x, y, z, a] = put(c[0], c[1] * 1.2); sections[k].boxes.push([x, z, a, 0.34, 0.9, y, y + 0.7]); } // prettier-ignore
    const q = Math.abs(sin(c[0] * 12.9 + c[1] * 4)); // two of three are taken
    if (q < 0.34) continue;
    const [x, y, z, a] = chairAt(c), t = (a * PI) / 180, to = (d, h, turn) => seat(k, [x + sin(t) * d, y + h, z + cos(t) * d, a + turn]); // prettier-ignore
    to(-0.12, 0.42, 0);
    to(1.28, 0.26, 180);
  }
  // a mat across the middle, on it a fiddle, a lute and a pair of drums, a bowl for what one gives
  copies(FRAME, 'mats of the musicians', { near: 40, close: 9, far: 220 }, (g) => {
    g.solid(false).ink('cloth', 0x8a2a30).box(0, 0.03, 0, 5.6, 0.025, 2.3);
    if (!g.fine) return;
    g.ink('cloth', 0xd8a840).box(0, 0.05, 1.02, 5.6, 0.008, 0.08).box(0, 0.05, -1.02, 5.6, 0.008, 0.08);
    for (let k = 0; k < 3; k++) g.at(-1.6 + k * 1.6, 0.055, -0.5, 0, 1, (g) => instrument(g, [1, 0, 2][k]));
    g.ink('gold').at(0, 0.055, 0.82, 0, 1, (g) => g.round([[0.09, 0], [0.12, 0.02], [0.17, 0.13], [0.16, 0.13], [0.1, 0.03], [0, 0.03]], g.sides(20, 10))); // prettier-ignore
    for (const s of [-1, 1]) g.at(s * 2.65, 0, -0.9, 0, 1, (g) => (g.ink('bamboo', 0x9a8448).tube([[0, 0, 0, 0.025], [0, 2.1, 0, 0.018], [-s * 0.3, 2.2, 0.1, 0.012]], 5), g.at(-s * 0.3, 2.2, 0.1, 0, 1, (g) => lantern(g, 0.4, 0xf6e2b4)))); // prettier-ignore
  }, bands.map((x) => put(x, 0)), bands.map(of)); // prettier-ignore
  for (const x of bands) {
    const [X, Y, Z, a] = put(x, 0), t = (a * PI) / 180, on2 = (u, v) => [X + cos(t) * u + sin(t) * v, Z - sin(t) * u + cos(t) * v]; // prettier-ignore
    for (const s of [-1, 1]) { const [lx, y, lz] = put(x + s * 2.3, -0.6); P.lamp(lx, y + 1.9, lz, 0.36, 0xffc684, { spark: false, r: 6 }); } // prettier-ignore
    for (let k = 0; k < 3; k++) { const [x2, z2] = on2(-1.6 + k * 1.6, -0.62); seat(of(x), [x2, Y + 0.24, z2, a]); } // prettier-ignore
    const [hx, hz] = on2(0, 3);
    folk(of(x), 'crowd', hx, hz, 7, 1.5, { turn: a + 180 });
    P.sound('northern band', X, Y + 0.6, Z, { r: 40 }); // salo, sueng and two small drums
  }
  for (const [x, k] of rests) if (k === 'massage') for (const d of [-5, 0, 5]) { const [X, y, Z] = put(x + d, 0); P.lamp(X, y + 2, Z, 0.26, 0xffc080, { spark: false, r: 6 }); } // prettier-ignore
  // ---- the cooks in the yards of the temples ----
  const cooks = [], tables = [], over = [], fires = []; // prettier-ignore
  yards.forEach(({ x, z, w, d }, k) => {
    const r = dice(seed * 31 + k), G = (x, z) => P.ground(x, z) + 0.02, wide = w / Math.round(w / 9), first = sections.length; // prettier-ignore
    for (let X = x - w / 2; X < x + w / 2 - 1; X += wide) section(X + wide / 2, z, d / 2 + 2);
    const of = (X) => first + Math.min(sections.length - first - 1, Math.max(0, floor((X - x + w / 2) / wide)));
    // along the back and one side, all looking into the yard
    for (let i = 0; i < floor(w / 2.9); i++) { const X = x - w / 2 + 1.5 + i * 2.9, Z = z - d / 2 + 1; cooks.push([X, G(X, Z), Z, 0, cooks.length, of(X)]); } // prettier-ignore
    for (let i = 0; i < floor((d - 5) / 2.9); i++) { const X = x - w / 2 + 1, Z = z - d / 2 + 5 + i * 2.9; cooks.push([X, G(X, Z), Z, 90, cooks.length, of(X)]); } // prettier-ignore
    for (let X = x - w / 2 + 5; X < x + w / 2 - 1; X += 2.7) for (let Z = z - d / 2 + 4.6; Z < z + d / 2 - 1; Z += 2.6) if (r() < 0.86) tables.push([X + r() * 0.5, Z + r() * 0.4, r() * 90, of(X)]); // prettier-ignore
    for (let X = x - w / 2 + 6; X < x + w / 2; X += 8) over.push([X, G(X, z) + 4.3, z, 0, of(X)]);
    for (let X = x - w / 2 + 3; X < x + w / 2; X += 5) for (let Z = z - d / 2 + 2; Z < z + d / 2; Z += 5) P.lamp(X, G(X, Z) + 3.4, Z, 0.45, 0xffc888, { spark: false, r: 7 }); // prettier-ignore
    P.sound('night market', x, 1.6, z, { r: 40 });
  });
  const LARDER = ['food', 'sweets', 'fruit', 'food', 'snacks'];
  copies(FRAME, 'stands of the cooks', { near: 40, close: 8, far: 260 }, stand, cooks.map(([x, y, z, a, n]) => [x, y, z, a, 1, CANVAS[n % 5], 0.3]), cooks.map((c) => c[5])); // prettier-ignore
  for (const [x, y, z, a, , k] of cooks) sections[k].boxes.push([x, z, a, 1.25, 0.6, y, y + 0.85]);
  [...new Set(LARDER)].forEach((is, i) => {
    const mine = cooks.filter((c) => LARDER[c[4] % 5] === is);
    copies(GOODS, 'dishes ' + is, { near: 14, close: 3, far: 90 }, (g) => (g.fine ? spread(g.solid(false), is, 2.25, 1.1, i + 5, { R: 0.2, step: 0.05, tags: P }) : g.ink('plain', KINDS[is].dab).box(0, 0, 0, 2.2, 0.12, 1, { no: 'y' })), mine.map(([x, y, z, a]) => [x, y + 0.8, z, a]), mine.map((c) => c[5])); // prettier-ignore
  });
  const hearth = ([x, y, z, a]) => { const t = (a * PI) / 180; return [x + cos(t) * 0.95 + sin(t) * 1.05, y, z - sin(t) * 0.95 + cos(t) * 1.05, a]; }; // prettier-ignore
  const hot = cooks.filter((c) => LARDER[c[4] % 5] === 'food').map((c) => [...hearth(c), c[5]]);
  if (edge) for (const [x, s] of gaps) hot.push([...put(x + 0.55, s * edge, s > 0 ? 180 : 0), of(x)]);
  copies(GOODS, 'grills', { near: 26, close: 5, far: 60 }, (g) => g.fine && barbecue(g), hot.map((h) => h.slice(0, 4)), hot.map((h) => h[4])); // prettier-ignore
  let air = null;
  for (const [x, y, z, t, k] of hot) sections[k].boxes.push([x, z, t, 0.38, 0.24, y, y + 0.84]); // nobody walks through the embers
  for (const [x, y, z, , k] of hot) { sections[k].fires.push([fires.length, x, y + 0.95, z]); fires.push([x, y + 0.95, z, 0.8, 1]); } // prettier-ignore
  copies(FRAME, 'tables', { near: 28, close: 7, far: 130 }, supper, tables.map(([x, z, t], i) => [x, P.ground(x, z) + 0.02, z, t, 1, [0xc8382c, 0x2a62a8, 0x2f8a4a][i % 3]]), tables.map((t) => t[3])); // prettier-ignore
  for (const [x, z, t, k] of tables) { const y = P.ground(x, z); sections[k].boxes.push([x, z, t, 0.42, 0.42, y, y + 0.75]); } // prettier-ignore
  copies(LIGHTS, 'wires of the yards', { near: 50, far: 260 }, wire, over.map((o) => o.slice(0, 4)), over.map((o) => o[4])); // prettier-ignore
  // ---- people ----
  for (const s of STALLS) {
    const face = s.side > 0 === !edge ? 0 : 180, back = edge ? edge + 0.78 : 0.2, front = edge ? edge - 1 : ROW + 1; // prettier-ignore
    if (s.q < 0.8) { const [x, y, z, a] = put(s.x + 0.45 * s.side, s.side * back, face); seat(s.k, [x, y + 0.44, z, a]); } // prettier-ignore
    if (s.q > 0.62) { const [x, , z, a] = put(s.x - 0.2, s.side * front, face + 180); folk(s.k, 'crowd', x, z, s.q > 0.86 ? 2 : 1, 0.35, { turn: a }); } // prettier-ignore
  }
  for (const [x, , z, a, n, k] of cooks) { const t = (a * PI) / 180; folk(k, 'crowd', x - sin(t) * 1.05, z - cos(t) * 1.05, 1, 0.1, { turn: a }); if (n % 2) folk(k, 'crowd', x + sin(t) * 1.8, z + cos(t) * 1.8, 2, 0.4, { turn: a + 180 }); } // prettier-ignore
  tables.forEach(([x, z, t, n], i) => {
    for (let k = 0; k < 4; k++) {
      if (sin(i * 7.3 + k * 3.1) < -0.1) continue;
      const b = (t * PI) / 180 + (k * PI) / 2;
      seat(n, [x + 0.66 * sin(b), P.ground(x, z) + 0.5, z + 0.66 * cos(b), (b * 180) / PI + 180]);
    }
  });
  for (const [k, rows] of seats) folk(k, 'seat', rows, {});
  // and a free stool for whoever comes by, while the tables stand
  sections.forEach((s, k) => {
    const rows = tables.filter((t) => t[3] === k).flatMap(([x, z, t]) => [0, 90, 180, 270].map((q) => { const b = ((t + q) * PI) / 180; return [x + 0.66 * sin(b), P.ground(x, z) + 0.5, z + 0.66 * cos(b), t + q + 180]; })); // prettier-ignore
    if (rows.length) P.chairs(rows, () => s.up >= GOODS);
  });
  // those who stroll, in stretches of six sections
  for (let k = 0; k * SECTION * 6 < B - A; k++) {
    const x = A + k * SECTION * 6, end = Math.min(B + 6, x + 6 * SECTION), way = (a, b, off) => [0, 1, 2, 3].map((i) => on(a + ((b - a) * i) / 3, off).slice(0, 2)); // prettier-ignore
    // nobody strolls through a show
    const show = rests.find(([c, r]) => r === 'show' && c + REST.show > x && c - REST.show < end), parts = show ? [[x, show[0] - REST.show], [show[0] + REST.show, end]] : [[x, end]]; // prettier-ignore
    for (const s of [-1, 1]) {
      for (const [a, b] of parts) if (b - a > 4) folk(of((a + b) / 2), 'walk', way(a, b, s * (edge ? 0.62 : half - 0.95)), { width: 1.5, perMetre: 0.42 }); // prettier-ignore
      folk(of(x + 3 * SECTION), 'walk', way(x, end, s * (half + (edge ? 0.9 : 1.6))), { width: 1.4, perMetre: 0.1 });
    }
  }
  for (let x = A + 30; x < B; x += 90) { const [X, , Z] = put(x, 0); P.sound('night market', X, 1.6, Z, { r: 52, gain: 0.8 }); } // prettier-ignore
  // ---- setting up and packing away ----
  let page = null, folks = null, begun = false, wait = 0; // prettier-ignore
  P.here(() => {
    import('../../engine.js').then((m) => (page = m));
    import('../../mod/people.js').then((m) => (folks = m));
    if (fires.length)
      import('../market/smoke.js').then((m) => { if (P.state !== 'gone') { air = m.smoke(P, fires, { bulbs: [0.62, 0.42, 0.24] }); for (const s of sections) burn(s); } }).catch((e) => console.error('smoke', e.message)); // prettier-ignore
  });
  const burn = (s) => { for (const [i, x, y, z] of s.fires) air?.set(i, x, s.up >= GOODS ? y : -60, z); }; // prettier-ignore
  const firm = { boxes: [], posts: [] };
  const busy = []; // what is folded just now: [copies, number, row, seconds since, its stage]
  const change = (s, up, seen) => {
    const was = s.up;
    s.up = up;
    for (const [c, i, row, stage] of s.copies) {
      if (begun && was >= stage === up >= stage) continue;
      if (seen && stage < LIGHTS) busy.push([c, i, row, 0, stage]);
      else c.set(i, up >= stage ? row : away(row));
    }
    for (const [i, what] of s.folk) {
      // guests go when the lights go out, the sellers with their goods; the kit looks at the hours in every picture
      const there = up === LIGHTS || (seen && up === GOODS && what === 'seat'), row = P.rows.people[i]; // prettier-ignore
      if (seen && !there && row.on) home(i);
      row.hours = there ? [0, 24] : [0, 0];
    }
    burn(s);
  };
  // whoever is still there walks off along the street, out of a yard first to the pavement, and is gone when they are far away
  const going = []; // [key, seconds, legs still to go]
  const home = (i, leg = 0) => {
    if (!folks) return;
    const key = `${P.id}:home${i}${leg ? '+' : ''}`, w = P.rows.people[i].is === 'seat' ? 0.1 : half - 0.7; // prettier-ignore
    let yard = false;
    folks.leave(leg ? `${P.id}:home${i}` : `${P.id}:folk${i}`, key, (X, Z) => {
      const [x, z] = P.toLocal(X, Z), [u, off] = beside(x, z), out = abs(off) > half + 3, way = i % 2 ? 1 : -1, side = (off < 0 ? -1 : 1) * Math.max(w, Math.min(abs(off), half + 1.4)); // prettier-ignore
      if (out && !leg) yard = true;
      const [a, b] = on(out && !leg ? u + way * 3 : u + way * 95, side), [sx, sz] = P.toScene(a, b), l = hypot(sx - X, sz - Z); // prettier-ignore
      return [
        sx,
        P.y0 + P.ground(a, b) + STREET,
        sz,
        out && !leg ? Math.max(0.5, l / 15) : 0.95 + 0.35 * abs(sin(X * 7.1 + Z * 3.7)),
      ];
    });
    (P.homeward ??= new Set()).add(key);
    going.push([key, yard ? 14 : 66, yard ? i : -1]);
  };
  // the ruler the other way round: how far along the street a point lies, and how far to the side
  const beside = (x, z) => {
    let best = [0, 1e9];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l))), px = x - a[0] - dx * t, pz = z - a[1] - dz * t, d = hypot(px, pz); // prettier-ignore
      if (d < abs(best[1])) best = [a[0] + dx * t, px * -dz + pz * dx < 0 ? -d : d];
    }
    return best;
  };
  const gone = (dt) => {
    for (let k = going.length - 1; k >= 0; k--) {
      const g = going[k];
      if ((g[1] -= dt) > 0) continue;
      going.splice(k, 1);
      if (g[2] < 0) folks.remove(g[0]);
      else home(g[2], 1);
    }
  };
  const away = (row) => [row[0], row[1] - 60, row[2], 0, 0.001];
  // goods sink into their boxes, frames fold up like an umbrella, within the blink of an eye
  const fold = (dt) => {
    for (let k = busy.length - 1; k >= 0; k--) {
      const b = busy[k], [c, i, row, , stage] = b, e = 1 - (b[3] += dt) / 0.3; // prettier-ignore
      if (e <= 0) (c.set(i, away(row)), busy.splice(k, 1));
      else c.set(i, [...row.slice(0, 4), stage === GOODS ? [1, e, 1] : [e, 1, e], ...row.slice(5)]);
    }
  };
  P.tick((dt, eye, time, hour) => {
    if (busy.length) fold(dt);
    if (going.length) gone(dt);
    if (begun && (wait += dt) < 0.2) return;
    wait = 0;
    let ahead = null;
    if (page?.camera) {
      const e = page.camera.matrixWorld.elements, [a, b] = [P.toLocal(0, 0), P.toLocal(-e[8], -e[10])], x = b[0] - a[0], z = b[1] - a[1], l = hypot(x, z) || 1; // prettier-ignore
      ahead = [x / l, z / l];
    }
    let n = 0;
    for (const s of sections) {
      let want = hour >= s.open && hour < s.close ? LIGHTS : 0,
        seen = false;
      if (want === s.up && begun) continue;
      if (begun) {
        const x = s.x - eye.x, z = s.z - eye.z, d = hypot(x, z); // prettier-ignore
        // half the picture is some 45 degrees wide; a little more, for whoever turns round
        const behind = ahead && d > s.r + 1.5 && Math.acos((x * ahead[0] + z * ahead[1]) / d) - Math.asin(s.r / d) > 1.05;
        if (d - s.r < FAR && !behind) {
          // before one's eyes nothing is set up, and packed away only when it cannot wait: one stage after the other
          if (want || hour < s.late) continue;
          want = Math.max(0, GOODS - floor((hour - s.late) / 0.018));
          if (want >= s.up) continue;
          seen = true;
        } else if (n > 5) continue;
      }
      change(s, want, seen);
      n++;
    }
    if (!begun) P.extra.push(firm);
    begun = true;
    if (!n) return;
    page?.shadowsDirty();
    for (const k of ['boxes', 'posts']) firm[k] = sections.flatMap((s) => (s.up >= (k === 'posts' ? LIGHTS : FRAME) ? s[k] : []));
    P.solids();
  });
  return { on, put };
}
