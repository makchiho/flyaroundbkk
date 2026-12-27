// Where a new car is set down (room() in js/play/vehicles.js) on the wide roads near a place: node tools/dev/walk/ingame.mjs lon,lat "$(cat tools/dev/walk/newcars.js)"
// A car on a small lane beside a wide road is called BAD here, though it is not.
const net = await import('../../../js/traffic/net.js');
const V = await import('../../../js/play/vehicles.js');
const { KEEP } = await import('../../../js/place.js');
await settle(9000);
const X = play.me.x,
  Z = play.me.z;
const o = [];
const wide = new Map();
for (const l of net.edges.values())
  for (const e of l)
    if (e.c < 3.1 && e.w >= 6 && !(e.over && Math.max(...e.over) > 2.5)) {
      const i = e.X.length >> 1;
      const x = (e.X[i] + e.X[Math.max(0, i - 1)]) / 2,
        z = -(e.Y[i] + e.Y[Math.max(0, i - 1)]) / 2;
      const d = Math.hypot(x - X, z - Z);
      if (d < 260 && e.len > 25) wide.set(e, { x, z, d });
    }
const picked = [];
for (const [e, p] of [...wide].sort((a, b) => a[1].d - b[1].d))
  if (!picked.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 30)) picked.push({ ...p, e });
let good = 0,
  n = 0;
for (const p of picked.slice(0, 6))
  for (const dx of [0, 9]) {
    const x = p.x + dx,
      z = p.z;
    const s = V.room('sedan', x, z, null);
    n++;
    if (!s) {
      o.push('none');
      continue;
    }
    let best = null;
    for (const l of net.edges.values())
      for (const e of l) {
        if (e.c >= 5 || (e.over && Math.max(...e.over) > 2.5)) continue;
        const q = net.on(e, s.x, -s.z);
        if (q && (!best || Math.abs(q.o) - e.w / 2 < best.k)) best = { k: Math.abs(q.o) - e.w / 2, q, e };
      }
    const g = solid.ground(s.x, s.z, s.y + 0.5).kind;
    if (!best) {
      o.push('no street of the traffic there');
      continue;
    }
    const one = best.e.f & 2,
      a = Math.atan2(Math.sin(s.a - best.q.a), Math.cos(s.a - best.q.a));
    const along = Math.cos(a);
    const side = best.q.o * KEEP;
    const right = one ? along > 0 : along > 0 ? side > 0 : side < 0;
    const inlane = best.k < -0.9;
    const ok = right && inlane && Math.abs(along) > 0.95 && g === 'asphalt';
    if (ok) good++;
    else
      o.push(
        `BAD ${s.x.toFixed(0)},${s.z.toFixed(0)} class ${best.e.c.toFixed(1)} width ${best.e.w.toFixed(1)} ${one ? 'one way' : 'both ways'} off middle ${best.q.o.toFixed(1)} along ${along.toFixed(2)} ${g}`,
      );
  }
return '\n' + good + ' of ' + n + ' good on ' + picked.length + ' wide roads near\n' + o.slice(0, 12).join('\n');
