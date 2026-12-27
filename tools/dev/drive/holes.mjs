// node tools/dev/drive/holes.mjs [-v]: main roads of the route planner's network (th/net/) that Bangkok's own files (data/) lack, underpasses aside.
// A stretch counts from 12 m on without a road of any kind that way within 9 m. Places in country metres, lengths, the net's class and flags
import '../../test/city.mjs';
import { existsSync } from 'node:fs';
const J = new URL('../../../js/', import.meta.url).href,
  { net } = await import(J + 'land/netfiles.js'),
  { linesOf } = await import(J + 'play/hud/roads.js'),
  D = await import(J + 'data.js'),
  B = await import(J + 'border.js'),
  M = await import(J + 'land/mapfiles.js'),
  { mend } = await import(J + 'seam.js'),
  root = new URL('../../../', import.meta.url);
await M.mapIndex('file:///th/map/');
const G = new Map(),
  C = 20,
  put = (x, y, dx, dy, l) => {
    const k = Math.floor(x / C) + '_' + Math.floor(y / C);
    (G.get(k) ?? G.set(k, []).get(k)).push([x, y, dx, dy, l]);
  };
const own = [];
for (let a = -1; a < 15; a++)
  for (let b = -1; b < 13; b++) {
    const mine = B.own(a, b),
      T = mine
        ? mend(await D.table(`file:///data/t${a}_${b}.png`).catch(() => null), a, b)
        : M.has(a, b)
          ? await M.mapTile(a, b).catch(() => null)
          : null;
    if (!T) continue;
    if (mine) own.push(a + '_' + b);
    for (const l of linesOf(T, a, b)) {
      if (l.c > 6 || l.f & 32) continue;
      for (let i = 1; i < l.x.length; i++) {
        const ux = l.x[i] - l.x[i - 1],
          uy = l.y[i] - l.y[i - 1],
          m = Math.hypot(ux, uy),
          n = Math.ceil(m / 5);
        for (let k = 0; k <= n; k++) put(l.x[i - 1] + (ux * k) / n, l.y[i - 1] + (uy * k) / n, ux / m, uy / m, l);
      }
    }
  }
const mine = new Set(own),
  out = [];
for (let a = -1; a < 5; a++)
  for (let b = -1; b < 4; b++) {
    if (!existsSync(new URL(`th/net/${a}_${b}.png`, root))) continue;
    const F = await net(`file:///th/net/${a}_${b}.png`);
    for (let e = 0; e < F.edges; e++) {
      if (F.cls[e] > 3 || F.flags[e] & 32) continue;
      const P = [[F.x[F.from[e]], F.y[F.from[e]]]];
      for (let j = F.first[e]; j < F.first[e + 1]; j++) P.push([F.px[j], F.py[j]]);
      P.push([F.x[F.to[e]], F.y[F.to[e]]]);
      let run = null;
      const end = () => {
        if (run && run.l >= 12) out.push(run);
        run = null;
      };
      for (let i = 1; i < P.length; i++) {
        const [ax, ay, bx, by] = [P[i - 1][0] / 10, P[i - 1][1] / 10, P[i][0] / 10, P[i][1] / 10],
          m = Math.hypot(bx - ax, by - ay),
          n = Math.max(1, Math.round(m / 4)),
          ux = (bx - ax) / m,
          uy = (by - ay) / m;
        for (let k = 0; k < n; k++) {
          const x = ax + ((bx - ax) * (k + 0.5)) / n,
            y = ay + ((by - ay) * (k + 0.5)) / n;
          let hit = !mine.has(Math.floor((x + 25500) / 5000) + '_' + Math.floor((y + 30000) / 5000));
          for (let u = -1; u < 2 && !hit; u++)
            for (let w = -1; w < 2 && !hit; w++)
              for (const q of G.get(Math.floor(x / C) + u + '_' + (Math.floor(y / C) + w)) ?? [])
                if (
                  Math.hypot(q[0] - x, q[1] - y) < 9 &&
                  (F.flags[e] & 2 && q[4].f & 2 ? q[2] * ux + q[3] * uy > 0.6 : Math.abs(q[2] * ux + q[3] * uy) > 0.6)
                ) {
                  hit = true;
                  break;
                }
          if (hit) end();
          else {
            run ??= { c: F.cls[e], f: F.flags[e], l: 0, at: [x, y], e: a + '_' + b + '#' + e };
            run.l += m / n;
            run.to = [x, y];
          }
        }
      }
      end();
    }
  }
out.sort((p, q) => q.l - p.l);
console.log(
  `${out.length} stretches, ${(out.reduce((s, o) => s + o.l, 0) / 1000).toFixed(2)} km of main road that Bangkok lacks`,
);
for (const o of out.slice(0, process.argv.includes('-v') ? 999 : 25))
  console.log(`  ${o.l.toFixed(0)} m  c${o.c} f${o.f}  ${o.at.map(Math.round)} to ${o.to.map(Math.round)}  ${o.e}`);
