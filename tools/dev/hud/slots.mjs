// Which places round spot.START and spot.LANE are as good as the two themselves: everybody who is online begins there, and not inside one another.
//   node tools/dev/hud/slots.mjs      some seconds
import '../../test/dummy/files.mjs';
import { open } from '../../test/dummy/page.mjs';
const { E, C } = await open('?still&n=1&lite&at=100.5338,13.7457,300,0,60,8'),
  { play, solid } = await import('../../../js/play/index.js'),
  { toScene } = await import('../../../js/land/frame.js'),
  { hooks } = await import('../../../js/hooks.js'),
  { updateMods } = await import('../../../js/mods.js'),
  spot = await import('../../../js/play/spot.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let k = 0; k < 6000 && !(hooks.groundY && play.ctx); k++)
  (updateMods(0, E.camera.position), E.stream(E.camera.position, C.t), await wait(5));
for (const [name, [e, n, yaw], sides, from, to, step] of [
  ['START', spot.START, [-2.4, -1.2, 0, 1.2], -30, 60, 3],
  ['LANE', spot.LANE, [0], -40, 140, 10],
]) {
  for (const side of sides) {
    const row = [];
    for (let d = from; d <= to; d += step) {
      const E1 = e + Math.sin(yaw) * d + Math.cos(yaw) * side,
        N1 = n + Math.cos(yaw) * d - Math.sin(yaw) * side,
        [x, z] = toScene(E1, N1);
      solid.load?.(x, z, 40);
      for (let i = 0; i < 400 && !solid.ready(x, z, 8); i++) (E.stream(E.camera.position, C.t), await wait(5));
      const y = solid.ground(x, z, solid.bare(x, z) + 0.5).y;
      if (name === 'START') row.push(d + ':' + (solid.ready(x, z, 6) ? spot.faults({ x, y, z }, yaw) : '?'));
      else {
        const q = solid.street(x, z, 12);
        row.push(`${d}: off ${q?.off.toFixed(1)} of ${q?.half.toFixed(1)}, turn ${(Math.atan2(q?.dx, -q?.dz) - yaw).toFixed(2)}, ${solid.ground(x, z, y + 0.3).kind}, in the way ${solid.inside(x, z, 2.2, y + 0.5, 1.1).length}`);
      }
    }
    console.log(name, 'side', side, name === 'START' ? row.join(' ') : '\n  ' + row.join('\n  '));
  }
}
process.exit(0);
