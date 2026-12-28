// node tools/test/shaders.mjs [-v]: every shader program of the whole game, whoever owns it, in its three variants (desktop, Windows, phone).
// Nobody has to add anything: the real page goes from place to place with a WebGL that draws nothing and writes down all it is given. Then
//   1. a browser compiles and links each program, 2. glslangValidator reads each shader as well, and
//   3. those for Windows are searched for what the compiler of Direct3D refuses and no other one minds (tools/dev/kit/d3d.mjs): a gradient in a
//      loop, an output that is not always set. There is no Direct3D here: well in this test is not yet seen on Windows
//   4. a `void main` in the files of the game that never came by is a fault too: a shader nobody saw is not a shader that is well. It has to
//      come in the full variant and in the one for Windows; the phone, whose shaders are those of Windows but for a few, goes a shorter way.
// --keep DIR judges nothing: it writes the programs for Windows there (NAME.v, NAME.f, names.txt), for tools/windows-shaders/run.sh.
// It needs the data of the city and of the country (tools/dev/setup.sh), four processors and some 8 GB of memory. Just under two minutes.
import http from 'node:http';
import { createRequire } from 'node:module';
import { execFile, execSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { faults } from '../dev/kit/d3d.mjs';
const root = new URL('../../', import.meta.url),
  began = Date.now(),
  loud = process.argv.includes('-v'),
  keep = process.argv.includes('--keep') ? process.argv[process.argv.indexOf('--keep') + 1] : '',
  secs = () => ((Date.now() - began) / 1000).toFixed(0) + ' s';
// ---- the page as it is, with a mark in every shader that says which file it comes from ----
const MAIN = /void main\s*\((?:void)?\)\s*\{(?!['"`])/g; // not where the words are only searched for: 'void main() {'
const read = (f) => readFileSync(new URL(f, root), 'utf8'),
  lineOf = (text, at) => text.slice(0, at).split('\n').length,
  marked = (file, text) => text.replace(MAIN, (m, at) => `${m}/*@${file}:${lineOf(text, at)}@*/`);
// the files of the game: all that js/main.js and the workers reach. Test pages and workbenches are none of it
const files = new Set(),
  known = new Set(readdirSync(new URL('js/', root), { recursive: true }).map((f) => 'js/' + f.replaceAll('\\', '/')));
for (const todo = ['js/main.js']; todo.length;) {
  const f = todo.pop();
  if (files.has(f) || !known.has(f)) continue;
  files.add(f);
  for (const [, , q] of read(f).matchAll(/(from|import|import\(|URL\(|\?|:|\()\s*['"`]([^'"`\s]+\.js)['"`]/g))
    todo.push(q.startsWith('.') ? new URL(q, 'http://x/' + f).pathname.slice(1) : q);
  // import(`./${id}/index.js`): any of them
  for (const [, q] of read(f).matchAll(/import\(\s*`([^`]*\$\{[^`]*)`/g)) {
    const like = new RegExp('^' + new URL(q.replace(/\$\{[^}]*\}/g, '__any__'), 'http://x/' + f).pathname.slice(1).replace(/[.]/g, '\\.').replace(/__any__/g, '[^/]+') + '$'); // prettier-ignore
    for (const k of known) if (like.test(k)) todo.push(k);
  }
}
// what this city never makes: file -> why
const NEVER = {
  'js/mod/air.js:403': 'the lights of the airliners: only for a city with a runway in js/city.js',
  'js/th/humans/crowd.js:129': 'the soft shade under a figure: so far only on the page js/th/humans/test.js',
  'js/th/humans/crowd.js:132': 'as above',
};
const mains = [...files]
  .flatMap((f) => [...read(f).matchAll(MAIN)].map((m) => `${f}:${lineOf(read(f), m.index)}`))
  .filter((m) => !NEVER[m]);
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' }; // prettier-ignore
// what the page gets otherwise than it is written
const CHANGED = [
  // three.js tells of every material it makes, whether it is ever drawn or not
  ['/lib/three.module.min.js', /this\.isShaderMaterial=!0,/, '$&globalThis.MADE?.push(new WeakRef(this)),'],
  // the page stands as soon as its squares are there: signs, photographs and grown trees take half a minute more and bring no shader of their own
  ['/js/engine.js', 'export const idle = () =>', 'export const idle = () => true ||'],
];
let fault = null;
const server = http.createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  try {
    let s = readFileSync(new URL('.' + (path === '/' ? '/index.html' : path), root));
    if (path.startsWith('/js/') && path.endsWith('.js')) s = marked(path.slice(1), s.toString());
    for (const [file, was, now] of CHANGED)
      if (path.endsWith(file)) {
        const t = s.toString();
        s = t.replace(was, now);
        if (s === t) throw new Error(`${file} looks different now: mend CHANGED in tools/test/shaders.mjs`);
      }
    r.writeHead(200, { 'content-type': TYPE[extname(path)] || 'application/octet-stream' }).end(s);
  } catch (e) {
    if (e.code !== 'ENOENT' && e.code !== 'EISDIR') fault ??= e.message;
    r.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const need = createRequire(import.meta.url);
let play;
try {
  play = need('playwright');
} catch {
  play = need(execSync('npm root -g').toString().trim() + '/playwright');
}

/** in the browser, before anything else: a WebGL that says yes to everything, does nothing, and takes down each program it is given */
function listen([win, city]) {
  globalThis.FORCE_WIN = win;
  globalThis.MADE = [];
  const G = WebGL2RenderingContext.prototype,
    text = new WeakMap(),
    halves = new WeakMap(), // program -> [vertex, fragment]
    seen = (globalThis.SEEN = new Map()), // both texts -> [vertex, fragment]
    { createShader, createProgram, getExtension, getProgramParameter } = G,
    none = () => {};
  for (const n of Object.getOwnPropertyNames(G))
    if (!/^(get|is|create|check|fence|clientWait|constructor)/.test(n) && typeof Object.getOwnPropertyDescriptor(G, n).value === 'function') G[n] = none; // prettier-ignore
  G.createShader = function (type) {
    const s = createShader.call(this, type);
    if (s) text.set(s, [type === this.VERTEX_SHADER ? 0 : 1, '']);
    return s;
  };
  G.shaderSource = (s, t) => void (text.get(s)[1] = t);
  G.createProgram = function () {
    const p = createProgram.call(this);
    if (p) halves.set(p, []);
    return p;
  };
  G.attachShader = (p, s) => void (halves.get(p)[text.get(s)[0]] = s);
  G.linkProgram = (p) => {
    const both = halves.get(p).map((s) => text.get(s)[1]);
    seen.set(both.join('\0'), both);
  };
  G.getShaderParameter = () => true;
  G.getProgramParameter = function (p, what) {
    const v = getProgramParameter.call(this, p, what);
    return typeof v === 'number' ? v : true; // linked, and at once
  };
  // what takes long and brings no shader: lettering, reliefs, sound, and in the city the trees that are grown, as the country has them too
  const P = CanvasRenderingContext2D.prototype,
    size = { width: 10, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2, fontBoundingBoxAscent: 8, fontBoundingBoxDescent: 2 }; // prettier-ignore
  P.measureText = () => size;
  P.fillText = P.strokeText = none;
  const W = Worker;
  globalThis.Worker = function (url, o) {
    if (
      !(
        city ? /\/(grow|reliefs-worker|karst-worker|sound\/worker)\.js/ : /\/(reliefs-worker|karst-worker|sound\/worker)\.js/
      ).test(url)
    )
      return new W(url, o);
    return Object.assign(new EventTarget(), { postMessage: none, terminate: none });
  };
  G.checkFramebufferStatus = function () {
    return this.FRAMEBUFFER_COMPLETE;
  };
  G.getExtension = function (n) {
    const x = getExtension.call(this, n);
    if (x) for (const k in x) if (typeof x[k] === 'function' && !/^(get|is|create)/.test(k)) x[k] = none;
    return x;
  };
}

/** in the browser, on an empty page: what it has against each of these pairs, or '' */
function build(pairs) {
  const gl = document.createElement('canvas').getContext('webgl2'),
    done = new Map();
  for (const n of ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'WEBGL_multi_draw', 'KHR_parallel_shader_compile']) gl.getExtension(n); // prettier-ignore
  const half = (type, t) => {
    if (done.has(type + t)) return done.get(type + t);
    const s = gl.createShader(type);
    gl.shaderSource(s, t);
    gl.compileShader(s);
    done.set(type + t, s);
    return s;
  };
  // all are handed over first: they are compiled side by side as long as nobody asks
  return pairs
    .map(([v, f]) => {
      const p = gl.createProgram(),
        a = half(gl.VERTEX_SHADER, v),
        b = half(gl.FRAGMENT_SHADER, f);
      gl.attachShader(p, a);
      gl.attachShader(p, b);
      gl.linkProgram(p);
      return [p, a, b];
    })
    .map(([p, a, b]) => {
      const bad = [a, b].map((s, i) => (gl.getShaderParameter(s, gl.COMPILE_STATUS) ? '' : (i ? 'fragment ' : 'vertex ') + gl.getShaderInfoLog(s))).find((t) => t); // prettier-ignore
      return bad || (gl.getProgramParameter(p, gl.LINK_STATUS) ? '' : gl.getProgramInfoLog(p) || (gl.isContextLost() ? 'the context was lost' : 'does not link')); // prettier-ignore
    });
}

/** in the browser: from place to place */
async function drive({ city, country, brief, skins, mains }) {
  const { E, C, mods, Tr, ll, THREE } = B,
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    { runJobs, waiting, places } = await import('/js/hooks.js'),
    { play } = await import('/js/play/index.js'),
    { updateMods } = await import('/js/mods.js'),
    weather = await import('/js/mod/weather.js'),
    log = [],
    t0 = performance.now();
  // one material of each kind that was ever made; most are never drawn here
  const kinds = new Map(),
    marks = new Set(); // the mains among them
  const gather = () => {
    for (const w of MADE.splice(0)) {
      const m = w.deref();
      const text = m && m.vertexShader + m.fragmentShader;
      // the same text with other #defines is another program
      if (!m || kinds.has(text + JSON.stringify(m.defines))) continue;
      kinds.set(text + JSON.stringify(m.defines), m);
      for (const [, k] of text.matchAll(/@(js\/[^@]*)@/g)) marks.add(k);
    }
  };
  const attempt = async (what, f, files = null) => {
    of = files;
    try {
      await f();
    } catch (e) {
      log.push(['!', `${what}: ${e.stack}`]);
      if (e) window.FAULT = `${what}: ${e.stack}`;
    }
    gather();
    log.push([((performance.now() - t0) / 1000).toFixed(1), what, SEEN.size, kinds.size]);
  };
  // the page's own step, until nothing new has come for a while (no file, no material, no job) and all the shaders of the files `of` are made
  // (one of each file is enough: many files have a shader for Windows and another for the rest; after must() each of them has to come)
  const must = (files) => Object.assign(files, { all: true });
  let of = null;
  const lacks = () => {
    if (!of) return false;
    const file = (m) => m.split(':')[0],
      got = (m) => marks.has(m);
    return mains.some((m) => of.test(m) && !got(m) && (of.all || !mains.some((o) => file(o) === file(m) && got(o))));
  };
  const settle = async () => {
    const t = performance.now();
    let k = 0,
      since = t, // nothing at all has come
      fresh = t, // no new material has come
      last = '',
      n = 0;
    // what has to come is waited for longer: beside other programs a machine may be three times as slow
    while (performance.now() - t < (of?.all ? 90000 : 30000)) {
      runJobs(80, E.camera.position);
      // a picture now and then is enough
      if (k++ % 8 === 0) tick(0.05);
      else {
        E.recentre();
        updateMods(0.05, E.camera.position);
        C.update(0.05);
        E.stream(E.camera.position, C.t);
      }
      await wait(1);
      gather();
      const time = performance.now(),
        now = [performance.getEntriesByType('resource').length, waiting(E.camera.position, 900), E.stat.want].join();
      if (kinds.size !== n) ((n = kinds.size), (fresh = since = time));
      if (now !== last) ((last = now), (since = time));
      // what is still lacking after that is made elsewhere, or missed below
      if (of?.all && lacks()) continue;
      if (time - since > 200 && (!lacks() || time - since > 8000)) return;
      if (time - fresh > (lacks() ? 12000 : 5000)) return;
    }
    log.push(['?', `still waiting for ${of ?? 'quiet'} after ${of?.all ? 90 : 30} s`]);
  };
  const fly = async (x, z, d, y) => (C.set({ x, z, d, yaw: 0, pit: 0.3, y }), await settle());
  const go = (what, lon, lat, d, y, files) => attempt(what, () => fly(...ll(lon, lat), d, y), files);
  performance.setResourceTimingBufferSize(1e5);
  const game = async () => {
    await attempt(
      'on foot',
      async () => {
        play.enter('foot', { x: E.camera.position.x, z: E.camera.position.z });
        await settle();
      },
      must(/^js\/play\/hero\/draw\.js/),
    );
    await attempt(
      'driving',
      async () => {
        play.enter('drive', { ride: 'tuktuk' });
        await settle();
      },
      must(/^js\/play\/garage\/skin\.js/),
    );
    await attempt('flying', async () => {
      play.enter('fly');
      await settle();
      play.enter('map');
    });
  };
  const abroad = async () => {
    // the game itself comes last, part by part
    await attempt('the game', async () => {
      for (let k = 0; k < 2000 && !mods.transit.update; k++) (runJobs(30, E.camera.position), await wait(10));
    });
    // `lite` is no phone to the rain, so the phone's own way of drawing wet ground is asked for by name
    if (brief) (await import('/js/shade/rain.js')).setSmall(true);
    for (const k of weather.KINDS) await attempt(k, async () => (weather.set(k, 0), tick(0.4), tick(0.4), tick(0.4)));
    // ash comes down in any month, but only near the ground
    await attempt(
      'smoke',
      async () => (weather.set('smoke', 0), await fly(...ll(100.0601, 13.8204), 12, 1)),
      must(/^js\/sky\/drift\.js/),
    );
    await attempt('night', async () => (E.setHour(21), await settle()));
    await go('a temple of the country', 100.0601, 13.8204, 160, 25);
    if (brief) return;
    await attempt(
      'a festival',
      async () => {
        const yipeng = await import('/js/th/lanna/yipeng.js');
        yipeng.force(1);
        E.setHour(20);
        await fly(...ll(98.9931, 18.7876), 160, 5);
      },
      must(/^js\/cut\.js/),
    );
    await attempt('the sea', async () => {
      E.setHour(11);
      await fly(...ll(98.7784, 7.6784), 40, 0);
      const deep = await import('/js/play/deep.js');
      deep.under(3, true, -9);
      deep.breathe(0.1, [0, 0, 0], 3);
      deep.under(3, false, -9);
    });
    // the skin of every place: its drawing is read as the worker reads it, and only what it asks for counts
    await attempt('skins', async () => {
      const { places: all } = await import('/js/th/index.js'),
        { materials } = await import('/js/th/kit/shade.js'),
        { Paper, finish } = await import('/js/th/kit/paper.js'),
        { SORTS } = await import('/js/th/kit/apart.js');
      for (const { id } of all.filter((p) => skins.includes(p.id))) {
        const { place, build } = await import(`/js/th/${id}/index.js`),
          P = new Paper(place, { files: '/th/' }),
          got = [];
        P.skin = (o) => got.push(o);
        try {
          await finish(build(P));
        } catch (e) {
          if (!got.length) throw e;
        }
        const look = materials(id);
        for (const o of got) look.skin(o);
        if (got.length) for (const [cast, alone] of [[false, false], [true, false], [false, true], [true, true]]) for (const s of SORTS) look.mat(cast, alone, {}, 'own', s); // prettier-ignore
        gather();
      }
    });
    // friends beyond the first few metres; without a server nobody ever comes
    await attempt(
      'a friend further off',
      async () => {
        const { FIGURES } = await import('/js/play/hero/figures.js');
        (await import('/js/play/online/afar.js')).call(Object.keys(FIGURES)[0]);
        await settle();
      },
      must(/^js\/play\/online\/afar\.js/),
    );
    // what only a certain moment of the game brings: made here by hand, by its own code
    await attempt('moments', async () => {
      const at = E.camera.position,
        { Line } = await import('/js/play/hud/line3d.js'),
        { Lanterns } = await import('/js/play/missions/lanterns.js'),
        things = await import('/js/play/missions/things.js'),
        clouds = await import('/js/th/transit/clouds.js');
      (await import('/js/land/patch.js')).atOnce(); // the fine sheet of rock, else only near the places that have one
      new Line(E);
      new Lanterns(E);
      const { Parade } = await import('/js/play/missions/parade.js');
      new Parade(E, null, {}, [
        [0, 0],
        [60, 0],
      ]); // the stars along a story's way
      new (await import('/js/play/missions/fleet.js')).Fleet(E, { boats: [[0, 0]], lit: 0 }); // the lamps of the boats lost in the storm
      (await import('/js/th/bang-bao-light/beam.js')).beam({ id: 'bang-bao-light', at: [0, 0], y0: 6, state: 'near' });
      const { Rocket } = await import('/js/play/missions/rocket.js');
      new Rocket(E, null, {}); // the smoke of the rain festival's rocket
      const { Fireballs } = await import('/js/play/missions/fireballs.js');
      new Fireballs(E, null, {}); // the lights of the Naga
      const { Kite } = await import('/js/play/missions/kite.js');
      new Kite(E, null, {}).string.visible = true; // the string of the moon kite
      const { smoke } = await import('/js/th/market/smoke.js'),
        { materials } = await import('/js/th/kit/shade.js');
      smoke({ id: 'smoke', look: materials('smoke'), pose() {} }, [[0, 0, 0]]);
      (await import('/js/th/nakhon-pathom/bulbs.js')).bulbs({ id: 'bulbs', look: materials('bulbs'), pose() {} }, [[0, 0, 0]]);
      (await import('/js/th/erawan-falls/mist.js')).mist(
        { id: 'mist', look: materials('mist'), pose() {} },
        [[0, 0, 0, 1, 0, 1]],
        [[0, 0, 0, 1]],
      );
      (await import('/js/th/thi-lo-su/rainbow.js')).rainbow(
        { id: 'rainbow', pose() {} },
        [
          [0, 0, 9, 1],
          [9, 0, 9, 1],
        ],
        0,
        [1, 1, 1],
      );
      (await import('/js/th/yasothon-rockets/trail.js')).trail(
        { id: 'trail', look: materials('trail'), pose() {} },
        [0, 0, 0],
      ).mesh.visible = true;
      (await import('/js/th/hot-waterfall/rings.js')).rings({ id: 'rings', look: materials('rings'), pose() {} }).mesh.visible =
        true;
      (await import('/js/th/animals/smoke.js')).init();
      (await import('/js/th/animals/swarm.js')).all();
      (await import('/js/th/animals/sleeper.js')).make();
      (await import('/js/th/animals/reef.js')).init();
      (await import('/js/th/beach/crowd.js')).show([{ q: { as: 'lounge', E: 0, N: 0, a: 0, side: 1, y: 0 } }], E.G.uSun);
      const show = await import('/js/th/animals/show.js'),
        { KINDS } = await import('/js/th/animals/kinds/index.js'),
        some = [true, false].map((afloat) => Object.values(KINDS).find((K) => !!K.afloat === afloat).id);
      for (let k = 0; k < 1000 && !some.map(show.want).every(Boolean); k++) await wait(20);
      things.stools([{ E: 0, N: 0, y: 0, yaw: 0 }]);
      clouds.show(0.5, true, 2000);
      E.setHour(21);
      tick(0.05);
      const hero = await import('/js/play/hero/index.js'),
        { everyone } = await import('/js/play/hero/draw.js');
      await hero.picture(hero.OUTFITS[0].outfit ?? hero.OUTFITS[0]);
      await hero.look(hero.OUTFITS[0].look); // the player's own body is made only when somebody lands
      for (const f of everyone) f.goods.get('umbrella');
      new (await import('/js/th/folk/close.js')).Close(); // else only when somebody happens to pass close by
      // the painted crowd close up: 'lite' counts as a phone, which never fetches the finest figures
      // (one of our own: the game's comes when the streets are ready, on a busy machine too late)
      const own = (await import('/js/mod/people.js')).painted.by ?? new (await import('/js/th/folk/drawn.js')).Drawn(),
        man = own.figures[0];
      own.call(0);
      for (let k = 0; k < 1500 && !man.ready; k++) (tick(0.05), await wait(20));
      await man.near(true);
      for (let k = 0; k < 1500 && man.fine !== 'here'; k++) (tick(0.05), await wait(20));
      const { lamps } = await import('/js/th/folk/lamps.js');
      lamps.begin();
      lamps.at(at.x, 0, at.z, () => 0);
      lamps.end();
      const cave = Array.from({ length: 8 }, (_, i) => [i * 10, 0, 0, 4]);
      (await import('/js/th/morakot/dark.js')).look(
        { state: 'on', y0: 0, toScene: (x, z) => [x, z] },
        { x: 0, y: 1, z: 0 },
        cave,
      );
      (await import('/js/th/phraya-nakhon/dark.js')).look(
        { id: 'cave', state: 'on', y0: 0, damps: [{ x: 0, y: 0, z: 0, r: 60 }], toScene: (x, z) => [x, z] },
        { x: 0, y: 1, z: 0 },
        [0, 1].map((i) => ({ x: i * 30, y: 40, z: 0, a: 9, b: 9 })),
      );
      (await import('/js/th/animals/deep.js')).look({ x: 0, y: -5, z: 0 }, 0, {
        water: () => 0,
        ground: () => -30,
        sea: () => true,
      });
      tick(0.05);
    });
  };
  if (city) {
    // the page begins at a park, whose lamps come with its paths: on a busy machine later than everything else there
    await attempt('lamps of a park', settle, must(/^js\/lights\.js/));
    // every site of the city that has a folder of its own
    for (const [n, L] of [...places].filter(([n]) => !/^(siam|th:)/.test(n)))
      await attempt(n, () => fly(L[0][0], -L[0][1], 150, 0), new RegExp(`^js/lm/${n}/`));
    await game();
  }
  if (country) await abroad();
  // all that was made and never drawn
  await attempt('the rest', async () => {
    const R = E.renderer,
      geo = new THREE.PlaneGeometry();
    const texts = [...SEEN.values()];
    for (const m of kinds.values()) {
      if (!/@js\//.test(m.vertexShader + m.fragmentShader)) continue; // three.js has one or two of its own that it never uses
      const given = Object.entries(m.defines ?? {}).filter(([, x]) => x !== false),
        same = (f) => given.every(([k, x]) => f.includes(`#define ${k} ${x}\n`));
      if (texts.some(([v, f]) => v.endsWith(m.vertexShader) && f.endsWith(m.fragmentShader) && same(f))) continue;
      const S = new THREE.Scene();
      S.add(
        /\bbatchingMatrix\b/.test(m.vertexShader)
          ? new THREE.BatchedMesh(1, 4, 6, m)
          : /\binstanceMatrix\b/.test(m.vertexShader)
            ? new THREE.InstancedMesh(geo, m, 1)
            : new THREE.Mesh(geo, m),
      );
      R.compile(S, E.camera);
    }
  });
  return { log, programs: [...SEEN.values()] };
}

const SMALL = { viewport: { width: 320, height: 200 } },
  PHONE = { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }; // its shaders are those of Windows, but for a few
const CITY = 'at=100.5415,13.7305,160,0,25',
  COUNTRY = 'at=100.0601,13.8204,160,0,25';
const PAGES = [
  ['desktop', false, SMALL, CITY, { city: true }],
  ['windows', true, SMALL, CITY, { city: true }],
  ['desktop', false, SMALL, COUNTRY, { country: true }],
  ['windows', true, SMALL, COUNTRY, { country: true }],
  ['phone', true, PHONE, COUNTRY, { country: true, brief: true }],
];
// the places whose own files ask for a skin
const skins = readdirSync(new URL('js/th/', root), { withFileTypes: true }).filter((d) => d.isDirectory() && known.has(`js/th/${d.name}/place.js`) && readdirSync(new URL(`js/th/${d.name}/`, root)).some((f) => f.endsWith('.js') && /\.skin\(/.test(read(`js/th/${d.name}/${f}`)))).map((d) => d.name); // prettier-ignore
const browser = await play.chromium.launch({ args: ['--use-gl=angle', '--use-angle=null', '--ignore-gpu-blocklist'] }); // the compiler of a browser, and no card
let bad = 0;
const say = (text) => (bad++, console.log('BROKEN ' + text));

// ---- the judges ----
// What is known. No leave to add more: whoever mends one takes it out here, and the test asks for it. Direct3D can live with these as far as
// anybody knows: the loops have a fixed number of rounds and can be unrolled, and who calls the functions looks at nothing after a `false`
const KNOWN = [
  'js/shade/water.js: ns() in a loop of main()',
  'js/bird/draw.js: texture() in a loop of main()',
  'js/shade/sky.js: sun() in a loop of main()',
  'js/lm/chatuchak/skin.js: keeper() does not always set c',
  'js/shade/rain.js: water() does not always set p, n, V, ro, pud, w, d',
];
const sources = [...files].map((f) => [
  f,
  read(f)
    .split('\n')
    .map((l) => l.trim()),
]);
/** where a line of a shader is written: its text looked up in the files; -> file:line, or the file with the main() it ended up in */
const written = (text, line) => {
  const l = (text.split('\n')[line - 1] ?? '').replace(/\/\*@.*?@\*\//g, '').trim(),
    own = main(text),
    home = own.split(':')[0];
  // the same line may stand in several files: then the one with the main() of this shader is meant
  if (l.length > 8)
    for (const [f, L] of [...sources].sort((a, b) => (b[0] === home) - (a[0] === home))) {
      const i = L.findIndex((q) => q.startsWith(l) || (l.length > 20 && q.includes(l)));
      if (i >= 0) return `${f}:${i + 1}`;
    }
  return own;
};
const main = (text) => /@(js\/[^@]*)@/.exec(text)?.[1] ?? 'a shader of three.js';
const dir = mkdtempSync(join(tmpdir(), 'shaders-'));
let made = 0;
const has = spawnSync('glslangValidator', ['--version']).status === 0;
/** without the one extension that glslangValidator and the compiler for Windows do not know, and what comes with it */
const plain = (text) =>
  text.replace(/#extension GL_ANGLE_multi_draw.*/, /#define gl_DrawID/.test(text) ? '' : '#define gl_DrawID 0');
/** the tree of a shader as glslangValidator prints it */
const parse = (kind, text) =>
  new Promise((ok) => {
    const f = join(dir, `${made++}.${kind}`);
    writeFileSync(f, plain(text));
    execFile('glslangValidator', ['-i', f], { maxBuffer: 1 << 28 }, (e, out) => ok([!e, out]));
  });
const all = new Map(), // both texts -> { both, in: which variants }
  halves = new Map(), // kind and text -> { kind, text, in }
  found = new Map(); // file and what -> file:line
const bench = await browser.newPage();
await bench.goto(`http://127.0.0.1:${server.address().port}/js/th/kit/README.md`);
const take = (name, programs) => {
  for (const both of programs) {
    if (!/@js\//.test(both.join())) continue; // three.js's own
    const k = both.join('\0');
    if (!all.has(k)) all.set(k, { both, in: new Set() });
    all.get(k).in.add(name);
  }
};
/** all of them in one go: the browser is many times slower with several smaller lots */
async function judge() {
  const list = [...all.values()],
    told = new Set(), // one fault often sits in many programs: once a line is enough
    tell = (text, line, who, why) => {
      const at = line ? written(text, line) : main(text);
      if (told.has(at)) return;
      told.add(at);
      say(`${at} (${[...who].join(', ')}): ${why}${line ? `\n    ${text.split('\n')[line - 1]?.trim().slice(0, 160)}` : ''}`);
    };
  for (const q of list)
    q.both.forEach((text, i) => {
      const kind = i ? 'frag' : 'vert',
        h = halves.get(kind + text) ?? { kind, text, in: new Set() };
      for (const v of q.in) h.in.add(v);
      halves.set(kind + text, h);
    });
  const built = bench.evaluate(build, list.map((q) => q.both)); // prettier-ignore
  const parts = has ? [...halves.values()] : [],
    trees = [];
  let next = 0;
  const work = async () => {
    for (let h; (h = parts[next++]);) trees.push([h, ...(await parse(h.kind, h.text))]);
  };
  await Promise.all([work(), work(), work()]);
  (await built).forEach((why, i) => {
    if (!why) return;
    const { both, in: who } = list[i],
      line = +/ERROR: 0:(\d+)/.exec(why)?.[1] || 0;
    tell(
      both[/^vertex/.test(why) ? 0 : 1],
      line,
      who,
      why
        .replace(/^(vertex|fragment) /, '')
        .trim()
        .split('\n')[0],
    );
  });
  for (const [{ kind, text, in: who }, well, out] of trees)
    if (!well) {
      const e = /ERROR: .*?:(\d+): (.*)/.exec(out);
      tell(text, +e?.[1] || 0, who, `glslangValidator: ${e?.[2] ?? out.slice(0, 300)}`);
    } else if (who.has('windows'))
      for (const { line, what } of faults(kind, out)) {
        const at = written(text, line);
        found.set(`${at.split(':')[0]}: ${what}`, at);
      }
}

// ---- the run ----
const visit = async ([name, win, how, at, todo]) => {
  const c = await browser.newContext(how),
    p = await c.newPage(),
    who = `${name} ${todo.city ? 'city' : 'country'}`;
  p.setDefaultTimeout(200000);
  p.on('pageerror', (e) => loud && console.log(`${who}: ${e.message.slice(0, 200)}`));
  p.on('console', (m) => loud && m.type() === 'error' && console.log(`${who}: ${m.text().slice(0, 200)}`));
  await p.addInitScript(listen, [win, todo.city]);
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?still&n=1&lite&blocks=mbk&${at}`);
  await p.waitForFunction(() => document.title === 'ready');
  if (loud) console.log(who, 'stands after', secs());
  const o = await p.evaluate(drive, { ...todo, skins, mains });
  for (const l of o.log)
    if (l[0] === '!') say(`${who}: ${l[1]}`);
    else if (loud) console.log(who.padEnd(16), ...l);
  await c.close();
  take(name, o.programs);
};
// three pages at a time, the longest first: more of them only wait for each other
const queue = PAGES.filter(([name]) => !keep || name === 'windows');
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await visit(queue.shift()); })); // prettier-ignore
const drove = secs();
if (keep) {
  mkdirSync(keep, { recursive: true });
  const names = [];
  for (const { both } of all.values()) {
    const [v, f] = both.map((t) => plain(t).replace(/\/\*@.*?@\*\//g, '')),
      name = `${main(both[1]).split(':')[0].replace(/\W+/g, '_')}-${createHash('sha256').update(v).update('\0').update(f).digest('hex').slice(0, 6)}`;
    writeFileSync(join(keep, name + '.v'), v);
    writeFileSync(join(keep, name + '.f'), f);
    names.push(name);
  }
  writeFileSync(join(keep, 'names.txt'), names.join('\n') + '\n');
  await browser.close();
  server.close();
  rmSync(dir, { recursive: true });
  console.log(`${names.length} programs for Windows in ${drove}`);
  process.exit(bad ? 1 : 0);
}
// not before: the server of the pages lives in this process, and would stand still
await judge();
await browser.close();
server.close();
rmSync(dir, { recursive: true });
if (fault) say(fault);

// ---- what Direct3D would say ----
if (!has) console.log('glslangValidator is not installed: only the browser has judged, and nothing was looked at for Direct3D');
for (const [k, at] of found) if (!KNOWN.includes(k)) say(`${at} (Direct3D may refuse this): ${k.split(': ')[1]}`);
if (has) for (const k of KNOWN) if (!found.has(k)) say(`mended: take '${k}' out of KNOWN in tools/test/shaders.mjs`); // prettier-ignore
// ---- was everything seen? In the full variant and in the one for Windows ----
const seen = { desktop: new Set(), windows: new Set(), phone: new Set() };
for (const q of all.values()) for (const [, m] of q.both.join().matchAll(/@(js\/[^@]*)@/g)) for (const v of q.in) seen[v].add(m);
const lost = mains.filter((m) => !Object.values(seen).some((s) => s.has(m)));
for (const m of lost)
  say(`${m}: this shader never came by. Take the test to where the game makes it: drive() in tools/test/shaders.mjs`);
// a shader of one variant only has its brother for the other one in the same file, or in name-win.js
const both = (f) => f.replace(/-win\.js$/, '.js');
for (const [a, b] of [
  ['desktop', 'windows'],
  ['windows', 'desktop'],
])
  // prettier-ignore
  for (const f of new Set([...seen[a]].map((m) => both(m.split(':')[0]))))
    if (![...seen[b]].some((m) => both(m.split(':')[0]) === f)) say(`${f}: seen in the variant ${a}, never in ${b}`);
if (bad) process.exitCode = 1;
else console.log(`ok: ${all.size} programs of ${mains.length} shaders in ${new Set(mains.map((m) => m.split(':')[0])).size} files, desktop, Windows and phone, compiled and linked in ${secs()} (${drove} of it on the way)`); // prettier-ignore
