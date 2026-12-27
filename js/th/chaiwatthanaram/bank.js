// The way along the river from the quay of the temple to the pier of the island boat (js/th/transit, route `ayutthaya`). In the open map a riverside
// walk on piles begins at x = -178 and runs on down the river; this is the piece that was missing, with a bridge over the mouth of the ditch.
import { lampPost } from '../kit/parts.js';
// the middle of it and its height, from the quay to the gangway of the pier
export const WALK = [[-70.6, 0.05, 120.6], [-80, 0.14, 123], [-96, 0.1, 126.8], [-104, -0.1, 130.6], [-122, -0.24, 134], [-142, -0.08, 138.6], [-164, 0.16, 144.4], [-177, 0.2, 149.4], [-190, 0.14, 154.6], [-206, -0.06, 159], [-224, -0.42, 163.6], [-237.4, -0.8, 167.6], [-238, -0.85, 170.6]]; // prettier-ignore
const WIDE = 2.6, LAMPS = [2, 4, 6, 8, 10]; // prettier-ignore
const { hypot, ceil } = Math;
const left = WALK.map((_, i) => {
  // square to the way, on the side of the river (+z); at a bend half way between
  const n = (a, b) => ((x, z) => [-z / hypot(x, z), x / hypot(x, z)])(b[0] - a[0], b[2] - a[2]), a = i ? n(WALK[i - 1], WALK[i]) : null, b = WALK[i + 1] ? n(WALK[i], WALK[i + 1]) : null, m = a && b ? [a[0] + b[0], a[1] + b[1]] : (a ?? b), l = hypot(...m), k = a && b ? 2 / l : 1; // prettier-ignore
  return [(m[0] / l) * -k, (m[1] / l) * -k];
});
/** a point s metres to the river of the middle, at corner i */
const off = (i, s, y = 0) => [WALK[i][0] + left[i][0] * s, WALK[i][1] + y, WALK[i][2] + left[i][1] * s];
/** strips for `clear` in place.js: no grass, tree or house stands on it */
export const strips = WALK.slice(1).map((_, i) => [[i, 2.3], [i + 1, 2.3], [i + 1, -2.3], [i, -2.3]].map(([k, s]) => ((p) => [p[0], p[2]])(off(k, s)))); // prettier-ignore
export function bank(P) {
  P.part('riverside walk', { near: 170, close: 20 }, (g) => {
    const h = WIDE / 2, stone = () => g.ink('concrete', 0xb4aea2, { age: 0.6 }); // prettier-ignore
    for (let i = 1; i < WALK.length; i++) {
      const [a, b, c, d] = [off(i - 1, -h), off(i, -h), off(i, h), off(i - 1, h)], low = (p) => [p[0], p[1] - 0.24, p[2]]; // prettier-ignore
      stone().quad(a, b, c, d);
      g.quad(low(c), low(d), d, c).quad(low(a), low(b), b, a);
      const l = hypot(WALK[i][0] - WALK[i - 1][0], WALK[i][2] - WALK[i - 1][2]), n = ceil(l / 3.2), mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t); // prettier-ignore
      // piles in pairs, posts of the railing over those on the river's side; both sides on the bridge
      for (let j = 0; j < n; j++) {
        const t = j / n, r = mix(off(i - 1, h - 0.12), off(i, h - 0.12), t), s = mix(off(i - 1, 0.12 - h), off(i, 0.12 - h), t), deep = i <= 2 ? 5 : 2.6; // prettier-ignore
        g.ink('concrete', 0x8f897c, { age: 0.9 });
        for (const p of [r, s]) g.box(p[0], p[1] - deep, p[2], 0.2, deep - 0.05, 0.2);
        if (i === WALK.length - 1) continue;
        for (const p of i <= 2 ? [r, s] : [r]) g.ink('concrete', 0xc2bcac, { age: 0.6 }).box(p[0], p[1] - 0.02, p[2], 0.14, 1.02, 0.14);
      }
      if (i === WALK.length - 1) continue;
      for (const e of i <= 2 ? [1, -1] : [1])
        for (const y of [0.5, 0.92]) g.ink('steel', 0xb8bcbc).tube([[...off(i - 1, e * (h - 0.12), y), 0.026], [...off(i, e * (h - 0.12), y), 0.026]], 6); // prettier-ignore
    }
  });
  // where it begins and where the pier is
  P.part('boat signs', { near: 90, close: 16 }, (g) => {
    const post = (x, y, z, turn, lines, w) => g.at(x, y, z, turn, 1, (g) => {
      for (const s of [-1, 1]) g.ink('teak', 0x4a3424, { age: 0.6 }).box(s * (w / 2 + 0.07), 0, 0, 0.12, 2.3, 0.12);
      for (const a of [0, 180]) g.at(0, 1.3, 0, a, 1, (g) => P.sign(g.move(0, 0, 0.05), lines(a), w, 0.9, { back: 0x1f5a48, ink: 0xfff4d8, night: 0.7 }));
    }); // prettier-ignore
    // one reads the first with the river on one's left hand
    post(-67.4, 0.05, 117.6, 90, (a) => (a ? ['วัดไชยวัฒนาราม', 'WAT CHAIWATTHANARAM'] : ['ท่าเรือชมเกาะเมือง', 'ISLAND BOAT · 180 m']), 2.3);
    post(-240.6, -1.1, 166.2, 90, (a) => (a ? ['ท่าเรือชมเกาะเมือง', 'ISLAND BOAT'] : ['ท่าเรือชมเกาะเมือง', 'ISLAND BOAT']), 2.1);
  });
  const at = LAMPS.map((i) => off(i, 0.35 - WIDE / 2));
  P.copies('lamp of the walk', { near: 60, far: 400 }, (g) => lampPost(g, 2.8), at);
  for (const [x, y, z] of at) P.lamp(x, y + 2.8, z, 0.5);
  P.walk(WALK.map(([x, , z]) => [x, z]), { width: 1.6, perMetre: 0.03 }); // prettier-ignore
}
