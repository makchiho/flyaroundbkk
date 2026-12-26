// The parts made by hand (js/hero, js/lm, the skywalk) built in Node, with a page and a graphics card that agree to everything and draw nothing.
//   const { places, solid } = await made(['yaowarat', 'pho'], { hero: true, blocks: ['mbk'] })   what stands there lies in js/play/solid.js afterwards
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url).href;
// whatever one asks of it, one gets something that can be called, read and set
const any = () => {
  const own = new Map(),
    f = new Proxy(function () {}, {
      get: (_, k) => {
        if (own.has(k)) return own.get(k);
        if (k === Symbol.toPrimitive) return () => 0;
        if (k === Symbol.iterator) return [][Symbol.iterator].bind([]);
        if (k === 'then') return undefined;
        if (k === 'length') return 0;
        return any();
      },
      set: (_, k, v) => (own.set(k, v), true),
      apply: () => any(),
      construct: () => any(),
      has: () => true,
    });
  return f;
};
const context = (canvas) => {
  const own = { canvas, font: '10px x' };
  return new Proxy(own, {
    get(_, k) {
      if (k in own) return own[k];
      if (k === 'measureText')
        return (s) => {
          const h = +(/([\d.]+)px/.exec(own.font) || [0, 10])[1],
            w = s.length * h * 0.55;
          return { width: w, actualBoundingBoxAscent: h * 0.75, actualBoundingBoxDescent: h * 0.2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w }; // prettier-ignore
        };
      if (k === 'getImageData' || k === 'createImageData')
        return (x, y, w = x, h = y) => {
          const [a, b] = k[0] === 'c' ? [x, y] : [w, h];
          return { data: new Uint8ClampedArray(Math.max(1, Math.round(a) * Math.round(b) * 4)), width: a, height: b };
        };
      return () => any();
    },
    set: (_, k, v) => ((own[k] = v), true),
  });
};
class Canvas {
  constructor(w = 300, h = 150) {
    this.width = w;
    this.height = h;
    this.style = {};
  }
  getContext() {
    return (this.c ??= context(this));
  }
  addEventListener() {}
}
globalThis.OffscreenCanvas = Canvas;
const page = any();
globalThis.document = new Proxy(
  {
    baseURI: root + 'index.html',
    createElement: (n) => (n === 'canvas' ? new Canvas() : any()),
    fonts: { load: async () => [], ready: Promise.resolve(), add() {}, check: () => true },
    addEventListener() {},
    hidden: false,
  },
  { get: (o, k) => (k in o ? o[k] : page[k]) },
);
globalThis.window = globalThis;
globalThis.innerWidth = 1280;
globalThis.innerHeight = 720;
globalThis.devicePixelRatio = 1;
globalThis.addEventListener ??= () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
globalThis.createImageBitmap = async () => new Canvas(4, 4);
globalThis.Image = class extends Canvas {
  set src(v) {
    setTimeout(() => this.onload?.(), 0);
  }
  decode = async () => {};
};
globalThis.Worker = class {
  postMessage() {}
  terminate() {}
  addEventListener() {}
};
globalThis.Path2D = class {
  constructor() {
    return any();
  }
};
globalThis.FontFace = class {
  load = async () => this;
};
globalThis.location = new URL(root + 'index.html?still&lite');
globalThis.fetch = async (u) => {
  try {
    return new Response(readFileSync(fileURLToPath(new URL(String(u).split('?')[0], root))));
  } catch {
    return new Response(null, { status: 404 });
  }
};
globalThis.card = any();
registerHooks({
  resolve(name, context, next) {
    if (name === 'three') return { url: root + 'lib/three.module.min.js', format: 'module', shortCircuit: true };
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.startsWith(root) || !url.endsWith('.js')) return next(url, context);
    let source = readFileSync(new URL(url), 'utf8');
    if (url === root + 'js/engine.js')
      source = source.replace(
        /export let renderer, scene, shadowScene, camera;/,
        'export let renderer = globalThis.card, scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1.6, 0.3, 9000);',
      );
    return { format: 'module', source, shortCircuit: true };
  },
});
export async function made(names = [], { hero = false, walk = false, blocks = null } = {}) {
  if (blocks) globalThis.location = new URL(root + 'index.html?still&lite&blocks=' + blocks.join());
  const { Vector3 } = await import('three'),
    E = await import('../../js/engine.js'),
    { jobs, from, runJobs } = await import('../../js/hooks.js'),
    solid = await import('../../js/play/solid.js'),
    places = await import('../../js/play/places.js'),
    H = await import('../../js/hero/index.js'),
    { sites } = await import('../../js/lm/index.js'),
    { Kit } = await import('../../js/hero/kit.js'),
    ctx = { E, still: true, C: { t: { x: 0, y: 0, z: 0 }, d: 300 }, Tr: { sim: { cars: [] }, parked: new Map() } },
    work = () => {
      for (let i = 0; jobs.length && i < 1e5; i++) runJobs(50, null, false);
    };
  const { mat, add, kill, scene, shadowScene, renderer, loadTex, shadowsDirty, TFAR } = E;
  (await import('../../js/trees.js')).initTrees(
    { mat, add, kill, scene, shadowScene, renderer, loadTex, shadowsDirty, TFAR },
    false,
  );
  if (!hero) globalThis.location = new URL(root + 'index.html?still&lite&blocks=none');
  await H.init(ctx);
  if (walk) await (await import('../../js/mod/skywalk.js')).init(ctx);
  work();
  for (const n of names) {
    const s = sites[n];
    // as js/main.js does with everything that is always there
    for (const l of s.landmarks) l.o = from(n, () => E.landmark(l));
    await from(n, () => s.init?.(ctx));
    if (s.default) from(n, () => H.raise((H.hero.kits[n] = new Kit(n, [], H.hero.sys)), s.default));
    work();
    // some begin their fine parts when the eye is near
    const eye = new Vector3(s.at[0], 2, -s.at[1]);
    for (let i = 0; i < 40; i++) {
      from(n, () => s.update?.(0.1, eye));
      work();
      places.update(eye.x, eye.z);
    }
  }
  return { E, solid, places, H, sites };
}
