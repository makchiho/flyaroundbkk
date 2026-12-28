// The building kit of the places without a browser: every form at every level is whole, faces outwards and closes its frames; doors are open, walls are not.
//   node tools/test/kit.mjs
import fs from 'node:fs';
import { M } from '../../js/th/kit/mats.js';
import { Shape } from '../../js/th/kit/mesh.js';
import { solids } from '../../js/th/kit/solids.js';
import { site } from '../../js/th/site.js';
import * as H from '../../js/th/kit/halls.js';
import * as C from '../../js/th/kit/chedi.js';
import * as K from '../../js/th/kit/parts.js';
import * as R from '../../js/th/kit/ruins.js';
import * as F from '../../js/th/kit/figures.js';
import * as U from '../../js/th/kit/houses.js';
import * as T from '../../js/th/kit/town.js';
import * as G from '../../js/th/kit/grounds.js';
import { roof } from '../../js/th/kit/roof.js';
import { templeRoof, TEMPLE_ROOF, TEMPLE_ROOFS } from '../../js/th/kit/roofs.js';
let bad = 0;
const check = (ok, ...what) => {
  if (!ok) bad++;
  if (!ok || process.argv.includes('-v')) console.log(ok ? 'ok  ' : 'BAD ', ...what);
};
const each = (list, f) => Object.fromEntries(list.map((k) => [k, (g) => f(g, k)]));
const forms = {
  ...each(['chedi', 'lanna', 'lotusBud', 'prang', 'that', 'srivijaya'], (g, k) => C[k](g, 20)),
  ...each(['central', 'lanna', 'isan', 'south', 'plain'], (g, style) => roof(g, { style, w: 12, l: 22, y: 4 })),
  ...each(['earth', 'meditation', 'standing', 'walking', 'reclining'], (g, pose) => F.buddha(g, 3, { pose })),
  ...each(['singha', 'elephant', 'yaksha'], (g, k) => F[k](g, 3)),
  ...each(['sema', 'bells', 'drum', 'belfry', 'lantern', 'tung', 'flag', 'lampPost', 'jar', 'pot', 'bench', 'spiritHouse', 'library', 'props', 'well'], (g, k) => K[k](g)),
  ...each(['shed', 'stall', 'barn', 'kalae', 'stilt', 'shophouse'], (g, k) => U[k](g)),
  ...each(['clockTower', 'boat', 'pedestal'], (g, k) => T[k](g, k === 'pedestal' ? 3 : 9)),
  truss: (g) => T.truss(g, 24),
  jetty: (g) => T.jetty(g, [[0, 0], [0, 12]], 1, 2, { rail: 1 }),
  ruin: (g) => (R.ruinWall(g, 12, 4), R.stump(g, 0.5, 2), R.rubble(g, 3), R.base(g, 6, 6, 1)),
}; // prettier-ignore
for (const name in forms)
  for (const level of [0, 1, 2]) {
    const g = new Shape(level);
    forms[name](g);
    let whole = g.i > 0, inside = 0; // prettier-ignore
    for (let i = 0; i < g.n * 3; i++) if (!Number.isFinite(g.P[i])) whole = false;
    for (let i = 0; i < g.i; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => g.P.subarray(g.I[i + k] * 3, g.I[i + k] * 3 + 3)),
        u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; // prettier-ignore
      let s = 0;
      for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) s += (n[e] * g.N[g.I[i + k] * 4 + e]) / 127;
      if (s < -1e-3) inside++;
    }
    check(whole, name, level, 'is empty or not finite');
    check(!g.st.length, name, level, 'push without pop');
    check(inside < g.tris * 0.01 + 1, name, level, inside, 'of', g.tris, 'faces look inwards');
  }
// ---- what is in the way ----
const hits = (s, x0, z0, x1, z1, y0, y1) => {
  let n = 0;
  for (let i = 0; i < s.walls.length; i += 6) {
    const [ax, az, bx, bz, lo, hi] = s.walls.subarray(i, i + 6);
    if (hi <= y0 || lo >= y1) continue;
    const d = (x1 - x0) * (bz - az) - (z1 - z0) * (bx - ax);
    if (Math.abs(d) < 1e-9) continue;
    const t = ((ax - x0) * (bz - az) - (az - z0) * (bx - ax)) / d, u = ((ax - x0) * (z1 - z0) - (az - z0) * (x1 - x0)) / d; // prettier-ignore
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) n++;
  }
  return n;
};
const of = (name, f) => {
  const g = new Shape(1);
  f(g);
  const t = performance.now(), s = solids(g); // prettier-ignore
  check(
    true,
    name,
    g.tris,
    'triangles',
    s.walls.length / 6,
    'walls',
    s.floors.length / 9,
    'floors',
    (performance.now() - t).toFixed(0),
    'ms',
  );
  return s;
};
for (const [style, w, l] of [
  ['lanna', 11, 24],
  ['central', 10, 22],
  ['south', 10, 22],
]) {
  // prettier-ignore
  const s = of('hall ' + style, (g) => H.hall(g, { style, w, l, floor: 1.2 }));
  check(!hits(s, 0, 11, 0, 4, 1.65, 2.9), style, 'its door is open');
  check(!hits(s, -0.6, 11, -0.6, 4, 1.65, 2.9), style, 'its door is wide');
  check(hits(s, 3.2, 11, 3.2, 4, 1.65, 2.9), style, 'its front wall holds');
  check(hits(s, 2.5, 0, 9, 0, 1.65, 2.9), style, 'its side wall holds');
}
let s = of('gate', (g) => K.gate(g, 3, 9, { kind: 'lanna' }));
check(!hits(s, 0, 5, 0, -5, 0.45, 1.7), 'one can walk through a gate');
check(hits(s, 2.2, 5, 2.2, -5, 0.45, 1.7), 'but not through its side');
s = of('ruin', (g) => R.ruinWall(g, 12, 4, 0.9, { holes: [{ x: 0, y: 0, w: 1.9, h: 3.4, arch: 1 }] }));
check(!hits(s, 0, 2, 0, -2, 0.45, 1.7), 'the doorway of a ruin');
check(hits(s, 3, 2, 3, -2, 0.45, 1.7), 'the wall of a ruin');
// ---- what is laid on the ground carries: a way in every direction, bent, level and on a slope, and the kerb beside it ----
const over = (F, x, z) => {
  let top = -1e9;
  for (let i = 0; i < F.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = F.subarray ? F.subarray(i, i + 9) : F.slice(i, i + 9), d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; // prettier-ignore
    if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) top = Math.max(top, u * ay + v * by + (1 - u - v) * cy);
  }
  return top;
};
for (const [land, ground] of [
  ['level land', () => 0],
  ['a slope', (x, z) => x * 0.2 + z * 0.1],
])
  // prettier-ignore
  for (const [what, line] of [['east', [[0, 0], [9, 0]]], ['west', [[9, 0], [0, 0]]], ['south', [[0, 0], [0, 9]]], ['north', [[0, 9], [0, 0]]], ['bent', [[0, 0], [9, 0], [9, 9]]]]) { // prettier-ignore
    const g = new Shape(1), h = ((G.path({ ground }, g, line, 2.4, { mat: 'slabs', lift: 0.1, edge: 0.1 })), solids(g, undefined, true)); // prettier-ignore
    for (let i = 1; i < line.length; i++)
      for (const f of [0.25, 0.5, 0.75])
        for (const q of [-0.8, 0, 0.8]) {
          const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * f + ((b[1] - a[1]) / l) * q, z = a[1] + (b[1] - a[1]) * f - ((b[0] - a[0]) / l) * q; // prettier-ignore
          check(Math.abs(over(h.floors, x, z) - ground(x, z) - 0.1) < 0.02, `a path to the ${what} on ${land} carries at ${x} ${z}`);
        }
  }
s = of('chedi', (g) => C.chedi(g, 20));
check(hits(s, 0, 14, 0, 0, 0.45, 1.7), 'a chedi is solid');
s = of('naga stair', (g) => K.nagaStair(g, 40, 4));
check(hits(s, 0, -4, 5, -4, 2.45, 3.2), 'the rail of a stair holds');
for (const k of ['prang', 'lanna', 'srivijaya']) of(k, (g) => C[k](g, 22));
// a step with the posts of a rail at its ends: they do not make a wall of it
s = of('a step between posts', (g) => {
  g.box(0, 0, 0, 1.2, 0.3, 0.25);
  for (const x of [-0.63, 0.63]) g.box(x, 0, 0, 0.045, 0.92, 0.25);
});
check(hits(s, 0, -1, 0, 1, 0.05, 0.25) && !hits(s, 0, -1, 0, 1, 0.32, 1.7), 'a step with a post beside it is a step');
// ---- what the shader may leave out before the camera (veiled): cloth and loose things, never a part of a figure ----
for (const pose of ['earth', 'meditation', 'standing', 'walking', 'reclining']) {
  const g = new Shape(2);
  F.buddha(g, 1.6, { pose, robe: 0xd98026 });
  const own = g.n;
  g.ink('cloth', 0xc83428).box(3, 0, 0, 1, 2, 0.02);
  const odd = (from, to) => { let n = 0; for (let i = from; i < to; i++) n += g.E[i * 4 + 1] & 1; return n; }; // prettier-ignore
  check(own > 0 && odd(0, own) === 0, 'no part of an image comes apart:', pose);
  check(odd(own, g.n) === g.n - own, 'a cloth beside it does');
}
// ---- where it stands ----
for (const yaw of [0, 33, 90, 270]) {
  const q = site({ lon: 99, lat: 18.8, yaw }), [e, n] = q.toCountry(12, -30), [x, z] = q.toPlace(e, n), a = (yaw * Math.PI) / 180, [E1, N1] = q.toCountry(0, -10); // prettier-ignore
  check(Math.hypot(x - 12, z + 30) < 1e-6, 'there and back', yaw);
  check(Math.hypot(E1 - q.E - 10 * Math.sin(a), N1 - q.N - 10 * Math.cos(a)) < 1e-6, 'yaw is a compass bearing', yaw);
}
// ---- the roofs of ordinary temple halls: the shares are whole, and numbers and shader choose alike ----
{
  const up = TEMPLE_ROOF.match(/TR_UPTO\[\d+\] = float\[\d+\]\(([^)]*)\)/)[1]
      .split(',')
      .map(Number),
    n = TEMPLE_ROOFS.length;
  for (let g = 0; g < 7; g++) {
    check(TEMPLE_ROOFS.reduce((q, r) => q + r.share[g], 0) === 100, 'shares of roofs in region', g);
    let same = true;
    for (let r = 0.0005; r < 1; r += 0.001) {
      let i = 0;
      for (let k = 0; k < n - 1; k++) i += r < up[g * n + k] ? 0 : 1;
      same &&= TEMPLE_ROOFS[i].name === templeRoof(g, r).name && TEMPLE_ROOFS[i].share[g] > 0;
    }
    check(same, 'the same roof near by and from afar in region', g);
  }
}
{
  // a piece of rock comes out of its file as it went in: every triangle in its order, places within half a step
  const { pack, unpack, STEP } = await import('../../js/th/karst-tiles.js'), { hew } = await import('../../js/th/karst.js'), { field } = await import('../../js/th/karst-field.js'); // prettier-ignore
  const F = field({ plan: [[-9, -7], [8, -8], [9, 8], [-8, 9]], h: 18, seed: 5 }), b = F.box; // prettier-ignore
  for (const level of [0, 1]) {
    const m = hew(F, [-18, b[1], -18, 18, b[4], 18], [6, 1.5][level], 6, level), q = unpack(pack(m, level), level); // prettier-ignore
    let far = 0, turn = 0; // prettier-ignore
    m.I.forEach((k, i) => {
      for (let a = 0; a < 3; a++) {
        far = Math.max(far, Math.abs(m.P[k * 3 + a] - q.P[q.I[i] * 3 + a]));
        turn = Math.max(turn, Math.abs(m.N[k * 3 + a] - q.N[q.I[i] * 3 + a]));
      }
    });
    check(
      m.I.length > 90 && q.I.length === m.I.length && far <= STEP[level] / 2 + 1e-4 && turn < 0.005,
      'rock from a file at level',
      level,
      far,
      turn,
    );
  }
}
{
  // what carries and what stops, for each kind of `solid`; and the roofs that rain is heard on, wherever they come from
  const { Smith } = await import('../../js/th/kit/smith.js'),
    spec = { id: 'test', lon: 100, lat: 14 },
    crate = (g) => g.ink('teak').box(0, 0, 0, 2, 0.5, 2),
    S = new Smith(spec, {});
  await S.open((P) => {
    P.part('court', { solid: false }, (g) => (P.paving(g, [[-9, -9], [9, -9], [9, 9], [-9, 9]]), g.at(3, 0, 0, 0, 1, crate))); // prettier-ignore
    P.part('mats', { solid: 'floor' }, crate);
    P.part('crate', crate);
    P.copies('hollow', crate, [[0, 0, 0]]);
    P.copies('crates', { solid: 1 }, crate, [[0, 0, 0], [5, 0, 0]]); // prettier-ignore
    P.part('shed', (g) => g.at(60, 0, 30, 0, 1, (g) => U.shed(g, 9, 24)));
    P.copies('halls', { solid: true }, (g) => roof(g, { style: 'central', w: 9, l: 15, y: 4, h: 4 }), [[-60, 0, 0, 90]]);
    P.part('known', (g) => g.at(0, 0, 90, 0, 1, (g) => U.shed(g, 9, 24)));
    P.roof(0, 90, 0, 9, 24, 3);
  });
  const { roofs } = await S.far(),
    has = async (k, what = 'part') =>
      ((h) => (h ? [h.floors.length > 0, h.walls.length > 0] : [false, false]).join())((await S[what](k, 1)).hits);
  check(
    (await has(0)) === 'true,false' && Math.max(...(await S.part(0, 1)).hits.floors.filter((_, i) => i % 3 === 1)) < 0.1,
    'only the paving of a hollow part carries',
  );
  check((await has(1)) === 'true,false' && (await has(2)) === 'true,true', 'a floor carries, a crate stops as well');
  check((await has(0, 'copy')) === 'false,false' && (await has(1, 'copy')) === 'true,true', 'copies are hollow until told');
  const area = (of, x, z) =>
    roofs.filter((r) => r[6] === of && Math.hypot(r[0] - x, r[1] - z) < 14).reduce((a, r) => a + r[3] * r[4], 0);
  check(area('tin', 60, 30) > 120 && area('tin', 60, 30) < 420, 'the iron of a shed is heard', area('tin', 60, 30));
  check(
    area('tile', -60, 0) > 80 && area('tile', -60, 0) < 330,
    'the tiles of a hall among copies are heard',
    area('tile', -60, 0),
  );
  check(area('tin', 0, 90) === 0, 'a roof said by hand is not looked for again');
}
// copies on a roof: floodlight counts from the ground of the place, which a corner tells the shader as a height below -1000 (shade.js adds 1400)
{
  const { Smith } = await import('../../js/th/kit/smith.js'), S = new Smith({ id: 'test', lon: 100, lat: 14 }, {}); // prettier-ignore
  await S.open((P) => ['roof', 'yard'].forEach((n, i) => P.copies(n, i ? {} : { ground: -2.5 }, (g) => g.ink('wash').box(0, 0, 0, 1, 1, 1), [[0, 20, 0]]))); // prettier-ignore
  const foot = async (k) => (await S.copy(k, 1)).aG[0][0] / 20;
  check((await foot(0)) + 1400 === -2.5 && (await foot(1)) === 0, 'copies know where the floodlights stand');
}
// a floor laid on a lid of the same height: the lid goes, or the floor lies a centimetre higher; two at one height would flicker
{
  const plinth = (P, o) => new Shape(4096, 1).ink('marble').courses(sq(5), [[0, 0], [0, 1]]).ink('tiles').flat(P, 1, o); // prettier-ignore
  const sq = (a) => [[-a, -a], [a, -a], [a, a], [-a, a]]; // prettier-ignore
  const tops = (g) => {
    const { index: I, position } = g.arrays(), Y = new Set(), P = position[0]; // prettier-ignore
    for (let i = 0; i < I.length; i += 3)
      if ([0, 1, 2].every((k) => P[I[i + k] * 3 + 1] > 0.99)) Y.add(P[I[i] * 3 + 1].toFixed(2));
    return [...Y].sort().join() + ' ' + g.tris;
  };
  check(tops(plinth(sq(5.1))) === '1.00 10', 'a lid that is covered goes', tops(plinth(sq(5.1))));
  check(tops(plinth(sq(3))) === '1.00,1.01 12', 'a smaller floor lies on it', tops(plinth(sq(3))));
}
// materials by name: one that does not exist throws only when the part is made, at the finest level perhaps never in a test
{
  const th = new URL('../../js/th/', import.meta.url);
  for (const f of fs.readdirSync(th, { recursive: true }))
    if (f.endsWith('.js'))
      for (const [, name] of fs.readFileSync(new URL(f, th), 'utf8').matchAll(/\.ink\(\s*'(\w+)'\s*[,)]/g))
        check(name in M, `js/th/${f}: no material called ${name}`);
}
console.log(bad ? bad + ' faults' : 'all well');
process.exit(bad ? 1 : 0);
