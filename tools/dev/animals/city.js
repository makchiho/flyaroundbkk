// For stay.cjs on the city: go to a place, let it fill, find animals there.
//   await goto_(lon, lat, d, yaw, pit, y, hour)     await settle_(seconds)      seek: tools/dev/animals/seek.js
window.goto_ = async (lon, lat, d = 30, yaw = 30, pit = 12, y = 1, hour, n = 3) => {
  delete B.C.ground;
  const R = Math.PI / 180,
    [x, z] = B.ll(lon, lat);
  B.C.set({ x, z, y, d, yaw: yaw * R, pit: pit * R });
  if (hour !== undefined) B.E.setHour(hour);
  for (let k = 0; k < 80; k++) B.C.update(0.1);
  await fill_(12);
};
window.fill_ = async (s) => {
  const t = Date.now(),
    eye = B.E.camera.position,
    A = B.mods.animals;
  for (let k = 0; Date.now() - t < s * 1000; k++) {
    B.E.stream(eye, B.C.t);
    B.mods.play.update(0.05);
    B.mods.places?.update(0.05, eye); // temples and markets come only while they are asked for
    A.update(0.05, eye);
    await new Promise((r) => setTimeout(r, 20));
  }
};
window.draw_ = (n = 2) => {
  for (let i = 0; i < n; i++) tickStill(i ? 0 : 0.016);
};
window.who_ = (r = 300) => {
  const out = {};
  for (const q of B.mods.animals.near(B.C.t.x, B.C.t.z, r)) (out[q.kind] ??= []).push(`${q.doing}@${q.d.toFixed(0)}`);
  return JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.slice(0, 6).join(' ') + ` (${v.length})`])));
};
// the nearest of a kind in front of the camera, the animals' clock standing still: await find_('dog', { d: 3, yaw: 30, pit: 10, doing: ['sleep'], n: 0 })
window.find_ = async (kind, o = {}) => {
  const A = B.mods.animals,
    R = Math.PI / 180,
    hit = A.near(B.C.t.x, B.C.t.z, o.r || 280).filter((q) => q.kind === kind && (!o.doing || o.doing.includes(q.doing)))[
      o.n || 0
    ];
  if (!hit) return `no ${kind}; ${who_()}`;
  A.hold.t = Date.now() / 1000 - 1767225600;
  let b = hit;
  // the side from which no wall is in the way, as near as can be to the one asked for
  const solid = await import(new URL('js/play/solid.js', document.baseURI)),
    D = (o.d || 4) * 1.15,
    free = (y) => {
      const p = (o.pit ?? 10) * R,
        x = b.x + Math.sin(y * R) * Math.cos(p) * D,
        z = b.z + Math.cos(y * R) * Math.cos(p) * D;
      return solid.ray(b.x, b.y + 0.4, b.z, x, b.y + 0.4 + Math.sin(p) * D, z) >= 1;
    };
  if (!free(o.yaw ?? 30)) for (let k = 1; k < 24; k++) if (free((o.yaw ?? 30) + (k & 1 ? 15 : -15) * Math.ceil(k / 2))) { o.yaw = (o.yaw ?? 30) + (k & 1 ? 15 : -15) * Math.ceil(k / 2); break; } // prettier-ignore
  const aim = () => {
    b = A.near(b.x, b.z, 40).find((q) => q.id === hit.id) || b;
    B.C.set({ x: b.x, z: b.z, y: (o.up ?? 0.25) + b.y, d: o.d || 4, yaw: (o.yaw ?? 30) * R, pit: (o.pit ?? 10) * R });
    for (let i = 0; i < 3; i++) B.C.update(0.1);
    // nearer to the ground than the visitor's camera may go
    const p = (o.pit ?? 10) * R,
      y = (o.yaw ?? 30) * R,
      c = B.E.camera;
    B.C.ground = () => {
      c.position.set(b.x + Math.sin(y) * Math.cos(p) * (o.d || 4), b.y + (o.up ?? 0.25) + Math.sin(p) * (o.d || 4), b.z + Math.cos(y) * Math.cos(p) * (o.d || 4)); // prettier-ignore
      c.lookAt(b.x, b.y + (o.up ?? 0.25), b.z);
      c.updateMatrixWorld();
    };
    B.C.ground();
  };
  for (let i = 0; i < 40; i++) {
    aim();
    A.update(0.03, B.E.camera.position);
    await new Promise((r) => setTimeout(r, 20));
  }
  aim();
  draw_(o.frames || 2);
  A.hold.t = null;
  return `${b.id} ${b.doing} y ${b.y.toFixed(2)} ${JSON.stringify(A.stat)}`;
};
// goes to where the n-th nearest group of a kind lives; the small ones wake only when one is near
window.to_ = async (kind, n = 0, s = 6) => {
  const h = [...B.mods.animals.animals.squares.values()]
    .flatMap((q) => q.herds)
    .filter((h) => h.id === kind)
    .map((h) => [Math.hypot(h.x - B.C.t.x, h.z - B.C.t.z), h])
    .sort((a, b) => a[0] - b[0])[n]?.[1];
  if (!h) return 'no group of ' + kind;
  delete B.C.ground;
  B.C.set({ x: h.x, z: h.z, y: 1, d: 25, yaw: 0.5, pit: 0.3 });
  for (let k = 0; k < 40; k++) B.C.update(0.1);
  await fill_(s);
  return who_(60);
};
// a free eye at any point, looking at another, the animals' clock standing still: await eye_([x, y, z], [x, y, z])
window.eye_ = async (from, to, { frames = 2, wait = 1, fov, still = 1.5 } = {}) => {
  const c = B.E.camera,
    A = B.mods.animals;
  // the lens focuses on what is looked at
  B.C.set({ x: to[0], z: to[2], y: Math.max(0, to[1]), d: Math.hypot(...to.map((v, i) => v - from[i])), yaw: 0, pit: 0.2 });
  for (let i = 0; i < 3; i++) B.C.update(0.1);
  B.C.ground = () => {
    c.position.set(...from);
    c.lookAt(...to);
    if (fov) ((c.fov = fov), c.updateProjectionMatrix());
    c.updateMatrixWorld();
  };
  B.C.ground();
  const t = Date.now();
  while (Date.now() - t < wait * 1000) (A.update(0.03, c.position), await new Promise((r) => setTimeout(r, 20)));
  // which trees stand near enough to be more than pictures: a page that stands still asks only once, and they would be missing here
  // what streams in from here, or the wood round the eye may be missing; and the lens as js/play has it for those on foot
  if (still) await fill_(still);
  B.C.ground();
  B.mods.lens?.set({ dof: 0.12 });
  const { updateTrees } = await import(new URL('js/trees.js', document.baseURI));
  updateTrees(c.position, c, B.E.Q);
  draw_(frames);
  return JSON.stringify(A.stat);
};
