// node tools/dev/sukhothai/afloat.mjs : stands one on each of the houses afloat of Uthai Thani, do their walls stop one, and does one get from the
// bank down the steps onto the raft? In the whole page without pictures, with the solids of the game.
await import('../../test/dummy/files.mjs');
const { open } = await import('../../test/dummy/page.mjs'),
  { place } = await import('../../../js/th/sakae-krang/place.js'),
  { rafts, LONG, WATER } = await import('../../../js/th/sakae-krang/lay.js'),
  { DECK, DEEP } = await import('../../../js/th/sakae-krang/raft.js'),
  { of } = await import('../../../js/th/sakae-krang/index.js');
const B = await open(`?still&n=2&lite&at=${place.lon},${place.lat},200,0,30,3`),
  solid = await import('../../../js/play/solid.js'),
  { play } = await import('../../../js/play/index.js'),
  { standing } = await import('../../../js/th/index.js');
let hand = {};
play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false, view: false, reset: false, steer: 0, gas: 0, back: 0, kind: 'keys' }, hand); // prettier-ignore
const go = async (s, h = {}) => {
  hand = h;
  for (let k = 0; k < s * 30; k++) (tick(1 / 30), k % 5 === 4 && (await new Promise((r) => setTimeout(r, 1))));
  hand = {};
};
play.enter('foot', { x: B.ll(place.lon, place.lat)[0], z: B.ll(place.lon, place.lat)[1], yaw: 0 });
let P = null;
for (let k = 0; k < 900 && !((P = standing.get(place.id)) && !P.rough && P.solid); k++)
  (await go(0.1), await new Promise((r) => setTimeout(r, 15)));
const camera = await import('../../../js/play/camera.js'),
  at = (q, x, z) => P.toScene(...of(q, x, z));
let stood = 0, stopped = 0, down = 0; // prettier-ignore
const bad = [], stuck = []; // prettier-ignore
{
  const [x, z] = at(rafts()[0], 3, 3.3); // the floors come when one is near
  play.enter('foot', { x, z, y: P.y0, yaw: 0 });
  await go(2);
}
for (const [i, q] of rafts().entries()) {
  const [x, z] = at(q, 3, 3.3),
    y = P.y0 + WATER + DECK;
  play.enter('foot', { x, z, y: y + 0.3, yaw: 0 });
  await go(0.3);
  play.enter('foot', { x, z, y: y + 0.3, yaw: 0 });
  await go(0.4);
  const on = Math.abs(play.me.y - y) < 0.25;
  stood += on;
  const [a, b] = at(q, 0, 5), [c, d] = at(q, 0, -5), hit = solid.ray(a, y + 1, b, c, y + 1, d) < 1; // prettier-ignore
  stopped += hit;
  // from the bank down the steps
  const s = (q.r[1] - 0.5) * (LONG[q.k] - 4),
    [e, f] = at(q, s, -DEEP / 2 - 9.6),
    [u, v] = at(q, s, -DEEP / 2 + 0.3);
  play.enter('foot', { x: e, z: f, y: solid.ground(e, f, P.y0 + 6).y + 0.2, yaw: 0 });
  await go(0.2);
  let left = 99;
  for (let k = 0; k < 60 && left > 0.5; k++) {
    camera.view.yaw = Math.atan2(u - play.me.x, -(v - play.me.z));
    await go(0.2, { move: [0, 1] });
    left = Math.hypot(u - play.me.x, v - play.me.z);
  }
  const there = left < 0.6 && Math.abs(play.me.y - y) < 0.3;
  down += there;
  if (!there)
    stuck.push(
      [
        i,
        q.k,
        q.bank,
        'left ' + left.toFixed(1),
        'y ' + (play.me.y - y).toFixed(2),
        'bank ' + (solid.ground(e, f, P.y0 + 6).y - y).toFixed(1),
      ].join(' '),
    );
  if (!on || !hit) bad.push([i, q.k, q.bank, +(play.me.y - y).toFixed(2), hit]);
}
console.log({ rafts: rafts().length, stood, stopped, down }, bad.slice(0, 12), stuck, solid.stat);
process.exit(bad.length ? 1 : 0);
