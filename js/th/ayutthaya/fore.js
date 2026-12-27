// The ground before the gate of a temple that is in use: paving that crumbles into gravel and grass, a kerb with stones missing, tables with flowers and incense,
// motorbikes in a row, tuk-tuks that wait, a dog asleep in the shade. Metres of the place; turn 0 looks to +z.
import { country, guests } from '../andaman-life.js';
import { dice } from '../kit/ruins.js';
import { slippers } from '../kit/slippers.js';
import { COPY } from '../kit/mats.js';
import { crates, parasol, spread, stool, table } from '../market/stalls.js';
import { scooter } from '../patong/grime.js';
import { bloom } from '../kit/flowers.js';
import { closing } from './closing.js';
import { frog } from './frog.js';
import { tuft } from './towers.js';
import { tufts } from './grounds.js';
const { cos, hypot, max, min, PI, round, sin } = Math;
/** the points of a broken edge from a to b, a and b among them; amp: how far it strays to both sides */
export function ragged(a, b, amp = 0.8, seed = 1, step = 0.9) {
  const q = dice(seed), l = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, round(l / step)), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [a]; // prettier-ignore
  let s = 0;
  for (let i = 1; i < n; i++) {
    // it wanders, and now and then a whole piece is gone
    s = s * 0.72 + (q() - 0.5) * amp * (q() < 0.15 ? 2.2 : 0.9);
    const t = ((i + (q() - 0.5) * 0.5) * l) / n;
    out.push([a[0] + u[0] * t - u[1] * s, a[1] + u[1] * t + u[0] * s]);
  }
  return [...out, b];
}
// a patch of grass: two ovals that run into each other, with a restless rim; both nearly convex, so they may lie on a slope
const blobs = (x, z, r, seed) => { const q = dice(seed); return [0, 1].map((k) => { const X = x + k * r * (q() - 0.5) * 1.3, Z = z + k * r * (0.6 + 0.5 * q()), a = r * (0.55 + 0.3 * q()) * (k ? 0.7 : 1), b = r * (0.8 + 0.5 * q()) * (k ? 0.7 : 1), w = q() * 6, n = 18; return Array.from({ length: n }, (_, i) => { const f = (-i * 2 * PI) / n, m = 1 + 0.05 * sin(5 * f + w) + 0.035 * sin(9 * f + 2 * w); return [X + a * m * cos(f), Z + b * m * sin(f)]; }); }); }; // prettier-ignore
/** What lies along the edge a to b of a paving, on its outer side (to the left of the way from a to b seen from above with z to the south): gravel, grass that has come
 *  through it (blades, on earth hardly greener than the gravel: a flat green patch looks cut out), lumps, and out metres further a kerb. gaps: [from, to] in metres from a where the kerb lets one through */
export function apron(P, a, b, { out = 6, seed = 1, gaps = [], grass = 1 } = {}) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [u[1], -u[0]]; // prettier-ignore
  const at = (t, s) => [a[0] + u[0] * t + v[0] * s, a[1] + u[1] * t + v[1] * s], q = dice(seed + 7); // prettier-ignore
  const free = (t, w = 0) => !gaps.some(([c, d]) => t > c - w && t < d + w);
  const green = [];
  for (let t = 1; t < l - 1; t += 1.6 + 3 * q()) if (q() < 0.8 * grass && free(t, 0.8)) { const r = 0.6 + min(1.1, out * 0.2) * q(); green.push([t, 0.3 + (out - 0.5 - r * 1.5) * q(), r]); } // prettier-ignore
  P.part(`apron ${seed}`, { near: 90, close: 20, solid: false }, (g) => {
    if (!g.level) return;
    // in strips across, for the land may fall away
    const rim = ragged(at(0, out - 0.3), at(l, out - 0.3), 1, seed + 1, 2), foot = (p) => { const s = (p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + 1.6; return [p[0] - v[0] * s, p[1] - v[1] * s]; }; // prettier-ignore
    for (let i = 1; i < rim.length; i++) P.paving(g, [foot(rim[i - 1]), foot(rim[i]), rim[i], rim[i - 1]], { mat: 'gravel', colour: 0x9a8c76, ink: { age: 0.6 }, lift: 0.014, cell: 60 }); // prettier-ignore
    green.forEach(([t, s, r], i) => blobs(...at(t, s), r, seed * 31 + i).forEach((b, k) => P.paving(g, b, { mat: 'gravel', colour: 0x8b8560, ink: { age: 0.8 }, lift: 0.024 + 0.003 * k, cell: 10 }))); // prettier-ignore
    g.solid(false);
    const turn = (Math.atan2(u[0], u[1]) * 180) / PI, q = dice(seed + 3); // prettier-ignore
    for (let t = 0.5; t < l; t += 1) {
      const skip = q() < 0.1, tip = q() < 0.16 ? 7 * (q() - 0.5) : 0, [x, z] = at(t, out + (tip ? 0.08 : 0)); // prettier-ignore
      if (skip || !free(t, 0.5)) continue;
      g.at(x, P.ground(x, z) - 0.16, z, turn + tip, 1, (g) => g.ink('granite', [0xb4aa9a, 0xa89e8e, 0xbdb5a6][round(t) % 3], { age: 0.5 }).box(0, 0, 0, 0.17, 0.3 - Math.abs(tip) * 0.012, 0.97)); // prettier-ignore
    }
    if (g.close) for (let i = 0; i < l * 0.8; i++) {
      const [x, z] = at(q() * l, 0.2 + q() * 1.6), r = 0.06 + 0.13 * q(); // prettier-ignore
      g.at(x, P.ground(x, z), z, q() * 360, 1, (g) => g.ink('concrete', 0x9a9488, { age: 0.7 }).box(0, 0, 0, r * 2, 0.016 + r * 0.06, r * 1.4, { top: 0.8 }));
    }
  }); // prettier-ignore
  const rows = [...tufts([[at(0, out + 0.15), at(l, out + 0.15)]], 1.3, seed + 11), ...green.flatMap(([t, s, r], i) => tufts([[at(t - r, s), at(t + r, s)], [at(t, s - r * 0.6), at(t, s + r * 0.6)]], 0.5, seed + 40 + i)), ...green.flatMap(([t, s, r], i) => { const q = dice(seed * 91 + i); return Array.from({ length: 34 + round(26 * r) }, () => { const f = q() * 2 * PI, d = r * (0.15 + 1.25 * q() ** 0.7), p = at(t + d * cos(f), s + d * sin(f)); return [p[0], 0, p[1], q() * 360, (0.3 + 0.5 * q()) * (1.25 - (0.5 * d) / r)]; }); })]; // prettier-ignore
  P.copies(`apron grass ${seed}`, { near: 22, far: 34, cast: false }, tuft, rows.filter(([x, , z]) => free((x - a[0]) * u[0] + (z - a[1]) * u[1], 0.35)).map(([x, , z, t, k]) => [x, P.ground(x, z) + 0.03, z, t, 0.62 * k])); // prettier-ignore
}
// ---- those who sell what one takes into the temple ----
const SELL = {
  flowers: { name: ['ดอกไม้บูชาพระ', 'FLOWERS 20.-'], cloth: 0xd84a7a, goods: [{ th: 'ดอกบัวและพวงมาลัย', en: 'lotus buds and a garland', baht: 20 }], role: 'flower' },
  incense: { name: ['ธูป เทียน ทอง', 'INCENSE · CANDLES'], cloth: 0xe0a828, goods: [{ th: 'ธูปเทียนทองคำเปลว', en: 'incense, a candle and gold leaf', baht: 20 }], role: 'elder' },
  drinks: { name: ['น้ำเย็น ชาเย็น', 'COLD DRINKS'], cloth: 0x2f7ab8, goods: [{ th: 'ชาเย็น', en: 'iced tea', baht: 25 }], role: 'market' },
}; // prettier-ignore
/** bundles of incense in red paper, yellow candles, squares of gold leaf in their slips */
function incense(g) {
  g.solid(false);
  if (!g.fine) return void g.ink('plain', 0xc8542a).box(0, 0, 0, 1.6, 0.1, 0.6, { no: 'y' });
  for (let i = 0; i < 14; i++) g.at(-0.78 + (i % 7) * 0.12, 0.02 + (i > 6 ? 0.045 : 0), 0.08, 0, 1, (g) => g.ink('plain', 0xb8322a).box(0, 0, 0.06, 0.07, 0.045, 0.2, { under: true }).ink('plain', 0xb89058).box(0, 0.008, -0.14, 0.05, 0.03, 0.24, { under: true })); // prettier-ignore
  for (let i = 0; i < 20; i++) g.ink('plain', 0xf0bc3c, { glow: 0.1 }).tube([[0.2 + (i % 10) * 0.026, 0.02 + (i > 9 ? 0.024 : 0), -0.14, 0.011], [0.2 + (i % 10) * 0.026, 0.02 + (i > 9 ? 0.024 : 0), 0.16, 0.011]], g.close ? 6 : 4); // prettier-ignore
  for (let i = 0; i < 9; i++) g.at(0.6 + (i % 3) * 0.11, 0, -0.14 + ((i / 3) | 0) * 0.13, (i * 37) % 11, 1, (g) => g.ink('plain', 0xe8e0c8).box(0, 0, 0, 0.09, 0.03, 0.1).ink('gold').box(0, 0.03, 0, 0.05, 0.003, 0.05)); // prettier-ignore
}
/** a tray of marigolds, roses in a pail, and garlands laid out in rows on a leaf, each with its tassel */
function garlands(g) {
  g.ink('bamboo', 0xb08a4c, { age: 0.3 }).round([[0, 0.01], [0.2, 0.01], [0.23, 0.05], [0.21, 0.05]], 16, { at: [0.2, 0.14] });
  for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 0.05 * Math.sqrt(i); bloom(g, 0.2 + d * cos(a), 0.06 + 0.035 * (1 - d / 0.2), 0.14 + d * sin(a), 0.045, i % 4 ? 0xf0a020 : 0xf6cf40, 'mum'); } // prettier-ignore
  g.ink('glaze', 0x3a78b0).round([[0.09, 0], [0.12, 0.17], [0.11, 0.17], [0.1, 0.12], [0, 0.12]], 14, { at: [0.2, -0.2] });
  for (let i = 0; i < 8; i++) { const a = i * 2.4, d = 0.036 * Math.sqrt(i); bloom(g, 0.2 + d * cos(a), 0.21 + 0.02 * (i % 2), -0.2 + d * sin(a), 0.04, i % 3 ? 0xc8283c : 0xf0a8b8, 'rose'); } // prettier-ignore
  g.ink('leaf', 0x4a7a34).box(0.66, 0, 0, 0.42, 0.012, 0.66);
  for (let k = 0; k < 6; k++) g.at(0.55 + 0.21 * (k % 2), 0.03, -0.21 + 0.21 * ((k / 2) | 0), 90 * (k % 2), 1, (g) => {
    const n = 14;
    g.ink('petal', 0xf6f2e6, { p: 1 }).tube(Array.from({ length: n + 1 }, (_, i) => [0.075 * cos((i * 2 * PI) / n), 0, 0.075 * sin((i * 2 * PI) / n), 0.015]), 6, { caps: false });
    bloom(g, 0, 0, 0.08, 0.026, 0xc8283c, 'rose');
    bloom(g, 0, -0.005, 0.125, 0.02, 0xf0a020, 'mum');
  }); // prettier-ignore
}
function drinks(g) {
  g.solid(false);
  const n = g.fine ? 14 : 4;
  for (let i = 0; i < n; i++) g.at(-0.75 + (1.5 * (i % (n / 2))) / (n / 2 - 1), 0, i < n / 2 ? -0.12 : 0.12, 0, 1, (g) => g.ink('glaze', [0xd8782a, 0x6a9a3a, 0xc8404a, 0xe8e0c8][i % 4], { age: 0 }).round([[0.03, 0], [0.04, 0.12], [0, 0.12]], 9).ink('plain', i % 2 ? 0xd83a3a : 0x2a7ab8).round([[0.041, 0.12], [0.041, 0.13], [0, 0.135]], 9)); // prettier-ignore
}
/** rows: [x, z, turn, 'flowers' | 'incense' | 'drinks']; their table looks along turn, whoever sells sits behind it. hours: when they are there; then the parasol is folded, a cloth goes over the table,
 *  and they walk away metres down the way, or on along to: [[x, z], ...], better to where nobody sees them end. A second row of them in the same place needs a name of its own */
export function sellers(P, rows, { hours = [6.4, 19.5], away = 16, to, name = 'gate' } = {}) {
  const y = rows.map(([x, z]) => P.ground(x, z) + 0.05);
  P.part(`${name} tables`, { near: 60, close: 9 }, (g) => rows.forEach(([x, z, turn, is], i) => g.at(x, y[i], z, turn, 1, (g) => {
    table(g, 1.9, 0.8, 0.74, { skirt: SELL[is].cloth });
    if (!g.level) return;
    g.at(0.1, 0, -0.9, 10, 1, (g) => stool(g, 0xc83428, 0.42));
    g.at(-1.25, 0, -0.35, 14, 1, (g) => crates(g, 2, i + 3));
    P.sign(g.push().move(0, 0.2, 0.44), SELL[is].name, 1.5, 0.36, { back: 0xf8f0dc, ink: 0x8a2018, night: 0.35 });
    g.pop();
  }))); // prettier-ignore
  const top = rows.map(([x, z, t, is], i) => { const a = (t * PI) / 180; return [x - 0.45 * sin(a), y[i] + 3.3, z - 0.45 * cos(a), t + 11 * i, 1.35, SELL[is].cloth]; }); // prettier-ignore
  P.copies(`${name} parasol pole`, { near: 40, far: 200 }, (g) => g.solid(false).ink('steel', 0xa8acac).tube([[0, -3.3, 0, 0.022], [0, 0.02, 0, 0.018]], 6).ink('concrete', 0x8f8a80, { age: 0.6 }).round([[0.2, -3.3], [0.19, -3.22], [0.03, -3.2]], 12), top.map((r) => r.slice(0, 4))); // prettier-ignore
  const wide = P.copies(`${name} parasol`, { near: 50, far: 260 }, (g) => parasol(g.move(0, -1, 0)), top),
    tied = P.copies(`${name} parasol tied`, { near: 40, far: 200 }, (g) => {
      // shut: eight folds round the pole, a cord round them twice
      g.solid(false).ink('cloth', COPY, { age: 0.25, p: 0.01 }).sheet((u, v) => { const a = u * 2 * PI, h = 1 - v, r = (0.035 + 0.1 * Math.sqrt(h) - 0.045 * Math.exp(-((h - 0.62) ** 2) / 0.012)) * (1 + 0.24 * cos(8 * a)); return [-r * cos(a), -1.5 * h, r * sin(a)]; }, 32, 10, { wrap: true }); // prettier-ignore
      if (g.fine) g.ink('rope', 0xd8ccb0).round([[0.085, -0.95], [0.092, -0.93], [0.085, -0.91]], 10);
    }, top.map((r) => [r[0], r[1] - 60, r[2], 0, 0.001, r[5]])); // prettier-ignore
  const sunk = (i, f) => {
    const [x, h, z, t, k, c] = top[i], q = 1 - 0.88 * f; // prettier-ignore
    wide.set(i, f < 0.97 ? [x, h, z, t, [k * q, k * (1 + 0.12 * f), k * q], c] : [x, h - 60, z, 0, 0.001, c]);
    tied.set(i, f < 0.97 ? [x, h - 60, z, 0, 0.001, c] : [x, h, z, t, 1, c]);
  };
  const sets = rows.map(([x, z, t, is], i) => {
    const row = [x, y[i] + 0.74, z, t];
    return [P.copies(`${name} goods ${i}`, { near: 26, close: 8, far: 90, cast: false }, (g) => (is === 'flowers' ? (g.solid(false), g.fine ? (g.at(-0.46, 0, 0, 0, 1, (g) => spread(g, 'flowers', 0.84, 0.7, i + 4, { R: 0.2, step: 0.04 })), garlands(g)) : g.ink('petal', 0xf0a848).box(0, 0, 0, 1.7, 0.12, 0.66, { no: 'y' })) : is === 'incense' ? incense(g) : drinks(g)), [row]), row]; // prettier-ignore
  });
  for (const [i, [x, z]] of rows.entries()) P.lamp(x, y[i] + 1.8, z, 0.28, 0xffdca0, { spark: false });
  closing(P, name, rows.map(([x, z, t, is], i) => {
    const a = (t * PI) / 180, at = (r, f) => [x + r * cos(a) + f * sin(a), y[i], z - r * sin(a) + f * cos(a)]; // prettier-ignore
    return {
      at: sets[i][1], open: hours[0] + 0.06 * i, shut: hours[1] - 0.12 * ((i * (rows.length - 1)) % rows.length), colour: [0x8a8c84, 0x3a6a9a, 0xa8584a, 0x4a7a5a][i % 4],
      stand: [...at(0.1, -0.9), t], seller: { id: `${P.id} ${name} ${i}`, role: SELL[is].role, sit: 0.42, act: i % 2 ? 'talk' : undefined, goods: SELL[is].goods },
      home: [at(1.6, -0.9), at(1.6, 1.8), at(-0.8, 2.6 + 0.3 * i), ...(to ? [] : [at(-1.5, away)])].map((p) => [p[0], p[2]]).concat(to ?? []),
      buyer: i % 2 ? undefined : { stand: [...at(-0.3, 0.95), t + 180], id: `${P.id} ${name} buyer ${i}`, act: i % 4 ? 'bag' : undefined },
    };
  }), { l: 1.8, d: 0.72, sunk, goods: sets.map(([c, row]) => [[c, 0, row]]) }); // prettier-ignore
}
const PAINT = [0xb3221d, 0x1d2126, 0x27508f, 0xd8d8d4, 0x2b6e62, 0x7a1f3a, 0x1d2126];
/** motorbikes on their stands, n of them from a on along turn, their front wheels to turn + 90 */
export function parked(P, [x, z], turn, n, seed = 1, name = 'parked motorbike') {
  const q = dice(seed), a = (turn * PI) / 180, rows = []; // prettier-ignore
  for (let i = 0, s = 0; i < n; i++, s += 0.78 + 0.3 * q() + (q() < 0.16 ? 0.9 : 0)) { const X = x + s * sin(a), Z = z + s * cos(a); rows.push([X, P.ground(X, Z) + 0.05, Z, turn + 90 + (q() - 0.5) * 16, 0.97 + 0.05 * q(), PAINT[(q() * 7) | 0]]); } // prettier-ignore
  P.copies(name, { near: 40, close: 9, far: 170, solid: true }, (g) => (g.fine ? scooter(g, COPY) : g.ink('plain', COPY).box(0, 0.25, -0.15, 0.24, 0.6, 1.4, { no: 'x' })), rows); // prettier-ignore
}
/** tuk-tuks that wait, [[x, z, turn, colour], ...], the driver of the first beside his */
export function waiting(P, rows, { hours = [7, 19], name = 'tuk-tuks' } = {}) {
  P.part(name, { near: 70, close: 12 }, (g) => rows.forEach(([x, z, t, c]) => g.at(x, P.ground(x, z) + 0.05, z, t, 1, (g) => frog(g, c, [0xf0c030, 0xf4ece0][rows.findIndex((r) => r[3] === c) % 2])))); // prettier-ignore
  const [x, z, t] = rows[0], a = ((t + 90) * PI) / 180, X = x + 1.15 * sin(a), Z = z + 1.15 * cos(a); // prettier-ignore
  P.here((P) => guests(P, [x, z], hours, (folk, say) => say({ ...country(P, X, P.ground(X, Z) + 0.05, Z, t + 90), id: `${P.id} ${name} driver`, role: 'win', act: 'phone' }))); // prettier-ignore
}
/** dogs asleep: [[x, z, turn], ...] */
export function asleep(P, rows) {
  P.here((P) => {
    if (!globalThis.document?.body) return;
    let on = null, asked = false, put = null; // prettier-ignore
    P.tick((dt, eye) => {
      const near = hypot(eye.x - rows[0][0], eye.z - rows[0][1]) < (on ? 130 : 100);
      if (near && !asked) ((asked = true), import('../animals/index.js').then((m) => (put = m.put)).catch((e) => console.warn('dogs', e.message)));
      if (near && put && !on) on = rows.map(([x, z, t], i) => { const { E, N, yaw } = country(P, x, 0, z, t); return put({ kind: 'dog', id: `${P.id} dog ${i}`, E, N, y: P.y0 + P.ground(x, z) + 0.05, yaw, pose: i % 2 ? 'loaf' : 'sleep', coat: i + 1, seed: 90 + i * 11 }); }); // prettier-ignore
      else if (!near && on) (on.forEach((d) => d.remove()), (on = null));
    });
  });
}
/** shoes taken off before a stair: [[x, y, z, turn, how many], ...], a row runs along its own +x, toes to -z */
export const shoes = (P, rows) => P.part('shoes', { near: 24, close: 7, solid: false }, (g) => { if (g.fine) for (const [i, [x, y, z, t, n]] of rows.entries()) g.at(x, y, z, t, 1, (g) => slippers(g, n, i + 5)); }); // prettier-ignore
