// The whole game, played on foot in Node on a card that draws nothing: half a minute until the city stands, then a minute of play takes seconds.
//   node tools/dev/walk/ingame.mjs lon,lat[,yaw] "js" "js" ...      each piece of js may await; what it returns is printed
// In reach: B (the page), E, C, play, walk, solid, camera, land, O and
//   await go(seconds, { move: [0, 1], run, jump, use, look: [degrees right, up] })   plays in steps of 1/30 s (FPS=60 before the command: 1/60)     state()   where one is
//   await settle()   until everything near has come      map(r, d)   a plan of what is solid, as in play.js      cost()   what a step takes, ms
import '../../test/dummy/files.mjs';
import { open } from '../../test/dummy/page.mjs';
const [at, ...todo] = process.argv.slice(2),
  [lon, lat, yaw] = at.split(',').map(Number),
  [lon0, lat0] = (process.env.OPEN || at).split(','), // far from Bangkok the page does not say that it is ready: OPEN=100.5335,13.7457, and one travels
  B = await open(`?still&n=1&lite&at=${lon0},${lat0},160,${yaw || 0},25,8`),
  { E, C, Tr } = B,
  m = await import('../../../js/play/index.js'),
  { play, walk, solid, camera, O } = m,
  { land } = await import('../../../js/land/index.js'),
  { updateMods } = await import('../../../js/mods.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  hand = { move: [0, 0], look: [0, 0] },
  RATE = +process.env.FPS || 30,
  took = [];
console.log(`the page stands after ${(performance.now() / 1000).toFixed(0)} s`);
play.read = () => Object.assign(play.input, { run: false, jump: false, use: false, view: false, lights: false, reset: false, brake: false, horn: false, kind: 'keys', gas: 0, back: 0, steer: 0 }, hand); // prettier-ignore
const step = (dt) => {
  const t = performance.now();
  updateMods(dt, E.camera.position);
  C.update(dt);
  E.stream(E.camera.position, C.t);
  Tr.update(dt, E.camera.position);
  E.camera.updateMatrixWorld();
  took.push(performance.now() - t);
};
const settle = async (most = 20000) => {
  const t = Date.now();
  for (let k = 0; Date.now() - t < most; k++) {
    updateMods(0, E.camera.position);
    E.stream(E.camera.position, C.t);
    await wait(3);
    if (k > 8 && !E.stat.want && E.idle()) return true;
  }
  return false;
};
const go = async (seconds, i = {}) => {
  const n = Math.max(1, Math.round(seconds * RATE)),
    { look = [0, 0], jump, use, ...held } = i;
  for (let k = 0; k < n; k++) {
    for (const q in hand) delete hand[q];
    Object.assign(hand, {
      move: [0, 0],
      ...held,
      jump: !!jump && !k,
      use: !!use && !k,
      look: look.map((v) => (v * Math.PI) / 180 / n),
    });
    step(1 / RATE);
    if (k % 5 === 4) await wait(0);
  }
  return state();
};
const state = () => {
  const { me } = play,
    f = (v) => +v.toFixed(2);
  return `${play.mode}${play.mode === 'foot' ? ':' + walk.body.mode : ''} at ${f(me.x)}, ${f(me.y)}, ${f(me.z)} yaw ${Math.round((me.yaw * 180) / Math.PI)} v ${f(Math.hypot(me.vx, me.vz))} on ${solid.ground(me.x, me.z, me.y).kind} arm ${f(camera.view.back)} offer ${play.offer?.id ?? '-'} ${play.offer?.en ?? ''}`;
};
const map = (r = 20, d = 1) => {
  const rows = [''],
    { me } = play;
  for (let z = -r; z <= r; z += d) {
    let l = '';
    for (let x = -r * 1.6; x <= r * 1.6; x += d) {
      const [px, pz] = [me.x + x, me.z + z],
        g = solid.ground(px, pz, me.y);
      if (Math.hypot(x, z) < d * 0.6) l += '@';
      else if (Math.hypot(...solid.push(px, pz, 0.12, Math.max(g.y, me.y - 0.5) + 0.5, 1.2).slice(0, 2)) > 0) l += '#';
      else l += g.water !== null ? '~' : g.y > me.y + 1 ? g.kind[0].toUpperCase() : g.kind[0];
    }
    rows.push(l);
  }
  return rows.join('\n');
};
const cost = () => {
  const a = took.slice(-600).sort((p, q) => p - q);
  return `${a.length} steps: middle ${a[a.length >> 1].toFixed(2)} ms, one in twenty over ${a[Math.floor(a.length * 0.95)].toFixed(2)}, worst ${a.at(-1).toFixed(1)}`;
};
Object.assign(globalThis, { B, E, C, play, walk, solid, camera, land, O, go, settle, state, map, cost, wait, took, step, hand });
const [X, N] = (await import('../../../js/land/frame.js')).geo(lon, lat),
  [x, z] = m.toScene(X, N);
play.enter('foot', { x, z, ...(at.split(',').length > 2 && { yaw: (yaw * Math.PI) / 180 }) });
for (let k = 0; k < 40 && !(walk.body.time > 0 && k > 3); k++) (await settle(1500), await go(0.1));
console.log(state());
for (const js of todo)
  try {
    console.log('>', js.slice(0, 90), '\n ', await (0, eval)(`(async()=>{${js}})()`));
  } catch (e) {
    console.log('FAIL', e.stack.split('\n').slice(0, 4).join(' | '));
  }
if (!globalThis.STAY) process.exit(0); // another tool goes on with it: watch.mjs
