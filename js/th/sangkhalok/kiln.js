// A brick kiln of the potters of Ban Ko Noi: a boat turned over, its fire at the low end and its chimney at the high one. s runs along it in metres
// from the mouth, x in its own frame; the fire burns at s 0 to 2, the pots stand on sand from there to s 9, and the chimney is round s 9.9.
// Told by those who dug there: brick, the shape of a boat's hull, a mouth like a horseshoe, a floor that rises by ten to thirty degrees, a round
// chimney, stands like tubes in the sand. Every measure in metres below is a guess within that.
import { dice } from '../kit/ruins.js';
const { sin, cos, PI, max, min, abs, hypot, round, floor } = Math;
export const BRICK = 0x9a5f43,
  BURNT = 0x5d4436,
  EARTH = 0x86654a,
  LONG = 10.7; // from the mouth to the back of the chimney
const T = 0.27, // thickness of the wall
  STEP = 0.42, // the sill between it and the pots
  FIRE = 2.3; // so far goes the pit for the fire
const line = (P) =>
  Object.assign(
    (s) => {
      let i = 0;
      while (i < P.length - 2 && s > P[i + 1][0]) i++;
      const [a, p] = P[i], [b, q] = P[i + 1], t = min(1, max(0, (s - a) / (b - a))); // prettier-ignore
      return p + (q - p) * t * t * (3 - 2 * t) * 0.5 + (q - p) * t * 0.5;
    },
    { P },
  );
/** half its breadth inside, the height of its floor and of its crown */
export const wide = line([[0, 0.46], [0.6, 0.72], [1.6, 1.32], [3.5, 1.85], [5.5, 1.82], [7.5, 1.3], [9.05, 0.6]]); // prettier-ignore
export const bed = (s) => (s < FIRE ? 0 : STEP + (min(s, 9.2) - FIRE) * 0.235);
const crown = line([[0, 1.02], [0.7, 1.4], [2, 2.2], [4, 2.85], [6, 3.15], [8, 3.25], [9.05, 3.05]]); // prettier-ignore
/** a point of the vault. t 0 at the floor on the side `k` (1: +z) .. 1 at the crown; out: metres outside its inner face */
function vault(s, t, k, out = 0) {
  const a = (t * PI) / 2, y0 = bed(s), w = wide(s) + out, h = crown(s) - y0 + out; // prettier-ignore
  return [s, y0 + h * sin(a) ** 0.92, k * w * cos(a) ** 0.72];
}
/** is (s, z) inside its walls? more: metres added all round */
export const within = (s, z, more = 0) =>
  s > -0.2 && ((s < 9.2 && abs(z) < wide(max(0, s)) + more) || hypot(s - 9.9, z) < 0.52 + more);
/** metres from its outer face */
export const away = (s, z) =>
  max(0, min(hypot(max(0, -s, s - 9.2), max(0, abs(z) - wide(min(9.05, max(0, s))) - T)), hypot(s - 9.9, z) - 0.8));
// the same three curves for the shader
const curve = ({ P }) => {
  const f = (v) => v.toFixed(3);
  return P.slice(1).reduceRight((rest, [b, q], i) => { const [a, p] = P[i], here = `bent(${[a, b, p, q].map(f)}, s)`; return rest ? `s < ${f(b)} ? ${here} : ${rest}` : here; }, ''); // prettier-ignore
};
/** glsl: chamber(q), q in the frame of the kiln: 0 at the middle of its floor .. 1 at the inner face of the vault, larger in the wall and outside */
export const CHAMBER = `
float bent(float a, float b, float p, float q, float s) { float t = clamp((s - a) / (b - a), 0., 1.); return p + (q - p) * .5 * (t * t * (3. - 2. * t) + t); }
float chamber(vec3 v) {
  float s = v.x, y0 = s < ${FIRE.toFixed(1)} ? -.1 : ${STEP} + (min(s, 9.2) - ${FIRE.toFixed(1)}) * .235, w = ${curve(wide)}, h = (${curve(crown)}) - y0;
  if (s > 9.05) return length(v.xz - vec2(9.9, 0.)) / .52;
  return length(vec2(pow(abs(v.z) / w, 1.39), pow(max(v.y - y0, 0.) / h, 1.087)));
}`;
/** hole: [from, to, how deep it goes down the side of +z] where the vault has fallen in; high: top of the chimney; seed */
export function kiln(g, { hole = null, high = 4.6, seed = 1, grass = 0.15 } = {}) {
  const r = dice(seed), jag = Array.from({ length: 60 }, () => r()); // prettier-ignore
  // the broken edge: no longer straight, but no teeth
  const top = (s, k) => {
    if (!hole || s <= hole[0] || s >= hole[1]) return 1;
    const t = (s - hole[0]) / (hole[1] - hole[0]), deep = sin(PI * t) ** 0.4; // prettier-ignore
    return max(0.3, 1 - (k > 0 ? hole[2] : hole[2] * 0.3) * deep * (1 + 0.13 * sin(s * 4.1 + seed) + 0.07 * sin(s * 9.7)));
  };
  const skin = (inner) =>
    inner ? g.ink('brick', BURNT, { p: 0, q: 0, age: 0.75 }) : g.ink('brick', BRICK, { p: 0.02, q: grass, age: 0.55 });
  const S0 = 0.02, S1 = 9.42, n = 40, U = (u) => S0 + (S1 - S0) * u; // prettier-ignore
  for (const k of [1, -1]) {
    // seen from outside u runs to the right: along the kiln on the side of +z, back on the other
    skin(false).sheet((u, v) => { const s = U(k > 0 ? u : 1 - u); return vault(s, v * top(s, k), k, T); }, n, 12); // prettier-ignore
    g.sheet((u, v) => { const s = U(k > 0 ? u : 1 - u), p = vault(s, 0, k, T); return [p[0], p[1] - 1.3 + 1.32 * v, p[2] + k * 0.12 * (1 - v)]; }, n, 1); // prettier-ignore
    skin(true).sheet((u, v) => { const s = U(k > 0 ? 1 - u : u); return vault(s, v * top(s, k), k); }, n, 12, { ao: (u, v) => 0.62 + 0.25 * v }); // prettier-ignore
    // the broken edge itself
    if (hole) skin(true).sheet((u, v) => { const s = hole[0] + (hole[1] - hole[0]) * u, t = top(s, k), a = vault(s, t, k, T), b = vault(s, t, k); return [0, 1, 2].map((q) => (k > 0 ? a[q] + (b[q] - a[q]) * v : b[q] + (a[q] - b[q]) * v)); }, 11, 1); // prettier-ignore
  }
  // bricks that still hang on to it, some a little out of place
  if (hole) {
    skin(true);
    for (const k of [1, -1])
      for (let s = hole[0] + 0.12, i = 0; s < hole[1] - 0.05; s += 0.27, i++)
        for (let j = 0; j < 1 + 3 * jag[(i * 7 + (k > 0 ? 3 : 29)) % 60]; j++) {
          const t = top(s, k) + j * 0.026, p = vault(s, t, k, T / 2), q = vault(s, t + 0.02, k, T / 2); // prettier-ignore
          if (t > 0.99) break;
          const e = (Math.atan2(q[1] - p[1], (q[2] - p[2]) * -k) * 180) / PI; // how steep the vault is here
          g.push().move(p[0] + (jag[(i + j * 5) % 60] - 0.5) * 0.05, p[1], p[2]).tilt(k * (90 - e)); // prettier-ignore
          g.box(0, -0.02, 0, 0.25, 0.062, T * 0.96, { under: true });
          g.pop();
        }
  }
  // the front: a wall with a mouth like a horseshoe
  const arch = Array.from({ length: 11 }, (_, i) => { const a = PI * (1 - i / 10); return [(0.44 + 0.05 * sin(a * 2) ** 2) * cos(a), i % 10 ? 0.46 + 0.68 * sin(a) : 0]; }); // prettier-ignore
  skin(false);
  g.at(-0.02, 0, 0, -90, 1, (g) => {
    g.plate([[-1.25, -0.4], [1.25, -0.4], [1.25, 1.15], [1, 1.15], [1, 1.6], [0.6, 1.6], [0.6, 1.76], [-0.7, 1.76], [-0.7, 1.44], [-1.05, 1.44], [-1.05, 0.95], [-1.25, 0.95]], 0.12, 0.34, { holes: [arch.map(([x, y]) => [x, y + 0.01])] }); // prettier-ignore
    if (g.fine) {
      // the bricks of the arch stand on edge
      for (let i = 0; i < 11; i++) { const a = PI * (0.06 + 0.088 * i); g.push().move(0.56 * cos(a), 0.48 + 0.78 * sin(a), 0.13).roll((a * 180) / PI - 90); g.box(0, -0.09, 0, 0.13, 0.2, 0.1); g.pop(); } // prettier-ignore
    }
  });
  // floors: ash where the fire was, a step of brick, sand that the stands were pushed into
  const lay = (a, b, f, m) => g.sheet((u, v) => { const s = a + (b - a) * u, w = wide(s) + 0.05; return [s, bed(s) + f(s, v), w * (1 - 2 * v)]; }, m, 8); // prettier-ignore
  g.ink('mud', 0x2b2622, { age: 0.6 });
  lay(-0.1, FIRE - 0.02, (s, v) => 0.03 + 0.05 * sin(s * 5 + v * 9) * sin(v * 14) + 0.1 * (2 * v - 1) ** 4, 8);
  g.ink('sand', 0x9c8468, { age: 0.5 });
  lay(FIRE + 0.22, 9.35, (s, v) => 0.02 + 0.03 * sin(s * 7 + v * 5) * cos(v * 17 + s), 22);
  const w = wide(FIRE);
  skin(true);
  g.sheet((u, v) => [FIRE + 0.02 * sin(u * 23), -0.05 + (STEP + 0.09 + 0.03 * sin(u * 31)) * v, w * (2 * u - 1)], 16, 2);
  g.sheet((u, v) => [FIRE + 0.3 * v, STEP + 0.04 + 0.03 * sin(u * 31), w * (2 * u - 1)], 16, 1);
  // the chimney, open towards the pots
  const c = 9.9, y0 = bed(9.2) - 0.02, door = 2.95, h = high - 0.09 * 3; // prettier-ignore
  const pipe = (R, inner, a, b, from, to) => g.sheet((u, v) => { const q = from + (to - from) * (inner ? 1 - u : u); return [c + R * cos(q), a + (b - a) * v, -R * sin(q)]; }, 22, max(1, round((b - a) * 1.5)), inner ? { ao: () => 0.75 } : {}); // prettier-ignore
  const gap = 0.72;
  skin(false);
  pipe(0.78, false, y0 - 1.2, door, -PI + gap, PI - gap);
  pipe(0.78, false, door, h, -PI, PI);
  skin(true);
  pipe(0.52, true, y0, door, -PI + gap, PI - gap);
  pipe(0.52, true, door, high, -PI, PI);
  g.ink('sand', 0x57493c, { age: 0.6 }).round([[0.55, y0 + 0.03], [0, y0 + 0.05]], 14, { at: [c, 0] }); // prettier-ignore
  // its last courses, no longer all there
  skin(false);
  const N = 16;
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < N; i++) {
      if (j && jag[(i * 3 + j * 7) % 60] < 0.2 + 0.24 * j) continue;
      g.at(c, h + j * 0.09, 0, ((i + j * 0.5) * 360) / N, 1, (g) => g.box(0, 0, 0.65, 0.27, 0.085, 0.27));
    }
  return g;
}
/** the foot of a kiln of which no more is left: a wall one to six courses high along its outline. keep(s, z) says where; k: how large it was */
export function foot(g, { seed = 1, keep = () => true, high = 0.42 } = {}) {
  const r = dice(seed), P = []; // prettier-ignore
  for (let s = 0; s <= 9.05; s += 0.36) P.push([s, wide(s) + 0.13]);
  for (let a = 60; a <= 300; a += 30) P.push([9.9 + 0.65 * cos(((180 - a) * PI) / 180), 0.65 * sin(((180 - a) * PI) / 180)]);
  for (let s = 9; s >= 0; s -= 0.36) P.push([s, -wide(s) - 0.13]);
  g.ink('brick', BRICK, { p: 0, q: 0.25, age: 0.65 });
  let h = 3;
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = P[i], [c, d] = P[i + 1], l = hypot(c - a, d - b), x = (a + c) / 2, z = (b + d) / 2; // prettier-ignore
    h = min(6, max(1, h + round((r() - 0.5) * 3)));
    if (l > 2 || !keep(x, z)) continue;
    const y = bed(x) * 0.55;
    g.at(x, y - 0.3, z, (-Math.atan2(d - b, c - a) * 180) / PI, 1, (g) => g.box(0, 0, 0, l + 0.05, 0.3 + (high * h) / 6, T));
  }
  return g;
}
/** where its pots stood: rows across, each a hand from the next. -> [s, y, z] */
export function places(seed, a = 2.9, b = 8.8, step = 0.36) {
  const r = dice(seed), L = []; // prettier-ignore
  for (let s = a, i = 0; s < b; s += step, i++) {
    const w = wide(s) - 0.24;
    for (let z = -w + (i & 1) * step * 0.5; z <= w; z += step)
      L.push([s + (r() - 0.5) * 0.07, bed(s), z + (r() - 0.5) * 0.07, r()]);
  }
  return L;
}
