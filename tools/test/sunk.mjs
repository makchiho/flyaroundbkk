// node tools/test/sunk.mjs : in the whole game without a picture, a car, a bus and a scooter at the bottom of a lake and of the sea, with no road near and
// nowhere they have driven before: a few seconds later they stand on dry ground and drive. About a minute and a half. Says `sunk ok`
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
const js = `
const js = (f) => import('file://' + process.cwd() + '/js/' + f),
  { state_ } = await js('play/drive.js'), F = await js('land/frame.js'), out = [];
for (const [E1, N1, ride] of [[13565.4, -25201.3, 'sedan'], [-237547.9, -655579.8, 'bus'], [-197518.6, -525456.9, 'sedan'], [196014.7, -195295.1, 'scooter']]) {
  const [x, z] = F.toScene(E1, N1);
  play.me.y = solid.bare(x, z) || 0;
  play.enter('drive', { x, z, yaw: 0, ride, sudden: true, again: true, firm: true });
  for (let k = 0; k < 1500 && !(k > 5 && play.ride && state_()?.phase === 'go' && solid.ready(play.me.x, play.me.z, 60)); k++) (await go(1 / 30), await wait(4));
  const w = solid.wet(...F.toScene(E1, N1)) ?? 0;
  if (Math.hypot(...F.toCountry(play.me.x, play.me.z).map((v, i) => v - [E1, N1][i])) < 5000) play.ride.put(...((p) => [p[0], w + 0.3, p[1]])(F.toScene(E1, N1)), 0);
  await go(6, { gas: 0 });
  const y = play.me.y, wet = solid.wet(play.me.x, play.me.z);
  out.push([ride, wet !== null && wet - y > 0.4 ? 'WET' : 'dry', +(y - solid.ground(play.me.x, play.me.z, y + 1).y).toFixed(2)].join(' '));
}
return 'RESULT ' + JSON.stringify(out);`;
const r = spawnSync(process.execPath, ['tools/dev/walk/ingame.mjs', '98.9867,18.7883', js], { encoding: 'utf8', cwd: new URL('../../', import.meta.url).pathname, maxBuffer: 1e8 }), // prettier-ignore
  line = /RESULT (\[.*\])/.exec(r.stdout.split('\n').at(-2) + r.stdout.slice(-2000));
assert(line, 'no answer: ' + (r.stdout + r.stderr).slice(-1500));
const all = JSON.parse(line[1]);
assert.equal(all.length, 4);
for (const l of all) assert(/ dry /.test(l) && Math.abs(+l.split(' ')[2]) < 0.6, 'still in the water: ' + all.join(', '));
console.log('sunk ok: ' + all.join(', '));
