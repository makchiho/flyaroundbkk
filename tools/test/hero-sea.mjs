// node tools/test/hero-sea.mjs [--map]: where one changes into swimming clothes and where not, on the real tiles of th/land
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
globalThis.fetch = async (name) => {
  try {
    return new Response(await readFile(String(name).startsWith('file:') ? fileURLToPath(name) : name));
  } catch {
    return Object.defineProperty(new Response(null, { status: 404 }), 'url', { value: String(name) });
  }
};
(await import('../../js/land/files.js')).setRoot(fileURLToPath(new URL('../../th/land/', import.meta.url)));
const H = await import('../../js/land/height.js'),
  { geo } = await import('../../js/land/frame.js'),
  { old } = await import('../../js/border.js'),
  { salt } = await import('../../js/play/hero/sea.js');
let bad = 0;
const at = async (lon, lat, r) => {
  const [E, N] = geo(lon, lat);
  await H.need(E - r - 1100, N - r - 1100, E + r + 1100, N + r + 1100);
  return [E, N];
};
// without the files a made-up country would answer
const [E0, N0] = await at(98.9853, 18.7883, 10);
if (Math.abs(H.at(E0, N0) - 311) > 15) throw new Error('no real land: ' + H.at(E0, N0));
const level = (E, N) => Math.abs(H.water(E, N) ?? 9) < 0.8 && !old(E, N);
// middle, how far round it, and what is to be found there: the share of its water that may be called sea
const PLACES = [
  ['the Trang at Kantang, above the town', 99.5135, 7.425, 1400, 0, 0],
  ['the canals of Hua Hin', 99.93, 12.565, 1800, 0, 0],
  ['side arms in the mangroves of Krabi', 98.937, 8.087, 1500, 0, 0.1],
  ['the river below Krabi town, 400 m wide', 98.918, 8.058, 500, 0, 1],
  ['the lagoon of Ko Hong', 98.678, 8.079, 260, 1, 1],
  ['the beach at Hua Hin', 99.965, 12.565, 500, 1, 1],
  ['the estuary of the Kraburi, kilometres wide', 98.615, 10.02, 1200, 1, 1],
  ['the open sea off Krabi', 98.9, 8.025, 800, 1, 1],
]; // prettier-ignore
for (const [name, lon, lat, r, least, most] of PLACES) {
  const [E, N] = await at(lon, lat, r),
    wet = [];
  for (let j = -30; j <= 30; j++)
    for (let i = -30; i <= 30; i++) {
      const p = [E + (i / 30) * r, N + (j / 30) * r];
      // where the sea is expected its own height counts: a pool on an island is none
      if (least ? level(...p) : H.water(...p) !== null) wet.push(p);
    }
  const ten = Array.from(
      { length: Math.min(10, wet.length) },
      (_, i) => wet[Math.floor(((i + 0.5) * wet.length) / Math.min(10, wet.length))],
    ),
    share = wet.filter((p) => salt(level, ...p)).length / wet.length,
    ok = wet.length > 9 && share >= least - 0.02 && share <= most + 0.02;
  if (!ok) bad++;
  console.log(ok ? 'ok   ' : 'WRONG', name + ':', wet.length, 'wet points, sea', (share * 100).toFixed(0) + ' %, ten of them:', ten.map((p) => (salt(level, ...p) ? 'sea' : 'river')).join(' ')); // prettier-ignore
  if (process.argv.includes('--map'))
    for (let j = 15; j >= -15; j--)
      console.log(Array.from({ length: 61 }, (_, i) => [E + ((i - 30) / 30) * r, N + (j / 15) * r]).map((p) => (H.water(...p) === null ? '.' : salt(level, ...p) ? '~' : 'r')).join('')); // prettier-ignore
}
if (bad) process.exit(1);
