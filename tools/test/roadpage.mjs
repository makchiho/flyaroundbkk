// node tools/test/roadpage.mjs : js/th/roadside set up without a browser and led through a street of Bangkok and one of Chiang Mai, with
// the page's own workers: that cells are furnished, stands can be used, that all goes again with the cell, and what a frame costs.
// SHOW=1 tells more
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url).href,
  say = process.env.SHOW ? console.log : () => {};
// the engine without its picture, and the land as the worker reads it
const STUBS = {
  'js/engine.js': `import * as THREE from 'three'; export * from '${root}js/engine.js?real';
    export const scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(),
      renderer = { capabilities: { getMaxAnisotropy: () => 8 }, copyTextureToTexture() {}, initTexture() {}, getContext: () => new Proxy({}, { get: () => () => 0 }), state: { bindTexture() {}, bindFramebuffer() {} }, properties: { get: () => ({}) }, getDrawingBufferSize: (v) => v },
      mat = (vertexShader, fragmentShader, uniforms = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...o }),
      alt = () => 3, shadowsDirty = () => {};
    export let GX = -25500, GY = -30000; // here, as they move with the frame
    export const shift = (x, z) => ((GX -= x), (GY += z));`,
  'js/land/index.js': `import * as H from '${root}js/land/height.js'; import { O } from '${root}js/land/frame.js'; export * from '${root}js/land/index.js?real';
    export const land = { ready: () => true, at: (x, z) => H.at(x + O.x, -(z + O.z)), kind: (x, z) => H.kind(x + O.x, -(z + O.z)), water: () => null, normal: () => [0, 1, 0] };`,
};
registerHooks({
  resolve(name, from, next) {
    if (name === 'three') return { url: root + 'lib/three.module.min.js', shortCircuit: true };
    const r = next(name, from),
      stub = Object.keys(STUBS).find((k) => r.url === root + k);
    return stub && !from.parentURL?.includes('?stub') ? { ...r, url: r.url + '?stub', shortCircuit: true } : r;
  },
  load(url, how, next) {
    const stub = Object.keys(STUBS).find((k) => url === root + k + '?stub');
    return stub ? { format: 'module', source: STUBS[stub], shortCircuit: true } : next(url, how);
  },
});
const nothing = () =>
  new Proxy(function () {}, {
    get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : nothing()),
    set: () => true,
    apply: () => nothing(),
  }); // prettier-ignore
const page = { baseURI: root, createElement: nothing, querySelector: nothing, getElementById: nothing, addEventListener() {}, body: nothing(), documentElement: nothing(), fonts: nothing() }; // prettier-ignore
Object.assign(globalThis, {
  window: globalThis,
  document: page,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {},
});
Object.assign(globalThis, {
  location: { search: '', href: root, hash: '' },
  innerWidth: 800,
  innerHeight: 600,
  Path2D: class {},
});
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.createImageBitmap = async () => ({ close() {} });
globalThis.fetch = async (url) => {
  try {
    return new Response(readFileSync(fileURLToPath(new URL(String(url).split('?')[0], root))));
  } catch {
    return new Response(null, { status: 404 });
  }
};
// both workers run in here and answer through one door
let answer = null,
  desk = null;
globalThis.self = { name: '', location: { href: root + 'js/worker.js' }, postMessage: (m) => (m.cells || m.err || m.water ? answer?.(m) : desk?.onmessage({ data: m })) }; // prettier-ignore
await import('../../js/worker.js');
const tiles = self.onmessage;
self.onmessage = null;
await import('../../js/th/roadside/worker.js');
const layout = self.onmessage;
globalThis.Worker = class {
  terminate() {}
  constructor() {
    desk = this;
  }
  postMessage(data) {
    setTimeout(() => layout({ data }));
  }
};
const E = await import('../../js/engine.js'),
  { hooks, jobs, runJobs } = await import('../../js/hooks.js'),
  { geo, home, O } = await import('../../js/land/frame.js'),
  { play } = await import('../../js/play/index.js'),
  { clock } = await import('../../js/play/online/clock.js'),
  roadside = await import('../../js/th/roadside/index.js'),
  signs = await import('../../js/th/roadside/signs.js'),
  pile = await import('../../js/th/roadside/pile.js'),
  { cutLand } = await import('../../js/cut.js'),
  net = await import('../../js/traffic/net.js'),
  { lookRound } = await import('../../js/sector.js');
const { stalls } = roadside;
const wait = (ms) => new Promise((f) => setTimeout(f, ms));
let longest = 0;
async function until(done, what) {
  for (let i = 0; i < 4000; i++) {
    for (let k = 0; jobs.length && k < 1000; k++) {
      const t = performance.now(),
        j = jobs[0];
      runJobs(1);
      const ms = performance.now() - t;
      if (ms > longest) ((longest = ms), say('  longest job so far', ms.toFixed(1), String(j.f).slice(0, 60)));
    }
    if (done()) return;
    await wait(3);
  }
  throw new Error('waited in vain for ' + what);
}
clock.hour = () => 11; // when most of them are open
const uses = new Map(),
  told = [];
play.use = (name, f) => uses.set(name, f);
play.walkTo = (x, z, yaw, then) => then();
play.on('stall', (what, s) => told.push(what + ' ' + s.kind));
const come = () => (told.push('keeper'), { remove: () => told.push('off') });
play.folk = { stall: come, put: come };
roadside.init();
await until(() => pile.kind('pole') >= 0 && roadside.isReady(), 'the sheets');
const asked = (id) =>
  new Promise((ok) => ((answer = ok), tiles({ data: { id, url: home() ? root + 'data/t' + id + '.png' : null } })));
async function visit(name, id, eye) {
  const m = await asked(id);
  assert(!m.err, m.err);
  const [a, b] = id.split('_').map(Number);
  m.cells.forEach((D, k) => {
    const cx = a * 4 + (k % 4),
      cy = b * 4 + (k >> 2),
      mid = new E.scene.position.constructor(E.GX + (cx + 0.5) * E.S, 0, -(E.GY + (cy + 0.5) * E.S)),
      c = {
        cx,
        cy,
        key: cx + '_' + cy,
        mid,
        wild: a < 0 || b < 0 || a > 13 || b > 11,
        full: true,
        plan: D,
        cars: D.cars || [],
        d: 0,
      };
    D.wild = c.wild;
    E.cells.set(c.key, c);
    for (const f of hooks.cell) f(c, D);
    net.addCell(c, net.minor(D));
  });
  net.link();
  E.camera.position.set(eye[0], eye[1], eye[2]);
  Object.assign(play.me, { x: eye[0], y: eye[1] - 1.6, z: eye[2] });
  let calm = 0;
  await until(() => {
    lookRound();
    roadside.update(E.camera.position);
    calm = roadside.idle() && !jobs.length ? calm + 1 : 0;
    return calm > 30;
  }, name);
  say(name, { ...pile.stats }, 'rules', roadside.stats.worker.toFixed(0) + ' ms', 'slice', roadside.stats.ms.toFixed(1));
  // the eye stands 3 m above the street, however high the town lies above the sea
  for (let i = 0; i < 200 && signs.waiting(E.camera.position); i++) roadside.update(E.camera.position);
  for (const k of ['signal', 'signal2'])
    for (const [x, z, , y] of pile.places(k))
      assert(Math.abs(y - cutLand(x, z)) < 12, name + ': a traffic light in the sky, ' + y);
  say('  traffic lights', pile.places('signal').length);
  say('  signs with words', signs.written());
  assert(!signs.waiting(E.camera.position), name + ': blank signs near the eye');
  assert(pile.stats.tris < 350000, name + ': too many triangles, ' + pile.stats.tris);
  // time of this process alone, as the machine may be busy with others
  const t = process.cpuUsage().user;
  for (let i = 0; i < 300; i++) {
    E.camera.position.x += 0.5; // 30 m/s at 60 frames a second
    roadside.update(E.camera.position);
  }
  say(
    '  a frame in motion',
    ((process.cpuUsage().user - t) / 300e3).toFixed(2),
    'ms, a new picture',
    pile.stats.ms.toFixed(1),
    'ms',
  );
  const l = [...stalls.all()];
  assert(l.length > 10, name + ': no stands');
  for (const s of l) {
    assert(s.goods.length && s.name.th && s.goods.every((g) => g.baht > 0), s.kind);
    assert([s.x, s.y, s.z, ...s.stand, ...s.keeper].every(Number.isFinite));
    assert(Math.hypot(s.stand[0] - s.x, s.stand[1] - s.z) < 6);
  }
  return l;
}
const l = await visit('Bangkok', '5_6', [1200, 1.6, -1300]);
{
  // walk up to one that is open and take what it offers
  const s = l.find((q) => stalls.isOpen(q) && q.sells !== 'pump');
  assert(s, 'one that is open');
  {
    assert(stalls.near(s.x, s.z, 1).includes(s), 'found where it stands');
    play.mode = 'foot';
    Object.assign(play.me, { x: s.stand[0], y: s.y, z: s.stand[1] });
    await wait(510);
    stalls.update();
    assert(told.includes('keeper'), 'somebody minds it');
    const o = uses.get('order')(play.me, 2.4);
    assert(o && /baht/.test(o.en), 'something to order');
    o.go();
    assert(
      told.some((q) => /^(buy|fuel|taxi)/.test(q)),
      'bought',
    );
    say(o.en, '|', o.th, '|', told.slice(0, 6).join(', '));
    play.mode = 'map';
  }
}
const [EE, NN] = geo(98.9893, 18.799);
O.x = Math.round(EE / 80000) * 80000; // what shift() of js/engine.js does
O.z = -Math.round(NN / 80000) * 80000;
E.shift(O.x, O.z);
for (const c of E.cells.values()) {
  for (const f of hooks.drop) f(c);
  net.dropCell(c.key);
}
E.cells.clear();
const rooms = new Map();
hooks.room.push((k, l) => (l ? rooms.set(k, l) : rooms.delete(k)));
await visit('Chiang Mai', [Math.floor((EE + 25500) / 5000), Math.floor((NN + 30000) / 5000)].join('_'), [
  EE - O.x,
  330,
  -NN - O.z,
]);
// the country's trees are told to keep clear of halls and gates, in country metres
const roomy = [...rooms.values()].flatMap((l) => [...l]);
say('halls and gates', pile.places('hall').length, pile.places('school').length, 'circles', roomy.length / 3);
for (const k of ['hall', 'school'])
  for (const [x, z] of pile.places(k))
    assert(
      roomy.some((E, i) => i % 3 === 0 && Math.hypot(E - x - O.x, roomy[i + 1] + z + O.z) < 0.1),
      'no room for a ' + k,
    );
for (const c of [...E.cells.values()]) {
  E.cells.delete(c.key);
  for (const f of hooks.drop) f(c);
}
await wait(20);
assert.equal([...stalls.all()].length, 0, 'the stands go with their cells');
assert.equal(rooms.size, 0, 'and so does the room for them');
say('longest job', longest.toFixed(1), 'ms');
console.log('roadpage ok');
process.exit(0);
