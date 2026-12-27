// The barriers at the mouths of a street that is closed to traffic (closed.js): concrete ones painted black and white, as the city puts them
// out for its walking streets, with room at either side for people. They stand where the graph of the traffic says that a way leads in.
// Nobody drives in, but whoever is inside when the street closes, or got into something there, gets out: before them they swing open like a gate.
import { edges, at } from './net.js';
import { O } from '../land/frame.js';
import { land } from '../land/index.js';
import * as solid from '../play/solid.js';
import { driver, loose } from './sim.js';
const KEY = '@shut',
  LONG = 3, // of one barrier
  IN = 3.5; // so far from the junction, and never on the carriageway of a street across
const WIDE = 1.35, // how far they swing, radians
  SWING = 1.3; // seconds
let pile = null,
  stands = false,
  gates = []; // { x, y (north), ix, iy: the way in, half: of its width, h, many, size, open: 0 .. 1, want }
/** one barrier after the other of a gate that is open so far: [x, height, z, yaw, size] in the scene */
function leaves(g) {
  const turn = g.open * g.open * (3 - 2 * g.open) * WIDE,
    out = [];
  for (let k = 0; k < g.many; k++) {
    const o = (k - (g.many - 1) / 2) * LONG * g.size,
      // each half hangs at its end of the row, a single one at the left
      end = o > 0.01 ? 1 : -1,
      d = g.half - o * end, // from the hinge
      c = Math.cos(turn) * -end,
      s = Math.sin(turn),
      // across the street to the left of the way in is -iy, ix; they open outwards
      ux = -g.iy * c - g.ix * s,
      uy = g.ix * c - g.iy * s,
      x = g.x - g.iy * g.half * end + ux * d,
      z = -(g.y + g.ix * g.half * end + uy * d);
    out.push([x, Math.max(g.h, land.at(x, z)), z, Math.atan2(uy, ux), g.size]);
  }
  return out;
}
/** metres from the middle line of a street */
const off = ({ X, Y }, x, y) => {
  let best = 1e9;
  for (let i = 1; i < X.length; i++) {
    const dx = X[i] - X[i - 1],
      dy = Y[i] - Y[i - 1],
      t = Math.max(0, Math.min(1, ((x - X[i - 1]) * dx + (y - Y[i - 1]) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(X[i - 1] + dx * t - x, Y[i - 1] + dy * t - y));
  }
  return best;
};
/** Puts them where they belong now. The streets about have changed, or some have been closed or opened */
export function place() {
  for (let i = 0; i < gates.length; i++) solid.remove(KEY + i);
  gates = [];
  const mouth = (e, n) => {
    const about = (m) => [...new Set([...m.out, ...m.in].map((w) => w.e))].filter((f) => f !== e);
    const others = about(n).filter((f) => !f.shut === !!e.shut);
    // the first piece of a closed street may be a short one inside a wide junction: then on the next
    for (let k = 0; k < 4 && e.shut && e.len < IN + 3; k++) {
      const m = n === e.a ? e.b : e.a,
        on = about(m).filter((f) => f.shut);
      if (on.length !== 1) break;
      [e, n] = [on[0], m];
      others.push(...about(m).filter((f) => !f.shut));
    }
    const w = e.ways[0],
      spot = (p) => at(w, (n === e.a) === w.dir > 0 ? p : e.len - p, 0, [0, 0, 0, 0]),
      // nor on the street at the other end, where the piece is short
      last = e.shut ? e.len - 1 : e.len - Math.max(0, ...about(n === e.a ? e.b : e.a).map((f) => f.w / 2 + 1)),
      // from end to end it is clear of the streets that meet here
      half = e.w / 2 - 0.8,
      free = ([x, y, , a]) =>
        others.every((f) =>
          [-1, 0, 1].every((k) => off(f, x - Math.sin(a) * half * k, y + Math.cos(a) * half * k) > f.w / 2 + 0.6),
        );
    let p = Math.max(1, Math.min(IN + 2, last));
    while (p + 0.5 < Math.min(last, 16) && !free(spot(p))) p += 0.5;
    const q = spot(p),
      many = Math.max(1, Math.round((e.w - 1.6) / LONG)),
      size = (e.w - 1.6) / (many * LONG),
      // into a closed street leads away from its end, out of an open one towards the junction half-way along the closed one
      way = (e.X[0] - q[0]) ** 2 + (e.Y[0] - q[1]) ** 2 < (e.X.at(-1) - q[0]) ** 2 + (e.Y.at(-1) - q[1]) ** 2 ? 1 : -1,
      a = q[3] + (w.dir * way * (e.shut ? 1 : -1) > 0 ? 0 : Math.PI);
    gates.push({ x: q[0], y: q[1], h: q[2], ix: Math.cos(a), iy: Math.sin(a), half: (many * LONG * size) / 2, many, size, open: 0, want: 0 }); // prettier-ignore
  };
  for (const l of edges.values())
    for (const e of l) {
      if (!e.shut) continue;
      for (const n of [e.a, e.b]) {
        const all = new Set([...n.out, ...n.in].map((w) => w.e)),
          own = [...all].filter((f) => f.shut);
        // at the end of the closed street across it, half-way along it across whatever comes in from the side
        if (own.length === 1) all.size > 1 && mouth(e, n);
        else if (own[0] === e) for (const f of all) if (!f.shut && f.len > 6) mouth(f, n);
      }
    }
  for (const [e, n] of loose()) mouth(e, n);
  if (!gates.length && !stands) return;
  stands = gates.length > 0;
  pile?.drop(KEY);
  if (!stands) return;
  gates.forEach(block);
  import('../th/roadside/pile.js').then((m) => {
    pile = m;
    show();
  });
}
const block = (g, i) => solid.add(KEY + i, { boxes: leaves(g).flatMap(([x, y, z, a, k]) => [x, z, a, (LONG / 2) * k, 0.3, y - 0.3, y + 0.82]) }); // prettier-ignore
function show() {
  pile?.drop(KEY);
  if (!stands || !pile) return;
  const spots = gates.flatMap(leaves),
    rows = new Float32Array(spots.length * pile.ROW);
  spots.forEach(([x, y, z, a, k], i) => rows.set([x, y, z, a, k, 1, 1, 0, 1, 1, 1, 0.5, 0, 0, 0, 0], i * pile.ROW));
  pile.set(KEY, { kinds: new Uint16Array(spots.length).fill(pile.kind('jersey')), rows });
}
/** Lets out whoever drives towards one from inside, and shuts it behind them */
export function tick(dt) {
  let moved = false;
  const { at: d } = driver;
  gates.forEach((g, i) => {
    const s = d ? (d.x - g.x) * g.ix + (d.y - g.y) * g.iy : 99,
      o = d ? Math.abs((d.y - g.y) * g.ix - (d.x - g.x) * g.iy) : 99,
      near = o < g.half + 4;
    if (!g.want) {
      // from inside and towards it, or already in between
      if (near && s > -0.6 && s < 9 && (s < 0.6 || Math.cos(d.an) * g.ix + Math.sin(d.an) * g.iy < -0.3)) {
        g.want = 1;
        solid.remove(KEY + i);
      }
    } else if (!near || Math.abs(s) > 11) g.want = 0;
    if (g.open === g.want) return;
    g.open = g.want ? Math.min(1, g.open + dt / SWING) : Math.max(0, g.open - dt / SWING);
    if (!g.open) block(g, i);
    moved = true;
  });
  if (moved) show();
}
/** where they stand and how far each is open, for the test */
export const list = () => gates;
