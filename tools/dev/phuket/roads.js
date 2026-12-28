// Run in the open game with hand.cjs js "$(sed s/@ID@/patong/ tools/dev/phuket/roads.js)": which fixed things stand on the lanes round a place. 'free' is right.
const id = '@ID@',
  R = 170;
const D = [0, 0, 0];
const s0 = T.spot(id, 0, 0);
const hit = [];
const land = (await import(new URL('js/land/index.js', document.baseURI).href)).land;
for (let x = -R; x <= R; x += 1.5)
  for (let z = -R; z <= R; z += 1.5) {
    const p = T.spot(id, x, z),
      s = solid.street(...p, 8);
    if (!s || s.half < 2.4) continue;
    const d = Math.hypot(s.x - p[0], s.z - p[1]);
    if (d > s.half - 0.9) continue;
    const y = solid.ground(...p, land.at(...p) + 1.2).y;
    if (
      [0.4, 0.9].some(
        (h) =>
          solid.ray(p[0] - 0.7, y + h, p[1], p[0] + 0.7, y + h, p[1], 0, true) < 1 ||
          solid.ray(p[0], y + h, p[1] - 0.7, p[0], y + h, p[1] + 0.7, 0, true) < 1,
      )
    )
      hit.push([x, z, s.half]);
  }
const g = [];
const u = new Set();
for (let i = 0; i < hit.length; i++) {
  if (u.has(i)) continue;
  const st = [i];
  u.add(i);
  const m = [];
  while (st.length) {
    const k = st.pop();
    m.push(hit[k]);
    for (let j = 0; j < hit.length; j++)
      if (!u.has(j) && Math.abs(hit[j][0] - hit[k][0]) < 3.1 && Math.abs(hit[j][1] - hit[k][1]) < 3.1) {
        u.add(j);
        st.push(j);
      }
  }
  const xs = m.map((q) => q[0]),
    zs = m.map((q) => q[1]);
  g.push([m.length, `${Math.min(...xs)}..${Math.max(...xs)} ${Math.min(...zs)}..${Math.max(...zs)} h${m[0][2].toFixed(1)}`]);
}
return (
  id +
  ': ' +
  (g
    .sort((a, b) => b[0] - a[0])
    .slice(0, 25)
    .map((q) => q.join('x '))
    .join(' | ') || 'free')
);
