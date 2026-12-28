// How far off the houses are when they arrive, while one flies along a street as fast as a car: for --js of tools/dev/fast/bench.cjs, on an unpacked page.
//   node tools/dev/fast/bench.cjs URL phone|desk --ways tools/dev/houses/drives.json --only fly --high 12 --secs 90 --js "$(cat tools/dev/houses/arrive.js)"
// Counts squares ahead of the eye only: metres to their nearest edge, for the built ones and for those built in full. Said in the row's list of errors
const { stats } = await import(new URL('js/th/houses/near.js', document.baseURI).href),
  got = { 1: [], 2: [] },
  eye = B.E.camera.position,
  way = [0, 0],
  last = [eye.x, eye.z];
setInterval(() => {
  const x = eye.x - last[0],
    z = eye.z - last[1],
    l = Math.hypot(x, z);
  if (l > 0.5 && l < 60) ((way[0] = x / l), (way[1] = z / l));
  [last[0], last[1]] = [eye.x, eye.z];
}, 500);
stats.there.push((x, z, detail) => {
  if (!window.__fast.on) return;
  const dx = x - eye.x,
    dz = z - eye.z;
  if (dx * way[0] + dz * way[1] < 25) return;
  got[detail].push(Math.hypot(Math.max(Math.abs(dx) - 25, 0), Math.max(Math.abs(dz) - 25, 0)));
});
setInterval(() => {
  if (!window.__fast.on) return;
  const say = (L) => (
    (L = [...L].sort((a, b) => a - b)),
    [0.05, 0.25, 0.5, 0.95].map((q) => L[Math.floor(L.length * q)]?.toFixed(0)) + ' m of ' + L.length
  );
  console.error(`arrive: built ${say(got[1])}; in full ${say(got[2])}`);
}, 28000);
