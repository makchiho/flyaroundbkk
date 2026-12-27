// What grows where on a reef: corals on the walls of a rock, gardens on sand, heads as large as a car. Numbers only, no three.js, so that
// tools/test/animals.mjs can plant some. Each coral is [E, N, y, height of the surface, kind, size, turn, seed]; kinds: see the shader in reef.js.
import { dice } from '../../play/online/clock.js';
const { hypot, floor, round, sin, cos, PI, max, min } = Math;
const smooth = (a, b, x) => ((x = min(1, max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
export const TILE = 16;
const STEP = 1.6; // metres from one coral to the next
// On the steep sides of a rock: soft corals above all, fans, sponges, crusts of boulder coral; which of them, by what the site says
const WALLS = {
  soft: [[0.6, 7], [0.72, 5], [0.79, 8], [0.85, 3], [0.94, 0], [1, 4]],
  mixed: [[0.24, 7], [0.34, 5], [0.5, 8], [0.62, 3], [0.86, 0], [1, 4]],
}; // prettier-ignore
const PURPLE = [0.63, 0.93]; // seeds whose soft corals are pink and violet: see `pick` in the shader
function cling(i, j, site, w) {
  const out = [],
    L = WALLS[site.wall];
  for (let a = 0; a * STEP < TILE; a++)
    for (let b = 0; b * STEP < TILE; b++) {
      const E0 = i * TILE + (a + 0.5) * STEP,
        N0 = j * TILE + (b + 0.5) * STEP,
        y0 = w.rock(E0, N0);
      if (y0 === null) continue;
      const gE = (w.rock(E0 + 0.7, N0) - w.rock(E0 - 0.7, N0)) / 1.4,
        gN = (w.rock(E0, N0 + 0.7) - w.rock(E0, N0 - 0.7)) / 1.4,
        slope = hypot(gE, gN);
      if (slope < 0.45 && y0 < -24) continue; // the sand at its foot
      // as many as the wall has room for, seen from the side
      const many = Math.min(16, 2.6 * Math.sqrt(1 + slope * slope)) * site.rich;
      for (let t = 0; t < many; t++) {
        const d = (k) => dice(i * 7 + a, j * 7 + b, 200 + t * 20 + k);
        if (t + d(1) > many) break;
        const E = E0 + (d(2) - 0.5) * STEP,
          N = N0 + (d(3) - 0.5) * STEP,
          y = w.rock(E, N);
        if (y === null || y > -0.9) continue;
        const lean = Math.round(Math.min(1.3, Math.atan(slope) * 0.95) * 10),
          q = d(4),
          patch = 0.5 + 0.5 * sin(E / 7 + y / 3 + 2 * sin(N / 9)) * cos(N / 6 - y / 4),
          // level places and the head near the light: tables, staghorn, boulders, brains, carpets of cauliflower
          kind =
            slope < 0.7 && y > -11
              ? q < 0.24
                ? 0
                : q < 0.36
                  ? 1
                  : q < 0.52
                    ? 2
                    : q < 0.68
                      ? 6
                      : q < 0.84
                        ? 8
                        : 7
              : L.find(([p]) => q * (0.7 + 0.5 * patch) <= p || p === 1)[1],
          big = [1.1, 0.7, 0.9, 0.75, 0.55, 1, 0.85, 0.62, 0.42][kind] * (0.4 + 0.9 * d(6) ** 1.7),
          size = Math.min(big, -y * 0.5),
          seed =
            kind === 7 && site.wall === 'soft' && d(8) < 0.8
              ? (floor(d(9) * 13) + PURPLE[0] + (PURPLE[1] - PURPLE[0]) * d(7)) / 13.7
              : d(7),
          az = Math.atan2(-gN, -gE); // downhill is where the wall looks
        out.push([E, N, y - (kind < 2 ? 0.3 : 0.06) * size, 0, kind, size, (lean ? (az + 2 * PI) % (2 * PI) : d(5) * 2 * PI) + 8 * lean, seed % 1]); // prettier-ignore
      }
    }
  return out;
}
export const plotAt = (sites, E, N, more) => sites.find((q) => q.kind === 'garden' && hypot(q.E - E, q.N - N) < q.r + more);
// Within a garden the corals stand in patches of seven metres or so, each of one kind above all, with bare sand between them. A third wave, whose
// twin is in js/shade/land.js (uPatch): v over 0 within a patch, a and b: its number
const PATCH = [2.3, 3.1, 2.7, 4.1];
export const phases = (e, n) => [e / PATCH[0], n / PATCH[1], n / PATCH[2], e / PATCH[3]];
function lobe(E, N) {
  const [p, q, r, s] = phases(E, N),
    u = p + 1.7 * sin(q),
    v = r + 1.3 * sin(s);
  return { v: sin(u) * cos(v), a: floor(u / PI), b: floor(v / PI + 0.5) };
}
export function plant(i, j, site, w) {
  if (site.wall) return cling(i, j, site, w).sort((a, b) => b[5] - a[5]);
  const rich = site.rich ?? 0.7,
    plot = plotAt(w.sites, (i + 0.5) * TILE, (j + 0.5) * TILE, TILE), // a garden that somebody wants there, whatever the two waves say
    out = [];
  // a bommie: heads grown together, and on them everything else
  for (const [e, u, S] of plot?.bommies ?? []) {
    const E = plot.E + e, N = plot.N + u; // prettier-ignore
    if (floor(E / TILE) !== i || floor(N / TILE) !== j) continue;
    const level = w.waterAt(E, N), d = (k) => dice(round(E), round(N), k); // prettier-ignore
    if (level === null) continue;
    const base = w.at(E, N),
      tall = level - 0.8 - base;
    for (let q = 0; q < 10; q++) {
      // one in the middle, five round its foot, three on its shoulders, one on top
      const t = q * 1.26 + d(q),
        floor_ = q < 6 ? 0 : q < 9 ? 1 : 2,
        o = q && floor_ < 2 ? S * (floor_ ? 0.42 : 0.75 + 0.3 * d(9 + q)) : 0,
        s = q ? S * [0.42 + 0.2 * d(19 + q), 0.5 + 0.16 * d(19 + q), 0.52][floor_] : S,
        x = E + cos(t) * o,
        z = N + sin(t) * o,
        y = floor_ ? base + Math.min(S * [0, 0.42, 0.82][floor_], tall - s * 0.8) : w.at(x, z) - 0.12 * s;
      out.push([x, z, y, level, q % 4 === 2 ? 1 : 0, s, d(29 + q) * 2 * PI, q ? d(39 + q) : 0.05]);
      for (let k = 0; k < floor(s * 13); k++) {
        const g = (n) => dice(q * 100 + k, round(E), n),
          a = g(1) * 2 * PI,
          r = 0.2 + 0.74 * Math.sqrt(g(2)),
          kind = [7, 8, 7, 6, 2, level - y > 8 ? 5 : 7, 7, 4, 8, 10, 6, 7][floor(g(3) * 12)],
          big = s * (kind === 2 ? 0.34 : 0.24) * (0.6 + 0.7 * g(4));
        out.push([x + cos(a) * r * s, z + sin(a) * r * s, y + s * 0.74 * Math.sqrt(1 - r * r) - big * 0.12, level, kind, big, g(5) * 2 * PI, g(6)]); // prettier-ignore
      }
    }
  }
  for (let a = 0; a * STEP < TILE; a++)
    for (let b = 0; b * STEP < TILE; b++) {
      const s = [i * 7 + a, j * 7 + b];
      for (let two = 0; two < 5; two++) {
        const d = (k) => dice(s[0], s[1], k + 100 * two),
          E = i * TILE + (a + d(1)) * STEP,
          N = j * TILE + (b + d(2)) * STEP,
          level = w.waterAt(E, N);
        if (level === null) continue;
        const y = w.at(E, N),
          deep = level - y;
        if (deep < 1 || deep > 14) continue;
        // gardens and bare sand take turns
        let patch = 0.5 + 0.5 * sin(E / 11 + 2 * sin(N / 17)) * cos(N / 13 + 1.7 * sin(E / 19));
        if (plot)
          patch +=
            ((0.6 + 0.16 * patch) * (1 - smooth(8.6, 10.2, deep)) - patch) *
            smooth(plot.r, plot.r * 0.6, hypot(E - plot.E, N - plot.N));
        // broken pieces lie between and round the gardens
        if (!two) for (let t = 0; t < 3; t++)
        if (d(80 + t) < rich * smooth(0.2, 0.5, patch) * 0.9)
          out.push([E + (d(83 + t) - 0.5) * 2.2, N + (d(86 + t) - 0.5) * 2.2, y - 0.01, level, 9, 0.05 + 0.13 * d(89 + t) ** 2, d(92 + t) * 2 * PI, d(95 + t)]); // prettier-ignore
        // on the wall of an edge: plates, leaves, fans and soft corals that stand out from it
        const gE = plot ? (w.at(E + 0.8, N) - w.at(E - 0.8, N)) / 1.6 : 0,
          gN = plot ? (w.at(E, N + 0.8) - w.at(E, N - 0.8)) / 1.6 : 0,
          slope = hypot(gE, gN);
        if (slope > 0.55) {
          if (two > 1 || d(3) > 0.8 * rich) continue;
          const kind = [5, 7, 2, 4, 5, 7, 0, 8, 4, 2][floor(d(4) * 10)],
            size = [0.7, 0, 0.95, 0, 0.8, 1.05, 0, 0.75, 0.5][kind] * (0.4 + d(6) ** 1.6),
            lean = kind === 2 || kind === 4 ? 2 + floor(3 * d(9)) : round(Math.atan(slope) * 9.5), // plates and leaves grow out from the wall like shelves
            az = Math.atan2(-gN, -gE);
          out.push([E, N, y - 0.06 * size, level, kind, size, ((az + 2 * PI) % (2 * PI)) + 8 * lean, d(8)]);
          continue;
        }
        const L = lobe(E, N),
          its = (k) => dice(L.a, L.b, k);
        if (
          d(3) >
          rich *
            (0.015 +
              1.05 * smooth(0.38, 0.62, patch) * ((two ? 0 : 0.05) + smooth(-0.05, 0.25, L.v)) * [1, 1, 0.9, 0.75, 0.6][two])
        )
          continue;
        const q = d(5) < 0.75 ? [0.05, 0.2, 0.3, 0.7, 0.85, 0.45, 0.08, 0.7][floor(its(1) * 8)] : d(4), // each patch has a kind of its own
          // tables and staghorn like the light, fans and sponges the depth
          kind =
            q < 0.36
              ? q < 0.16
                ? 6
                : q < 0.28
                  ? 7
                  : 8
              : q < 0.52
                ? q < 0.385
                  ? 10
                  : 0
                : q < 0.62
                  ? 1
                  : q < 0.78
                    ? deep < 8
                      ? 2
                      : 5
                    : q < 0.9
                      ? 4
                      : deep > 4
                        ? q < 0.95 || deep < 8
                          ? 3
                          : 5
                        : 0,
          big =
            [0.9, 0.7, 0.85, 0.65, 0.6, 0.75, 0.95, 0.6, 0.45, 0, 0.42][kind] *
            (0.65 + 0.55 * its(2)) *
            (0.62 + 0.95 * d(6) ** 2.2), // many small ones, few large
          size = Math.min(big, deep * 0.55);
        out.push([E, N, y - (kind < 2 ? 0.16 : 0.04) * size, level, kind, size, d(7) * 2 * PI, d(8)]);
        // plates stand in tiers, each a little to the side and smaller
        if (kind === 2)
          for (let t = 1, S = size, X = E, Z = N, Y = y; t <= floor(1 + 2.4 * d(9)); t++) {
            const f = 0.62 + 0.22 * d(10 + t),
              u = d(14 + t) * 2 * PI;
            ((X += cos(u) * S * 0.3), (Z += sin(u) * S * 0.3), (Y += S * 0.34), (S *= f));
            if (Y + S * 0.6 < level - 0.3) out.push([X, Z, Y, level, 2, S, d(18 + t) * 2 * PI, d(8)]);
          }
        // and on every large boulder something else has settled
        if (kind < 2 && size > 0.45)
          for (let t = 0; t < floor(size * 7 * (kind ? 0.5 : 1)); t++) {
            const u = d(20 + t) * 2 * PI,
              r = 0.25 + 0.62 * d(30 + t),
              w = [8, 7, deep > 8 ? 5 : 7, 8, 0, 6, 4, 7, 7, deep > 8 ? 5 : 6][floor(d(40 + t) * 10)],
              S = size * (0.14 + 0.2 * d(50 + t)) * (w === 5 || w === 7 ? 1.35 : 1);
            out.push([E + cos(u) * r * size, N + sin(u) * r * size, y + size * 0.6 * Math.sqrt(1 - r * r) - S * 0.12, level, w, S, d(60 + t) * 2 * PI, d(70 + t)]); // prettier-ignore
          }
      }
    }
  return out.sort((a, b) => b[5] - a[5]); // the largest first: of a far square only those are looked at
}
