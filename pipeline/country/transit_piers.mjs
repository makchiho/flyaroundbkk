// Where the boats of js/th/transit/data/water.json come alongside: the shore nearest to each stop and which way the water lies.
//   (then node pipeline/country/transit_tour.mjs for the boat round Ayutthaya)
//   node pipeline/country/transit_piers.mjs           run again whenever th/land has more tiles; stops on land not yet surveyed keep what they had
// Each stop becomes [metres along, Thai, English, E, N of the shore, direction of the open water (radians, east to north), metres of jetty, 1 if we build the pier]
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { water } from '../../tools/test/city.mjs';
import { tile, shore, setRoot, TILE, WEST, SOUTH } from '../../js/land/files.js';
const top = new URL('../../', import.meta.url),
  file = new URL('js/th/transit/data/water.json', top),
  D = JSON.parse(await readFile(file, 'utf8'));
const { CITY } = await import('../../js/city.js');
const Q = (await water()).quay;
// from here on files are read where they lie
setRoot(new URL('th/land/', top).href);
globalThis.fetch = async (u) => {
  const b = await readFile(new URL(u)).catch(() => null);
  return new Response(b, { status: b ? 200 : 404 });
};
const old = (E, N) => E > -25500 && E < 44500 && N > -30000 && N < 30000;
// the city's own ferry stops stand at the bank nearest to these points (js/river.js), their pontoons 19.4 m out
const edge = (x, y) => {
  let best = -1,
    bd = 1e9;
  for (let i = 0; i < Q.length; i += 6) {
    const d = Math.hypot((Q[i] + Q[i + 2]) / 2 - x, (Q[i + 1] + Q[i + 3]) / 2 - y);
    if (d < bd) [bd, best] = [d, i];
  }
  return best;
};
const mid = (i) => [(Q[i] + Q[i + 2]) / 2, (Q[i + 1] + Q[i + 3]) / 2, Math.atan2(Q[i + 5], Q[i + 4])];
const theirs = CITY.piers.map(([x, y]) => mid(edge(x, y)));
const used = [], // no two routes at one pontoon
  APART = 48,
  SLIP = 70, // from a car ferry
  taken = [], // piers at the coast: [E, N of the outer end, is it a slip, E, N ashore]
  end = (x, y, a, l) => [x + Math.cos(a) * l, y + Math.sin(a) * l],
  free = (x, y) => [...used, ...theirs].every((p) => Math.hypot(p[0] - x, p[1] - y) > APART);
function river(E, N, kind) {
  const c = theirs.find(
    (p) =>
      Math.hypot(p[0] - E, p[1] - N) < (kind === 'cross' ? 60 : 100) &&
      !used.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < APART),
  );
  if (c) {
    used.push(c);
    return [...c, 13, 0];
  }
  // nearest point of the bank itself
  let best = null,
    bd = 260;
  for (let i = 0; i < Q.length; i += 6) {
    const dx = Q[i + 2] - Q[i],
      dy = Q[i + 3] - Q[i + 1],
      n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4));
    for (let k = 0; k <= n; k++) {
      const x = Q[i] + (dx * k) / n,
        y = Q[i + 1] + (dy * k) / n,
        d = Math.hypot(x - E, y - N);
      if (d < bd && free(x, y)) [bd, best] = [d, [x, y, i]];
    }
  }
  if (!best) return null;
  used.push(best);
  // which way the bank faces over some sixty metres, not only at one stone
  let nx = 0,
    ny = 0;
  for (let i = 0; i < Q.length; i += 6) {
    const m = mid(i),
      d = Math.hypot(m[0] - best[0], m[1] - best[1]),
      same = Q[i + 4] * Q[best[2] + 4] + Q[i + 5] * Q[best[2] + 5];
    if (d < 45 && same > 0.3) {
      const w = Math.hypot(Q[i + 2] - Q[i], Q[i + 3] - Q[i + 1]);
      nx += Q[i + 4] * w;
      ny += Q[i + 5] * w;
    }
  }
  return [best[0], best[1], Math.atan2(ny, nx), 9, 1];
}
const cache = new Map();
async function coast(E, N, kind) {
  const A = Math.floor((E - WEST) / TILE),
    B = Math.floor((N - SOUTH) / TILE),
    k = A + '_' + B;
  if (!existsSync(new URL(`th/land/g/${k}.png`, top))) return null;
  if (!cache.has(k)) cache.set(k, await tile(A, B));
  const T = cache.get(k),
    R = 600,
    n = 401,
    x = E - WEST - A * TILE - R,
    y = N - SOUTH - B * TILE - R,
    d = shore(T, { n, x, y, size: 2 * R, nodes: true }),
    step = (2 * R) / (n - 1),
    at = (i, j) => d[j * n + i] / 10;
  // the nearest place on the shore from which wide water is in sight
  let best = null,
    bd = 1e9;
  // a jetty as long as the map's end of the line lies out, within reason: into deep enough water
  const [least, most] = {
      car: [45, 260],
      ferry: [40, 260],
      fast: [40, 260],
      speed: [25, 160],
      cross: [6, 20],
      tour: [6, 20],
      express: [6, 20],
      tail: [8, 24],
    }[kind],
    long = (x, y, a) => Math.round(Math.max(least, Math.min(most, (E - x) * Math.cos(a) + (N - y) * Math.sin(a)))),
    gap = (car) => (car || kind === 'car' ? SLIP : APART);
  for (let j = 2; j < n - 2; j++)
    for (let i = 2; i < n - 2; i++) {
      if (at(i, j) < 0 || at(i, j) > step * 1.2) continue;
      const w = Math.hypot(i * step - R, j * step - R);
      if (w >= bd) continue;
      // boats of several routes lie side by side, not in each other
      if (taken.some(([, , car, x, y]) => Math.hypot(x - E - i * step + R, y - N - j * step + R) < gap(car))) continue;
      // direction of the water, by the slope of the distance over a wide star
      let gx = 0,
        gy = 0;
      const r = 14;
      for (let q = 0; q < 16; q++) {
        const a = (q / 8) * Math.PI,
          u = Math.round(i + Math.cos(a) * r),
          v = Math.round(j + Math.sin(a) * r);
        if (u < 0 || v < 0 || u >= n || v >= n) continue;
        gx += at(u, v) * Math.cos(a);
        gy += at(u, v) * Math.sin(a);
      }
      const l = Math.hypot(gx, gy);
      if (l < 1) continue;
      const need = kind === 'car' ? 110 : kind === 'ferry' || kind === 'fast' ? 80 : 45,
        u = Math.round(i + ((gx / l) * need) / step),
        v = Math.round(j + ((gy / l) * need) / step);
      if (u < 0 || v < 0 || u >= n || v >= n || at(u, v) < need * 0.55) continue;
      const spot = [E + i * step - R, N + j * step - R, Math.atan2(gy, gx)],
        [x1, y1] = end(...spot, long(...spot));
      if (taken.some(([x, y, car]) => Math.hypot(x - x1, y - y1) < gap(car))) continue;
      bd = w;
      best = spot;
    }
  if (!best) return null;
  return [...best, long(...best), 1];
}
for (const r of D.routes) {
  if (r.kind === 'tour') continue; // transit_tour.mjs finds its piers itself
  const L = [0],
    X = [r.x[0]],
    Y = [r.y[0]];
  for (let i = 1; i < r.x.length; i++) {
    X.push(X[i - 1] + r.x[i]);
    Y.push(Y[i - 1] + r.y[i]);
    L.push(L[i - 1] + Math.hypot(r.x[i], r.y[i]) / 10);
  }
  for (const q of r.stops) {
    if (r.id === 'hae' && q[0] === 0) continue; // Chalong's pier is built by hand (js/th/chalong-pier): its berth stays where it is
    if ((r.id === 'angthong' || r.id === 'nangyuan') && q[0] > 0) continue; // so are the piers of js/th/ang-thong and js/th/nang-yuan
    if (r.id === 'cheowlan' && q[0] > 100) continue; // the rafts of js/th/cheow-lan
    if (r.id === 'kwan') continue; // transit_kwan.mjs
    let i = L.findIndex((l) => l >= q[0] - 0.5);
    if (i < 1) i = i < 0 ? L.length - 1 : 1;
    const t = Math.min(1, Math.max(0, (q[0] - L[i - 1]) / (L[i] - L[i - 1]))),
      E = (X[i - 1] + (X[i] - X[i - 1]) * t) / 10,
      N = (Y[i - 1] + (Y[i] - Y[i - 1]) * t) / 10,
      p = old(E, N) ? river(E, N, r.kind) : await coast(E, N, r.kind);
    if (p && !old(E, N)) taken.push([...end(...p), r.kind === 'car', p[0], p[1]]);
    if (p) {
      q.length = 3;
      q.push(Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, Math.round(p[2] * 1000) / 1000, p[3], p[4]);
      console.log(
        r.id.padEnd(12),
        q[2].padEnd(24),
        `${Math.hypot(p[0] - E, p[1] - N).toFixed(0)} m from the drawn end, jetty ${p[3]}${p[4] ? '' : ', the city has the pier'}`,
      );
    } else
      console.log(
        r.id.padEnd(12),
        q[2].padEnd(24),
        q.length > 3 ? 'as before' : `not surveyed yet (${Math.round(E)}, ${Math.round(N)})`,
      );
  }
}
await writeFile(file, JSON.stringify(D));

// The ferries that cross do so between two express boats: same rhythm, and the moment that leaves most water between them
const { Voyage, clear } = await import('../../js/th/transit/water.js');
const X = D.routes.find((r) => r.id === 'express');
{
  // An express boat never finds one coming the other way at its pier: some wait a little longer at the pier before
  const BEAT = 630,
    EVERY = 10;
  for (const q of X.stops) q[9] = 0;
  delete X.stay;
  delete X.boats;
  delete X.round;
  const v = new Voyage(X),
    S = v.stations,
    n = S.length,
    sail = v.up.table.total + v.down.table.total - 2 * v.trade.stay,
    up = v.calls.slice(0, n),
    down = v.calls.slice(n).reverse(),
    wait = [0, 10, 20, 30, 40, 50, 60, 70, 80],
    // half the stay at each end of both ways: found again below, once the waits are known
    solve = (stay) => {
      const shift = stay - v.trade.stay, // the boats back leave later by a stay at the far end and one half at the near one
        clash = (i, d, e) => {
          if (i === 0 || i === n - 1) return 0;
          const a = up[i].come + shift / 2 + d - 40,
            b = up[i].go + shift / 2 + d + e + 32;
          // the boats going down pass this pier for `down[i]` seconds once in every beat
          let bad = 0;
          for (let k = -30; k < 30; k++) {
            const x = down[i].come + shift * 1.5 + total(stay) - v.up.table.total - shift + k * BEAT - 40,
              y = x + down[i].go - down[i].come + 72;
            bad = Math.max(bad, Math.min(b, y) - Math.max(a, x));
          }
          return Math.max(0, bad);
        };
      return clash;
    };
  let later = 0;
  const total = (stay) => v.up.table.total + (stay - v.trade.stay) + later;
  // the waits change how long the way out takes, and that when the boats come back: go round until it holds
  let best = null;
  for (let sum = 0; sum <= 500; sum += EVERY) {
    later = sum;
    const boats = Math.ceil((sail + sum + 2 * 100) / BEAT),
      stay = (boats * BEAT - sail - sum) / 2,
      clash = solve(stay);
    // cheapest way to spread exactly `sum` seconds over the stops
    let state = new Map([[0, [0, []]]]);
    for (let i = 0; i < n; i++) {
      const next = new Map();
      for (const [d, [cost, list]] of state)
        for (const e of i === 0 || i === n - 1 ? [0] : wait) {
          if (d + e > sum) break;
          const c = cost + clash(i, d, e) * 10,
            was = next.get(d + e);
          if (!was || c < was[0]) next.set(d + e, [c, [...list, e]]);
        }
      state = next;
    }
    const got = state.get(sum);
    if (got && (!best || got[0] + sum < best.cost)) best = { cost: got[0] + sum, clash: got[0], list: got[1], stay, boats };
  }
  X.stay = Math.floor(best.stay * 10) / 10;
  X.round = best.boats * BEAT;
  X.boats = best.boats;
  X.stops.forEach((q, i) => (q[9] = best.list[i]));
  console.log('express waits', best.list.join(' '), 'stays', X.stay, 'boats', best.boats, 'clash', best.clash.toFixed(0));
}
const line = new Voyage(X),
  beat = line.round / line.boats / 2;
for (const r of D.routes) {
  if (r.kind !== 'cross') continue;
  delete r.stay;
  delete r.round;
  delete r.phase;
  const v0 = new Voyage(r),
    sail = v0.round - 2 * v0.trade.stay,
    n = Math.max(1, Math.ceil((sail + 90) / beat));
  // more than one boat only where the way is long
  r.stay = Math.floor(((n * beat - sail) / 2) * 10) / 10;
  r.round = n * beat;
  const v = new Voyage(r),
    mine = v.stations[0];
  let best = -1e9;
  for (let phase = 0; phase < v.round; phase += 12) {
    v.phase = phase;
    let least = 1e9;
    for (let t = 0; t < 4 * beat && least > best; t += 3) {
      const B = [];
      line.each(t, (no, way, k, s) => {
        const p = line.place(way, s, { v: line });
        if (Math.hypot(p.E - mine.E, p.N - mine.N) < 700) B.push(p);
      });
      if (B.length)
        v.each(t, (no, way, k, s) => {
          const p = v.place(way, s, { v });
          for (const b of B) least = Math.min(least, clear(p, b));
        });
    }
    if (least > best) [best, r.phase] = [least, phase];
  }
  console.log(
    r.id.padEnd(12),
    `stays ${r.stay} s, starts at ${r.phase}, ${best > 1e8 ? 'no other boats near' : best.toFixed(0) + ' m clear'}`,
  );
}
await writeFile(file, JSON.stringify(D));
