// Animals: the same for everybody, feet that stay where they are put, joints within their limits, nobody under a wheel. node tools/test/animals.mjs
import { settle, plan, where, wash, KIND, SIDE, names } from '../../js/th/animals/habitat.js';
import { Beast, feetOf } from '../../js/th/animals/life.js';
import { rigOf, newPose, foot, P } from '../../js/th/animals/rig.js';
import { KINDS, COATS } from '../../js/th/animals/kinds/index.js';
import { SITES } from '../../js/th/animals/sites.js';
import { fly, stream, roost, sitters, phases, school, foxes, exodus, off as leave, LAP } from '../../js/th/animals/flocks.js';
import { dive } from '../../js/th/animals/swimmers.js';
import { guest, puppet } from '../../js/th/animals/guests.js';
import { grow } from '../../js/th/animals/flesh.js';
let bad = 0,
  sums = 0;
const ok = (yes, what) => (sums++, yes || (bad++, bad < 25 && console.log('NOT', what)));
const { hypot, abs, sin, cos, max, PI } = Math;
// a made-up country: gentle hills, and land of one sort in stripes of 512 m, with a canal every 384 m
const SORTS = ['town', 'paddy', 'grass', 'forest', 'orchard', 'sand', 'marsh', 'mangrove', 'crop', 'coconut', 'water', 'rock'];
const mod = (a, n) => ((a % n) + n) % n;
const height = (E, N) => 3 * sin(E / 90) * cos(N / 110);
const wet = (E, N) => (SORTS[mod(Math.floor(E / 512), 12)] === 'water' ? 4 : mod(N, 384) < 20 ? height(E, N) + 1.1 : null);
const w = {
  kind: (E, N) => (wet(E, N) !== null ? 'water' : SORTS[mod(Math.floor(E / 512), 12)]),
  at: (E, N) => (wet(E, N) !== null ? wet(E, N) - (wet(E, N) === 4 ? 9 : 1.1) : height(E, N)),
  water: wet,
  town: (E, N) => (w.kind(E, N) === 'town' ? 0.6 : 0),
  region: () => 'south',
  sea: (E) => [5, 9, 10, 11].includes(mod(Math.floor(E / 512), 12)),
  ok: () => true,
  free: (a, b, c, d) => abs(Math.floor(b / 384) - Math.floor(d / 384)) < 1,
  shore: () => true,
  wall: () => null,
  month: 12,
  sites: [{ kind: 'park', E: 1800, N: 400, r: 900, wild: true, big: true }, { kind: 'elephant', E: 1200, N: 300, r: 500, n: 5 }, { kind: 'reef', E: 5400, N: 600, r: 900, rich: 1 }, ...['whaleshark', 'dolphin', 'turtle'].map((kind) => ({ kind, E: 5400, N: 600, r: 900 }))],
}; // prettier-ignore
// the same as life.js asks for it: scene metres are country metres with z the other way
const W = {
  scene: (E, N) => [E, -N],
  ground: (x, z) => w.at(x, -z),
  water: (x, z) => wet(x, -z),
  way: () => 1,
  dry: (x, z) => wet(x, -z) === null,
  push() {},
  bare: (x, z) => w.at(x, -z),
  clear: () => 1,
  room: () => true,
};
// ---- 1. squares: the same twice, everybody lives somewhere ----
const herds = [];
for (let i = 0; i < 48; i++) for (let j = 0; j < 9; j++) herds.push(...settle(i, j, w));
{
  const again = settle(7, 3, w),
    first = herds.filter((h) => h.i === 7 && h.j === 3);
  ok(
    JSON.stringify(again.map((h) => [h.key, h.n, h.E])) === JSON.stringify(first.map((h) => [h.key, h.n, h.E])),
    'a square settled twice is the same',
  );
  const missing = names.filter(
    (k) => k !== 'blacktip' && !herds.some((h) => h.id === k),
  ); /* that one only where sites.js says so */
  ok(!missing.length, 'lives nowhere: ' + missing);
  for (const h of herds) if (!KINDS[h.id] && !h.K.air && h.id !== 'school') ok(false, 'no body for ' + h.id);
  for (const s of SITES) ok(Number.isFinite(s.E + s.N), 'site ' + s.kind);
}
console.log(
  herds.length,
  'herds,',
  herds.reduce((a, h) => a + h.n, 0),
  'animals in',
  48 * 9,
  'squares',
);
// ---- 2. where(): no leaps, for herds of every kind, asked for at any moment ----
const x = { rain: 0, wet: 0, hot: 0 };
for (const k of names) {
  const h = herds.find((h) => h.id === k && h.K.day && plan(h, w) && h.way.length > 1);
  if (!h) continue;
  wash(h.host ?? h, 13);
  let top = 0;
  for (let m = 0; m < Math.min(2, h.n); m++) {
    let last = null;
    for (let t = 3e7; t < 3e7 + 1500; t += 0.25) {
      const o = where(h, m, t, 13, x, {});
      if (last) top = max(top, hypot(o.E - last.E, o.N - last.N) / 0.25);
      last = o;
    }
  }
  const most = max(h.K.v * 1.2, h.K.flies || 0) * 1.7;
  ok(top <= most, `${k} leaps: ${top.toFixed(1)} m/s, may ${most.toFixed(1)}`);
}
// ---- 3. on their feet: soles that stand stay where they are; knees never past straight; bodies on the ground ----
const models = new Map(),
  model = async (k) => models.get(k) ?? (models.set(k, grow(KINDS[k], [2])), models.get(k));
const c = { T: 3e7, dt: 1 / 60, hour: 9, x, me: { x: 1e6, y: 0, z: 0, v: 0, still: 0 }, cars: [], w: W, say() {}, calm: true };
for (const k of ['dog', 'cat', 'buffalo', 'cow', 'goat', 'elephant', 'macaque', 'deer', 'monitor', 'egret', 'pigeon', 'hen']) {
  const h = herds.find((h) => h.id === k && (h.way?.length > 1 || (plan(h, w) && h.way.length > 1)));
  if (!h) { ok(false, 'nobody to test: ' + k); continue; } // prettier-ignore
  wash(h, 9);
  const b = new Beast(h, 0),
    A = await model(b.kind),
    rig = rigOf(b.B, A),
    feet = feetOf(rig),
    out = new Float32Array(A.bones.length * 12),
    p = newPose(),
    s = b.scale;
  ok(COATS[b.kind], 'coat ' + b.kind);
  c.T = 3e7;
  c.me.x = 1e6;
  b.body = { feet };
  let slid = 0,
    short = 0,
    nan = 0,
    walked = 0,
    deep = 0,
    at = '',
    was = null,
    n = 0;
  const from = c.T;
  for (; c.T < from + 420; c.T += c.dt) {
    // after five minutes somebody runs at it
    if (c.T > from + 300) ((c.me.x = b.x + 3 * cos(c.T)), (c.me.z = b.z + 3), (c.me.y = b.y), (c.me.v = 5));
    const x0 = b.x, z0 = b.z; // prettier-ignore
    b.step(c, false);
    if (n++ === 0) feet?.put(b.x / s, b.y / s, b.z / s, b.yaw, (a, d) => b.floor(a, d, W));
    const step = hypot(b.x - x0, b.z - z0);
    walked += step;
    if (!feet || b.act === 'fly' || b.swims || step > 1) { was = null; continue; } // prettier-ignore
    p.set(b.q);
    const ground = (a, d) => b.floor(a, d, W);
    feet.step(c.dt, b.x / s, b.y / s, b.z / s, b.yaw, b.v / s, b.w, ground, p);
    rig.solve(p, b.yaw, b.slope, b.lean, feet.rel, out);
    for (let i = 0; i < 4; i++)
      if (rig.legs[i].b.length && was && feet.air[i] < 0 && was.air[i] < 0)
        slid = max(slid, hypot(feet.at[i * 3] - was.at[i * 3], feet.at[i * 3 + 2] - was.at[i * 3 + 2]) * s);
    was = { at: feet.at.slice(), air: feet.air.slice() };
    if (b.mode === 'calm' && b.up < 0.05 && rig.short / b.B.height > short)
      ((short = rig.short / b.B.height),
        (at = `${b.act} v ${b.v.toFixed(2)} w ${b.w.toFixed(2)} slope ${b.slope.toFixed(2)} lean ${b.lean.toFixed(2)} ${feet.kind}`));
    if (out.some((v) => !Number.isFinite(v))) nan++;
    deep = max(deep, W.ground(b.x, b.z) - b.y);
  }
  ok(slid < 0.002, `${k}: a foot on the ground slides ${(slid * 1000).toFixed(1)} mm`);
  ok(short < 0.3, `${k}: legs too short by ${(short * 100).toFixed(0)} % of its height: ${at}`);
  ok(!nan, `${k}: ${nan} frames without numbers`);
  ok(deep < 0.35, `${k}: ${deep.toFixed(2)} m under the ground`);
  ok(walked > 1, `${k} never moves`);
  console.log(
    k.padEnd(9),
    'walked',
    walked.toFixed(0).padStart(4),
    'm, slid',
    (slid * 1000).toFixed(2),
    'mm, reach',
    (short * 100).toFixed(1),
    '%, mode',
    b.mode,
  );
}
// ---- 4. a car at 14 m/s through a crowd: nobody under it ----
for (const k of ['dog', 'cat', 'hen', 'macaque', 'goat']) {
  const h = herds.find((h) => h.id === k && h.way?.length);
  if (!h) continue;
  let worst = 9;
  for (let r = 0; r < 24; r++) {
    c.me.x = 1e6;
    c.cars = [];
    c.T = 3e7 + r * 977;
    const b = new Beast(h, r % h.n);
    for (let i = 0; i < 30; i++) ((c.T += c.dt), b.step(c, false));
    // straight at it, from 60 m
    const a = r, q = { x: b.x - cos(a) * 60, z: b.z + sin(a) * 60, y0: b.y, y1: b.y + 1.5, yaw: a, hl: 2.2, hw: 0.9, v: 14 }; // prettier-ignore
    c.cars = [q];
    for (let t = 0; t < 8; t += c.dt) {
      ((c.T += c.dt), (q.x += cos(a) * 14 * c.dt), (q.z -= sin(a) * 14 * c.dt), (q.y0 = W.ground(q.x, q.z)));
      b.step(c, false);
      const X = b.x - q.x, Z = b.z - q.z, f = X * cos(a) - Z * sin(a), g = X * sin(a) + Z * cos(a); // prettier-ignore
      worst = Math.min(worst, max(abs(f) - q.hl, abs(g) - q.hw));
    }
  }
  c.cars = [];
  ok(worst > 0.05, `${k} is run over: ${worst.toFixed(2)} m`);
}
// ---- 5. air and water: numbers, all of them, and quick enough ----
{
  let n = 0, nan = 0; // prettier-ignore
  const put = (...a) => (n++, a.slice(1).some((v) => typeof v !== 'number' || !Number.isFinite(v)) && nan++, 0),
    cc = { ...c, hour: 18.3, cool: true };
  for (const h of herds) {
    ((h.x = h.E), (h.z = -h.N), (h.y = w.at(h.E, h.N)), (h.show = 1));
    if (h.K.air) fly(h, cc, put, (a, b, d, e) => put('', a, b, d, e));
    else if (h.id === 'school') school(h, cc, put);
    else if (h.K.dive) for (let m = 0; m < h.n; m++) { const o = dive(h, m, cc); o && put('', o.x, o.y, o.z, o.yaw, o.pitch, o.bend, o.beat, o.wave); } // prettier-ignore
  }
  const s = { x: 0, y: 5, z: 0, up: 50, toward: 1, wires: [[0, 10, 0, 30, 10, 0, 0.5, 30]] };
  const t = performance.now();
  stream(s, cc, put, 2600);
  { const r = roost(s, cc, 2400); sitters(s, r, cc.T, put); } // prettier-ignore
  // the roost at night: everybody on a wire, nobody on another's seat, shoulder to shoulder
  const spans = Array.from({ length: 200 }, (_, i) => {
      const x = (i >> 2) * 32 - 800,
        z = (i & 3) * 0.7;
      return [x, 10, z, x + 32, 10, z, 0.5, 32, 0];
    }),
    sat = [];
  const o = { x: 0, y: 0, z: 0, wires: spans },
    sleep = roost(o, { hour: 20, cool: true }, 2400);
  sitters(o, sleep, 5000, (_, x, y, z) => sat.push([z.toFixed(1), x]));
  sat.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  // the card counts on from phases taken now and then: the same place on every way, whenever they were taken; and the near ones are never drawn twice
  for (const b of sleep.birds.slice(0, 300)) {
    const [w0] = phases(b, 5000), [w1] = phases(b, 5290), u = w0 + b.a * 1.5 * 290; // prettier-ignore
    if ([1, 2.3, 0.83, 2.9, 1.3, 4.1].some((k) => abs(Math.sin(k * u) - Math.sin(k * w1)) > 1e-6)) { ok(0, 'a swallow leaps when its phases are taken again'); break; } // prettier-ignore
  }
  // who is not in the picture is not flown, and everybody in it flies as if there were no picture at all
  {
    let wrong = 0, all = 0, shown = 0; // prettier-ignore
    for (const [id, K] of Object.entries(KIND))
      if (K.air && !['cross', 'glow'].includes(K.air) && Array.isArray(K.n))
        for (let k = 0; k < 40; k++) {
          const h = { id, K, n: K.n[1], seed: k * 37 + 5, x: 100, y: 20, z: -50, wires: null },
            flown = (seen) => {
              const L = [];
              fly(h, { T: 1000 + k * 13.7, hour: 12, w: { ground: () => 3 }, cool: false, seen }, (...a) => L.push(a), () => {}); // prettier-ignore
              return L;
            },
            a = flown(null),
            b = flown((x, y, z, r) => x + r > 100).map(String),
            has = new Set(a.map(String));
          ((all += a.length), (shown += b.length));
          wrong += b.filter((q) => !has.has(q)).length + a.filter((q) => q[1] > 100 && !b.includes(String(q))).length;
        }
    ok(all > 2000 && shown < all * 0.75 && !wrong, `birds out of the picture: ${shown} of ${all} flown, ${wrong} wrong`);
  }
  // of those far off the way they look is asked only every fourth picture: they are where they would be all the same, and look nearly so; near ones exactly
  for (const far of [0, 200]) {
    let off = 0, turned = 0, all = 0, late = 0; // prettier-ignore
    for (const [id, K] of Object.entries(KIND))
      if (K.air && !['cross', 'glow'].includes(K.air) && Array.isArray(K.n))
        for (let k = 0; k < 12; k++) {
          const [a, b] = [0, 1].map(() => ({ id, K, n: K.n[1], seed: k * 37 + 5, x: 100, y: 20, z: -50, wires: null }));
          for (let i = 0; i < 90; i++) {
            const L = [], M = [], c = { T: 1000 + k * 13.7 + i / 60, hour: 12, w: { ground: () => 3 }, cool: false }; // prettier-ignore
            fly(a, c, (...q) => L.push(q), () => {}); // prettier-ignore
            fly(b, { ...c, tick: i, eye: { x: 100 + far, y: 20, z: -50 } }, (...q) => M.push(q), () => {}); // prettier-ignore
            L.forEach((q, j) => {
              const p = M[j], d = abs(Math.atan2(sin(q[4] - p[4]), cos(q[4] - p[4]))); // prettier-ignore
              off = max(off, hypot(q[1] - p[1], q[2] - p[2], q[3] - p[3]));
              if (hypot(q[1] - 100 - far, q[2] - 20, q[3] + 50) < 110) turned = max(turned, d);
              all++;
              if (d > 0.1) late++;
            });
          }
        }
    ok(
      off < 1e-9 && turned < 1e-9 && late < all * 0.02,
      `birds ${far} m off: ${off} m, near ones ${turned}, ${late} of ${all} look another way`,
    );
  }
  // an ordinary town has a small roost: some of its flocks, none in the fields
  const some = herds.filter((h) => h.throng);
  ok(
    some.every((h) => h.id === 'swallow' && h.throng >= 140 && h.throng <= 360),
    'a throng of ' + some.map((h) => h.id + h.throng),
  );
  const town = { x: 0, y: 0, z: 0, wires: spans.slice(0, 24) },
    few = roost(town, { hour: 20, cool: true }, 200);
  ok(few.birds.length === 200 && few.sit > 0.99 && !roost(town, { hour: 20, cool: false }, 200), 'the roost of a town');
  let close = 0;
  sitters(o, sleep, 5000, () => close++, { x: 0, y: 2, z: 0 });
  ok(close > 20 && close < 1200, close + ' swallows near by with the finer body');
  ok(!roost(o, { hour: 12, cool: true }, 2400) && roost(o, { hour: 17.6, cool: true }, 2400).sit === 0, 'the hours of the roost');
  ok(sat.length === 2400, sat.length + ' swallows at the roost');
  ok(!sat.some((p, i) => i && p[0] === sat[i - 1][0] && p[1] - sat[i - 1][1] < 0.08), 'two swallows on one seat');
  ok(Math.max(...sat.map((p) => p[1])) - Math.min(...sat.map((p) => p[1])) < 260, 'the roost is thin');
  console.log('air and water:', n, 'bodies, bats and swallows', (performance.now() - t).toFixed(1), 'ms');
  ok(!nan, nan + ' without numbers');
  ok(n > 1000, 'the air is empty');
}
// rain begins before the player's eyes: whoever goes home trots to the wall and is there until nobody looks, and comes back the same way
for (const kind of ['dog', 'cat', 'hen']) {
  const h = herds.find(
    (h) => h.id === kind && !KIND[kind].seen(10, { rain: 0.6 }, h.seed) && (h.way?.length || (plan(h, w) && h.way.length)),
  );
  if (!h) { ok(false, kind + ': none that goes home'); continue; } // prettier-ignore
  const b = new Beast(h, 0), x = { rain: 0, wet: 0 }, me = { x: 0, y: 0, z: 0, v: 0, still: 0 }; // prettier-ignore
  let wall = null, T = 900000, jump = 0; // prettier-ignore
  const c = { dt: 1 / 30, hour: 10, x, me, cars: [], w: { ...W, refuge: (x, y, z) => (wall = [x + 7, z, PI, true]) }, say() {} };
  const run = (s) => { for (let i = 0; i < s * 30; i++) { const o = [b.x, b.z]; T += 1 / 30; c.T = T; b.step(c, false); if (i) jump = max(jump, hypot(b.x - o[0], b.z - o[1])); } }; // prettier-ignore
  b.near = 80;
  run(1);
  ((me.x = b.x), (me.z = b.z + 12), (b.near = 80));
  run(2);
  ok(b.here && !b.gone, kind + ' is not there in dry weather');
  ((x.rain = 0.6), (jump = 0));
  run(40);
  ok(
    !b.gone && wall && abs(b.x - wall[0]) < 0.6 && abs(b.z - wall[1]) < 2.5,
    `${kind} in view in the rain: gone ${b.gone}, ${wall && hypot(b.x - wall[0], b.z - wall[1]).toFixed(1)} m from the wall`,
  );
  ok(cos(b.yaw - PI) > 0.8, `${kind} looks at the wall`);
  ok(jump < 0.2, `${kind} jumps ${jump.toFixed(2)} m`);
  b.near = 0;
  run(0.1);
  ok(b.gone, kind + ' is still there when nobody looks');
  ((x.rain = 0), (b.near = 80));
  run(1);
  ok(b.gone, kind + ' comes out of nothing');
  b.near = 0;
  run(0.1);
  ok(!b.gone, kind + ' does not come back');
}
// one of a family that finds no wall runs with the one that has found one, not off into the open
{
  const h = { ...herds.find((h) => h.id === 'hen' && (h.way?.length || (plan(h, w) && h.way.length))), seed: 5, shelter: null },
    x = { rain: 0, wet: 0 },
    me = { x: 0, y: 0, z: 0, v: 0, still: 0 },
    L = [0, 1].map((m) => new Beast(h, m));
  let T = 900000;
  const step = (s) => {
    for (let i = 0; i < s * 30; i++) {
      T += 1 / 30;
      L.forEach((b, m) => {
        const refuge = (x, y, z) => (m ? [L[0].x + 6, L[0].z, PI, true] : [x - 60, z, 0, false]);
        b.near = 80;
        b.step({ dt: 1 / 30, T, hour: 10, x, me, cars: [], w: { ...W, refuge }, say() {} }, false);
      });
    }
  };
  step(1);
  ((me.x = L[0].x), (me.z = L[0].z + 14));
  x.rain = 0.6;
  step(40);
  const far = hypot(L[0].x - L[1].x, L[0].z - L[1].z);
  ok(L.every((b) => b.den?.[3]) && far < 3, `hens wait at one wall in the rain, ${far.toFixed(1)} m apart`);
}
// what grows on blocks in the sea: on the stone, most of it in the shade, little on the tops, only crusts in a cleft that is kept free
{
  const { overgrow, grown, settled } = await import('../../js/th/animals/stones.js');
  const site = { toCountry: (x, z) => [x + 1000, 2000 - z] }, said = [], P = { ground: () => -6, point: (o) => said.push(o) }; // prettier-ignore
  const L = overgrow(P, [[0, -4.6, 0, 20, [4, 2, 3], () => 1], [9, -5, 2, 70, [3, 1.6, 2.4], () => 1]], { free: [[5, 1, 1.6]] }); // prettier-ignore
  const away = L.map(([x, y, z], i) => Math.min(...[[0, -4.6, 0, 20, 4, 2, 3], [9, -5, 2, 70, 3, 1.6, 2.4]].map(([X, Y, Z, t, a, b, c]) => { const q = (t * PI) / 180, u = (x - X) * cos(q) - (z - Z) * sin(q), w = (x - X) * sin(q) + (z - Z) * cos(q); return abs(hypot(u / a, (y - Y) / b, w / c) - 1) * b; }))); // prettier-ignore
  ok(L.length > 60 && L.length < 700, `${L.length} corals on two blocks`);
  ok(
    away.every((d) => d < 0.6),
    `they sit on the stone, ${Math.max(...away).toFixed(2)} m off at most`,
  );
  ok(L.filter((c) => c[1] > -3.2).length < L.length * 0.12, 'the tops are half bare');
  ok(
    L.filter((c) => hypot(c[0] - 5, c[2] - 1) < 1.3).every((c) => c[4] < 0.13),
    'the cleft is free',
  );
  ok(said.length === 1 && said[0].kind === 'growth', 'the page is told once');
  grown('x', L, site, 0);
  let n = 0;
  for (let i = 58; i < 68; i++) for (let j = 120; j < 130; j++) n += settled(i, j, 16, { waterAt: () => 0 }).length;
  ok(n === L.length, `all of them are planted, ${n}`);
}
// macaques at one tray reach one after the other, and everybody gets a turn
{
  const { course } = await import('../../js/th/animals/meal.js');
  let most = 0;
  const had = new Set();
  for (let T = 5000; T < 5080; T += 0.1) {
    const L = Array.from({ length: 17 }, (_, m) => m).filter((m) => course(4711 + m * 7919, m, T).grab > 0);
    L.forEach((m) => had.add(m));
    most = max(most, L.length);
  }
  ok(most === 1 && had.size === 17, `${most} macaque at a time reaches for the fruit, ${had.size} of 17 had a turn`);
}
// bats in a cave: a tunnel of rock with one dome, open at its end
{
  const { dorm, moved, colony } = await import('../../js/th/animals/cave.js');
  const roof = (x, z) => 3.2 + 1.4 * Math.exp(-((x - 14) ** 2 + z * z) / 6),
    line = [[0, 0, 0, 3], [10, 0, 0, 3], [20, 0, 0, 3], [30, 0, 0, 3], [40, 0, 0, 3]], // prettier-ignore
    said = [], rock = { f: (x, y, z) => (x > 42 ? -1 : y > roof(x, z) || abs(z) > 3 ? 1 : -1) }; // prettier-ignore
  const L = dorm({ point: (o) => said.push(o) }, rock, line, [[45, 2.6, 0], [47, 9, 0], [48, 40, 0]]); // prettier-ignore
  ok(L.length > 12 && L.every(([x, y, z]) => abs(y - roof(x, z)) < 0.03), `${L.length} bats hang from the rock`);
  ok(
    L.some(([x]) => abs(x - 14) < 1),
    'some of them in the dome',
  );
  ok(dorm({ brief: true, point: () => ok(false, 'brief') }, rock, line, []) === null, 'nothing is looked for twice');
  moved('x', said[0], { toCountry: (x, z) => [x, -z] }, 0);
  const at = (hour) => {
    const out = [];
    colony({ x: 20, y: 1.5, z: 0 }, hour, 7000 + hour * 3600, (E, N) => [E, -N], (look, x, y, z, yaw, pitch, bank, flap, open) => out.push([x, y, z, open])); // prettier-ignore
    return out;
  };
  ok(at(12).length === L.length && at(12).every((q) => q[3] < 0.5), 'by day all of them are asleep');
  let most = 0,
    hits = 0;
  for (let h = 18.2; h < 18.4; h += 1 / 3600) {
    const F = at(h).filter((q) => q[3] === 1);
    most = max(most, F.length);
    for (const [x, y, z] of F) if (rock.f(x, y, z) > 0 && L.every((q) => hypot(q[0] - x, q[2] - z) > 1.5)) hits++;
  }
  ok(most >= 1 && most <= 9 && hits === 0, `at dusk up to ${most} on the wing at a time, ${hits} times in the rock`);
  ok(at(21).length < L.length && at(21).length > L.length / 2, 'some are out at night');
}
// for a phone every body is a small one: three levels, none of them heavy, and all of its bones still there
{
  const { KINDS: Ks } = await import('../../js/th/animals/kinds/index.js');
  let sum = 0, worst = [0]; // prettier-ignore
  for (const [id, K] of Object.entries(Ks)) {
    const A = grow(K, undefined, true), kb = A.levels.flatMap((l) => Object.values(l)).reduce((n, a) => n + (a.byteLength || 0), 0) / 1024; // prettier-ignore
    ok(A.levels.length === 3 && A.levels.every((l) => l.ind.length > 300 && l.ind.reduce((m, i) => Math.max(m, i), 0) < l.pos.length / 3), `${id} for a phone has three whole bodies`); // prettier-ignore
    sum += kb;
    if (kb > worst[0]) worst = [kb, id];
  }
  ok(
    worst[0] < 320 && sum < 6000,
    `for a phone: the heaviest ${worst[1]} ${worst[0].toFixed(0)} kB, all kinds together ${(sum / 1000).toFixed(1)} MB`,
  );
}
// every animal with legs on a steep meadow, near by and far off, at each level of detail: fore and hind end both touch the ground, whatever it
// does and also while it lies down and gets up, and no part of it sticks out
{
  const rise = (x, z) => 0.3 * x + 0.12 * z, G = { ...W, ground: rise, water: () => null, scene: (E, N) => [E, -N] }; // prettier-ignore
  const { KINDS: Ks } = await import('../../js/th/animals/kinds/index.js'); // prettier-ignore
  const DO = { buffalo: ['graze', 'lie'], cow: ['graze', 'lie'], deer: ['graze', 'lie'], goat: ['graze', 'lie'], elephant: ['eat'], dog: ['stand', 'lie', 'sit'], cat: ['stand', 'loaf'], macaque: ['stand', 'sit', 'eat', 'hold'], pony: ['graze', 'rest'], monitor: ['stand', 'bask'] }; // prettier-ignore
  for (const [kind, acts] of Object.entries(DO)) {
    const K = Ks[kind], A = grow(K, [0, 1, 2]), out = new Float32Array(A.bones.length * 12), h = herds.find((h) => h.id === kind) ?? (kind === 'pony' && { id: kind, key: 'a led one', seed: 7, n: 1, K: { v: 1.6, r: 1 } }); // prettier-ignore
    // as far as anything reaches from the middle as it was grown: a macaque's tail is longer than the rest
    const P0 = A.levels[2].pos, long = max(1.05, P0.reduce((q, _, i) => (i % 3 ? q : max(q, hypot(P0[i], P0[i + 1], P0[i + 2]))), 0) / hypot(K.size, K.height) + 0.15); // prettier-ignore
    if (!h) { ok(false, kind + ' lives nowhere'); continue; } // prettier-ignore
    for (const [away, yaw] of [
      [12, 0.3],
      [12, 1.7],
      [12, 3.3],
      [130, 0.3],
      [130, 1.7],
      [130, 3.3],
    ]) {
      const b = new Beast({ ...h, host: null, K: { ...h.K, seen: null } }, 0), rig = rigOf(K, A), feet = feetOf(rig); // prettier-ignore
      const me = { x: 0, y: 0, z: 0, v: 0, still: 0 }, c = { T: 7e5, dt: 1 / 30, hour: 9, x: {}, me, cars: [], w: G, say() {} }; // prettier-ignore
      let now = acts[0], worst = -9, deep = 0, past = 0, when = ''; // prettier-ignore
      b.h.lead = (_, I) => (
        (I.act = now),
        (I.v = 0),
        (I.E = 50),
        (I.N = 60),
        (I.yaw = yaw),
        (I.h = 0),
        (I.top = undefined),
        (I.gone = false)
      );
      const see = (L) => {
        const M = A.levels[L], low = [9, 9], k = b.scale, p = newPose(); // prettier-ignore
        p.set(b.q);
        const under = away < 50 ? (x, z) => b.floor(x, z, G) : b.plane();
        if (!past) feet.put(b.x / k, b.y / k, b.z / k, b.yaw, under);
        feet.step(1 / 30, b.x / k, b.y / k, b.z / k, b.yaw, b.v / k, b.w, under, p);
        rig.solve(p, b.yaw, b.slope, b.lean, feet.rel, out);
        for (let i = 0; i < M.pos.length / 3; i++) {
          const v = [0, 0, 0];
          for (let q = 0; q < 4; q++) {
            const g = M.wei[i * 4 + q] / 255, o = M.bon[i * 4 + q] * 12; // prettier-ignore
            if (g) for (let r = 0; r < 3; r++) v[r] += g * (out[o + r * 4] * M.pos[i * 3] + out[o + r * 4 + 1] * M.pos[i * 3 + 1] + out[o + r * 4 + 2] * M.pos[i * 3 + 2] + out[o + r * 4 + 3]); // prettier-ignore
          }
          const end = v[0] * cos(b.yaw) - v[2] * sin(b.yaw) > 0 ? 0 : 1;
          low[end] = Math.min(low[end], k * v[1] + b.y - rise(b.x + k * v[0], b.z + k * v[2]));
          past = max(past, hypot(...v) / hypot(K.size, K.height));
        }
        const gap = max(...low);
        if (process.env.SAY && gap > 0.03)
          console.log(kind, away, yaw, now, 'level', L, 'up', b.up.toFixed(2), low.map((q) => (q * 100).toFixed(0)).join(' '));
        if (gap > worst) ((worst = gap), (when = `${now} level ${L}`));
        deep = Math.min(deep, ...low);
        return gap;
      };
      for (const act of [...acts, acts[0]]) {
        now = act;
        for (let i = 0; i < 240; i++) {
          c.T += 1 / 30;
          b.step(c, away > 50);
          if (i % 12 === 0) (Object.assign(me, { x: b.x + away, z: b.z }), see((i / 12) % 3));
        }
      }
      console.log(
        `${kind} ${away} m, ${yaw}: deepest ${(deep * 100).toFixed(1)}, highest gap ${(worst * 100).toFixed(1)} cm (${when}), reaches ${past.toFixed(2)} of ${long.toFixed(2)}`,
      );
      ok(deep > -0.1, `${kind} ${away} m off has something ${(deep * -100).toFixed(0)} cm in the ground`);
      ok(past < long, `${kind}: a part reaches ${past.toFixed(2)} of its length and height away`);
      ok(worst < 0.05, `${kind} ${away} m off hangs ${(worst * 100).toFixed(0)} cm over the ground (${when})`);
    }
  }
}
// a pony led in a circle, walking and trotting: hooves on the ground neither slide nor lose their leg
{
  const p = puppet({ kind: 'pony', coat: [0x6b3f22, 0x1c1410, 0x8a6244, 0x2a1c14] }), b = p.beast, dt = 1 / 60; // prettier-ignore
  const c = { T: 5000, dt, hour: 9, x: {}, me: { x: 5, y: 0, z: 0, v: 0, still: 0 }, cars: [], w: W, say() {} };
  const { KINDS: Ks } = await import('../../js/th/animals/kinds/index.js'),
    rig = rigOf(Ks.pony, grow(Ks.pony, [2])),
    feet = feetOf(rig);
  let a = 0, slid = 0, down = 0, over = 0; // prettier-ignore
  p.put(20, 0, 0, PI / 2, 1.6, dt);
  feet.put(20, 0, 0, PI / 2, () => 0);
  for (let i = 0; i < 1800; i++) {
    const v = i < 900 ? 1.6 : 3;
    a += (v * dt) / 20;
    p.put(cos(a) * 20, 0, -sin(a) * 20, a + PI / 2, v, dt);
    b.step(c, false);
    const old = [...feet.at], air = [...feet.air]; // prettier-ignore
    feet.step(dt, b.x, 0, b.z, b.yaw, b.v, b.w, () => 0, newPose().set(b.q) || newPose());
    for (let k = 0; k < 4; k++)
      if (air[k] < 0 && feet.air[k] < 0)
        ((down += 1), (slid = max(slid, hypot(feet.at[k * 3] - old[k * 3], feet.at[k * 3 + 2] - old[k * 3 + 2]))));
    for (let k = 0; k < 4; k++) over = max(over, hypot(feet.at[k * 3] - b.x, feet.at[k * 3 + 2] - b.z));
  }
  ok(
    slid < 1e-9 && down > 2000 && over < 1.35,
    `pony: slid ${slid}, ${down} steps down, feet ${over.toFixed(2)} m from the middle`,
  );
  ok(b.act === 'go', 'pony does not go');
  for (let i = 0; i < 300; i++) (p.put(b.x, 0, b.z, b.yaw, 0, dt), b.step(c, false));
  ok(b.act === 'rest', 'pony does not rest');
}
// a village at dawn: a cock is up on the wall while it is dark, crows there, comes down with the day; a hen rakes with either leg and beats her
// wings when she runs
{
  const wall = { x: 3, z: -4, top: 1.2 },
    ww = { ...W, ground: () => 0, water: () => null, dry: () => true, rail: () => [wall.x, wall.z, wall.top, 0.4, 3], refuge: () => null },
    me = { x: 40, y: 0, z: 0, v: 0, still: 0 },
    said = [],
    cc = { T: 5000, dt: 1 / 30, hour: 4, x: { rain: 0, wet: 0 }, me, cars: [], w: ww, say: (n) => said.push(n), calm: true },
    // a herd that stays where it is: seed 4 has a rooster as its second
    h = { id: 'hen', key: 'hen,0,0', seed: 4, n: 2, K: KIND.hen, E: 0, N: 0, way: [[0, 0, 0, 0, 0, 1]] }; // prettier-ignore
  const cock = new Beast(h, 1);
  cock.kind = 'rooster';
  const I = { E: 0, N: 0, act: 'stand', v: 0, h: 0, yaw: 0, gone: false };
  cock.here = true;
  ((cock.x = 0), (cock.z = 0), (cock.y = 0), (cock.mode = 'calm'), (cock.I = I), (cock.near = 50));
  const at = (hour, s) => { for (let i = 0; i < s * 30; i++) ((cc.hour = hour), (cc.T += cc.dt), cock.fence(cc)); }; // prettier-ignore
  at(4, 5);
  ok(!cock.high, 'cock up in the night');
  at(5.5, 30);
  ok(
    cock.high === 1 && hypot(cock.x - wall.x, cock.z - wall.z) < 0.01 && abs(cock.y - wall.top) < 0.01,
    'cock not on its wall at dawn',
  );
  at(5.5, 400);
  ok(said.filter((n) => n === 'bird.rooster').length > 4, 'cock does not crow at dawn: ' + said.length);
  me.x = wall.x + 0.6;
  me.z = wall.z;
  at(5.5, 2);
  ok(cock.high === 0 && cock.y < 0.15, 'cock stays when touched');
  me.x = 40;
  at(5.5, 20);
  at(7.5, 2);
  ok(cock.high === 0, 'cock still up by day');
  const hen = new Beast(h, 0),
    q = newPose(),
    legs = [0, 0];
  hen.v = 0;
  for (let i = 0; i < 700; i++) {
    hen.pecks(q, 'peck', i / 100);
    ok(q.every(Number.isFinite), 'pose of a hen');
    const a = q[foot(2)],
      b = q[foot(3)];
    if (a - b > 0.1) legs[0]++;
    if (b - a > 0.1) legs[1]++;
  }
  ok(legs[0] > 5 && legs[1] > 5, `hen rakes with one leg only: ${legs}`);
}
// a temple dog asleep: whoever walks up to it makes it get up, look and go aside; it neither runs nor stays, and lies down again afterwards
{
  const ww = { ...W, ground: () => 0, water: () => null, dry: () => true },
    me = { x: 12, y: 0, z: 0, v: 0, still: 0 },
    cc = { T: 5000, dt: 1 / 30, hour: 13, x: { rain: 0, wet: 0 }, me, cars: [], w: ww, say() {}, calm: true },
    h = { id: 'dog', key: 'dog,0,0', seed: 11, n: 1, K: KIND.dog, E: 0, N: 0, off: 0, site: { kind: 'dog' }, way: [[0, 0, 0, null]] }, // prettier-ignore
    dog = new Beast(h, 0),
    own = where;
  dog.near = 100;
  const seen = [];
  let top = 0,
    asleep = 0;
  // a moment at which it sleeps
  for (let i = 0; i < 900 && !asleep; i++)
    ((cc.T += 1),
      own(h, 0, cc.T, 13, cc.x).act === 'sleep' && own(h, 0, cc.T + 100, 13, cc.x).act === 'sleep' && (asleep = cc.T));
  ok(asleep, 'a temple dog never sleeps at noon');
  const run = (s, vx) => {
    for (let i = 0; i < s * 30; i++) {
      ((cc.T += cc.dt), (me.x += vx / 30), (me.v = abs(vx)), (me.still = vx ? 0 : me.still + cc.dt));
      dog.step(cc, false);
      seen.push(dog.mode);
      top = max(top, dog.v);
    }
  };
  run(3, 0);
  ok(dog.up > 0.9, 'dog does not lie');
  run(9, -1.2);
  ok(seen.includes('rouse') && !seen.includes('flee'), 'dog is not roused: ' + [...new Set(seen)]);
  ok(dog.up < 0.2 && top < 1.6, `dog lies on or runs: ${dog.up.toFixed(2)}, ${top.toFixed(1)} m/s`);
  ok(hypot(dog.x - me.x, dog.z - me.z) > 1, 'dog is walked over');
  run(25, -1.2);
  ok(dog.mode === 'calm' && hypot(dog.x, dog.z) < 0.7, `dog does not go back: ${dog.mode} ${hypot(dog.x, dog.z).toFixed(1)}`);
}
// the list of trees near a place, as a wood outside the towns brings them; a flying fox hangs on a branch of the very tree, as it is turned
{
  const { trees } = await import('../../js/th/animals/woods.js'),
    { hooks } = await import('../../js/hooks.js'),
    { O } = await import('../../js/land/frame.js'),
    { TWIGS } = await import('../../js/th/animals/twigs.js'),
    { slotOf, kindOf } = await import('../../js/species.js');
  let k = 0;
  while (kindOf(k << 8) !== slotOf.yang && k < 256) k++;
  const t = new Uint16Array([32768, 32768, (k << 8) | 224, (2048 << 3) | 4]);
  for (const f of hooks.wild) f('test', { x: O.x, z: O.z, side: 1000, t });
  const [T] = trees(500, -500, 50);
  ok(T && hypot(T[0] - 500, T[1] + 500) < 0.1 && T[4] === 'yang' && abs(T[2] - 32) < 0.1, 'tree not found again: ' + T);
  ok(T && abs(T[5] - 0.25 * 62.8318) < 1e-6 && abs(T[6] - 1) < 1e-9, 'how the tree is turned: ' + T);
  const [x, z, tall, ...more] = T,
    site = { x: 0, z: 0, trees: [[x, 0, z, tall, ...more]] },
    q = -more[2];
  let far = 0,
    n = 0;
  foxes(
    site,
    { hour: 12, T: 500 },
    (l, X, y, Z) => {
      const a = (cos(q) * (X - x) + sin(q) * (Z - z)) / tall,
        b = (cos(q) * (Z - z) - sin(q) * (X - x)) / tall;
      let near = 9;
      for (let i = 0; i < TWIGS.yang.length; i += 4) near = Math.min(near, hypot(a - TWIGS.yang[i], y / tall - TWIGS.yang[i + 1], b - TWIGS.yang[i + 2]) * tall); // prettier-ignore
      far = Math.max(far, near);
      n++;
    },
    1000,
  );
  ok(n === 340 && far < 0.7, `foxes ${n}, one ${far} m from a branch`);
  for (const f of hooks.wild) f('test', null);
}
// flying foxes: all in their trees by day, inside the crown and the same for everybody; all gone at night; none leaps
{
  const site = { x: 100, z: 50, trees: [[0, 2, 0, 30, 7], [20, 2, 5, 24, 8]] }, // prettier-ignore
    at = (hour, T) => { const o = []; foxes(site, { hour, T }, (l, x, y, z, yaw, pitch) => o.push([x, y, z, pitch]), 1000); return o; }; // prettier-ignore
  const day = at(12, 500);
  ok(day.length === 680, 'foxes by day: ' + day.length);
  for (const [x, y, z, p] of day) {
    const d = site.trees.map(
      ([a, b, c, tall, wide]) => hypot(x - 100 - a, z - 50 - c) <= wide && y > b + 0.5 * tall && y < b + 0.95 * tall,
    );
    ok(d.some(Boolean) && p < -1.4, 'fox hangs outside the crown');
  }
  ok(JSON.stringify(at(12, 500)) === JSON.stringify(day), 'foxes differ');
  ok(!at(22, 500).length && !at(2, 500).length && at(6.5, 500).length === 680, 'foxes at night or not back in the morning');
  // the colony follows without end while it leaves: many in the air at any moment of the quarter hour
  for (const h of [18.4, 18.5, 5.4]) ok(at(h, 500).filter((q) => q[3] > -1).length > 100, 'few foxes in the air at ' + h);
  for (const [h0, dir] of [
    [18.32, 1],
    [5.4, 1],
  ]) {
    // prettier-ignore
    const step = 0.05;
    let last = null, leaps = 0, all = 0; // prettier-ignore
    for (let i = 0; i < 400; i++) {
      const o = new Map();
      foxes(site, { hour: h0 + (dir * i * step) / 3600, T: 500 + i * step }, (l, x, y, z, a, b, c, d, e, seed, size) => o.set(seed + size, [x, y, z]), 1000); // prettier-ignore
      for (const [k, q] of o) {
        const p = last?.get(k);
        if (p) (all++, hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > step * 16 && leaps++);
      }
      last = o;
    }
    ok(all > 10000 && !leaps, `foxes leap ${leaps} times of ${all} from ${h0} h`);
  }
}
// the colony that follows them: only while they leave or come home, one large stream and a small one, nobody faster than a flying fox can go
{
  const site = { x: 0, z: 0, trees: [[0, 2, 0, 30, 7, 'yang', 1, 1], [60, 2, -40, 28, 6, 'yang', 2, 1]] }, // prettier-ignore
    A = [0, 0, 0],
    B = [0, 0, 0];
  ok(
    [12, 18.2, 22, 2, 7].every((hour) => !exodus(site, { hour }, 300)),
    'a colony flies at the wrong hour',
  );
  const r = exodus(site, { hour: 18.4 }, 300);
  ok(r?.birds.length === 300 && r.k === 1 && exodus(site, { hour: 5.4 }, 300)?.k === -1, 'the colony leaves and comes home');
  let fast = 0, low = 9, main = 0; // prettier-ignore
  for (const b of r.birds) {
    for (let g = 0; g < LAP; g += 0.5) {
      (leave(b, g, 500 + g, A), leave(b, g + 0.1, 500.1 + g, B));
      fast = max(fast, hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) * 10);
      low = Math.min(low, b.y + A[1]);
    }
    main += Math.abs(-(b.x + A[0]) * sin(-0.6) + (b.z + A[2]) * cos(-0.6)) < 140 ? 1 : 0;
  }
  ok(fast < 17, 'a flying fox at ' + fast.toFixed(1) + ' m/s');
  ok(low > 8, 'a flying fox ' + low.toFixed(1) + ' m above the ground');
  ok(main > 200 && main < 280, main + ' of 300 in the large stream');
}
// egrets with a herd of buffalo: each beside one of its own, the first now and then on a back; up and down without a leap
{
  const g = herds.find((h) => h.host && (h.way?.length || plan(h, w)) && h.way.length > 1),
    o = g.host,
    me = { x: 1e6, y: 0, z: 0, v: 0, still: 0 },
    cc = { T: 3e7, dt: 1 / 30, hour: 16.5, x: { rain: 0, wet: 0 }, me, cars: [], w: W, say() {}, calm: true };
  let up = 0, off = 0, leap = 0, hops = 0, was = null, far = 0, n = 0; // prettier-ignore
  (wash(o, 16.5), (g.wash = 0));
  o.beasts = Array.from({ length: o.n }, (_, m) => new Beast(o, m));
  g.beasts = Array.from({ length: g.n }, (_, m) => new Beast(g, m));
  for (let i = 0; i < 30 * 2400; i++) {
    cc.T += cc.dt;
    for (const b of [...o.beasts, ...g.beasts]) b.step(cc, false);
    const b = g.beasts[0], [q] = o.beasts; // prettier-ignore
    if (b.aboard) {
      up++;
      off = max(off, abs(b.y - q.y - (q.B.back[1] + q.q[P.y] * q.B.height) * q.scale), hypot(b.x - q.x, b.z - q.z) - 0.2);
    }
    if (was && i > 30)
      ((leap = max(leap, hypot(b.x - was[0], b.y - was[1], b.z - was[2]) * 30)), (hops += was[3] !== !!b.aboard ? 1 : 0));
    was = [b.x, b.y, b.z, !!b.aboard];
    if (i % 30 === 0) for (const b of g.beasts) if (b.act !== 'fly' && !b.v) (n++, (far += Math.min(...o.beasts.map((q) => hypot(b.x - q.x, b.z - q.z))) < 3.6 ? 1 : 0)); // prettier-ignore
  }
  console.log(
    `egret on a back ${((up / 72000) * 100).toFixed(0)} % of the time, ${hops} times up or down, at most ${leap.toFixed(1)} m/s; ${((far / n) * 100).toFixed(0)} % stand by a buffalo`,
  );
  ok(up > 7000 && up < 65000 && hops > 3, 'an egret rides now and then');
  ok(off < 0.02, 'it sits on the back: ' + off.toFixed(3));
  ok(leap < 13, 'egret leaps ' + leap.toFixed(1));
  ok(far / n > 0.75, 'egrets keep to their buffalo');
}
// a dog sent by a story: along its points, sits down there, comes along at the heel, is gone in a vehicle and back afterwards
{
  const me = { x: 60, y: 0, z: 0, v: 0, still: 0, yaw: 0, drive: false },
    cc = { T: 9000, dt: 1 / 30, hour: 9, x: { rain: 0, wet: 0 }, me, cars: [], w: W, say() {}, calm: true },
    g = guest({ kind: 'dog', E: 40, N: 60, yaw: 1, pose: 'sleep', coat: 3 }, (x, z) => [x, -z]),
    run = (s, f) => { for (let i = 0; i < s * 30; i++) (f?.(), (cc.T += cc.dt), (me.y = W.ground(me.x, me.z)), g.beast.step(cc, false)); }; // prettier-ignore
  run(2);
  ok(g.doing === 'sleep' && hypot(g.E - 40, g.N - 60) < 0.01, 'guest does not sleep where it was put');
  let done = 0;
  g.walk([[44, 60], [44, 66]], { v: 1.2, then: 'sit', yaw: 2 }, () => done++); // prettier-ignore
  run(25);
  ok(
    done === 1 && g.doing === 'sit' && hypot(g.E - 44, g.N - 66) < 0.4,
    `guest at ${g.E.toFixed(1)}, ${g.N.toFixed(1)} ${g.doing} ${done}`,
  );
  ((me.x = 46), (me.z = -66));
  g.follow();
  let most = 0;
  run(40, () => ((me.z -= 1.5 / 30), (me.v = 1.5), cc.T > 9035 && (most = max(most, g.d))));
  ok(most < 3.5, `guest falls ${most.toFixed(1)} m behind`);
  run(12, () => (me.v = 0));
  ok(g.doing === 'sit' && g.d < 3, `guest ${g.doing} at ${g.d.toFixed(1)} m when the player rests`);
  run(20, () => ((me.drive = true), (me.x += 15 / 30), (me.v = 15)));
  ok(g.hidden, 'guest does not ride along');
  run(1, () => ((me.drive = false), (me.v = 0)));
  ok(!g.hidden && g.d < 3, 'guest does not get out');
  const own = guest({ kind: 'dog', E: 0, N: 0, coat: [0xa67c54, '92683f', 0xcdb596, 0x2e241d] }, (x, z) => [x, -z]).beast.own;
  ok(JSON.stringify(own) === JSON.stringify(COATS.dog[0]), 'colours given by hand differ from the same in the list');
  ok(
    abs(own[1][1] - (0x68 / 255) ** 2.2) < 1e-9 && COATS.dog.flat(2).every((q) => q > 0.001 && q <= 1),
    'colours of the coats are wrong',
  );
  for (const k of ['rooster', 'chick', 'stag']) { const q = guest({ kind: k, E: 0, N: 0 }, (x, z) => [x, -z]).beast; ok(q.kind === k && q.B.id === k, k + ' placed by hand has its own body'); } // prettier-ignore
  for (const k of ['egret', 'dolphin', 'nothing']) { let no = 0; try { guest({ kind: k, E: 0, N: 0 }, (x, z) => [x, -z]); } catch { no = 1; } ok(no, k + ' placed by hand'); } // prettier-ignore
}
// one with a part in a story lies on a path on posts that is built only when the player comes near, and stays for whoever rides up to it
{
  let built = false;
  const path = { ...W, ground: (x, z, y = 1e9) => (built && y >= 1.15 ? 1.15 : 0) },
    me = { x: 60, y: 1.15, z: 0, v: 0, still: 0, yaw: 0, drive: true },
    cc = { T: 100, dt: 1 / 30, hour: 9, x: { rain: 0, wet: 0 }, me, cars: [], w: path, say() {}, calm: false },
    g = guest({ kind: 'monitor', E: 0, N: 0, y: 1.16, pose: 'bask', calm: true }, (x, z) => [x, -z]);
  for (let i = 0; i < 300; i++) {
    if (i === 90) built = true;
    if (i > 120) ((me.x = max(3, me.x - 5 / 30)), (me.v = 5));
    cc.cars = [{ x: me.x, z: 0, y0: 1.15, y1: 2.8, yaw: Math.PI, hl: 0.9, hw: 0.3, v: me.x > 3 ? me.v : 0 }];
    cc.T += cc.dt;
    g.beast.step(cc, false);
  }
  ok(abs(g.y - 1.15) < 0.05, `lizard at ${g.y.toFixed(2)} m, under the path`);
  ok(g.doing === 'bask' && hypot(g.E, g.N) < 0.3, `lizard ${g.doing} at ${g.E.toFixed(1)}, ${g.N.toFixed(1)}: it ran away`);
}
// the single ones set by hand: kinds that may be, poses that there are
{
  const { PETS } = await import('../../js/th/animals/sites.js');
  for (const [kind, lon, lat, y, yaw, pose, more] of PETS) {
    const g = guest({ ...more, kind, E: 0, N: 0, y, yaw, pose }, (x, z) => [x, -z]);
    ok(
      lon > 97 && lon < 106 && lat > 5 && lat < 21 && y > -3 && KIND[kind].day.some(([, p]) => p === pose),
      kind + ' set by hand',
    );
    ok(g.beast.kind === kind, kind + ' has its body');
  }
}
// the schools at the rocks in the open sea: never in the rock, out of the water or anywhere by a leap, and heads first
{
  const { ring } = await import('../../js/th/animals/flocks.js'),
    { SITES } = await import('../../js/th/animals/sites.js');
  for (const [id, lon] of [
    ['richelieu', 98.0235],
    ['sail-rock', 99.99046],
  ]) {
    const rock = await import(`../../js/th/${id}/rock.js`),
      site = SITES.find((q) => q.schools && q.lon === lon),
      ground = (x, z) => rock.height(x, z),
      w = { water: (x, z) => (ground(x, z) < 0 ? 0 : null), ground };
    ok(site?.schools.length === 3, `${id} has its schools`);
    for (const kind of ['turtle', 'whaleshark']) {
      const { dive } = await import('../../js/th/animals/swimmers.js'),
        [e, u, a, b, deep] = site[kind],
        h = { id: kind, x: e, z: -u, n: 1, seed: 9103, K: { ...KIND[kind], deep }, track: { a, b } };
      let low = 1e9, near = 1e9, leap = 0, air = -99, was = null; // prettier-ignore
      for (let T = 0; T < 1200; T += 0.5) {
        const o = dive(h, 0, { T, w, me: { x: 1e4, y: 0, z: 0 } });
        low = Math.min(low, o ? o.y - ground(o.x, o.z) : -1);
        air = max(air, o.y);
        for (let q = 0; q < 8; q++)
          if (ground(o.x + 6 * cos(q * 0.785), o.z + 6 * sin(q * 0.785)) > o.y) near = Math.min(near, T);
        if (was) leap = max(leap, hypot(o.x - was[0], o.y - was[1], o.z - was[2]) / 0.5);
        was = [o.x, o.y, o.z];
      }
      console.log(
        `${id}, ${kind}: ${low.toFixed(1)} m over the ground, by the wall at ${near} s, ${leap.toFixed(1)} m/s, breathes at ${air.toFixed(2)}`,
      );
      ok(
        kind === 'turtle' ? low > 1 && near < 200 && leap < 1.5 && air > -0.3 : low > 2.5 && leap < 2,
        `${id}: the ${kind} is always there, clear of the rock`,
      );
    }
    for (const [k, [look, n, [e, u, y], a, b, tall, thick, share]] of site.schools.entries()) {
      const h = { x: e, z: -u, n, seed: 7001 + k * 977, fish: { look, size: 0.3 }, ring: { a, b, y, tall, thick, share } },
        at = (T) => {
          const L = [];
          ring(h, { T, w, me: { x: 1e4, y: 0, z: 0 } }, (_, x, Y, z, yaw) => L.push([x, Y, z, yaw]));
          return L;
        };
      let gone = 0, low = 1e9, top = -1e9, leap = 0, ahead = 0, all = 0; // prettier-ignore
      for (let T = 0; T < 900; T += 37) {
        const p = at(T), q = at(T + 0.05); // prettier-ignore
        gone = max(gone, n - p.length);
        for (const [i, f] of p.entries()) {
          const d = [q[i][0] - f[0], q[i][2] - f[2]];
          low = Math.min(low, f[1] - ground(f[0], f[2]));
          top = max(top, f[1]);
          leap = max(leap, hypot(...d, q[i][1] - f[1]) / 0.05);
          ahead += d[0] * cos(f[3]) - d[1] * sin(f[3]) > 0;
          all++;
        }
      }
      console.log(
        `${id}, ${look}: ${low.toFixed(1)} m over the rock, up to ${top.toFixed(1)}, ${leap.toFixed(1)} m/s, ${((ahead / all) * 100).toFixed(0)} % heads first`,
      );
      ok(gone < n * 0.05 && low > 0.3 && top < -0.3 && leap < 8 && ahead > all * 0.9, `${id}: ${look} swim in open water`);
    }
  }
}
// ---- a garden with its bommies: planted the same every time, nothing out of the water, and the large heads are there ----
{
  const { plant } = await import('../../js/th/animals/garden.js');
  const plot = { kind: 'garden', E: 1008, N: 1008, r: 45, bommies: [[2, 3, 1.6]] },
    sea = { sites: [plot], waterAt: () => 0, at: () => -4 },
    grow = () => plant(63, 63, { rich: 1 }, sea),
    L = grow();
  ok(JSON.stringify(L) === JSON.stringify(grow()), 'a garden planted twice is the same');
  ok(
    L.every((c) => c.every(Number.isFinite)),
    'every coral has a place and a size',
  );
  ok(Math.max(...L.filter((c) => c[4] < 2).map((c) => c[2] + 0.8 * c[5])) > -2.2, 'a bommie stands two metres high');
  ok(
    L.every((c) => c[2] + 0.6 * c[5] < 0),
    'no coral out of the water',
  );
}
// ---- macaques at food laid out for them: they reach for it, eat it sitting, and now and then one runs off; without food nothing changes ----
{
  const top = 0.35, flat = { ...W, ground: (x, z) => (hypot(x, z) < 0.8 ? top : 0),
    bare: () => 0, water: () => null, dry: () => true }; // prettier-ignore
  const perch = [1.2, 1.3, 1.25].map((r, i) => Object.assign([r * cos(i * 2), r * sin(i * 2), 0], { nest: 'n' + i, top: 0 })),
    food = [{ E: 0, N: 0, top, r: 0.8, from: 7, to: 17 }];
  const real = herds.find((h) => h.id === 'macaque');
  for (const hour of [10, 20]) {
    const h = {
      ...real,
      seed: 4711,
      n: 3,
      E: 0,
      N: 0,
      x: 0,
      z: 0,
      way: [],
      nests: perch.map((q) => [q]),
      seats: (m) => [m, 0],
      jumps: true,
      site: { perch, food },
    };
    const B = [0, 1, 2].map((m) => new Beast(h, m)), c = { T: 9000, dt: 1 / 30, hour, x: { rain: 0, wet: 0 }, me: { x: 1e6, y: 0, z: 0, v: 0, still: 0 }, cars: [], w: flat, say() {} }; // prettier-ignore
    let grabs = 0, holds = 0, runs = 0, most = 0, high = 0, turned = 0, jump = 0, was = []; // prettier-ignore
    for (let i = 0; i < 30 * 60 * 20; i++) {
      c.T += c.dt;
      B.forEach((b, k) => {
        const { x: X, z: Z, mode, act } = b;
        b.near = 50;
        b.step(c, false);
        if (i) jump = max(jump, hypot(b.x - X, b.z - Z));
        if (b.act === 'grab' && act !== 'grab') grabs++;
        if (b.act === 'hold' && b.loot > c.T) holds++;
        if (b.act === 'grab' && b.grab > 0.5) turned = max(turned, abs(Math.atan2(Math.sin(b.yaw - Math.atan2(b.z, -b.x)), Math.cos(b.yaw - Math.atan2(b.z, -b.x))))); // prettier-ignore
        if (b.mode === 'away' && mode !== 'away') (runs++, (was[k] = [b.x, b.z]));
        if (b.mode === 'away') most = max(most, hypot(b.x - was[k][0], b.z - was[k][1]));
        if (hypot(b.x, b.z) > 2 && !b.climbs) high = max(high, abs(b.y));
      });
    }
    if (hour === 20) ok(!grabs && !runs, 'they take fruit that is no longer there');
    else {
      ok(grabs > 60 && holds > 30 * 60 * 15, `few pieces taken: ${grabs}, eaten for ${holds / 30} s`);
      ok(runs > 2 && runs < grabs / 3 && most > 7 && most < 9, `runs off ${runs} of ${grabs} times, ${most.toFixed(1)} m`);
      ok(turned < 0.35, 'reaches past the food: ' + turned.toFixed(2));
      ok(high < 0.05, 'sits in the air away from its place: ' + high);
    }
    ok(jump < 0.3, 'jumps by ' + jump.toFixed(2));
  }
}
// ---- a troop whose nests come and go by the hour: everybody has a seat of its own, only those who lose theirs move, one after the other; before
// somebody's eyes they walk, leap and climb to it, three at most at a time, and nobody jumps ----
{
  const { seating } = await import('../../js/th/animals/seats.js');
  // a roof 5 m high at x 10 to 14, a table 0.4 m high round 0, 0, a meadow
  const high = (x, z) => (x > 10 && x < 14 && abs(z) < 6 ? 5 : abs(x) < 1.5 && abs(z) < 1 ? 0.5 : 0);
  const flat = {
    ...W,
    ground: (x, z, y = 0) => (high(x, z) <= y + 0.5 ? high(x, z) : 0),
    bare: () => 0,
    water: () => null,
    dry: () => true,
    room: (x, y, z, r) =>
      !(high(x, z) > y + 0.5 || [1, -1].some((i) => high(x + i * r, z) > y + 0.5 || high(x, z + i * r) > y + 0.5)),
    clear(x, y, z, u, v, q) {
      for (let k = 0; k <= 40; k++)
        if (high(x + ((u - x) * k) / 40, z + ((q - z) * k) / 40) > y + ((v - y) * k) / 40) return k / 40;
      return 1;
    },
  };
  const nest = (name, L, from, to) => L.map(([x, y, z]) => Object.assign([x, -z, y], { nest: name, top: y, from, to }));
  const N = [
    nest('roof', [[12, 5, -4], [12, 5, -1.5], [12, 5, 1], [12, 5, 3.5]], 18, 15.5),
    nest('table', [[-1, 0.5, 0], [0, 0.5, 0], [1, 0.5, 0]], 15.5, 18),
    nest('by it', [[0, 0, 2], [-2.5, 0, 0]], 15.5, 18),
    nest('meadow', [[-6, 0, 5], [-7, 0, 6], [-5, 0, 7]]),
  ]; // prettier-ignore
  const T = seating(N, 7, 5);
  let doubled = 0, wrong = 0, moved = 0; // prettier-ignore
  for (let h = 0; h < 24; h += 0.05) {
    const L = Array.from({ length: 7 }, (_, m) => T(m, h).join());
    if (new Set(L).size < 7 && ((h > 0.5 && h < 15.5) || (h > 16.1 && h < 18) || h > 18.6)) doubled++;
    const real = L.map((q) => N[q.split(',')[0]][0].nest);
    if (h > 16.05 && h < 18 && real.includes('roof')) wrong++;
    if (h > 18.55 && real.some((q) => q === 'table' || q === 'by it')) wrong++;
  }
  for (let m = 0; m < 7; m++) if (T(m, 12)[0] === 3 && T(m, 17) + '' !== T(m, 12) + '') moved++;
  ok(
    !doubled && !wrong && !moved,
    `seats: ${doubled} times two on one, ${wrong} times in a nest that is closed, ${moved} moved without need`,
  );
  const h = { ...herds.find((h) => h.id === 'macaque'), key: 'test', seed: 5, n: 8, E: 0, N: 0, x: 0, z: 0, way: [], nests: N, seats: T, jumps: true, site: {} }; // prettier-ignore
  const c = { T: 9000, dt: 1 / 30, hour: 15.4, x: { rain: 0, wet: 0 }, me: { x: 0, y: 0, z: 25, v: 0, still: 9 }, cars: [], w: flat, say() {} }; // prettier-ignore
  const B = Array.from({ length: 8 }, (_, m) => new Beast(h, m)), acts = new Set(); // prettier-ignore
  let jump = 0, most = 0, late = 0, sunk = 0, walked = 0; // prettier-ignore
  const run = (minutes, upto) => {
    for (let i = 0; i < minutes * 1800; i++) {
      c.T += c.dt;
      if (c.hour < upto) c.hour += c.dt / 900; // four times as fast as the day
      for (const b of B) {
        const o = [b.x, b.y, b.z], was = b.here; // prettier-ignore
        b.near = 50;
        b.step(c, false);
        if (!was) continue;
        jump = max(jump, hypot(b.x - o[0], b.y - o[1], b.z - o[2]));
        acts.add(b.act);
        if (!b.climbs && b.mode === 'calm') sunk = max(sunk, flat.ground(b.x, b.z, b.y + 0.3) - b.y, b.y - high(b.x, b.z));
      }
      const go = B.filter((b) => b.trip).length;
      most = max(most, go);
      if (go) walked++;
    }
    late = B.filter((b) => (b.I.nest !== undefined ? hypot(b.x - b.I.E, b.z + b.I.N) > 1.7 : true)).length;
  };
  run(12, 17);
  ok(!late && acts.has('climb') && acts.has('leap'), `${late} never came to the table; ${[...acts]}`);
  run(12, 19);
  ok(!late, late + ' never came back to the roof');
  ok(most <= 3 && walked > 100, `${most} on the way at once`);
  ok(jump < 0.3, 'a macaque on the way jumps by ' + jump.toFixed(2));
  ok(sunk < 0.6, 'a macaque sits in the air or in the ground: ' + sunk.toFixed(2));
}
// the evening bath of elephants in people's care: a river north of the meadow, two metres deep in its middle
{
  const { ford, bathing, bathe, throwing, isCalf, round, ROUND } = await import('../../js/th/animals/bath.js');
  const at = (E, N) => (N < 40 ? 1.5 : N < 48 ? 1.5 - (N - 40) * 0.45 : -2.1),
    w = { at, water: (E, N) => (N > 43.4 && N < 90 ? 0 : null), waterAt: (E, N) => (N > 43.4 && N < 90 ? 0 : null), free: () => true, kind: () => 'grass' }, // prettier-ignore
    herd = (i, wild) => ({ id: 'elephant', n: 4, i, seed: 77 + i, site: { E: 300, N: 0, wild } });
  const H = [herd(2), herd(3)]; // 300 lies in square 2: one group to either side
  for (const h of H) h.ford = ford(h, w);
  ok(
    H.every((h) => h.ford?.at.length === 4),
    'elephants find no place in the river',
  );
  ok(!isCalf(herd(2, true), 3) && isCalf(H[0], 3), 'which is the calf');
  const all = H.flatMap((h) => h.ford.at.map((q, m) => [...q, m]));
  ok(
    all.every(([E, N, , m]) => at(E, N) < (m === 3 ? -0.1 : -0.6) && at(E, N) > -1.5),
    'an elephant bathes on land or out of its depth',
  );
  let near = 99;
  all.forEach((a, i) => all.forEach((b, j) => i < j && a[3] !== 3 && b[3] !== 3 && (near = Math.min(near, hypot(a[0] - b[0], a[1] - b[1]))))); // prettier-ignore
  ok(near > 3.4, 'two elephants bathe in one place: ' + near.toFixed(1));
  for (const h of H) {
    const [a, , , c] = h.ford.at, far = hypot(a[0] - c[0], a[1] - c[1]); // prettier-ignore
    ok(far > 0.9 && far < 1.6 && c[1] < a[1], 'the calf is not between its mother and the bank');
    ok(!bathing(h, 12, 0) && bathing(h, 17, 0) && !bathing(h, 19, 0), 'the hours of the bath');
    ok(!bathing({ ...h, ford: null }, 17, 0), 'a bath without a river');
  }
  const seen = new Set(), o = {}; // prettier-ignore
  let turned = 0;
  for (let T = 0; T < 4000; T += 7) for (let m = 0; m < 4; m++) (bathe(H[0], m, T, o), seen.add(o.act), (turned += !m && o.act === 'soak')); // prettier-ignore
  ok(
    ['douse', 'soak', 'stand'].every((a) => seen.has(a)),
    'what they do in the river: ' + [...seen],
  );
  ok(!turned, 'she who has the calf at her side lies down');
  ok(abs(throwing(5, 100) - throwing(5, 100 + ROUND)) < 1e-9 && throwing(5, -3) >= 0, 'the round of a throw');
  // people: keepers at the edge, visitors well back, all of them dry and with their eyes on the river
  const P = round(H[0].ford, w, 5);
  ok(P.filter((p) => p[3] === 'keeper').length === 2 && P.length === 8, P.length + ' people by the river');
  ok(
    P.every(([, N]) => N < 43.4),
    'somebody stands in the river',
  );
  ok(
    P.every(([, N, , a]) => a === 'keeper' || N < 35),
    'visitors at the edge of the water',
  );
  ok(
    P.every(([, , yaw]) => Math.cos(yaw) > -0.2),
    'somebody turns his back on the elephants',
  );
}
// buffalo in their mud hole through the hot hours, side by side, and on the grass round it at other times; with them their egrets
{
  const M = { ...w, at: () => 2, water: () => null, waterAt: () => null, free: () => true, sea: () => false, kind: () => 'paddy', cover: () => 'paddy', sites: [{ kind: 'buffalo', E: 700, N: 700, r: 20, n: 6, one: true, mire: 3.4 }] }; // prettier-ignore
  const L = [];
  for (let i = 3; i < 9; i++) for (let j = 3; j < 9; j++) L.push(...settle(i, j, M).filter((h) => h.site?.mire));
  const [h] = L.filter((h) => h.id === 'buffalo'), e = L.find((h) => h.id === 'egret'); // prettier-ignore
  ok(L.length === 2 && h?.n === 6 && e?.host === h && e.n === 5, L.length + ' herds at the mud hole');
  ok(plan(h, M) && plan(e, M), 'no way round the mud hole');
  const o = {}, at = (g, hour) => { wash(h, hour); g === h || (g.wash = 0); return Array.from({ length: g.n }, (_, m) => ({ ...where(g, m, 5000 + hour * 900, hour, { rain: 0, wet: 0 }, o) })); }; // prettier-ignore
  const noon = at(h, 12.5), eve = at(h, 17.5); // prettier-ignore
  let near = 99;
  noon.forEach((a, i) => noon.forEach((b, j) => i < j && (near = Math.min(near, hypot(a.E - b.E, a.N - b.N)))));
  ok(noon.every((q) => q.act === 'soak' && hypot(q.E - 700, q.N - 700) < 3.5) && near > 1.9, 'in the mud at noon, ' + near.toFixed(1) + ' m apart'); // prettier-ignore
  ok(
    eve.every((q) => q.act !== 'soak' && hypot(q.E - 700, q.N - 700) > 7),
    'nobody lies in the mud in the evening',
  );
  ok(
    at(e, 12.5).every((q) => q.act !== 'soak' && hypot(q.E - 700, q.N - 700) > 6),
    'an egret bathes in the mud',
  );
}
console.log(bad ? `${bad} of ${sums} wrong` : `animals ok (${sums})`);
process.exit(bad ? 1 : 0);
