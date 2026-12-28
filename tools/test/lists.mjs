// node tools/test/lists.mjs [start: lon,lat,dist,yaw,pitch,height] : after a far jump, and after a sudden turn, whatever stands in view with a shadow is
// drawn itself as well. Runs the whole page on a card that draws nothing, frame by frame in the order of the live loop, and counts for every
// kind of prop the copies that are only a shadow: in the frame of the jump itself that may be so, in the second after it no longer.
import assert from 'node:assert/strict';
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const B = await open(`?still&n=2&lite&at=${process.argv[2] || '100.4985,13.7530,300,0,30,8'}`),
  { E, C } = B,
  { hooks } = await import('../../js/hooks.js'),
  { updateMods } = await import('../../js/mods.js'),
  seen = new Set(),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
hooks.props.push((p) => seen.add(p));
const frame = async () => {
    C.update(0.016);
    E.stream(E.camera.position, C.t);
    updateMods(0.016, E.camera.position);
    B.Tr.update(0.016, E.camera.position);
    E.frame(0.016, C.t, C.d);
    await wait(1);
  },
  settle = async () => {
    for (let i = 0, still = 0; i < 6000 && still < 40; i++) {
      await frame();
      still = E.stat.want || !E.idle() ? 0 : still + 1;
    }
  },
  // copies in the picture that throw a shadow and are not in the list that is drawn
  ghosts = () => {
    const m = E.camera.matrixWorldInverse.elements,
      f = E.camera.projectionMatrix.elements;
    let all = 0,
      bad = 0;
    for (const p of seen) {
      if (!p.all || !p.sg?.instanceCount) continue; // (some kinds throw none)
      const drawn = new Set(),
        o = p.buf.array;
      for (let i = 0; i < p.g.instanceCount; i++) drawn.add(o[i * 12] + ' ' + o[i * 12 + 1] + ' ' + o[i * 12 + 2]);
      for (let i = 0, a = p.all.array; i < p.sg.instanceCount; i++) {
        const [x, y, z] = [a[i * 12], a[i * 12 + 1], a[i * 12 + 2]],
          w = -(m[2] * x + m[6] * y + m[10] * z + m[14]);
        if (w < 1 || w > p.range * 0.8 || Math.abs((f[0] * (m[0] * x + m[4] * y + m[8] * z + m[12])) / w) > 1 || Math.abs((f[5] * (m[1] * x + m[5] * y + m[9] * z + m[13])) / w) > 1) continue; // prettier-ignore
        all++;
        if (!drawn.has(x + ' ' + y + ' ' + z)) bad++;
      }
    }
    return [all, bad];
  };
let wrong = 0;
const set = (lon, lat, yaw, d = 300) => {
  const [x, z] = B.ll(lon, lat);
  C.set({ x, z, y: 8, d, yaw: (yaw * Math.PI) / 180, pit: 0.45 });
  for (let k = 0; k < 80; k++) C.update(0.1);
};
await settle();
for (const [name, ...to] of [['nowhere, before the first cells of a list came anew', 100.514, 13.74, 200], ['jump of 2 km', 100.5, 13.75, 20], ['turn about', 100.5, 13.75, 200], ['jump of 4 km', 100.53, 13.735, 90], ['back again', 100.514, 13.74, 250]]) { // prettier-ignore
  set(...to);
  const L = [];
  for (let i = 0; i < 8; i++) (await frame(), L.push(ghosts()));
  await settle();
  const end = ghosts();
  console.log(name.padEnd(54), 'shadows alone in frames 1 to 8:', L.map((q) => q[1]).join(' '), ' settled:', end[1], 'of', end[0]);
  wrong += end[1] + L.slice(6).reduce((n, q) => n + q[1], 0);
}
assert(seen.size > 5, 'no props seen');
assert(!wrong, 'shadows of things that are not drawn');
console.log('lists ok');
process.exit();
