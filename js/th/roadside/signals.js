// Traffic lights at the junctions round the eye, in step with the cars (js/traffic/net.js) and with the figures that count the seconds down.
// Junctions that somebody has modelled bring their own.
import * as THREE from 'three';
import { hooks } from '../../hooks.js';
import { cutLand } from '../../cut.js';
import * as net from '../../traffic/net.js';
import * as sim from '../../traffic/sim.js';
import * as pile from './pile.js';
const PAIRS = 24, // junctions at a time, two numbers each: one for either axis
  REACH = 700;
export const uniform = { value: Array.from({ length: PAIRS * 2 }, () => new THREE.Vector2(0, -1)) };
let at = null,
  known = null,
  seen = [],
  tick = 0;
export function init() {
  hooks.shift.push(() => (at = null));
}
// Where land rises the streets know their height above the sea, on the plain only that of a bridge above the ground: whatever is well above
// the land is taken as it is, everything else stands on the land
const height = (x, y, up) => {
  const land = cutLand(x, -y);
  return up > land + 1.5 ? up : land;
};
// Of two carriageways the right edge of one can lie on the other: nobody puts a post there
const driven = (e, x, y) => {
  for (const l of net.edges.values())
    for (const q of l) {
      if (q === e || Math.abs(q.X[0] - x) > q.len + 20 || Math.abs(q.Y[0] - y) > q.len + 20) continue;
      const r = net.on(q, x, y);
      if (r && Math.abs(r.o) < q.w / 2 - 0.2) return true;
    }
  return false;
};
function place(eye) {
  at = { x: eye.x, z: eye.z };
  known = net.junctions;
  seen = known
    .map((J) => [Math.hypot(J.x - eye.x, J.y + eye.z), J])
    .filter(([d, J]) => d < REACH && !(J.hero >= 0))
    .sort((a, b) => a[0] - b[0])
    .slice(0, PAIRS);
  const rows = [],
    kinds = [];
  const put = (kind, way, p, o, slot) => {
    const [x, y, up, t] = net.at(way, p, o);
    if (kind === 'signal2' && driven(way.e, x, y)) return;
    kinds.push(pile.kind(kind));
    rows.push(x, height(x, y, up), -y, t, 1, 1, 1, slot, 1, 1, 1, 0.5, 0, 0, 0, 0);
  };
  seen.forEach(([, J], i) => {
    for (const w of J.app) {
      const half = w.e.w / 2 + 0.7,
        slot = i * 2 + w.grp;
      // at the stop line, on the left of those who wait; on wide roads a second one on their right
      put('signal', w, w.len - w.stop + 0.8, w.dir * half, slot);
      if (w.e.w > 9 && w.e.ways.length === 1) put('signal2', w, w.len - w.stop + 0.8, -w.dir * half, slot);
      for (const z of w.zebra) {
        if (z.of || w.e.zebraDone === known) continue;
        const n = Math.max(2, Math.round(w.e.w / 2));
        for (let k = 0; k < n; k++) {
          const [x, y, up, t] = net.at(w, z.s, ((k + 0.5) / n - 0.5) * w.e.w);
          kinds.push(pile.kind('zebra'));
          rows.push(
            x,
            height(x, y, up) + 0.03,
            -y,
            t + Math.PI / 2,
            w.e.w / n / 2,
            1,
            (z.half * 2) / 3,
            0,
            1,
            1,
            1,
            0.5,
            0,
            0,
            0,
            0,
          );
        }
      }
      w.e.zebraDone = known;
    }
  });
  if (kinds.length) pile.set('signals', { kinds: Uint16Array.from(kinds), rows: Float32Array.from(rows) });
  else pile.drop('signals');
}
export function update(eye) {
  if (!at || known !== net.junctions || Math.hypot(at.x - eye.x, at.z - eye.z) > 120) place(eye);
  if (tick++ % 6) return;
  const t = sim.clock;
  seen.forEach(([, J], i) => {
    const u = (((t + J.off) % J.cycle) + J.cycle) % J.cycle,
      s = J.cycle * J.share;
    for (const g of [0, 1]) {
      const w = J.app.find((q) => q.grp === g);
      if (!w) continue;
      // seconds until it changes: green until three before the end of the turn, then amber, then all wait
      const state = net.light(w, t),
        v = g ? u - s : u,
        T = g ? J.cycle - s : s,
        left = state === 2 ? T - 6 - v : state === 1 ? T - 3 - v : ((g ? s : J.cycle) - u + J.cycle) % J.cycle;
      uniform.value[i * 2 + g].set(state, left);
    }
  });
}
