// One of the two pages of online-same.mjs: the game's modules in Node, with time made up. See there.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url),
  none = () => {};

// A canvas that can do what js/mod/people.js asks of it: boxes, filled outlines and thick lines, added up in red and green
class Sheet {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Uint8ClampedArray(w * h * 4);
    const s = this;
    let m = [1, 0, 0, 1, 0, 0],
      path = [];
    const ch = (c) => (c === '#f00' ? 0 : c === '#0f0' ? 1 : -1),
      P = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
      fill = (rings, c) => {
        if (c < 0) return s.px.fill(0);
        let y0 = 1e9, y1 = -1e9; // prettier-ignore
        for (const r of rings) for (const p of r) ((y0 = Math.min(y0, p[1])), (y1 = Math.max(y1, p[1])));
        for (let y = Math.max(0, Math.ceil(y0 - 0.5)); y < Math.min(s.h, y1); y++) {
          const X = [];
          for (const r of rings)
            for (let i = 0; i < r.length; i++) {
              const a = r[i], b = r[(i + 1) % r.length], yy = y + 0.5; // prettier-ignore
              if (a[1] <= yy !== b[1] <= yy) X.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
            }
          X.sort((a, b) => a - b);
          for (let i = 0; i + 1 < X.length; i += 2)
            for (let x = Math.max(0, Math.ceil(X[i] - 0.5)); x < Math.min(s.w, X[i + 1] - 0.5); x++)
              s.px[(y * s.w + x) * 4 + c] = 255;
        }
      };
    this.ctx = {
      setTransform: (...a) => (m = a),
      fillRect(x, y, w, h) {
        fill([[P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)]], ch(this.fillStyle));
      },
      beginPath: () => (path = []),
      moveTo: (x, y) => path.push([P(x, y)]),
      lineTo: (x, y) => path.at(-1).push(P(x, y)),
      closePath: none,
      fill() {
        for (const r of path) fill([r], ch(this.fillStyle));
      },
      stroke() {
        const h = this.lineWidth / 2;
        for (const r of path)
          for (let i = 1; i < r.length; i++) {
            const [a, b] = [r[i - 1], r[i]],
              l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
              [u, v] = [((b[0] - a[0]) / l) * h, ((b[1] - a[1]) / l) * h];
            fill([[[a[0] - u - v, a[1] - v + u], [b[0] + u - v, b[1] + v + u], [b[0] + u + v, b[1] + v - u], [a[0] - u + v, a[1] - v - u]]], ch(this.strokeStyle)); // prettier-ignore
          }
      },
      getImageData: () => ({ data: s.px.slice() }),
    };
  }
  getContext() {
    return this.ctx;
  }
}

export async function page({ T0, cells, skew, at, from, frame, fps, back, map }, port) {
  // ---- a page without a screen ----
  let now = 0; // milliseconds since the beginning, truly
  performance.now = () => now;
  Date.now = () => T0 + now + skew * 1000;
  registerHooks({
    resolve: (s, c, next) =>
      s === 'three' ? { url: new URL('lib/three.module.min.js', root).href, shortCircuit: true } : next(s, c),
    load(u, c, next) {
      if (!u.endsWith('/js/engine.js')) return next(u, c);
      const line = 'export let renderer, scene, shadowScene, camera;',
        source = readFileSync(new URL(u), 'utf8');
      assert(source.includes(line), 'js/engine.js has changed: ' + line);
      return { format: 'module', shortCircuit: true, source: source.replace(line, 'export let renderer = globalThis.card, scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.6, 1, 90000);') }; // prettier-ignore
    },
  });
  const yes = () =>
    new Proxy(function () {}, {
      get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? undefined : yes()),
      apply: () => yes(),
      construct: () => yes(),
      set: () => true,
    });
  globalThis.document = {
    createElement: yes,
    getElementById: yes,
    querySelector: yes,
    addEventListener: none,
    title: '',
    baseURI: root.href,
  };
  globalThis.location = { search: '', hash: '', href: root.href };
  globalThis.matchMedia = () => ({ matches: false, addEventListener: none });
  globalThis.addEventListener = none;
  globalThis.OffscreenCanvas = Sheet;
  globalThis.card = { setRenderTarget: none, render: none, clear: none, compile: none, properties: { get: () => ({}) }, info: { programs: [] } }; // prettier-ignore
  globalThis.fetch = async (u) => {
    // without the hand-made middle of Bangkok, which waits for its buildings
    const b = /hero/.test(u) ? null : await readFile(new URL(String(u).split('?')[0], root)).catch(() => null);
    return new Response(b, { status: b ? 200 : 404 });
  };
  const js = (p) => import(new URL('js/' + p, root).href);
  await js('engine.js');
  const E = await js('engine.js'),
    sky = await js('sky/index.js'),
    weather = await js('mod/weather.js'),
    people = await js('mod/people.js'),
    sim = await js('traffic/sim.js'),
    net = await js('traffic/net.js'),
    { clock } = await js('play/online/clock.js'),
    { hooks, jobs, runJobs } = await js('hooks.js'),
    { openRoofMap } = await js('shade/rain.js'),
    { readLines } = await js('th/transit/lines.js'),
    { O, frameOf } = await js('land/frame.js'),
    { heroReady, plotsReady } = await js('traffic/hero.js'),
    eye = E.camera.position;
  await heroReady;
  await plotsReady;
  const files = new URL('js/th/transit/data/', root),
    read = async (f) => {
      const b = await readFile(new URL(f, files));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    },
    lines = await readLines(read);
  for (const l of lines) await l.load(read);
  // what goes by the clock alone, on the water, in the air and on four legs
  const boats = await (await js('th/transit/water.js')).readWater(read),
    fields = (await js('th/transit/air.js')).readAir(JSON.parse(await readFile(new URL('air.json', files)))),
    balloons = await js('th/transit/balloons.js'),
    habitat = await js('th/animals/habitat.js'),
    SORTS = ['town', 'paddy', 'grass', 'forest', 'orchard', 'sand', 'marsh', 'mangrove', 'crop', 'coconut', 'rock'],
    // open country, a stripe of each sort
    ground = { kind: (E) => SORTS[((Math.floor(E / 512) % 11) + 11) % 11], at: () => 3, water: () => null, town: (E) => +(((Math.floor(E / 512) % 11) + 11) % 11 === 0) * 0.6, region: () => 'south', sea: () => false, ok: () => true, free: () => true, shore: () => true, wall: () => null, month: 8, sites: [] }, // prettier-ignore
    herds = [];
  {
    const squares = [];
    for (let i = 0; i < 44; i++) for (let j = 0; j < 5; j++) squares.push([i, j]);
    // whoever comes from the other side meets them in another order
    for (const [i, j] of back ? squares.reverse() : squares)
      for (const h of habitat.settle(i, j, ground)) if (h.K.day && habitat.plan(h, ground) && h.way.length > 1) herds.push(h);
  }

  (await js('land/files.js')).setRoot(new URL('th/land/', root).href);
  await (await js('land/height.js')).need(at[0] - 2000, at[1] - 2000, at[0] + 2000, at[1] + 2000);

  // ---- where the player is ----
  const me = [0, 0],
    stand = (E_, N_, o) => {
      me[0] = E_;
      me[1] = N_;
      if (o[0] !== O.x || o[1] !== O.z) E.shift(...o);
      eye.set(E_ - O.x, 1.7, -N_ - O.z);
      E.camera.updateMatrixWorld();
    },
    bring = () => {
      // the map arrives in whatever order it likes
      for (const D of back ? [...cells].reverse() : cells) {
        const [ox, oy] = [E.GX + (D.cx + 0.5) * 1250, E.GY + (D.cy + 0.5) * 1250],
          c = {
            cx: D.cx,
            cy: D.cy,
            key: D.cx + '_' + D.cy,
            plan: D,
            cars: D.cars || [],
            full: true,
            wild: true,
            mid: { x: ox, y: 0, z: -oy },
          };
        E.cells.set(c.key, c);
        net.addCell(c, net.minor(D));
        for (const f of hooks.cell) if (f.people ?? /pending/.test(f)) f(c, D);
      }
      net.link();
      sim.settle(); // as js/traffic.js does it when many cars are new
    };
  openRoofMap();
  sky.initSky(true);
  stand(...(from ?? at), from ? frameOf(...from) : frame);
  sky.followClock();
  await sky.skyReady();
  weather.set('live', 0);
  people.init();
  await new Promise((r) => setTimeout(r, 100));
  const strokes = [];
  weather.onStrike.push((d, s) => strokes.push([now / 1000, s.x + O.x, -s.z - O.z]));

  // ---- frames ----
  let n = 0;
  const frame_ = (dt) => {
    now += dt * 1000;
    sim.step(dt);
    weather.update(dt, eye);
    sky.skyStep(dt);
    people.update(dt, eye);
    if (jobs.length) runJobs(50);
  };
  const until = (t) => {
      while (now < t * 1000 - 1e-6) {
        // every now and then the slow one stumbles
        const dt = back && n++ % 90 === 89 ? 0.45 : 1 / fps;
        frame_(Math.min(dt, t - now / 1000));
      }
    },
    // the clock of the server, which net.js asks for on arrival; it is a few hundredths of a second off
    inCompany = () => clock.set(T0 + now + (back ? 18 : -14), 25, 'world');
  if (!from) bring();
  until(4);
  inCompany();
  const MEET = 600;
  until(MEET);
  if (from) {
    // from the map, where the weather was one of its own: the sky takes some seconds to turn
    if (map) (weather.set('clear', 0), until(MEET + 0.1), weather.set('live', 6));
    stand(...at, frame);
    bring();
  }
  const out = [];
  for (const after of [3, 30, 240]) {
    until(MEET + after);
    const t = clock.time(),
      hour = (t / 3600 + 7) % 24,
      run = { boats: [], planes: [], balloons: [], animals: [] },
      trains = [],
      folk = [];
    for (const l of lines) l.each(t, 0, l.len, (no, way, kind, s) => trains.push([`${l.id} ${no} ${way}`, s]));
    people.nearby({ x: at[0] - O.x, y: 1, z: -at[1] - O.z }, 45, (a, i, p) => {
      const q = [p[0] + O.x, -p[2] - O.z];
      // a person is what they wear and the round they are on
      folk.push([`${a.key} ${a[i + 8].toFixed(5)} ${[...a.slice(i + 12, i + 24)].map((x) => x.toFixed(2)).join()}`, ...q]);
    });
    boats.forEach((v, i) => { for (let no = 0; no < v.boats; no++) { const q = v.where(no, t), o = v.place(q[0], q[1], {}); run.boats.push([`${i} ${no}`, o.E, o.N]); } }); // prettier-ignore
    fields.forEach((f, i) => f.each(t, (no, q) => run.planes.push([`${i} ${no}`, q.E, q.N, q.h])));
    const dawn = t - (hour - 7) * 3600;
    balloons.FIELDS.forEach((f, k) => { for (let i = 0; i < f.n; i++) for (const later of [0, 800]) { const o = {}; if (balloons.where(f, i, dawn + later, o)) run.balloons.push([`${k} ${i} ${later}`, o.E, o.N, o.up]); } }); // prettier-ignore
    for (const h of herds) habitat.wash(h.host ?? h, hour);
    for (const h of herds) for (let m = 0; m < h.n; m++) { const o = habitat.where(h, m, t, hour, { rain: 0, wet: 0, hot: 0 }, {}); if (o) run.animals.push([`${h.key} ${m} ${o.act ?? o.do ?? ''}`, o.E, o.N]); } // prettier-ignore
    const w = weather.now;
    out.push({
      after,
      run,
      trains: trains.sort((a, b) => (a[0] < b[0] ? -1 : 1)),
      air: Object.fromEntries(['rain', 'wet', 'cover', 'haze', 'mist', 'smoke', 'gust', 'heat', 'cu', 'high', 'sheet', 'steam'].map((k) => [k, w[k]])),
      folk,
      lights: net.junctions.flatMap((J) => J.app.map((l) => [`${Math.round(J.x + O.x)} ${Math.round(J.y - O.z)} ${Math.round(l.len)} ${l.a1.toFixed(2)}`, net.light(l, sim.clock)])),
      strokes,
      rows: cells.map((c) => [c.cx + '_' + c.cy, [...(people.rowsOf('@' + c.cx + '_' + c.cy) ?? [])].map((v, i) => (i % 24 === 0 || i % 24 === 4 ? v + O.x : i % 24 === 2 || i % 24 === 6 ? v + O.z : v))]),
    }); // prettier-ignore
  }
  // the clock is put right by twenty seconds, as when a device has been asleep: the crowd goes along at once
  clock.set(T0 + now + 20000, 25, 'world');
  until(now / 1000 + 0.5);
  out.at(-1).late = clock.time() - sim.clock;
  port.postMessage(out);
}
