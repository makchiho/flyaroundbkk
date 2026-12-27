// node tools/dev/drive/wayline.mjs [-v]: does the line of the route planner (th/net/) run on the roads that are driven on (data/, th/map/)? Follows it
// from edge to edge of those: every exit and slip road has to be there, joined to the last one, and open that way. Places in country metres
import '../../test/city.mjs';
import { existsSync } from 'node:fs';
const J = new URL('../../../js/', import.meta.url).href,
  { joined, landOf } = await import(J + 'play/hud/nets.js'),
  { net } = await import(J + 'land/netfiles.js'),
  { find, Net } = await import(J + 'play/route.js'),
  { linesOf } = await import(J + 'play/hud/roads.js'),
  M = await import(J + 'land/mapfiles.js'),
  D = await import(J + 'data.js'),
  B = await import(J + 'border.js'),
  { mend } = await import(J + 'seam.js'),
  F = await import(J + 'land/frame.js'),
  loud = process.argv.includes('-v'),
  root = new URL('../../../', import.meta.url);
await M.mapIndex('file:///th/map/');
const files = new Map(),
  land = async (k) => {
    if (!files.has(k)) files.set(k, existsSync(new URL(`th/net/${k}.png`, root)) ? await net(`file:///th/net/${k}.png`) : null);
    return files.get(k);
  },
  tiles = new Map(),
  lines = async (a, b) => {
    const k = a + '_' + b;
    if (!tiles.has(k)) {
      const T = B.own(a, b)
        ? mend(await D.table(`file:///data/t${k}.png`), a, b)
        : M.has(a, b)
          ? await M.mapTile(a, b).catch(() => null)
          : null;
      tiles.set(k, T ? linesOf(T, a, b) : null);
    }
    return tiles.get(k);
  };
const PLACES = {
  Siam: [100.534, 13.7455],
  DonMueang: [100.606, 13.913],
  Suvarnabhumi: [100.7475, 13.694],
  WangNoi: [100.735, 14.27],
  Ayutthaya: [100.5605, 14.3535],
  Nonthaburi: [100.52, 13.86],
  RamaII: [100.46, 13.665],
  Minburi: [100.73, 13.813],
  Rangsit: [100.617, 13.988],
};
const at = Object.fromEntries(Object.entries(PLACES).map(([k, [lon, lat]]) => [k, F.geo(lon, lat)])),
  names = Object.keys(PLACES),
  bad = new Map();
const nets = new Map(),
  whole = (a0, b0, a1, b1, fs) => {
    const k = [a0, b0, a1, b1].join();
    if (!nets.has(k)) nets.set(k, joined(fs.filter(Boolean)));
    return nets.get(k);
  };
let km = 0,
  routes = 0;
for (const from of names)
  for (const to of names) {
    if (from === to) continue;
    const [p, q] = [at[from], at[to]],
      [a0, b0] = landOf(Math.min(p[0], q[0]) - 6000, Math.min(p[1], q[1]) - 6000),
      [a1, b1] = landOf(Math.max(p[0], q[0]) + 6000, Math.max(p[1], q[1]) + 6000),
      fs = [];
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) fs.push(await land(a + '_' + b));
    const r = find({ main: null, fine: [whole(a0, b0, a1, b1, fs)] }, p, q, { by: 'car' });
    if (!r) {
      console.log('no way', from, to);
      continue;
    }
    routes++;
    const R = r.line,
      seen = new Set(),
      L = [];
    for (let i = 0; i < R.length; i += 2)
      for (const dx of [-2600, 0, 2600])
        // a long piece lies in the tile of its middle
        for (const dy of [-2600, 0, 2600]) {
          const a = Math.floor((R[i] + dx + 25500) / 5000),
            b = Math.floor((R[i + 1] + dy + 30000) / 5000);
          if (seen.has(a + '_' + b)) continue;
          seen.add(a + '_' + b);
          L.push(...((await lines(a, b)) ?? []));
        }
    const G = Net.fromLines(L),
      grid = new Map();
    for (let e = 0; e < G.edges; e++)
      for (let i = G.at[e] + 1; i < G.at[e + 1]; i++) {
        const [x0, y0, x1, y1] = [G.px[i - 1], G.py[i - 1], G.px[i], G.py[i]],
          n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 20) || 1,
          put = new Set();
        for (let k = 0; k <= n; k++)
          put.add(Math.floor((x0 + ((x1 - x0) * k) / n) / 25) + '_' + Math.floor((y0 + ((y1 - y0) * k) / n) / 25));
        for (const c of put) (grid.get(c) ?? grid.set(c, []).get(c)).push([e, i]);
      }
    let on = null, // directed edges we may be on
      gone = 0,
      l = 0;
    for (let i = 2; i < R.length; i += 2) {
      const dx = R[i] - R[i - 2],
        dy = R[i + 1] - R[i - 1],
        len = Math.hypot(dx, dy);
      for (let s = 2.5; s < len; s += 5) {
        const x = R[i - 2] + (dx * s) / len,
          y = R[i - 1] + (dy * s) / len,
          here = new Set();
        for (let u = -1; u < 2; u++)
          for (let w = -1; w < 2; w++)
            for (const [e, j] of grid.get(Math.floor(x / 25) + u + '_' + (Math.floor(y / 25) + w)) ?? []) {
              const ax = G.px[j - 1],
                ay = G.py[j - 1],
                ux = G.px[j] - ax,
                uy = G.py[j] - ay,
                m = Math.hypot(ux, uy) || 1,
                t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / m / m));
              if (Math.hypot(ax + ux * t - x, ay + uy * t - y) > 5) continue;
              const c = (ux * dx + uy * dy) / m / len;
              if (c > 0.5) here.add(e * 2);
              if (c < -0.5 && !(G.f[e] & 2)) here.add(e * 2 + 1);
            }
        const next = new Set();
        if (on)
          for (const d of on) {
            // the same edge, or those reached from its end over short ones
            const queue = [[d, 0]],
              met = new Set([d]);
            while (queue.length) {
              const [g, far] = queue.shift();
              if (here.has(g)) next.add(g);
              if (far > 25) continue;
              const n = g & 1 ? G.a[g >> 1] : G.b[g >> 1];
              for (let k = G.head[n]; k < G.head[n + 1]; k++) {
                const o = G.out[k];
                if (o & 1 && G.f[o >> 1] & 2) continue;
                if (met.has(o)) continue;
                met.add(o);
                queue.push([o, far + (g === d ? 0 : G.len[g >> 1])]);
              }
            }
          }
        if (on && !next.size) {
          gone += 5;
          if (gone > 25) {
            const key = Math.round(x / 60) + '_' + Math.round(y / 60),
              was = bad.get(key) ?? {
                x,
                y,
                n: 0,
                why: here.size ? 'not joined, or shut that way' : 'no road here',
                by: from + ' > ' + to,
                line: [...R.slice(Math.max(0, i - 10), i + 8)].map(Math.round).join(),
                km: (l / 1000).toFixed(1),
              };
            was.n++;
            bad.set(key, was);
            on = null;
            gone = 0;
          }
        } else if (on) ((on = next), (gone = 0));
        else if (here.size) on = here;
      }
      l += len;
    }
    km += l / 1000;
    if (loud) console.log(from, to, (l / 1000).toFixed(1), 'km', bad.size);
  }
console.log(`${routes} routes, ${km.toFixed(0)} km, ${bad.size} places where the line leaves the roads`);
for (const b of [...bad.values()].sort((p, q) => q.n - p.n).slice(0, loud ? 200 : 15))
  console.log(
    `  ${b.x.toFixed(0)},${b.y.toFixed(0)}  ${b.n} routes  ${b.why}  (${b.by}, km ${b.km})${loud ? '  ' + b.line : ''}`,
  );
