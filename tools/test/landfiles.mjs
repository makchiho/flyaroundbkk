// The files of the land and their decoder, without a browser: node tools/test/landfiles.mjs [folder of th/land] [all: the water of every tile, about 3 minutes]
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)),
  folder = process.argv[2] || join(here, '../../th/land');
globalThis.fetch = async (name) => {
  try {
    return new Response(await readFile(name));
  } catch {
    return Object.defineProperty(new Response(null, { status: 404 }), 'url', { value: name });
  }
};
const L = await import('../../js/land/files.js'),
  { geo } = await import('../../js/land/frame.js');
L.setRoot(folder.replace(/\/?$/, '/'));
let bad = 0;
const check = (what, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'ok   ' : 'WRONG', what, more);
};
const kept = new Map();
async function at(lon, lat) {
  const [E, N] = geo(lon, lat),
    A = Math.floor((E - L.WEST) / L.TILE),
    B = Math.floor((N - L.SOUTH) / L.TILE),
    id = A + '_' + B;
  if (!kept.has(id)) {
    const T = await L.tile(A, B);
    kept.set(id, T && { T, h: L.heights(T, 1025), k: L.cover(T), s: L.shore(T), w: L.water(T), id });
  }
  const t = kept.get(id);
  if (!t) return null;
  const x = E - L.WEST - A * L.TILE,
    y = N - L.SOUTH - B * L.TILE,
    p = (g, n, at) => g[Math.min(n - 1, Math.floor((y / L.TILE) * n)) * n + Math.min(n - 1, Math.floor((x / L.TILE) * n))],
    i = Math.min(1023, Math.floor((x / L.TILE) * 1024)),
    j = Math.min(1023, Math.floor((y / L.TILE) * 1024)),
    u = (x / L.TILE) * 1024 - i,
    v = (y / L.TILE) * 1024 - j,
    q = j * 1025 + i,
    h = (t.h[q] * (1 - u) + t.h[q + 1] * u) * (1 - v) + (t.h[q + 1025] * (1 - u) + t.h[q + 1026] * u) * v;
  const d = p(t.s, 2048) / 10,
    w = p(t.w.level, 513) * L.UNIT + L.BASE,
    height = h * L.UNIT + L.BASE,
    water = p(t.w.kind, 513);
  return {
    id,
    height,
    ground: water ? L.bank(height, d, w, water === 1) : height,
    shore: d,
    level: w,
    water,
    cover: p(t.k, 2048),
    high: t.T.c.high,
  };
}
// name, longitude, latitude, height there, how far off it may be, cover allowed
const PLACES = [
  ['Doi Inthanon, top', 98.4867, 18.5887, 2562, 12],
  ['Doi Suthep, temple', 98.9217, 18.8049, 1050, 25],
  ['Chiang Mai, old town', 98.9866, 18.7883, 311, 4, [6, 1, 3]],
  ['Phuket, Big Buddha hill', 98.3128, 7.8277, 385, 25],
  ['Khorat, old town', 102.102, 14.9747, 187, 6],
  ['Bangkok, Democracy Monument', 100.5018, 13.7567, 0, 0.01],
  ['Bangkok, 12 km beyond the flat part', 100.95, 14.13, 5, 5],
  ['Hat Yai', 100.474, 7.0084, 9, 6],
  ['Phu Kradueng, plateau', 101.79, 16.87, 1270, 60],
  ['Lampang', 99.4908, 18.2888, 240, 12],
];
for (const [name, lon, lat, want, off, cover] of PLACES) {
  const p = await at(lon, lat);
  if (!p) {
    console.log('  -  ', name, 'tile not there yet');
    continue;
  }
  check(name, Math.abs(p.height - want) <= off, `${p.height.toFixed(1)} m, expected ${want} +- ${off}`);
  if (cover) check(name + ', cover', cover.includes(p.cover), 'kind ' + p.cover);
}
// [name, lon, lat, kind of water]
const WET = [
  ['sea off Patong', 98.24, 7.89, 1],
  ['bay of Phang Nga', 98.55, 8.15, 1],
  ['Gulf south of Bangkok', 100.6, 13.4, 1],
  ['Ang Kaew, Chiang Mai', 98.9506, 18.806, 3],
];
for (const [name, lon, lat, kind] of WET) {
  const p = await at(lon, lat);
  if (!p) {
    console.log('  -  ', name, 'tile not there yet');
    continue;
  }
  check(
    name,
    p.shore > 0 && p.water === kind && p.ground < p.level,
    `shore ${p.shore} m, kind ${p.water}, surface ${p.level.toFixed(2)}, bed ${p.ground.toFixed(1)}`,
  );
  if (kind === 1) check(name + ', level', Math.abs(p.level) < 0.03);
}
// neighbours share their edge to the last digit; no dry land under water
let pairs = 0,
  gaps = 0;
for (const t of kept.values()) {
  if (!t) continue;
  const [A, B] = t.id.split('_').map(Number);
  for (const [dA, dB] of [
    [1, 0],
    [0, 1],
  ]) {
    const T = await L.tile(A + dA, B + dB);
    if (!T) continue;
    const h = L.heights(T, 1025);
    pairs++;
    for (let i = 0; i < 1025; i++) gaps += dA ? t.h[i * 1025 + 1024] !== h[i * 1025] : t.h[1024 * 1025 + i] !== h[i];
  }
  let under = 0,
    dry = 0;
  const n = 513;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (!t.w.kind[r * n + c]) continue;
      const d = t.s[Math.min(2047, r * 4) * 2048 + Math.min(2047, c * 4)];
      if (d > -40 || d < -250) continue;
      dry++;
      under += t.h[2 * r * 1025 + 2 * c] < t.w.level[r * n + c];
    }
  if (under > dry * 0.002) check('dry land above the water in ' + t.id, false, `${under} of ${dry} points below`);
}
check(`${pairs} shared edges`, gaps === 0, gaps ? gaps + ' points differ' : '');
// the water has no holes: every point beyond the shore knows what water it is, and the sea lies at 0
const every = process.argv[3] === 'all' ? (await L.index()).tiles : [...kept].filter(([, t]) => t).map(([id]) => id),
  holes = [];
for (const id of every) {
  const T = await L.tile(...id.split('_').map(Number)),
    { n, level, kind } = L.water(T),
    d = L.shore(T, { n, nodes: true });
  let lost = 0;
  for (let i = 0; i < n * n; i++) lost += (d[i] > 0 && !kind[i]) || (kind[i] === 1 && level[i] * L.UNIT + L.BASE !== 0);
  if (lost) holes.push(`${id}: ${lost}`);
}
check(`water of ${every.length} tiles`, !holes.length, holes.join(', '));
if (bad) process.exitCode = 1;
