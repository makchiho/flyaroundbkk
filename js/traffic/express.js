// What stands along the expressways of Bangkok: posts under the lights that js/static.js hangs there, boards over the lanes with the real exits,
// walls against the noise where people live, the kilometres, and a gate at the ways up whose arm lifts for whoever comes. Which board and gate
// belongs where is worked out beforehand (js/next/express.js, from the open map); here it is put on the road as it is drawn: edge, height, width.
import { hooks } from '../hooks.js';
import { O } from '../land/frame.js';
import { cars, driver } from './sim.js';
import * as solid from '../play/solid.js';
import { SIGNS, STONES, GATES } from '../next/express.js';
const S = 1250,
  NEAR = 1500, // metres from the middle of a cell
  FAR = 2100,
  PANEL = 4,
  SPAN = 40, // metres from joint to joint
  ARM = 4.35, // length of the model
  cells = new Map(), // key -> { D, X, Y: its middle in country metres }
  done = new Map(), // key -> gates of it
  seams = new Map(), // key -> joints of its decks
  by = new Map(); // key -> { signs, stones, gates } of a cell
let pile = null,
  words = null,
  lamps = null,
  wait = 0,
  hello = false;
const keyOf = (E, N) => Math.floor((E + 25500) / S) + '_' + Math.floor((N + 30000) / S);
for (const [what, list] of [
  ['signs', SIGNS],
  ['stones', STONES],
  ['gates', GATES],
])
  // prettier-ignore
  for (const q of list) {
    const k = keyOf(q[0], q[1]);
    if (!by.has(k)) by.set(k, { signs: [], stones: [], gates: [] });
    by.get(k)[what].push(q);
  }
/** the lights of the trunk roads, x, y, z in the frame of the city (js/static.js) */
export function lit(P) {
  lamps = new Map();
  for (let i = 0; i < P.length; i += 3) {
    if (P[i + 1] < 12) continue; // on the ground they have posts of their own
    const k = keyOf(P[i], -P[i + 2]);
    lamps.has(k) || lamps.set(k, []);
    lamps.get(k).push([P[i], -P[i + 2], P[i + 1] - 9]);
  }
  for (const k of done.keys()) drop(k);
  if (job) (forget(job.k), (job = null));
}
hooks.cell.push((cell, D) => {
  if (!cell.wild && D.cars?.some((L) => L.c < 2.5))
    cells.set(cell.key, { D, X: (cell.cx + 0.5) * S - 25500, Y: (cell.cy + 0.5) * S - 30000 });
});
hooks.drop.push((cell) => {
  cells.delete(cell.key);
  drop(cell.key);
});
function drop(k) {
  if (!done.delete(k)) return;
  seams.delete(k);
  forget(k);
  pile.drop('@x' + k);
  pile.drop('@arm' + k);
  words.drop('@x' + k);
  solid.remove('@x' + k);
}
const G = 40, // metres of a field in the net below
  taken = new Map(); // board, plate, gate or light -> the cell that has put it up: a road belongs to one cell and may run on into the next
/** the roads of these cells ({ D, X, Y }) as straight pieces, in a net to find them quickly; x and y from X0, Y0 */
function* netting(list, X0, Y0) {
  const F = new Map();
  for (const c of list)
    for (const L of c.D.cars || []) {
      if (L.f & 32) continue;
      yield;
      for (let i = 1; i < L.x.length; i++) {
        const p = [
          L.x[i - 1] + c.X - X0,
          L.y[i - 1] + c.Y - Y0,
          L.x[i] + c.X - X0,
          L.y[i] + c.Y - Y0,
          L.h?.[i - 1] ?? 0,
          L.h?.[i] ?? 0,
          L.w / 2,
          L,
          c,
        ];
        const x1 = Math.floor(Math.max(p[0], p[2]) / G),
          y1 = Math.floor(Math.max(p[1], p[3]) / G);
        for (let x = Math.floor(Math.min(p[0], p[2]) / G); x <= x1; x++)
          for (let y = Math.floor(Math.min(p[1], p[3]) / G); y <= y1; y++) {
            const k = x * 4096 + y;
            F.has(k) ? F.get(k).push(p) : F.set(k, [p]);
          }
      }
    }
  return F;
}
/** the road at x, y: { x, y: on its middle line, h, a: heading, w: half its width, o: metres to the left of the middle }, or null; reach < 20 */
function find(F, x, y, a, reach, ok = () => true) {
  let best = null;
  const u1 = Math.floor((x + reach) / G),
    v1 = Math.floor((y + reach) / G);
  for (let u = Math.floor((x - reach) / G); u <= u1; u++)
    for (let v = Math.floor((y - reach) / G); v <= v1; v++)
      for (const [x0, y0, x1, y1, h0, h1, w, L, c] of F.get(u * 4096 + v) || []) {
        const dx = x1 - x0,
          dy = y1 - y0,
          l = Math.hypot(dx, dy);
        if (l < 0.05) continue;
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (l * l))),
          px = x0 + dx * t,
          py = y0 + dy * t,
          d = Math.hypot(px - x, py - y),
          h = h0 + (h1 - h0) * t;
        if (d > (best?.d ?? reach) || !ok(L, h, d, w, c)) continue;
        const b = Math.atan2(dy, dx);
        if (a !== null && Math.cos(b - a) < 0.8) continue;
        best = { d, x: px, y: py, h, a: b, w, o: ((x - x0) * -dy + (y - y0) * dx) / l, L };
      }
  return best;
}
/** does a house stand at x, y (from X0, Y0), or within r metres of there? Boxes and free outlines, as js/play/cells.js reads them */
export function built(list, X0, Y0, x, y, r = 0.3) {
  for (const { D, X, Y } of list) {
    const u = x + X0 - X,
      v = y + Y0 - Y;
    if (Math.abs(u) > S / 2 + 60 || Math.abs(v) > S / 2 + 60) continue;
    for (let i = 0; i < (D.a?.length || 0); i += 4) {
      const dx = u - (D.a[i] / 65535 - 0.5) * S,
        dy = v - (D.a[i + 1] / 65535 - 0.5) * S;
      if (Math.abs(dx) > 90 || Math.abs(dy) > 90) continue;
      const q = (D.b[i] / 65535) * Math.PI,
        c = Math.cos(q),
        s = Math.sin(q);
      if (Math.abs(dx * c + dy * s) < D.a[i + 2] / 100 + r && Math.abs(dy * c - dx * s) < D.a[i + 3] / 100 + r) return true;
    }
    const p = D.poly?.p;
    let odd = false;
    if (p)
      for (let i = 0; i < p.length; i += 12) {
        const ax = p[i],
          ay = -p[i + 2],
          bx = p[i + 6],
          by = -p[i + 8];
        if (p[i + 1] < 1 && ay > v !== by > v && u < ax + ((v - ay) * (bx - ax)) / (by - ay)) odd = !odd;
      }
    if (odd) return true;
  }
  return false;
}
// the cells round this one
const round = (k) => {
  const [x, y] = k.split('_').map(Number);
  return [0, 1, -1].flatMap((i) => [0, 1, -1].map((j) => x + i + '_' + (y + j)));
};
// Laying out a cell takes up to 20 ms, on a phone four times that: so it is done in small steps (yield), a few of them in every picture
const whole = (job) => {
  let r;
  while (!(r = job.next()).done);
  return r.value;
};
export const net = (...a) => whole(netting(...a));
/** what stands along the roads of a cell; about: the cells round it that are there. { kinds: names, rows, said, boxes, gates, missed: boards and gates there is no room for } */
export const lay = (...a) => whole(laying(...a));
function* laying(k, me, about = [me]) {
  const { D, X, Y } = me,
    kinds = [],
    rows = [],
    said = [],
    boxes = [],
    gates = [],
    missed = [],
    joints = [],
    P = yield* netting(about, X, Y),
    mine = (L, c) => c === me,
    // only once, by the cell whose road it is
    free = (q) => !taken.has(q) || taken.get(q) === k,
    put = (kind, x, y, h, a, { size = [1, 1, 1], tint = [1, 1, 1], v = 0 } = {}) => {
      kinds.push(kind);
      rows.push(X + x - O.x, h, -(Y + y) - O.z, a, ...size, v, ...tint, Math.abs(Math.sin(x * 12.9 + y * 78.2)), 0, 0, 0, 0);
      return kinds.length - 1;
    },
    // so far to the left of the middle of the road
    left = (q, o) => [q.x - Math.sin(q.a) * o, q.y + Math.cos(q.a) * o],
    say = (row, block, say) => said.push({ row, block, say, key: '@x' + k, x: rows[row * 16], z: rows[row * 16 + 2], slot: 0 }),
    // where two tiles meet, both have the road for a little way
    tile = (E, N) => Math.floor((E + 25500) / 5000) + '_' + Math.floor((N + 30000) / 5000),
    home = tile(X, Y),
    inside = (x, y) => tile(X + x, Y + y) === home,
    // no post stands in another road at the same height
    clear = (x, y, h, L, by = 0.4) => !find(P, x, y, null, 12, (o, b, d, w) => o !== L && d < w + by && Math.abs(b - h) < 5);
  // posts under the lights
  for (const lamp of round(k).flatMap((c) => lamps?.get(c) || [])) {
    if (!free(lamp)) continue;
    yield;
    const [x, y, h] = [lamp[0] - X, lamp[1] - Y, lamp[2]],
      q = find(P, x, y, null, 14, (L, b, d, w, c) => mine(L, c) && L.c < 2.5 && Math.abs(b - h) < 1.6);
    if (!q || q.h < 2.5) continue;
    taken.set(lamp, k);
    const s = q.o < 0 ? -1 : 1,
      [px, py] = left(q, s * (q.w - 0.125));
    if (clear(px, py, q.h, q.L)) put('deckLamp', px, py, q.h, s > 0 ? q.a : q.a + Math.PI);
  }
  const here = (what) =>
      round(k)
        .flatMap((c) => by.get(c)?.[what] || [])
        .filter(free),
    fast = (L) => L.c < 0.5;
  for (const board of here('signs')) {
    yield;
    const [E, N, a, text] = board,
      q = find(P, E - X, N - Y, a, 14, (L, h, d, w, c) => mine(L, c) && fast(L) && !(L.f & 1));
    if (!q) continue;
    taken.set(board, k);
    // on a deck the mast stands on the parapet, else beside the road
    const [x, y] = left(q, q.w + (q.h > 0.9 ? -0.1 : 1.2));
    if (!clear(x, y, q.h, q.L)) {
      missed.push(['sign', E, N, 'no room']);
      continue;
    }
    say(put('overhead', x, y, q.h, q.a, { size: [1, 1, Math.max(1, Math.min(1.15, (q.w + 2.4) / 8))] }), 'guide', text);
    if (q.h < 0.9) boxes.push(X + x - O.x, -(Y + y) - O.z, q.a, 0.5, 0.5, q.h - 0.2, q.h + 8);
  }
  for (const stone of here('stones')) {
    yield;
    const [E, N, a, km] = stone,
      q = find(P, E - X, N - Y, a, 14, (L, h, d, w, c) => mine(L, c) && fast(L) && !(L.f & 1));
    if (!q) continue;
    taken.set(stone, k);
    if (q.h < 0.9) continue;
    const [x, y] = left(q, 0.125 - q.w);
    say(put('kmPlate', x, y, q.h, q.a), 'strip', { soi: ['', 'กม. ' + km] });
  }
  for (const gate of here('gates')) {
    yield;
    const [E, N, a, en, th] = gate,
      ramp = (L, h, d, w, c) => mine(L, c) && L.c < 2.5 && L.f & 1 && L.w < 13;
    let q = find(P, E - X, N - Y, a, 14, ramp),
      spots = null;
    if (!q) continue;
    taken.set(gate, k);
    const sides = q.w > 2.8 ? [-1, 1] : [-1],
      // up on a ramp there is no room beside it: then a little further back, where it is still on the ground
      fits = () => {
        spots = sides.map((s) => left(q, s * (q.w + 0.85)));
        return (
          q.h < 1 &&
          spots.every(([x, y], i) =>
            [-3.2, 0, 3.2].every((t) => {
              // the island from end to end, and the posts behind it
              const u = x + Math.cos(q.a) * t,
                v = y + Math.sin(q.a) * t,
                s = sides[i] * 0.9;
              return clear(u, v, q.h, q.L, 0.75) && !built(about, X, Y, u - Math.sin(q.a) * s, v + Math.cos(q.a) * s, 0.35);
            }),
          )
        );
      };
    let ok = fits();
    for (let i = 0; !ok && i < 9; i++) {
      const b = find(P, q.x - Math.cos(q.a) * 12, q.y - Math.sin(q.a) * 12, q.a, 6, ramp);
      if (!b || Math.hypot(b.x - q.x, b.y - q.y) < 3) break;
      q = b;
      ok = fits();
    }
    if (!ok) {
      missed.push(['gate', E, N, q.h < 1 ? 'no room' : 'too high']);
      continue;
    }
    const wide = sides.length > 1;
    const g = { x: X + q.x, y: Y + q.y, a: q.a, w: q.w, h: q.h, open: 0, arms: [] };
    say(put('tollRoof', q.x, q.y, q.h, q.a, { size: [1, 1, (q.w + 1.9) / 4.7] }), 'strip', { soi: [en, th] });
    sides.forEach((s, i) => {
      const [x, y] = spots[i],
        b = s < 0 ? q.a : q.a + Math.PI;
      put('tollBooth', x, y, q.h, b, { size: [-s, 1, 1] }); // on the left as in a mirror: the bumper towards those who come
      boxes.push(X + x - O.x, -(Y + y) - O.z, b, 3.5, 0.72, q.h - 0.2, q.h + 2.3);
      // the hinge: 1.9 m on from the middle of the island, by the kerb
      const u = 1.9,
        [hx, hy] = left({ x: q.x + Math.cos(q.a) * u, y: q.y + Math.sin(q.a) * u, a: q.a }, s * (q.w + 0.5));
      g.arms.push([hx, hy, b, (wide ? q.w + 0.35 : q.w * 2 + 0.3) / ARM]);
    });
    gates.push(g);
    // paint before it: bars that hum, and an arrow
    for (const [kind, back, size] of [
      ['hums', 9, [1, 1, q.w * 2 - 0.9]],
      ['hums', 23, [1, 1, q.w * 2 - 0.9]],
      ['laneArrow', 15.5, null],
    ]) {
      // prettier-ignore
      const b = find(P, q.x - Math.cos(q.a) * back, q.y - Math.sin(q.a) * back, q.a, 4, (L, h, d, w, c) => ramp(L, h, d, w, c) && h < 0.3 && Math.abs(w - q.w) < 0.5); // prettier-ignore
      if (!b) continue;
      for (const s of kind === 'laneArrow' && q.w > 3.4 ? [-0.5, 0.5] : [0]) {
        const [x, y] = left(b, s * b.w);
        put(kind, x, y, b.h, b.a, size ? { size } : undefined);
      }
    }
  }
  // walls where houses stand close to a deck, in lengths of some 200 m
  const homes = [];
  if (D.a) for (let i = 0; i < D.a.length; i += 4) homes.push((D.a[i] / 65535 - 0.5) * S, (D.a[i + 1] / 65535 - 0.5) * S);
  for (const L of D.cars) {
    if (!fast(L) || L.f & 1 || !L.h) continue;
    let d = 0;
    const hue = Math.abs(Math.round((X + L.x[0]) / 900 + (Y + L.y[0]) / 700)) % 3,
      tint = [[0.28, 0.42, 0.36], [0.42, 0.47, 0.5], [0.24, 0.34, 0.46]][hue]; // prettier-ignore
    for (let i = 1; i < L.x.length; i++) {
      const dx = L.x[i] - L.x[i - 1],
        dy = L.y[i] - L.y[i - 1],
        l = Math.hypot(dx, dy),
        n = Math.floor(l / PANEL);
      yield;
      if (Math.min(L.h[i], L.h[i - 1]) > 4 && n) {
        const a = Math.atan2(dy, dx),
          long = l / n / PANEL; // stretched a little, so that no gap is left
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n,
            q = { x: L.x[i - 1] + dx * t, y: L.y[i - 1] + dy * t, a },
            part = Math.floor((d + l * t) / 160);
          if (L.wall?.[0] !== part) {
            let near = 0;
            const [x, y] = left(q, L.w / 2 + 30);
            for (let m = 0; m < homes.length; m += 2) if (Math.abs(homes[m] - x) < 45 && Math.abs(homes[m + 1] - y) < 45) near++;
            L.wall = [part, near > 11];
          }
          if (!L.wall[1] || !inside(q.x, q.y)) continue;
          const [x, y] = left(q, L.w / 2 - 0.02),
            h = L.h[i - 1] + (L.h[i] - L.h[i - 1]) * t;
          if (!clear(x, y, h, L, 0.6)) continue; // where a way leaves
          put('soundWall', x, y, h, a, { size: [long, 1, 1], tint });
          rows[rows.length - 4] = (L.h[i] - L.h[i - 1]) / l; // along the slope
        }
      }
      d += l;
    }
    delete L.wall;
  }
  // joints between the spans
  for (const L of D.cars) {
    if (L.c > 2.4 || !L.h || L.f & 32) continue;
    yield;
    let to = SPAN / 2;
    for (let i = 1; i < L.x.length; i++) {
      const dx = L.x[i] - L.x[i - 1],
        dy = L.y[i] - L.y[i - 1],
        l = Math.hypot(dx, dy),
        up = (L.h[i] - L.h[i - 1]) / l;
      for (; to < l; to += SPAN) {
        const h = L.h[i - 1] + up * to,
          x = L.x[i - 1] + (dx * to) / l,
          y = L.y[i - 1] + (dy * to) / l;
        if (h < 2.5 || !inside(x, y)) continue;
        put('deckJoint', x, y, h, Math.atan2(dy, dx), { size: [1, 1, L.w - 0.5] });
        rows[rows.length - 4] = up;
        joints.push([X + x, Y + y, dx / l, dy / l, L.w / 2, h]);
      }
      to -= l;
    }
  }
  return { kinds, rows, said, boxes, gates, joints, missed };
}
// the one being laid out: { k, cell, steps, x and z of the frame it is laid in }
let job = null;
const begin = (k, cell) => ({ k, cell, x: O.x, z: O.z, steps: laying(k, cell, round(k).flatMap((c) => cells.get(c) || [])) }); // prettier-ignore
const forget = (k) => {
  for (const [q, c] of taken) if (c === k) taken.delete(q);
};
function further(most) {
  const { k, cell } = job,
    until = performance.now() + most;
  if (cells.get(k) !== cell || job.x !== O.x || job.z !== O.z) {
    forget(k);
    job = null; // gone meanwhile, or the frame has moved: from the start, when its turn comes
    return;
  }
  let r;
  while (!(r = job.steps.next()).done) if (performance.now() > until) return;
  job = null;
  build(k, cell, r.value);
}
function build(k, cell, { kinds, rows, said, boxes, gates, joints }) {
  done.set(k, gates);
  seams.set(k, joints);
  if (kinds.length) pile.set('@x' + k, { kinds: Uint16Array.from(kinds, pile.kind), rows: Float32Array.from(rows) });
  words.set('@x' + k, said);
  if (boxes.length) solid.add('@x' + k, { boxes });
  if (gates.length) swing(k, gates, cell.X, cell.Y);
}
// the arms as they are now. Copies can slope or lean, not turn: below 45 degrees the lying model slopes, above it the upright one leans
function swing(k, gates, X, Y) {
  const rows = [],
    kinds = [];
  for (const g of gates)
    for (const [x, y, a, long] of g.arms) {
      const up = g.open * g.open * (3 - 2 * g.open) * 1.48,
        steep = up > Math.PI / 4;
      kinds.push(pile.kind(steep ? 'tollArmUp' : 'tollArm'));
      rows.push(X + x - O.x, g.h + 1.02, -(Y + y) - O.z, a, 1);
      if (steep) rows.push(-Math.sin(up) * long, 1, 0, 1, 1, 1, 0.5, 0, -1 / Math.tan(up), 0, 0);
      else rows.push(1, Math.cos(up) * long, 0, 1, 1, 1, 0.5, 0, -Math.tan(up), 0, 0);
    }
  pile.set('@arm' + k, { kinds: Uint16Array.from(kinds), rows: Float32Array.from(rows) });
}
export function tick(dt, eye) {
  const E = eye.x + O.x,
    N = -(eye.z + O.z);
  if (job) further(2);
  else if ((wait -= dt) < 0) {
    wait = 0.5;
    const near = (c, r) => Math.hypot(c.X - E, c.Y - N) < r;
    for (const k of [...done.keys()]) if (!cells.has(k) || !near(cells.get(k), FAR)) drop(k);
    // the nearest first, one at a time
    let best = null,
      d = NEAR;
    for (const [k, c] of cells) {
      const q = Math.hypot(c.X - E, c.Y - N);
      if (q < d && !done.has(k)) ((best = k), (d = q));
    }
    if (best && !pile) {
      wait = 1e9;
      Promise.all([import('../th/roadside/pile.js'), import('../th/roadside/signs.js')]).then(
        ([p, s]) => ((pile = p), (words = s), (wait = 0)),
      );
    } else if (best) job = begin(best, cells.get(best));
  }
  for (const [k, gates] of done) {
    let moved = false;
    const c = cells.get(k);
    for (const g of gates) {
      if (Math.hypot(g.x - E, g.y - N) > 420) continue;
      const cx = Math.cos(g.a),
        cy = Math.sin(g.a),
        x = g.x - O.x,
        y = g.y + O.z;
      let want = 0;
      const sees = (v) => {
        const dx = v.x - x,
          dy = v.y - y,
          u = dx * cx + dy * cy;
        // a machine reads the pass of whoever comes: early enough for their speed
        if (u > -9 - Math.abs(v.v || 0) * 1.7 && u < 9 && Math.abs(dy * cx - dx * cy) < g.w + 1) want = 1;
      };
      if (driver.at) sees(driver.at);
      if (want && !g.open) hello = true;
      if (!want)
        for (const v of cars)
          if (Math.abs(v.x - x) < 60 && Math.abs(v.y - y) < 60) (sees(v), v.rx !== undefined && sees({ x: v.rx, y: v.ry, v: 0 }));
      const now = Math.max(0, Math.min(1, g.open + ((want ? 1 : -1) * dt) / 0.9));
      if (now !== g.open) ((g.open = now), (moved = true));
    }
    if (moved && c) swing(k, gates, c.X, c.Y);
  }
}
/** does the way from ax, az to bx, bz (scene metres, at height y) lead over a joint between two spans? */
export function seam(ax, az, bx, bz, y) {
  if (Math.hypot(bx - ax, bz - az) > 8) return false; // set down elsewhere
  for (const list of seams.values())
    for (const [E, N, c, s, w, h] of list) {
      const dx = bx + O.x - E,
        dy = -(bz + O.z) - N;
      if (dx > 14 || dx < -14 || dy > 14 || dy < -14 || Math.abs(y - h) > 1.5) continue;
      const u = dx * c + dy * s,
        before = (ax + O.x - E) * c + (-(az + O.z) - N) * s;
      if (u > 0 !== before > 0 && Math.abs(dy * c - dx * s) < w) return true;
    }
  return false;
}
/** has a gate just begun to lift for the player? once */
export const greeted = () => {
  const g = hello;
  hello = false;
  return g;
};
/** for tests and pictures */
export const all = () => done;
