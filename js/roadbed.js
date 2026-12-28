// The heights of roads on hilly ground. A road is laid level across and smooth along: it is cut into the slope a little here and banked up
// there, all roads that meet do so at one height, and a bridge runs from bank to bank. Plain arithmetic, for the tile workers and for Node.
//
//   beds(lines, { at, raw, water, box, pins })   gives every line its `g`, metres above the sea at each point, and bridges their `h` above that
//
// at(E, N): the ground, evened out; raw: as it is, if that is something else
// lines: [{ x, y, h, w, c, f, ox, oy }], points in metres from ox, oy, which is a place in country metres. Points are added where they stand
// far apart. f: 4 the line has heights h above the ground, 16 a bridge (its h, if it has any, is what it rises above the straight line from
// bank to bank), 64 a track. box: [west, south, east, north] of the tile. pins: [[east, north, height, half], ...]: a road that passes there
// lies at that height for so many metres to either side, as at a level crossing.
// knots, guests: where roads of the next tile meet those of this one, and bridges that go on there, see js/meets.js
const STEP = 12, // metres between points
  MOST = 150, // turns of evening out at most
  JOIN = 0.35, // ends this close are one junction
  CLEAR = 3, // how high a bridge stands above the water at least
  DAM = 0.35, // and a road that has none
  RAMP = 0.1, // how steep it goes up to that
  ROUND = [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]; // prettier-ignore
export const BRIDGE = 16,
  TUNNEL = 32,
  TRACK = 64;

// more points where they stand far apart
function dense(L, pins) {
  const { x, y, h } = L,
    pin = [], // [number of the point, height]
    X = [x[0]],
    Y = [y[0]],
    H = h && [h[0]];
  for (let i = 1; i < x.length; i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]) / STEP));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      X.push(x[i - 1] + (x[i] - x[i - 1]) * t);
      Y.push(y[i - 1] + (y[i] - y[i - 1]) * t);
      if (h) H.push(h[i - 1] + (h[i] - h[i - 1]) * t);
    }
  }
  if (!h) for (const p of pins) pinned(L, X, Y, p, pin);
  L.x = Float32Array.from(X);
  L.y = Float32Array.from(Y);
  if (h) L.h = Float32Array.from(H);
  return pin;
}
// two more points, before and behind the place that is held
function pinned(L, X, Y, [e, n, height, half, reach = 5], pin) {
  const px = e - L.ox,
    py = n - L.oy;
  let best = reach,
    at = -1,
    way = 0;
  for (let i = 1, s = 0; i < X.length; i++) {
    const dx = X[i] - X[i - 1],
      dy = Y[i] - Y[i - 1],
      l = Math.hypot(dx, dy) || 1e-6,
      t = Math.max(0, Math.min(1, ((px - X[i - 1]) * dx + (py - Y[i - 1]) * dy) / (l * l))),
      d = Math.hypot(X[i - 1] + dx * t - px, Y[i - 1] + dy * t - py);
    if (d < best) ((best = d), (at = i), (way = s + t * l));
    s += l;
  }
  if (at < 0) return;
  for (const goal of [way - half, way + half]) {
    for (let i = 1, s = 0; i < X.length; i++) {
      const l = Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
      if (goal > s + 0.2 && goal < s + l - 0.2) {
        const t = (goal - s) / l;
        X.splice(i, 0, X[i - 1] + (X[i] - X[i - 1]) * t);
        Y.splice(i, 0, Y[i - 1] + (Y[i] - Y[i - 1]) * t);
        for (const q of pin) if (q[0] >= i) q[0]++;
        break;
      }
      s += l;
    }
  }
  for (let i = 0, s = 0; i < X.length; i++) {
    if (i) s += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
    if (Math.abs(s - way) < half + 0.3) pin.push([i, height]);
  }
}
export function beds(lines, { at, raw = at, water = () => null, box, pins = [], knots = [], guests = [] }) {
  const E = [],
    N = [],
    low = [], // the ground itself
    V = [], // the road
    turns = [], // how far a point is evened out with its neighbours: a track follows the ground, a highway does not
    climb = [], // the steepest a road like this one is built: a highway winds, a path goes straight up
    links = [], // pairs of neighbours
    ends = new Map(),
    held = []; // [point, height it must have, ...]
  const node = (e, n, L, end) => {
    const t = L.f & TRACK ? 3 : L.c < 4 ? 14 : L.c < 6 ? 9 : 5,
      steep = L.f & TRACK ? 0.04 : L.c < 4 ? 0.13 : L.c < 6 ? 0.2 : 0.36,
      k = end ? Math.round(e / JOIN) + ',' + Math.round(n / JOIN) : '';
    if (end && ends.has(k)) {
      const was = ends.get(k);
      turns[was] = Math.max(turns[was], t);
      climb[was] = Math.min(climb[was], steep);
      return was;
    }
    const i = E.length;
    E.push(e);
    N.push(n);
    low.push(at(e, n));
    V.push(low[i]);
    turns.push(t);
    climb.push(steep);
    if (end) ends.set(k, i);
    return i;
  };
  // both tiles know the ground there, and what a bridge makes of it
  const beside = (e, n) => ROUND.reduce((h, [a, b]) => Math.max(h, water(e + a, n + b) ?? -1e9), -1e9),
    tops = knots.map(([e, n, over, rise, , ramps = []]) => {
      const end = (a, b) => Math.max(at(a, b), (water(a, b) ?? -1e9) + CLEAR);
      return ramps.reduce(
        (h, [a, b, way]) => Math.max(h, Math.min(end(a, b), at(e, n) + end(a, b) - at(a, b)) - RAMP * way),
        (over ? end(e, n) : Math.max(at(e, n), beside(e, n) + DAM)) + rise,
      );
    }),
    all = guests.length ? lines.concat(guests) : lines;
  if (knots.length) pins = [...pins, ...knots.flatMap(([e, n, , , touch], i) => (touch ? [[e, n, tops[i], 2, 3]] : []))];
  for (const L of all) {
    const pin = dense(L, L.f & BRIDGE ? [] : pins);
    if (L.f & BRIDGE) [L.rise, L.h] = [L.h, null];
    const n = L.x.length;
    L.n = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      L.n[i] = node(L.ox + L.x[i], L.oy + L.y[i], L, i === 0 || i === n - 1);
      if (i) links.push(L.n[i - 1], L.n[i]);
    }
    for (const [i, height] of pin) held.push(L.n[i], height);
  }
  const count = E.length,
    grade = new Uint8Array(count), // how many ways lead on from here
    fixed = new Uint8Array(count);
  for (const i of links) grade[i]++;
  const ties = tied(all, { E, N, ends, grade });
  // where a road leaves the tile its neighbour goes on from the same height, which both can only know from the ground
  if (box)
    for (const i of ends.values())
      if (
        grade[i] === 1 &&
        Math.min(Math.abs(E[i] - box[0]), Math.abs(E[i] - box[2]), Math.abs(N[i] - box[1]), Math.abs(N[i] - box[3])) < 1
      )
        fixed[i] = 2;
  span(all, { E, N, V, low, grade, fixed, water });
  if (knots.length) {
    const by = new Map(),
      key = (e, n) => Math.floor(e / 4) + ',' + Math.floor(n / 4);
    for (const i of ends.values()) (by.get(key(E[i], N[i])) || by.set(key(E[i], N[i]), []).get(key(E[i], N[i]))).push(i);
    knots.forEach(([e, n], k) => {
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const i of by.get(key(e + a * 4, n + b * 4)) || []) if (Math.hypot(E[i] - e, N[i] - n) < 0.5) held.push(i, tops[k]); // prettier-ignore
    });
  }
  for (let i = 0; i < held.length; i += 2) ((V[held[i]] = held[i + 1]), (fixed[held[i]] = 2));
  const dry = V.slice(), // what a road should keep to
    sum = new Float64Array(count),
    apart = new Float32Array(links.length / 2),
    often = new Float32Array(count),
    weight = new Float64Array(count);
  // Points of a hairpin stand close together: the same way along the road takes many more turns there than on a straight
  for (let k = 0; k < apart.length; k++) {
    const [p, q] = [links[2 * k], links[2 * k + 1]];
    apart[k] = Math.max(0.5, Math.hypot(E[p] - E[q], N[p] - N[q]));
    often[p] += apart[k] / grade[p];
    weight[p] += 1 / apart[k];
    weight[q] += 1 / apart[k];
    often[q] += apart[k] / grade[q];
  }
  let rounds = 0;
  for (let i = 0; i < count; i++) {
    often[i] = Math.min(MOST, turns[i] * (turns[i] > 13 ? 2.5 : 1.3) * Math.max(1, (STEP / 1.4 / Math.max(often[i], 0.5)) ** 2));
    if (low[i] !== low[links[0]]) rounds = Math.max(rounds, often[i]);
  }
  const even = (turn) => {
    sum.fill(0);
    for (let k = 0; k < links.length; k += 2) {
      const w = 1 / apart[k / 2]; // the nearer one counts for more, or a short piece would rise as much as a long one
      sum[links[k]] += V[links[k + 1]] * w;
      sum[links[k + 1]] += V[links[k]] * w;
    }
    for (let i = 0; i < count; i++) if (grade[i] > 1 && !fixed[i] && often[i] > turn) V[i] += (sum[i] / weight[i] - V[i]) * 0.5;
    for (const [i, p, q, t] of ties) if (fixed[i] < 2) V[i] = V[p] + (V[q] - V[p]) * t;
  };
  const deep = (i) => 1 + turns[i] * 0.22,
    // as deep as a cutting and as high as a bank may be, by the evened ground and by the true one
    top = new Float32Array(count),
    foot = new Float32Array(count),
    keep = (i, v) => Math.max(foot[i], Math.min(top[i], v));
  for (let i = 0; i < count; i++) {
    const r = raw(E[i], N[i]);
    foot[i] = Math.min(dry[i], Math.max(dry[i] - deep(i), r - deep(i) * 1.1));
    top[i] = Math.max(dry[i], Math.min(dry[i] + deep(i), r + deep(i) * 1.1));
  }
  for (let k = 0; k < rounds; k++) even(k);
  // no cutting or bank higher than so much
  for (let i = 0; i < count; i++) {
    const most = deep(i);
    if (!fixed[i]) V[i] = dry[i] + most * Math.tanh((V[i] - dry[i]) / most);
  }
  // Where it is still steeper than such a road is built, the upper end is cut in and the lower one banked up, a little further than elsewhere
  for (let turn = 0, more = true; more && turn < 60; turn++) {
    more = false;
    for (let k = 0; k < apart.length; k++) {
      const p = links[2 * k],
        q = links[2 * k + 1],
        d = V[p] - V[q],
        far = Math.abs(d) - Math.max(climb[p], climb[q]) * apart[k];
      if (far < 0.02 || (fixed[p] && fixed[q])) continue;
      const by = Math.sign(d) * far * (fixed[p] || fixed[q] ? 0.9 : 0.45);
      for (const [i, to] of [
        [p, -by],
        [q, by],
      ])
        // prettier-ignore
        if (!fixed[i]) V[i] = keep(i, V[i] + to);
      more = true;
    }
  }
  for (let k = 0; k < rounds / 4; k++) {
    even(k * 4);
    for (let i = 0; i < count; i++) if (!fixed[i]) V[i] = keep(i, V[i]);
  }
  // where the map leads a road through water without a bridge it lies on a low dam
  // (beside it counts as well, or it lies lower than the lake and half of it is wet; in all directions alike, for the next square must find the same)
  const high = new Uint8Array(count); // 1: the road comes up to here
  for (const L of all)
    if (!(L.f & BRIDGE) && L.c < 7)
      for (const i of L.n) {
        const w = beside(E[i], N[i]) + DAM;
        if (w > V[i]) ((V[i] = w), (high[i] = 1));
      }
  // and up to it leads a ramp, as to a bridge from next door. What is handed on is how high above the ground, or a mountain road became a wall
  if (knots.length) for (let i = 0; i < held.length; i += 2) high[held[i]] = 1;
  const lift = V.map((v, i) => (high[i] ? Math.max(0, v - low[i]) : 0));
  for (let turn = 0, more = lift.some((v) => v > 0.3); more && turn < 40; turn++) {
    more = false;
    for (let k = 0; k < links.length; k++) {
      const q = links[k ^ 1],
        y = lift[links[k]] - RAMP * apart[k >> 1];
      if (y > lift[q] + 0.01 && !fixed[q]) {
        lift[q] = y;
        V[q] = Math.max(V[q], low[q] + y);
        more = true;
      }
    }
  }
  for (const L of lines) {
    const n = L.n.length,
      g = (L.g = new Float32Array(n));
    if (L.f & BRIDGE) {
      L.h = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        g[i] = Math.min(low[L.n[i]], V[L.n[i]]);
        L.h[i] = V[L.n[i]] - g[i];
      }
    } else for (let i = 0; i < n; i++) g[i] = V[L.n[i]];
    delete L.n;
    delete L.rise;
  }
  return lines;
}
// Side streets that end somewhere along another road, not at one of its points, are tied to it: [end, one point, the next, share]
function tied(lines, { E, N, ends, grade }) {
  const Q = 40,
    ties = [],
    grid = new Map(),
    cell = (e, n) => Math.floor(e / Q) * 65537 + Math.floor(n / Q);
  for (const { n } of lines)
    for (let i = 1; i < n.length; i++) {
      const k = cell((E[n[i]] + E[n[i - 1]]) / 2, (N[n[i]] + N[n[i - 1]]) / 2);
      (grid.get(k) || grid.set(k, []).get(k)).push(n[i - 1], n[i]);
    }
  for (const i of ends.values()) {
    if (grade[i] !== 1) continue;
    let best = 3,
      tie = null;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const S = grid.get(cell(E[i] + a * Q, N[i] + b * Q)) || [];
        for (let s = 0; s < S.length; s += 2) {
          const p = S[s],
            q = S[s + 1];
          if (p === i || q === i) continue;
          const dx = E[q] - E[p],
            dy = N[q] - N[p],
            t = Math.max(0, Math.min(1, ((E[i] - E[p]) * dx + (N[i] - N[p]) * dy) / (dx * dx + dy * dy || 1))),
            d = Math.hypot(E[p] + dx * t - E[i], N[p] + dy * t - N[i]);
          if (d < best) {
            best = d;
            tie = [i, p, q, t];
          }
        }
      }
    if (tie) ties.push(tie);
  }
  return ties;
}
// Bridges: a straight line from bank to bank and what they rise above it, high enough over the water. One bridge may come in pieces
function span(lines, { E, N, V, low, grade, fixed, water }) {
  const parts = lines.filter((L) => L.f & BRIDGE),
    next = new Map(), // point -> the pieces that begin or end there
    put = (i, L) => (next.get(i) || next.set(i, []).get(i)).push(L),
    done = new Set();
  for (const L of parts) if (!L.rise) (put(L.n[0], L), put(L.n[L.n.length - 1], L));
  const through = (i) => next.get(i)?.length === 2 && grade[i] === 2; // only the bridge goes on here
  for (const L of parts) {
    if (done.has(L)) continue;
    done.add(L);
    const way = [...L.n];
    for (let turn = 0; turn < 2; turn++) {
      for (;;) {
        const e = way[way.length - 1],
          M = through(e) && next.get(e).find((q) => !done.has(q));
        if (!M) break;
        done.add(M);
        const m = [...M.n];
        if (m[0] !== e) m.reverse();
        way.push(...m.slice(1));
      }
      way.reverse();
    }
    const D = [0];
    for (let i = 1; i < way.length; i++) D.push(D[i - 1] + Math.hypot(E[way[i]] - E[way[i - 1]], N[way[i]] - N[way[i - 1]]));
    const all = D[D.length - 1] || 1,
      least = (i) => (water(E[i], N[i]) ?? -1e9) + CLEAR,
      a = Math.max(low[way[0]], least(way[0])),
      b = Math.max(low[way[way.length - 1]], least(way[way.length - 1]));
    // an arch that clears the water in the middle, where boats pass
    let lift = 0;
    way.forEach((i, k) => {
      const t = D[k] / all;
      V[i] = a + (b - a) * t + (L.rise?.[k] || 0);
      lift = Math.max(lift, (least(i) - V[i]) / Math.max(0.35, 4 * t * (1 - t)));
    });
    lift = Math.min(lift, all * 0.05);
    way.forEach((i, k) => {
      V[i] += lift * 4 * (D[k] / all) * (1 - D[k] / all);
      fixed[i] = 1; // the approach roads come up to it, not the bridge down to them
    });
  }
}
