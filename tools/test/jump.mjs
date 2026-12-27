// node tools/test/jump.mjs : do the trees round the eye stand soon after a jump across the country? They share a worker with the colours of the
// ground, which are at it for ten seconds and more, and must not wait for the last of them. The page is set up without a browser.
import './dummy/files.mjs';
import assert from 'node:assert/strict';
const { open } = await import('./dummy/page.mjs'),
  { E, C } = await open('?still&n=1&at=98.3053,7.7624,60,0,20,2&h=12&live'),
  { land } = await import('../../js/land/index.js'),
  { stat } = await import('../../js/land/forest.js'),
  { geo, O } = await import('../../js/land/frame.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 100; i++) {
  E.stream(E.camera.position, C.t);
  await wait(20);
}
for (const at of [
  [101.72669, 16.8602],
  [98.849, 19.1348],
]) {
  const [e, n] = geo(...at),
    x = e - O.x,
    z = -n - O.z,
    t0 = performance.now(),
    past = () => (performance.now() - t0) / 1000;
  C.set({ x, z, y: 0, d: 60, yaw: 0, pit: 0.1 });
  for (let k = 0; k < 80; k++) C.update(0.1);
  let stood = 0,
    ground = 1;
  while (!stood && past() < 40) {
    E.stream(E.camera.position, C.t);
    await wait(20);
    // the scene may have been measured anew meanwhile
    const here = [e - O.x, -n - O.z];
    if (land.planted(...here) && stat.trees > 1000) [stood, ground] = [past(), land.share(...here)];
  }
  console.log(
    `${at}: ${stat.trees} trees round the eye after ${stood.toFixed(1)} s, with ${(ground * 100).toFixed()} % of the ground there`,
  );
  assert(stood, 'no trees round the eye');
  assert(ground < 0.98, 'the trees waited for the last of the ground');
}
console.log('jump ok');
process.exit(0);
