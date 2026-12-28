// Where in a town does a street with houses close on both sides run? For whoever looks for a good place to be set down.
//   node tools/dev/eyes/street.mjs [name or number of a province, or E,N ...] [--far 2500] [--n 4]
// Goes through the roads of the map (js/land/mapfiles.js) every 15 m and counts, 45 m this way and that, the length of fronts to the left and to the right.
// Reads th/ from the server on port 8800 (tools/dev/serve.py), which fetches what a workshop lacks.
import { geo } from '../../../js/land/frame.js';
import { mapIndex, mapTile, has } from '../../../js/land/mapfiles.js';
import { table } from '../../../js/data.js';
import { PROVINCES } from '../../../js/play/hud/thailand.js';
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? +a.splice(a.indexOf('--' + k), 2)[1] : d),
  FAR = opt('far', 2500),
  MANY = opt('n', 4);
await mapIndex('http://localhost:8800/eyes/th/map/');
const wanted = a.length
  ? a.map((q) => {
      if (/^-?\d+(\.\d+)?,-?\d/.test(q)) return [q, ...q.split(',').map(Number)];
      const p = PROVINCES[q] || PROVINCES.find((o) => o[1].toLowerCase().startsWith(q.toLowerCase()));
      return [p[1], ...geo(p[3], p[4])];
    })
  : PROVINCES.map((p) => [p[1], ...geo(p[3], p[4])]);
for (const [name, E, N] of wanted) {
  const roads = [],
    grid = new Map(),
    put = (x, y, o) => {
      const k = Math.floor(x / 50) + '_' + Math.floor(y / 50);
      grid.has(k) ? grid.get(k).push(o) : grid.set(k, [o]);
    },
    tile = (v, o) => Math.floor((v + o) / 5000);
  for (let i = tile(E - FAR, 25500); i <= tile(E + FAR, 25500); i++)
    for (let j = tile(N - FAR, 30000); j <= tile(N + FAR, 30000); j++) {
      // Bangkok and round it: its own files, laid out alike
      const own = i >= 0 && i < 14 && j >= 0 && j < 11,
        t = own
          ? await table(`http://localhost:8800/eyes/data/t${i}_${j}.png`).catch(() => null)
          : has(i, j) && (await mapTile(i, j));
      if (!t?.rx) continue;
      for (let k = 0, r = 0, p = 0, b = 0; k < 16; k++) {
        const X = -25500 + 5000 * i + (k % 4) * 1250 + 625,
          Y = -30000 + 5000 * j + (k >> 2) * 1250 + 625;
        for (let n = t.c[k][5]; n--; r++) {
          const line = [];
          for (let m = t.rn[r]; m--; p++) line.push([X + t.rx[p] / 10, Y + t.ry[p] / 10]);
          roads.push({ line, c: t.rc[r], f: t.rf[r], w: t.rw[r] / 10, name: t.rq?.[r] && t.names ? t.names[t.rq[r] - 1] : null });
        }
        for (let n = t.c[k][0] + t.c[k][1] + t.c[k][2]; n--; b++) {
          const x = X - 625 + (t.bx[b] / 65535) * 1250,
            y = Y - 625 + (t.by[b] / 65535) * 1250;
          put(x, y, { x, y, l: Math.max(t.bl[b], t.bw[b]) / 50, w: Math.min(t.bl[b], t.bw[b]) / 50, h: t.bh[b] / 20 });
        }
      }
    }
  const found = [];
  for (const r of roads) {
    if (r.c < 2 || r.c > 5 || r.f & (8 | 16 | 32 | 64)) continue;
    let gone = 7;
    for (let i = 0; i + 1 < r.line.length; i++) {
      const [x0, y0] = r.line[i],
        [x1, y1] = r.line[i + 1],
        l = Math.hypot(x1 - x0, y1 - y0) || 1,
        [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l];
      for (; gone < l; gone += 15) {
        const x = x0 + ux * gone,
          y = y0 + uy * gone,
          d = Math.hypot(x - E, y - N);
        if (d > FAR) continue;
        const front = [0, 0];
        let high = 0;
        for (let p = -1; p <= 1; p++)
          for (let q = -1; q <= 1; q++)
            for (const o of grid.get(Math.floor(x / 50) + p + '_' + (Math.floor(y / 50) + q)) || []) {
              const s = (o.x - x) * ux + (o.y - y) * uy,
                c = (o.x - x) * uy - (o.y - y) * ux,
                gap = Math.abs(c) - r.w / 2 - o.w / 2;
              if (Math.abs(s) > 45 || gap < 0.5 || gap > 9) continue;
              front[c > 0 ? 1 : 0] += Math.min(o.l, 30);
              high += o.h > 6 ? 1 : 0;
            }
        const worth =
          Math.min(front[0], 90) +
          Math.min(front[1], 90) +
          Math.min(front[0], front[1], 90) +
          Math.min(high, 12) * 3 +
          Math.min(r.w, 14) * 3 +
          (r.c < 5 ? 40 : 0) -
          d * 0.02;
        found.push({ x, y, d, r, front, high, worth, yaw: (Math.atan2(ux, uy) * 57.2958 + 360) % 360 });
      }
      gone -= l;
    }
  }
  found.sort((p, q) => q.worth - p.worth);
  const best = [];
  for (const f of found) if (best.length < MANY && best.every((o) => Math.hypot(o.x - f.x, o.y - f.y) > 200)) best.push(f);
  console.log(name);
  for (const f of best)
    console.log(
      `   ${Math.round(f.x)},${Math.round(f.y)}  ${Math.round(f.d)} m off, yaw ${Math.round(f.yaw)}, fronts ${f.front.map(Math.round).join('/')} m, ${f.high} high, road ${f.r.w} m class ${f.r.c} ${f.r.name?.[0] || f.r.name?.[1] || ''}, worth ${Math.round(f.worth)}`,
    );
}
