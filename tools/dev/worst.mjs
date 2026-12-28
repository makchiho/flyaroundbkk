// node tools/dev/worst.mjs [PLACE ...] [--over 500] [--parts] : where on the grounds of a place are most triangles drawn, and by what?
// tools/test/place.mjs looks from one spot only. This one walks a grid over the whole place, on the ground and on the lowest floor there is,
// eye 1.7 m high, then looks closer round the dearest spot. Counted as js/th/kit/place.js chooses its levels on a computer (phones: less).
// Without trees, people, animals, moving things, shadows and mirrors. Without a name: all places. --over K: only list those above K thousand;
// --phone: with the shorter distances of a phone, and how many MB the models there take on the card; --parts: the heaviest models too, with their triangles at levels 1 and 2. The shell round the engine is the one of place.mjs.
import { registerHooks } from 'node:module';
import { readdirSync, existsSync } from 'node:fs';
const root = new URL('../../', import.meta.url).href;
globalThis.calls = {};
const stub = (names) =>
  'data:text/javascript,' +
  encodeURIComponent(
    names.map((n) => `export const ${n} = (...a) => ((globalThis.calls.${n} ??= []).push(a), undefined);`).join('\n'),
  );
const engine = `import * as THREE from 'three';
export const scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), Q = { slim: ${process.argv.includes('--phone')} }, G = {}, hour = 19; // evening, when markets are open
export const mat = (vs, fs, u, o) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, ...o });
export const frugal = (q) => q, shadowsDirty = () => {}, dateHere = () => {}, sunbeam = () => {}, mirrorAt = (id, p) => ((globalThis.calls.mirrorAt ??= []).push([id, p]));`;
registerHooks({
  resolve: (n, c, next) => {
    const own = c.parentURL?.includes('/js/th/');
    if (n === 'three') return { url: root + 'lib/three.module.min.js', shortCircuit: true };
    if (own && n.endsWith('/engine.js')) return { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true };
    if (own && n.endsWith('/trees.js')) return { url: stub(['plant', 'uproot', 'growing', 'updateTrees']), shortCircuit: true };
    if (own && n.endsWith('/people.js'))
      return { url: stub(['seat', 'crowd', 'walkway', 'remove', 'file', 'lead', 'outfitOf', 'strideOf']), shortCircuit: true };
    if (own && n.endsWith('/lights.js')) return { url: stub(['addLamps', 'dropLamps', 'updateLights']), shortCircuit: true };
    if (own && n.endsWith('/solid.js')) return { url: stub(['add', 'remove']), shortCircuit: true };
    if (own && n.endsWith('/land/index.js'))
      return {
        url:
          'data:text/javascript,' +
          encodeURIComponent(
            // world: how high the land is, and what is known of it, for the test of the loader
            `const w = (globalThis.world = { fine: true, known: true, rise: 0, wave: 2 });
            export const land = { at: (x, z) => 5 + w.rise + Math.sin(x * .01) * w.wave, ready: () => w.fine, normal: () => [0, 1, 0] };
            export const C = { E: 0, N: 0 }, levels = [{ get reach() { return w.known ? 1e9 : 0; } }];`,
          ),
        shortCircuit: true,
      };
    return next(n, c);
  },
});
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: process.argv.includes('--phone') });
globalThis.Worker = class {
  terminate() {}
  constructor(u) {
    if (/smith|th\/karst-worker/.test(u)) throw 1; // the page does that work itself then
  }
  postMessage() {}
};
globalThis.document = {
  createElement: () => ({
    getContext: () =>
      new Proxy(
        {},
        { get: (t, k) => t[k] ?? (k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => ((t[k] = v), true) },
      ),
  }),
};
const { Place } = await import(root + 'js/th/kit/place.js'),
  { runJobs, jobs } = await import(root + 'js/hooks.js'),
  { hypot, max, min, ceil, floor, round, sqrt } = Math,
  dir = new URL('js/th/', root),
  args = process.argv.slice(2),
  phone = args.includes('--phone'),
  over = args.includes('--over') ? +args.splice(args.indexOf('--over'), 2)[1] : 0,
  names = args.filter((n) => !n.startsWith('-')),
  all = readdirSync(dir).filter((n) => n !== 'kit' && existsSync(new URL(n + '/place.js', dir))),
  gap = (b, x, y, z) => hypot(max(b[0] - x, 0, x - b[3]), max(b[1] - y, 0, y - b[4]), max(b[2] - z, 0, z - b[5])),
  k = (n) => (n / 1000).toFixed(0) + 'k',
  table = [];
for (const name of names.length ? names : all) {
  try {
    table.push(await look(name));
  } catch (e) {
    table.push({ name, worst: -1, text: `${name}: NOT MEASURED, ${e.message.split('\n')[0]}` });
  }
  if (!over) console.log(table.at(-1).text);
}
if (over || table.length > 1) {
  console.log(`\n${table.filter((q) => q.worst > (over || 500) * 1000).length} of ${table.length} above ${over || 500}k:`);
  for (const q of table.sort((a, b) => b.worst - a.worst)) if (q.worst < 0 || q.worst > (over || 500) * 1000) console.log(q.text);
}
process.exit(0);

async function look(name) {
  const { place, build } = await import(root + `js/th/${name}/index.js`),
    P = new Place(place, { flat: true }),
    eye = { x: P.at[0], y: P.y0 + 2, z: P.at[1] },
    part = new Map(), // k -> triangles at each level
    bytes = new Map(), // 'part 3 1' -> what the model weighs
    t0 = performance.now(),
    order = P.order,
    rest = async () => {
      while (!(P.idle && !jobs.length)) {
        if (performance.now() - t0 > 180000) throw new Error('never came to rest');
        P.update(0.016, eye, 0);
        runJobs(8, eye);
        await new Promise((r) => setTimeout(r));
      }
    };
  P.order = (what, a, f) =>
    order.call(P, what, a, (o) => {
      bytes.set(
        `${what} ${a}`,
        Object.values(o).reduce((n, q) => n + (q?.[0]?.byteLength ?? q?.byteLength ?? 0), 0),
      );
      if (what === 'part') (part.get(a[0]) ?? part.set(a[0], [0, 0, 0]).get(a[0]))[a[1]] = o.any ? o.tris : 0;
      if (what === 'part' && a[1] === 1 && o.hits) floors.push(o.hits.floors);
      f(o);
    });
  const floors = [];
  P.begin(build);
  await rest();
  // every model at every level, wherever the eye is; the place would let go again of those far away, so ask for one after the other
  for (const p of P.parts)
    for (const l of p.close ? [1, 2] : [1])
      if (!part.get(p.k)?.[l]) {
        let there = false;
        P.order('part', [p.k, l], () => (there = true));
        for (let i = 0; !there; i++) {
          if (performance.now() - t0 > 180000) throw new Error(`no model of ${p.name}`);
          runJobs(8, eye);
          await new Promise((r) => setTimeout(r));
        }
      }
  const boxes = P.parts.filter((p) => p.box && p.box.every(Number.isFinite) && p.near < 5000).map((p) => p.box);
  // copies: where they stand and how large they are, and their models at every level; on phones those come and go
  const copied = new Map(),
    WORDS = 12; // as in js/th/kit/place.js
  for (const c of P.sets) {
    const { a } = P.sheets.copy, T = [0, 0, 0]; // prettier-ignore
    c.all = Array.from({ length: c.n }, (_, i) => a.subarray((c.first + i) * WORDS, (c.first + i + 1) * WORDS)).map((q) => ({ p: [q[0], q[1], q[2]], big: max(q[4], q[5], q[6]) })); // prettier-ignore
    for (const l of c.close ? [0, 1, 2] : [0, 1]) {
      let there = false;
      order.call(P, 'copy', [c.k, l], (o) => ((there = true), (T[l] = o.any ? o.tris : 0)));
      while (!there) {
        if (performance.now() - t0 > 180000) throw new Error(`no model of ${c.name}`);
        runJobs(8, eye);
        await new Promise((r) => setTimeout(r));
      }
    }
    copied.set(c, T);
  }
  // a place may be made of copies alone: a market of stalls
  if (!boxes.length) for (const c of P.sets) for (const { p: [x, y, z] } of c.all) if (y > -40) boxes.push([x, y, z, x, y, z]); // prettier-ignore
  const X0 = min(...boxes.map((b) => b[0])),
    X1 = max(...boxes.map((b) => b[3])),
    Z0 = min(...boxes.map((b) => b[2])),
    Z1 = max(...boxes.map((b) => b[5])), // prettier-ignore
    step = max(5, sqrt(((X1 - X0) * (Z1 - Z0)) / 4000)),
    mean = P.tally.far / max(1, P.parts.filter((p) => !p.of).length),
    level = (p, x, y, z) =>
      ((d) =>
        p.of
          ? level(p.of, x, y, z) < 2
            ? 0
            : d < P.finest(p)
              ? 2
              : 1
          : d < P.nearer(p)
            ? p.close && d < P.finest(p)
              ? 2
              : 1
            : 0)(gap(p.box, x, y, z)); // pieces of a finest model: Shape.nook()
  const count = (x, y, z, who) => {
    let n = 0;
    for (const p of P.parts) {
      const l = level(p, x, y, z),
        q = l ? part.get(p.k)?.[l] || part.get(p.k)?.[1] || 0 : p.of ? 0 : mean;
      n += q;
      who?.push([q, `${p.name} (${l})`]);
    }
    for (const c of P.sets) {
      let s = 0;
      for (const { p, big } of c.all) {
        const d = hypot(p[0] - x, p[1] - y, p[2] - z) / big;
        if (d < c.far) s += copied.get(c)[c.close && d < c.r[2] ? 2 : d < c.r[0] ? 1 : 0];
      }
      n += s;
      who?.push([s, `${c.name} (copies)`]);
    }
    return n;
  };
  // the lowest floor over a point of a grid
  const heights = (x0, z0, s, nx, nz) => {
    const H = new Float32Array(nx * nz).fill(1e9);
    for (const F of floors)
      for (let i = 0; i + 8 < F.length; i += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = F.subarray ? F.subarray(i, i + 9) : F.slice(i, i + 9), D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); // prettier-ignore
        if (!D) continue;
        for (let b = max(0, ceil((min(az, bz, cz) - z0) / s)); b <= min(nz - 1, floor((max(az, bz, cz) - z0) / s)); b++)
          for (let a = max(0, ceil((min(ax, bx, cx) - x0) / s)); a <= min(nx - 1, floor((max(ax, bx, cx) - x0) / s)); a++) {
            const x = x0 + a * s, z = z0 + b * s, u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; // prettier-ignore
            if (u < 0 || v < 0 || u + v > 1) continue;
            H[b * nx + a] = min(H[b * nx + a], u * ay + v * by + (1 - u - v) * cy);
          }
      }
    return H;
  };
  const walk = (x0, z0, s, nx, nz) => {
    const H = heights(x0, z0, s, nx, nz), out = []; // prettier-ignore
    for (let b = 0; b < nz; b++)
      for (let a = 0; a < nx; a++) {
        const x = x0 + a * s, z = z0 + b * s, h = H[b * nx + a]; // prettier-ignore
        for (const y of h < 1e8 && Math.abs(h) > 1 ? [0, h] : [0]) out.push([count(x, y + 1.7, z), x, y, z]);
      }
    return out.sort((a, b) => b[0] - a[0]);
  };
  const L = walk(X0, Z0, step, floor((X1 - X0) / step) + 1, floor((Z1 - Z0) / step) + 1),
    [, x, , z] = L[0],
    B = [L[0], walk(x - step, z - step, step / 5, 11, 11)[0]].sort((a, b) => b[0] - a[0])[0],
    who = [];
  count(B[1], B[2] + 1.7, B[3], who);
  who.sort((a, b) => b[0] - a[0]);
  // --arrive: what is near where a visitor stands first, all round, not only what is in view
  if (process.argv.includes('--arrive') && place.arrive?.x !== undefined) {
    const { x, z, y = 0 } = place.arrive, w = []; // prettier-ignore
    console.log(`${name} where one arrives: ${k(count(x, y + 1.7, z, w))}; ${w.sort((a, b) => b[0] - a[0]).slice(0, 16).map(([q, t]) => `${t} ${k(q)}`).join(', ')}`); // prettier-ignore
  }
  // what lies on the card there: every level up to the one that is shown; of what is copied each model once
  const held = (x, y, z) => {
    let n = 0;
    for (const p of P.parts) for (let l = level(p, x, y, z); l > 0; l--) n += bytes.get(`part ${[p.k, l]}`) ?? 0; // prettier-ignore
    for (const [q, m] of bytes) if (!/^(part|copy)/.test(q)) n += m;
    // the finer models of a row are there while one of it is near: comeAndGo() in js/th/kit/place.js
    for (const c of P.sets) {
      const d = min(...c.all.map(({ p, big }) => hypot(p[0] - x, p[1] - y, p[2] - z) / big));
      for (const l of [0, 1, 2]) if (!l || d < c.r[l * 2 - 1] * 1.15) n += bytes.get(`copy ${[c.k, l]}`) ?? 0;
    }
    return n;
  };
  const text = `${name}: ${k(B[0])} at x ${round(B[1])}, z ${round(B[3])}, floor ${B[2].toFixed(1)}${phone ? `, ${(held(B[1], B[2] + 1.7, B[3]) / 1e6).toFixed(1)} MB` : ''}; median ${k(L[L.length >> 1][0])}; ${P.parts.length} parts; most by ${who.slice(0, 5).map(([n, w]) => `${w} ${k(n)}`).join(', ')}`; // prettier-ignore
  const more = process.argv.includes('--parts')
    ? P.parts.map((p) => [p, part.get(p.k) ?? [0, 0, 0]]).sort((a, b) => b[1][2] - a[1][2] || b[1][1] - a[1][1]).slice(0, 14).map(([p, q]) => `\n  ${p.name}: ${k(q[1])} within ${p.near} m, ${k(q[2])} within ${p.close} m`).join('') // prettier-ignore
      + P.sets.map((c) => [c, copied.get(c)]).sort((a, b) => b[1][1] - a[1][1]).slice(0, 14).map(([c, q]) => `\n  ${c.name}, ${c.all.length} copies: each ${(q[0] / 1e3).toFixed(1)}k far, ${(q[1] / 1e3).toFixed(1)}k within ${c.r[0].toFixed(0)} m, ${(q[2] / 1e3).toFixed(1)}k within ${(c.r[2] ?? 0).toFixed(0)} m`).join('') // prettier-ignore
    : '';
  P.end();
  return { name, worst: B[0], text: text + more };
}
