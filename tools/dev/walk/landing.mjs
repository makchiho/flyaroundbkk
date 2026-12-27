// From the air down to the player, in the real game without a picture: is the camera ever inside something, does it pass through something,
// does it jump, and how long until the player stands?
//   node tools/dev/walk/landing.mjs lon,lat x,y,z,X,Z ...    camera at x,y,z over X,Z, scene metres; "far" for y: a jump from the map. FPS=1: one step
//   a second by the clock, else as fast as it goes. Every start is a new one; the first happens before the houses have come.
import '../../test/dummy/files.mjs';
import { open } from '../../test/dummy/page.mjs';
const [at, ...starts] = process.argv.slice(2),
  B = await open(`?still&n=1&lite&at=${at},300,0,60,8`),
  { E, C, Tr } = B,
  { play, solid, camera } = await import('../../../js/play/index.js'),
  { updateMods } = await import('../../../js/mods.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  slow = +process.env.FPS === 1,
  f = (v) => +v.toFixed(1);
await wait(500);
play.ctx.still = false;
play.read = () =>
  Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, view: false, kind: 'keys' });
let said = 0;
play.on('hint', (w) => (said++, console.log('  says', w.en)));
for (const s of starts) {
  const [x, y, z, X, Z] = s.split(',').map((v) => (v === 'far' ? NaN : +v));
  play.enter('map');
  await wait(50);
  E.camera.position.set(x, y || 5000, z);
  E.camera.rotation.set(-0.5, 0, 0);
  let stood = 0,
    down = 0,
    was = null,
    inside = 0,
    through = 0,
    far = 0,
    steep = 0,
    front = 0,
    n = 0;
  play.enter('foot', { x: X, z: Z, again: true });
  const t0 = performance.now(),
    seen = [];
  for (let k = 0; k < (slow ? 90 : 6000) && (!down || k < down + 5); k++) {
    updateMods(0, E.camera.position);
    updateMods(slow ? 0.1 : 1 / 30, E.camera.position);
    C.update(slow ? 0.1 : 1 / 30);
    E.stream(E.camera.position, C.t);
    Tr.update(slow ? 0.1 : 1 / 30, E.camera.position);
    const p = E.camera.position,
      q = [p.x, p.y, p.z];
    n++;
    const hit = solid.inside(...[q[0], q[2]], 0.1, q[1] - 0.1, 0.2);
    if (hit.length)
      (inside++, inside < 4 && console.log('  inside at', q.map(f).join(' '), hit[0].constructor.name, hit[0].kind));
    if (was) {
      const d = Math.hypot(q[0] - was[0], q[1] - was[1], q[2] - was[2]);
      far = Math.max(far, d);
      if (d > 0.01 && solid.ray(...was, ...q, 0) < 1)
        (through++, through < 4 && console.log('  through', was.map(f).join(' '), '->', q.map(f).join(' ')));
    }
    if (stood && !down) {
      const m = play.me,
        d = Math.hypot(q[0] - m.x, q[1] - m.y - 1.5, q[2] - m.z);
      if (d < 6) ((steep = Math.min(steep, E.camera.rotation.x)), (front += (q[0] - m.x) * Math.sin(m.yaw) - (q[2] - m.z) * Math.cos(m.yaw) > 0.3)); // prettier-ignore
    }
    was = q;
    if (!stood && play.offer !== undefined && Math.hypot(play.me.x - X, play.me.z - Z) > 0 && play.body.time > 0 && k > 1) ((stood = (performance.now() - t0) / 1000), seen.push('stands')); // prettier-ignore
    if (stood && !down && Math.hypot(q[0] - camera.view.x, q[1] - camera.view.y, q[2] - camera.view.z) < 0.01) down = k;
    if (seen.length < 40 && (slow || k % 15 === 0 || (stood && !down && k % 6 === 0))) seen.push(q.map(f).join(' '));
    await wait(slow ? 1000 : 4);
  }
  console.log(`${s}: ${n} frames, stands after ${stood.toFixed(1)} s, down after ${((performance.now() - t0) / 1000).toFixed(1)} s at ${[play.me.x, play.me.y, play.me.z].map(f)}; inside ${inside}, through ${through}, largest step ${f(far)} m; in the last 6 m it looks down by ${((-steep * 180) / Math.PI).toFixed(0)} degrees at most, ${front} frames in front of the player`); // prettier-ignore
  console.log('  ' + seen.join(' | '));
}
process.exit(0);
