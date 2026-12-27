// The ground between the street and the shops, workshops and flats of a country town that stand back from it: concrete from wall to kerb, cast
// in slabs as wide as the front, with what is parked and put down there. What stands within 1.5 m of the wall belongs to js/th/houses.
// Pure sums, as rules.js.
import { dice, from, WALKED } from './lines.js';
import { BLOOM, PAINT } from './colours.js';
import { PAVE } from './catalog.js';
import { resort, shore } from './fishing.js';
import { evening, seafront } from './seafront.js';
const FACE = [0, 3, 1, 2], // the order of the walls in the map
  FAR = 25;
// styles of blocks (kind 2) in js/th/houses/rules.js
const SHOPS = 0,
  FLATS = 1,
  HOTEL = 5;
/** The motorbikes a guest house lets stand at the right end of its front, drawn with the house (guests() in js/th/houses/halls.js): 4.5 m
 *  along the wall and 3 m out are theirs. Called before anything is set. */
export function hire(C, boxes, fronts) {
  const inns = [];
  // is that before a guest house? It has a hedge towards the street, and wants to be seen (js/th/houses/yard.js)
  C.inn = (x, y) =>
    inns.some(([ix, iy, c, s, out, half]) => {
      const d = (x - ix) * c + (y - iy) * s - out;
      return d > 0 && d < 12 && Math.abs((y - iy) * c - (x - ix) * s) < half + 2.5;
    });
  for (let b = 0; b < boxes.length; b += 7) {
    const [x, y, L, W, t, , kind] = boxes.subarray(b, b + 7),
      f = fronts[b / 7];
    if (kind !== 2 || !(f >= 0) || f >> 4 !== HOTEL) continue;
    for (let i = 0; i < 4; i++) {
      const long = i % 2 ? L : W,
        out = (i % 2 ? W : L) / 2;
      if (!((f >> FACE[i]) & 1)) continue;
      const [c, s] = [Math.cos(t + (i * Math.PI) / 2), Math.sin(t + (i * Math.PI) / 2)];
      inns.push([x, y, c, s, out, long / 2]);
      if (long <= 14) continue;
      for (const u of [0.75, 2.25, 3.75])
        for (const d of [0.75, 2.25])
          C.ground.take(x + c * (out + d) - s * (long / 2 - u), y + s * (out + d) + c * (long / 2 - u), 0.75);
    }
  }
}
export function forecourts(C, boxes, fronts, high = []) {
  const { ground: g, put } = C,
    sea = shore(C.sea);
  for (const l of [...C.lines, ...C.next]) {
    const e = PAVE[Math.round(l.c)] || 0;
    if (e && !(l.f & 460) && (C.town || l.c < 3.5))
      for (let k = 1; k < l.x.length; k++) g.pave(l.x[k - 1], l.y[k - 1], l.x[k], l.y[k], l.half + e);
  }
  // own(x, y): beside the wall itself, which the plan of whole metres takes for the house
  const bare = (x, y, a, l, w, own) => {
    for (const u of [-0.48, 0, 0.48])
      for (const v of [-0.48, 0, 0.48]) {
        const [px, py] = from(x, y, a, u * l, v * w),
          k = g.look(px, py);
        if (
          k < 0 ||
          k & 1 ||
          (k & 2 && !own(px, py)) ||
          (!u && !v && g.walk(px, py)) ||
          g.trunk(px, py) ||
          g.wet(px, py) ||
          g.shut?.(px, py)
        )
          return false;
      }
    return true;
  };
  const lanes = [...C.lines, ...C.next].filter((l) => l.f & WALKED);
  const beach = (x, y) => resort(C.ME + x, C.MN + y) && sea(x, y) < 520;
  for (let b = 0; b < boxes.length; b += 7) {
    const [x, y, L, W, t, , kind] = boxes.subarray(b, b + 7);
    if (kind !== 0 && kind !== 2 && kind !== 5) continue;
    if (Math.min(L, W) < 3.5) continue;
    const known = fronts[b / 7] >= 0 ? fronts[b / 7] & 15 : 0;
    const style = fronts[b / 7] >= 0 ? fronts[b / 7] >> 4 : kind === 2 ? FLATS : SHOPS,
      trades = kind === 0 || (kind === 2 && style === SHOPS),
      lets = kind === 2 && (style === HOTEL || style === FLATS); // a school, an office or somebody's own house does neither
    let walls = [];
    for (let i = 0; i < 4; i++) {
      const n = t + (i * Math.PI) / 2,
        [c, s] = [Math.cos(n), Math.sin(n)],
        out = (i % 2 ? W : L) / 2,
        long = i % 2 ? L : W;
      if ((known && !((known >> FACE[i]) & 1)) || (high[b / 7] >> i) & 1) continue;
      // to the kerb or the pavement, column by column: a neighbour may stand forward and stop one of them
      const nu = Math.max(1, Math.round(long / 4.2)),
        deep = [];
      for (let q = 0; q < nu; q++) {
        const u = ((q + 0.5) / nu - 0.5) * long;
        let d = 1;
        for (; d <= FAR; d += 0.5) {
          const [px, py] = [x + c * (out + d) - s * u, y + s * (out + d) + c * u],
            k = g.look(px, py);
          if (k < 0 || (k & 2 && d > 1.2)) d = 99;
          else if (k & 1 || g.walk(px, py)) break;
        }
        deep.push(d >= 1.5 && d <= FAR ? d : 0);
      }
      const free = deep.filter(Boolean),
        kerb = free.length ? Math.min(...free) : 0;
      if (kerb) walls.push({ c, s, out, long, kerb, deep, a: Math.atan2(c, -s) });
    }
    if (!known) walls = walls.sort((p, q) => p.kerb - q.kerb).slice(0, 1);
    for (const { c, s, out, long, kerb, deep, a } of walls) {
      const D = dice(C.ME + x + c * out, C.MN + y + s * out, 113);
      if (kind === 5 && D.is(0.3)) continue; // trodden earth
      // (u along the wall, d metres from it)
      const P = (u, d) => [x + c * (out + d) - s * u, y + s * (out + d) + c * u],
        nu = deep.length,
        l = long / nu;
      let laid = 0;
      const own = (px, py) => {
        const f = (px - x) * c + (py - y) * s - out;
        return f > -0.6 && f < 1.3 && Math.abs((py - y) * c - (px - x) * s) < long / 2 + 0.5;
      };
      // the light of the street, if it has lamps, falls on it and fades towards the wall
      const [ex, ey] = P(0, kerb + 1),
        lit = [...C.lines, ...C.next].some((o) => o.lit && [0, 2, 4].some((t) => o.on(ex + c * t, ey + s * t)));
      const slab = (u, d, l, w) =>
        bare(...P(u, d), a, l - 0.9, w - 0.9, own) &&
        (laid++,
        C.slabs.push([...P(u, d), a, l / 2 + 1.2, w / 2 + 1]),
        put('slab', ...P(u, d), a, {
          size: [l / 4, 1, w / 4],
          ...(lit ? { v: 100 + Math.max(0, kerb - d - w / 2), seed: D() * 0.6 } : null),
        }));
      deep.forEach((far, i) => {
        const nd = Math.max(1, Math.round(far / 4.2)),
          u = (i + 0.5) * l - long / 2;
        // its end lies under the asphalt; a lane of paving blocks would lie under it, so there it ends at the edge
        let end = far + 0.5;
        const over = () => [-0.5, -0.25, 0, 0.25, 0.5].some((q) => lanes.some((o) => o.on(...P(u + q * l, end + 0.1))));
        while (lanes.length && end > 1 && over()) end -= 0.1;
        const w = end / nd;
        for (let j = 0; far && j < nd; j++) {
          const d = (j + 0.5) * w + 0.1;
          if (!slab(u, d, l, w))
            for (const p of [-0.25, 0.25]) for (const q of [-0.25, 0.25]) slab(u + p * l, d + q * w, l / 2, w / 2);
          else if (j === nd - 1 && g.walk(...P(u, far + 1.1))) put('ramp', ...P(u, far + 0.9), a, { size: [l / 4, 1, 1] });
        }
      });
      if (!laid) continue;
      if (kind !== 5 && kerb > 2.6 && beach(x, y)) {
        if (trades || lets) seafront(C, D, lets, P, a, long, kerb, style === HOTEL && long > 14);
        continue;
      }
      // customers: cars with their noses to the shop where it is deep enough, else scooters in a row
      const ends = long / 2 - 0.6;
      if (kerb > 7.5)
        for (let u = -long / 2 + 1.6; u < long / 2 - 1.4; u += 3) {
          const [px, py] = P(u, Math.min(kerb - 2.8, 5));
          if (!D.is(0.3) || !g.lot(px, py, a, 2, 4.6)) continue;
          for (const v of [-1.4, 0, 1.4]) g.take(...from(px, py, a, 0, v), 1);
          put('pickup', px, py, a + Math.PI / 2 + (D.is(0.3) ? Math.PI : 0) + D.in(-0.05, 0.05), {
            col: D.pick(PAINT),
            size: 0.98,
          });
        }
      if (kerb > 4.2 && (kind !== 2 || style !== HOTEL) && D.is(0.55)) {
        const n = 1 + Math.floor(D() * 4),
          u0 = D.in(-ends, Math.max(-ends, ends - n * 0.8));
        for (let i = 0; i < n; i++) {
          const [px, py] = P(u0 + i * 0.8, 2.9);
          if (g.claim(px, py, 0.36)) put('scooter', px, py, a + Math.PI / 2 + D.in(-0.15, 0.15), { col: D.pick(PAINT) });
        }
      }
      if (kerb > 3.6)
        for (const u of [-ends, ends]) {
          const [px, py] = P(u, kerb - 0.9);
          if (D.is(0.35) && g.claim(px, py, 0.5))
            put(D.is(0.7) ? 'planter' : 'topiary', px, py, a, { col: D.pick(BLOOM), size: 0.9 });
        }
      if (kerb > 5 && D.is(0.3)) put('oil', ...P(D.in(-ends, ends), D.in(2.5, kerb - 1)), a + D() * 6, { size: D.in(0.6, 1.2) });
    }
  }
  for (const l of C.lines) if (l.c > 1.5 && l.c < 6 && !(l.f & 204)) evening(C, l, beach);
}
