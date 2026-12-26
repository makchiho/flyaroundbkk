// The person somewhere in the country, for postcards, in a page that stays open (stay.cjs):
//   PORT=8812 PAGE='index.html?still&n=1&lite&w=rain&at=100.5095,13.7408' W=800 H=450 tools/dev/hero/s.sh city \
//     "const c=await import('/hero/tools/dev/hero/city.js');await c.take({...})"
// take({ go: [lon, lat], x, z, hour, wear, state, v, t, face, wet, ride, cam: { yaw, pit, d, up, side, fov, look: [x, y, z] }, n })
// or with ride: 'scooter', speed, steer, lean, seat: as in js/play/hero/test-ride.js
//   by: metres east and south of `go`. x, z: metres of the scene (without them the point of `go`); cam.yaw: 0 behind the person, 180 in front; d metres from the point `up`
//   above the feet, pushed `side` metres to the right in the picture. Returns where it stands and what the frame cost.
const { E, C, Tr, THREE, ll } = window.B,
  at = (f) => import(new URL(f, document.baseURI).href),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hero = await at('js/play/hero/index.js'),
  { updateMods } = await at('js/mods.js'),
  solid = await at('js/play/solid.js');
window.E = E;
let begun = false,
  worn = '',
  hour = -1;
const focus = new THREE.Vector3();
export async function settle(most = 300, least = 8) {
  for (let k = 0; k < most; k++) {
    updateMods(0.02, E.camera.position); // some time has to pass, or no place is ever brought
    E.stream(E.camera.position, C.t);
    await wait(25);
    if (k > least && !E.stat.want && E.idle()) break;
  }
}
export async function take(o) {
  if (!begun) (await hero.init?.(), (begun = true));
  let [x, z] = o.x !== undefined ? [o.x, o.z] : ll(...o.go);
  const by = o.by ?? [0, 0];
  x += by[0];
  z += by[1];
  const c = { yaw: 0, pit: 6, d: 3, up: 1.3, side: 0, fov: 40, ...o.cam },
    face = ((o.face ?? 0) * Math.PI) / 180, // 0 north, 90 east
    v = o.v ?? 0;
  if (o.go || o.far) (C.set({ x, z, y: 2, d: 60, yaw: 0, pit: 0.3 }), C.update(0.1), await settle(900, 160));
  if (o.x === undefined) [x, z] = ll(...o.go).map((q, i) => q + by[i]); // the middle of the scene may have moved
  solid.load(x, z, 60);
  for (let k = 0; k < 80 && !solid.ready(x, z, 12); k++) await wait(50);
  if (hour !== o.hour && o.hour) E.setHour((hour = o.hour));
  const base = hero.OUTFITS.find((q) => q.id === (o.wear?.id ?? o.wear)) ?? hero.OUTFITS[0],
    look = { ...base.look, ...(typeof o.wear === 'object' ? o.wear : {}) };
  delete look.id;
  if (worn !== JSON.stringify(look)) (await hero.look(look), (worn = JSON.stringify(look)));
  const y = o.y ?? solid.ground(x, z, o.high ?? 60).y,
    s = { vx: Math.sin(face) * v, vz: -Math.cos(face) * v, wet: o.wet ?? 0, look: o.look, ...o.state },
    steps = Math.round((o.t ?? 1.5) * 60);
  const wheels = await at('js/play/hero/test-ride.js');
  if (!o.ride) wheels.away();
  if (o.ride) {
    const where = new THREE.Matrix4().makeRotationY(Math.PI / 2 - face).setPosition(x, y, z),
      ride = wheels.stage({ ...o, where });
    for (let i = 0; i <= steps; i++) hero.sit(ride, 1 / 60, o.seat ?? 0, { look: o.look, ...o.state });
  } else
    for (let i = 0; i <= steps; i++) {
      const u = (i - steps) / 60;
      hero.place(x + s.vx * u, y, z + s.vz * u, face);
      hero.pose(s, 1 / 60);
    }
  hero.show(true);
  const a = face + (c.yaw * Math.PI) / 180,
    b = (c.pit * Math.PI) / 180,
    // from the camera to the person, seen from above
    f = [Math.sin(a), -Math.cos(a)];
  focus.set(x - f[1] * c.side * -1, y + c.up, z + f[0] * c.side * -1);
  E.camera.fov = c.fov;
  E.camera.closest = 0.05;
  E.camera.position.set(focus.x - f[0] * Math.cos(b) * c.d, focus.y + Math.sin(b) * c.d, focus.z - f[1] * Math.cos(b) * c.d);
  E.camera.lookAt(focus);
  E.camera.updateMatrixWorld();
  await settle(o.go || o.far ? 300 : 12);
  Tr.update(0.05, E.camera.position);
  window.B.mods.lens?.set?.({ focus: c.focus ?? c.d * 1.2, dof: c.dof ?? 0.35 }); // as js/play/index.js does, but on the person
  E.forget?.();
  for (let k = 0; k < (o.n ?? 6); k++) {
    updateMods(k ? 0.001 : 0.016, E.camera.position);
    E.frame(k ? 0.001 : 0.016, focus, c.d);
    await wait(0);
  }
  return {
    at: [x, y, z].map((q) => +q.toFixed(2)),
    on: solid.ground(x, z, y + 1).kind,
    calls: E.stat.calls,
    tris: E.stat.tris | 0,
  };
}
