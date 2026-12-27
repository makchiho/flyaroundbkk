// What a village shares: its hall with the loudspeakers beside it, the gate of its school. And the fences of its plots. Pure sums, as rules.js.
import { dice, from, LINK, BRIDGE } from './lines.js';
import { PAINT } from './colours.js';
import { villageName } from './names.js';
export function country(C, boxes, schools) {
  const { ground: g } = C,
    name = (x, y) => villageName(C.ME + x, C.MN + y, C.where),
    near = (x, y, r) => {
      let n = 0;
      for (let b = 0; b < boxes.length; b += 7) if (Math.abs(boxes[b] - x) < r && Math.abs(boxes[b + 1] - y) < r) n++;
      return n;
    },
    lanes = C.lines.filter((l) => l.c > 2.5 && l.c < 5.6 && !(l.f & (LINK | BRIDGE)));
  // the gate stands where the grounds come nearest to a road, one for each school
  const gates = [];
  for (let i = 0; i < schools.length; i += 2) {
    const [X, Y] = [schools[i], schools[i + 1]];
    if (gates.some(([x, y]) => Math.hypot(x - X, y - Y) < 260)) continue;
    const spots = [];
    for (const l of lanes)
      for (let s = 12; s < l.len - 12; s += 6)
        for (const side of [1, -1]) {
          const [x, y, a] = l.beside(s, side, l.half + 3.4),
            d = Math.hypot(x - X, y - Y);
          // its back to the school
          if (d < 130 && (X - x) * -Math.sin(a) + (Y - y) * Math.cos(a) > 0)
            spots.push([d + (g.wood(x, y) ? 90 : 0), x, y, a, l, s]);
        }
    spots.sort((a, b) => a[0] - b[0]);
    for (const [, x, y, a, l, s] of spots.slice(0, 40)) {
      if (!l.clear(s, 10) || !g.lot(...from(x, y, a, 1, 0.8), a, 13, 3.4)) continue;
      gates.push([X, Y]);
      for (const u of [-4.6, 0, 2.6, 5.4, 7]) g.take(...from(x, y, a, u, 0.4), 1.4);
      C.say('school', 'strip', x, y, a, { village: name(X, Y), school: true });
      for (const w of [1, -1]) C.plate(l, s - w * 60, w, 'signWarn', 40, 1.2);
      // somebody sees the children over the road: what they need for it stands at the kerb, on both sides
      for (const w of [1, -1])
        for (const t of [-9, 9, -11.5, 11.5]) {
          const [u, v, b] = l.beside(s + t, w, l.half + 0.75);
          if (!g.claim(u, v, 0.6, 0.8)) continue;
          const D = dice(C.ME + u, C.MN + v, 93);
          C.put('schoolKerb', u, v, b);
          // parents stop beside it
          for (let k = 0, q = s + t + Math.sign(t) * 2.6; k < 3; k++, q += Math.sign(t) * D.in(1.0, 1.7)) {
            const [px, py, c] = l.beside(q, w, l.half + 1.05);
            if (g.claim(px, py, 0.9, 0.4))
              C.put('schoolRide', px, py, c + Math.PI / 2 + D.in(-0.25, 0.25), { col: D.pick(PAINT) });
          }
          break;
        }
      break;
    }
  }
  // the hall: an empty lot by a lane, among as many houses as can be
  if (C.houses < 25 || C.houses > 2200) return;
  let best = null;
  for (const l of lanes)
    for (let s = 14; s < l.len - 14; s += 14)
      for (const side of [1, -1]) {
        const [x, y, a] = l.beside(s, side, l.half + 6.4),
          v = near(x, y, 130) + dice(C.ME + x, C.MN + y, 91).in(0, 6);
        if (v < 12 || (best && v <= best[0]) || !l.clear(s, 9) || g.wood(x, y) || !g.lot(x, y, a, 15, 8.4)) continue;
        best = [v, x, y, a];
      }
  if (!best) return;
  const [, x, y, a] = best;
  for (const u of [-5, 0, 4]) g.take(...from(x, y, a, u, 0), 3.4);
  g.take(...from(x, y, a, 6.8, 0.6), 1);
  C.say('hall', 'strip', x, y, a, { village: name(x, y), hall: true });
  C.put('loud', ...from(x, y, a, 6.8, 0.6), a);
  C.put('tyreBin', ...from(x, y, a, -5.4, -3.6), a);
  C.lamps.push(...from(x, y, a, 0, -0.5), 2.9, 0.22);
}
// Along the front of a plot, with a way in left open, and a little way back at its ends. (x, y): middle of the wall, a: its direction as of
// things, kerb: metres to the road
export function fence(C, x, y, a, long, kerb, D) {
  const { ground: g } = C,
    q = D();
  if (kerb < 3.2 || kerb > 24 || q > 0.72) return;
  const isan = C.where === 'isan',
    kind = q < (isan ? 0.2 : 0.12) ? 'fenceBamboo' : q < 0.5 ? 'fencePost' : 'hedge',
    off = Math.min(kerb - 1.2, 9 + D() * 3), // v is counted away from the road
    n = Math.min(9, Math.max(2, Math.round((long + 5) / 2.4))),
    gate = D.is(0.5) ? 0 : n - 1,
    lay = (u, v, turn) => {
      const [px, py] = from(x, y, a, u, v);
      for (const w of [-1, 0, 1]) {
        const [ex, ey] = from(px, py, a + turn, w, 0),
          k = g.look(ex, ey);
        if (k < 0 || k & 3 || g.trunk(ex, ey) || g.wet(ex, ey) || g.shut?.(ex, ey) || !g.alone(ex, ey, 0.12)) return;
      }
      for (const w of [-0.8, 0, 0.8]) g.take(...from(px, py, a + turn, w, 0), 0.2);
      if (kind === 'fencePost' && D.is(0.3))
        C.put('creeper', px, py, a + turn + (D.is(0.5) ? Math.PI : 0), { size: [D.in(0.8, 1.15), D.in(0.75, 1.05), 1] });
      C.put(
        kind,
        px,
        py,
        a + turn,
        kind === 'hedge' ? { size: [1.2, D.in(0.9, 1.25), 0.8] } : { size: [1, D.in(0.92, 1.06), 1] },
      );
    };
  for (let i = 0; i < n; i++) if (i !== gate) lay((i + 0.5 - n / 2) * 2.4, -off, 0);
  for (const s of [-1, 1])
    for (let k = 0; k < Math.min(3, Math.floor(off / 2.4)); k++) lay(s * n * 1.2, -off + 1.25 + k * 2.4, Math.PI / 2);
}
