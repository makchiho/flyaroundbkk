// node tools/dev/drive/broad.mjs: writes js/broad.js, the undivided main streets of Bangkok's own files that lie between two divided stretches
// of the same road (class 1 and 2 up to 1.5 km, class 3 up to 700 m). The map has no width for them, so they got half their lanes
import '../../test/city.mjs';
const D = await import('../../../js/data.js'),
  B = await import('../../../js/border.js');
const lines = [];
for (let a = 0; a < 14; a++)
  for (let b = 0; b < 12; b++) {
    if (!B.own(a, b)) continue;
    const T = await D.table(`file:///data/t${a}_${b}.png`);
    for (let k = 0, r = 0, v = 0; k < 16; k++)
      for (let i = 0; i < T.c[k][5]; i++, r++) {
        const X = a * 5000 - 25500 + ((k % 4) + 0.5) * 1250,
          Y = b * 5000 - 30000 + ((k >> 2) + 0.5) * 1250,
          n = T.rn[r];
        if (T.rc[r] <= 3.5 && !(T.rf[r] & 1)) {
          let l = 0;
          for (let j = 1; j < n; j++) l += Math.hypot(T.rx[v + j] - T.rx[v + j - 1], T.ry[v + j] - T.ry[v + j - 1]) / 10;
          const p = (j) => Math.round((X + T.rx[v + j] / 10) * 2) + ',' + Math.round((Y + T.ry[v + j] / 10) * 2);
          lines.push({
            x: X + T.rx[v] / 10,
            y: Y + T.ry[v] / 10,
            m: n,
            id: a + '_' + b,
            c: T.rc[r],
            w: T.rw[r] / 10,
            f: T.rf[r],
            l,
            A: p(0),
            Z: p(n - 1),
            two: !(T.rf[r] & 2),
          });
        }
        v += n;
      }
  }
const at = new Map();
for (const L of lines) for (const e of [L.A, L.Z]) at.get(e)?.push(L) || at.set(e, [L]);
const seen = new Set();
let n = 0,
  km = 0;
const o = [];
for (const L of lines) {
  if (!L.two || seen.has(L)) continue;
  const chain = [],
    ends = [];
  const q = [L];
  seen.add(L);
  while (q.length) {
    const M = q.pop();
    chain.push(M);
    for (const e of [M.A, M.Z]) {
      const near = at.get(e).filter((x) => x.c === M.c);
      const one = near.filter((x) => !x.two).length;
      if (one >= 2) ends.push(e);
      else
        for (const x of near)
          if (x.two && !seen.has(x)) {
            seen.add(x);
            q.push(x);
          }
    }
  }
  const len = chain.reduce((s, m) => s + m.l, 0);
  if (new Set(ends).size >= 2 && len < 1500) {
    if (chain[0].c > 2.5 && len > 700) continue;
    n++;
    km += len / 1000;
    for (const m of chain) o.push(m);
  }
}

const { writeFileSync } = await import('node:fs');
const by = {};
for (const m of o) (by[m.id] ??= []).push([+m.x.toFixed(1), +m.y.toFixed(1), m.c, m.m]);
writeFileSync(
  new URL('../../../js/broad.js', import.meta.url),
  `// Main streets that are divided before and after, and undivided in between: there the map says no width, and a road of twice two lanes became
// one of twice one, with a jam before it (Phetchaburi Road). Made by tools/dev/drive/broad.mjs. By tile: where the line begins, class, points
const LIST = ${JSON.stringify(by)};
const wide = (c) => (c < 1.5 ? 15.3 : 13.9); // metres, twice two lanes as js/traffic/net.js counts them
/** gives those of a tile of Bangkok (js/data.js) their width, before anything reads its roads; -> how many */
export function broaden(T, tx, ty) {
  const L = LIST[tx + '_' + ty];
  let done = 0;
  if (!L) return done;
  for (let k = 0, r = 0, v = 0; k < 16; k++)
    for (let i = 0; i < T.c[k][5]; i++, r++) {
      const x = tx * 5000 - 25500 + ((k % 4) + 0.5) * 1250 + T.rx[v] / 10,
        y = ty * 5000 - 30000 + ((k >> 2) + 0.5) * 1250 + T.ry[v] / 10;
      if (T.rw[r] < wide(T.rc[r]) * 10 && L.some((q) => q[2] === T.rc[r] && q[3] === T.rn[r] && Math.abs(q[0] - x) < 0.2 && Math.abs(q[1] - y) < 0.2)) ((T.rw[r] = Math.round(wide(T.rc[r]) * 10)), done++);
      v += T.rn[r];
    }
  return done;
}
`,
);
console.log(n, 'stretches', km.toFixed(1), 'km', o.length, 'lines');
