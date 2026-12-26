// draws what js/th/transit/clear.js keeps free (green: no house, tree or road; blue: no house or tree): node clear.mjs [FOLDER]
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url).href;
globalThis.fetch = async (u) => new Response(await readFile(new URL(u)));
const out = process.argv[2] || (await import('node:os')).tmpdir();
const { need, free } = await import(root + 'js/th/transit/clear.js');
const spots = {
  chiangmai: [-162000, 554800],
  cnx: [-169400, 555047],
  huahin: [-61746, -130823],
  bkk: [23761, -5874],
  maeklong: [-59000, -31000],
};
for (const [n, [E, N]] of Object.entries(spots)) {
  const t = performance.now();
  await need(E - 2500, N - 2500, E + 2500, N + 2500);
  const a = performance.now() - t;
  const t1 = performance.now();
  let k = 0;
  for (let i = 0; i < 1e6; i++) k += free(E - 2500 + ((i * 7.31) % 5000), N - 2500 + i * 0.005, 'tree') ? 1 : 0;
  const S = 700,
    img = Buffer.alloc(S * S * 3);
  const w = n === 'huahin' ? 500 : 4000;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const e = E + (x / S - 0.5) * w,
        m = N - (y / S - 0.5) * w,
        o = (y * S + x) * 3;
      img[o] = free(e, m, 'tree') ? 230 : 40;
      img[o + 1] = free(e, m, 'house') ? 230 : 120;
      img[o + 2] = free(e, m, 'road') ? 230 : 60;
    }
  await writeFile(`${out}/clear-${n}.ppm`, Buffer.concat([Buffer.from(`P6 ${S} ${S} 255\n`), img]));
  console.log(
    n,
    'need',
    a.toFixed(0),
    'ms; a million questions',
    (performance.now() - t1).toFixed(0),
    'ms',
    ((100 * k) / 1e6).toFixed(1),
    '% free',
  );
}
