// What the animals' own work costs a frame, for stay.cjs with city.js: append  return await cost_({ lon, lat, hour, at: [dx, dy, dz], to: [dx, dy, dz] })
// The card is left out (a slow one makes the page wait inside any upload). Milliseconds of js/th/animals/index.js update() alone, a sixtieth of a second at a time over 15 s of the common clock: with the camera on them, with
// the camera turned round, and for somebody who comes from 400 m away at 50 km/h. The same course every time, so two versions can be compared.
window.cost_ = async ({ lon, lat, hour, at = [0, 1.7, 8], to = [0, 1, 0], sea = false, n = 900, come = true, wait = 6 }) => {
  const url = (p) => new URL(p, document.baseURI).href,
    M = await import(url('js/th/animals/index.js')),
    { geo } = await import(url('js/land/frame.js')),
    { w } = await import(url('js/th/animals/world.js')),
    cam = B.E.camera,
    [x, z] = w.scene(...geo(lon, lat)),
    y = sea ? 0 : w.ground(x, z);
  if (hour !== undefined) B.E.setHour(hour);
  const look = (ax, ay, az, bx, by, bz) => (cam.position.set(ax, ay, az), cam.lookAt(bx, by, bz), cam.updateMatrixWorld()),
    T0 = 31000000 + (hour ?? 12) * 3600,
    H = M.animals.hold,
    one = () => {
      H.t += 1 / 60;
      const t = performance.now();
      M.update(1 / 60, cam.position);
      return performance.now() - t;
    },
    run = async (n, step) => {
      const L = [];
      let big = 0, tris = 0, calls = 0, bodies = 0; // prettier-ignore
      for (let i = 0; i < n; i++) {
        step?.(i / 60);
        const m = one();
        L.push(m);
        if (m > 8) big++;
        const s = M.animals.stat;
        ((tris = Math.max(tris, s.tris)), (calls = Math.max(calls, s.calls)), (bodies = Math.max(bodies, s.bodies)));
        if (step) (B.E.stream(cam.position, cam.position), i % 4 || B.mods.play.update(1 / 15), i % 4 || B.mods.places?.update(1 / 15, cam.position)); // prettier-ignore
        if (step || i % 50 === 49) await new Promise((r) => setTimeout(r, step ? 3 : 0));
      }
      const all = L.reduce((a, b) => a + b, 0) / n;
      L.sort((a, b) => a - b);
      return `mean ${all.toFixed(3)} p99 ${L[floor_(n * 0.99)].toFixed(1)} max ${L[n - 1].toFixed(1)} over8 ${big} tris ${tris} calls ${calls} bodies ${bodies} small ${M.animals.stat.small}`;
    },
    floor_ = Math.floor,
    E = [x + at[0], y + at[1], z + at[2]],
    G = [x + to[0], y + to[1], z + to[2]],
    still = H.still,
    hold = H.t;
  H.still = false;
  H.t = T0;
  look(...E, ...G);
  B.C.ground ??= undefined;
  // places and streets come first
  for (let t = Date.now(); Date.now() - t < wait * 1000;) {
    B.E.stream(cam.position, cam.position);
    B.mods.play.update(0.05);
    B.mods.places?.update(0.05, cam.position);
    M.update(0.05, cam.position);
    await new Promise((r) => setTimeout(r, 20));
  }
  const out = {}, R = B.E.renderer, render = R.render; // prettier-ignore
  R.render = () => {};
  await run(200);
  H.t = T0;
  out.see = await run(n);
  look(...E, 2 * E[0] - G[0], 2 * E[1] - G[1], 2 * E[2] - G[2]);
  await run(100);
  H.t = T0;
  out.away = await run(n);
  if (come) {
    look(E[0], E[1] + 2000, E[2], ...G);
    one();
    const dx = E[0] - G[0], dz = E[2] - G[2], l = Math.hypot(dx, dz) || 1; // prettier-ignore
    out.come = await run(1700, (t) => {
      const d = Math.max(0, 400 - t * 14);
      look(E[0] + (dx / l) * d, E[1], E[2] + (dz / l) * d, ...G);
    });
  }
  R.render = render;
  ((H.still = still), (H.t = hold));
  return Object.entries(out).map(([k, v]) => k.padEnd(5) + v).join('\n'); // prettier-ignore
};
