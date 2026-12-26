// Balloons of the morning, without pictures: node tools/test/transit-balloons.mjs
import { FIELDS, where, lands } from '../../js/th/transit/balloons.js';
let bad = 0,
  most = 0,
  high = 0,
  far = 0,
  near = 1e9;
const fault = (...m) => bad++ < 20 && console.log('  FAULT', ...m);
const dt = 0.5;
for (const f of FIELDS) {
  const was = new Map();
  for (let t = 5e6; t < 5e6 + 7200; t += dt) {
    const all = [];
    for (let i = 0; i < f.n; i++) {
      const p = {};
      if (!where(f, i, t, p)) {
        const w = was.get(i);
        if (w && w.up > 1.5) fault('goes in the air', i, w.up);
        was.delete(i);
        continue;
      }
      const w = was.get(i);
      if (!w && t > 5e6 && p.up > 1) fault('comes out of the air', i, p.up);
      if (w) {
        const v = Math.hypot(p.E - w.E, p.N - w.N) / dt;
        if (v > 3.5) fault('drifts too fast', i, v.toFixed(2));
        if (Math.abs(p.up - w.up) / dt > 4) fault('climbs too fast', i, ((p.up - w.up) / dt).toFixed(2));
      }
      was.set(i, p);
      all.push(p);
      high = Math.max(high, p.up);
      far = Math.max(far, Math.hypot(p.E - f.E, p.N - f.N));
      const [e, n] = lands(f, i, p.n);
      if (p.k > 0.9995 && Math.hypot(p.E - e, p.N - n) > 3) fault('lands elsewhere', i);
    }
    most = Math.max(most, all.length);
    for (let a = 0; a < all.length; a++)
      for (let b = 0; b < a; b++)
        near = Math.min(near, Math.hypot(all[a].E - all[b].E, all[a].N - all[b].N, all[a].up - all[b].up));
  }
}
if (near < 19) fault('they touch', near.toFixed(1));
console.log(`up to ${most} at once, ${high.toFixed(0)} m high, ${far.toFixed(0)} m away, never nearer than ${near.toFixed(1)} m`);
console.log(bad ? bad + ' faults' : 'all well');
process.exit(bad ? 1 : 0);
