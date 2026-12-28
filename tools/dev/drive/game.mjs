// drive.js, vehicles.js, the garage and index.js run in Node with a page made of nothing, in the real streets of Yaowarat
import './hook-game.mjs';
const D = new URL('../../../js/', import.meta.url).href;
const noop = new Proxy(function () {}, {
  get: (t, k) =>
    k === Symbol.toPrimitive
      ? () => 0
      : k === Symbol.iterator
        ? function* () {}
        : k === 'then'
          ? undefined
          : k === 'length'
            ? 0
            : noop,
  apply: () => noop,
  construct: () => noop,
  set: () => true,
});
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
const el = () => ({
  getContext: () => noop,
  style: {},
  classList: { add() {}, toggle() {}, remove() {} },
  addEventListener() {},
  append() {},
  setAttribute() {},
  width: 1,
  height: 1,
  remove() {},
  getBoundingClientRect: () => ({ width: 800, height: 600 }),
});
set('window', globalThis);
set('addEventListener', () => {});
set('location', { search: '?still', href: 'http://x/', pathname: '/' });
set('navigator', { userAgent: 'X11; Linux', hardwareConcurrency: 4, platform: 'Linux' });
set('devicePixelRatio', 1);
set('innerWidth', 800);
set('innerHeight', 600);
set('matchMedia', () => ({ matches: false, addEventListener() {} }));
set('document', {
  createElement: el,
  createElementNS: el,
  addEventListener() {},
  documentElement: el(),
  querySelector: () => el(),
  getElementById: () => el(),
  baseURI: 'http://x/',
  fonts: { load: async () => [], add() {}, ready: Promise.resolve() },
  body: el(),
  head: el(),
});
set('localStorage', { getItem: () => null, setItem() {} });
set(
  'FontFace',
  class {
    load() {
      return Promise.resolve(this);
    }
  },
);
set(
  'Worker',
  class {
    postMessage() {}
    addEventListener() {}
  },
);
set('requestAnimationFrame', () => 0);
set('Image', class {});
set('AudioContext', class {});
process.on('unhandledRejection', (e) =>
  console.log(
    'REJECT',
    String(e.stack || e)
      .split('\n')
      .slice(0, 3)
      .join(' | '),
  ),
);
const err = console.error;
console.error = (...a) => err('ERR', ...a.map((q) => String(q).split('\n').slice(0, 5).join(' | ')));
const E = await import(D + 'engine.js');
const { play, solid, walk, camera } = await import(D + 'play/index.js');
const V = await import(D + 'play/vehicles.js');
let M = null;
{
  const m0 = play.mode_;
  play.mode_ = (n, m) => {
    if (n === 'drive') globalThis.M = m;
    m0(n, m);
  };
}
const drive = await import(D + 'play/drive.js');
const { hooks } = await import(D + 'hooks.js');
const { geo, toScene } = await import(D + 'land/frame.js');
const city = await import(new URL('../../../tools/test/city.mjs', import.meta.url).href);
const cars = new Set();
const Tr = {
  sim: {
    cars,
    foreign: [],
    leave(v) {
      cars.delete(v);
    },
    join(v) {
      cars.add(v);
    },
    knock() {},
  },
  parked: new Map(),
  strays: [],
};
V.start({ Tr });
const FX = await import(D + 'play/wheels-fx.js');
FX.init();
play.ctx = { E, Tr, C: { t: { x: 0, z: 0 } } };
const [x, y] = geo(100.5095, 13.7408);
for (const id of ['4_5', '5_5', '4_6', '5_6']) for (const [c, d] of await city.tile(id)) solid.cell(c, d);
solid.water(await city.water());
let shown = 0,
  last = [];
const EYE = { x: 0, y: 3, z: 0 };
export const go = (sec, i = {}, dt = 1 / 30) => {
  for (let k = 0; k < Math.round(sec / dt); k++) {
    Object.assign(
      play.input,
      {
        move: [0, 0],
        look: [0, 0],
        run: false,
        jump: false,
        use: false,
        brake: false,
        horn: false,
        lights: false,
        view: false,
        reset: false,
        steer: undefined,
        gas: undefined,
        back: undefined,
        kind: 'keys',
      },
      i,
    );
    if (k) for (const o of ['use', 'view', 'reset', 'lights']) play.input[o] = false;
    play.read = null;
    const m = play.me;
    solid.load(m.x, m.z, 60);
    step(dt);
    last = [];
    EYE.x = m.x;
    EYE.z = m.z + 5;
    for (const f of Tr.strays) f((...a) => last.push(a), EYE, dt);
  }
};
let R = null;
const { update } = await import(D + 'play/index.js');
const step = (dt) => {
  near.length = 0;
  V.solids(play.me.x, play.me.z, 30, near);
  solid.moving(near);
  play.step(Math.min(dt, 0.1));
  offer();
};
const near = [];
function offer() {
  const v = play.mode === 'foot' && V.near(play.me.x, play.me.y, play.me.z, 4);
  play.offer = v
    ? {
        id: 'in',
        go() {
          V.hail(v.ride);
          const way = [...v.way],
            next = () =>
              way.length
                ? play.walkTo(...way.shift(), undefined, next)
                : play.walkTo(v.door[0], v.door[2], v.yaw, () => play.enter('drive', { ride: v.ride }));
          next();
        },
      }
    : null;
}
export const tell = (s = '') => {
  const r = play.ride,
    d = play.me,
    q = (n) => +n.toFixed(2),
    c = play.mode === 'drive' && drive.state_()?.rig;
  console.log(
    s.padEnd(12),
    play.mode,
    play.mode === 'foot' ? walk.body.mode : drive.state_()?.phase,
    [d.x - X, d.y, d.z - Z].map(q).join(' '),
    'yaw',
    q(d.yaw * 57.3),
    r ? `${r.id} ${q(r.kmh)} km/h ${r.gear} revs ${q(r.revs)} steer ${q(r.steer)}` : '',
    c?.scraping ? 'scraping' : '',
    'shown',
    last.length,
  );
};
const X = x,
  Z = -y;
export { play, solid, walk, V, Tr, drive, X, Z, E, hooks, city, camera, geo, toScene, near as boxes };
