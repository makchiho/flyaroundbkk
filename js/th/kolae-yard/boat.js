// The painted boat of js/play/garage/kolae.js in the clay of the kit, for boats that lie ashore and for the brush that adds what is missing.
// Its bow points to +z, 0 is where the water would come to.
import { K } from '../../traffic/kinds.js';
import { Mesh } from '../../traffic/clay.js';
import { kolae, skin, tall, wave, BARE } from '../../play/garage/kolae.js';
const { sin, cos, PI, min, max, hypot, round } = Math,
  N = 12,
  srgb = (v) => round(255 * min(1, max(0, v)) ** (1 / 2.2)),
  hex = (r, g, b) => (srgb(r) << 16) | (srgb(g) << 8) | srgb(b),
  kept = new Map();
/** o: { colour: 0xrrggbb of the ground, bare: the wave at the bow is missing, age } */
export function painted(g, { colour = 0x2b8f9a, bare = false, age = 0.15 } = {}) {
  const key = (g.fine ? 1 : 0) + (bare ? 2 : 0);
  if (!kept.has(key)) kept.set(key, kolae(new Mesh(g.fine ? 40000 : 5000), { rough: !g.fine, bare }));
  const b = kept.get(key),
    inks = new Map(),
    at = new Map();
  for (let k = 0; k < b.ni; k += 3) {
    const i = b.i[k] * N,
      ground = b.v[i + 6] === 1 && b.v[i + 7] === 1 && b.v[i + 8] === 1,
      kind = b.v[i + 9] % 32,
      c = ground ? colour : hex(b.v[i + 6], b.v[i + 7], b.v[i + 8]),
      name = c + ' ' + kind;
    if (!inks.has(name)) inks.set(name, { c, kind, list: [] });
    inks.get(name).list.push(k);
  }
  for (const { c, kind, list } of inks.values()) {
    // enamel on planks, bare wood inside, nets and rope
    g.ink(kind === K.flat ? 'lacquer' : kind === K.rough ? 'cloth' : kind === K.vinyl ? 'plain' : 'teak', c, { age });
    at.clear();
    for (const k of list) {
      const q = [0, 1, 2].map((e) => {
        const i = b.i[k + e];
        if (!at.has(i)) {
          const o = i * N,
            v = b.v;
          at.set(i, g.v([-v[o + 2], v[o + 1], v[o]], [-v[o + 5], v[o + 4], v[o + 3]], v[o], v[o + 1]));
        }
        return at.get(i);
      });
      g.face(...q);
    }
  }
  return g;
}
/** The wave at the bow, all in blue: a line that swells and thins as the brush is pressed and lifted, and breaks in a curl. On the right side of the
 *  boat only, in the order it is painted. -> where the tip of the brush is, 0..1 of the way: [x, y, z] */
const LINE = (() => {
  const P = Array.from({ length: 41 }, (_, i) => ((x) => [x, wave(x)])(BARE - 0.12 + (4.36 - BARE + 0.12) * (i / 40))),
    [x0, v0] = P.at(-1);
  for (let i = 1; i <= 26; i++) {
    const u = i / 26,
      a = -PI * 0.42 + u * PI * 2.5,
      r = 0.13 * (1 - 0.7 * u);
    P.push([x0 + 0.03 + cos(a) * r, v0 + (0.1 + sin(a) * r) / tall(x0)]);
  }
  return P;
})();
export const brush = (u) => {
  const [x, v] = LINE[min(LINE.length - 1, max(0, round(u * (LINE.length - 1))))],
    p = skin(x, v, 0.02);
  return [-p[2], p[1], p[0]];
};
export function bowwave(g) {
  g.ink('lacquer', 0x174aa6, { age: 0 });
  const n = LINE.length;
  let was = null;
  LINE.forEach(([x, v], i) => {
    const a = LINE[max(0, i - 1)],
      e = LINE[min(n - 1, i + 1)],
      h = tall(x),
      dx = e[0] - a[0],
      dy = (e[1] - a[1]) * h,
      l = hypot(dx, dy) || 1,
      u = i / (n - 1),
      w = u > 0.6 ? 0.055 * (1 - ((u - 0.6) / 0.4) ** 1.4 * 0.86) : 0.05 + 0.02 * sin(u * 21),
      row = [1, -1].map((s) => {
        const p = skin(x - (s * dy * w) / l, v + (s * dx * w) / (l * h), 0.04);
        return g.v([-p[2], p[1], p[0]], [-0.97, -0.22, 0.1], x, v);
      });
    if (was) (g.face(was[0], was[1], row[1]), g.face(was[0], row[1], row[0]));
    was = row;
  });
  return g;
}
