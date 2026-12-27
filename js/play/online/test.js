// Two players side by side who see each other, on bare land: js/play/online/test.html?online=8791 with server/dev.sh running. Each half is a page
// of its own with the real index.js, moved by a few lines instead of keys. ?half=a is one of them alone.
//   await both(async (p, i) => {...})   runs in each half; p.go({ mode, E, N, yaw, v, turn, id }), p.camera({...}), p.online, p.see()
const P = new URLSearchParams(location.search),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (!P.has('half')) {
  document.body.className = 'two';
  const halves = ['a', 'b'].map((h) => {
    const f = document.createElement('iframe');
    f.src = `js/play/online/test.html?half=${h}&${P}`;
    document.body.append(f);
    return f;
  });
  // others wait for the machine that draws this: no picture after four minutes, and the end after five at the latest,
  // unless the page is kept open (tools/dev/online/bench.cjs)
  const over = new Promise((_, no) => P.has('bench') || setTimeout(() => no(new Error('too slow')), 285e3 - performance.now()));
  over.catch(() => {});
  window.both = (f) => Promise.race([over, Promise.all(halves.map((h, i) => f(h.contentWindow, i)))]);
  while (halves.some((h) => h.contentDocument?.title !== 'ready')) await wait(200);
  document.title = 'ready';
} else {
  const box = document.createElement('div'),
    canvas = document.createElement('canvas');
  box.id = 'names';
  document.body.append(canvas, box);
  // the frames of one tab share what is remembered; two players must not
  for (const k of ['sessionStorage', 'localStorage']) {
    const m = new Map();
    Object.defineProperty(window, k, {
      value: { getItem: (i) => m.get(i) ?? null, setItem: (i, v) => m.set(i, v), removeItem: (i) => m.delete(i) },
    });
  }
  const E = await import('../../engine.js'),
    THREE = await import('three'),
    { land } = await import('../../land/index.js'),
    { O, geo, frameOf } = await import('../../land/frame.js'),
    { play } = await import('../index.js'),
    Tr = await import('../../traffic.js'),
    people = await import('../../mod/people.js'),
    online = await import('./index.js'),
    { place } = await import('./others.js'),
    { runJobs } = await import('../../hooks.js'),
    { SPECS } = await import('../vehicles-specs.js'),
    hero = await import('../hero/index.js');
  Object.assign(E.Q, {
    near: 1700,
    load: 100,
    trees: 200,
    shadow: 512,
    tier: 0,
    mirror: true,
    keen: true,
  });
  await E.init(canvas, true);
  const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  open.depthTexture.compareFunction = THREE.LessEqualCompare;
  E.renderer.setRenderTarget(open);
  E.renderer.clear();
  E.G.tCover.value = open.depthTexture;
  E.resize(innerWidth, innerHeight);
  E.setHour(+(P.get('h') || 9.5));
  const [E0, N0] = geo(...(P.get('at') || '102.05,14.95').split(',').map(Number)),
    focus = new THREE.Vector3(),
    S = { mode: 'foot', E: E0, N: N0, yaw: 0, v: 0, turn: 0, id: 'tuktuk', y: 0 },
    cam = { back: 6, up: 2.2, yaw: 0, look: 1.2 },
    C = { t: focus, d: 10 },
    [ox, oz] = frameOf(E0, N0);
  O.x = ox;
  O.z = oz;
  let rail = null, // js/th/transit/, once train() has been asked for
    garage = null,
    mine = null;
  const M = new THREE.Matrix4(),
    LOOK = { variant: 0, tone: 2, seed: 0.4 };
  play.mode_('foot', { start() {} });
  play.mode_('drive', { start() {} });
  Tr.init();
  await hero.init();
  play.hero = hero;
  hero.look(hero.random(P.get('half') === 'a' ? 11 : 24));
  await people.init({ E, C, Tr });
  await online.init({ E, C, Tr, mods: { people }, play });
  online.online.meet();
  const floor = (x, z) => Math.max(land.at(x, z), land.water(x, z) ?? -1e9);
  function move(dt) {
    const { me } = play;
    if (play.mode === 'guest' || play.mode === 'aboard') return play.step(dt);
    S.yaw += S.turn * dt;
    S.E += Math.sin(S.yaw) * S.v * dt;
    S.N += Math.cos(S.yaw) * S.v * dt;
    me.x = S.E - O.x;
    me.z = -S.N - O.z;
    me.y = floor(me.x, me.z) + (S.mode === 'drive' ? 0.04 : 0);
    Object.assign(me, { yaw: S.yaw, vx: Math.sin(S.yaw) * S.v, vz: -Math.cos(S.yaw) * S.v, vy: 0 });
    play.mode = S.mode;
    if (S.mode === 'drive') {
      place(M, me.x, me.y, me.z, S.yaw, 0, 0);
      play.ride = { id: S.id, matrix: M, speed: S.v, colour: S.colour ?? [0.5, 0.5, 0.5], look: [0, 0], seats: SPECS[S.id].seats, seat: SPECS[S.id].seats[0], stand: { look: { ...LOOK, colour: S.colour } } }; // prettier-ignore
      if (garage && mine?.id !== S.id) ((mine = garage.make(S.id, { ...LOOK, colour: S.colour })), (mine.id = S.id));
      mine?.pose?.({ matrix: M.elements, wheels: [], flags: 0, wipe: -1 });
    } else play.ride = null;
  }
  // names and bubbles; in the game js/play/hud/folks.js does that
  function names() {
    box.replaceChildren();
    const v = new THREE.Vector3();
    for (const p of online.online.near) {
      v.set(p.E - O.x, p.y + 2.1, -p.N - O.z).project(E.camera);
      if (v.z > 1 || Math.abs(v.x) > 1.1) continue;
      const s = document.createElement('span');
      s.textContent = p.say ? p.say.en : p.name.en;
      s.className = p.say ? 'say' : '';
      s.style.left = (v.x * 50 + 50) + '%'; // prettier-ignore
      s.style.top = 50 - v.y * 50 + '%';
      box.append(s);
    }
  }
  const step = (dt, draw = true) => {
    move(dt);
    // the camera first, as in the game: what is built in full depends on how far away it is
    const { me } = play,
      a = (play.mode === 'guest' || play.mode === 'aboard' ? me.yaw : S.yaw) + cam.yaw;
    focus.set(me.x, me.y + cam.look, me.z);
    E.camera.position.set(me.x - Math.sin(a) * cam.back, me.y + cam.up, me.z + Math.cos(a) * cam.back);
    if (play.mode !== 'aboard')
      E.camera.position.y = Math.max(E.camera.position.y, floor(E.camera.position.x, E.camera.position.z) + 0.5);
    E.camera.lookAt(focus);
    E.camera.fov = cam.fov ?? 50;
    online.update(dt);
    if (play.mode === 'drive') hero.sit(play.ride, dt, 0, play.online?.doing);
    else if (play.mode === 'foot') {
      hero.place(me.x, me.y, me.z, me.yaw);
      hero.pose({ mode: 'foot', vx: me.vx, vy: 0, vz: me.vz, ...play.online?.doing }, dt);
    }
    people.update(dt, E.camera.position); // every time, or the crowd keeps whoever it was given the times before
    rail?.i.update(dt, E.camera.position); // drawn or not: it says what time it is for the trains
    if (!draw) return runJobs(4);
    E.stream(E.camera.position, focus);
    runJobs(20);
    if (draw === 'load') return; // a picture takes seconds here: none before everything has come
    Tr.update(dt, E.camera.position);
    E.frame(dt, focus, cam.back);
    names();
  };
  // no picture is drawn on its own here: the machine that draws these is slow, and the players have to move on time all the same
  let last = performance.now();
  setInterval(() => {
    const t = performance.now();
    step(Math.min(0.1, (t - last) / 1000), false);
    last = t;
  }, 33);
  Object.assign(window, {
    go: (o) => (Object.assign(S, o), wait(0)),
    camera: (o) => Object.assign(cam, o),
    online: online.online,
    play,
    S,
    E0,
    N0,
    // both into the same train, the nearest that runs. at: where one stands in the carriage; seat: true for one by the window; same: the key of a train
    // that somebody has found already (both look at a different moment and would find another one)
    async train(at, seat, same) {
      if (!rail) {
        const get = (n) => import(`../../th/transit/${n}.js`),
          i = await get('index');
        await i.init();
        rail = { i, r: await get('ride') };
        while (!play.transit || i.transit.boats === undefined) await wait(100);
      }
      const { transit } = rail.i,
        found = () => {
          let best = null;
          const p = [0, 0, 0, 0, 0];
          for (const l of transit.lines)
            if (!l.city && l.course)
              l.each(transit.time(), 0, l.len, (no, way, _, s, v) => {
                l.course.at(s, p);
                const far = Math.hypot(p[0] - E0, p[1] - N0);
                const key = [l.id, no, way].join('/');
                if (
                  same ? key === same : l.kindOf(no) === 'ordinary' && Math.abs(v) > 3 && far < 60000 && (!best || far < best.far)
                )
                  best = { far, l, no, way, key };
              });
          return best;
        };
      let q = null;
      for (let k = 0; k < 400 && !q; k++) {
        rail.i.update(0, E.camera.position); // reads the lines round about
        await wait(50);
        q = found();
      }
      if (!q) throw new Error('no train');
      const trip = rail.r.train(q.l, q.no, q.way),
        part = trip.parts.findIndex((c) => /^third/.test(c.name));
      rail.r.aboard(trip, { part, x: at[0], z: at[1], seat });
      S.mode = 'aboard';
      return q.key;
    },
    garage: async () => (garage = await import('../garage/index.js')),
    async see(n = 3) {
      const late = () => !P.has('bench') && parent.performance.now() > 240e3,
        t = performance.now();
      for (let i = 0, q = 0; i < 900 && q < 4 && !late(); i++) {
        step(0, 'load');
        await wait(15);
        q = E.idle() && (!rail || rail.i.settled()) ? q + 1 : 0;
      }
      const loaded = performance.now() - t;
      for (let i = 0; i < (late() ? 1 : n); i++) {
        step(i ? 0.001 : 0.016);
        await wait(0);
      }
      console.log('loaded', Math.round(loaded), 'ms, drawn', Math.round(performance.now() - t - loaded), 'ms');
    },
  });
  document.title = 'ready';
}
