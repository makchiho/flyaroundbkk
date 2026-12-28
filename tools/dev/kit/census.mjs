// node tools/dev/kit/census.mjs [--phone] [--arrival] [--root=DIR/] [--out=FILE.json] [PLACE ...] : what the shapes of the kit cost over all places, without a browser.
// Every part and every set of copies is made once at its levels on flat ground; each triangle is put down to the shape of js/th/kit that drew it (the
// one closest to the place that asked, and the one closest to the triangle). Prints the dearest shapes, the dearest parts, the slowest parts, and what can
// never be seen: under the ground, without area, or back to back with another face of the same corners. --out keeps everything for a comparison.
// --arrival: counts only what is shown to whoever stands at the first spot of a place, all round; copies as often as they stand there.
import { fork } from 'node:child_process';
import { readdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
const self = fileURLToPath(import.meta.url),
  args = process.argv.slice(2),
  opt = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3),
  root = opt('root') ?? fileURLToPath(new URL('../../../', import.meta.url)),
  small = args.includes('--phone'),
  arrival = args.includes('--arrival'),
  names = args.filter((a) => !a.startsWith('--'));
if (process.send) {
  const K = root + 'js/th/kit/',
    { Smith } = await import(K + 'smith.js'),
    { Shape } = await import(K + 'mesh.js'),
    { M } = await import(K + 'mats.js');
  // which top-level thing of a file a line belongs to
  const tops = new Map(),
    topOf = (file, line) => {
      let T = tops.get(file);
      if (!T) {
        T = [];
        readFileSync(file, 'utf8').split('\n').forEach((s, i) => {
          const m = /^(?:export )?(?:default )?(?:async )?(?:function\*? ?|const |class )(\w+)/.exec(s);
          if (m) T.push([i + 1, m[1]]);
        }); // prettier-ignore
        tops.set(file, T);
      }
      let n = '?';
      for (const [l, name] of T) if (l <= line) n = name;
      return n;
    };
  Error.stackTraceLimit = 40;
  const seen = new Map(),
    who = () => {
      const s = new Error().stack;
      let r = seen.get(s);
      if (r) return r;
      const L = [...s.matchAll(/\(?(?:file:\/\/)?(\/[^\s():]+):(\d+):\d+\)?/g)].map((m) => [m[1], +m[2]]).filter(([f]) => !/census\.mjs|kit\/(mesh|smith|paper|place)\.js$/.test(f)); // prettier-ignore
      const kit = L.filter(([f]) => f.startsWith(K)).map(([f, l]) => f.slice(K.length, -3) + ' ' + topOf(f, l));
      const own = L.find(([f]) => !f.startsWith(K));
      r = kit.length ? [kit[0], kit[kit.length - 1]] : ['(place) ' + (own ? own[0].split('/js/th/')[1] : '?'), '(place)'];
      if (seen.size > 2e5) seen.clear();
      seen.set(s, r);
      return r;
    };
  let deep = 0,
    book = null;
  for (const n of [
    'face',
    'quad',
    'tri',
    'flat',
    'box',
    'leaf',
    'beam',
    'round',
    'ball',
    'courses',
    'loft',
    'tube',
    'plate',
    'sheet',
    'sweep',
    'add',
  ]) {
    // prettier-ignore
    const was = Shape.prototype[n];
    Shape.prototype[n] = function (...a) {
      if (deep || !book) return was.apply(this, a);
      deep++;
      const i = this.i;
      try {
        return was.apply(this, a);
      } finally {
        deep--;
        const d = (this.i - i) / 3;
        if (d > 0) {
          const [near, far] = who();
          book(near, far, n, d, this);
        }
      }
    };
  }
  const waste = (g) => {
    const { P, I } = g, faces = new Set(); // prettier-ignore
    let low = 0,
      nil = 0,
      back = 0,
      floor = 0;
    for (let i = 0; i < g.i; i += 3) {
      const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map((v) => v * 3),
        u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]],
        v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...n);
      if (l < 1e-7) {
        nil++;
        continue;
      }
      if (Math.max(P[a + 1], P[b + 1], P[c + 1]) < 0.005) low++;
      if (n[1] > 0.95 * l && (g.C[I[i] * 4 + 3] & 127) === M.granite) floor += l / 2;
      const k = [a, b, c].map((q) => [P[q], P[q + 1], P[q + 2]].map((x) => Math.round(x * 500)).join()).sort().join(';'); // prettier-ignore
      if (faces.has(k)) back++;
      faces.add(k);
    }
    return { low, nil, back, floor };
  };
  process.on('message', async (name) => {
    const o = { name, parts: [], near: {}, far: {}, prim: {} }; // prettier-ignore
    try {
      const { place, build } = await import(`${root}js/th/${name}/index.js`),
        S = new Smith(place, { flat: true, small });
      await S.open(build);
      const [ex, ez] = place.arrive ? [place.arrive.x, place.arrive.z] : [0, 40];
      // how often a model is shown there: the distances of nearer(), finest() and cast() in place.js
      const shown = (what, p, level, box, rows) => {
        const near = p.near * (small ? (what === 'part' ? 0.55 : 0.6) : 1);
        if (what === 'part') {
          const d = Math.hypot(Math.max(box[0] - ex, 0, ex - box[3]), Math.max(box[2] - ez, 0, ez - box[5])),
            close = small ? Math.min(p.close * 0.55, 12) : p.close;
          // what a finest model has set apart (Shape.nook) is there only while its part is at the finest level
          if (p.of !== undefined && !shown(what, S.P.parts[p.of], 2, S.P.parts[p.of].seen, rows)) return 0;
          return level === (d < close ? 2 : d < near ? 1 : 0) ? 1 : 0;
        }
        const big = (q) => Math.max(...[q[4] ?? 1].flat().map(Math.abs));
        const size = Math.max(0.5, rows.reduce((a, q) => a + big(q), 0) / rows.length),
          close = small ? Math.min(p.close * 0.6, 12 / size) : p.close;
        let n = 0;
        for (const q of rows) {
          const d = Math.hypot(q[0] - ex, q[2] - ez) / big(q);
          if (d < p.far && level === (d < close ? 2 : d < near ? 1 : 0)) n++;
        }
        return n;
      };
      const run = async (what, k, level, part, times) => {
        const p = what === 'part' ? S.P.parts[k] : S.P.sets[k],
          last = S.last;
        let w = null;
        S.last = function (g, more) {
          w = waste(g);
          return last.call(this, g, more);
        };
        book = null;
        const t = performance.now(),
          a = await S[what](k, level),
          ms = performance.now() - t,
          box = level === 1 ? (p.seen = a.box) : (p.seen ?? a.box), // the finest one lacks what it has set apart
          often = arrival ? shown(what, p, level, box, p.rows) : 1;
        book = (near, far, prim, d) => {
          for (const [to, key] of [[o.near, near], [o.far, far], [o.prim, prim]]) ((to[key] ??= [0, 0, 0])[arrival ? 1 : level] += d * often); // prettier-ignore
        };
        if (often) await S[what](k, level);
        book = null;
        S.last = last;
        o.parts.push({
          name: p.name,
          what,
          level,
          tris: a.tris * often,
          ms: +ms.toFixed(1),
          times,
          near: p.near,
          close: p.close,
          ...w,
        });
      };
      for (let k = 0; k < S.P.parts.length; k++) for (const l of [1, 2]) if (l === 1 || S.P.parts[k].close) await run('part', k, l); // prettier-ignore
      for (let k = 0; k < S.P.sets.length; k++) for (const l of [0, 1, 2]) if (l < 2 || S.P.sets[k].close) await run('copy', k, l, null, S.P.sets[k].rows.length); // prettier-ignore
      const t = performance.now(),
        f = await S.far();
      o.all = { tris: f.tris, ms: Math.round(performance.now() - t) };
    } catch (e) {
      o.fault = e.stack.split('\n').slice(0, 3).join(' ');
    }
    process.send(o);
  });
  process.send('up');
} else {
  const dir = root + 'js/th/',
    todo = names.length ? names : readdirSync(dir).filter((n) => n !== 'kit' && existsSync(`${dir}${n}/place.js`)),
    all = [];
  await Promise.all(
    Array.from(
      { length: Math.min(todo.length, cpus().length) },
      () =>
      new Promise((done) => {
        const c = fork(self, args, { stdio: 'inherit' });
        c.on('message', (o) => {
          if (o !== 'up') all.push(o);
          const n = todo.shift();
          n ? c.send(n) : (c.disconnect(), done());
        });
        c.on('exit', done);
      }), // prettier-ignore
    ),
  );
  if (opt('out')) writeFileSync(opt('out'), JSON.stringify(all));
  const k = (n) => (n / 1000).toFixed(0).padStart(6) + 'k',
    sum = (key) => {
      const t = {};
      for (const o of all) for (const [n, a] of Object.entries(o[key])) { const r = (t[n] ??= [0, 0, 0, 0]); a.forEach((v, i) => (r[i] += v)); r[3]++; } // prettier-ignore
      return Object.entries(t).sort((a, b) => b[1][1] - a[1][1]);
    },
    P = all.flatMap((o) => o.parts.map((p) => ({ ...p, of: o.name }))),
    add = (l, f) => l.reduce((s, p) => s + f(p), 0);
  for (const o of all) if (o.fault) console.log('FAULT', o.name, o.fault);
  console.log(`${all.length} places, ${small ? 'phone' : 'computer'}. Triangles made: level 1 ${k(add(P.filter((p) => p.level === 1), (p) => p.tris))}, level 2 ${k(add(P.filter((p) => p.level === 2), (p) => p.tris))}, all from afar ${k(add(all, (o) => o.all?.tris ?? 0))}`); // prettier-ignore
  for (const l of [1, 2]) { const Q = P.filter((p) => p.level === l), T = add(Q, (p) => p.tris); console.log(`never seen at level ${l}: under the ground ${k(add(Q, (p) => p.low))}, without area ${k(add(Q, (p) => p.nil))}, twice in one place ${k(add(Q, (p) => p.back))} of ${k(T)}`); } // prettier-ignore
  const table = (title, rows) => (console.log('\n' + title), rows.forEach((r) => console.log('  ' + r)));
  table('by the shape a place asks for: level 1, level 2, in so many places', sum('far').slice(0, 24).map(([n, a]) => `${k(a[1])} ${k(a[2])} ${String(a[3]).padStart(4)}  ${n}`)); // prettier-ignore
  table('by the shape that draws them', sum('near').slice(0, 40).map(([n, a]) => `${k(a[1])} ${k(a[2])} ${String(a[3]).padStart(4)}  ${n}`)); // prettier-ignore
  table('by the tool of mesh.js', sum('prim').map(([n, a]) => `${k(a[1])} ${k(a[2])} ${String(a[3]).padStart(4)}  ${n}`)); // prettier-ignore
  table('dearest parts at level 1', P.filter((p) => p.level === 1).sort((a, b) => b.tris - a.tris).slice(0, 25).map((p) => `${k(p.tris)} ${String(p.ms).padStart(7)} ms  ${p.of} / ${p.name}${p.times ? ' x' + p.times : ''}`)); // prettier-ignore
  table('slowest', [...P].sort((a, b) => b.ms - a.ms).slice(0, 25).map((p) => `${String(p.ms).padStart(7)} ms ${k(p.tris)}  ${p.of} / ${p.name} level ${p.level}`)); // prettier-ignore
  table('dearest places: level 1 and copies as they stand', all.map((o) => [o.name, add(o.parts.filter((p) => p.level === 1 && !p.times), (p) => p.tris), add(o.parts.filter((p) => p.level === 0), (p) => p.tris * p.times), o.all?.tris, o.all?.ms]).sort((a, b) => b[1] - a[1]).slice(0, 25).map((r) => `${k(r[1])} copies ${k(r[2])} from afar ${k(r[3] ?? 0)} in ${r[4]} ms  ${r[0]}`)); // prettier-ignore
}
