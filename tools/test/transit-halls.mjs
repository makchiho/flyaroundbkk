// The elevated stations of Bangkok (js/th/transit/halls.js, data/halls.json): every one can be built, is not too dear, leaves the street below it free,
// and its stairs lead without a gap from the pavement up to the concourse. node tools/test/transit-halls.mjs
import { readFileSync } from 'node:fs';
import { hall, layout } from '../../js/th/transit/halls.js';
const H = JSON.parse(readFileSync(new URL('../../js/th/transit/data/halls.json', import.meta.url))),
  uv = [0, 0, 1, 1, 3.3],
  bad = [];
let most = [0, ''],
  far = [0, ''],
  all = 0;
for (const o of H) {
  const id = o.line + ' ' + o.en,
    say = (t) => bad.push(id + ': ' + t),
    S = hall({ ...o, lod: 0, uv }),
    F = hall({ ...o, lod: 1 });
  if (S.p.some((v) => !Number.isFinite(v)) || F.p.some((v) => !Number.isFinite(v))) say('a corner that is no place');
  if (S.tris > most[0]) most = [S.tris, id];
  if (F.tris > far[0]) far = [F.tris, id];
  all += F.tris;
  if (S.tris > 60000) say(S.tris + ' triangles');
  // over the carriageway, which lies between the walls
  const { C, P, ways, lc, l = o.l } = layout(o),
    bend = (x) => (o.bend ? -o.bend[Math.round((Math.max(-120, Math.min(120, x)) + 120) / 20)] : 0);
  let low = 99;
  for (let i = 0; i < S.p.length; i += 3) if (Math.abs(S.p[i + 2] - bend(S.p[i])) < o.w - 1.5) low = Math.min(low, S.p[i + 1]);
  if (low < 5) say(`only ${low.toFixed(2)} m of room over the street`);
  if (!o.st.length) say('no way up');
  // each flight as the floors one walks on: from 0 to the concourse, no step higher than 30 cm between two
  const f = S.solid.floors,
    ys = [];
  for (let i = 0; i < f.length; i += 9) ys.push([Math.min(f[i + 1], f[i + 4], f[i + 7]), Math.max(f[i + 1], f[i + 4], f[i + 7])]);
  ys.sort((a, b) => a[0] - b[0]);
  let top = 0;
  for (const [a, b] of ys) {
    if (a > top + 0.3) say(`a gap in the stairs at ${top.toFixed(1)} m`);
    top = Math.max(top, b);
  }
  if (Math.abs(top - P) > 0.05) say(`stairs end at ${top.toFixed(1)}, platform at ${P}`);
  // the moving stairs have their feet on the concourse and their heads on the platform, and nothing solid is in the way on them
  for (const v of ways) {
    if (Math.abs(v.hi) > l - 1.4 || Math.abs(v.lo) > lc - 2)
      say(`a moving stair from ${v.lo.toFixed(1)} to ${v.hi.toFixed(1)} has no room`);
    for (const across of [0.27, 0.73])
      for (let m = 0.02; m < 0.99; m += 0.02) {
        const x = v.lo + (v.hi - v.lo) * m,
          y = C + (P - C) * m,
          z = v.a + (v.b - v.a) * across,
          B = S.solid.boxes;
        for (let i = 0; i < B.length; i += 7) {
          const e = x - B[i],
            n = z + bend(x) - B[i + 1],
            c = Math.cos(B[i + 2]),
            s = Math.sin(B[i + 2]);
          if (
            Math.abs(e * c - n * s) < B[i + 3] &&
            Math.abs(e * s + n * c) < B[i + 4] &&
            B[i + 5] < y + 1.8 &&
            B[i + 6] > y + 0.4
          )
            (say(`something in the way on a moving stair at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`),
              (m = 9),
              (i = 1e9));
        }
      }
  }
}
console.log(`${H.length} stations; dearest near by ${most.join(' ')}, from afar ${far.join(' ')}, all of them from afar ${all}`);
if (bad.length) {
  console.log(bad.join('\n'));
  process.exit(1);
}
console.log('all well');
