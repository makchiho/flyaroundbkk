// Which car lanes round a place run through something solid, and what it is: node --import ./tools/dev/drive/hook-game.mjs tools/dev/walk/lanes.mjs [list]
// For every point every 3 m of the first car lane: what is in the way, how wide the street is and how much of it is free at that place.
import { play, solid, X, Z, city } from '../drive/game.mjs';
const D = new URL('../../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  { nameOf } = { nameOf: (s) => (s.house !== undefined ? (s.house < 0 ? 'outline' : 'house') : s.constructor.name) };
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const P = [0, 0, 0, 0],
  o = [0, 0, 0],
  causes = {},
  wide = {},
  room = {},
  list = [],
  shift = {}; // sideways from the middle to the nearest place where something 1.8 m wide goes through
for (const l of net.edges.values())
  for (const e of l) {
    const w = e.ways[0],
      L = w?.lanes.find((l) => !l.moto);
    if (!L || w.c < 4.5) continue;
    for (let s = 2; s < w.len - 2; s += 3) {
      net.at(w, s, L.o, P);
      if (Math.hypot(P[0] - X, P[1] + Z) > 1500 || (e.h && P[2] > 1)) continue;
      const [x, z, y] = [P[0], -P[1], P[2]];
      solid.load(x, z, 12);
      solid.push(x, z, 0.8, y + 0.4, 1.2, o, false);
      if (Math.hypot(o[0], o[1]) <= 0.25) continue;
      const what = solid.inside(x, z, 0.8, y + 0.4, 1.2),
        name = [...new Set(what.map(nameOf))].sort().join('+') || 'none',
        // the middle of the street, and how far it is free to both sides
        M = [0, 0, 0, 0];
      net.at(w, s, 0, M);
      const nx = Math.sin(M[3]),
        nz = Math.cos(M[3]),
        deep = solid.push(M[0], -M[1], 0.1, y + 0.4, 1.2, [0, 0, 0], false)[2] > 0,
        side = [1, -1].map((k) => 6 * solid.ray(M[0], y + 1, -M[1], M[0] + nx * 6 * k, y + 1, -M[1] + nz * 6 * k, 0)),
        free = deep ? -1 : side[0] + side[1];
      causes[name] = (causes[name] || 0) + 1;
      wide[e.w.toFixed(1)] = (wide[e.w.toFixed(1)] || 0) + 1;
      const r = deep ? 'middle is inside' : free < 2 ? 'under 2 m' : free < 3 ? '2 to 3 m' : free < 4 ? '3 to 4 m' : 'over 4 m';
      room[r] = (room[r] || 0) + 1;
      let need = 'none within 4 m';
      for (let k = 0; k <= 4.01; k += 0.25)
        if ([1, -1].some((q) => !solid.push(M[0] + nx * k * q, -M[1] + nz * k * q, 0.9, y + 0.4, 1.2, [0, 0, 0], false)[2])) {
          need = k <= 1.3 ? 'up to 1.3 m' : k <= 2.6 ? 'up to 2.6 m' : 'up to 4 m';
          if (k === 0) need = 'free in the middle';
          break;
        }
      shift[need] = (shift[need] || 0) + 1;
      list.push([name, r, x.toFixed(1), z.toFixed(1), 'w' + e.w.toFixed(1), 'o' + L.o.toFixed(2), 'f' + e.f, 'len' + w.len.toFixed(0), what.map((s) => (s.y0 ?? 0).toFixed(1) + '..' + (s.y1 ?? 0).toFixed(1)).join()].join(' ')); // prettier-ignore
    }
  }
console.log({ causes, wide, room, shift });
if (process.argv.includes('list')) for (let i = 0; i < list.length; i += Math.ceil(list.length / 50)) console.log(list[i]);
process.exit(0);
