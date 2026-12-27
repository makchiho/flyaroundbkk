// The city as a stage for live.cjs: begin(lon, lat, yaw), await go(seconds, { gas: 1, ... }), await draw(frames). Loaded into the page with
//   (0, eval)(await (await fetch('tools/dev/drive/stage.js')).text()); return await begin(100.529, 13.7275)
window.begin = async (lon, lat, yaw = 0) => {
  const m = await import(new URL('js/play/index.js', document.baseURI).href),
    { updateMods } = await import(new URL('js/mods.js', document.baseURI).href),
    { runJobs, runPlain } = await import(new URL('js/hooks.js', document.baseURI).href),
    { play, walk, solid, camera } = m,
    { E, C, Tr } = B,
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  window.hand = {};
  Object.assign(window, { m, play, walk, solid, camera, E, C, Tr });
  play.read = () =>
    Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false, view: false, reset: false, steer: undefined, gas: undefined, back: undefined, kind: 'keys' }, hand); // prettier-ignore
  window.spent = { mods: 0, game: 0, stream: 0, traffic: 0, n: 0 };
  window.tick = (dt) => {
    runJobs(4, E.camera.position);
    const t0 = performance.now();
    updateMods(dt, E.camera.position);
    const t1 = performance.now();
    C.update(dt);
    const t2 = performance.now();
    E.stream(E.camera.position, C.t);
    const t3 = performance.now();
    Tr.update(dt, E.camera.position);
    E.camera.updateMatrixWorld();
    spent.mods += t1 - t0;
    spent.game += t2 - t1;
    spent.stream += t3 - t2;
    spent.traffic += performance.now() - t3;
    spent.n++;
  };
  window.settle = async (most = 60) => {
    for (let k = 0; k < most; k++) {
      updateMods(0, E.camera.position);
      E.stream(E.camera.position, C.t);
      runPlain();
      await wait(10);
      if (k > 4 && !E.stat.want && E.idle()) break;
    }
  };
  window.state = () => {
    const f = (v) => +v.toFixed(2),
      r = play.ride;
    return { mode: play.mode, body: walk.body.mode, at: [play.me.x, play.me.y, play.me.z].map(f), yaw: Math.round(play.me.yaw * 57.3), ride: r && [r.id, f(r.kmh), r.gear, f(r.revs), f(r.steer)], offer: play.offer?.id, arm: f(camera.view.back), calls: E.stat.calls, tris: E.stat.tris }; // prettier-ignore
  };
  // so many seconds of the game with these keys; `each` is called at every step
  window.go = async (seconds, keys = {}, each) => {
    Object.assign(hand, keys);
    for (let k = 0; k < Math.round(seconds * 30); k++) {
      each?.(k);
      tick(1 / 30);
      for (const o of ['use', 'view', 'reset', 'lights', 'jump']) delete hand[o];
      if (k % 10 === 9) await wait(0);
    }
    for (const o in hand) delete hand[o];
    return state();
  };
  window.draw = async (n = 6) => {
    await settle();
    for (let k = 0; k < n; k++) {
      updateMods(k ? 0 : 0.0001, E.camera.position);
      E.frame(k < 2 ? 0.016 : 0, C.t, C.d);
    }
    return state();
  };
  const [x, z] = B.ll(lon, lat); // metres of the frame the page has opened in
  play.enter('foot', { x, z, yaw: (yaw * Math.PI) / 180 });
  for (let k = 0; k < 60; k++) {
    await settle(20);
    for (let q = 0; q < 3; q++) tick(1 / 30);
    if (!E.stat.want && E.idle() && walk.body.time > 0) break;
  }
  return state();
};

// Somebody who can drive: follows the lanes for so many seconds and writes down whatever does not go well. Traffic is met as it comes.
window.pilot = async (seconds, kmh = 45, o = {}) => {
  // o.route: a line of the route planner, country metres east and north: at every junction the way that keeps to it
  const { toCountry } = await import(new URL('js/land/frame.js', document.baseURI).href),
    R = o.route;
  let ri = o.ri || 0; // where on it a ride goes on
  const beside = (E, N, from, reach) => {
    let best = [1e9, from];
    for (let i = from, l = 0; i + 3 < R.length && l < reach; i += 2) {
      const dx = R[i + 2] - R[i],
        dy = R[i + 3] - R[i + 1],
        L = hypot(dx, dy) || 1e-3,
        t = max(0, min(1, ((E - R[i]) * dx + (N - R[i + 1]) * dy) / L / L)),
        d = hypot(R[i] + dx * t - E, R[i + 1] + dy * t - N);
      if (d < best[0]) best = [d, i];
      l += L;
    }
    return best;
  };
  const net = await import(new URL('js/traffic/net.js', document.baseURI).href),
    { state_ } = await import(new URL('js/play/drive.js', document.baseURI).href),
    { hypot, atan2, min, max, PI } = Math,
    wrap = (q) => q - 2 * PI * Math.round(q / 2 / PI),
    want = kmh / 3.6,
    log = [],
    bike = !!play.ride?.S.two,
    P = (w, p) => {
      const l = w.lanes.filter((l) => !l.moto || bike),
        k = l.find((q) => !q.moto) || l[l.length >> 1];
      return net.at(w, max(0.1, min(w.len - 0.1, p)), k ? k.o : 0, [0, 0, 0, 0]);
    },
    fits = (w) => w.lanes.some((l) => !l.moto || bike) && (w.e.c === undefined || w.e.c < (o.cls ?? 4.5)),
    find = () => {
      let best = 1e9,
        out = null;
      for (const l of net.edges.values())
        for (const e of l)
          for (const w of e.ways) {
            if (!fits(w) || w.len < 12) continue;
            for (let s = 1; s < w.len; s += 3) {
              const q = P(w, s),
                n = P(w, s + 1.5),
                d = hypot(q[0] - play.me.x, q[1] + play.me.z) + 6 * Math.abs(wrap(atan2(n[0] - q[0], n[1] - q[1]) - play.me.yaw)) + 4 * Math.abs(q[2] - play.me.y); // prettier-ignore
              // with a route only a lane that keeps to it, not the next side street
              if (d < best) {
                let far = 0;
                if (o.route)
                  for (const u of [0, 25, 60]) {
                    const t = P(w, min(w.len - 0.2, s + u)),
                      c = toCountry(t[0], -t[1]);
                    far += beside(c[0], c[1], max(0, ri - 6), 3000)[0];
                  }
                if (d + far < best) ((best = d + far), (out = [w, s]));
              }
            }
          }
      return out;
    };
  let at = find(),
    next = null,
    stuck = 0,
    metres = 0,
    top = 0,
    off = 0,
    n = 0,
    air = 0,
    swerve = 0,
    slid = 0;
  if (!at) return 'no lane';
  const along = (l) => {
    const a = toCountry(play.me.x, play.me.z);
    ri = beside(a[0], a[1], max(0, ri - 4), 6000)[1];
    const far = (q) => {
      let sum = 0;
      for (const d of [8, 25, 60, 140, 300]) {
        const s = P(q, min(q.len - 0.5, d)),
          c = toCountry(s[0], -s[1]);
        sum += beside(c[0], c[1], ri, 6000)[0];
      }
      return sum;
    };
    return l.map((q) => [far(q), q]).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  };
  const pick = (w) => {
      if (R) return along((w.to.out || []).filter((q) => q.e !== w.e && fits(q)));
      const l = (w.to.out || []).filter((q) => q.e !== w.e && fits(q)),
        big = l.sort((a, b) => (a.e.c ?? 9) - (b.e.c ?? 9));
      return big[Math.floor((o.turns ?? 0.3) * Math.random() * big.length * 2) % (big.length || 1)] || null;
    },
    bump = (p) => p > 0.1 && log.push(['bump', +p.toFixed(2), Math.round(play.me.x), Math.round(play.me.z)].join(' ')),
    tell = play.on('bump', bump);
  next = pick(at[0]);
  for (let k = 0; k < seconds * 30 && play.mode === 'drive'; k++) {
    const { me } = play,
      r = state_().rig,
      v = r.speed;
    let best = 1e9,
      [w, p] = at,
      bp = p;
    for (let s = max(0, p - 3); s < min(w.len, p + 10); s += 0.5) {
      const a = P(w, s),
        d = hypot(a[0] - me.x, a[1] + me.z);
      if (d < best) ((best = d), (bp = s));
    }
    at[1] = p = bp;
    if (p > w.len - 6 && next) ((at = [next, 0]), (next = pick(next)), ([w, p] = at));
    else if (p > w.len - 8 && !next) {
      at = find();
      next = pick(at[0]);
      [w, p] = at;
    }
    const see = (d) => (p + d < w.len || !next ? P(w, p + d) : P(next, p + d - w.len)),
      ahead = 5 + max(0, v) * 0.55,
      a = see(ahead),
      far = see(ahead * 2.2),
      e0 = atan2(a[0] - me.x, a[1] + me.z),
      bend = Math.abs(wrap(atan2(far[0] - me.x, far[1] + me.z) - me.yaw));
    // with a route as fast as people drive on such a road
    const most = R ? min(want, [115, 95, 80, 60, 50, 32, 20, 16][min(7, Math.floor(w.e.c ?? 5))] / 3.6) : want;
    let vt = most / (1 + bend * 3.2);
    // whoever is in front
    const c = Math.sin(me.yaw),
      s = -Math.cos(me.yaw);
    let past = 0; // to the right: room given to what stands at the side
    for (const b of play.vehicles.solids(me.x, me.z, 40)) {
      if (b.id === state_().stand) continue;
      if (b.y1 < me.y - 1 || b.y0 > me.y + 3) continue; // on the street below, or on the road above
      if (b.ride?.from === 'parked' || b.ride?.from === 'stand') {
        // how it lies to the way ahead, not to the nose
        const A = P(w, min(w.len, p + max(0, hypot(b.x - me.x, b.z - me.z)))),
          Q = P(w, max(0, min(w.len, p + max(0, hypot(b.x - me.x, b.z - me.z))) - 1)),
          l = hypot(A[0] - Q[0], A[1] - Q[1]) || 1,
          side = ((b.x - A[0]) * (A[1] - Q[1]) - (-b.z - A[1]) * (A[0] - Q[0])) / l,
          front = (b.x - me.x) * c + (b.z - me.z) * s,
          room = b.hw + (bike ? 0.4 : 0.95) + 0.35 - Math.abs(side);
        if (front > -b.hl - 1 && front < b.hl + max(9, v * 1.8) && room > 0)
          past = Math.abs(past) > room ? past : -Math.sign(side) * room;
        if (room < 0.9) continue;
      }
      const u = (b.x - me.x) * c + (b.z - me.z) * s,
        q = Math.abs(-(b.x - me.x) * s + (b.z - me.z) * c);
      if (u > 1 && q < b.hw + (bike ? 0.5 : 1)) vt = min(vt, max(0, (u - b.hl - (bike ? 1 : 2.6) - 0.7) * 0.6));
    }
    swerve += (past - swerve) * 0.08;
    const e = wrap(atan2(a[0] + Math.cos(e0) * swerve - me.x, a[1] - Math.sin(e0) * swerve + me.z) - me.yaw);
    Object.assign(hand, { steer: max(-1, min(1, e * 2.2)), gas: v < vt ? min(1, (vt - v) * 0.6 + 0.15) : 0, back: v > vt + 1 ? min(1, (v - vt) * 0.25) : 0 }); // prettier-ignore
    tick(1 / 30);
    o.each?.(k, r);
    if (k % 10 === 9) await new Promise((q) => setTimeout(q, k % 60 === 59 ? 12 : 0));
    metres += Math.abs(v) / 30;
    top = max(top, v);
    off = max(off, best);
    n++;
    air += r.air > 0.1 ? 1 / 30 : 0;
    slid += r.slip > 1 ? 1 / 30 : 0;
    stuck = Math.abs(v) < 0.4 ? stuck + 1 : 0;
    if (stuck > 300) {
      log.push(['stuck', Math.round(me.x), Math.round(me.z), vt < 0.5 ? 'behind somebody' : 'against something'].join(' '));
      hand.reset = true;
      tick(1 / 30);
      delete hand.reset;
      stuck = 0;
      at = find();
      next = pick(at[0]);
    }
  }
  for (const q in hand) delete hand[q];
  typeof tell === 'function' && tell();
  return { ...state(), ...(R && { route: [ri, R.length] }), metres: Math.round(metres), top: Math.round(top * 3.6), off: +off.toFixed(1), air: +air.toFixed(1), slid: +slid.toFixed(1), log }; // prettier-ignore
};

// A new vehicle on the nearest lane of a street of at least this class, and you in it
window.onLane = async (id, cls = 2.5, look) => {
  const net = await import(new URL('js/traffic/net.js', document.baseURI).href);
  let best = 1e9,
    q = null;
  for (const l of net.edges.values())
    for (const e of l)
      for (const w of e.ways) {
        const k = w.lanes.find((l) => !l.moto);
        if (!k || e.c > cls || w.len < 30) continue;
        for (let s = 5; s < w.len - 10; s += 5) {
          const a = net.at(w, s, k.o, [0, 0, 0, 0]),
            b = net.at(w, s + 1, k.o, [0, 0, 0, 0]),
            d = Math.hypot(a[0] - play.me.x, a[1] + play.me.z);
          if (d < best)
            ((best = d), (q = { x: a[0], z: -a[1], y: a[2] + 0.05, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), c: e.c, w: e.w }));
        }
      }
  if (!q) return 'no lane';
  for (const s of [...play.vehicles.stands]) if (!s.driven) play.vehicles.stands.splice(play.vehicles.stands.indexOf(s), 1); // what earlier rides left on the road
  play.enter('drive', { ride: id, x: q.x, z: q.z, y: q.y, yaw: q.yaw, look, again: true });
  await go(0.6);
  return [q.c, q.w, Math.round(best)];
};

// Out of a small soi that the traffic does not know: along its middle, the way the nose points, until a lane is near
window.crawl = async (seconds = 40, kmh = 14) => {
  const net = await import(new URL('js/traffic/net.js', document.baseURI).href),
    { state_ } = await import(new URL('js/play/drive.js', document.baseURI).href),
    lane = () => {
      for (const l of net.edges.values())
        for (const e of l)
          for (const w of e.ways)
            for (let s = 0; s < w.len; s += 4) {
              const q = net.at(w, s, 0, [0, 0, 0, 0]);
              if (Math.hypot(q[0] - play.me.x, q[1] + play.me.z) < 5) return true;
            }
      return false;
    },
    log = [];
  let stuck = 0,
    back = 0;
  for (let k = 0; k < seconds * 30; k++) {
    if (k % 30 === 0 && lane()) return { ...state(), after: k / 30, log };
    const { me } = play,
      v = state_().rig.speed,
      fx = Math.sin(me.yaw),
      fz = -Math.cos(me.yaw),
      q = solid.street(me.x + fx * 5, me.z + fz * 5, 12);
    if (!q) return 'no street ' + JSON.stringify(state());
    const e = Math.atan2(q.x - me.x, -(q.z - me.z)) - me.yaw,
      turn = Math.max(-1, Math.min(1, (e - 2 * Math.PI * Math.round(e / 2 / Math.PI)) * 2));
    if (back > 0) Object.assign(hand, { gas: 0, back: 0.6, steer: -turn });
    else Object.assign(hand, { gas: v < kmh / 3.6 ? 0.45 : 0, back: 0, steer: turn });
    back--;
    stuck = Math.abs(v) < 0.3 && back < 0 ? stuck + 1 : 0;
    if (stuck > 45) (log.push(['stuck', Math.round(me.x), Math.round(me.z)].join(' ')), (back = 40), (stuck = 0));
    tick(1 / 30);
    if (k % 10 === 9) await new Promise((r) => setTimeout(r, 0));
  }
  for (const o in hand) delete hand[o];
  return { ...state(), log };
};
