// node tools/test/firstview.mjs [PLACE ...] : what does a visitor see first? For every place that says where one arrives (`arrive` and `views` in its
// place.js), on the true heights of the land: how much of the middle of the picture, on an upright phone and on a wide screen, is taken by something
// nearer than six metres (a board, a post, a roof, a hill, a tree, the middle of a crowd), and how much of it shows the place itself further off. Worst
// first, with the name of what stands in the way. A fault only where it is clearly blocked. --all: every line. Two minutes for all places.
// A board can be small and still stand exactly before the thing: say in place.js what one has come to see, `arrive: { ..., see: [[x, y, z], ...] }`,
// a few points on it in metres of the place (its foot, its middle, its top; the water of a bay). It is a fault when a third of them are hidden by
// something else or lie outside the picture of the wide screen. What stands within 4 m of a point counts as the thing itself; more with a fourth number.
import { spawn } from 'node:child_process';
import { readdirSync, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
const root = new URL('../../', import.meta.url),
  self = fileURLToPath(import.meta.url),
  args = process.argv.slice(2),
  names = args.filter((a) => !a.startsWith('-')),
  dir = new URL('js/th/', root),
  NEAR = 6, // metres
  FAULT = 0.45; // of the middle of the picture
// PLACE or PLACE/FAMOUS -> why something may stand that close there
const MEANT = {
  'tiger-cave': 'the dragons and the first steps of the stair are what one came to see',
  // seen on a phone: the lane is open. This test looks through the camera as if it stood behind the cloth, which it keeps clear of (solid.veiled)
  maeklong: 'the lane under its awnings is what one came to see',
};
if (!isMainThread) {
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
    so = [], // what has come so far
    word = setInterval(() => {
      const r = so.join('').split('\n').filter((l) => l.startsWith('{') && l.endsWith('}')).map((l) => JSON.parse(l)); // prettier-ignore
      console.log(`... ${r.length} arrivals so far; nearest things: ${r.sort((a, b) => b.worst - a.worst).slice(0, 5).map((q) => `${q.name} ${Math.round(q.worst * 100)} %`).join(', ')}`); // prettier-ignore
    }, 60000),
    out = await Promise.all(
      Array.from({ length: n }, (_, i) => all.filter((_, k) => k % n === i)).map(
        (l) =>
          new Promise((ok) => {
            const p = spawn(process.execPath, [self, ...l], { env: { ...process.env, PART: 1 } });
            let s = '';
            const k = so.push('') - 1; // prettier-ignore
            p.stdout.on('data', (d) => ((s += d), (so[k] += d)));
            p.stderr.on('data', (d) => (s += d));
            p.on('close', () => ok(s));
          }),
      ),
    ),
    lines = out.join('\n').split('\n').filter(Boolean),
    rows = lines.filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)).sort((a, b) => b.worst - a.worst), // prettier-ignore
    say = (v) => `${Math.round(v.near * 100)} % near, ${Math.round(v.own * 100)} % of it shows the place`;
  clearInterval(word);
  for (const l of lines) if (!l.startsWith('{')) console.log(l);
  let bad = lines.length - rows.length;
  for (const r of rows) {
    const lost = r.hidden && r.hidden.lost * 3 >= r.hidden.of,
      fault = (r.worst > FAULT || lost) && !MEANT[r.name] && !MEANT[r.name.split('/')[0]];
    if (fault) bad++;
    if (fault || names.length || args.includes('--all') || r.worst > 0.2) console.log(`${fault ? 'BLOCKED ' : ''}${r.name}: phone ${say(r.phone)}; wide ${say(r.wide)}${r.who ? `; in the way: ${r.who}` : ''}${r.hidden?.lost ? `; ${r.hidden.lost} of ${r.hidden.of} points one came to see are lost: ${r.hidden.by}` : ''}`); // prettier-ignore
  }
  console.log(bad ? `firstview: ${bad} of ${rows.length} blocked or not measured` : `firstview ok, ${rows.length} arrivals`);
  process.exit(bad ? 1 : 0);
} else {
  const { Smith } = await import('../../js/th/kit/smith.js'),
    { Shape } = await import('../../js/th/kit/mesh.js'),
    { finish, gridded } = await import('../../js/th/kit/paper.js'),
    { site } = await import('../../js/th/site.js'),
    { lift, reliefs } = await import('../../js/th/pads.js'),
    { WEST, SOUTH } = await import('../../js/land/height.js'),
    { floor, ceil, min, max, hypot, cos, sin, tan, PI } = Math,
    STEP = 4.8828125;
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
  // the picture from one point: how far off the nearest thing is at each dot, and whose it is
  class View {
    constructor(eye, yaw, pitch, w, h, fov) {
      Object.assign(this, { eye, w, h, k: h / 2 / tan((fov * PI) / 360), cy: cos(yaw), sy: sin(yaw), cp: cos(pitch), sp: sin(pitch) });
      this.d = new Float32Array(w * h).fill(1e9);
      this.id = new Int32Array(w * h).fill(-1);
    }
    /** right, up, ahead of a point */
    to(x, y, z) {
      const a = x - this.eye[0], b = y - this.eye[1], c = z - this.eye[2], r = a * this.cy + c * this.sy, f = a * this.sy - c * this.cy; // prettier-ignore
      return [r, b * this.cp - f * this.sp, f * this.cp + b * this.sp];
    }
    tri(p, q, r, id) {
      const N = 0.12, l = [p, q, r]; // prettier-ignore
      if (p[2] < N && q[2] < N && r[2] < N) return;
      if (p[2] < N || q[2] < N || r[2] < N) {
        const o = [];
        for (let i = 0; i < 3; i++) {
          const a = l[i], b = l[(i + 1) % 3]; // prettier-ignore
          if (a[2] >= N) o.push(a);
          if (a[2] >= N !== b[2] >= N) { const t = (N - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, N]); } // prettier-ignore
        }
        for (let i = 2; i < o.length; i++) this.tri(o[0], o[i - 1], o[i], id);
        return;
      }
      const { w, h, k } = this, X = l.map((a) => w / 2 + (a[0] / a[2]) * k), Y = l.map((a) => h / 2 - (a[1] / a[2]) * k), D = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); // prettier-ignore
      if (!D) return;
      for (let y = max(0, ceil(min(...Y) - 0.5)); y <= min(h - 1, floor(max(...Y) - 0.5)); y++)
        for (let x = max(0, ceil(min(...X) - 0.5)); x <= min(w - 1, floor(max(...X) - 0.5)); x++) {
          const u = ((Y[1] - Y[2]) * (x + 0.5 - X[2]) + (X[2] - X[1]) * (y + 0.5 - Y[2])) / D, v = ((Y[2] - Y[0]) * (x + 0.5 - X[2]) + (X[0] - X[2]) * (y + 0.5 - Y[2])) / D; // prettier-ignore
          if (u < 0 || v < 0 || u + v > 1) continue;
          const z = 1 / (u / p[2] + v / q[2] + (1 - u - v) / r[2]), i = y * w + x; // prettier-ignore
          if (z < this.d[i]) ((this.d[i] = z), (this.id[i] = id));
        }
    }
    /** a thing that is only roughly known: an upright board of this size, always facing one */
    board(x, y, z, wide, tall, id) {
      const [r, u, f] = this.to(x, y, z), q = [[r - wide / 2, u, f], [r + wide / 2, u, f], [r + wide / 2, u + tall, f], [r - wide / 2, u + tall, f]]; // prettier-ignore
      this.tri(q[0], q[1], q[2], id);
      this.tri(q[0], q[2], q[3], id);
    }
    /** the middle: half its width, and of its height what lies above the ground at one's feet */
    middle(owns, who) {
      let n = 0, near = 0, own = 0; // prettier-ignore
      for (let y = floor(this.h * 0.2); y < this.h * 0.62; y++)
        for (let x = floor(this.w * 0.25); x < this.w * 0.75; x++) {
          const i = y * this.w + x, id = this.id[i]; // prettier-ignore
          n++;
          if (id >= 0 && this.d[i] < NEAR) (near++, who.set(id, (who.get(id) ?? 0) + 1));
          else if (owns(id) && this.d[i] < 3000) own++;
        }
      return { near: near / n, own: own / n };
    }
  }
  for (const name of names) {
    try {
      const { place, build } = await import(new URL(`${name}/index.js`, dir)),
        s = site(place),
        spots = [...(place.arrive ? [[name, place.arrive]] : []), ...(place.views ?? []).map((v) => [`${name}/${v.of}`, v])];
      if (!spots.length) continue;
      let box = [-150, -150, 150, 150], S, told, ground; // prettier-ignore
      for (const [, a] of spots) box = [min(box[0], a.x - 60), min(box[1], a.z - 60), max(box[2], a.x + 60), max(box[3], a.z + 60)];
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
      // everything as triangles in metres of the place
      const what = ['the land'], heap = []; // prettier-ignore
      for (const p of S.P.parts) {
        if (p.of) continue;
        const g = new Shape(1);
        g.part = p.k;
        await finish(p.f(g));
        while (g.st.length) g.pop();
        if (g.i) heap.push([what.push(p.name) - 1, g.P.slice(0, g.n * 3), g.I.slice(0, g.i), null]);
        g.done?.();
      }
      for (const c of S.P.sets) {
        const g = new Shape(1, c.small?.[1]);
        await finish(c.model(g));
        if (g.i) heap.push([what.push(c.name) - 1, g.P.slice(0, g.n * 3), g.I.slice(0, g.i), c.rows]);
        g.done?.();
      }
      const things = what.length,
        soft = told.notes.flatMap(([k, a]) => {
          if (k === 'tree') { const [kind, x, z, h, o = {}] = a, y = o.y ?? ground(x, z); return h > 1.5 ? [[x, y, z, max(0.15, h * 0.03), h * 0.4, 'a tree: ' + kind], [x, y + h * 0.4, z, h * 0.45, h * 0.6, 'a tree: ' + kind]] : []; } // prettier-ignore
          if (k !== 'crowd') return [];
          const [x, z, n = 1, r = 3, o = {}] = a, y = o.y ?? ground(x, z); // prettier-ignore
          return Array.from({ length: min(n, 40) }, (_, i) => { const q = r * Math.sqrt((i + 0.5) / n), t = i * 2.4; return [x + q * cos(t), y, z + q * sin(t), 0.5, 1.65, 'a crowd']; }); // prettier-ignore
        });
      for (const [id, a] of spots) {
        const land = ground(a.x, a.z);
        // the floor one stands on: what is said, or the highest one not above one's head
        let y = a.y ?? land;
        if (a.y === undefined)
          for (const [, P, I, rows] of heap) if (!rows) for (let i = 0; i < I.length; i += 3) {
            const [p, q, r] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], D = (P[q + 2] - P[r + 2]) * (P[p] - P[r]) + (P[r] - P[q]) * (P[p + 2] - P[r + 2]); // prettier-ignore
            if (Math.abs(D) < 0.02) continue;
            const u = ((P[q + 2] - P[r + 2]) * (a.x - P[r]) + (P[r] - P[q]) * (a.z - P[r + 2])) / D, v = ((P[r + 2] - P[p + 2]) * (a.x - P[r]) + (P[p] - P[r]) * (a.z - P[r + 2])) / D; // prettier-ignore
            if (u < 0 || v < 0 || u + v > 1) continue;
            const h = u * P[p + 1] + v * P[q + 1] + (1 - u - v) * P[r + 1];
            if (h > y && h < land + 1.2) y = h;
          } // prettier-ignore
        const eye = [a.x, y + 1.75, a.z], yaw = (a.yaw * PI) / 180, who = new Map(), // prettier-ignore
          shots = [[54, 96, 62], [112, 63, 50]].map(([w, h, fov]) => new View(eye, yaw, a.pitch ?? 0, w, h, fov)); // prettier-ignore
        for (const V of shots) {
          for (const [k, P, I, rows] of heap)
            for (const [x, y, z, turn = 0, size = 1] of rows ?? [[0, 0, 0]]) {
              const t = (turn * PI) / 180, c = cos(t), d = sin(t), [e, f, g] = typeof size === 'number' ? [size, size, size] : size; // prettier-ignore
              if (rows && hypot(x - a.x, z - a.z) > 500) continue;
              const T = (i) => { const u = P[i * 3] * e, v = P[i * 3 + 2] * g; return V.to(x + u * c + v * d, y + P[i * 3 + 1] * f, z + v * c - u * d); }; // prettier-ignore
              for (let i = 0; i < I.length; i += 3) V.tri(T(I[i]), T(I[i + 1]), T(I[i + 2]), k);
            }
          for (const [x, y, z, w, h, n] of soft) {
            let k = what.indexOf(n, things);
            if (k < 0) k = what.push(n) - 1;
            if (hypot(x - a.x, z - a.z) > 0.6) V.board(x, y, z, w, h, k);
          }
          // the land, only as far as it could stand in the way
          for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) {
            const q = [[0, 0], [2, 0], [2, 2], [0, 2]].map(([u, v]) => { const x = a.x + i * 2 + u, z = a.z + j * 2 + v; return V.to(x, ground(x, z), z); }); // prettier-ignore
            V.tri(q[0], q[1], q[2], 0);
            V.tri(q[0], q[2], q[3], 0);
          } // prettier-ignore
        }
        const [phone, wide] = shots.map((V) => V.middle((i) => i > 0 && i < things, who)),
          top = [...who].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([i]) => what[i]); // prettier-ignore
        // what one has come to see: hidden, or outside the picture?
        const W = shots[1], lost = []; // prettier-ignore
        for (const [x, y, z, r = 4] of a.see ?? []) {
          const [q, u, f] = W.to(x, y, z), X = floor(W.w / 2 + (q / f) * W.k), Y = floor(W.h / 2 - (u / f) * W.k), i = Y * W.w + X; // prettier-ignore
          if (f < 0.2 || X < 0 || Y < 0 || X >= W.w || Y >= W.h) lost.push('outside the picture');
          else {
            // (a rope or a twig before it hides nothing: most of the nine dots round it count)
            const by = [-1, 0, 1].flatMap((v) => [-1, 0, 1].map((u) => i + v * W.w + u)).filter((j) => W.d[j] < f - r); // prettier-ignore
            if (by.length > 4) lost.push(what[W.id[by[4]]]);
          }
        }
        const hidden = a.see ? { of: a.see.length, lost: lost.length, by: [...new Set(lost)].join(', ') } : null;
        console.log(JSON.stringify({ hidden, name: id, phone, wide, worst: max(phone.near, wide.near), who: top.join(', ') }));
      }
    } catch (e) {
      console.log(`${name}: NOT MEASURED, ${e.message.split('\n')[0]}`);
    }
  }
  process.exit(0);
}
