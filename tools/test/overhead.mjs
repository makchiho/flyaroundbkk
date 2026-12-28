// node tools/test/overhead.mjs [PLACE ...] : does the camera meet what the eye sees? A roof, an awning or a wall that is drawn but not solid lets
// the camera of whoever stands under it rise into it: then the picture is one white slab (it was so on the dive boat at Richelieu). All places,
// on the true heights of the land. One stands where one arrives, at every seat, and where people stand and walk, looks round in sixteen
// directions, and the way from the head to the camera is held against what is drawn (js/th/kit/smith.js) and what is solid (js/play/solid.js).
//   --all: also what is in FINE    --at: every point of a fault, not only the first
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
// so many of the 48 ways round one spot may end behind a board or in the corner of a rock: the camera is past it at the next step
const FEW = 6;
// place/part -> why the camera may pass through it
const FINE = [[/^(forms|swatches)\//, 'a show of shapes and stuffs, nobody plays there']];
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
    out = await Promise.all(
      Array.from({ length: n }, (_, i) => {
        const l = all.filter((_, k) => k % n === i);
        return new Promise((ok) => {
          const p = spawn(process.execPath, [self, ...flags, ...l], { env: { ...process.env, PART: 1 } });
          let s = '';
          p.stdout.on('data', (d) => (s += d));
          p.stderr.on('data', (d) => (s += d));
          p.on('close', (code) => ok([code, s]));
        });
      }),
    );
  const lines = out.flatMap(([, s]) => s.split('\n').filter(Boolean)).sort(),
    bad = out.some(([c]) => c);
  for (const l of lines) console.log(l);
  console.log(bad ? 'overhead: FAULTS' : `overhead ok: ${all.length} places`);
  process.exit(bad ? 1 : 0);
} else {
  const { Smith, allOf } = await import('../../js/th/kit/smith.js'),
    { Shape } = await import('../../js/th/kit/mesh.js'),
    { Stands, stands } = await import('../../js/th/kit/solids.js'),
    { finish, gridded } = await import('../../js/th/kit/paper.js'),
    { M } = await import('../../js/th/kit/mats.js'),
    { site } = await import('../../js/th/site.js'),
    { lift, reliefs } = await import('../../js/th/pads.js'),
    { WEST, SOUTH } = await import('../../js/land/height.js'),
    solid = await import('../../js/play/solid.js'),
    { floor, ceil, min, max, abs, hypot, cos, sin, PI } = Math,
    SOFT = new Set([M.leaf, M.water, M.lamp, M.neon, M.rope]),
    STEP = 4.8828125,
    B = 2,
    key = (i, j) => i * 65536 + j;
  const w = new Worker(new URL(import.meta.url)),
    open = new Map();
  let no = 0,
    bad = 0;
  await new Promise((ok) => w.on('message', (m) => (m.id ? open.get(m.id)?.(m) : ok())));
  const heights = async (E0, N0, E1, N1) => {
    const i = floor((E0 - WEST) / STEP), j = floor((N0 - SOUTH) / STEP), n = ceil((E1 - E0) / STEP) + 3, m = ceil((N1 - N0) / STEP) + 3, h = new Float32Array(n * m), S = 128; // prettier-ignore
    for (let b = 0; b < m; b += S)
      for (let a = 0; a < n; a += S) {
        const p = min(S, n - a), q = min(S, m - b), r = await new Promise((ok) => (open.set(++no, ok), w.postMessage({ id: no, do: 'heights', l: 1, step: STEP, r: [i + a, j + b, p, q] }))); // prettier-ignore
        if (r.err) throw new Error(r.err);
        for (let y = 0; y < q; y++) for (let x = 0; x < p; x++) h[(b + y) * n + a + x] = r.a[(y * p + x) * 2];
      }
    return gridded({ x: i * STEP + WEST, z: j * STEP + SOUTH, step: STEP, n, m, h });
  };
  // how far along a ray (0..1) a triangle is met, from either side
  const meets = (t, a, d) => {
    const e = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], f = [t[6] - t[0], t[7] - t[1], t[8] - t[2]]; // prettier-ignore
    const p = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], k = e[0] * p[0] + e[1] * p[1] + e[2] * p[2]; // prettier-ignore
    if (abs(k) < 1e-9) return 2;
    const s = [a[0] - t[0], a[1] - t[1], a[2] - t[2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / k; // prettier-ignore
    if (u < 0 || u > 1) return 2;
    const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / k; // prettier-ignore
    if (v < 0 || u + v > 1) return 2;
    const g = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / k;
    return g > 0 ? g : 2;
  };
  for (const name of names) {
    const { place, build } = await import(new URL(`${name}/index.js`, dir)),
      s = site(place);
    let box = [-150, -150, 150, 150], S, told, ground; // prettier-ignore
    for (let k = 0; k < 3; k++) {
      const c = [0, 1, 2, 3].map((q) => s.toCountry(box[q & 1 ? 2 : 0], box[q & 2 ? 3 : 1])),
        E = c.map((p) => p[0]),
        N = c.map((p) => p[1]),
        H = await heights(min(...E), min(...N), max(...E), max(...N)),
        y0 = place.level ?? H(s.E, s.N) - lift(place),
        asked = [1e9, 1e9, -1e9, -1e9];
      ground = (x, z) => H(...s.toCountry(x, z)) - y0;
      await reliefs(min(...E), min(...N), max(...E), max(...N));
      S = new Smith(place, { grid: null });
      S.P.ground = Object.assign((x, z) => ((asked[0] = min(asked[0], x)), (asked[1] = min(asked[1], z)), (asked[2] = max(asked[2], x)), (asked[3] = max(asked[3], z)), ground(x, z)), { asked }); // prettier-ignore
      told = await S.open(build);
      if (asked[0] >= box[0] && asked[1] >= box[1] && asked[2] <= box[2] && asked[3] <= box[3]) break;
      box = [min(box[0], asked[0] - 10), min(box[1], asked[1] - 10), max(box[2], asked[2] + 10), max(box[3], asked[3] + 10)];
    }
    // where somebody stands: [what, x, y or undefined, z]
    const stand = [];
    if (place.arrive) stand.push(['arrival', place.arrive.x, place.arrive.y, place.arrive.z]);
    for (const [k, q] of told.notes) {
      if (k === 'seat') for (const [x, y, z] of q[0]) stand.push(['seat', x, y, z]);
      if (k === 'crowd') stand.push(['crowd', q[0], q[4]?.y, q[1]]);
      if (k === 'walk') for (const p of q[0]) stand.push(['walk', p[0], p.length > 2 ? p[1] : undefined, p[p.length - 1]]);
    }
    const near = new Set();
    for (const [, x, , z] of stand)
      for (let i = floor((x - 5) / B); i <= floor((x + 5) / B); i++)
        for (let j = floor((z - 5) / B); j <= floor((z + 5) / B); j++) near.add(key(i, j));
    const drawn = new Map(),
      ids = [];
    const see = (g, what, to) => {
      for (let i = 0; i < g.i; i += 3) {
        if (g.E[g.I[i] * 4 + 1] & 1 || SOFT.has(g.C[g.I[i] * 4 + 3])) continue; // what is loose the shader leaves out before the lens
        const t = [0, 1, 2].flatMap((k) => ((v) => to(g.P[v], g.P[v + 1], g.P[v + 2]))(g.I[i + k] * 3)),
          x1 = floor(max(t[0], t[3], t[6]) / B),
          z1 = floor(max(t[2], t[5], t[8]) / B);
        t.push(what);
        for (let i = floor(min(t[0], t[3], t[6]) / B); i <= x1; i++)
          for (let j = floor(min(t[2], t[5], t[8]) / B); j <= z1; j++) {
            const k = key(i, j);
            if (near.has(k)) drawn.has(k) ? drawn.get(k).push(t) : drawn.set(k, [t]);
          }
      }
    };
    const put = (id, h) => {
      const has = h && ['walls', 'posts', 'boxes', 'floors', 'lids'].some((k) => h[k]?.length);
      if (has) (solid.add(name + ':' + id, { x: 0, y: 0, z: 0, ...h, box: null }), ids.push(name + ':' + id));
    };
    told.notes
      .filter(([k]) => k === 'bump')
      .forEach(([, [a]], i) => {
        const F = (a.floors || []).flat(2);
        put('by hand ' + i, {
          walls: (a.walls || []).flat(),
          posts: (a.posts || []).flat(),
          boxes: (a.boxes || []).flat(),
          floors: F,
          lids: (a.lids || []).flat(),
          kinds: new Uint8Array(F.length / 9),
        });
      });
    const parts = [], floors = new Stands((x, z) => ground(x, z)); // prettier-ignore
    for (const p of S.P.parts) {
      const g = new Shape(1);
      g.part = p.k;
      await finish(p.f(g));
      while (g.st.length) g.pop();
      if (!g.i) continue;
      see(g, p.name, (x, y, z) => [x, y, z]);
      stands(g, floors);
      parts.push([p, g]);
    }
    for (const [p, g] of parts) put(p.name, allOf(g, p.solid, floors));
    for (const c of S.P.sets) {
      const g = new Shape(1, c.small?.[1]);
      await finish(c.model(g));
      if (!g.i || !c.rows.length) continue;
      const h = allOf(g, c.solid, undefined, true);
      let span = 0;
      for (let i = 0; i < g.n * 3; i += 3) span = max(span, hypot(g.P[i], g.P[i + 2]));
      c.rows.forEach(([x, y, z, turn = 0, a = 1], i) => {
        const [sx, sy, sz] = Array.isArray(a) ? a : [a ?? 1, a ?? 1, a ?? 1];
        if (!stand.some((q) => hypot(q[1] - x, q[3] - z) < span * max(sx, sz) + 5)) return;
        const t = (turn * PI) / 180, q = cos(t), r = sin(t), to = (u, v, w) => [x + u * sx * q + w * sz * r, y + v * sy, z + w * sz * q - u * sx * r]; // prettier-ignore
        see(g, c.name, to);
        if (!h || (typeof c.solid === 'number' && i >= c.solid)) return;
        const W = [], F = [], V = []; // prettier-ignore
        for (let k = 0; k < h.walls.length; k += 6) {
          const [a, , b] = to(h.walls[k], 0, h.walls[k + 1]), [d, , e] = to(h.walls[k + 2], 0, h.walls[k + 3]); // prettier-ignore
          W.push(a, b, d, e, y + h.walls[k + 4] * sy, y + h.walls[k + 5] * sy);
        }
        for (let k = 0; k < h.floors.length; k += 3) F.push(...to(h.floors[k], h.floors[k + 1], h.floors[k + 2]));
        for (let k = 0; k < (h.lids?.length ?? 0); k += 3) V.push(...to(h.lids[k], h.lids[k + 1], h.lids[k + 2]));
        put(c.name + ' ' + i, { walls: W, floors: F, kinds: h.kinds, lids: V });
      });
    }
    // what is drawn on the way from a to b: [how far 0..1, name] or null
    const sight = (a, b) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], seen = new Set(); // prettier-ignore
      let best = 1, who = null; // prettier-ignore
      for (let k = 0; k <= 8; k++) {
        const c = key(floor((a[0] + (d[0] * k) / 8) / B), floor((a[2] + (d[2] * k) / 8) / B));
        if (seen.has(c)) continue;
        seen.add(c);
        for (const t of drawn.get(c) ?? []) {
          const g = meets(t, a, d);
          if (g < best) ((best = g), (who = t[9]));
        }
      }
      return who && [best, who];
    };
    const tell = new Map();
    for (const [what, x, y, z] of stand) {
      solid.load(x, z, 8);
      const Y = solid.ground(x, z, (y ?? ground(x, z)) + 0.3).y,
        foot = y === undefined ? max(Y, ground(x, z)) : abs(Y - y) < 0.6 ? Y : y,
        a = [x, foot + 1.42, z];
      if (solid.inside(x, z, 0.12, a[1] - 0.2, 0.4).length) continue;
      for (let k = 0; k < 16; k++)
        for (const [back, up] of [
          [2.9, 0.6],
          [2.4, 1.5],
          [1.2, 2.1],
        ]) {
          // level, looking down, straight down // prettier-ignore
          const u = sin((k * PI) / 8), v = cos((k * PI) / 8), b = [x + u * back, a[1] + up, z + v * back]; // prettier-ignore
          // wide things only: a hand to each side and above and below as well
          const ways = [[0, 0], [0.22, 0], [-0.22, 0], [0, 0.2], [0, -0.2]].map(([m, n]) => [b[0] + v * m, b[1] + n, b[2] - u * m]), // prettier-ignore
            hits = ways.map((q) => sight(a, q));
          if (hits.filter(Boolean).length < 5) continue;
          const far = max(...hits.map((q) => q[0])),
            l = hypot(back, up),
            stop = min(...ways.map((q) => solid.ray(...a, ...q, 0)));
          if (stop <= far + 0.35 / l) continue;
          const id = hits[0][1],
            o = tell.get(id) ?? tell.set(id, { n: 0, at: new Map() }).get(id);
          o.n++;
          const p = `${what} ${x.toFixed(1)} ${foot.toFixed(1)} ${z.toFixed(1)}`;
          o.at.set(p, (o.at.get(p) ?? 0) + 1);
        }
    }
    for (const id of ids) solid.remove(id);
    for (const [part, { n, at }] of tell) {
      const id = `${name}/${part}`,
        why = FINE.find(([r]) => r.test(id)),
        l = [...at].sort((a, b) => b[1] - a[1]);
      if (l[0][1] < FEW || (why && !flags.includes('--all'))) continue;
      if (!why) bad++;
      console.log(
        `${id}: drawn, not solid; the camera of ${at.size} who stand there goes into it on ${n} of ${at.size * 48} ways, most at ` +
          (flags.includes('--at') ? l : l.slice(0, 1)).map(([p, k]) => `${p} (${k})`).join(', ') +
          (why ? ' -- ' + why[1] : ''),
      );
    }
  }
  process.exit(bad ? 1 : 0);
}
