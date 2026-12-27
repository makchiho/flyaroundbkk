// Getting into a car and out again in the whole game, at its own pace: the game is played by its keys, only the camera is mine. In a page of
// stay.cjs 8812, PAGE='index.html?still&n=1&lite&at=100.5110,13.7395,160,0,25':
//   const t = await import('/hero/tools/dev/hero/inout.js'); await t.stage('sedan', 1, 100.5110, 13.7395, 160)     1 the right side, -1 the left
//   await t.at('in', .3)   the game goes on until that share of getting in (or 'out') has passed, then a picture is drawn; the shares go upwards
//   await t.drive(3)       some seconds of gas, brake, and the key to get out
let car, side, state_, veh;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function stage(id, s, lon, lat, yaw = 0) {
  if (!window.begin) (0, eval)(await (await fetch('/hero/tools/dev/drive/stage.js')).text());
  await begin(lon, lat, yaw);
  ({ state_ } = await import(new URL('js/play/drive.js', document.baseURI).href));
  veh = await import(new URL('js/play/vehicles.js', document.baseURI).href);
  if (play.mode !== 'foot') play.enter('foot', { x: play.me.x, z: play.me.z });
  side = s;
  const { x, z } = play.me,
    q = solid.street(x, z, 60) ?? { x, z, dx: 1, dz: 0 },
    a = Math.atan2(-q.dz, q.dx);
  veh.stands.length = 0;
  car = veh.leave({ id, x: q.x, z: q.z, a, look: { seed: 0.31 } });
  // to the right of the nose is (sin a, cos a)
  play.enter('foot', { x: q.x + Math.sin(a) * 2.6 * s - Math.cos(a) * 1.2, z: q.z + Math.cos(a) * 2.6 * s + Math.sin(a) * 1.2, y: car.y, yaw: Math.PI / 2 - a }); // prettier-ignore
  // the offer has to be this car's: one that is just driving by may be offered a moment longer
  const mine = () => {
    const v = veh.near(play.me.x, play.me.y, play.me.z, 4);
    return (
      v?.ride.v === car &&
      play.offer?.id === 'in' &&
      Math.abs(play.offer.d - Math.hypot(v.door[0] - play.me.x, v.door[2] - play.me.z)) < 0.1
    );
  };
  for (let k = 0; k < 600; k++) {
    if (k % 30 === 0) await settle(20);
    tick(1 / 30);
    if (mine() && k > 10) break; // others who stop there may be offered first
  }
  if (!mine()) throw new Error('no car offered: ' + play.offer?.id + ' ' + play.mode);
  play.offer.go();
  return state();
}
function look() {
  const c = Math.cos(car.a),
    s = Math.sin(car.a),
    at = [car.x + s * 0.75 * side - c * 0.1, car.y + 0.95, car.z + c * 0.75 * side + s * 0.1];
  E.camera.position.set(at[0] + s * 3.3 * side - c * 1.7, car.y + 1.75, at[2] + c * 3.3 * side + s * 1.7);
  E.camera.fov = 38;
  E.camera.closest = 0.05;
  E.camera.lookAt(...at);
  E.camera.updateMatrixWorld();
}
export async function at(phase, share) {
  for (let k = 0; k < 900; k++) {
    const o = play.mode === 'drive' ? state_() : null;
    if (o?.phase === phase && o.t / o.took >= share) break;
    if (phase === 'out' && share >= 1 && play.mode === 'foot') break;
    if (phase === 'in' && o?.phase === 'go') break;
    tick(1 / 60);
    if (k % 10 === 9) await wait(0);
  }
  const o = play.mode === 'drive' ? state_() : null;
  if (o) side = o.side || side; // out by the door the game has chosen
  look();
  await draw(5);
  return [play.mode, o?.phase, o && +(o.t / o.took).toFixed(2), o?.side, state().at].join(' ');
}
export async function drive(sec) {
  await go(0.6);
  await go(sec, { gas: 1 });
  await go(2.5, { brake: true });
  const from = [car.x, car.z];
  await go(0.1, { use: true });
  return [...from, JSON.stringify(state())].join(' ');
}
/** how far one is: "in", "go" or "out" */
export const phase = () => state_().phase;
