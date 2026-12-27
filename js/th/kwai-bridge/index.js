// The railway bridge over the Khwae Yai at Kanchanaburi. Line, length (247 m) and the outline of the viaduct behind it from the open map; eight
// curved spans of 22.5 m and two straight ones of 33.7 m (three went, two came), 1942-43, and the numbers of the dead after Wikipedia.
// Heights of the banks and the river from Copernicus. Rails and trains belong to js/th/transit: the top of its rails lies at y = .25 here.
import { bench, lampPost, pot } from '../kit/parts.js';
import { boat, truss } from '../kit/town.js';
import { shed, stall } from '../kit/houses.js';
import { dice } from '../kit/ruins.js';
import { place } from './place.js';
export { place };
const { max, round, PI, sin, cos } = Math;
const X = -0.3, // the middle of the track
  TOWN = 123.7, // where the steel begins on the side of the town, and where it ends
  FAR = -123.7,
  END = -198.6, // of the viaduct behind it
  WATER = -8.5, // the river below the deck
  ARCH = (TOWN - FAR) / 11, // a curved span; two straight ones replace three of them
  FLAT = ARCH * 1.5,
  W = 4.75, // between the trusses
  BLACK = 0x1c1f21;
const SPANS = [];
for (let z = TOWN, i = 0; i < 10; i++) {
  const flat = i === 3 || i === 4, l = flat ? FLAT : ARCH; // prettier-ignore
  SPANS.push({ z, l, flat });
  z -= l;
}
// where one steps aside when a train comes: a bay of planks outside the trusses, over every pier, now on one side, now on the other
const BAYS = SPANS.slice(1).map(({ z }, i) => ({ z, s: i & 1 ? -1 : 1 }));
export function build(P) {
  P.flood(0xfff0d0, 1.05, 9);
  // ---- steel ----
  const curved = SPANS.filter((q) => !q.flat),
    straight = SPANS.filter((q) => q.flat);
  P.copies('curved span', { near: 90, far: 2600 }, (g) => span(g, ARCH, false), curved.map(({ z }) => [X, 0, z, 0])); // prettier-ignore
  P.copies('straight span', { near: 90, far: 2600 }, (g) => span(g, FLAT, true), straight.map(({ z }) => [X, 0, z, 0])); // prettier-ignore
  // sleepers, planks beside and between the rails
  P.copies('deck', { near: 60, far: 700 }, deck, Array.from({ length: 22 }, (_, i) => [X, 0, TOWN - (i * (TOWN - FAR)) / 22, 0])); // prettier-ignore
  P.part('planks', { near: 1e4 }, (g) => {
    // one piece to walk on, from bank to bank
    g.ink('teak', 0x6e6254, { age: 0.85, q: 1 }).box(X, -0.02, (TOWN + END) / 2, 3.9, 0.1, TOWN - END, { under: true });
  });
  P.bump({
    // the trusses to the breast, open at the bays
    walls: [1, -1].flatMap((s) => {
      const out = [], stops = BAYS.filter((b) => b.s === s).flatMap((b) => [b.z + 1.1, b.z - 1.1]), p = [TOWN, ...stops, FAR]; // prettier-ignore
      for (let i = 0; i < p.length; i += 2) out.push([X + s * 2.1, p[i], X + s * 2.1, p[i + 1], -0.5, 1.3]);
      for (const b of BAYS.filter((b) => b.s === s)) for (const [ax, az, bx, bz] of [[2.1, 1.1, 3.6, 1.1], [3.6, 1.1, 3.6, -1.1], [3.6, -1.1, 2.1, -1.1]]) out.push([X + s * ax, b.z + az, X + s * bx, b.z + bz, -0.5, 1.3]); // prettier-ignore
      out.push([X + s * 1.95, FAR, X + s * 1.95, END, -0.5, 1.2]);
      return out;
    }),
  });
  P.copies('bay', { near: 50, far: 260, solid: true }, bay, BAYS.map(({ z, s }) => [X + s * 2.85, 0, z, s * 90])); // prettier-ignore
  // ---- piers: concrete, pointed against the current ----
  P.copies('pier', { near: 60, far: 2600, solid: true }, pier, SPANS.slice(1).map(({ z }) => [X, -0.75, z, 0])); // prettier-ignore
  P.part('bridgeheads', { near: 160 }, (g) => {
    for (const [z, s] of [
      [TOWN, 1],
      [FAR, -1],
    ]) {
      // prettier-ignore
      g.ink('concrete', 0x8c877c, { age: 0.75 });
      g.box(X, -5, z + s * 0.9, 6.2, 4.95, 1.8).both((g) => g.box(X + 3.6, -5, z + s * 2.6, 0.5, 5.4, 5.2));
    }
    // the viaduct behind: plate girders on low bents, each a little different, as they were mended
    const n = 7, l = (FAR - END) / n; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const z = FAR - i * l;
      g.ink('metal', 0x33373a, { age: 0.6 }).both((g) => g.box(X + 0.75, -0.75, z - l / 2, 0.08, 0.72, l - 0.2).box(X + 0.75, -0.8, z - l / 2, 0.34, 0.05, l - 0.2, { under: true })); // prettier-ignore
      if (g.fine) for (let k = 0; k <= 5; k++) g.box(X, -0.7, z - 0.4 - (k * (l - 0.8)) / 5, 1.5, 0.5, 0.08);
      g.ink('concrete', 0x8c877c, { age: 0.8 }).box(X, -1.05, z - l, 3.4, 0.3, 0.9, { under: true }).both((g) => g.box(X + 1.1, -3.6, z - l, 0.7, 2.56, 0.7)); // prettier-ignore
      g.ink('teak', 0x5a4a3a, { age: 0.8 }).both((g) => g.beam([X + 1.95, 1, z], [X + 1.95, 1, z - l], 0.07, 0.07).beam([X + 1.95, 0, z], [X + 1.95, 1.05, z], 0.09, 0.09)); // prettier-ignore
    }
  });
  // ---- the square at the bridgehead ----
  P.part('square', { near: 130, solid: false }, (g) => {
    const plan = [[-36, 125], [-14, 125.6], [-3.2, 125.6], [-3.2, 197], [-17, 197], [-23, 154], [-36, 149]], // prettier-ignore
      other = [[2.6, 125.6], [42, 122], [42, 133], [25, 157], [16, 197], [2.6, 197]]; // prettier-ignore
    for (const q of [plan, other]) P.paving(g, q, { mat: 'setts', colour: 0x9c9488, lift: 0.04, kerb: 0.12 });
    // on both sides of the rails planks lie flush, so that one can cross
    g.ink('teak', 0x6e6254, { age: 0.8, q: 1 });
    for (const z of [132, 160]) g.box(X, 0.0, z, 5, 0.2, 4.4);
    P.path(g, [[-20, 101], [30, 101]], 3.4, { mat: 'slabs', colour: 0xa39c8e, lift: -0.02 }); // prettier-ignore
  });
  P.part('stairs', { near: 110 }, (g) => {
    for (const [x, w] of [[-20, 3.2], [14, 3.2]]) P.steps(g, { x, z: 122, turn: 180, w, y: 0.05, mat: 'concrete', cheekMat: 'concrete', cheeks: 0.35 }); // prettier-ignore
    // down to the rafts
    for (const [x, z, y0, y1, l] of GANGWAYS) {
      g.push().move(x, 0, z);
      const n = 9;
      g.ink('metal', 0x5a6266, { age: 0.5 }).both((g) => g.beam([0.75, y0 - 0.12, 0], [0.75, y1 - 0.12, -l], 0.08, 0.2).beam([0.75, y0 + 0.95, 0], [0.75, y1 + 0.95, -l], 0.05, 0.05)); // prettier-ignore
      for (let i = 0; i < n; i++) if (g.fine) g.both((g) => g.box(0.75, y0 + ((y1 - y0) * i) / (n - 1) - 0.1, (-l * i) / (n - 1), 0.04, 1.05, 0.04)); // prettier-ignore
      g.ink('teak', 0x8a7258, { age: 0.7, q: 1 });
      g.quad([-0.75, y0, 0], [0.75, y0, 0], [0.75, y1, -l], [-0.75, y1, -l]);
      g.pop();
    }
  });
  P.part('at the bridgehead', { near: 100 }, (g) => {
    g.at(-9.5, 0, 131, 0, 1, (g) => {
      g.ink('granite', 0x77736c, { age: 0.4 }).box(0, 0, 0, 5.4, 0.5, 0.9).box(0, 0.5, 0, 4.9, 1.5, 0.4);
      P.sign(g.move(0, 0.7, 0.22), ['สะพานข้ามแม่น้ำแคว', 'BRIDGE OVER THE RIVER KWAI'], 4.5, 1.15, {
        back: 0x2c2a27,
        ink: 0xe8dcc0,
      });
    });
    // a plain stone with flowers, for those who built it
    g.at(9.5, 0, 135, -20, 1, (g) => {
      g.ink('granite', 0x6c6862, { age: 0.5 })
        .box(0, 0, 0, 2.6, 0.22, 2)
        .box(0, 0.22, -0.1, 1.5, 1.35, 0.42, { top: [0.94, 0.8] });
      g.solid(false).ink('petal', 0xf0ead8, { p: 1 });
      for (let i = 0; i < 9; i++) g.ball(-0.6 + i * 0.15, 0.27, 0.55 + 0.06 * sin(i * 5), 0.07, 0.05, 0.07, 6);
      g.ink('leaf', 0x4a6a34).ball(0, 0.24, 0.55, 0.75, 0.05, 0.14, 8).solid(true);
    });
    for (const [x, z, a] of [[-16, 136, 90], [-16, 142, 90], [18, 128, 180], [24, 128, 180], [-8, 171, 90], [8, 176, -90]]) g.at(x, 0, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    for (const [x, z, s] of [[-6.4, 134.6, 1], [-12.6, 134.6, 2], [6, 140, 3], [6, 146, 4], [-24, 128, 5]]) g.at(x, 0, z, s * 50, 1, (g) => pot(g, 0.8, s & 1 ? 0x4a7a34 : 0x6a8a3c)); // prettier-ignore
    [[-28, 141, 90, 'cloth', 0x2f6a8a], [-28, 145.4, 90, 'fruit', 0xb8542a], [-22.6, 160, 80, 'food', 0x3a6a3a], [-21.4, 164.6, 80, 'cloth', 0x8a3a5a], [30, 141, -120, 'fruit', 0xc89a2a], [27.6, 145, -120, 'food', 0x2f6a45], [20, 170, -100, 'cloth', 0x9a3a2a]].forEach(([x, z, a, goods, colour], i) => g.at(x, 0, z, a, 1, (g) => stall(g, 2.2, { goods, colour, seed: i, cover: i % 3 ? 'parasol' : 'awning' }))); // prettier-ignore
  });
  const posts = [[-13, 128], [-13, 146], [-12, 164], [-10, 184], [12, 128], [13, 146], [11, 164], [9, 184], [30, 126]]; // prettier-ignore
  P.copies('lamp post', { near: 40, far: 400, solid: true }, (g) => lampPost(g, 3.6, { style: 'globe', colour: 0x2a2e30 }), posts.map(([x, z]) => [x, 0, z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, 3.3, z, 0.55, 0xffe0b0);
  for (const { z } of SPANS) for (const s of [1, -1]) P.lamp(X + s * 2.3, 2.4, z - 8, 0.4, 0xffe6bc, { spark: false }); // prettier-ignore

  // ---- floating restaurants, on their outlines in the map ----
  for (const { x, z, w, l, turn } of RAFTS) P.roof(x, z, turn, w - 1, l - 1.4, WATER + 3.5);
  RAFTS.forEach((r, i) => P.part('raft ' + (i + 1), { near: 130, close: 24 }, (g) => raft(P, g, r)));
  for (const { x, z, w, l, turn } of RAFTS) for (const k of [-0.3, 0.3]) P.lamp(x + k * l * sin((turn * PI) / 180), WATER + 3, z + k * l * cos((turn * PI) / 180), 0.6, w > 9 ? 0xffd8a0 : 0xffe4b8); // prettier-ignore
  P.part('boats', { near: 110, solid: false }, (g) => {
    [[-16, 66, 100, 0xb83a2a], [-15, 63.4, 97, 0x2a6a9a], [-15.6, 60.6, 102, 0xe0a030], [38, 60, 85, 0x2f7a4a]].forEach(([x, z, a, colour]) => g.at(x, WATER, z, a, 1, (g) => boat(g, 9.5, { colour }))); // prettier-ignore
    // a small landing stage for them
    g.ink('metal', 0x4c6a7a, { age: 0.5 }).box(-8, WATER - 0.25, 66, 5, 0.55, 12, { under: true });
    g.ink('teak', 0x8a7258, { q: 1, age: 0.6 }).box(-8, WATER + 0.3, 66, 5, 0.06, 12);
  });
  if (P.flat) P.part('river', { solid: false }, (g) => P.basin(g, place.pads[4].poly, WATER, { rim: 0, colour: 0x4a5a3c })); // only where the land itself is not there

  // ---- the banks ----
  // prettier-ignore
  for (const [kind, x, z, h, wide] of [
    ['rain', -32, 112, 17, 7], ['rain', 41, 112, 18, 8], ['tamarind', 23, 112, 12], ['fig', -44, 120, 15], ['rain', 34, 170, 17, 7], ['flame', -26, 176, 10], ['flame', 12, 152, 9], ['shower', -20, 190, 9], ['shower', 20, 184, 9],
    ['bamboo', -46, 103, 11], ['bamboo', 74, 118, 12], ['bamboo', -84, 97, 12], ['rain', 16, -112, 18, 8], ['rain', -18, -108, 17, 7], ['bamboo', 12, -88, 12], ['bamboo', -13, -84, 11], ['bamboo', -34, -76, 12], ['bamboo', 30, -70, 11],
    ['tamarind', -20, -140, 14], ['rain', 22, -150, 17, 7], ['mango', -18, -168, 11], ['mango', 18, -178, 11], ['tamarind', -19, -196, 14], ['coconut', 40, -92, 13], ['coconut', -46, -92, 14], ['rain', -60, -104, 18, 8], ['rain', 52, -112, 16, 6],
  ]) P.tree(kind, x, z, h, wide ? { wide } : {});
  // ---- life ----
  P.crowd(-7, 128, 5, 3);
  P.crowd(8, 131, 4, 3, { turn: 190 });
  P.crowd(-20, 150, 5, 4);
  P.crowd(22, 152, 3, 3);
  P.walk([[0.9, 190], [0.9, 126], [0.9, 60], [0.9, 0], [0.9, -60], [0.9, -122]], { width: 0.8, perMetre: 0.05 }); // prettier-ignore
  P.walk([[-38, 144], [-12, 140], [-10, 128], [-3, 131]], { width: 2, perMetre: 0.06 }); // prettier-ignore
  for (const b of BAYS.slice(0, 5)) P.crowd(X + b.s * 2.9, b.z, 2, 0.5, { turn: b.s * 90 });
  // a longtail shows its guests the bridge: up the river through one span, round, and back through the next but one
  P.moves('longtail', { at: [0, WATER, 22], far: 700, cast: false }, underway, (o, t) => {
    const L = 230, R = 16.8, s = (t * 5) % (2 * L + 2 * PI * R), a = s < L ? 0 : s < L + PI * R ? (s - L) / R : s < 2 * L + PI * R ? PI : (s - 2 * L) / R; // prettier-ignore
    const along = s < L ? s - L / 2 : s < L + PI * R ? L / 2 : s < 2 * L + PI * R ? L * 1.5 + PI * R - s : -L / 2;
    // on a plan that lies along the river, which runs a little aslant to the bridge
    const u = along + R * Math.sin(a), v = R * Math.cos(a), c = 0.981, k = 0.196; // prettier-ignore
    o.position.set(u * c + v * k, WATER + 0.04 * Math.sin((t * 1.7) % (2 * PI)), 22 + u * k + v * c);
    o.rotation.set(-0.035 + 0.012 * Math.sin((t * 2.3) % (2 * PI)), Math.atan2(Math.cos(a) * c - Math.sin(a) * k, Math.cos(a) * k - Math.sin(a) * c), 0.02 * Math.sin((t * 1.3) % (2 * PI)));
  }); // prettier-ignore
  P.sound('water', X, WATER, 10, { r: 90 });
  P.sound('birds', 34, 6, 110, { r: 80 });
  P.sound('market', -24, 2, 152, { r: 45 });
  P.sound('birds', 14, 4, -110, { r: 80 });
  P.point({ id: 'spans', name: 'Curved and straight', local: 'สะพานเหล็ก', x: X, z: SPANS[3].z, y: 0.1, r: 4, kind: 'view', about: { en: 'The curved spans are the first ones, of 1943. The two straight ones in the middle came after the war, in the place of three that were destroyed.', th: 'ช่วงโค้งคือช่วงเดิมจาก พ.ศ. ๒๔๘๖ ส่วนช่วงตรงสองช่วงตรงกลางสร้างขึ้นหลังสงคราม แทนสามช่วงที่ถูกทำลาย' } }); // prettier-ignore
  P.point({ id: 'stone', name: 'For those who built the line', local: 'อนุสรณ์', x: 9.5, z: 137.6, r: 4, kind: 'view', about: { en: 'More than twelve thousand prisoners of war and some ninety thousand labourers from Burma, Malaya, Java, Thailand and beyond died in building the 415 kilometres of the railway.', th: 'เชลยศึกกว่าหนึ่งหมื่นสองพันคน และแรงงานราวเก้าหมื่นคนจากพม่า มลายู ชวา ไทย และที่อื่น ๆ เสียชีวิตในการสร้างทางรถไฟสายนี้ซึ่งยาว ๔๑๕ กิโลเมตร' } }); // prettier-ignore
  P.point({ id: 'bay', name: 'Step aside', local: 'ที่หลบรถไฟ', x: X + 2.9, z: BAYS[0].z, y: 0.1, r: 2.5, kind: 'seat', about: { en: 'Trains still cross, three times a day in each direction and no faster than one walks. Over each pier a bay of planks gives room until they have passed.', th: 'ทุกวันนี้ยังมีรถไฟผ่านวันละสามเที่ยวทั้งไปและกลับ แล่นช้าไม่เกินคนเดิน เหนือตอม่อทุกต้นมีชานไม้ให้หลบจนกว่ารถจะผ่านไป' } }); // prettier-ignore
}
/** one span with its foot at z = 0, running to z = -l: trusses, cross beams, stringers under the sleepers */
function span(g, l, flat) {
  g.push().move(0, -0.08, 0);
  truss(g, l - 0.25, W, { kind: flat ? 'flat' : 'arch', h: flat ? 6.1 : 5.5, bow: 0.5, deck: '', colour: flat ? 0x262a2c : BLACK, panels: flat ? 8 : 6, age: 0.28 }); // prettier-ignore
  g.ink('metal', BLACK, { age: 0.38 }).both((g) => g.box(0.6, -0.55, -l / 2, 0.24, 0.5, l - 0.2));
  // a rail for the hand along the inside
  if (g.fine) g.both((g) => g.beam([W / 2 - 0.2, 1.1, 0], [W / 2 - 0.2, 1.1, -l], 0.05, 0.05).beam([W / 2 - 0.2, 0.6, 0], [W / 2 - 0.2, 0.6, -l], 0.03, 0.03)); // prettier-ignore
  return g.pop();
}
/** a twenty-second part of the deck: sleepers, a plate between the rails, planks on both sides of them */
function deck(g) {
  const l = (TOWN - FAR) / 22, n = round(l / 0.62), r = dice(4); // prettier-ignore
  g.solid(false);
  if (!g.fine) return g.ink('teak', 0x5a4c3e, { age: 0.8 }).box(0, -0.1, -l / 2, 4.1, 0.2, l, { under: true });
  g.ink('teak', 0x4a3c30, { age: 0.85 });
  for (let i = 0; i < n; i++) g.box(0, -0.12, -((i + 0.5) * l) / n, 2.1, 0.2, 0.24, { under: true });
  g.ink('metal', 0x66625a, { age: 0.75 }).box(0, 0.09, -l / 2, 0.72, 0.02, l);
  // planks laid lengthwise, none quite like the next
  for (const s of [1, -1])
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 3; i++) {
        const c = 0x6a5c4c + ((r() * 5) | 0) * 0x040403;
        g.ink('teak', c, { age: 0.6 + 0.35 * r() }).box(s * (0.86 + k * 0.29), 0.085, -((i + 0.5) * l) / 3, 0.265, 0.05 + 0.012 * r(), l / 3 - 0.015); // prettier-ignore
      }
  return g;
}
/** a bay: a floor of planks on two brackets with a rail round it, open to -z of its own frame, where the bridge is */
function bay(g) {
  g.ink('teak', 0x6e6254, { age: 0.8, q: 1 }).box(0, -0.02, 0, 2.2, 0.12, 1.5, { under: true });
  g.ink('metal', BLACK, { age: 0.38 }).both((g) => {
    g.beam([0.95, -0.1, 0.7], [0.95, -1.3, -0.7], 0.09, 0.09);
    g.box(1.06, 0, 0.7, 0.07, 1.15, 0.07).box(1.06, 0, -0.65, 0.07, 1.15, 0.07);
    g.beam([1.06, 1.1, 0.7], [1.06, 1.1, -0.7], 0.05, 0.05).beam([1.06, 0.6, 0.7], [1.06, 0.6, -0.7], 0.04, 0.04);
  });
  return g.beam([-1.06, 1.1, 0.7], [1.06, 1.1, 0.7], 0.05, 0.05).beam([-1.06, 0.6, 0.7], [1.06, 0.6, 0.7], 0.04, 0.04);
}
/** a pier: rounded towards the current on both sides, a broader foot in the water */
function pier(g) {
  const nose = (w, d, n = 7) => { const P = []; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const a = (s > 0 ? 0 : PI) + (i / n) * PI - PI / 2; P.push([s * (w / 2 - d / 2) + (Math.cos(a) * d) / 2, (-Math.sin(a) * d) / 2]); } return P; }; // prettier-ignore
  g.ink('concrete', 0x8e897e, { age: 0.8 });
  const n = g.fine ? 7 : 2;
  g.push().move(0, -11.5, 0).courses(nose(8.2, 3.4, n), [[0, 0], [0, 4.4], [-0.35, 4.7]]).pop(); // prettier-ignore
  g.push().move(0, -6.8, 0).courses(nose(7, 2.3, n), [[0, 0], [-0.22, 5.9], [0.02, 6], [0.02, 6.6], [-0.05, 6.65]]).pop(); // prettier-ignore
  // shoes under the trusses
  return g.ink('metal', BLACK, { age: 0.38 }).both((g) => g.box(W / 2, -0.15, 0, 0.6, 0.65, 1.5));
}
/** a longtail with its man at the engine, four guests and a sunshade over them; the bow towards +z */
function underway(g) {
  boat(g, 11, { colour: 0xc8402c });
  const body = (x, y, z, coat, legs, tall) => {
    g.ink('cloth', legs, { age: 0.3 }).tube(tall ? [[x, y, z, 0.13], [x, y + 0.8, z, 0.16]] : [[x, y + 0.1, z + 0.42, 0.12], [x, y + 0.14, z, 0.17]], 7); // prettier-ignore
    const k = y + (tall ? 0.8 : 0.1);
    g.ink('cloth', coat, { age: 0.2 }).tube([[x, k, z, 0.17], [x, k + 0.34, z, 0.2], [x, k + 0.52, z, 0.13], [x, k + 0.6, z, 0.06]], 8); // prettier-ignore
    g.both((g) => g.tube([[0.2, k + 0.5, z, 0.055], [0.27, k + 0.24, z + 0.1, 0.05], [0.16, k + 0.16, z + 0.32, 0.04]], 5)); // prettier-ignore
    g.ink('plain', 0x9a6a48).ball(x, k + 0.74, z, 0.1, 0.13, 0.11, 8);
    g.ink('thatch', 0xd8bc7a).round([[0.27, k + 0.8], [0.12, k + 0.87], [0, k + 0.95]].map(([r, h]) => [r, h]), 10); // prettier-ignore
  };
  body(0, 0.12, -4.1, 0x2f5a8a, 0x2a2c34, true);
  for (const [z, c] of [[-1.6, 0xe8e2d4], [-0.5, 0xd8503a], [0.6, 0x3a8a6a], [1.7, 0xe0b040]]) body(0, 0.22, z, c, 0x39404c); // prettier-ignore
  g.ink('metal', 0x8a8c8e, { age: 0.4 });
  for (const z of [-2.2, 2.4]) g.both((g) => g.beam([0.62, 0.3, z], [0.62, 1.75, z], 0.035, 0.035));
  g.ink('cloth', 0x2f6fae, { age: 0.25 }).sheet((u, v) => [(u - 0.5) * 1.5, 1.75 + 0.22 * Math.sin(u * PI), -2.4 + 5 * v], 6, 1, {
    thick: 0.02,
  });
}
// rafts: middle, size, turn, and what they look like
// prettier-ignore
const RAFTS = [
  { x: 55.2, z: 84, w: 15, l: 30, turn: 62, roof: 0x8a3a2a, seed: 1 },
  { x: 25, z: 76.8, w: 13.5, l: 12.6, turn: 90, roof: 0x3a5a4a, seed: 2 },
  { x: -46, z: 69, w: 9, l: 30, turn: 88, roof: 0x4a5a6a, seed: 3 },
  { x: -36, z: 78, w: 6, l: 12, turn: 0, roof: 0x8a6a3a, seed: 4 },
];
// from the bank to a raft: x, z of its upper end, heights above and below, length
const GANGWAYS = [[24.9, 98.4, -3.15, WATER + 0.6, 15.2], [-36, 98.4, -3.15, WATER + 0.6, 14.2], [-8, 98.4, -3.15, WATER + 0.4, 26.4]]; // prettier-ignore
/** a restaurant on pontoons: steel floats, a deck of planks, a long roof, tables with cloths, flower boxes along the rail */
function raft(P, g, { x, z, w, l, turn, roof, seed }) {
  const r = dice(seed), y = 0.55; // prettier-ignore
  g.push().move(x, WATER, z).turn(turn);
  g.ink('metal', 0x3c5a6a, { age: 0.7 });
  for (const s of [-1, 0, 1]) g.box(s * w * 0.36, -0.5, 0, w * 0.2, y + 0.4, l - 0.4, { under: false });
  g.ink('teak', 0x8e7860, { age: 0.6, q: 1 }).box(0, y - 0.12, 0, w, 0.16, l, { under: true });
  g.move(0, y + 0.04, 0);
  shed(g, w - 1, l - 1.4, { h: 2.9, colour: roof, posts: 3.6, age: 0.6 });
  if (g.fine) {
    // the rail, with boxes of flowers on it
    g.ink('teak', 0xd8ccb4, { age: 0.4 });
    for (const [a, b] of [
      [
        [-w / 2, l / 2],
        [w / 2, l / 2],
      ],
      [
        [w / 2, l / 2],
        [w / 2, -l / 2],
      ],
      [
        [w / 2, -l / 2],
        [-w / 2, -l / 2],
      ],
      [
        [-w / 2, -l / 2],
        [-w / 2, l / 2],
      ],
    ].slice(0, 3)) {
      // prettier-ignore
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(2, round(len / 1.8)); // prettier-ignore
      g.beam([a[0], 0.95, a[1]], [b[0], 0.95, b[1]], 0.07, 0.07).beam([a[0], 0.5, a[1]], [b[0], 0.5, b[1]], 0.04, 0.04);
      for (let i = 0; i <= n; i++) g.box(a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n, 0.07, 0.95, 0.07);
    }
    g.solid(false).both((g) => {
      g.ink('teak', 0x6a4a34).box(w / 2 - 0.16, 0.62, 0, 0.24, 0.2, l - 1.2, { under: true });
      g.ink('leaf', 0x4a7a34, { q: 0.8 });
      for (let i = 0; i < l / 0.7; i++) g.ball(w / 2 - 0.16, 0.92, -l / 2 + 0.7 + i * 0.68, 0.2, 0.17, 0.34, 5);
    });
    g.solid(true);
  }
  // tables in two or three rows; a counter with the kitchen at one end
  const rows = max(1, Math.floor((w - 2) / 3.1)), n = Math.floor((l - 5) / 2.9); // prettier-ignore
  for (let i = 0; i < rows; i++)
    for (let k = 0; k < n; k++)
      g.at((i - (rows - 1) / 2) * 3.1, 0, -l / 2 + 4.4 + k * 2.9, 0, 1, (g) => {
        g.ink('cloth', [0xb03a30, 0xe8e0cc, 0x2f6a6a, 0xd8a040][(seed + (r() < 0.2 ? 1 : 0)) % 4]).box(
          0,
          0.42,
          0,
          1.4,
          0.32,
          0.84,
        );
        if (!g.fine) return;
        g.solid(false).ink('teak', 0x6a4a34, { age: 0.3 }).both((g) => { for (const z of [-0.85, 0.85]) g.box(0.35, 0.42, z, 0.42, 0.05, 0.4, { under: true }).box(0.35, 0.47, z + Math.sign(z) * 0.19, 0.42, 0.45, 0.04).box(0.35, 0, z, 0.36, 0.42, 0.34); }); // prettier-ignore
        if (g.close) g.ink('china', 0xf0ece4, { p: 1 }).both((g) => g.round([[0.12, 0.75], [0.13, 0.765], [0, 0.755]], 10)).ink('glass', 0xc8dcd8).box(0, 0.74, 0.1, 0.07, 0.2, 0.07); // prettier-ignore
        g.solid(true);
      });
  g.ink('teak', 0x5a3c28, { age: 0.3 }).box(0, 0, -l / 2 + 1.6, w - 4, 1.05, 0.6);
  g.ink('lamp', 0xffdca0).solid(false);
  if (g.fine)
    for (let i = 0; i < l / 1.5; i++)
      g.both((g) => g.ball(w / 2 - 0.4, 2.62 - 0.12 * sin(((i % 3) / 3) * PI), -l / 2 + 1 + i * 1.5, 0.05, 0.07, 0.05, 5));
  return g.solid(true).pop();
}
