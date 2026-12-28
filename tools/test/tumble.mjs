// node tools/test/tumble.mjs : whoever a vehicle runs into is knocked over and gets up again, and some are never hit
import assert from 'node:assert/strict';
import { Minds } from '../../js/th/folk/mind.js';
import { Fall } from '../../js/th/folk/tumble.js';
import { Poser, fresh } from '../../js/th/folk/pose.js';
import { MAN, WOMAN, rest, BODY } from '../../js/play/hero/rig.js';
import { dice } from '../../js/play/online/clock.js';
let n = 0;
const test = (name, f) => (f(), n++, process.argv.includes('-v') && console.log('ok', name));
const { hypot, abs, sin, cos, max, min } = Math;

// ---- the body: nothing under the road, nothing torn, nothing jumps ----
test('a fall from every side and at every speed: on the road, whole, without a jump', () => {
  let low = 9, jump = 0, long = 0, still = 0; // prettier-ignore
  for (const body of [MAN, WOMAN])
    for (let k = 0; k < 60; k++) {
      const p = { yaw: k * 0.7 },
        v = 2.5 + 16 * dice(k, 1),
        a = dice(k, 2) * 7,
        f = new Fall(p, { vx: sin(a) * v, vz: cos(a) * v }, (q) => dice(k, 3, q)),
        P = fresh(),
        B = new Poser(rest(body), 1.7);
      let x = 0, z = 0, was = null, t = 0; // prettier-ignore
      for (; t < 30 && !f.over; t += 1 / 60) {
        f.step(1 / 60);
        x += f.dx;
        z += f.dz;
        f.pose(P);
        B.set(P, x, 0, z, f.yaw, null, f.part === 'dust' ? null : f.tilt);
        const at = [],
          c = -cos(f.yaw),
          s = sin(f.yaw);
        for (let b = 0; b < BODY; b++) {
          const [X, Y, Z] = [0, 1, 2].map((i) => B.p[b * 3 + i] * B.scale);
          assert.ok(Number.isFinite(X + Y + Z));
          at.push([c * X + s * Z + x, Y, c * Z - s * X + z]);
          if (Y < low) low = Y;
        }
        if (was) for (let b = 0; b < BODY; b++) jump = max(jump, hypot(...at[b].map((q, i) => q - was[b][i])) * 60 - f.fast);
        was = at;
        if (f.part === 'lie') still++;
      }
      long = max(long, t);
      assert.ok(f.over, 'gets up');
    }
  console.log(
    `  lowest joint ${low.toFixed(3)} m, quickest joint ${jump.toFixed(1)} m/s over the throw, longest ${long.toFixed(1)} s`,
  );
  assert.ok(low > -0.03, 'under the road: ' + low);
  assert.ok(jump < 22, 'a joint jumps: ' + jump);
  assert.ok(long < 14 && still > 100);
});

// ---- the crowd ----
function street(count, role = () => 'walker', age = () => 'grown') {
  const a = new Float32Array(count * 24);
  a.key = 'street';
  for (let k = 0; k < count; k++) a.set([(dice(k, 1) - 0.5) * 5, 0, -8 - 60 * dice(k, 2), dice(k, 3), 0, 0, 0, dice(k, 4) * 6, dice(k, 5), 0, 2, 0], k * 24); // prettier-ignore
  const up = new Set();
  const w = {
    said: [], knocks: true, me: { x: 0, y: 0, z: 12, vx: 0, vz: 0, yaw: 0, on: 'ride', size: [0.9, 2.2] },
    round: (a, i) => [a[i], 0, a[i + 2]],
    nearby(eye, R, f) {
      for (let i = 0; i < a.length; i += 24) {
        const d = hypot(a[i] - eye.x, a[i + 2] - eye.z);
        if (!up.has(i) && d < R) f(a, i, [a[i], 0, a[i + 2]], d);
      }
    },
    rows: () => a, wake: (_, i, on) => (on ? up.add(i) : up.delete(i)),
    who: (_, i) => ({ sex: 'f', size: 1, role: role(i / 24), age: age(i / 24) }),
    push: (x, z, r, y, h, out) => ((out[0] = out[1] = out[2] = 0), out),
    heard: (p, topic) => w.said.push([p.id, topic]),
  }; // prettier-ignore
  return w;
}
// drives down the street and hits as js/play/wheels-thing.js does
function drive(w, v, secs, look) {
  const M = new Minds(w, 60),
    me = w.me,
    met = new Map();
  let hits = 0, seen = new Set(); // prettier-ignore
  for (let t = 0; t < secs; t += 1 / 60) {
    const s = me.z < -90 ? 0 : v;
    me.vz = -s;
    me.z -= s / 60;
    M.step(1 / 60, t);
    for (const p of M) seen.add(p.id);
    for (const b of M.bodies(me.x, me.z, 6, [])) {
      const side = b.x - me.x, fore = me.z - b.z; // prettier-ignore
      if (abs(side) > me.size[0] + b.r || abs(fore) > me.size[1] + b.r || s < 0.25 || t - (met.get(b.who) ?? -9) < 1) continue;
      met.set(b.who, t);
      hits++;
      b.hit({ vx: (side / me.size[0]) * 0.45 * s, vz: -0.82 * s, speed: s });
    }
    look?.(M, t);
  }
  return { M, hits, seen: seen.size };
}
test('most jump aside, some are knocked over, never more than twelve lie there, all walk on', () => {
  for (const v of [6, 12, 22]) {
    const w = street(70);
    let most = 0;
    const { M, hits, seen } = drive(w, v, 60, (M) => {
      let d = 0;
      for (const p of M) if (p.fall) d++;
      most = max(most, d);
    });
    const fell = w.said.filter((q) => q[1] === 'fallen').length;
    console.log(`  at ${v} m/s: ${seen} met, ${hits} hit, ${fell} had something to say, ${most} down at once`);
    assert.ok(hits > 2 && hits < seen * 0.55, `${hits} of ${seen}`);
    assert.ok(most <= 12);
    for (const p of M) assert.ok(!p.fall, 'still down');
  }
});
test('children, the old and monks are never hit', () => {
  for (const [role, age] of [[() => 'monk'], [() => 'school', () => 'child'], [() => 'walker', () => 'old']]) {
    const w = street(40, role, age);
    const { hits } = drive(w, 25, 12, (M) => {
      for (const p of M) {
        assert.ok(!p.fall);
        assert.ok(abs(p.x - w.me.x) > w.me.size[0] || abs(p.z - w.me.z) > w.me.size[1], 'under the car');
      }
    });
    assert.equal(hits, 0);
  }
});
test('whoever lies there is not driven over', () => {
  const w = street(70);
  drive(w, 14, 20, (M) => {
    for (const p of M)
      if (p.fall?.down) assert.ok(abs(p.x - w.me.x) > w.me.size[0] || abs(p.z - w.me.z) > w.me.size[1], 'under the car');
  });
});
test('nothing is ever thrown through a wall', () => {
  const w = street(60);
  w.push = (x, z, r, y, h, out) => {
    out[0] = x > 3 ? 3 - x : x < -3 ? -3 - x : 0;
    out[1] = out[2] = 0;
    return out;
  };
  drive(w, 16, 20, (M) => {
    for (const p of M) if (p.fall && hypot(p.x - w.me.x, p.z - w.me.z) > 4) assert.ok(abs(p.x) < 3.01, p.x);
  });
});
console.log(`tumble ok: ${n} tests`);
