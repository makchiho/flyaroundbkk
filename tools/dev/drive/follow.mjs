// follows the lanes of the real street net through the old town, no other traffic: does anything stand in the way, does it hold the road?
import { map } from './map.mjs';
import { play, solid, walk, V, Tr, X, Z, go, tell, drive, city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href;
const { runPlain } = await import(D + 'hooks.js');
const sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js');
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
sim.focus(X, -Z, 900, 0);
const ways = [];
for (const l of net.edges.values()) for (const e of l) for (const w of e.ways) if (w.lanes.some((l) => !l.moto)) ways.push(w);
const want = +(process.argv[3] || 45) / 3.6,
  id = process.argv[2] || 'sedan';
let seed = +(process.argv[4] || 1);
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let bumps = 0,
  where = [];
play.on('bump', (p) => {
  if (p > 0.12) {
    bumps++;
    where.push([p.toFixed(2), (play.me.x - X).toFixed(0), (play.me.z - Z).toFixed(0)].join(' '));
  }
});
let shown = 0,
  falls = 0;
play.on('fall', () => falls++);
const point = (w, p) => {
  const l = w.lanes.filter((l) => !l.moto),
    o = l[l.length >> 1].o;
  return net.at(w, Math.max(0.1, Math.min(w.len - 0.1, p)), o, [0, 0, 0, 0]);
};
for (let run = 0; run < 3; run++) {
  let w = ways
      .map((w) => [Math.hypot(w.e.X[0] - X, w.e.Y[0] + Z) + rnd() * 120 - w.len, w])
      .filter((q) => q[1].len > 60)
      .sort((a, b) => a[0] - b[0])[run * 3][1],
    p = 4;
  const q = point(w, p),
    n = point(w, p + 4);
  solid.load(q[0], -q[1], 60);
  play.enter('foot', { x: X, z: Z });
  play.enter('drive', { ride: id, x: q[0], z: -q[1], y: 0.05, yaw: Math.atan2(n[0] - q[0], n[1] - q[1]) });
  runPlain();
  go(0.4);
  runPlain();
  if (play.mode !== 'drive') {
    console.log('no');
    continue;
  }
  shown = 0;
  let next = null,
    way = 0,
    worst = 0,
    stuck = 0,
    top = 0,
    t0 = bumps,
    sum = 0,
    cnt = 0,
    done = 0;
  const pick = () => {
    const out = (w.to.out || []).filter((o) => o.e !== w.e && o.lanes.some((l) => !l.moto));
    return out[Math.floor(rnd() * out.length)] || null;
  };
  next = pick();
  for (let i = 0; i < 30 * 75; i++) {
    const m = play.me,
      r = drive.state_().rig,
      v = r.speed;
    // where along the way
    let best = 1e9,
      bp = p;
    for (let s = p - 3; s < p + 10; s += 0.5) {
      const a = point(w, s),
        d = Math.hypot(a[0] - m.x, a[1] + m.z);
      if (d < best) {
        best = d;
        bp = s;
      }
    }
    p = bp;
    if (p > w.len - 6 && next) {
      w = next;
      p = 0;
      next = pick();
      way++;
    } else if (p > w.len - 8 && !next) break;
    const ahead = 5 + Math.abs(v) * 0.55;
    let a = p + ahead < w.len || !next ? point(w, p + ahead) : point(next, p + ahead - w.len);
    let far = point(w, p + ahead * 2.2);
    if (p + ahead * 2.2 > w.len && next) far = point(next, p + ahead * 2.2 - w.len);
    const wrap = (q) => q - 2 * Math.PI * Math.round(q / 2 / Math.PI),
      yaw = Math.atan2(a[0] - m.x, a[1] + m.z),
      e = wrap(yaw - m.yaw),
      bend = Math.abs(wrap(Math.atan2(far[0] - m.x, far[1] + m.z) - m.yaw));
    const vt = Math.min(want, want / (1 + bend * 3.2));
    go(1 / 30, {
      steer: Math.max(-1, Math.min(1, e * 2.2)),
      gas: v < vt ? Math.min(1, (vt - v) * 0.6 + 0.15) : 0,
      back: v > vt + 1.5 ? Math.min(1, (v - vt) * 0.25) : 0,
    });
    if (play.mode !== 'drive') break;
    worst = Math.max(worst, best);
    sum += best;
    cnt++;
    top = Math.max(top, v);
    done += Math.abs(v) / 30;
    if (Math.abs(v) < 0.5) stuck++;
    else stuck = 0;
    if (stuck > 60) {
      if (!shown) {
        shown = 1;
        console.log(
          map(solid, m.x, m.z, 11, 0.5, m.y, [m.x, m.z], (x, z) => {
            for (let s = 0; s < w.len; s += 0.5) {
              const a = point(w, s);
              if (Math.abs(a[0] - x) < 0.26 && Math.abs(a[1] + z) < 0.26) return true;
            }
          }),
        );
      }
      console.log('  stuck at', (m.x - X).toFixed(0), (m.z - Z).toFixed(0), 'way', w.e.w.toFixed(1), 'class', w.e.c);
      go(0.04, { reset: true });
      stuck = 0;
    }
  }
  console.log(
    id,
    'run',
    run,
    'ways',
    way,
    'metres',
    done.toFixed(0),
    'top',
    (top * 3.6).toFixed(0),
    'off the line',
    (sum / cnt).toFixed(2),
    'worst',
    worst.toFixed(1),
    'bumps',
    bumps - t0,
    'falls',
    falls,
  );
}
console.log(where.slice(0, 24).join(' | '));
process.exit(0);
