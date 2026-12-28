// node tools/test/play.mjs : the ways between the map, the air and the street, with the page around js/play/index.js played by dummies:
// stepping out of the flying tuk-tuk, whistling for it, sitting, being knocked over, offers, the frame of the scene moving
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
const dummy = {
  'js/engine.js': `import { Vector3, Matrix4, Euler } from 'three';
    export const G = { uSun: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Vector3(1, 1, 1) }, uNight: { value: 0 } }, Q = {},
      camera = { position: new Vector3(0, 60, 0), rotation: new Euler(), aspect: 1.6, fov: 50 }, ride = { on: false, matrix: new Matrix4() }, cells = new Map(), S = 1250;`,
  'js/bird/draw.js': `import { Matrix4, Vector3, Vector4, Vector2 } from 'three';
    export const bird = { on: false, matrix: new Matrix4(), centre: new Vector3(), foot: new Vector4(), way: new Vector2() };
    export const setPose = () => {}, mark = () => {};`,
  'js/mods.js': `export const mods = globalThis.dummies.mods;`,
  'js/play/places.js': `export const stat = {}, update = () => {}, measured = () => true;`,
  'js/play/drive.js': `export const init = () => {};`,
  'js/play/around.js': `export const start = () => {}, update = (next) => (globalThis.dummies.next = next);`,
  'js/traffic/models.js': `export const TYPES = {};`,
  'js/play/hero/index.js': `export const poses = []; export const init = () => {}, place = () => {}, pose = (s) => (poses[0] = s), show = () => {}, hide = () => (poses[0] = null), faces = () => 0, climbTime = () => 0.8;`,
};
const root = new URL('../../', import.meta.url).href;
registerHooks({
  resolve(name, context, next) {
    if (name === 'three') return { url: root + 'lib/three.module.min.js', format: 'module', shortCircuit: true };
    const url = name.startsWith('.') ? new URL(name, context.parentURL).href : '';
    return url.slice(root.length) in dummy && url.startsWith(root)
      ? { url, format: 'module', shortCircuit: true }
      : next(name, context);
  },
  load(url, context, next) {
    const part = url.slice(root.length);
    if (part in dummy) return { format: 'module', source: dummy[part], shortCircuit: true };
    if (part === 'lib/three.module.min.js') return { format: 'module', source: readFileSync(new URL(url)), shortCircuit: true };
    return next(url, context);
  },
});
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) };
const { Vector3 } = await import('three');
const air = { p: new Vector3(0, 40, 0), yaw: 0, mode: 'air' };
const bird = {
  state: air,
  on: false,
  onChange: [],
  flying: () => bird.on,
  enter() {
    bird.on = true;
    for (const f of bird.onChange) f('enter');
  },
  from: (p, yaw, v) => Object.assign(air, { p: p.clone(), yaw, v, mode: 'air' }),
  leave() {
    bird.on = false;
    for (const f of bird.onChange) f('leave');
  },
};
globalThis.dummies = { mods: { bird, people: null } };
const game = await import('../../js/play/index.js'),
  solid = await import('../../js/play/solid.js'),
  { poses } = await import('../../js/play/hero/index.js'),
  { play } = game;
const boxes = [];
for (const [x, z, hl, hw, top] of [
  [30, 0, 5, 5, 12], // a house with a flat roof
  [3, -4, 0.25, 0.9, 0.45], // a bench
  [3, 9, 0.6, 0.9, 1], // a wall
])
  boxes.push(x, z, 0, hl, hw, 0, top);
solid.add('stage', { boxes });
const { CITY } = await import('../../js/city.js'),
  near = (v, g) => Math.floor((v - g) / 1250);
// empty cells of the city, for as long as none has come nobody knows what stands there
for (const u of [-300, 300]) for (const w of [-300, 300]) solid.cell({ cx: near(u, CITY.grid.x), cy: near(w, CITY.grid.y), full: true }, {}); // prettier-ignore
solid.load(0, 0, 300);
const C = { t: new Vector3(), d: 300, pilot: null, set: (o) => (C.last = o), hold() {}, stop() {} };
await game.init({ E: await import('../../js/engine.js'), C, still: false, Tr: { sim: {} } });
await new Promise((r) => setTimeout(r, 50));
const go = (seconds, input = {}, until) => {
    for (let k = 0; k < seconds * 30; k++) {
      Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false }, input, {
        jump: !!input.jump && !k,
        use: !!input.use && !k,
      });
      game.update(1 / 30);
      C.pilot?.(1 / 30);
      if (until?.()) return k / 30;
    }
    return until ? Infinity : seconds;
  },
  news = [];
play.on('mode', (to, was) => news.push(was + '>' + to));
const is = (mode) => assert.equal(play.mode, mode);
// from the map to the street
is('map');
play.enter('foot', { x: 0, z: 0, y: 0, yaw: 0, from: 'drive' });
is('foot');
assert(C.pilot, 'the picture is moved from here');
go(1);
assert.equal(poses[0].mode, 'foot');
const { me } = play,
  { camera } = await import('../../js/engine.js');
// whistling: it comes, one walks to it, gets in, and is in the air
play.enter('fly');
is('foot');
const wait = go(20, {}, () => play.mode === 'fly');
assert(wait > 5 && wait < 14, 'in the air after ' + wait);
assert(air.p.y > 20 && air.v > 8 && bird.on && !C.pilot, 'handed over in flight');
assert.equal(poses[0], null, 'nobody is left in the street');
// it perches on the roof and one steps out there; it stays
Object.assign(air, { p: new Vector3(30, 12.92, 0), yaw: 0.4, mode: 'perch' });
play.enter('foot');
go(0.5);
assert(me.y > 11.9 && me.y < 12.1 && Math.abs(me.x - 30) < 4, 'on the roof: ' + [me.x, me.y, me.z]);
assert.equal(play.offer?.id, 'in', 'it waits there');
// off the roof, and it is out of reach; whistled for, it comes down; whoever walks away finds it standing
play.enter('foot', { x: 0, z: 0, y: 0, yaw: 0, from: 'drive' });
go(0.5);
assert(!play.offer, 'nothing here');
assert(play.whistle(), 'comes again');
go(5.5, { move: [0, 1], run: true });
is('foot');
go(3);
is('foot');
assert(Math.hypot(me.x, me.z) > 20, 'walked away');
// asked twice there is no waiting
play.whistle();
play.enter('fly');
is('fly');
play.enter('map');
is('map');
assert(!bird.on && !C.pilot);
// 'Climb up' does it, by the key and by the pink button: no jump needed
{
  play.enter('foot', { x: 1.8, z: 9, y: 0, yaw: Math.PI / 2, from: 'drive' });
  go(0.5);
  assert.equal(play.offer?.id, 'climb', 'a wall ahead');
  go(0.034, { use: true });
  go(1.5);
  assert(me.y > 0.9, 'up on the wall: ' + me.y);
}
// the bench
play.enter('foot', { x: 2, z: -4, y: 0, yaw: Math.PI / 2, from: 'drive' });
go(0.5);
assert.equal(play.offer?.id, 'sit', 'a bench');
go(3, { use: true });
assert.equal(poses[0].mode, 'sit');
assert(poses[0].seat > 0.3 && poses[0].seat < 0.6, 'height of the seat');
assert.equal(play.offer?.id, 'stand');
// a seat with something of its own for the key: four mouthfuls, and standing up by a jump
{
  const { seat } = play.body;
  let eaten = 0;
  seat.offer = () =>
    eaten === 2 ? { id: 'eat', en: 'Eat', th: 'กิน', busy: true } : { id: 'eat', en: 'Eat', th: 'กิน', go: () => eaten++ };
  go(0.3);
  assert(play.offer.id === 'eat' && play.offer.also.en === 'Stand up');
  for (let i = 0; i < 4; i++) (go(0.1, { use: true }), go(0.3));
  assert(eaten === 2 && play.body.mode === 'sit', 'eats, and does not stand up while it chews: ' + eaten);
  go(0.1, { jump: true });
  go(0.3);
  assert(play.body.mode === 'foot', 'up by a jump');
  delete seat.offer;
  play.enter('foot', { x: 2, z: -4, y: 0, yaw: Math.PI / 2, from: 'drive' });
  go(0.5);
  go(3, { use: true });
  assert.equal(play.offer?.id, 'stand');
}
go(2, { use: true });
assert.equal(poses[0].mode, 'foot');
// the frame of the scene moves: everybody with it
const { hooks } = await import('../../js/hooks.js'),
  { O } = await import('../../js/land/frame.js'),
  [x, z] = [me.x, me.z];
O.x += 1000;
O.z -= 500;
for (const f of hooks.shift) f(-1000, 500);
go(0.1);
assert(Math.abs(me.x - x + 1000) < 0.1 && Math.abs(me.z - z - 500) < 0.1, 'still there');
// hit by a car
play.movers.push((x, z, r, out) => out.push({ x: x - 2, z, y0: 0, y1: 1.5, yaw: 0, hl: 2.2, hw: 0.9, v: 9, id: 'car' }));
let bump = 0;
play.on('bump', (v) => (bump = v));
let line = '';
play.on('hint', (h) => (line = h?.en || line));
play.newcomer.set(20);
go(0.2);
assert(!bump && poses[0].mode === 'foot', 'nobody runs over somebody who is new here');
play.newcomer.set(1e3);
go(0.2);
play.movers.pop();
assert(bump > 0.5 && poses[0].mode === 'down', 'knocked over');
assert(go(8, {}, () => poses[0].mode === 'foot') < 6, 'gets up');
assert.equal(line, 'A car. Look right first.');
go(5);
assert(JSON.parse(store['flyaround.place']).mode === 'foot', 'remembers the place');
// put down where nothing has come yet: after 20 seconds on the bare ground, and beside the house once that arrives
{
  const [X, Z] = [me.x + 2600, me.z];
  play.enter('foot', { x: X, z: Z, again: true });
  go(1);
  assert(!solid.ready(X, Z, 30) && !poses[0], 'the ground is not there yet');
  const c = camera.position;
  assert(c.y > 40, 'the picture waits in the air: ' + c.y);
  const t = go(30, {}, () => !!poses[0]);
  assert(t > 15 && t < 20, 'stands after ' + t);
  go(4);
  assert(Math.hypot(c.x - me.x, c.y - me.y, c.z - me.z) < 5, 'and the picture behind');
  const [E, N] = [me.x + O.x, me.z + O.z];
  solid.add('late', { x: me.x, z: me.z, boxes: [0, 0, 0, 6, 5, 0, 9], box: [-6, 0, -5, 6, 9, 5] });
  for (const u of [-300, 300]) for (const w of [-300, 300]) solid.cell({ cx: near(E + u, CITY.grid.x), cy: near(-N + w, CITY.grid.y), full: true }, {}); // prettier-ignore
  solid.load(me.x, me.z, 60);
  assert(solid.ready(me.x, me.z) && solid.inside(me.x, me.z, 0.2, me.y + 0.5, 1).length, 'the house stands round the player');
  go(0.5);
  assert(
    Math.abs(me.x + O.x - E) > 6.2 || Math.abs(me.z + O.z - N) > 5.2,
    'out of the house: ' + [me.x + O.x - E, me.z + O.z - N],
  );
  assert(!solid.inside(me.x, me.z, 0.2, me.y + 0.5, 1).length);
}
// a wide deck over the place and the picture above it: no way leads down, so it jumps under the deck, and only in the dark
{
  const { dark, landing } = await import('../../js/play/descent.js');
  const [X, Z] = [me.x + 90, me.z];
  solid.add('deck', { x: X, z: Z, boxes: [0, 0, 0, 160, 160, 14, 15], box: [-160, 14, -160, 160, 15, 160] });
  play.enter('map');
  camera.position.set(X - 20, 45, Z + 10);
  solid.load(X, Z, 60);
  let was = null,
    shut = 0,
    most = 0,
    jump = 0,
    n = 0;
  const c = camera.position;
  play.enter('foot', { x: X, z: Z, again: true });
  go(40, {}, () => {
    const d = was ? Math.hypot(c.x - was[0], c.y - was[1], c.z - was[2]) : 0;
    if (dark()) (shut++, (jump = Math.max(jump, d)));
    else if (was && landing()) most = Math.max(most, d);
    was = [c.x, c.y, c.z];
    n++;
    return !!poses[0] && !landing() && Math.hypot(c.x - me.x, c.z - me.z) < 5 && c.y < 5;
  });
  assert(shut >= 3 && jump > 15, `it jumps in the dark: ${shut} pictures, ${jump} m`);
  assert(most < 4, 'and never in the light: ' + most);
  assert(c.y < 13, 'under the deck: ' + c.y);
}
// over the edge of a cliff and up again: a slab 40 m high, whose place says where they stand afterwards
{
  const { add, dark } = await import('../../js/play/brink.js'),
    { geo } = await import('../../js/land/frame.js'),
    walk = await import('../../js/play/walk.js');
  const [X, Z] = [me.x + 300, me.z];
  solid.add('cliff', { x: X, z: Z, boxes: [0, 0, 0, 20, 20, 0, 40], box: [-20, 0, -20, 20, 40, 20] });
  let [lon, lat] = [100.5, 13.75];
  for (let k = 0; k < 8; k++) {
    const [e, n] = geo(lon, lat);
    lon += (X + O.x - e) / 108000;
    lat += (-(Z + O.z) - n) / 110600;
  }
  const ring = [[-60, -60], [60, -60], [60, 60], [-60, 60]]; // prettier-ignore
  add({ lon, lat, yaw: 0, level: solid.bare(X, Z) + 40, back: [{ poly: ring, below: -12, to: [5, 3, 270] }] });
  solid.load(X, Z, 60);
  const up = () => Math.abs(me.x - X - 5) < 0.3 && Math.abs(me.z - Z - 3) < 0.3 && me.y > solid.bare(X, Z) + 39;
  // who stands at the foot without having fallen stays there
  play.enter('foot', { x: X + 30, z: Z, y: solid.ground(X + 30, Z, 5).y, yaw: 0, again: true });
  go(5);
  assert(!up() && Math.abs(me.x - X - 30) < 1, 'left alone at the foot');
  play.enter('foot', { x: X + 18, z: Z, y: solid.bare(X, Z) + 40, yaw: Math.PI / 2, again: true });
  let low = 1e9,
    shut = 0;
  walk.put(X + 21, Z, Math.PI / 2, solid.bare(X, Z) + 40);
  const t = go(20, {}, () => ((low = Math.min(low, me.y)), dark() && shut++, up()));
  assert(low < solid.bare(X, Z) + 2, 'the fall goes to the ground: ' + low);
  assert(up() && t < 9, `up again after ${t} s, at ${me.x - X}, ${me.y}, ${me.z - Z}`);
  assert(shut > 5 && !dark(), 'in the dark: ' + shut);
  assert(Math.abs(Math.sin(me.yaw) + 1) < 0.01, 'looking west: ' + me.yaw);
  go(3);
  assert(up(), 'and stays');
}
// a press while the offer is gone for a moment is kept for the same offer, for half a second, and never goes to another one
{
  let there = 'boat a',
    got = [];
  const boats = () => there && { id: 'test', of: there, en: 'Get on', d: 0, go: () => got.push(there) };
  play.use('test', boats);
  const tap = () => (go(0.034, { use: true }), 0),
    begin = (what) => ((there = what), (got = []), go(0.3), assert(play.offer?.id === 'test' || !what));
  play.enter('foot', { x: me.x, z: me.z, y: me.y, yaw: 0, again: true });
  begin('boat a');
  tap();
  assert.deepEqual(got, ['boat a'], 'a plain press');
  go(0.5);
  assert.equal(got.length, 1, 'counts once');
  // set down anew in the very frame of the press: enter() takes the offer away
  begin('boat a');
  play.enter('foot', { x: me.x + 0.4, z: me.z, y: me.y, yaw: 0, again: true });
  assert.equal(play.offer, null);
  tap();
  go(0.4);
  assert.deepEqual(got, ['boat a'], 'not lost when one is set down anew');
  const gap = (gone, back) => {
    begin('boat a');
    there = null;
    go(0.15);
    assert.equal(play.offer, null);
    tap();
    go(gone);
    there = back;
    go(0.4);
    return got;
  };
  assert.deepEqual(gap(0.25, 'boat a'), ['boat a'], 'back in time');
  assert.deepEqual(gap(0.25, 'boat b'), [], 'never to another one of the same name');
  assert.deepEqual(gap(0.7, 'boat a'), [], 'too late');
  begin(null);
  go(1);
  tap();
  there = 'boat a';
  go(0.4);
  assert.deepEqual(got, [], 'whoever pressed before anything was offered has not chosen it');
  // the button said one thing when the finger set out, and another when it landed: what was read counts, but only for as long as a hand needs
  const flip = (wait) => {
    begin('boat a');
    play.use('test', () => null);
    play.use('test2', () => ({ id: 'test2', en: 'Wave', d: 0, go: () => got.push('wave') }));
    while (play.offer?.id !== 'test2') go(0.034);
    go(wait);
    tap();
    play.use('test2', null);
    play.use('test', boats);
    return got;
  };
  assert.deepEqual(flip(0.1), ['boat a'], 'what was read counts');
  assert.deepEqual(flip(0.6), ['wave'], 'later the new one');
  play.use('test', null);
}
// in a long fall the player stays in the picture (the camera once hung a metre and a half behind, and only the sky and the land were seen)
{
  const { view } = await import('../../js/play/camera.js'),
    y = me.y + 60;
  play.enter('foot', { x: me.x, z: me.z, y, yaw: 0, again: true });
  let low = 0;
  for (let k = 0; k < 30; k++) {
    go(0.1);
    low = Math.max(low, view.rx - Math.atan2(me.y + 1.7 - view.y, Math.hypot(me.x - view.x, me.z - view.z)));
  }
  assert(
    me.y < y - 20 && low < (view.fov / 2) * 0.65 * (Math.PI / 180),
    `falls out of the picture: ${(low * 57.3).toFixed(0)} degrees down`,
  );
}
console.log('play ok:', news.join(' '));
