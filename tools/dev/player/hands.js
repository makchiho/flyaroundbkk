// For roam.mjs, inside the page: hands and eyes that work sixty times a second of the game. EACH() runs after every frame.
(() => {
  // hands that watch the picture sixty times a second: the same keys and the same mouse, pressed by events
  const down = new Set(),
    key = (c, on) => on !== down.has(c) && (on ? down.add(c) : down.delete(c), document.body.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, bubbles: true }))), // prettier-ignore
    mouse = (X) => document.querySelector('canvas').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: X, movementY: 0 })), // prettier-ignore
    turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let job = null;
  window.HANDS = async (what, a, b, c) => {
    const at = (f) => import(new URL(f, document.baseURI).href);
    window.play ??= (await at('js/play/index.js')).play;
    window.solid ??= await at('js/play/solid.js');
    window.wayOf ??= (await at('js/play/hud/way.js')).way;
    window.toScene ??= (await at('js/land/frame.js')).toScene;
    window.THERE = false;
    if (!what) for (const k of [...down]) key(k, false);
    job = what && { what, a, b, c };
  };
  // the line to follow: the way that is shown, else the lane one is on
  const line = () => {
    const F = wayOf.route?.line;
    if (!F || F.length < 4) return null;
    const { me } = play;
    let best = 1e9, on = 0, u = 0; // prettier-ignore
    const L = [];
    for (let i = 0; i < F.length; i += 2) L.push(toScene(F[i], F[i + 1]));
    for (let i = 0; i + 1 < L.length; i++) {
      const dx = L[i + 1][0] - L[i][0], dz = L[i + 1][1] - L[i][1], // prettier-ignore
        k = Math.max(0, Math.min(1, ((me.x - L[i][0]) * dx + (me.z - L[i][1]) * dz) / (dx * dx + dz * dz || 1))),
        d = Math.hypot(L[i][0] + dx * k - me.x, L[i][1] + dz * k - me.z);
      if (d < best) ((best = d), (on = i), (u = k));
    }
    return (m, left = 0) => {
      for (let i = on, k = u; i + 1 < L.length; i++, k = 0) {
        const dx = L[i + 1][0] - L[i][0], dz = L[i + 1][1] - L[i][1], l = Math.hypot(dx, dz) || 1e-6; // prettier-ignore
        if (m <= l * (1 - k)) return [L[i][0] + dx * (k + m / l) + (dz / l) * left, L[i][1] + dz * (k + m / l) - (dx / l) * left]; // prettier-ignore
        m -= l * (1 - k);
      }
      return L.at(-1);
    };
  };
  // who took a car away or put it there: the names of the functions
  const watchers = () => {
    const C = B.Tr.sim.cars;
    if (C.told) return;
    C.told = true;
    for (const f of ['add', 'delete']) {
      const own = Set.prototype[f];
      C[f] = function (v) {
        const e = B.E.camera.matrixWorld.elements;
        if (Math.hypot(v.x - e[12], v.y + e[14]) < 180 || !(v.x > -1e9)) v.why = new Error().stack.split('\n').slice(2, 5).map((l) => l.trim().split(' ')[1]).join('<'); // prettier-ignore
        return own.call(this, v);
      };
    }
  };
  // what came or went before one's eyes: vehicles of the traffic, parked ones, stands; compared by place, so that one may become the other
  let last = null,
    lens = null;
  const eyes = () => {
    const c = window.B?.E?.camera;
    if (!c || !window.play || !B.Tr?.sim || (play.mode !== 'foot' && play.mode !== 'drive')) return (last = null);
    watchers();
    const e = c.matrixWorld.elements, x = e[12], z = e[14], fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz) || 1, // prettier-ignore
      now = [],
      put = (X, Y, Z, k, from, v) => {
        const dx = X - x, dz = Z - z, d = Math.hypot(dx, dz); // prettier-ignore
        if (d < 170) now.push({ v, X, Y, Z, k, d, from, seen: d < 6 || (dx * fx + dz * fz) / l > d * Math.cos((c.fov * c.aspect * 0.5 * Math.PI) / 180) }); // prettier-ignore
      };
    for (const v of B.Tr.sim.cars) if (v.rx !== undefined) put((v.x + v.rx) / 2, v.h, -(v.y + v.ry) / 2, v.k, 'traffic' + ['fade', 'quit', 'thin'].map((n) => (v[n] > 0 ? ` ${n} ${v[n].toFixed(2)}` : '')).join(''), v); // prettier-ignore
    for (const list of B.Tr.parked.values())
      if (list[0] && Math.abs(list[0].x - x) < 1900 && Math.abs(list[0].z - z) < 1900) for (const v of list) put(v.x, v.y || 0, v.z, v.k, 'parked', v); // prettier-ignore
    for (const s of play.vehicles?.stands || []) put(s.x, s.y, s.z, s.k, 'stand', s);
    const jumped = lens && Math.hypot(lens[0] - x, lens[1] - z) > 8,
      tell = (what, q) => {
        const clear = window.solid ? solid.ray(x, e[13], z, q.X, q.Y + 1.2, q.Z) > 0.97 : '?';
        const p = what === 'GONE' && now.find((o) => o.v === q.v),
          more = p ? `, it jumped to ${p.X.toFixed(0)},${p.Z.toFixed(0)}` : what === 'GONE' && B.Tr.sim.cars.has(q.v) ? ', still in the traffic' : ''; // prettier-ignore
        if (clear) (window.SEEN ??= []).push(`${((window.FRAME || 0) / 60).toFixed(2)}s ${what} ${q.k} (${q.from}) ${q.d.toFixed(0)} m off at ${q.X.toFixed(0)},${q.Z.toFixed(0)}${more} ${q.v?.why ?? ''}`); // prettier-ignore
      };
    if (last && !jumped) {
      const has = (L, q) => L.some((o) => Math.abs(o.X - q.X) < 3.5 && Math.abs(o.Z - q.Z) < 3.5);
      for (const q of last) if (q.seen && q.d < 150 && !has(now, q)) tell('GONE', q);
      for (const q of now) if (q.seen && q.d < 150 && !has(last, q)) tell('CAME', q);
    }
    last = now;
    lens = [x, z];
  };
  window.EACH = () => {
    window.FRAME = (window.FRAME || 0) + 1;
    eyes();
    if (!job) return;
    const { me } = play;
    if (job.what === 'to') {
      const dx = job.a - me.x,
        dz = job.b - me.z,
        off = turn(Math.atan2(dx, -dz) - play.view.yaw);
      if (Math.hypot(dx, dz) < (job.c || 1)) return ((window.THERE = true), window.HANDS(null));
      if (Math.abs(off) > 0.03) mouse(Math.max(-60, Math.min(60, off * 200)));
      key('KeyW', Math.abs(off) < 0.6);
    } else if (job.what === 'pilot') {
      // a = seconds, b = km/h it would like, c = metres left of the middle of the way
      const at = play.ride && line();
      if (!at) return void window.HANDS(null);
      // the lane with the most room before it, and no change of mind without a reason
      if (!((job.n = (job.n || 0) + 1) % 12) && job.c === undefined) {
        const dx = Math.sin(me.yaw), dz = -Math.cos(me.yaw), // prettier-ignore
          room = (c) => {
            let r = 90;
            for (const o of [...B.Tr.sim.cars, ...play.vehicles.stands]) {
              const car = o.rx !== undefined,
                x = (car ? (o.x + o.rx) / 2 : o.x) - me.x, z = (car ? -(o.y + o.ry) / 2 : o.z) - me.z, // prettier-ignore
                u = x * dx + z * dz;
              if (u < 3 || u > r || o.driven) continue;
              const q = at(u, c);
              if (Math.hypot(q[0] - me.x - x, q[1] - me.z - z) < 2.3) r = u + Math.max(0, (car ? o.v : 0) * 2);
            }
            return r;
          };
        let best = room((job.lane ??= 2)) + 12;
        for (const c of [3.4, 0, -3.4]) if (room(c) > best) ((best = room(c)), (job.lane = c));
      }
      const v = play.ride.speed,
        aim = at(5 + Math.abs(v) * 0.75, job.c ?? job.lane ?? 2),
        far = at(16 + Math.abs(v) * 1.8, job.c ?? job.lane ?? 2),
        off = turn(Math.atan2(aim[0] - me.x, me.z - aim[1]) - me.yaw),
        bend = Math.abs(turn(Math.atan2(far[0] - aim[0], aim[1] - far[1]) - me.yaw)),
        want = Math.min(job.b || 70, bend > 0.9 ? 28 : bend > 0.5 ? 42 : bend > 0.25 ? 70 : 400) / 3.6;
      const s = off * 2.4 - (play.ride.steer || 0) * 0.8;
      // against something: back a little, the wheel the other way, as anybody would
      job.slow = Math.abs(v) < 0.8 ? (job.slow || 0) + 1 : 0;
      if (job.slow > 70 && !(job.rear > 0)) ((job.rear = 80), (window.STUCK = (window.STUCK || 0) + 1));
      if (job.rear > 0) job.rear--;
      const R = job.rear > 0;
      key('KeyD', R ? s < -0.12 : s > 0.12);
      key('KeyA', R ? s > 0.12 : s < -0.12);
      key('KeyW', !R && v < want);
      key('KeyS', R || v > want + 3);
      if (Math.hypot(at(1e9)[0] - me.x, at(1e9)[1] - me.z) < 15) window.THERE = true;
    }
  };
})();
