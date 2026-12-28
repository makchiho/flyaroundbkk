// The elevated stations of Bangkok's city trains, built from what data/halls.json knows of each: how high its rails lie, how long and wide it is, how
// far the line bends, where the stairs find a pavement. x along the line, y up from the street, z to the right. One set of parts for all; the kind
// of line gives the roof and the colours. lod 0: with everything inside; 1: from across the city. No three.js.
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { consist } from './consist.js';
import { CARS } from './cars.js';
export const floorOf = (up) => Math.min(up - 6, 13); // of the concourse; pipeline/country/transit_halls.mjs has the same
export const RUN = 1.9, // metres along for each metre down a stair, landings included; there too
  STAIR = 2.2; // how wide
/** the gaps in the barrier of a station, [from, to] along the hall: a hand wider than the doors of the trains, which stop at its middle (stops.json) */
export function gates(o) {
  const out = [];
  for (const c of consist({ id: 'hall ' + o.line, kind: o.kind }, o.kind, 0, 1).cars)
    for (const d of CARS[c.name].doors) out.push(c.at + (c.turned ? -d : d));
  return out
    .filter((x) => Math.abs(x) < o.l - 1.5)
    .sort((a, b) => a - b)
    .map((x) => [x - 0.95, x + 0.95]);
}
const EDGE = 1.62, // from the middle of a track to its platform
  UP = 1.4; // from the map's deck to the platform
const LOOK = {
  // the first line: a white sheet that curves from eave to eave over both platforms, with a raised slot for the air along its ridge
  bts: { wall: 0xe4e7e2, band: 0x1f7a63, steel: 0xe3e6e4, roof: 0xd9dedc, soffit: 0xe9ebe7, bay: 6.3, eave: 3.0, rise: 3.3, over: 1.1, form: (q) => 1 - q ** 2.3, ridge: 1.7, side: 'slats' },
  // the underground where it comes up: heavy concrete frames, a folded roof of grey sheets
  mrt: { wall: 0xc9c5b9, band: 0x2b3c78, steel: 0x8f979b, roof: 0x98a1a4, soffit: 0xd8d5cb, bay: 7, eave: 3.5, rise: 3.0, over: 1.6, form: (q) => 1 - Math.max(0, q - 0.14) / 0.86, heavy: true, side: 'glass' },
  // to the airport: a long silver barrel
  arl: { wall: 0xd3d8da, band: 0xa8323a, steel: 0xb8c0c4, roof: 0xb9c1c5, soffit: 0xdfe3e4, bay: 7.2, eave: 2.5, rise: 4.4, over: 0.7, form: (q) => Math.sqrt(Math.max(0, 1 - q * q * 0.98)), side: 'glass', light: 3 },
  // the monorails: a light, flat bow with rounded eaves and a coloured edge
  mono: { wall: 0xeceeea, band: 0xd9a521, steel: 0xf0f1ee, roof: 0xe9ecea, soffit: 0xf1f2ef, bay: 6.5, eave: 3.3, rise: 1.7, over: 1.3, form: (q) => 1 - q ** 3.4, rim: 0.55, side: 'mesh' },
}; // prettier-ignore
const BAND = { purple: 0x6a3d84, pink: 0xc9608a, yellow: 0xd9a521, silom: 0x2d6e55, blue: 0x2b3c78 };
const STONE = 0xadaeab,
  SOFFIT = 0xa3a5a4,
  FLOOR = 0xc9b48e,
  GLASS = 0xb8cccb,
  EVEN = K.leg; // a smooth surface without dust and chips (nothing here is drawn in)
/** how a station is laid out, for the model and for the people in it (crowd.js): heights over the street, half the length of the concourse, where the
 *  platforms begin, and the moving stairs: from lo (x of the concourse's end) to hi (at the platform), between a and b across */
export function layout(o) {
  const mono = o.kind === 'mono',
    t = o.t.map((q) => -q).sort((a, b) => a - b),
    P = o.up + UP,
    C = floorOf(o.up),
    lc = mono ? o.l - 0.6 : o.l * 0.76 + 1.6,
    island = t[t.length - 1] - t[0] > 9,
    in_ = mono ? 3.55 : t[t.length - 1] + EDGE,
    plat = island ? [[t[0] + EDGE, t[t.length - 1] - EDGE]] : [[in_, o.w], [-o.w, -in_]], // prettier-ignore
    run = (P - C) * SLOPE,
    lo = Math.max(o.l * 0.46 - run / 2, lc * 0.42 + 2.6),
    ways = [];
  for (const [z0, z1] of plat)
    for (const k of [1, -1]) {
      const back = z0 > 0 ? z1 - 0.6 : z0 + 0.6,
        f = z0 > 0 ? -1 : 1,
        [a, b] = island ? [-1.3, 1.3] : [back + f * 0.7, back + f * 2.9].sort((p, q) => p - q);
      ways.push({ k, a, b, lo: k * lo, hi: k * (lo + run) });
    }
  return { P, C, lc, t, island, in_, plat, run, ways };
}
const SLOPE = 1.72; // metres along for each metre up a moving stair
export function hall(o, text) {
  const S = new Shape(),
    L = { ...LOOK[o.kind] },
    band = BAND[o.line] ?? L.band,
    fine = !o.lod,
    { l, w, uv } = o,
    R = o.up,
    { P, C, lc, t, island, in_, plat, run, ways } = layout(o),
    CEIL = C + 3.7,
    n = Math.max(2, Math.round((2 * l) / L.bay)),
    bay = (2 * l) / n;
  // below a bridge that crosses it the roof is flatter
  if (o.top) {
    const room = o.top - P - (L.ridge ? 1 : 0.4) - 0.3;
    if (room < L.eave + L.rise) ((L.eave = Math.min(L.eave, Math.max(2.5, room - 1))), (L.rise = Math.max(0.35, room - L.eave)));
    if (room < 3.2) L.ridge = 0;
  }
  // everything follows the line
  if (o.bend) {
    const at = (x) => {
      const q = Math.max(0, Math.min(11.999, (x + 120) / 20)),
        i = Math.floor(q),
        a = -o.bend[i],
        b = -o.bend[i + 1];
      return [a + (b - a) * (q - i), (b - a) / 20];
    };
    S.m = {
      T: ([x, y, z]) => {
        const [c, s] = at(x);
        return [x - z * s, y, c + z];
      },
      D: (d) => d,
    };
  }
  const bends = !!o.bend && Math.max(...o.bend.slice(2, 11).map(Math.abs)) > 0.35;
  // a long box along the line, in pieces if it bends
  const bar = (x0, x1, y0, y1, z0, z1, open = '') => {
    const k = bends ? Math.max(1, Math.ceil(Math.abs(x1 - x0) / 12)) : 1;
    for (let i = 0; i < k; i++)
      S.box(
        x0 + ((x1 - x0) * i) / k,
        y0,
        z0,
        x0 + ((x1 - x0) * (i + 1)) / k,
        y1,
        z1,
        open + (i ? 'x' : '') + (i < k - 1 ? 'X' : ''),
      );
  };
  const both = (f) => (f(1), f(-1));
  // a floor between y0 and y1 with holes where the moving stairs go through: as far as somebody on them needs room for the head
  const gap = (y0, y1, head = 2.4) => [Math.max(0, (y0 - head - C) * SLOPE), Math.min(run, (y1 - C) * SLOPE + 0.5)];
  const floor = (x0, x1, y0, y1, z0, z1, open = '', f = bar, head) => {
    const G = fine ? gap(y0, y1, head) : null,
      H = !fine ? [] : ways.filter((v) => v.a < z1 && v.b > z0).map((v) => [...G.map((d) => v.lo + v.k * d).sort((p, q) => p - q), v.a, v.b]), // prettier-ignore
      X = [x0, x1, ...H.flatMap((h) => [h[0], h[1]]).filter((x) => x > x0 && x < x1)].sort((p, q) => p - q);
    for (let i = 1; i < X.length; i++) {
      if (X[i] - X[i - 1] < 0.01) continue;
      const m = (X[i] + X[i - 1]) / 2;
      let z = z0;
      for (const h of H.filter((h) => m > h[0] && m < h[1]).sort((p, q) => p[2] - q[2])) (h[2] > z && f(X[i - 1], X[i], y0, y1, z, h[2], open), (z = h[3])); // prettier-ignore
      if (z < z1) f(X[i - 1], X[i], y0, y1, z, z1, open);
    }
  };
  // what one stands on and bumps into, in shorter pieces where the line bends
  const solid = (x0, x1, y0, y1, z0, z1) => {
      const k = o.bend ? Math.max(1, Math.ceil(Math.abs(x1 - x0) / 10)) : 1,
        at = (i) => x0 + ((x1 - x0) * i) / k;
      for (let i = 0; i < k; i++) S.stop(at(i), y0, z0, at(i + 1), y1, z1);
    },
    shaft = (x, r = 0.4) => fine && ways.some((v) => (x + r - v.lo) * v.k > 0 && (v.hi - x + r) * v.k > 0);
  // the stairs: [side to the right, x where they begin, direction, z of their near side, x of the bridge]
  const stairs = (o.st || []).map(([side, , out, x0, dir]) => ({ k: -side, x0, dir, z: w + out }));
  // the parts of a wall at side k between the doors that lead out to them
  // and to the lifts; the far version has no holes for those, as it shows no bridge from within
  const doors = (k) =>
    [...stairs.filter((s) => s.k === k).map((s) => [s.x0 - 1.15, s.x0 + 1.15]), ...(fine ? (o.lf || []).filter((q) => -q[0] === k).map((q) => [q[1] - 0.95, q[1] + 0.95]) : [])].sort((a, b) => a[0] - b[0]); // prettier-ignore
  const between = (k, f) => {
    let x = -lc;
    for (const [a, b] of doors(k)) (a > x && f(x, a), (x = Math.max(x, b)));
    if (x < lc) f(x, lc);
  };

  // ---- the concourse ----
  const deep = Math.max(0.45, Math.min(1.5, C - 5.7));
  S.ink(K.concrete, SOFFIT);
  bar(-lc, lc, C - 0.5, C - 0.02, -w, w, 'Y');
  S.ink(K.concrete, STONE);
  bar(-lc, lc, C - 0.5 - deep, C - 0.5, -2.5, 2.5, 'Y');
  if (fine) {
    for (let i = 0; i <= n; i += 2) {
      const x = -l + i * bay;
      if (Math.abs(x) > lc - 0.4) continue;
      // brackets that taper towards the pavements
      both((k) => {
        const a = [C - 0.5 - deep, 2.5 * k], b = [C - 0.72, (w - 0.2) * k], c = [C - 0.5, (w - 0.2) * k], d = [C - 0.5, 2.5 * k]; // prettier-ignore
        for (const e of [-0.42, 0.42]) S.face([a, b, c, d].map(([y, z]) => [x + e, y, z]));
        S.face([[x - 0.42, a[0], a[1]], [x + 0.42, a[0], a[1]], [x + 0.42, b[0], b[1]], [x - 0.42, b[0], b[1]]]); // prettier-ignore
      });
      if (i % 4 === 2)
        both((k) => {
          S.ink(K.lamp, 0xf2f5ff, { light: 0.7 }).box(
            x + 1.2,
            C - 0.58,
            k * w * 0.62 - 0.09,
            x + 2.6,
            C - 0.5,
            k * w * 0.62 + 0.09,
            'Y',
          );
          S.shine(x + 1.9, C - 0.9, k * w * 0.62, 1);
          S.ink(K.concrete, STONE);
        });
    }
    S.ink(K.paving, FLOOR, { light: 0.5 });
    bar(-lc, lc, C - 0.02, C, -w + 0.1, w - 0.1, 'yxXzZ');
    solid(-lc, lc, C - 0.6, C, -w, w);
  }
  // walls: breast-high, with a stripe in the colour of the line
  const parapet = (x0, x1, y, z, k, h = 1.12) => {
    S.ink(L.heavy ? K.concrete : K.plaster, L.wall, { light: 0.12 });
    bar(x0, x1, y - 0.62, y + h, z - 0.08, z + 0.08, 'y');
    S.ink(EVEN, band, { light: 0.1 });
    bar(x0, x1, y + 0.1, y + 0.42, z + k * 0.085, z + k * 0.1, k > 0 ? 'zxXyY' : 'ZxXyY');
  };
  both((k) =>
    between(k, (a, b) => {
      parapet(a, b, C, k * w, k);
      if (fine) solid(a, b, C - 0.6, C + 1.12, k * w - 0.1, k * w + 0.1);
    }),
  );
  both((k) => {
    S.ink(L.heavy ? K.concrete : K.plaster, L.wall, { light: 0.12 });
    S.box(k * lc - 0.08, C - 0.62, -w, k * lc + 0.08, C + 1.12, w);
    S.ink(EVEN, band, { light: 0.1 }).box(k * (lc + 0.09), C + 0.1, -w, k * (lc + 0.1), C + 0.42, w, 'yYzZ');
    if (fine) S.stop(k * lc - 0.1, C - 0.6, -w, k * lc + 0.1, C + 1.12, w);
  });
  // what closes the storey between there and its ceiling
  const screen = (a, b, z, y0, y1) => {
    const q = (y0_, y1_) => {
      const m = bends ? Math.ceil((b - a) / 12) : 1;
      for (let i = 0; i < m; i++) {
        const u = a + ((b - a) * i) / m,
          v = a + ((b - a) * (i + 1)) / m;
        S.face([[u, y0_, z], [v, y0_, z], [v, y1_, z], [u, y1_, z]], [[u, y0_], [v, y0_], [v, y1_], [u, y1_]]); // prettier-ignore
      }
    };
    if (!fine) {
      S.ink(K.dark, 0x202428, { seed: 5 });
      return q(y0, y1);
    }
    if (L.side === 'slats') (S.ink(K.slats, 0xcfd4d1, { light: 0.25 }), q(y0 + 1.35, y1));
    else if (L.side === 'mesh') (S.ink(K.mesh, 0xeff1ee, { light: 0.25, more: 9 }), q(y0 + 0.9, y1));
    else (S.ink(K.pane, GLASS, { more: 36 }), q(y0, y0 + 1.7), S.ink(K.slats, 0x9aa2a5, { light: 0.25 }), q(y0 + 1.7, y1));
  };
  both((k) => between(k, (a, b) => screen(a, b, k * (w - 0.02), C + 1.12, CEIL)));
  if (!fine) {
    S.ink(K.dark, 0x202428, { seed: 5 });
    both((k) => S.face([[k * lc, C + 1.12, -w], [k * lc, C + 1.12, w], [k * lc, CEIL, w], [k * lc, CEIL, -w]], [[-w, 0], [w, 0], [w, 2.6], [-w, 2.6]])); // prettier-ignore
  }
  // the ceiling, with rows of tubes
  S.ink(EVEN, L.soffit, { light: 0.55 });
  floor(-lc, lc, CEIL, CEIL + 0.35, -w, w);
  if (fine) floor(-lc, lc, CEIL, CEIL + 0.35, -w, w, '', solid); // for the camera of whoever stands on a moving stair
  if (fine)
    for (let i = 0; i < n; i++) {
      const x = -l + (i + 0.5) * bay;
      if (Math.abs(x) > lc - 1.4) continue;
      S.ink(K.lamp, 0xfff6e6, { light: 0.62 });
      for (const z of [-0.78, -0.42, 0.42, 0.78])
        // none where the moving stairs go through
        if (
          !ways.some(
            (v) => z * w > v.a - 0.2 && z * w < v.b + 0.2 && (x + 1.2 - v.lo) * v.k > 0 && (v.hi - x + 1.2 * v.k) * v.k > 0,
          )
        )
          S.box(x - 1.1, CEIL - 0.06, z * w - 0.07, x + 1.1, CEIL + 0.01, z * w + 0.07, 'Y');
      if (i % 5 === 2) both((k) => S.shine(x, CEIL - 0.4, k * w * 0.6, 1));
    }
  // posts from the concourse up to the platforms, and a closed storey for the machines where the line runs very high
  const thick = L.heavy ? 0.42 : 0.24;
  if (fine)
    for (let i = 0; i <= n; i += 2) {
      const x = -l + i * bay;
      if (
        Math.abs(x) > lc - 0.5 ||
        doors(1)
          .concat(doors(-1))
          .some(([a, b]) => x > a - 0.5 && x < b + 0.5)
      )
        continue;
      S.ink(K.concrete, 0xc4c0b5, { light: 0.3 });
      both((k) => S.box(x - thick, C, k * (w - 0.75) - thick, x + thick, P - 0.4, k * (w - 0.75) + thick, 'yY').stop(x - thick, C, k * (w - 0.75) - thick, x + thick, C + 3, k * (w - 0.75) + thick)); // prettier-ignore
    }
  if (P - 0.5 > CEIL + 3) {
    // the machines are right below the platforms; under them the posts stand free, tied by beams
    const y1 = P - 1.25,
      y0 = Math.max(CEIL + 0.6, y1 - 3),
      open = y0 - CEIL > 1.5;
    both((k) => {
      S.ink(K.slats, L.heavy ? 0xb1b2ab : 0xc3c9c8);
      bar(-lc + 1.5, lc - 1.5, y0 + 0.35, y1, k * (w - 0.8), k * (w - 0.82), 'yYxX');
      S.box(k * (lc - 1.5), y0 + 0.35, -w + 0.8, k * (lc - 1.52), y1, w - 0.8, 'yYzZ');
      S.ink(K.plaster, L.wall);
      bar(-lc + 1.2, lc - 1.2, y1 - 0.1, y1 + 0.3, k * (w - 1), k * (w - 0.5));
      S.ink(EVEN, L.steel);
      bar(-lc - 0.5, lc + 0.5, CEIL - 0.12, CEIL + 0.42, k * (w + 0.5), k * (w + 0.56));
      S.box(k * (lc + 0.5), CEIL - 0.12, -w - 0.5, k * (lc + 0.56), CEIL + 0.42, w + 0.5);
    });
    S.ink(K.concrete, STONE);
    floor(-lc + 1.2, lc - 1.2, y0, y0 + 0.35, -w + 0.5, w - 0.5);
    // the roof over the concourse, a step wider than its walls
    S.ink(K.concrete, 0xb9bbb8);
    floor(-lc - 0.5, lc + 0.5, CEIL + 0.3, CEIL + 0.36, -w - 0.5, w + 0.5, 'xXzZ');
    if (open)
      for (let i = 0; i <= n; i += fine ? 2 : 4) {
        const x = -l + i * bay;
        if (Math.abs(x) > lc - 1.4) continue;
        S.ink(K.concrete, STONE);
        if (!fine) both((k) => S.box(x - 0.3, CEIL, k * (w - 0.8) - 0.3, x + 0.3, y0, k * (w - 0.8) + 0.3, 'yY'));
        else if (!shaft(x)) S.box(x - 0.28, y0 - 0.7, -w + 0.7, x + 0.28, y0, w - 0.7, 'YzZ');
      }
  }

  // ---- the platforms ----
  for (const [z0, z1] of plat) {
    S.ink(K.concrete, STONE);
    floor(-l, l, P - 0.5, P, z0, z1, 'Y', bar, 3.4);
    S.ink(K.paving, 0xcdbb98, { light: 0.4 });
    floor(-l, l, P - 0.02, P, z0, z1, 'yxXzZ', bar, 3.88);
    if (!fine) continue;
    floor(-l, l, P - 0.5, P, z0, z1, '', solid, 3.4);
    // beams below it, from the deck of the tracks
    for (let i = 0; i <= n; i += 2)
      if (!shaft(-l + i * bay))
        S.ink(K.concrete, STONE).box(-l + i * bay - 0.3, P - 1.25, z0 + 0.3, -l + i * bay + 0.3, P - 0.5, z1 - 0.1, 'Y');
    for (const e of island ? [z0, z1] : [z0 > 0 ? z0 : z1]) {
      const f = island ? (e === z0 ? 1 : -1) : Math.sign(e); // towards the platform
      S.ink(K.concrete, 0xe0b020, { light: 0.4 });
      bar(-l, l, P, P + 0.012, e + f * 0.55, e + f * 0.85, 'yxX');
      // a breast-high barrier along the edge, open where the doors of the trains are
      const gaps = [-l + 0.6, ...gates(o).flatMap(([a, b]) => [a, b]), l - 0.6]; // from where to where it is shut, by turns
      for (let i = 0; i < gaps.length; i += 2) {
        const [a, b] = [gaps[i], gaps[i + 1]];
        if (b - a < 0.4) continue;
        S.ink(K.steel, 0xd4d8d8, { light: 0.4 });
        const m = Math.max(1, Math.round((b - a) / 4));
        for (let j = 0; j <= m; j++) {
          const x = a + 0.12 + ((b - a - 0.24) * j) / m;
          S.box(x - 0.12, P, e + f * 0.08, x + 0.12, P + 1.38, e + f * 0.26, 'y');
        }
        S.box(a + 0.2, P + 1.26, e + f * 0.12, b - 0.2, P + 1.36, e + f * 0.22, 'xX');
        S.ink(K.pane, GLASS, { more: 26 }).face([[a, P + 0.06, e + f * 0.17], [b, P + 0.06, e + f * 0.17], [b, P + 1.26, e + f * 0.17], [a, P + 1.26, e + f * 0.17]]); // prettier-ignore
      }
      solid(-l, l, P, P + 2.6, e, e + f * 0.3); // higher than it looks: nobody climbs over onto the rails
    }
  }
  // outside: a wind screen, at an island station beside the tracks
  both((k) => {
    parapet(-l, l, P, k * w, k, 1.25);
    if (fine) solid(-l, l, P - 0.6, P + 1.25, k * w - 0.1, k * w + 0.1);
  });
  if (island) {
    S.ink(K.concrete, STONE);
    both((k) => bar(-l, l, P - 0.62, P - 0.3, k * (w - 2.4), k * w));
  }
  if (fine) {
    // seats, name boards, the ways down to the concourse
    for (const [z0, z1] of plat) {
      const back = island ? 0 : z0 > 0 ? z1 - 0.6 : z0 + 0.6,
        f = z0 > 0 ? -1 : 1;
      for (let i = 1; i < n; i += 3) {
        const x = -l + (i + 0.5) * bay;
        if (shaft(x, 2.6)) continue;
        S.ink(K.paint, 0x8b9799, { light: 0.4 }).box(x - 1.3, P + 0.4, back - 0.22, x + 1.3, P + 0.46, back + 0.22);
        S.ink(K.gear, 0x596064).box(x - 1.05, P, back - 0.05, x - 0.95, P + 0.4, back + 0.05).box(x + 0.95, P, back - 0.05, x + 1.05, P + 0.4, back + 0.05); // prettier-ignore
      }
      for (const q of [-0.8, -0.56, -0.27, 0, 0.27, 0.56, 0.8]) sign(S, uv, q * l, P + 2.5, island ? 0 : (z0 + z1) / 2, 3.1);
    }
    for (const v of ways) moving(S, v, { P, C, CEIL, run, d0: gap(P - 0.5, P, 3.4)[0], d1: gap(CEIL, CEIL + 0.35)[0], L });
    inside(S, { lc, w, C, band, doors });
  }

  // ---- the roof ----
  const W = w + L.over,
    E = P + L.eave,
    lr = l + 1.2,
    seg = fine ? (L.heavy ? 6 : 16) : L.heavy ? 4 : 8,
    zs = [];
  for (let i = 0; i <= seg; i++) {
    const q = -1 + (2 * i) / seg;
    zs.push(
      L.heavy && seg === 6
        ? [-1, -0.57, -0.14, 0, 0.14, 0.57, 1][i]
        : L.heavy
          ? [-1, -0.14, 0, 0.14, 1][i]
          : Math.sign(q) * Math.abs(q) ** 0.8,
    );
  }
  const arc = zs.map((q) => [q * W, E + L.rise * L.form(Math.abs(q))]),
    pieces = bends || fine ? Math.ceil(lr / 12) * 2 : 1;
  let along = 0;
  for (let i = 1; i < arc.length; i++) {
    const [z0, y0] = arc[i - 1],
      [z1, y1] = arc[i],
      d = Math.hypot(z1 - z0, y1 - y0);
    for (let j = 0; j < pieces; j++) {
      const x0 = -lr + (2 * lr * j) / pieces,
        x1 = -lr + (2 * lr * (j + 1)) / pieces,
        m = (y1 - y0) / d,
        c = (z1 - z0) / d,
        at = (x, z, y, u) => [x, y + u * c, z - u * m],
        glass = L.light && (i === 5 || i === arc.length - 5) && fine;
      S.ink(K.sheet, glass ? 0xf2f6f6 : L.roof, { seed: 255 });
      S.face([at(x0, z1, y1, 0.14), at(x1, z1, y1, 0.14), at(x1, z0, y0, 0.14), at(x0, z0, y0, 0.14)], [[x0, along + d], [x1, along + d], [x1, along], [x0, along]]); // prettier-ignore
      S.ink(EVEN, glass ? 0xffffff : L.soffit, { light: glass ? 0.7 : 0.42 });
      S.face([at(x0, z0, y0, 0), at(x1, z0, y0, 0), at(x1, z1, y1, 0), at(x0, z1, y1, 0)]);
    }
    along += d;
  }
  // its edges
  const rim = L.rim ?? (L.heavy ? 0.7 : 0.26);
  both((k) => {
    S.ink(L.heavy ? K.concrete : K.plaster, L.heavy ? L.wall : L.rim ? band : L.steel);
    bar(-lr, lr, E - rim * 0.6, E + rim * 0.4, k * W, k * (W + 0.14));
    for (let i = 1; i < arc.length; i++) {
      const [z0, y0] = arc[i - 1],
        [z1, y1] = arc[i];
      S.ink(EVEN, L.rim ? band : L.steel).face([[k * lr, y0 - 0.12, z0], [k * lr, y1 - 0.12, z1], [k * lr, y1 + 0.2, z1], [k * lr, y0 + 0.2, z0]]); // prettier-ignore
    }
  });
  if (L.ridge) {
    const y = E + L.rise;
    S.ink(K.slats, 0xb9c0bd);
    both((k) => bar(-lr + 3, lr - 3, y, y + 0.6, k * L.ridge, k * (L.ridge + 0.03), 'yYxX'));
    S.ink(K.sheet, L.roof, { seed: 255 });
    both((k) => S.face([[-lr + 2, y + 0.55, k * (L.ridge + 0.7)], [lr - 2, y + 0.55, k * (L.ridge + 0.7)], [lr - 2, y + 1, 0], [-lr + 2, y + 1, 0]], [[-lr, 0], [lr, 0], [lr, 2.4], [-lr, 2.4]])); // prettier-ignore
  }
  if (L.heavy) (S.ink(K.concrete, L.wall), bar(-lr, lr, E + L.rise + 0.05, E + L.rise + 0.4, -W * 0.14, W * 0.14));
  if (fine) {
    // frames: a post at each side, a rib that follows the roof
    for (let i = 0; i <= n; i += L.heavy ? 2 : 1) {
      const x = -l + i * bay,
        r = L.heavy ? 0.36 : 0.11;
      S.ink(L.heavy ? K.concrete : EVEN, L.heavy ? L.wall : L.steel, { light: 0.25 });
      both((k) => {
        const z = k * (w - 0.35 - r * 0.4);
        S.box(x - r, P, z - r, x + r, E + L.rise * L.form((w - 0.35) / W) - 0.05, z + r, 'yY');
        S.stop(x - r, P, z - r, x + r, P + 3, z + r);
      });
      for (let j = 1; j < arc.length; j++) {
        const [z0, y0] = arc[j - 1],
          [z1, y1] = arc[j],
          h = L.heavy ? 0.6 : 0.24;
        for (const e of [-r * 0.8, r * 0.8]) S.face([[x + e, y0 - h, z0], [x + e, y1 - h, z1], [x + e, y1, z1], [x + e, y0, z0]]); // prettier-ignore
        S.face([[x - r * 0.8, y0 - h, z0], [x + r * 0.8, y0 - h, z0], [x + r * 0.8, y1 - h, z1], [x - r * 0.8, y1 - h, z1]]); // prettier-ignore
      }
    }
    // tubes of light over both platforms
    for (let i = 0; i < n; i++) {
      const x = -l + (i + 0.5) * bay;
      S.ink(K.lamp, 0xfff9ee, { light: 0.62 });
      for (const z of island ? [0] : [-(in_ + w) / 2, (in_ + w) / 2]) {
        const y = P + 3.15;
        S.box(x - 1.2, y, z - 0.07, x + 1.2, y + 0.07, z + 0.07);
        if (i % 5 === 2) S.shine(x, y - 0.3, z, 1);
      }
      for (const z of island ? [0] : [-(in_ + w) / 2, (in_ + w) / 2])
        S.ink(K.gear, 0xaab0b1).box(x - bay / 2, P + 3.22, z - 0.05, x + bay / 2, P + 3.3, z + 0.05, 'xX');
    }
  }

  // ---- names ----
  if (uv) {
    const name = (x, y, z, turn, wide) => S.put(x, y, z, turn, () => plateOf(S, uv, wide));
    both((k) => {
      for (const x of l > 60 ? [-lc * 0.3, lc * 0.3] : [0]) name(x, C + 0.6, k * (w + 0.16), k > 0 ? 0 : Math.PI, 6.4);
      name(k * (lc + 0.18), C + 0.6, 0, (k * Math.PI) / 2, 6.4);
    });
  }

  // ---- down to the street ----
  for (const s of stairs) flight(S, s, { C, w, L, band, fine, uv });
  for (const [side, x, out] of o.lf || []) lift(S, { k: -side, x, z: w + out, C, w, L, fine });
  S.m = null;
  return S;
}
function plateOf(S, uv, w, back = -0.06, f = 1) {
  const h = w / uv[4];
  S.ink(K.gear, 0x39434a).box(-w / 2 - 0.08, -h / 2 - 0.08, back, w / 2 + 0.08, h / 2 + 0.08, 0.02 * f);
  S.ink(K.text, 0xffffff, { more: 1 });
  S.face([[-w / 2, -h / 2, 0.03 * f], [w / 2, -h / 2, 0.03 * f], [w / 2, h / 2, 0.03 * f], [-w / 2, h / 2, 0.03 * f]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
}
// a name board that hangs across the platform, read from both ends
function sign(S, uv, x, y, z, w) {
  if (!uv) return;
  S.put(x, y, z, Math.PI / 2, () => plateOf(S, uv, w, 0)).put(x, y, z, -Math.PI / 2, () => plateOf(S, uv, w, 0));
  S.ink(K.gear, 0x8b9394);
  for (const e of [-1, 1])
    S.box(x - 0.02, y + 0.35, z + e * (w / 2 - 0.2) - 0.02, x + 0.02, y + 0.85, z + e * (w / 2 - 0.2) + 0.02, 'yY');
}
// a pair of moving stairs from the concourse to a platform: a dark comb of steps between sides of steel and glass, in a shaft with walls; round the
// opening above a railing of glass. d0: where that opening begins, in metres along from the foot; d1: where the ceiling of the concourse ends
function moving(S, { k, a, b, lo }, { P, C, CEIL, run, d0, d1, L }) {
  const X = (d) => lo + k * d,
    y = (d) => C + ((P - 0.02 - C) * d) / run,
    slope = (z, u, v) => [[X(run), y(run) + u, z], [X(0), C + u, z], [X(0), C + v, z], [X(run), y(run) + v, z]]; // prettier-ignore
  S.ink(EVEN, 0xb9bdbc, { light: 0.4 }).face([[X(run), P - 0.5, a], [X(0), C - 0.02, a], [X(0), C - 0.02, b], [X(run), P - 0.5, b]]); // prettier-ignore
  for (const z of [a, b, (a + b) / 2]) {
    S.ink(K.steel, 0xc3c8c8, { light: 0.4 }).face(slope(z, -0.5, 0.25));
    S.ink(K.pane, GLASS, { more: 26 }).face(slope(z, 0.25, 0.95));
    S.ink(K.gear, 0x1c1f20).rod([X(run), y(run) + 0.97, z], [X(0), C + 0.97, z], 0.05, { n: 5 });
  }
  const long = Math.hypot(run, P - C); // metres, for the steps (steps.js): up between a and the middle, down beside it
  S.ink(K.comb, 0x5a6064, { light: 0.4 });
  const q = [[X(0), C + 0.02, a], [X(run), y(run), a], [X(run), y(run), b], [X(0), C + 0.02, b]]; // prettier-ignore
  S.face(k > 0 ? [...q].reverse() : q, k > 0 ? [[0, 0], [0, long], [2, long], [2, 0]].map(([u, v]) => [2 - u, v]) : [[0, 0], [0, long], [2, long], [2, 0]]); // prettier-ignore
  S.deck(q);
  // one does not fall off at the sides
  const many = Math.ceil(run / 1.6);
  for (let i = 0; i < many; i++) {
    const u = (run * i) / many,
      v = (run * (i + 1)) / many;
    for (const z of [a, b]) S.stop(X(u), y(u) - 0.5, z - 0.04, X(v), y(v) + 1.05, z + 0.04);
  }
  // the walls of the shaft between the ceiling of the concourse and the platform
  if (P - 0.5 > CEIL + 0.4) {
    S.ink(EVEN, L.soffit, { light: 0.5 });
    for (const [z, h] of [[a - 0.05, -1], [b + 0.05, 1]]) // prettier-ignore
      for (const g of [0, h * 0.02]) S.face((g ? h > 0 : h < 0) === k > 0 ? [[X(d1), CEIL, z + g], [X(run), CEIL, z + g], [X(run), P - 0.5, z + g], [X(d1), P - 0.5, z + g]] : [[X(run), CEIL, z + g], [X(d1), CEIL, z + g], [X(d1), P - 0.5, z + g], [X(run), P - 0.5, z + g]]); // prettier-ignore
  }
  // round the opening in the platform
  S.ink(K.pane, GLASS, { more: 30 });
  for (const z of [a, b])
    S.face([
      [X(d0), P, z],
      [X(run), P, z],
      [X(run), P + 1.05, z],
      [X(d0), P + 1.05, z],
    ]);
  S.face([
    [X(d0), P, a],
    [X(d0), P, b],
    [X(d0), P + 1.05, b],
    [X(d0), P + 1.05, a],
  ]);
  S.ink(K.steel, 0xb9bec0, { light: 0.4 });
  for (const z of [a, b])
    S.box(X(d0), P + 1.02, z - 0.03, X(run), P + 1.1, z + 0.03).stop(X(d0), P, z - 0.05, X(run), P + 1.1, z + 0.05);
  S.box(X(d0) - 0.03, P + 1.02, a, X(d0) + 0.03, P + 1.1, b).stop(X(d0) - 0.05, P, a, X(d0) + 0.05, P + 1.1, b);
}
// what stands on the concourse: gates, the ticket office between them, machines and small shops along the walls
function inside(S, { lc, w, C, band, doors }) {
  // the place nearest to x along the wall where something of half that length stands in nobody's way who comes in from the stairs
  const clear = (x, half, side, k, beside = null) => {
    const free = (m) =>
        (beside === null || Math.abs(m - beside) > half + 2.5) &&
        doors(side).every(([a, b]) => m + half < a - 0.6 || m - half > b + 0.6),
      inner = 0.6 + half,
      outer = lc - 0.4 - half;
    for (let d = 0; d < lc; d += 0.25)
      for (const m of [x - k * d, x + k * d]) if (k * m > inner && k * m < outer && free(m)) return m;
    return null;
  };
  both_((k) => {
    const x = k * lc * 0.42;
    S.ink(K.steel, 0xc6cbcc, { light: 0.5 });
    for (let z = -w + 2.6; z < w - 2.4; z += 1.2) if (Math.abs(z) > 2.6) S.box(x - 0.8, C, z - 0.13, x + 0.8, C + 1.02, z + 0.13, 'y').stop(x - 0.8, C, z - 0.13, x + 0.8, C + 1.02, z + 0.13); // prettier-ignore
    S.ink(EVEN, 0xe9ebe7, { light: 0.55 }).box(x - 2.2, C, -2.2, x + 2.2, C + 1.05, 2.2, 'y').box(x - 2.2, C + 2.35, -2.2, x + 2.2, C + 3.7, 2.2, 'yY'); // prettier-ignore
    S.ink(EVEN, band, { light: 0.55 }).box(x - 2.24, C + 2.35, -2.24, x + 2.24, C + 2.75, 2.24, 'yY');
    S.ink(K.dark, 0x202428, { seed: 9 }).box(x - 2.1, C + 1.05, -2.1, x + 2.1, C + 2.35, 2.1, 'yY');
    S.stop(x - 2.2, C, -2.2, x + 2.2, C + 3.6, 2.2);
    for (const [i, z] of [-w + 0.75, w - 0.75].entries()) {
      // machines
      const by = clear(k * lc * 0.66, 2.2, i ? 1 : -1, k);
      for (let j = 0; j < 4 && by !== null; j++) {
        const m = by + (j - 1.5) * 1.1;
        S.ink(K.paint, 0x5d6c74, { light: 0.55 }).box(m - 0.42, C, z - 0.35, m + 0.42, C + 1.85, z + 0.35, 'y');
        S.ink(K.lamp, 0x9fd0e8, { light: 0.3 }).box(
          m - 0.26,
          C + 1.1,
          z - (i ? 0.36 : -0.36),
          m + 0.26,
          C + 1.5,
          z - (i ? 0.37 : -0.37),
        );
      }
      if (by !== null) S.stop(by - 2.2, C, z - 0.4, by + 2.2, C + 1.85, z + 0.4);
      // a shop with its awning
      const m = clear(k * lc * 0.17, 2.4, i ? 1 : -1, k, by),
        colour = [0xb7452f, 0x3f7f5a, 0xc98a2b, 0x3c6a94][(k > 0 ? 2 : 0) + i],
        f = i ? -1 : 1;
      if (m === null) continue;
      S.ink(K.paint, 0xf0ece0, { light: 0.6 }).box(m - 2.3, C, z - 0.35, m + 2.3, C + 1, z + 0.35 + f * 0.9, 'y');
      S.ink(K.paint, colour, { light: 0.65 }).box(m - 2.4, C + 2.3, z - 0.4, m + 2.4, C + 2.8, z + 0.4 + f * 1);
      S.stop(m - 2.3, C, z - 0.35, m + 2.3, C + 2.6, z + 0.35 + f * 0.9);
    }
  });
}
const both_ = (f) => (f(1), f(-1));
// a stair from a bridge beside the hall down to the pavement, roofed, landings on the way
function flight(S, { k, x0, dir, z }, { C, w, L, band, fine, uv }) {
  const wide = STAIR,
    zm = z + wide / 2,
    many = Math.ceil(C / 3.4), // flights
    rest = (C * RUN + 2.2 - C * 1.757) / many, // length of a landing
    X = (d) => x0 + dir * d,
    P = [[1, C]]; // corners of the way down
  for (let i = 0; i < many; i++) {
    const [d, y] = P[P.length - 1],
      y1 = C - (C * (i + 1)) / many;
    P.push([d + (y - y1) * 1.757, y1]);
    if (i < many - 1) P.push([d + (y - y1) * 1.757 + rest, y1]);
  }
  // measured outwards from the line on side k
  const B = (a, y0, z0, b, y1, z1, open) => S.box(a, y0, k * z0, b, y1, k * z1, open),
    q = (d, y, v) => [X(d), y, k * v];
  // the bridge out to it
  S.ink(K.concrete, STONE);
  B(x0 - 1.15, C - 0.45, w - 0.1, x0 + 1.15, C, z + wide);
  if (fine) {
    S.stop(x0 - 1.15, C - 0.45, k * (w - 0.1), x0 + 1.15, C, k * (z + wide));
    // a beam under it
    B(x0 - 0.35, C - 1, w - 0.4, x0 + 0.35, C - 0.45, z + wide - 0.2);
    S.ink(K.plaster, L.wall, { light: 0.15 });
    B(X(-1.1) - 0.06, C, w, X(-1.1) + 0.06, C + 1.12, z + wide);
    S.stop(X(-1.1) - 0.08, C, k * w, X(-1.1) + 0.08, C + 1.12, k * (z + wide));
    if (z - w > 0.4)
      (B(X(1.1) - 0.06, C, w, X(1.1) + 0.06, C + 1.12, z), S.stop(X(1.1) - 0.08, C, k * w, X(1.1) + 0.08, C + 1.12, k * z));
    B(x0 - 1.15, C, z + wide - 0.06, x0 + 1.15, C + 1.12, z + wide + 0.06);
    S.stop(x0 - 1.15, C, k * (z + wide - 0.08), x0 + 1.15, C + 1.12, k * (z + wide + 0.08));
  }
  for (let i = 1; i < P.length; i++) {
    const [d0, y0] = P[i - 1],
      [d1, y1] = P[i],
      sloped = y0 - y1 > 0.05;
    // the carrying slab and its cheeks
    S.ink(K.concrete, STONE);
    S.face([q(d0, y0 - 0.42, z), q(d1, y1 - 0.42, z), q(d1, y1 - 0.42, z + wide), q(d0, y0 - 0.42, z + wide)]);
    for (const v of [z, z + wide]) {
      S.ink(L.heavy ? K.concrete : K.plaster, L.wall);
      S.face([q(d0, y0 - 0.45, v), q(d1, y1 - 0.45, v), q(d1, y1 + 0.16, v), q(d0, y0 + 0.16, v)]);
      if (!fine) continue;
      // railing: two bars and what stands between
      S.ink(K.mesh, 0xc3c8c6, { more: 13 }).face([
        q(d0, y0 + 0.16, v),
        q(d1, y1 + 0.16, v),
        q(d1, y1 + 1.02, v),
        q(d0, y0 + 1.02, v),
      ]);
      S.ink(K.steel, 0xc3c8c8).rod(q(d0, y0 + 1.05, v), q(d1, y1 + 1.05, v), 0.035, { n: 5 });
    }
    if (fine && sloped) {
      const steps = Math.round((y0 - y1) / 0.165);
      for (let j = 0; j < steps; j++) {
        const a = d0 + ((d1 - d0) * j) / steps,
          b = d0 + ((d1 - d0) * (j + 1)) / steps,
          h = y0 - ((y0 - y1) * j) / steps,
          g = y0 - ((y0 - y1) * (j + 1)) / steps;
        S.ink(K.concrete, 0xa39e93, { light: 0.2 }).face([q(a, h, z), q(a, h, z + wide), q(a, g, z + wide), q(a, g, z)]);
        S.ink(K.concrete, 0xbdb8ac, { light: 0.2 }).face([q(a, g, z), q(a, g, z + wide), q(b, g, z + wide), q(b, g, z)]);
      }
    } else S.ink(K.paving, FLOOR, { light: 0.2 }).face([q(d0, y0, z), q(d1, y1, z), q(d1, y1, z + wide), q(d0, y0, z + wide)]);
    if (fine) {
      S.deck([q(d0, y0, z), q(d1, y1, z), q(d1, y1, z + wide), q(d0, y0, z + wide)]);
      // rails keep one on it: short walls that follow the slope
      const m = Math.max(1, Math.ceil((d1 - d0) / 1.5));
      for (let j = 0; j < m; j++) {
        const a = d0 + ((d1 - d0) * j) / m,
          b = d0 + ((d1 - d0) * (j + 1)) / m,
          h = y0 - ((y0 - y1) * (j + 0.5)) / m;
        for (const v of [z, z + wide]) S.stop(X(a), h - 0.5, k * (v - 0.05), X(b), h + 1.05, k * (v + 0.05));
      }
    }
    // the roof over it, a little steeper at the eaves, on thin posts; over the bridge it lies level, or it would hang too low at the last steps
    const T = 2.55,
      roofs = [[d0, y0, d1, y1]];
    if (i === 1) roofs.push([d0 - 1.9, y0, d0, y0]);
    for (const [a0, h0, a1, h1] of roofs)
      for (const e of [-1, 1]) {
        const a = zm,
          b = zm + e * (wide / 2 + 0.35);
        S.ink(K.sheet, L.roof, { seed: 255 });
        S.face([q(a0, h0 + T + 0.28, a), q(a1, h1 + T + 0.28, a), q(a1, h1 + T, b), q(a0, h0 + T, b)], [[a0, 0], [a1, 0], [a1, 1.4], [a0, 1.4]]); // prettier-ignore
        S.ink(EVEN, L.rim ? band : L.steel);
        S.face([q(a0, h0 + T - 0.14, b), q(a1, h1 + T - 0.14, b), q(a1, h1 + T + 0.04, b), q(a0, h0 + T + 0.04, b)]);
      }
    if (fine) {
      S.ink(EVEN, L.steel);
      const m = Math.max(1, Math.round((d1 - d0) / 3));
      for (let j = 0; j < m; j++) {
        const d = d0 + ((d1 - d0) * (j + 0.5)) / m,
          y = y0 + ((y1 - y0) * (j + 0.5)) / m;
        for (const v of [z, z + wide]) B(X(d) - 0.05, y, v - 0.05, X(d) + 0.05, y + T, v + 0.05, 'yY');
      }
      // the roof is there for the eye too: without it the camera, a little above whoever climbs, sees nothing but the sheets from outside
      for (const [a0, h0, a1, h1] of roofs) {
        const many = Math.ceil((a1 - a0) / 0.8),
          h = (j) => h0 + ((h1 - h0) * j) / many + T;
        for (let j = 0; j < many; j++)
          S.stop(X(a0 + ((a1 - a0) * j) / many), h(j + 1), k * (z - 0.3), X(a0 + ((a1 - a0) * (j + 1)) / many), h(j) + 0.2, k * (z + wide + 0.3)); // prettier-ignore
      }
      if (sloped) {
        const d = (d0 + d1) / 2,
          y = (y0 + y1) / 2 + T;
        S.ink(K.lamp, 0xfff6e6, { light: 0.62 }).box(X(d) - 0.6, y - 0.02, k * zm - 0.06, X(d) + 0.6, y + 0.05, k * zm + 0.06);
        if (i === 1 || i === P.length - 1) S.shine(X(d), y - 0.3, k * zm, 1);
      }
    }
    // a pier below each landing that has pavement under it
    if (!sloped && y0 < 5.2 && y0 > 1) {
      const d = (d0 + d1) / 2;
      S.ink(K.concrete, STONE);
      B(X(d) - 0.3, 0, zm - 0.3, X(d) + 0.3, y0 - 0.42, zm + 0.3, 'yY');
      if (fine) S.stop(X(d) - 0.3, 0, k * zm - 0.3, X(d) + 0.3, y0 - 0.42, k * zm + 0.3);
    }
  }
  if (fine && uv) {
    // the name over the lowest step, for whoever comes along the pavement
    const [d] = P[P.length - 1];
    S.put(X(d) + dir * 0.12, 2.95, k * zm, dir > 0 ? Math.PI / 2 : -Math.PI / 2, () => plateOf(S, uv, 2.4));
    S.ink(EVEN, L.steel);
    for (const v of [z - 0.12, z + wide + 0.12]) (B(X(d) - 0.07, 0, v - 0.07, X(d) + 0.07, 3.3, v + 0.07), S.stop(X(d) - 0.08, 0, k * v - 0.08, X(d) + 0.08, 3, k * v + 0.08)); // prettier-ignore
  }
}
// a lift in a shaft of glass, with a bridge to the concourse
export function lift(S, { k, x, z, C, w, L, fine }) {
  const h = 1.1,
    zm = k * (z + h),
    top = C + 3.2;
  S.ink(L.heavy ? K.concrete : K.plaster, L.wall);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) S.box(x + a * h - 0.12, 0, zm + b * h - 0.12, x + a * h + 0.12, top, zm + b * h + 0.12, 'yY');
  S.box(x - h - 0.2, top, zm - h - 0.2, x + h + 0.2, top + 0.3, zm + h + 0.2);
  // beams round it, for the cabin goes through
  for (let y = C; y > 1; y -= 3.4)
    if (!fine) S.box(x - h, y - 0.25, zm - h, x + h, y, zm + h);
    else for (const e of [-h, h]) S.box(x - h, y - 0.25, zm + e - 0.08, x + h, y, zm + e + 0.08, 'xX').box(x + e - 0.08, y - 0.25, zm - h, x + e + 0.08, y, zm + h, 'zZ'); // prettier-ignore
  if (fine) {
    // glass all round, but for the way in at the bottom, on both sides along the street, and the one to the bridge
    const inner = zm - k * h;
    S.ink(K.pane, GLASS, { more: 70 }).box(x - h, 2.4, zm - h, x + h, top, zm + h, k > 0 ? 'yYz' : 'yYZ');
    S.box(x - h, 0.1, zm + k * h - 0.01, x + h, 2.4, zm + k * h + 0.01, 'yY');
    S.box(x - h, 0.1, inner - 0.01, x + h, C, inner + 0.01, 'yY').box(
      x - h,
      C + 2.3,
      inner - 0.01,
      x + h,
      top,
      inner + 0.01,
      'yY',
    );
  } else S.ink(K.dark, 0x33434a, { seed: 3 }).box(x - h, 0.1, zm - h, x + h, top, zm + h, 'yY');
  S.ink(K.concrete, STONE);
  const [a, b] = [k * (w - 0.1), k * z];
  S.box(x - 0.95, C - 0.4, a, x + 0.95, C, b);
  if (!fine) return;
  // the cabin itself moves: elevator.js
  S.stop(x - h - 0.1, 0, zm - h - 0.1, x + h + 0.1, top, zm + h + 0.1);
  S.stop(x - 0.95, C - 0.4, a, x + 0.95, C, b);
  S.ink(K.plaster, L.wall);
  for (const e of [-0.95, 0.95])
    (S.box(x + e - 0.05, C, a, x + e + 0.05, C + 1.1, b), S.stop(x + e - 0.07, C, a, x + e + 0.07, C + 1.1, b));
}
