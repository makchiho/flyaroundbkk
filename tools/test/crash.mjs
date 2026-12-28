// node tools/test/crash.mjs [-v] : a vehicle drives into people of the street (js/th/folk/crash.js), with the real rig of js/play/wheels.js.
// They are hit and thrown clear, all get up again, the vehicle keeps going, and children, monks and people of a story are never touched.
import assert from 'node:assert/strict';
import { Rig } from '../../js/play/wheels.js';
import { SPECS } from '../../js/play/vehicles-specs.js';
import { bodies, spared } from '../../js/th/folk/crash.js';
import { Minds, Person } from '../../js/th/folk/mind.js';
import { dice } from '../../js/play/online/clock.js';

const loud = process.argv.includes('-v'),
  { hypot, abs, atan2, max, min } = Math,
  DT = 1 / 60;
let n = 0;
const test = (name, f) => (f(), n++, loud && console.log('ok', name));
const flat = { wet: 0, ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, kind: 'asphalt' }) };
const GROWN = { sex: 'm', age: 'grown', role: 'walker', size: 1, close: true };

// one drive along x at v metres a second through people = [{ x, z, who, base, ... }], who stand there
function drive(id, v, people, { secs = 14, push = null, horn = false, seed = 1, stop = 60, each, round } = {}) {
  const S = SPECS[id],
    said = [],
    me = { x: 0, y: 0, z: 0, vx: v, vz: 0, yaw: Math.PI / 2, on: 'ride', size: [S.size[1] / 2, S.size[0] / 2], high: S.size[2] },
    w = {
      me, round, nearby() {}, rows: () => null, height: () => 0, heard: (p, topic) => said.push([p.id, topic]),
      push: push ?? ((x, z, r, y, h, o) => ((o[0] = o[1] = o[2] = 0), o)),
    }, // prettier-ignore
    M = new Minds(w),
    list = [],
    r = new Rig(S);
  people.forEach((o, i) => {
    const a = new Float32Array(24);
    a.key = 'x';
    a.set([o.x, 0, o.z, 0, o.x, 0, o.z, o.yaw ?? 6 * dice(seed, i, 1), dice(seed, i, 2), 0, 2, 0]);
    const p = new Person('p' + i, a, 0, { ...GROWN, ...o.who }, [o.x, 0, o.z]);
    Object.assign(p, { a: null, place: [o.x, 0, o.z], base: o.base ?? null, told: o.told });
    M.guests.set(p.id, p);
  });
  r.place(0, 0.02, 0, 0);
  for (let t = 0; t < 1; t += DT) r.step(DT, {}, flat);
  r.body.v[0] = v;
  for (const q of r.wheels) q.spin = v / q.r;
  const all = [...M.guests.values()],
    met = new Set(),
    world = { ...flat, bodies: () => list };
  if (horn) M.gesture('horn', true);
  let least = v;
  for (let t = 0; t < secs; t += DT) {
    list.length = 0;
    const b = r.body;
    bodies(M, b.p[0], b.p[2], S.size[0] / 2 + 6, list);
    r.step(DT, b.p[0] < stop ? { gas: 0.35 } : { hand: 1, back: r.speed > 0.5 ? 1 : 0 }, world);
    for (const e of r.events.splice(0)) if (e.kind === 'person') met.add(e.who);
    if (b.p[0] < stop) least = min(least, hypot(b.v[0], b.v[2]));
    Object.assign(me, {
      x: b.p[0] - b.R[0] * S.cg[0],
      z: b.p[2] - b.R[2] * S.cg[0],
      vx: b.v[0],
      vz: b.v[2],
      yaw: atan2(b.R[0], -b.R[2]),
    });
    M.step(DT, t);
    each?.(t, all, me, r);
  }
  return { all, met, said, least, r, M };
}
const row = (seed, k = 10, wide = 0.6) =>
  Array.from({ length: k }, (_, i) => ({ x: 14 + i * 4.2, z: (dice(seed, i, 5) * 2 - 1) * wide }));

test('a tuk-tuk at 15 m/s through ten people: they fall, all stand again, it drives on', () => {
  let falls = [],
    keeps = 1,
    longest = 0,
    fastest = 0;
  for (let k = 0; k < 40; k++) {
    const down = new Map(),
      was = new Map();
    const q = drive('tuktuk', 15, row(k), {
      seed: k,
      each(t, all) {
        for (const p of all) {
          if (p.fall?.f.keys) down.set(p.id, down.get(p.id) ?? { from: t });
          const d = down.get(p.id);
          if (d && !d.to && (!p.fall || p.fall.phase === 'brush')) ((d.to = t), (longest = max(longest, t - d.from)));
          const old = was.get(p);
          if (old) fastest = max(fastest, hypot(p.x - old[0], p.z - old[1]) / DT);
          was.set(p, [p.x, p.z]);
        }
      },
    });
    falls.push(down.size);
    for (const d of down.values()) assert.ok(d.to, 'somebody stays on the ground');
    keeps = min(keeps, q.least / 15);
  }
  falls.sort((a, b) => a - b);
  if (loud) console.log('fall:', falls.join(' '), '| keeps', keeps.toFixed(2), '| up after', longest.toFixed(1), 's | fastest', fastest.toFixed(1), 'm/s'); // prettier-ignore
  assert.ok(falls[4] >= 3 && falls[20] >= 5 && falls[36] <= 9, 'some jump clear, more are hit: ' + falls);
  assert.ok(keeps > 0.7, 'it keeps only ' + keeps);
  assert.ok(longest < 12, 'so long on the ground: ' + longest);
  assert.ok(fastest < 24, 'somebody is moved at a jump: ' + fastest);
});

test('children, monks, whoever prays or belongs to a story are never touched', () => {
  const KIND = [
    { who: { role: 'monk' } },
    { who: { age: 'child', role: 'school', close: false } },
    { base: 'pray' },
    { told: true },
  ];
  for (let k = 0; k < 200; k++) {
    const id = ['tuktuk', 'sedan', 'scooter', 'bus'][k % 4],
      people = row(k, 8, 1.2).map((o, i) => ({ ...o, ...KIND[(i + k) % 4] }));
    const q = drive(id, 5 + 20 * dice(k, 7), people, {
      seed: k,
      secs: 5,
      each(t, all, me) {
        for (const p of all) {
          assert.ok(!p.fall, 'one of them falls');
          const out = max(abs(p.x - me.x) - me.size[1], abs(p.z - me.z) - me.size[0]);
          if (abs(Math.sin(me.yaw)) > 0.999) assert.ok(out > 0.15, `${id}: one of them ${out.toFixed(2)} m from it`);
        }
      },
    });
    assert.equal(q.met.size, 0);
    assert.ok(q.all.every(spared));
  }
});

test('nobody lies under the wheels, whatever hits them', () => {
  const deep = {};
  for (const id of ['tuktuk', 'sedan', 'scooter', 'bus', 'pickup'])
    for (let k = 0; k < 12; k++)
      drive(id, 6 + 24 * dice(k, 8), row(k, 8, 0.9), {
        seed: k,
        secs: 6,
        each(t, all, me) {
          for (const p of all) {
            if (!p.fall || p.fall.phase === 'air') continue;
            const u = me.size[1] - abs(p.x - me.x),
              w = me.size[0] - abs(p.z - me.z);
            if (abs(Math.sin(me.yaw)) > 0.999) deep[id] = max(deep[id] ?? -9, min(u, w));
          }
        },
      });
  if (loud) console.log('deepest under it, metres:', deep);
  for (const id in deep) assert.ok(deep[id] < 0.05, `${id}: ${deep[id]}`);
});

test('thrown against a wall they lie beside it, not in it', () => {
  // house fronts a metre and a half to both sides of the lane
  const push = (x, z, r, y, h, o) => ((o[0] = o[2] = 0), (o[1] = z + r > 2.2 ? 2.2 - z - r : z - r < -2.2 ? -2.2 - z + r : 0), o);
  let worst = 0;
  for (let k = 0; k < 20; k++)
    drive('tuktuk', 10, row(k, 6), {
      seed: k,
      secs: 8,
      push,
      each(t, all) {
        for (const p of all)
          if (p.fall?.f.keys && p.fall.phase === 'lie' && p.fall.t > p.fall.f.land + 0.45)
            worst = max(worst, abs(p.z) + 0.75 * abs(Math.cos(p.yaw)) - 2.2);
      },
    });
  if (loud) console.log('deepest in the wall:', worst.toFixed(2), 'm');
  assert.ok(worst < 0.08, 'in the wall: ' + worst);
});

test('at walking pace nobody falls, and whoever hears the horn gets away', () => {
  let slow = 0,
    warned = 0;
  for (let k = 0; k < 20; k++) {
    slow += drive('tuktuk', 2, row(k, 4), { seed: k, secs: 8, stop: 12 }).all.filter((p) => p.falls).length;
    warned += drive('tuktuk', 11, row(k, 6), { seed: k, secs: 6, horn: true }).all.filter((p) => p.falls).length;
  }
  if (loud) console.log('fallen at 2 m/s:', slow, 'of 80; at 11 m/s with the horn:', warned, 'of 120');
  assert.equal(slow, 0);
  assert.ok(warned < 30);
});

test('a scooter wobbles and stays up; those near by look, step back and say something', () => {
  const by = [{ x: 14, z: 0 }, { x: 14, z: 3 }, { x: 16, z: -3 }], // prettier-ignore
    // the first who does not get out of its way in time
    q = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => drive('scooter', 10, by, { secs: 9, seed })).find((d) => d.met.size);
  assert.equal(q.met.size, 1);
  assert.ok(!q.r.down, 'the scooter fell');
  assert.ok(q.least > 7);
  const [hurt, a, b] = q.all;
  assert.ok(hurt.falls === 1 && !a.falls && !b.falls);
  assert.ok(q.said.some(([, s]) => s === 'shock') && q.said.some(([id, s]) => id === hurt.id && s === 'knocked'));
});
test('never more than twelve lie there, and nobody on top of another', () => {
  let most = 0,
    close = 0;
  for (let k = 0; k < 8; k++) {
    const crowd = Array.from({ length: 60 }, (_, i) => ({ x: 12 + 40 * dice(k, i, 6), z: (dice(k, i, 7) * 2 - 1) * 1.6 }));
    const q = drive('bus', 16, crowd, {
      seed: k,
      each(t, all) {
        const down = all.filter((p) => p.fall?.f.keys);
        most = max(most, down.length);
        const lie = down.filter((p) => p.fall.phase === 'sit');
        lie.forEach((p, i) => lie.forEach((o, j) => j > i && hypot(p.x - o.x, p.z - o.z) < 0.6 && close++));
      },
    });
    assert.ok(q.all.every((p) => !p.fall));
  }
  if (loud) console.log('down at once:', most, '| pictures with two in one place:', close);
  assert.ok(most <= 12);
  assert.ok(close < 60, 'in each other: ' + close);
});

test('those who jump aside do not stand inside each other', () => {
  let pairs = 0,
    jumps = 0;
  for (let k = 0; k < 10; k++) {
    // at a table, two and two on nearly the same spot after the jump
    const crowd = Array.from({ length: 12 }, (_, i) => ({ x: 22 + (i % 6) * 0.7, z: 0.5 + 0.35 * (i > 5) }));
    let since = 0;
    drive('tuktuk', 9, crowd, {
      seed: k,
      secs: 7,
      each(t, all, me) {
        if (me.x < 32 || (since += DT) > 1.5 || since < 0.8) return;
        const up = all.filter((p) => p.jumped || p.held > 0).filter((p) => !p.fall);
        jumps = max(jumps, up.length);
        up.forEach((p, i) => up.forEach((o, j) => j > i && hypot(p.x - o.x, p.z - o.z) < 0.3 && pairs++));
      },
    });
  }
  if (loud) console.log('jumped at once:', jumps, '| pictures with two in one place:', pairs);
  assert.ok(jumps > 4);
  assert.ok(pairs < 20, 'in each other: ' + pairs);
});

test('whoever sat at a table that flew away stands, and does not sit down in the air', () => {
  const { M, all } = drive('tuktuk', 0.01, [{ x: 30, z: 9 }, { x: 34, z: 9 }], { secs: 0.1 }); // prettier-ignore
  for (const p of all) {
    Object.assign(p, { a: Object.assign(new Float32Array(24), { key: 'x' }), i: 0, mode: 3, base: 'sit', seat: 0.45 });
    p.at = [p.x, 0, p.z];
  }
  M.world.round = (a) => all.find((p) => p.a === a).at;
  M.unseat(30.5, 9, 1.4);
  for (let t = 0; t < 12; t += DT) M.step(DT, t);
  assert.ok(!all[0].seat && all[0].base === null && all[1].seat === 0.45);
});
test('whoever sits in the way stands up to jump, and sits down again when the vehicle has gone', () => {
  let slid = 0,
    rose = 0;
  const ways = [];
  const { all, met, M } = drive(
    'tuktuk',
    9,
    [
      { x: 30, z: 1.1 },
      { x: 34, z: -1.1 },
      { x: 38, z: 1.2 },
    ],
    {
      secs: 25,
      stop: 80,
      each(t, all) {
        for (const p of all) {
          if (!p.a) {
            const at = [...p.place];
            Object.assign(p, {
              a: Object.assign(new Float32Array(24), { key: 'x', at }),
              i: 0,
              mode: 3,
              base: 'sit',
              seat: 0.45,
              rise: 0,
            });
          }
          const off = hypot(...p.off);
          if (off > 0.3 && !p.fall) p.seat ? slid++ : rose++;
        }
      },
      round: (a) => a.at,
    },
  );
  assert.equal(slid, 0, 'nobody slides away sitting');
  assert.ok(rose > 0);
  for (const p of all) if (!met.has(p.id)) ways.push(p.seat, p.base);
  assert.ok(ways.length && ways.every((q) => q === 0.45 || q === 'sit'), 'back on their stools: ' + ways);
});
console.log(`crash: ${n} ok`);
