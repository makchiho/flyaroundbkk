// One place by itself, with the light, the sky and the weather of the game: js/th/view.html?place=NAME
//   &empty nobody in the picture
//   &land=1 the real land instead of a level lawn, with the map's houses and roads for &load=700 metres round it, &quick draw only when told by snap(),
//   &h=17.2 the hour, &w=clear|haze|rain|storm
// For S/tools/page.js: functions on the window, all may be awaited
//   look(x, y, z, distance, turn = 0, tilt = 12, field = 45)  looks at a point of the place from so far; turn 0: from the front (+z), 90: from its right
//   eye(x, y, z, tx, ty, tz, field)   from one point to another        walkTo(x, z, tx, tz)   the same at the height of a person's eyes
//   show(name)   another place in the same page, on the same lawn
//   hour(h)   weather(kind)   level(0 | 1 | 2 | null)   everything at one level, or by distance as in the game      stats()
import * as THREE from 'three';
import * as E from '../engine.js';
import { runJobs, jobs, hooks } from '../hooks.js';
import { land } from '../land/index.js';
import { updateProps } from '../props.js';
import { updateTrees, growing } from '../trees.js';
import { updateLights } from '../lights.js';
import * as weather from '../mod/weather.js';
import * as people from '../mod/people.js';
import * as yipeng from './lanna/yipeng.js';
import { O, frameOf, toScene } from '../land/frame.js';
import { Place, geometry } from './kit/place.js';
import { Shape } from './kit/mesh.js';
import { CHUNKS, patterns } from './kit/shade.js';
import { site } from './site.js';
const q = new URLSearchParams(location.search),
  name = q.get('place') || 'swatches',
  cv = document.querySelector('#c'),
  note = document.querySelector('#n'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const target = new THREE.Vector3();
let P,
  empty = false,
  far = 60,
  moving = false;
async function boot() {
  const { place, build } = await import(`./${name}/index.js`);
  const s = site(place),
    [x, z] = frameOf(s.E, s.N);
  if (!q.has('land')) Object.assign(O, { x, z });
  Object.assign(E.Q, {
    mirror: true,
    tier: 0,
    keen: true,
    near: 2000,
    load: +(q.get('load') || 700),
    trees: 900,
    jobs: 60,
    ...(q.has('live') ? {} : { shadow: 2048 }),
  });
  await E.init(cv, true);
  E.camera.near = 0.1;
  E.resize(innerWidth, innerHeight);
  E.setHour(+(q.get('h') || 16.2));
  await weather.init({ still: true });
  people.init?.({ E, still: true });
  empty = q.has('empty');
  if (q.get('w')) weather.set(q.get('w'), 0);
  yipeng.stand.all = () => [P];
  if (q.has('land')) {
    E.shift(x, z); // not before: Bangkok's own files are set out in its frame
    const [X, Z] = [s.E - O.x, -s.N - O.z];
    E.camera.position.set(X, 400, Z);
    await bring(new THREE.Vector3(X, 0, Z), 20000); // the models ask for the heights as they are worked out
  }
  await stand(place, build);
  target.set(P.at[0], P.y0 + 4, P.at[1]);
  Object.assign(window, {
    E,
    THREE,
    look,
    eye,
    walkTo,
    show,
    hour,
    weather: sky,
    level,
    stats,
    land,
    hooks,
    tick,
    snap,
    reshade,
    yipeng,
  });
  await look(0, 3, 0, Math.min(place.reach * 0.1, 80), 25, 14);
  await patterns();
  await settle();
  note.textContent = `${place.name}  ${place.local}`;
  document.title = 'ready';
  if (!q.has('live')) return;
  controls();
  let last = performance.now();
  const loop = (t) => {
    tick(Math.min(0.1, (t - last) / 1000));
    last = t;
    requestAnimationFrame(loop);
  };
  moving = true;
  requestAnimationFrame(loop);
}
let first = null; // where the lawn lies
async function under(place) {
  const s = site(place),
    [x, z] = toScene(s.E, s.N),
    e = E.camera.position;
  target.set(x, 0, z);
  for (const t = performance.now(); performance.now() - t < 60000;) {
    target.y = land.at(x, z);
    e.set(x + 1, target.y + 40, z + 60);
    E.camera.lookAt(target);
    E.camera.updateMatrixWorld();
    land.stream(e, target);
    runJobs(200, e);
    if (performance.now() - t > 1500 && !land.busy() && land.ready(x, z)) break;
    await wait(20);
  }
}
async function stand(place, build) {
  first ??= place;
  if (!q.has('land')) bare();
  // the land first: trees, people and pads are put on its heights
  if (q.has('land')) await under(place);
  P = window.P = new Place(q.has('land') ? place : { ...place, lon: first.lon, lat: first.lat }, { flat: !q.has('land') });
  if (P.flat) ((yipeng.floorOf.at = () => 0), lawn(P));
  if (empty) P.people = () => {};
  P.begin(build);
}
// the lawn takes the place of the land, which would otherwise lie over it
function bare() {
  Object.assign(land, { draw() {}, stream() {} });
  E.scene.traverse((o) => /^(land|woods|sea)/.test(o.name) && (o.visible = false));
}
// from: another address of the folder js/th, for a page that stays open while the files change (tools/dev/chiangmai/live.mjs)
async function show(name, from) {
  const { place, build } = await import(`${from || '.'}/${name}/index.js`);
  P.end();
  await stand(from ? { ...place, id: `../../..${from}/${name}` } : place, build);
  if (from) return;
  await look(0, 3, 0, Math.min(place.reach * 0.1, 80), 25, 14);
  note.textContent = `${place.name}  ${place.local}`;
}
const within = (P, [x, z]) => {
  let on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [bx, bz] = P[i]; // prettier-ignore
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) on = !on;
  }
  return on;
};
// a lawn to the horizon, a little below the zero of the place so that paving wins, with holes where pads lie lower
function lawn(P) {
  const g = new Shape(0),
    square = (b) => [[-b, -b], [b, -b], [b, b], [-b, b]], // prettier-ignore
    low = (P.spec.pads || []).filter((p) => p.poly && p.y < -0.1).map((p) => p.poly),
    holes = low.filter((a) => !low.some((b) => b !== a && within(b, a[0]))); // a pond on an island in a lake is no second hole
  g.part = CHUNKS - 1;
  g.ink('lawn', P.spec.lawn ?? 0x66743a, { age: 0.2, p: 0.25 });
  g.flat(square(400), -0.02, { holes }).flat(square(6000), -0.02, { holes: [square(400)] });
  P.mesh(geometry(g.arrays(), g.bounds()));
}
// the shader and the table of materials once more from the disk, into the place that stands: for the bench (tools/dev/kit/bench.mjs).
// The page server sends every file afresh when its address is new, so the module is asked for under a new name each time
let fresh = 0;
async function reshade(reliefs = false) {
  const n = ++fresh,
    get = async (f) => (await fetch(`js/th/kit/${f}?${n}`)).text(),
    here = new URL('js/th/kit/', document.baseURI).href,
    blob = (s) => URL.createObjectURL(new Blob([s], { type: 'text/javascript' })),
    whole = (s) => s.replace(/(from |new URL\()'(\.[^']*)'/g, (_, a, f) => `${a}'${new URL(f, here).href}'`),
    mats = blob(whole(await get('mats.js'))),
    pattern = blob(await get('reliefs.js')),
    work = blob(whole(await get('reliefs-worker.js')).replace(/'[^']*reliefs\.js'/, `'${pattern}'`)),
    m = await import(
      blob(
        whole(await get('shade.js'))
          .replace(/'[^']*kit\/mats\.js'/, `'${mats}'`)
          .replace(/'[^']*reliefs-worker\.js'/, `'${work}'`),
      )
    ),
    { VS, FS, common } = m.sources(),
    c = common(),
    u = P.look.u;
  if (reliefs) (await m.patterns(), (u.tRelief.value = c.tRelief.value));
  u.tMat.value = c.tMat.value;
  for (const o of E.scene.children)
    if (o.name === P.id && o.material.fragmentShader) {
      Object.assign(o.material, { vertexShader: VS, fragmentShader: FS });
      o.material.needsUpdate = true;
    }
  await settle();
}
// the real land and the sea round the place, and which of its trees stand as models
function ground(e) {
  if (q.has('land')) land.stream?.(e, target);
  updateTrees(e, E.camera, E.Q);
}
let clock = 0;
function tick(dt = 0.016) {
  clock += dt;
  // on the lawn the land of the country stays out of the picture: it lies at 0, over every pond
  if (P.flat) for (const s of [E.scene, E.shadowScene]) for (const m of s.children) if (m.name === 'land') m.layers.set(31); // prettier-ignore
  const e = E.camera.position;
  weather.update(dt, e);
  people.update?.(dt, e);
  updateProps(e);
  updateLights(e);
  ground(e);
  runJobs(moving ? 4 : 200, e);
  P.update(dt, e, clock);
  yipeng.update(dt, e);
  if (empty) P.people = () => {};
  E.frame(dt, target, far);
}
// fetches the land and what the map has on it, until nothing is missing round the eye
async function bring(focus, most = 45000) {
  let still = 0;
  const t = performance.now(),
    busy = () => land.busy?.() || E.stat.want || jobs.length || growing();
  while (performance.now() - t < most && still < 12) {
    E.stream(E.camera.position, focus);
    await wait(4);
    still = busy() ? 0 : still + 1;
  }
  if (still < 12) console.log('land not complete', JSON.stringify(E.stat));
}
// until nothing is left to do for this view
async function settle() {
  if (q.has('land')) await bring(target, window.patience ?? 10000); // more is only the far hills, tile by tile
  for (const t = performance.now(); performance.now() - t < (window.patience ?? 90000);) {
    const e = E.camera.position;
    P.update(0.5, e, clock);
    updateProps(e);
    people.update?.(0.01, e);
    ground(e);
    runJobs(60, e);
    if (!jobs.length && P.idle && !growing() && !(q.has('land') && land.busy?.())) break;
    await wait(2);
  }
  for (let i = 0; i < 4; i++) P.update(1, E.camera.position, clock); // the finer models have come: let them fade in to the end
  E.shadowsDirty();
  if (q.has('quick')) console.log('still', performance.now() | 0, jobs.length, P.idle, growing(), land.busy?.());
  if (!q.has('quick')) snap(empty ? 3 : 6);
}
// with &quick nothing is drawn but by this, which saves minutes on a machine without a graphics card
function snap(n = 6) {
  for (let i = 0; i < n; i++) tick(i ? 0.0001 : 0.05);
}
const put = async (a, b, field = 45) => {
  const f = ([x, y, z]) => {
    const [X, Z] = P.toScene(x, z);
    return [X, y + P.y0, Z];
  };
  E.camera.fov = field;
  E.camera.position.set(...f(a));
  target.set(...f(b));
  far = E.camera.position.distanceTo(target);
  E.camera.lookAt(target);
  E.camera.updateProjectionMatrix();
  E.camera.updateMatrixWorld();
  if (document.title === 'ready') await settle();
};
const look = (x, y, z, d, turn = 0, tilt = 12, field) => {
  const a = (turn * Math.PI) / 180,
    t = (tilt * Math.PI) / 180;
  return put([x + Math.sin(a) * Math.cos(t) * d, y + Math.sin(t) * d, z + Math.cos(a) * Math.cos(t) * d], [x, y, z], field);
};
const eye = (x, y, z, tx, ty, tz, field) => put([x, y, z], [tx, ty, tz], field);
const walkTo = (x, z, tx, tz, up = 1.6, field = 60) => put([x, P.ground(x, z) + up, z], [tx, P.ground(tx, tz) + up, tz], field);
const hour = async (h) => (E.setHour(h), await settle());
const sky = async (k) => (weather.set(k, 0), weather.update(5, E.camera.position), await settle());
const level = async (l) => ((P.level = l), await settle());
const stats = () => ({
  ...P.tally,
  copies: P.sets.map((c) => c.name + ' ' + (c.count || []).map((n, i) => n + 'x' + (c.lists[i]?.tris | 0)).join(' ')),
  parts: P.parts.filter((p) => p.tris).map((p) => p.name + ' ' + p.tris),
  drawn: E.renderer.info.render,
});
function controls() {
  let a = 0.4, t = 0.2, d = far, down = null; // prettier-ignore
  const go = () => {
    E.camera.position.set(
      target.x + Math.sin(a) * Math.cos(t) * d,
      target.y + Math.sin(t) * d,
      target.z + Math.cos(a) * Math.cos(t) * d,
    );
    far = d;
    E.camera.lookAt(target);
  };
  cv.onpointerdown = (e) => (down = [e.clientX, e.clientY, e.button || e.shiftKey]);
  onpointerup = () => (down = null);
  onpointermove = (e) => {
    if (!down) return;
    const [dx, dy] = [e.clientX - down[0], e.clientY - down[1]];
    if (down[2]) {
      target.x -= (Math.cos(a) * dx + Math.sin(a) * dy) * d * 0.0016;
      target.z += (Math.sin(a) * dx - Math.cos(a) * dy) * d * 0.0016;
    } else ((a -= dx * 0.005), (t = Math.max(-0.05, Math.min(1.5, t + dy * 0.005))));
    down = [e.clientX, e.clientY, down[2]];
    go();
  };
  cv.onwheel = (e) => ((d *= Math.exp(e.deltaY * 0.001)), go());
  onresize = () => E.resize(innerWidth, innerHeight);
  go();
}
boot().catch((e) => {
  console.error(e.stack || e);
  document.title = 'failed';
});
