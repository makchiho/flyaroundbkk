// node tools/dev/drive/steep.mjs: which bridges and slip roads of Bangkok's old tiles are steeper than 12 %, and where (js/flyover.js, gentle)
const { tile } = await import('../../test/city.mjs');
const S = 1250;
let tot = 0,
  st = 0,
  rows = [];
for (const id of ['4_5', '5_5', '5_6', '6_6', '5_7', '5_8', '4_6', '6_5'])
  for (const [c, D] of await tile(id)) {
    const ox = (c.cx + 0.5) * S - 25500,
      oy = (c.cy + 0.5) * S - 30000;
    for (const L of D.cars || []) {
      if (!L.h || L.c > 4.5) continue;
      let len = 0,
        s = 0,
        mx = 0,
        at = 0;
      for (let i = 1; i < L.x.length; i++) {
        const l = Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
        if (l < 1) continue;
        len += l;
        const g = Math.abs(L.h[i] - L.h[i - 1]) / l;
        if (g > 0.12) s += l;
        if (g > mx) {
          mx = g;
          at = i;
        }
      }
      tot += len;
      st += s;
      if (s > 4) {
        const h = [...L.h],
          n = h.length;
        rows.push([
          mx,
          s,
          `${(L.x[at] + ox).toFixed(0)},${(L.y[at] + oy).toFixed(0)} c${L.c} w${L.w} f${L.f} len${len.toFixed(0)} ends ${h[0].toFixed(1)}..${h[n - 1].toFixed(1)} max${Math.max(...h).toFixed(1)} steep ${s.toFixed(0)}m most ${(mx * 100).toFixed(0)}% overall ${((100 * Math.abs(h[0] - h[n - 1])) / len).toFixed(1)}%`,
        ]);
      }
    }
  }
console.log((tot / 1000).toFixed(0), 'km on bridges,', st.toFixed(0), 'm steeper than 12 %, in', rows.length, 'lines');
rows.sort((a, b) => b[1] - a[1]);
console.log(
  rows
    .slice(0, 22)
    .map((r) => r[2])
    .join('\n'),
);
