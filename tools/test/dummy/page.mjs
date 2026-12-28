// A page without a browser: just enough of a document, a graphics card that draws nothing, and real workers. The scripts of the page run
// as they are; what they ask of the card is counted, and every shader is held against the uniforms its material brings.
//   import { open } from './dummy/page.mjs';   const B = await open('?still&at=98.98,18.78,300');   // window.B of js/main.js
import { Worker as Thread } from 'node:worker_threads';
import { BASE, any, paper, lost } from './files.mjs';
export { lost };
export const said = []; // errors and warnings, as [kind, text]
for (const kind of ['error', 'warn']) {
  const tell = console[kind];
  console[kind] = (...a) => {
    said.push([kind, a.map((q) => q?.stack || String(q)).join(' ')]);
    if (process.env.LOUD) tell(...a);
  };
}
// ---- the card ----
export const card = { draws: 0, sources: new Map() };
const names = new Map(); // number -> name of a constant
function graphics(canvas) {
  let next = 5000;
  const numbers = {},
    limit = { MAX_TEXTURE_SIZE: 8192, MAX_CUBE_MAP_TEXTURE_SIZE: 8192, MAX_SAMPLES: 4, MAX_VERTEX_UNIFORM_VECTORS: 1024, MAX_FRAGMENT_UNIFORM_VECTORS: 1024, MAX_VARYING_VECTORS: 30, MAX_UNIFORM_BUFFER_BINDINGS: 24, MAX_3D_TEXTURE_SIZE: 2048, MAX_ARRAY_TEXTURE_LAYERS: 2048 }, // prettier-ignore
    own = {
      canvas,
      drawingBufferWidth: 800,
      drawingBufferHeight: 450,
      getParameter: (n) => {
        const k = names.get(n) || '';
        if (k === 'VERSION') return 'WebGL 2.0';
        if (k === 'SHADING_LANGUAGE_VERSION') return 'WebGL GLSL ES 3.00';
        if (/VENDOR|RENDERER/.test(k)) return 'none';
        if (/BOX|VIEWPORT/.test(k)) return new Int32Array([0, 0, 800, 450]);
        if (/FORMATS/.test(k)) return [];
        return limit[k] ?? (k.startsWith('MAX_') ? 32 : 0);
      },
      getExtension: (n) => (/s3tc|etc|astc|bptc|rgtc|pvrtc|disjoint|lose/i.test(n) ? null : wrap({})),
      getSupportedExtensions: () => [],
      getContextAttributes: () => ({ alpha: true, depth: false, stencil: false }),
      getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
      checkFramebufferStatus: () => own.FRAMEBUFFER_COMPLETE,
      isContextLost: () => false,
      getError: () => 0,
      getShaderInfoLog: () => '',
      getProgramInfoLog: () => '',
      getShaderParameter: () => true,
      getProgramParameter: (p, n) => (/ACTIVE/.test(names.get(n)) ? 0 : true),
      getUniformLocation: () => null,
      getAttribLocation: () => -1,
      clientWaitSync: () => numbers.ALREADY_SIGNALED,
      getSyncParameter: () => numbers.SIGNALED,
      shaderSource: (s, text) => (s.text = text),
      ...Object.fromEntries(['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'].map((k) => [k, () => void card.draws++])), // prettier-ignore
    };
  function wrap(t) {
    return new Proxy(t, {
      get(t, k) {
        if (k in t || typeof k !== 'string') return t[k];
        if (/^[A-Z][A-Z0-9_]+$/.test(k)) {
          numbers[k] = t[k] = next += 64;
          names.set(next, k);
          return next;
        }
        return (t[k] = /^create|^fence/.test(k) ? () => ({}) : () => undefined);
      },
    });
  }
  return wrap(own);
}
// ---- the document ----
const elements = new Map();
function element(tag = 'div') {
  const on = {},
    own = {
      tagName: tag.toUpperCase(),
      nodeName: tag.toUpperCase(),
      style: new Proxy(
        { setProperty() {}, removeProperty() {} },
        { get: (t, k) => t[k] ?? '', set: (t, k, v) => ((t[k] = v), true) },
      ),
      dataset: {},
      children: [],
      childNodes: [],
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      width: 300,
      height: 150,
      clientWidth: 800,
      clientHeight: 450,
      offsetWidth: 100,
      offsetHeight: 20,
      textContent: '',
      innerHTML: '',
      value: '',
      hidden: false,
      addEventListener: (k, f) => (on[k] ??= []).push(f),
      removeEventListener: (k, f) => (on[k] = (on[k] || []).filter((q) => q !== f)),
      dispatchEvent: () => true,
      getBoundingClientRect: () => ({ left: 0, top: 0, right: 800, bottom: 450, width: 800, height: 450, x: 0, y: 0 }),
      querySelector: (q) => (own['?' + q] ??= element()),
      querySelectorAll: () => [],
      getAttribute: () => null,
      closest: () => null,
      contains: () => false,
      matches: () => false,
      append: (...a) => void own.children.push(...a),
      appendChild: (a) => (own.children.push(a), a),
      cloneNode: () => element(tag),
      play: async () => {},
      decode: async () => {},
      toDataURL: () => 'data:,',
      toBlob: (f) => f(new Blob([])),
      getContext: (kind) => (own.ctx ??= kind === '2d' ? paper(own) : graphics(own)),
      get firstChild() {
        return own.children[0] || null;
      },
      get firstElementChild() {
        return own.children[0] || null;
      },
      set src(v) {
        own.at = v;
        setTimeout(() => (own.onload?.({ target: own }), (on.load || []).forEach((f) => f.call(own, { target: own }))), 1);
      },
      get src() {
        return own.at;
      },
      complete: true,
      naturalWidth: 256,
      naturalHeight: 256,
    };
  return new Proxy(own, { get: (t, k) => (k in t || typeof k !== 'string' ? t[k] : any), set: (t, k, v) => ((t[k] = v), true) });
}
class Worker {
  constructor(url, { name } = {}) {
    this.heard = [];
    this.t = new Thread(new URL('./worker.mjs', import.meta.url), { workerData: { url: String(url), name }, stderr: false });
    this.t.on(
      'message',
      (data) => (this.onmessage?.({ data, target: this }), this.heard.forEach((f) => f({ data, target: this }))),
    );
    this.t.on(
      'error',
      (e) => (said.push(['error', `worker ${name || url}: ${e.stack}`]), this.onerror?.({ message: e.message })),
    );
  }
  postMessage(m, tr) {
    this.t.postMessage(m, Array.isArray(tr) ? tr : tr?.transfer || []);
  }
  addEventListener(kind, f) {
    if (kind === 'message') this.heard.push(f);
  }
  terminate() {
    this.t.terminate();
  }
}
/** Opens js/main.js at an address and waits until it says that it is ready. -> window.B */
export async function open(query, { ms = 900000 } = {}) {
  const w = globalThis,
    put = (k, value) => Object.defineProperty(w, k, { value, writable: true, configurable: true });
  const document = element('document');
  Object.assign(document, { baseURI: BASE, body: element('body'), documentElement: element('html'), head: element('head'), hidden: false, title: '', visibilityState: 'visible', cookie: '' }); // prettier-ignore
  document.querySelector = (q) => elements.get(q) || elements.set(q, element(q === '#c' ? 'canvas' : 'div')).get(q);
  document.getElementById = (q) => document.querySelector('#' + q);
  document.createElement = document.createElementNS = (a, b) =>
    Object.assign(element(b || a), b === 'img' && { width: 256, height: 256 });
  document.createDocumentFragment = () => element('fragment');
  document.createTextNode = () => element('text');
  document.fonts = { load: async () => [], ready: Promise.resolve(), add() {}, check: () => true };
  put('window', w);
  put('self', w);
  put('document', document);
  put('location', new URL('index.html' + query, BASE));
  put('navigator', { userAgent: 'test', hardwareConcurrency: 3, language: 'en', languages: ['en'], maxTouchPoints: 0, platform: '', getGamepads: () => [] }); // prettier-ignore
  put('Worker', Worker);
  put('Image', function () {
    return Object.assign(element('img'), { width: 256, height: 256 });
  });
  for (const k of ['Audio', 'Path2D', 'FontFace', 'ResizeObserver', 'IntersectionObserver', 'MutationObserver', 'AudioContext', 'WebSocket', 'DOMMatrix']) put(k, function () { return any; }); // prettier-ignore
  put('HTMLCanvasElement', class {});
  put('HTMLImageElement', class {});
  put('ImageData', class { constructor(a, b, c) { Object.assign(this, typeof a === 'number' ? { width: a, height: b, data: new Uint8ClampedArray(a * b * 4) } : { data: a, width: b, height: c ?? a.length / 4 / b }); } }); // prettier-ignore
  put('matchMedia', (q) => ({ matches: /coarse/.test(q) && /[?&]phone\b/.test(query), addEventListener() {}, addListener() {} }));
  const store = new Map();
  put('localStorage', {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  });
  put('sessionStorage', w.localStorage);
  put('innerWidth', 800);
  put('innerHeight', 450);
  put('devicePixelRatio', 1);
  put('screen', { width: 800, height: 450, orientation: { addEventListener() {} } });
  put('history', { replaceState() {}, pushState() {}, state: null });
  put('addEventListener', () => {});
  put('removeEventListener', () => {});
  put('dispatchEvent', () => true);
  put('getComputedStyle', () => element().style);
  put('requestAnimationFrame', (f) => setTimeout(() => f(performance.now()), 4));
  put('cancelAnimationFrame', clearTimeout);
  put('requestIdleCallback', (f) => setTimeout(() => f({ timeRemaining: () => 5, didTimeout: false }), 4));
  put('indexedDB', { open: () => any });
  process.on('unhandledRejection', (e) => said.push(['error', 'unhandled ' + (e?.stack || e)]));
  const t = Date.now();
  if (process.env.LOUD) setInterval(() => console.log(((Date.now() - t) / 1000).toFixed(0) + ' s', w.B ? JSON.stringify([w.B.E.stat, w.B.queue().left]) : 'starting'), 10000).unref(); // prettier-ignore
  await import('../../../js/main.js');
  while (document.title !== 'ready') {
    if (Date.now() - t > ms) throw new Error('not ready after ' + ms / 1000 + ' s\n' + said.map((q) => q.join(' ')).join('\n').slice(0, 4000)); // prettier-ignore
    await new Promise((r) => setTimeout(r, 50));
  }
  return w.B;
}
// The lines of a shader that are left once its #if's are decided (only `defined`, names, numbers, && || ! and comparisons)
export function decided(text, defines = {}) {
  const has = new Map(Object.entries(defines).map(([k, v]) => [k, String(v)])),
    open = [], // [is this branch taken, has one been taken already]
    out = [];
  const on = () => open.every((q) => q[0]);
  const yes = (q) => {
    const t = q
      .replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => +has.has(n))
      .replace(/\b[A-Za-z_]\w*\b/g, (n) => (isNaN(+has.get(n)) ? 0 : +has.get(n)));
    return /^[\d\s.()&|!<>=+*-]+$/.test(t) && !!Function('return ' + t)();
  };
  for (const line of text.split('\n')) {
    const [, word, rest = ''] = /^\s*#\s*(\w+)\s*(.*)$/.exec(line) || [];
    if (word === 'if' || word === 'ifdef' || word === 'ifndef') {
      const t = word === 'if' ? yes(rest) : has.has(rest.trim()) === (word === 'ifdef');
      open.push([t, t]);
    } else if (word === 'elif' || word === 'else') {
      const q = open.at(-1),
        t = !q[1] && (word === 'else' || yes(rest));
      open[open.length - 1] = [t, q[1] || t];
    } else if (word === 'endif') open.pop();
    else if (on()) {
      const d = word === 'define' && /^(\w+)\s*(.*)$/.exec(rest);
      if (d) has.set(d[1], d[2]);
      out.push(line);
    }
  }
  return out.join('\n');
}
// what a shader asks for and its material does not bring: it would be 0 without a word
const GIVEN =
  /^(modelMatrix|modelViewMatrix|projectionMatrix|viewMatrix|normalMatrix|cameraPosition|isOrthographic|toneMappingExposure)$/;
export function lacking(material) {
  if (!material?.isShaderMaterial || Object.hasOwn(material, 'onBeforeCompile')) return []; // (or it brings them later)
  const bare = (q) => q.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, ''),
    stages = [material.vertexShader, material.fragmentShader].map((q) => decided(bare(q), material.defines)),
    named = (text, kind) =>
      [...text.matchAll(new RegExp(`\\b${kind}\\s+(?:(?:low|medium|high)p\\s+)?\\w+\\s+([^;]+);`, 'g'))].flatMap(([, q]) =>
        q.split(',').map((n) => n.trim().replace(/\s*\[[^\]]*\]/, '')),
      ),
    out = new Set();
  for (const text of stages) {
    const known = new Set(named(text, 'uniform'));
    for (const n of known) if (!GIVEN.test(n) && !(n in material.uniforms)) out.add(n);
    // and what a stage uses without saying so first: that one would not compile
    for (const [n] of text.matchAll(/\bu[A-Z]\w*\b/g))
      if (
        !known.has(n) &&
        !new RegExp(`\\b(define|float|int|bool|[iu]?vec\\d|mat\\d)\\s+([\\w\\s=.,()*+/-]*,\\s*)?${n}\\b`).test(text)
      )
        out.add(n + ' (undeclared)');
  }
  const [given, taken] = stages.map((q) => named(q, 'varying'));
  for (const n of taken)
    if (!given.includes(n) && new RegExp(`\\b${n}\\b[\\s\\S]*\\b${n}\\b`).test(stages[1])) out.add(n + ' (no such varying)');
  return [...out];
}
