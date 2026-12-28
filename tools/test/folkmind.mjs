// node tools/test/folkmind.mjs : how the people near the player behave. A street of people on their rounds, and somebody who comes along.
import assert from 'node:assert/strict';
import { Minds, clear, BODY, REACH } from '../../js/th/folk/mind.js';
import { dice } from '../../js/play/online/clock.js';
let n = 0;
const test = (name, f) => (f(), n++, process.argv.includes('-v') && console.log('ok', name));
// rows as js/mod/people.js has them: to and fro between two points, or standing
function town(count, seed = 1, stand = 0.3) {
  const a = new Float32Array(count * 24);
  a.key = 'street';
  for (let k = 0; k < count; k++) {
    const i = k * 24,
      r = (q) => dice(seed, k, q),
      x = (r(1) - 0.5) * 24,
      z = (r(2) - 0.5) * 24,
      still = r(3) < stand;
    a.set([x, 0, z, r(4), still ? x : x + (r(5) - 0.5) * 30, 0, still ? z : z + (r(6) - 0.5) * 30, still ? r(7) * 6 : 1 + r(7) * 0.4, r(8), 0, still ? 2 : 0, 0], i);
  } // prettier-ignore
  const w = {
    t: 0, up: new Set(), said: [],
    me: { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, on: 'foot', size: [0.9, 2.2] },
    round(a, i, later) {
      const L = Math.hypot(a[i + 4] - a[i], a[i + 6] - a[i + 2]);
      if (a[i + 10] > 1.5 || L < 0.1) return [a[i], a[i + 1], a[i + 2]];
      const s = ((((w.t + later) * a[i + 7] + a[i + 3] * 2 * L) % (2 * L)) + 2 * L) % (2 * L), // sharp turns, which is harder
        f = s < L ? s / L : 2 - s / L;
      return [a[i] + (a[i + 4] - a[i]) * f, 0, a[i + 2] + (a[i + 6] - a[i + 2]) * f];
    },
    nearby(eye, R, f) {
      for (let i = 0; i < a.length; i += 24) {
        if (w.up.has(i)) continue;
        const p = w.round(a, i, 0), d = Math.hypot(p[0] - eye.x, p[2] - eye.z);
        if (d < R) f(a, i, p, d);
      }
    },
    rows: () => a,
    wake: (_, i, on) => (on ? w.up.add(i) : w.up.delete(i)),
    who: (_, i) => ({ sex: 'f', age: 'grown', role: dice(seed, i, 9) < 0.1 ? 'monk' : 'walker' }),
    push: (x, z, r, y, h, out) => ((out[0] = out[1] = out[2] = 0), out),
    heard: (p, topic) => w.said.push([p.id, topic]),
  }; // prettier-ignore
  return w;
}
const run = (M, w, secs, each, after, dt = 1 / 30) => {
  for (let t = 0; t < secs; t += dt) {
    w.t += dt;
    each?.(t, dt);
    M.step(dt, w.t);
    after?.();
  }
};
// how deep a body is inside the outline of a vehicle, 0 outside
const inside = (p, me) => {
  const c = Math.cos(me.yaw), s = Math.sin(me.yaw), x = p.x - me.x, z = p.z - me.z;
  return Math.max(0, Math.min(me.size[0] + BODY - Math.abs(x * c + z * s), me.size[1] + BODY - Math.abs(x * s - z * c)));
}; // prettier-ignore

test('left alone, everybody keeps to the round the clock gives them', () => {
  const w = town(40);
  w.me.on = '';
  const M = new Minds(w, 40);
  run(M, w, 30);
  assert.ok(M.all.size > 10);
  for (const p of M) {
    const [x, , z] = w.round(p.a, p.i, 0);
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.05, 'strayed');
  }
});
test('nobody is ever under a vehicle, however one drives', () => {
  let worst = 0,
    jumps = 0,
    looked = 0;
  for (let k = 0; k < 60; k++) {
    const w = town(40, k + 2),
      M = new Minds(w, 40),
      me = w.me;
    me.on = 'ride';
    me.x = (dice(k, 1) - 0.5) * 40;
    me.z = 24;
    me.yaw = (dice(k, 2) - 0.5) * 1.5;
    const v = 3 + 27 * dice(k, 3),
      bend = (dice(k, 4) - 0.5) * 1.6;
    const drive = (t, dt) => {
      me.yaw += bend * dt;
      me.vx = Math.sin(me.yaw) * v;
      me.vz = -Math.cos(me.yaw) * v;
      me.x += me.vx * dt;
      me.z += me.vz * dt;
    };
    run(M, w, 6, drive, () => {
      for (const p of M) {
        worst = Math.max(worst, inside(p, me));
        looked++;
      }
    });
    jumps += w.said.filter((q) => q[1] === 'miss' || q[1] === 'laugh').length;
  }
  assert.ok(looked > 10000);
  assert.ok(worst < 1e-6, `somebody was ${worst} m inside`);
  assert.ok(jumps > 20, 'and some of them say what they think of it: ' + jumps);
});
test('in every single frame of a wild drive', () => {
  const w = town(40, 5, 0.6),
    M = new Minds(w, 40),
    me = w.me;
  me.on = 'ride';
  for (let k = 0, t = 0; k < 3000; k++) {
    t += 1 / 30;
    w.t = t;
    me.yaw = 3 * Math.sin(t * 0.7) + t * 0.3;
    const v = 9 + 8 * Math.sin(t * 1.3);
    me.vx = Math.sin(me.yaw) * v;
    me.vz = -Math.cos(me.yaw) * v;
    me.x = (me.x + me.vx / 30) * 0.985;
    me.z = (me.z + me.vz / 30) * 0.985;
    M.step(1 / 30, t);
    for (const p of M) assert.ok(inside(p, me) < 1e-6, 'frame ' + k);
  }
});
test('the outline itself: whoever is put inside is outside afterwards', () => {
  for (let k = 0; k < 4000; k++) {
    const me = { x: 3, z: -7, yaw: dice(k, 1) * 7, size: [0.95, 2.4] },
      p = { off: [(dice(k, 2) - 0.5) * 6, (dice(k, 3) - 0.5) * 6] };
    clear(p, 3, -7, me);
    assert.ok(inside({ x: 3 + p.off[0], z: -7 + p.off[1] }, me) < 1e-9);
  }
});
test('nobody walks through the legs of a player who lies on the ground', () => {
  let least = 9,
    back = 0;
  for (let k = 0; k < 20; k++) {
    const w = town(1, 100 + k, 0),
      M = new Minds(w, 9),
      a = w.rows();
    a.set([0, 0, -14, 0, 0, 0, 14, 1.2, 0.3 + k / 50, 0, 0, 0], 0);
    w.me.lies = true;
    w.me.x = (k - 10) * 0.08;
    run(M, w, 22, () => {
      for (const p of M) {
        // legs reach 1 m to one side of them, whichever way they lie
        least = Math.min(least, Math.hypot(p.x - w.me.x, p.z - w.me.z));
        if (p.z > 4) back = Math.max(back, 1);
      }
    });
  }
  assert.ok(least > 1.05, 'so near: ' + least);
  assert.ok(back, 'they get past');
});
test('people make room for somebody on foot, and go on afterwards', () => {
  let close = 0,
    all = 0;
  for (let k = 0; k < 20; k++) {
    const w = town(1, 100 + k, 0),
      M = new Minds(w, 9),
      a = w.rows();
    a.set([0, 0, -14, 0, 0, 0, 14, 1.2, 0.3 + k / 50, 0, 0, 0], 0); // comes straight at us
    w.t = 0;
    w.me.z = 12;
    w.me.x = (k - 10) * 0.03;
    let least = 9;
    // 26 m apart at 2.6 m/s: they meet after ten seconds
    run(M, w, 14, (t, dt) => {
      w.me.vz = -1.4;
      w.me.z -= 1.4 * dt;
      for (const p of M) least = Math.min(least, Math.hypot(p.x - w.me.x, p.z - w.me.z));
    });
    all++;
    if (least < 0.5) close++;
    assert.ok(least < 1.6, 'they did meet: ' + least);
  }
  assert.ok(close === 0, `${close} of ${all} walked into us`);
});
test('in a dense crowd those next to the player are awake, whoever was awake before them', () => {
  const w = town(260, 5, 0.5),
    M = new Minds(w, 16);
  let far = 0,
    all = 0;
  run(M, w, 40, (t, dt) => {
    w.me.vz = -1.2;
    w.me.z -= 1.2 * dt;
    if (t < 5) return;
    let n = 0;
    w.nearby(w.me, 2, () => n++); // still asleep at arm's length
    far += n;
    for (const p of M) if (p.d < 2) all++;
  });
  assert.ok(M.all.size <= 16);
  assert.ok(far < all * 0.1, `${far} asleep, ${all} awake`);
});
test('a wai is answered, but not by a monk; music gathers a circle, and it breaks up again', () => {
  const w = town(60, 9, 0.5),
    M = new Minds(w, 40);
  run(M, w, 2);
  M.gesture('wai');
  let wais = 0;
  run(M, w, 4, () => {
    for (const p of M)
      if (p.act === 'wai') {
        wais++;
        assert.notEqual(p.who.role, 'monk');
      }
  });
  assert.ok(wais > 5);
  M.gesture('music');
  run(M, w, 30);
  const ring = [...M].filter((p) => p.ring);
  assert.ok(ring.length >= 4, 'listeners: ' + ring.length);
  for (const p of ring) assert.ok(Math.hypot(p.x, p.z) > 1.8 && Math.hypot(p.x, p.z) < 6.5, 'keeps a polite distance');
  M.gesture('music', false);
  run(M, w, 2);
  assert.equal([...M].filter((p) => p.ring).length, 0);
});
test('who has fallen behind catches up, and goes back to sleep where the crowd would draw them', () => {
  const w = town(30, 4, 0),
    M = new Minds(w, 30);
  run(M, w, 1);
  for (const p of M) p.held = 5;
  run(M, w, 6);
  assert.ok([...M].some((p) => p.lag > 3));
  run(M, w, 60);
  assert.ok(
    [...M].every((p) => p.lag < 0.1),
    'made up for',
  );
  w.me.x = 500;
  run(M, w, 3);
  assert.equal(M.all.size, 0);
  assert.equal(w.up.size, 0);
  assert.ok(REACH < 20);
});
test('whoever sits high stays on the seat, whoever stands is on the floor', () => {
  const w = town(40, 7, 1),
    a = w.rows();
  w.height = () => 0;
  for (let i = 0; i < a.length; i += 24) ((a[i + 1] = a[i + 5] = 0.5), (a[i + 10] = (i / 24) % 2 ? 3 : 2));
  const M = new Minds(w, 40);
  run(M, w, 3);
  const all = [...M];
  assert.ok(all.some((p) => p.mode === 3) && all.some((p) => p.mode === 2));
  for (const p of all) assert.equal(p.y, p.mode === 3 ? 0.5 : 0);
});
test('a floor one stands on, half a millimetre above the feet, does not push anybody out of the shop', () => {
  const w = town(30, 7, 1);
  w.push = (x, z, r, y, h, out) => ((out[0] = y < 0.0005 && y + h > -0.3 ? 1 : 0), (out[1] = out[2] = 0), out);
  const M = new Minds(w, 40);
  run(M, w, 3);
  assert.ok([...M].length > 5);
  for (const p of M) assert.ok(Math.hypot(...p.off) < 0.3, `${p.id} was pushed ${p.off}`);
});
test('whoever is talked to stays, however few pictures a second the machine makes', () => {
  // the clock runs on while a step is capped at 0.1 s (js/play): 1, 3 and 8 pictures a second
  // `own`: the rounds go by a clock of their own, a third faster than the capped steps, as that of the traffic does while it catches up
  for (const [fps, own] of [[1], [3], [8], [60], [3, true]]) {
    const w = town(40, 7, 0),
      M = new Minds(w, 40);
    let wall = 0;
    if (own) w.clock = () => w.t;
    run(M, w, 2);
    const p = [...M].sort((a, b) => a.d - b.d)[0];
    p.with = true;
    M.step(1 / 30, (w.t += 1 / 30));
    const [x, z] = [p.x, p.z];
    let far = 0;
    for (let t = 0; t < 90; t += 1 / fps) {
      wall += 1 / fps;
      w.t += own ? 0.133 : 1 / fps;
      M.step(Math.min(0.1, 1 / fps), own ? wall : w.t);
      far = Math.max(far, Math.hypot(p.x - x, p.z - z));
    }
    assert.ok(far < 1.6, `${far.toFixed(1)} m away at ${fps} pictures a second`);
    p.with = false;
    const lag = p.lag;
    run(M, w, 5);
    assert.ok(p.lag < lag, 'and hurries after the round when it is over');
  }
});
test('those awake go round a spot that is to be left alone', () => {
  const w = town(40, 9, 0),
    M = new Minds(w, 40);
  w.me.on = '';
  const spot = [4, 3, 2.3];
  w.skirted = () => spot;
  let inside = 0,
    all = 0,
    would = 0;
  run(M, w, 40, null, () => {
    if (w.t < 4) return;
    for (const p of M) {
      const [x, , z] = w.round(p.a, p.i, -p.lag);
      all++;
      if (Math.hypot(x - spot[0], z - spot[1]) < 1.6) would++;
      if (Math.hypot(p.x - spot[0], p.z - spot[1]) < 1.6) inside++;
    }
  });
  assert.ok(would > 200, 'their rounds lead through it: ' + would);
  assert.ok(inside < would * 0.12, `${inside} of ${would} went through`);
});
test('whoever plays a part is not frightened by the player who comes to meet them: who sits stays in the seat, who stands steps aside', () => {
  const w = town(1, 1, 1),
    M = new Minds(w),
    me = { x: 0, z: 0, vx: 0, vz: 4, on: 'ride', size: [0.9, 2.2] },
    who = (o) => ({ x: 0.4, z: 4, yaw: 0, off: [0, 0], calm: 0, held: 0, who: { role: 'walker' }, did: [], do(a) { this.did.push(a); }, see() {}, ...o }), // prettier-ignore
    way = (p) => (M.aside(p, me, 0.03), M.aside(p, me, 0.03));
  const street = who({}), lek = who({ told: true, seat: 0.36 }), stands = who({ told: true }); // prettier-ignore
  assert.ok(way(street)[2] > 0 && street.did[0] === 'startle');
  assert.deepEqual([...way(lek)], [0, 0, 0]);
  assert.ok(way(stands)[2] > 0);
  assert.deepEqual([lek.did, stands.did], [[], []]);
});
console.log(n, 'groups of checks passed');
