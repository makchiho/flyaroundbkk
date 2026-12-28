// node tools/test/floors.mjs [PLACE ...] : does what looks as if one could stand on it carry one, and does what looks like a wall stop one? All
// places, on the true heights of the land, side by side; about a minute. A part or a set of copies with `solid: false` (copies have that by
// themselves!) is hollow: a floor, a deck, a bed or a table 0.6 m wide or more, a hand to 1.2 m over the ground, through which feet sink, and
// walls taller than a person that anybody walks through. What is meant to be so stands in AIRY below, with its reason.
//   --all: also what is on that list    --cost: what `solid: true` would add to each
import { spawn } from 'node:child_process';
import { readdirSync, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
const root = new URL('../../', import.meta.url),
  self = fileURLToPath(import.meta.url),
  args = process.argv.slice(2),
  flags = args.filter((a) => a.startsWith('-')),
  names = args.filter((a) => !a.startsWith('-')),
  dir = new URL('js/th/', root);
// Guests over water that stood there before this was asked (27 December 2026): how many a place still owes. The number only goes down; who mends one lowers it
const OWED = {};
// place/name (a regular expression over both) -> why nobody has to stand on it
const AIRY = [
  [/^(forms|swatches)\//, 'a show of shapes and stuffs, nobody plays there'],
  [/\/(surf|foam|wake)/, 'foam on water'],
  [/\/lilies/, 'leaves on water'],
  [/yasothon-rockets\/(the mud|burnt ground)/, 'the pool of mud the losers sit in, and soot on the grass'],
  [/inthanon-summit\/bog/, 'black puddles between the moss, a shoe sinks in'],
  [/^buffalo-wallow(-suphan)?\/mud$/, 'trodden mud round a pond, a shoe sinks in'],
  [/salt-pans\/crust/, 'wet salt at the edge of the brine, one wades through both'],
  [/promthep\/meadow/, 'the tips of tall grass, one wades through it'],
  [/promthep\/stones in the trail/, 'pebbles no higher than a sole, trodden into the way'],
  [/buffalo-wallow(-suphan)?\/mud/, 'the wet rim of a wallow: a shoe sinks in a little'],
  [/pai-springs\/pool/, 'stones on the rim of a pool one bathes in'],
  [/tha-pai\/planks/, 'the planks of the bridge carry as one floor, a few stand up a little'],
  [/phu-thok\/(steps|stair to level)/, 'stairs of planks: they carry, and what stops one are the rails (g.bar)'],
  [/pai-view\/maize on mats/, 'maize laid out to dry'],
  [/that-phanom\/images/, 'images of the Buddha are not climbed on; they stand on a ledge of the wall'],
  [/erawan-falls\/trail/, 'steps of logs that lie a hand higher than the trodden earth between them'],
  [/si-chum\/offerings/, 'offerings are not walked on'],
  [
    /(sunday-street|saturday-street|kad-kong-ta-street|thalang-market|chiang-khan-street)\//,
    'packed away at night: js/th/walking-street sets floors and walls by itself, section by section',
  ],
  [/hua-hin-night\/(goods|grills)/, 'packed away in the morning; the stands under them are solid'],
  [/maeklong\/(goods|carts|row)/, 'folded away for each train'],
  [/floating-market\/(hulls|cargo|goods)/, 'boats that are paddled about, and what lies in them or on a counter'],
  [
    /(lotus-lake|phi-phi|ko-tapu|maya-bay|ko-panyee|railay|ang-thong|similan|nang-yuan|richelieu|sail-rock)\/(speedboats|tour boats|dive boats|longtails)/,
    'a boat at anchor: a block by hand (fleet() of js/th/andaman.js) keeps one out',
  ],
];
if (!isMainThread) {
  // the land as the page has it, pads and all
  globalThis.fetch = (u) =>
    readFile(new URL(String(u).split('?')[0], root)).then((b) => new Response(b), () => new Response(null, { status: 404 })); // prettier-ignore
  console.warn = () => {};
  globalThis.onmessage = null;
  globalThis.postMessage = (m) => parentPort.postMessage(m);
  await import('../../js/land/worker.js');
  parentPort.on('message', (data) => globalThis.onmessage({ data }));
  parentPort.postMessage({ id: 0 });
} else if (process.env.PART === undefined) {
  const all = names.length ? names : readdirSync(dir).filter((n) => n !== 'kit' && existsSync(new URL(n + '/place.js', dir))),
    n = Math.min(all.length, cpus().length, 4),
    todo = Array.from({ length: n }, (_, i) => all.filter((_, k) => k % n === i)),
    out = await Promise.all(
      todo.map(
        (l) =>
          new Promise((ok) => {
            const p = spawn(process.execPath, [self, ...flags, ...l], { env: { ...process.env, PART: 1 } });
            let s = '';
            p.stdout.on('data', (d) => (s += d));
            p.stderr.on('data', (d) => (s += d));
            p.on('close', (code) => ok([code, s]));
          }),
      ),
    );
  const lines = out.flatMap(([, s]) => s.split('\n').filter(Boolean)).sort(),
    bad = out.some(([c]) => c);
  for (const l of lines) console.log(l);
  console.log(bad ? 'floors: FAULTS' : `floors ok: ${all.length} places`);
  process.exit(bad ? 1 : 0);
} else {
  const { Smith, hitsOf } = await import('../../js/th/kit/smith.js'),
    { Shape } = await import('../../js/th/kit/mesh.js'),
    { solids } = await import('../../js/th/kit/solids.js'),
    { finish, gridded } = await import('../../js/th/kit/paper.js'),
    { M } = await import('../../js/th/kit/mats.js'),
    { site } = await import('../../js/th/site.js'),
    { lift, relief, reliefs } = await import('../../js/th/pads.js'),
    { WEST, SOUTH } = await import('../../js/land/height.js'),
    { floor, ceil, min, max, abs, hypot, cos, sin, round } = Math,
    SOFT = new Set([M.leaf, M.cloth, M.water, M.lamp, M.neon, M.rope, M.thatch]),
    STEP = 4.8828125,
    C = 0.2; // metres to a square of the net that finds what is wide
  const w = new Worker(new URL(import.meta.url)),
    open = new Map();
  let no = 0;
  await new Promise((ok) => w.on('message', (m) => (m.id ? open.get(m.id)?.(m) : ok())));
  const heights = async (E0, N0, E1, N1) => {
    const i = floor((E0 - WEST) / STEP), j = floor((N0 - SOUTH) / STEP), n = ceil((E1 - E0) / STEP) + 3, m = ceil((N1 - N0) / STEP) + 3, h = new Float32Array(n * m), wet = new Float32Array(n * m), S = 128; // prettier-ignore
    for (let b = 0; b < m; b += S)
      for (let a = 0; a < n; a += S) {
        const p = min(S, n - a), q = min(S, m - b), r = await new Promise((ok) => (open.set(++no, ok), w.postMessage({ id: no, do: 'heights', l: 1, step: STEP, r: [i + a, j + b, p, q] }))); // prettier-ignore
        if (r.err) throw new Error(r.err);
        for (let y = 0; y < q; y++)
          for (let x = 0; x < p; x++)
            ((h[(b + y) * n + a + x] = r.a[(y * p + x) * 2]), (wet[(b + y) * n + a + x] = r.a[(y * p + x) * 2 + 1]));
      }
    const g = { x: i * STEP + WEST, z: j * STEP + SOUTH, step: STEP, n, m };
    return Object.assign(gridded({ ...g, h }), { wet: gridded({ ...g, h: wet }) });
  };
  // the canals and rivers of the flat old area lie in a sheet of their own, under the ground the land knows of: country metres -> is it there?
  let town = null;
  const canal = async () => {
    if (town) return town;
    const { water } = await import('./city.mjs'),
      N = new Map(),
      SQ = 64;
    for (const { p, i } of (await water()).top)
      for (let k = 0; k < i.length; k += 3) {
        const [a, b, c] = [i[k], i[k + 1], i[k + 2]].map((v) => [p[v * 3], -p[v * 3 + 2]]),
          E = [a[0], b[0], c[0]],
          Q = [a[1], b[1], c[1]];
        for (let x = floor(min(...E) / SQ); x <= floor(max(...E) / SQ); x++)
          for (let y = floor(min(...Q) / SQ); y <= floor(max(...Q) / SQ); y++) {
            const id = x + ' ' + y;
            N.has(id) ? N.get(id).push([a, b, c]) : N.set(id, [[a, b, c]]);
          }
      }
    const side = ([a, b], [c, d], [e, f]) => (c - a) * (f - b) - (d - b) * (e - a);
    return (town = (E, Q) =>
      !!N.get(floor(E / SQ) + ' ' + floor(Q / SQ))?.some(([a, b, c]) => {
        const p = [E, Q], u = side(a, b, p), v = side(b, c, p), w = side(c, a, p); // prettier-ignore
        return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0);
      }));
  };
  // the upward faces of a list of triangles on a net: square -> heights
  const key = (i, j) => i * 65536 + j;
  const net = (tris, N = new Map()) => {
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of tris) {
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (abs(d) < 1e-6) continue;
      const i1 = floor(max(ax, bx, cx) / C - 0.5), j1 = floor(max(az, bz, cz) / C - 0.5); // prettier-ignore
      for (let i = ceil(min(ax, bx, cx) / C - 0.5); i <= i1; i++)
        for (let j = ceil(min(az, bz, cz) / C - 0.5); j <= j1; j++) {
          const x = (i + 0.5) * C, z = (j + 0.5) * C, u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; // prettier-ignore
          if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue;
          const k = key(i, j), y = u * ay + v * by + (1 - u - v) * cy; // prettier-ignore
          N.has(k) ? N.get(k).push(y) : N.set(k, [y]);
        }
    }
    return N;
  };
  // what carries can be a mountain: only sorted into squares of 4 m, triangle by triangle
  const B = 4;
  const sorted = (tris, N) => {
    for (const t of tris) {
      const x1 = floor(max(t[0], t[3], t[6]) / B), z1 = floor(max(t[2], t[5], t[8]) / B); // prettier-ignore
      for (let i = floor(min(t[0], t[3], t[6]) / B); i <= x1; i++)
        for (let j = floor(min(t[2], t[5], t[8]) / B); j <= z1; j++) {
          const k = key(i, j);
          N.has(k) ? N.get(k).push(t) : N.set(k, [t]);
        }
    }
  };
  const over = ([ax, ay, az, bx, by, bz, cx, cy, cz], x, z) => {
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz),
      u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d,
      v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    return u > -0.01 && v > -0.01 && u + v < 1.01 ? u * ay + v * by + (1 - u - v) * cy : -1e9;
  };
  const faces = function* (g) {
    const { P, I } = g;
    for (let i = 0; i < g.i; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; // prettier-ignore
      if (SOFT.has(g.C[I[i] * 4 + 3] & 127)) continue;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; // prettier-ignore
      if (ny > 0.94 * hypot(nx, ny, nz)) yield [P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]];
    }
  };
  // the faces in Shape.tread that look down, with nothing of the same range that looks up over them (a slab has an underside)
  const downs = (g) => {
    const { P, I } = g;
    let n = 0, all = 0, at; // prettier-ignore
    for (const [from, to] of g.tread) {
      all += (to - from) / 3;
      const U = [], D = []; // prettier-ignore
      for (let i = from; i < to; i += 3) {
        const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], t = [P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]]; // prettier-ignore
        const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2], ny = uz * vx - ux * vz, l = hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx); // prettier-ignore
        if (l > 0.02 && abs(ny) > 0.62 * l) (ny > 0 ? U : D).push(t);
      }
      const N = new Map();
      if (D.length) sorted(U, N);
      for (const t of D) {
        const x = (t[0] + t[3] + t[6]) / 3, y = (t[1] + t[4] + t[7]) / 3, z = (t[2] + t[5] + t[8]) / 3; // prettier-ignore
        if (!N.get(key(floor(x / B), floor(z / B)))?.some((u) => over(u, x, z) > y - 0.02)) (n++, (at ??= [x, y, z]));
      }
    }
    return n > all * 0.05 && [n, at]; // a stone may overhang
  };
  // squares in the middle of 0.6 x 0.6 m at one height
  const wide = function* (N) {
    for (const [k, l] of N) {
      const i = round(k / 65536), j = k - i * 65536; // prettier-ignore
      for (const y of l) {
        let all = true;
        for (let a = -1; a < 2 && all; a++) for (let b = -1; b < 2 && all; b++) all = !!N.get(key(i + a, j + b))?.some((q) => abs(q - y) < 0.06); // prettier-ignore
        if (all) yield [(i + 0.5) * C, y, (j + 0.5) * C];
      }
    }
  };
  const three = (F) => Array.from({ length: F.length / 9 }, (_, i) => F.slice(i * 9, i * 9 + 9));
  let bad = 0;
  const wider = new Map(); // place -> how far out it asked for the land after all
  for (const name of names) {
    const { place, build } = await import(new URL(`${name}/index.js`, dir)),
      s = site(place);
    // how far out it asks for the land, then with the true land
    let box = wider.get(name) ?? [-150, -150, 150, 150], S, told, ground = () => 0, tread = ground, crusted = () => false, sea = 0, deep = () => 0; // prettier-ignore
    for (let k = 0; k < 3; k++) {
      const c = [0, 1, 2, 3].map((q) => s.toCountry(box[q & 1 ? 2 : 0], box[q & 2 ? 3 : 1])),
        E = c.map((p) => p[0]),
        N = c.map((p) => p[1]),
        H = await heights(min(...E), min(...N), max(...E), max(...N)), // prettier-ignore
        y0 = place.level ?? H(s.E, s.N) - lift(place),
        asked = [1e9, 1e9, -1e9, -1e9];
      ground = (x, z) => H(...s.toCountry(x, z)) - y0;
      await reliefs(min(...E), min(...N), max(...E), max(...N));
      // where a place shapes its ground the feet stand on the fine sum, with what its own mesh adds (js/land/patch.js)
      crusted = (x, z) => relief(...s.toCountry(x, z), true)?.crust > 0; // there the mesh is a net laid over the sum: a few centimetres between them
      tread = (x, z) => ((r) => (r?.part >= 0.99 ? r.y + r.crust - y0 : ground(x, z)))(relief(...s.toCountry(x, z), true));
      sea = -y0;
      deep = (x, z) => ((p) => H.wet(...p) - H(...p))(s.toCountry(x, z)); // how deep the water is
      S = new Smith(place, { grid: null });
      S.P.ground = Object.assign((x, z) => ((asked[0] = min(asked[0], x)), (asked[1] = min(asked[1], z)), (asked[2] = max(asked[2], x)), (asked[3] = max(asked[3], z)), ground(x, z)), { asked }); // prettier-ignore
      told = await S.open(build);
      if (asked[0] >= box[0] && asked[1] >= box[1] && asked[2] <= box[2] && asked[3] <= box[3]) break;
      box = [min(box[0], asked[0] - 10), min(box[1], asked[1] - 10), max(box[2], asked[2] + 10), max(box[3], asked[3] + 10)];
    }
    // parts are modelled only now, and the squares are held against the land after that: far out it would be the last height at the edge
    const land = ground, out = [...box]; // prettier-ignore
    ground = (x, z) => ((out[0] = min(out[0], x)), (out[1] = min(out[1], z)), (out[2] = max(out[2], x)), (out[3] = max(out[3], z)), land(x, z)); // prettier-ignore
    // what carries and what stops: parts, copies, and what is given by hand
    const carry = new Map(), walls = [], blocks = [], look = [], tell = new Map(); // prettier-ignore
    for (const [k, [a]] of told.notes.filter(([k]) => k === 'bump')) {
      sorted((a.floors || []).map((t) => t.flat()), carry); // prettier-ignore
      for (const [x, z, t, l, b, y0, y1] of a.boxes || []) {
        const c = cos(t), d = sin(t), p = [[-l, -b], [l, -b], [l, b], [-l, b]].map(([u, v]) => [x + u * c + v * d, y1, z - u * d + v * c]); // prettier-ignore
        blocks.push([x, z, c, d, l, b, y0, y1]);
        for (let q = 0; q < 4; q++) walls.push([p[q][0], p[q][2], p[(q + 1) % 4][0], p[(q + 1) % 4][2]]);
      }
      for (const q of a.walls || []) walls.push(q);
      for (const [x, z] of a.posts || []) walls.push([x, z, x, z]);
    }
    const note = (what, kind, p, more) => {
      const id = `${what} ${kind}`, o = tell.get(id) ?? tell.set(id, { what, kind, n: 0, at: p, ...more }).get(id); // prettier-ignore
      o.n++;
    };
    for (const p of S.P.parts) {
      const g = new Shape(1);
      g.part = p.k;
      await finish(p.f(g));
      while (g.st.length) g.pop();
      if (!g.i) continue;
      // what is laid to be walked on has to look up: a face that looks down carries nobody, and to the eye it is the same
      const down = downs(g);
      if (down) (bad++, console.log(`${name}/${p.name}: ${down[0]} faces of a way or a floor look down and carry nobody, at ${down[1].map((v) => v.toFixed(1)).join(' ')}`)); // prettier-ignore
      const real = hitsOf(g, p.solid);
      if (real) sorted(three(real.floors), carry);
      if (p.solid && p.solid !== 'floor') continue;
      const h = solids(g);
      look.push([p.name, p, net(faces(g)), h.walls, null, h]);
    }
    for (const c of S.P.sets) {
      const g = new Shape(1, c.small?.[1]);
      await finish(c.model(g));
      if (!g.i || !c.rows.length) continue;
      const h = hitsOf(g, c.solid) ?? solids(g),
        rows = c.rows.map(([x, y, z, t = 0, a = 1]) =>
          ((q) => [x, y, z, (t * Math.PI) / 180, ...q])(Array.isArray(a) ? a : [a ?? 1, a ?? 1, a ?? 1]),
        );
      if (c.solid) {
        for (const [x, y, z, t, a, b, d] of typeof c.solid === 'number' ? rows.slice(0, c.solid) : rows) {
          const q = cos(t), r = sin(t), F = three(h.floors); // prettier-ignore
          sorted(F.map((f) => [0, 3, 6].flatMap((k) => [x + f[k] * a * q + f[k + 2] * d * r, y + f[k + 1] * b, z + f[k + 2] * d * q - f[k] * a * r])), carry); // prettier-ignore
        }
      }
      if (!c.solid || c.solid === 'floor') look.push([c.name, c, net(faces(g)), h.walls, rows, h]);
    }
    const held = (x, y, z) =>
      carry.get(key(floor(x / B), floor(z / B)))?.some((t) => abs(over(t, x, z) - y) < 0.12) ||
      blocks.some(([a, b, c, d, l, w, y0, y1]) => ((u, v) => y > y0 && y < y1 + 0.12 && abs(u * c - v * d) < l + 0.1 && abs(u * d + v * c) < w + 0.1)(x - a, z - b)); // prettier-ignore
    // feet stand on the ground, or one swims
    for (const [what, o, N, W, rows, h] of look) {
      const cost = { floors: (h.floors.length / 9) * (rows?.length ?? 1), walls: (W.length / 6) * (rows?.length ?? 1) };
      const flat = [...wide(N)];
      for (const [x, y, z, t, a, b, d] of rows ?? [[0, 0, 0, 0, 1, 1, 1]]) {
        const q = cos(t), r = sin(t), to = (u, v) => [x + u * a * q + v * d * r, z + v * d * q - u * a * r]; // prettier-ignore
        const one = !!rows;
        for (const [u, v, w] of flat) {
          const [X, Z] = to(u, w), Y = y + v * b, up = Y - max(tread(X, Z), sea); // prettier-ignore
          if (
            up > (crusted(X, Z) ? 0.1 : 0.01) &&
            up < 0.1 &&
            !carry.get(key(floor(X / B), floor(Z / B)))?.some((t) => abs(over(t, X, Z) - Y - 0.1) < 0.11)
          ) {
            note(what, 'sole', [X, Y, Z], { over: up, cost, of: rows?.length });
            if (one) break;
          }
          if (up < 0.1 || up > 1.2 || held(X, Y, Z)) continue;
          note(what, 'floor', [X, Y, Z], { over: up, cost, of: rows?.length });
          if (one) break;
        }
        for (let k = 0; k < W.length; k += 6) {
          const [p0, p1] = [to(W[k], W[k + 1]), to(W[k + 2], W[k + 3])], l = hypot(p1[0] - p0[0], p1[1] - p0[1]), X = (p0[0] + p1[0]) / 2, Z = (p0[1] + p1[1]) / 2, g = tread(X, Z); // prettier-ignore
          if (l < 0.8 || y + W[k + 4] * b > g + 0.7 || y + W[k + 5] * b < g + 1.5) continue;
          if (walls.some(([a, b, c, d]) => ((L, t) => hypot(a + (c - a) * t - X, b + (d - b) * t - Z) < 0.5)(0, min(1, max(0, ((X - a) * (c - a) + (Z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)))))) continue; // prettier-ignore
          note(what, 'wall', [X, g + 1, Z], { over: l, cost, of: rows?.length });
          if (one) break;
        }
      }
    }
    for (const [k, [x, z]] of told.notes) if (k === 'crowd') ground(x, z);
    if (out.some((v, i) => v !== box[i]) && !wider.has(name)) {
      wider.set(name, out.map((v, i) => (i < 2 ? v - 10 : v + 10))); // prettier-ignore
      names.splice(names.indexOf(name) + 1, 0, name); // once more, with enough of it
      continue;
    }
    // and the people a place puts there: is a floor over their feet? A crowd without y stands on the land, not on what was built there
    for (const [k, q] of told.notes) {
      if (k !== 'crowd') continue;
      const [x, z, , r = 3, { y } = {}] = q,
        off = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].map(([a, b]) => {
          const X = x + a * r, Z = z + b * r, g = max(tread(X, Z), sea), Y = y ?? g, all = [Y, ...(carry.get(key(floor(X / B), floor(Z / B))) ?? []).map((t) => over(t, X, Z))]; // prettier-ignore
          return max(...all.filter((h) => h < Y + 1.6)) - Y; // how far the floor is over the feet
        }).sort((a, b) => a - b); // prettier-ignore
      if (off[1] > 0.15) (bad++, console.log(`${name}: a crowd at ${x.toFixed(1)} ${z.toFixed(1)} stands ${off[2].toFixed(2)} m deep in the floor: y ${(off[2] + (y ?? max(ground(x, z), sea))).toFixed(2)}`)); // prettier-ignore
    }
    // nor may anybody stand, sit or walk over open water with nothing under them
    const old = hypot(s.E, s.N) < 60000 && (await canal()),
      open = (x, z) => deep(x, z) > 0.45 || (old && old(...s.toCountry(x, z))),
      // any upward face that somebody could stand or sit on counts, whether it carries or not: that is asked above
      under = (x, z) => carry.get(key(floor(x / B), floor(z / B)))?.some((t) => over(t, x, z) > -1e8) || blocks.some(([a, b, c, d, l, w]) => ((u, v) => abs(u * c - v * d) < l + 0.1 && abs(u * d + v * c) < w + 0.1)(x - a, z - b)) || look.some(([, , N, , rows]) => (rows ?? [[0, 0, 0, 0, 1, 1, 1]]).some(([X, , Z, t, a, , d]) => ((u, v) => abs(u) < 40 && N.has(key(floor((u * cos(t) - v * sin(t)) / a / C), floor((u * sin(t) + v * cos(t)) / d / C))))(x - X, z - Z))), // prettier-ignore
      lost = (l) => l.filter(([x, z]) => open(x, z) && !under(x, z));
    for (const [k, q] of told.notes) {
      let l;
      if (k === 'crowd' && q[4]?.on === 'bridge') continue; // on a bridge of the map, of which no place knows
      if (k === 'crowd')
        l = Array.from({ length: 40 }, (_, i) =>
          ((r) => [q[0] + r * cos(i * 2.4), q[1] + r * sin(i * 2.4)])((q[3] ?? 3) * Math.sqrt((i + 0.5) / 40)),
        );
      else if (k === 'seat') l = q[0].map(([x, , z]) => [x, z]);
      else if (k === 'walk' || k === 'file') {
        const P = (k === 'walk' ? q[0] : [q[0], q[1]]).map((p) => (p.length > 2 ? [p[0], p[2]] : p));
        l = P.slice(1).flatMap(([x, z], i) => {
          const [a, b] = P[i], n = ceil(hypot(x - a, z - b)) || 1; // prettier-ignore
          return Array.from({ length: n + 1 }, (_, k) => [a + ((x - a) * k) / n, b + ((z - b) * k) / n]);
        });
      } else continue;
      const what = { crowd: 'a crowd stands', seat: 'seats stand', walk: 'a walk leads', file: 'a file goes' }[k],
        L = lost(l);
      if (L.length > l.length * 0.08) (OWED[name]-- > 0 ? 0 : bad++, console.log(`${name}: ${what} over open water, ${round((100 * L.length) / l.length)} % of it, ${(deep(...L[0]) > 0 ? deep(...L[0]) : 3).toFixed(1)} m deep, at ${L[0].map((v) => v.toFixed(1)).join(' ')}`)); // prettier-ignore
    }
    for (const o of tell.values()) {
      const id = `${name}/${o.what}`, why = AIRY.find(([r]) => r.test(id)); // prettier-ignore
      if (!why) bad++;
      if (!why || flags.includes('--all'))
        console.log(
          `${id}: ${o.kind === 'sole' ? 'soles sink in, ' + (o.over * 100).toFixed(0) + ' cm' : o.kind === 'floor' ? 'feet sink through, ' + o.over.toFixed(2) + ' m over the ground' : 'a wall of ' + o.over.toFixed(1) + ' m stops nobody'}, ` +
            (o.of ? `${o.n} of ${o.of} copies` : o.n + (o.kind !== 'wall' ? ' squares' : ' walls')) +
            `, at ${o.at.map((v) => v.toFixed(1)).join(' ')}` +
            (flags.includes('--cost') ? ` (solid: ${o.cost.floors} triangles, ${o.cost.walls} walls)` : '') +
            (why ? ' -- ' + why[1] : ''),
        );
    }
  }
  process.exit(bad ? 1 : 0);
}
