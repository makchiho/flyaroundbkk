// Only sky, light and land, for quick pictures (S/tools/page.js) and for looking around: drag to turn, WASD to walk, Q and E for the height.
//   js/land/test.html?at=lon,lat&up=1.7&yaw=0&pit=0&h=17
// In the console or from the tool: await look({ lon, lat | E, N, up, yaw, pit, h }), yaw in degrees from north, clockwise, pit upwards
import * as E from '../engine.js';
import * as THREE from 'three';
import { O, geo, frameOf } from './frame.js';
import { land } from './index.js';
import * as show from './show.js';
import * as stream from './stream.js';
const P = new URLSearchParams(location.search),
  R = Math.PI / 180,
  num = (k, d) => (P.has(k) ? +P.get(k) : d),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(E.Q, {
  near: P.has('phone') ? 1700 : 2500,
  load: 100,
  trees: 700,
  shadow: 1024,
  tier: 1,
  mirror: true,
  keen: !P.has('live'),
});
const eye = { x: 0, z: 0, up: 1.7, yaw: 0, pit: 0, far: 60 },
  focus = new THREE.Vector3();
function pose() {
  const y = Math.max(land.at(eye.x, eye.z), land.water(eye.x, eye.z) ?? -1e9) + eye.up,
    a = eye.yaw * R,
    b = eye.pit * R,
    dx = Math.sin(a) * Math.cos(b),
    dz = -Math.cos(a) * Math.cos(b),
    // the point looked at: where the view meets the ground, or so many metres ahead
    d = Math.min(eye.far, b < -0.02 ? eye.up / Math.sin(-b) : 1e9);
  E.camera.position.set(eye.x, y, eye.z);
  E.camera.lookAt(eye.x + dx, y + Math.sin(b), eye.z + dz);
  focus.set(eye.x + dx * d, y + Math.sin(b) * d, eye.z + dz * d);
  return d;
}
let dist = 60,
  camera = null; // ?lens: the weather and the film camera of the game (js/mod/), so that the picture is as bright as it will be there

export async function look(o) {
  if (o.at) [o.lon, o.lat] = o.at;
  if (o.lon !== undefined) [o.E, o.N] = geo(o.lon, o.lat);
  if (o.E !== undefined) {
    const [x, z] = frameOf(o.E, o.N);
    if (x !== O.x || z !== O.z) E.shift(x, z);
    eye.x = o.E - x;
    eye.z = -o.N - z;
  }
  for (const k of ['up', 'yaw', 'pit', 'far']) if (o[k] !== undefined) eye[k] = o[k];
  if (o.fov) E.camera.fov = o.fov;
  if (o.day) E.setDay(o.day);
  if (o.h) E.setHour(o.h);
  if (camera) {
    camera.weather.set(o.w || 'clear', 0);
    camera.lens.focusOn(o.focus || 200);
  }
  let still = 0;
  for (let i = 0; i < 1500 && still < 4; i++) {
    dist = pose();
    E.stream(E.camera.position, focus);
    await wait(15);
    still = E.idle() ? still + 1 : 0;
  }
  for (let i = 0; i < (o.n ?? 6); i++) {
    dist = pose();
    camera?.weather.update(i ? 0 : 0.016, E.camera.position);
    E.frame(i ? 0 : 0.016, focus, dist);
    await wait(0);
  }
  console.log(
    JSON.stringify({
      y: +E.camera.position.y.toFixed(1),
      kind: land.kind(eye.x, eye.z),
      water: land.water(eye.x, eye.z),
      ...show.stat,
      ...stream.stat,
      tris: E.stat.tris,
      calls: E.stat.calls,
    }),
  );
}
await E.init(document.getElementById('c'), true);
if (P.has('lens')) {
  camera = { weather: await import('../mod/weather.js'), lens: await import('../mod/lens.js') };
  await camera.weather.init({ still: true });
  await camera.lens.init();
}
// nothing hangs overhead here: a map of one dot, wide open
const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
E.camera.fov = 60;
Object.assign(window, { look, E, land, THREE, O, show, stream });
if (P.has('live')) {
  E.Q.keen = false;
  const keys = new Set(),
    [lon, lat] = (P.get('at') || '98.95,18.8').split(',').map(Number);
  addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('pointermove', (e) => e.buttons && ((eye.yaw -= e.movementX * 0.15), (eye.pit += e.movementY * 0.15)));
  addEventListener('resize', () => E.resize(innerWidth, innerHeight));
  await look({ lon, lat, up: num('up', 1.7), yaw: num('yaw', 0), pit: num('pit', 0), h: num('h', 16) });
  let t0 = performance.now();
  const go = (t) => {
    requestAnimationFrame(go);
    const dt = Math.min(0.1, (t - t0) / 1000),
      v = Math.max(4, eye.up * 1.5) * dt * (keys.has('shift') ? 6 : 1),
      f = keys.has('w') - keys.has('s'),
      r = keys.has('d') - keys.has('a'),
      a = eye.yaw * R;
    t0 = t;
    eye.x += (Math.sin(a) * f + Math.cos(a) * r) * v;
    eye.z += (-Math.cos(a) * f + Math.sin(a) * r) * v;
    eye.up = Math.max(1.7, eye.up * Math.exp((keys.has('e') - keys.has('q')) * dt * 1.5));
    dist = pose();
    E.stream(E.camera.position, focus);
    E.frame(dt, focus, dist);
  };
  requestAnimationFrame(go);
}
document.title = 'ready';
