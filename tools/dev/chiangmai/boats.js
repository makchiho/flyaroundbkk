// Can every boat trip of the stories be made? Fills the water from where a trip begins, in the open page (hands.cjs js "$(cat boats.js)"):
// one line for each trip whose end is not on the same water
const imp = (f) => import(new URL(f, document.baseURI).href),
  { toScene } = await imp('js/land/frame.js'),
  P = (await imp('js/play/missions/places.js')).default,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  out = [];
const list = [];
for (const f of ['story/bangkok', 'story/north', 'story/isan', 'story/east', 'story/south', 'story/end', 'side/north', 'side/isan', 'side/centre', 'side/coast', 'side/small'])
  try { for (const m of (await imp(`js/play/missions/${f}.js`)).default) list.push(m); } catch {} // prettier-ignore
for (const m of list) {
  let from = null;
  for (const s of m.steps) {
    const to = s.to ?? s.at ?? s.spec?.at;
    if (typeof to !== 'string' || !P[to]) continue;
    if (s.do === 'go' && P[to][2] === 'water' && from && P[from][2] === 'water') {
      const [a, b] = [P[from], P[to]],
        far = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (far < 9000) {
        const cell = Math.max(6, far / 220),
          pad = Math.max(500, far * 0.5),
          x0 = Math.min(a[0], b[0]) - pad, y0 = Math.min(a[1], b[1]) - pad, // prettier-ignore
          w = Math.ceil((Math.max(a[0], b[0]) + pad - x0) / cell),
          h = Math.ceil((Math.max(a[1], b[1]) + pad - y0) / cell),
          seen = new Uint8Array(w * h),
          at = (p) => [Math.floor((p[0] - x0) / cell), Math.floor((p[1] - y0) / cell)];
        play.jump((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { mode: 'foot', yaw: 0 });
        // the water comes with the land: until the beginning is wet, twenty seconds at most, and then a little
        for (let i = 0, n = 0; i < 200 && n < 25; i++) {
          await T.run(0.1);
          await wait(60);
          if (solid.wet(...toScene(a[0], a[1])) !== null) n++;
        }
        const [bx, by] = at(b), Q = [at(a)]; // prettier-ignore
        let ok = false, n = 0; // prettier-ignore
        while (Q.length && !ok) {
          const [x, y] = Q.pop();
          if (x < 0 || y < 0 || x >= w || y >= h || seen[y * w + x]) continue;
          seen[y * w + x] = 1;
          const [sx, sz] = toScene(x0 + (x + 0.5) * cell, y0 + (y + 0.5) * cell);
          if (n && solid.wet(sx, sz) === null) continue;
          n++;
          if (Math.abs(x - bx) < 2 && Math.abs(y - by) < 2) ok = true;
          Q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
        }
        out.push(`${ok ? 'ok ' : 'NO '} ${m.id} ${from} > ${to} ${Math.round(far)} m, ${n} cells of ${cell.toFixed(0)} m`);
      }
    }
    from = to;
  }
}
return out.join('\n');
