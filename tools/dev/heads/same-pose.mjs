// node tools/dev/heads/same-pose.mjs OTHER : the bodies of js/th/folk/pose.js, bit for bit, in this checkout and in the folder OTHER
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const load = async (dir) => [
  await import(pathToFileURL(path.resolve(dir, 'js/th/folk/pose.js')).href),
  await import(pathToFileURL(path.resolve(dir, 'js/play/hero/rig.js')).href),
];
let s = 11;
const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
const both = [await load(new URL('../../..', import.meta.url).pathname), await load(process.argv[2])];
const eq = (a, b) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
let poses = 0,
  wrong = 0;
for (const who of ['MAN', 'WOMAN'])
  for (const detail of [1, 2]) {
    const P = both.map(([m, rig]) => new m.Poser(rig.rest(rig[who]), 1.6 + detail / 20, detail)),
      L = both.map(([m]) => m.fresh());
    for (let k = 0; k < 20000; k++) {
      const go = [0, 1, r()][k % 3],
        w = {
          t: r() * 5000,
          seed: r(),
          go,
          run: k % 5 ? 0 : r(),
          phase: r() * 900,
          stride: 0.6 + r(),
          fem: k % 2,
          old: k % 7 ? 0 : 1,
        },
        set = [r() * 90, r() * 9, r() * 90, r() * 6.3, k % 4 ? null : [r() * 0.2, r() * 0.2]],
        arms = Array.from({ length: 24 }, () => r() * 2 - 1),
        grip = Array.from({ length: 10 }, r),
        share = r();
      both.forEach(([m], i) => {
        m.gait(L[i], w);
        // and hands that are wanted somewhere, fingers bent at random
        if (k % 2)
          ['L', 'R'].forEach((h, j) => {
            const at = (n, v) => v.forEach((q, e) => (L[i][m.AT[n + h] + e] = q));
            at('hand', arms.slice(j * 12, j * 12 + 3));
            at('dir', arms.slice(j * 12 + 3, j * 12 + 6));
            at('palm', arms.slice(j * 12 + 6, j * 12 + 9));
            at('want', [share]);
            at('grip', grip.slice(j * 5, j * 5 + 5));
          });
        P[i].set(L[i], ...set);
      });
      poses++;
      wrong += !(
        eq(L[0], L[1]) &&
        eq(P[0].q, P[1].q) &&
        eq(P[0].p, P[1].p) &&
        eq(P[0].gaze, P[1].gaze) &&
        eq(P[0].folds(), P[1].folds())
      );
    }
  }
console.log(poses, 'poses,', wrong, 'not the same to the last bit');
process.exit(wrong ? 1 : 0);
