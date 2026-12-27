// Houses of the country that reach into the carriageway of a street with cars (classes under 4.5, on the ground), after js/aside.js:
//   node tools/dev/drive/across.mjs [all] [see]    ten large towns, or with `all` every 23rd square of the country
// Boxes and outlines apart, on streets of their own square and on those of the squares next door. `see` lists the deepest with their place.
import { readFile } from 'node:fs/promises';
import { aside, rim } from '../../../js/aside.js';
import { mapTile, mapIndex, has } from '../../../js/land/mapfiles.js';
import * as F from '../../../js/land/frame.js';
const net = globalThis.fetch;
globalThis.fetch = (u, o) => (String(u).startsWith('file:') ? readFile(new URL(u)).then((b) => new Response(b)) : net(u, o));
await mapIndex(new URL('../../../th/map/', import.meta.url).href);
const TOWNS = {
    'Chiang Mai': [98.987, 18.787],
    'Hat Yai': [100.474, 7.006],
    Korat: [102.098, 14.972],
    'Khon Kaen': [102.836, 16.432],
    'Udon Thani': [102.788, 17.406],
    Pattaya: [100.885, 12.93],
    Phuket: [98.39, 7.886],
    'Ubon Ratchathani': [104.857, 15.236],
    'Chiang Rai': [99.832, 19.908],
    'Surat Thani': [99.325, 9.139],
  },
  S = 1250,
  DEEP = 0.8;
const segs = (T, u = 0, v = 0) => {
  const out = [];
  for (let k = 0, r = 0, p = 0; k < 16; k++) {
    const X = ((k % 4) + 0.5) * S + u * 5000,
      Y = ((k >> 2) + 0.5) * S + v * 5000;
    for (let i = 0; i < T.c[k][5]; i++, r++)
      for (let j = 0; j < T.rn[r]; j++, p++) {
        if (!j || T.rc[r] > 4.5 || T.rf[r] & (4 | 16 | 32)) continue;
        const s = [X + T.rx[p - 1] / 10, Y + T.ry[p - 1] / 10, X + T.rx[p] / 10, Y + T.ry[p] / 10, T.rw[r] / 20, u || v ? 1 : 0];
        if (!s[5] || [0, 2].some((i) => s[i] > -200 && s[i] < 5200 && s[i + 1] > -200 && s[i + 1] < 5200)) out.push(s);
      }
  }
  return out;
};
const inside = (P, x, y) => {
  let is = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) is = !is;
  return is;
};
// a house in the way of a car: its walls, or the middle line of the street inside it. -> [how deep, 1 if a street next door]
function into(P, grid) {
  let best = [0, 0];
  const near = new Set();
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const [x, y] of P) ((x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)));
  for (let i = Math.floor((x0 - 16) / 40); i <= Math.floor((x1 + 16) / 40); i++)
    for (let j = Math.floor((y0 - 16) / 40); j <= Math.floor((y1 + 16) / 40); j++)
      for (const s of grid.get(i * 1000 + j) || []) near.add(s);
  const put = (d, s) => d > best[0] && (best = [d, s[5]]);
  for (const s of near) {
    const [ax, ay, bx, by, h] = s,
      l = Math.hypot(bx - ax, by - ay) || 1,
      ux = (bx - ax) / l,
      uy = (by - ay) / l;
    for (let d = 0; d <= l; d += 2) if (inside(P, ax + ux * d, ay + uy * d)) (put(h, s), (d = l));
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        m = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.ceil(m / 2));
      for (let k = 0; k < n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n - ax,
          y = a[1] + ((b[1] - a[1]) * k) / n - ay,
          t = Math.max(0, Math.min(l, x * ux + y * uy));
        put(h - Math.hypot(x - ux * t, y - uy * t), s);
      }
    }
  }
  return best;
}
const seen = new Set(),
  total = { squares: 0, boxes: [0, 0], outlines: [0, 0], houses: 0 },
  worst = [];
async function square(a, b, name) {
  const id = a + '_' + b;
  if (seen.has(id) || !has(a, b)) return null;
  seen.add(id);
  const T = await mapTile(a, b);
  const more = [],
    door = [];
  for (let u = -1; u < 2; u++)
    for (let v = -1; v < 2; v++)
      if ((u || v) && has(a + u, b + v)) {
        const t = await mapTile(a + u, b + v);
        (more.push(...segs(t, u, v)), door.push(...rim(t, u, v)));
      }
  aside(T, door);
  const grid = new Map();
  for (const s of [...segs(T), ...more])
    for (let i = Math.floor((Math.min(s[0], s[2]) - 16) / 40); i <= Math.floor((Math.max(s[0], s[2]) + 16) / 40); i++)
      for (let j = Math.floor((Math.min(s[1], s[3]) - 16) / 40); j <= Math.floor((Math.max(s[1], s[3]) + 16) / 40); j++) {
        const q = i * 1000 + j;
        grid.has(q) ? grid.get(q).push(s) : grid.set(q, [s]);
      }
  const n = { boxes: [0, 0], outlines: [0, 0] },
    tell = (kind, P, k) => {
      total.houses++;
      const [d, next] = into(P, grid);
      if (d <= DEEP + 0.15) return;
      n[kind][next]++;
      const x = P.reduce((q, p) => q + p[0], 0) / P.length + a * 5000 - 25500,
        y = P.reduce((q, p) => q + p[1], 0) / P.length + b * 5000 - 30000;
      worst.push([d, name, kind, next ? 'next door' : 'own', 'kind ' + k, F.geo ? Math.round(x) + ',' + Math.round(y) : '']);
    };
  for (let k = 0, i = 0, p = 0, r = 0, v = 0; k < 16; k++) {
    const [a0, a1, a2, np] = T.c[k],
      X = (k % 4) * S,
      Y = (k >> 2) * S;
    for (const end = i + a0 + a1 + a2; i < end; i++) {
      if (!T.bl[i] || T.up?.[i]) continue;
      const x = X + (T.bx[i] / 65535) * S,
        y = Y + (T.by[i] / 65535) * S,
        w = (T.ba[i] / 65535) * Math.PI,
        c = Math.cos(w),
        s = Math.sin(w),
        l = T.bl[i] / 100,
        q = T.bw[i] / 100;
      const at = (u, z) => [x + c * l * u - s * q * z, y + s * l * u + c * q * z];
      tell('boxes', [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], T.bk[i]);
    }
    for (const end = p + np; p < end; p++)
      for (let q = 0; q < T.pr[p]; q++) {
        const P = [];
        for (let j = T.pn[r++]; j > 0; j--, v++) P.push([X + S / 2 + T.px[v] / 20, Y + S / 2 + T.py[v] / 20]);
        if (!q && P.length > 2 && !T.hang?.[p] && T.ph[p] > 19) tell('outlines', P, T.pk[p] & 15);
      }
  }
  total.squares++;
  for (const k of ['boxes', 'outlines']) for (const i of [0, 1]) total[k][i] += n[k][i];
  return n;
}
const say = (name, L) => {
  const s = (k, i) => L.reduce((n, q) => n + (q?.[k][i] || 0), 0);
  console.log(
    `${name.padEnd(17)} boxes ${s('boxes', 0)} own, ${s('boxes', 1)} next door; outlines ${s('outlines', 0)} own, ${s('outlines', 1)} next door`,
  );
};
if (process.argv.includes('all')) {
  const L = [];
  let i = 0;
  for (let a = -90; a < 130; a++)
    for (let b = -170; b < 190; b++) if (has(a, b) && i++ % 23 === 0) L.push(await square(a, b, 'country'));
  say('country, 1 in 23', L);
} else
  for (const [name, at] of Object.entries(TOWNS)) {
    const [E, N] = F.geo(...at),
      a = Math.floor((E + 25500) / 5000),
      b = Math.floor((N + 30000) / 5000),
      L = [];
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) L.push(await square(a + u, b + v, name));
    say(name, L);
  }
console.log(JSON.stringify(total));
if (process.argv.includes('see'))
  for (const w of worst.sort((p, q) => q[0] - p[0]).slice(0, 40)) console.log(w[0].toFixed(1), ...w.slice(1));
