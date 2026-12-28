import { grab } from './data.js';
import * as THREE from 'three';
import * as E from './engine.js';
import { Controls } from './controls.js';
import { CITY } from './city.js';
import { ll, isLonLat, START, GROUND } from './place.js';
import { surveyed } from './extras/ground.js';
import { initMods, updateMods, mods, handmade } from './mods.js';
import * as Tr from './traffic.js';
import { ui } from './ui.js';
import { SPOTS, MORE, spotted } from './spots.js';
import './page.js';
import { Governor } from './govern.js';
import { quality } from './quality.js';
import { sheets, waiting, queue, hold, hooks, making, apart, places, told } from './hooks.js';
import { fell } from './fell.js';
import { stayAwake } from './doze.js';
import { setAvenues } from './lightmap.js';
import './townlight.js';
import { home } from './land/frame.js';
import { LIGHT, WIN } from './shade/common.js';
import * as again from './again.js';
const $ = (q) => document.querySelector(q),
  P = new URLSearchParams(location.search),
  still = P.has('still'),
  cv = $('#c');
// Blocks of the hand-made district whose middle is within so many metres of the eye stand before the first picture
// (phones: fewer, and the others only after it: they would go up while the squares unpack, which is the highest moment of the memory)
let FIRST = 900;
let C;
async function boot() {
  const parts = handmade().catch((e) => (console.error('extras', e.stack || e), [])); // on its way while the engine starts
  const coarse = matchMedia('(pointer:coarse)').matches;
  // each of them holds some three hundred megabytes while it unpacks a square: two at once and a phone throws the page away
  if (coarse) (E.hands(1), (FIRST = 500), (apart.reach = still ? 2600 : FIRST + 20)); // a still has no later
  if (!still) E.wake(coarse ? 1 : LIGHT ? 2 : 4);
  await surveyed;
  if (coarse) {
    // phones and tablets
    sheets.small = true;
    Object.assign(E.Q, {
      slim: true,
      shadow: 1024,
      mirror: false,
      tier: 0,
      trees: 1000,
      near: 1400,
      mid: 3200,
      load: 1700,
      rise: 0.8,
      most: 2000,
      plan: 1500,
      photo: 1024,
      wide: 6000,
      out: Math.min(devicePixelRatio || 1, 2),
    }); // a square is 5 km wide: with these four to six of them are there at a time, further out stands the skyline
  }
  if (P.has('lite')) Object.assign(E.Q, { near: 1100, mid: 2200, load: 1500, trees: 700, shadow: 1024, tier: 1 }); // quick test renders
  if (LIGHT)
    Object.assign(E.Q, {
      shadow: 1024,
      mirror: false,
      tier: 0,
      photo: 1024,
      trees: coarse ? 600 : 900,
      near: coarse ? 900 : 1500,
      mid: coarse ? 2000 : 3800,
      load: coarse ? 600 : 4200,
      wide: coarse ? 4000 : 8000,
      ...(coarse && { rise: 0.3, most: 600, plan: 900, out: Math.min(devicePixelRatio || 1, 1.5) }),
    }); // it has failed here before
  E.Q.keen = still && !P.has('live');
  if (still) stayAwake();
  // river, main roads and skyline: fetched and made while the engine starts, handed over when it runs
  const w = new Worker(new URL('js/static.js' + (still || again.back ? '' : '?after'), document.baseURI), {
    type: 'module',
    name: 'static',
  });
  const early = [];
  w.onmessage = (e) => early.push(e);
  // The squares are the longest wait of all, so they are sent for as soon as there is a list of them. Those where the visit begins, and that
  // is not where the camera stands just now: with the flight or before the place of a link (js/ui.js). Somebody who has to begin anew does so
  // elsewhere. (#room=..., the invitation of a friend, begins with the flight like any visit)
  await E.init(cv, still && !P.has('hq'), () => {
    if (still || again.back) return;
    const spot = [...SPOTS, ...MORE].find((q) => '#' + q[0] === location.hash);
    if (spot) {
      const [, , , x, y, , far, turn, tilt] = spot,
        d = far * (innerWidth < innerHeight ? 1.35 : 1) * Math.cos((tilt * Math.PI) / 180), // as view() of js/ui.js
        dx = Math.sin((turn * Math.PI) / 180) * d,
        dz = Math.cos((turn * Math.PI) / 180) * d;
      E.Q.early = true;
      return void E.fetchAhead(x + dx, dz - y, [-dx, -dz]);
    }
    const [x, y] = CITY.start.flight?.[0] || CITY.start.still?.at || [START[0], START[1]],
      to = CITY.start.flight?.[5]; // the way the flight looks
    E.Q.early = true; // all hands
    E.fetchAhead(x, -y, to && [to[0] - x, y - to[1]], true);
  });
  C = new Controls(E.camera, cv);
  C.there = () => E.stat.want === 0 && E.idle();
  if (P.has('q')) E.Q.scale = +P.get('q');
  if (P.has('out')) E.Q.out = +P.get('out');
  // ?at=x,z or longitude,latitude, then distance, turn and tilt in degrees, height of what is looked at
  const at = (P.get('at') || '').split(',').map(Number);
  if (at.length >= 2) {
    const [x, z] = isLonLat(at[0], at[1]) ? ll(at[0], at[1]) : at;
    C.set({ x, z, d: at[2] || 1500, yaw: ((at[3] || 0) * Math.PI) / 180, pit: ((at[4] ?? 25) * Math.PI) / 180, y: at[5] || 0 });
  } else {
    const { d = 2600, yaw = 0.35, pit = 0.34 } = CITY.start;
    C.set({ x: START[0], z: -START[1], d, yaw, pit });
  }
  if (P.has('h')) E.setHour(+P.get('h'));
  if (P.has('fov')) E.camera.fov = +P.get('fov');
  const size = () => {
    const w = innerWidth,
      h = innerHeight;
    E.resize(w, h);
  };
  size();
  // A phone that is being opened or turned, like a window that is dragged, says so many times over, and each time all the pictures
  // the city is drawn on are made anew: the first and the last are enough, in between the picture is stretched
  let calm = 0,
    turned = 0;
  addEventListener('resize', () => {
    const now = performance.now();
    clearTimeout(calm);
    if (now - turned > 500) size();
    else calm = setTimeout(size, 160);
    turned = now;
    window.B?.gov?.pause(1500);
  });
  // The ground all the way to the horizon: small pictures to begin with, the sharp ones once the city is on show
  const half = E.Q.photo < 2048 ? 2 : 1,
    soil = (s, size, from = 'data/') =>
      Promise.all(
        ['g0', 'g1'].map((g) =>
          E.loadPhoto(`${from}${g}${s}.webp`, null, size).catch((e) => {
            const none = / 404$/.test(e.message || e);
            if (!none || !from.endsWith('half/')) console.warn(g + s, 'left out:', e.message || e);
            return none ? undefined : null; // null: it is there, but could not be had
          }),
        ),
      ),
    // (a phone gets them made at that size where the country's files hold them: tools/half.py)
    sharp = () =>
      half > 1 && CITY.country
        ? soil('', { step: 64, half: 0 }, CITY.country + 'half/').then((g) =>
            g[0] !== undefined && g[1] !== undefined ? g : soil('', { step: 64, half: 1 }),
          )
        : soil('', { step: 64, half: half - 1 }),
    [g0, g1 = g0] = GROUND;
  let laid = false;
  const soiled = (still ? sharp() : soil('s', { step: 16, half: 0 })).then(([a, b]) => {
    E.ground([
      [a, ...g0, 0],
      [b, ...g1, 1],
    ]);
    laid = true;
  });
  if (still) await soiled;
  let got = 0,
    due = 6; // answers; after the last one the worker is let go with the maps it has read
  w.onerror = (e) => console.error('static', e.message);
  w.onmessage = (e) => {
    const D = e.data;
    if (D.err) {
      // without this layer, rather than never
      console.error('static', D.err);
      got++;
      return;
    }
    if (--due === 0) w.terminate();
    if (D.rails) {
      Tr.setRails(D.rails);
      return;
    }
    if (D.lamps) {
      E.lamps(...D.lamps);
      Tr.express.lit(D.lamps[0]);
      return;
    }
    if (D.avenues) {
      setAvenues(D.avenues);
      return;
    }
    if (D.sky || D.major) E.farOwn(D);
    if (D.water) E.water(D.water);
    got++;
  };
  early.splice(0).forEach((e) => w.onmessage(e));
  // a file that not every city has
  const json = (f) =>
    grab('data/' + f)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  if (CITY.temples) json('temples.json').then((D) => D && E.temples(D));
  const landmarks = await parts;
  const LQ = [...landmarks].sort((a, b) => Math.hypot(a.x - C.t.x, a.y + C.t.z) - Math.hypot(b.x - C.t.x, b.y + C.t.z));
  const build = () => {
    if (!home()) return; // the landmarks are Bangkok's
    const l = LQ.shift();
    if (l)
      try {
        l.o = E.landmark(l);
      } catch (e) {
        console.error('landmark', l.name, e.message);
      }
  };
  // Phones let go of them while one is elsewhere in the country, and build them again on return, the nearest first
  hooks.shift.push(() => {
    if (!E.Q.slim) return;
    if (home()) {
      const e = E.camera.position,
        d = (l) => Math.hypot(l.x - e.x, l.y + e.z);
      LQ.sort((a, b) => d(a) - d(b));
    } else for (const l of landmarks) if (l.o) (fell(l.o), (l.o = null), LQ.push(l));
  });
  making.push((x, z, reach) => LQ.filter((l) => Math.hypot(l.x - x, l.y + z) < reach + 600).length);
  Tr.init();
  const about = { E, C, Tr, ll, still };
  if (!still) hold(true);
  await initMods(about, still ? undefined : false);
  json('river.json').then((P) => E.setRiver(P || []));
  window.B = { E, C, Tr, SPOTS, ll, THREE, mods, queue };
  let last = performance.now();
  const tick = (dt) => {
    // On phones what stands further off waits until there is a picture, at the start and wherever a journey ends: most of its shapes would only
    // lie about under the map, and that is the highest moment of the memory
    if (E.Q.slim) apart.reach = E.Q.early || E.Q.landing ? FIRST + 20 : LIGHT ? 1500 : 2600;
    E.recentre();
    updateMods(dt, E.camera.position);
    C.update(dt);
    E.stream(E.camera.position, C.t);
    Tr.update(dt, E.camera.position);
    E.frame(dt, C.t, C.d);
  };
  if (still) {
    document.body.classList.add('clean');
    $('#load').remove();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 4000 && got < 3; i++) await wait(20);
    let q = 0;
    E.recentre();
    while (LQ.length && home()) build();
    for (let i = 0; i < 6000 && q < 3; i++) {
      E.stream(E.camera.position, C.t);
      if (E.stat.want === 0 && E.idle()) q++;
      await wait(10);
    }
    for (let i = 0; i < 3; i++) Tr.update(0.4, E.camera.position);
    C.ground();
    updateMods(0.001, E.camera.position);
    // animals near by find their places and grow their bodies first, or they would be missing in the picture
    for (const t = performance.now(); performance.now() - t < 6000 && mods.animals.pending?.();) {
      E.stream(E.camera.position, C.t);
      updateMods(0.001, E.camera.position);
      await wait(10);
    }
    const n = +(P.get('n') || 10);
    for (let i = 0; i < n; i++) E.frame(i ? 0 : 0.001, C.t, C.d);
    console.log('stat', JSON.stringify(E.stat));
    window.tick = tick;
    window.tickStill = (dt) => {
      C.ground();
      updateMods(dt, E.camera.position);
      E.frame(dt, C.t, C.d);
    };
    document.title = 'ready';
    return;
  }
  // ---- live page ----
  await spotted;
  // sets the opening view before anything is streamed, so that the right part of the city arrives first
  const page = ui(C, still);
  const now0 = () => performance.now();
  let shown = false,
    late = 0, // when the city came on show, until the sharp ground has been sent for
    first = false, // the first picture is being drawn, still behind the loading screen
    t0 = performance.now();
  const pace = E.Q.jobs; // milliseconds of building a frame may carry
  E.Q.jobs = 60; // nothing is drawn yet, so nearly all the time can go into building
  E.Q.early = true; // and the line is kept free for what the first picture needs
  let best = 0,
    high = window.sofar || 0, // how far index.html has brought the bar
    gain = 0, // when the bar last moved
    stood = 0, // when everything the first picture needs was in place
    since = {}; // and each part of it
  const loadBar = $('#loadBar'),
    loadText = $('#loadText'),
    bar = (k, what) => {
      loadBar.style.transform = `scaleX(${k.toFixed(3)})`;
      loadText.textContent = `${what}, ${Math.round(k * 100)}%`;
    };
  // the ladder of settings, best first: sharpness goes before distance, and distance before the river's mirror
  const max = Math.min(devicePixelRatio || 1, 1.5),
    phone = !E.Q.mirror,
    { near, mid, trees, tier, out } = E.Q,
    rung = (scale, far = 1, o) => ({
      scale,
      near: near * far,
      mid: mid * far,
      trees: trees * far,
      mirror: !phone,
      tier,
      out,
      ...o,
    }),
    // Phones have two to three dots of the screen for each of the page's: the best rungs show every one of them, and nobody is sent below what still
    // looks like a photograph. Who cannot do sixty pictures a second there gets an even thirty, sharp (js/govern.js), not sixty in a fog
    dots = Math.min(devicePixelRatio || 1, 3),
    ladder = phone
      ? [
          [2, 1, 3],
          [1.75, 1, 2.75],
          [1.5, 1, 2.5],
          [1.25, 1, 2.25],
          [1, 1, 2],
          [0.9, 0.8, 1.8],
          [0.8, 0.65, 1.6],
          [0.66, 0.5, 1.4],
        ]
          .filter(([s]) => (LIGHT ? s <= 1.5 : s <= Math.max(1, dots)))
          .map(([s, far, o]) => rung(s, far, { out: Math.min(LIGHT ? out : dots, o) }))
      : [1.5, 1.25, 1].filter((k) => k <= Math.max(1, max) + 0.01).map((k) => rung(Math.min(k, max)));
  if (!phone)
    ladder.push(
      rung(0.85),
      rung(0.85, 0.85, { tier: 1 }),
      rung(0.75, 0.8, { tier: 1 }),
      rung(0.66, 0.7, { tier: 1 }),
      rung(0.6, 0.55, { tier: 0, mirror: false }),
      rung(0.5, 0.42, { tier: 0, mirror: false }),
    );
  const settle = (i) => {
    const was = E.Q.scale + E.Q.out / 100;
    Object.assign(E.Q, ladder[i]);
    if (E.Q.scale + E.Q.out / 100 !== was) size();
  };
  const start = LIGHT ? ladder.length - (phone ? 3 : 1) : ladder.findIndex((r) => r.scale <= (WIN && !phone ? 0.85 : 1)),
    gov = new Governor({ rungs: ladder.length, start, apply: settle, ...(phone && { eager: !LIGHT, hold: ladder.length - 2 }) }),
    // what the words of js/quality.js mean here
    upTo = (scale) =>
      Math.max(
        0,
        ladder.findIndex((r) => r.scale <= scale),
      ),
    WORD = { auto: null, high: 0, medium: upTo(phone ? 1.25 : max > 1 ? 1 : 0.85), low: upTo(phone ? 0.8 : 0.66) };
  // the best picture was too much a moment ago: not again unasked
  if (LIGHT && quality.now === 'high') quality.pick('auto');
  gov.fixed = WORD[quality.now];
  gov.level = Math.max(start, gov.fixed ?? 0); // the best only once the city stands: loading needs the room
  settle(gov.level);
  quality.on((v) => gov.fix(WORD[v]));
  gov.kind = (phone ? 'phone' : 'desk') + (LIGHT ? ' light' : ''); // which ladder, for ?bench
  window.B.gov = gov;
  document.addEventListener('visibilitychange', () => gov.pause(1500));
  // What stands beside or behind the eye is not in the first picture: nobody waits for it, and it goes up right after, the nearest first.
  // (The flight looks west along Rama I at first, with six of the nine blocks of Siam at its back: two fifths of the work on the district.)
  const beside = (points, wide) => {
    const e = E.camera.position,
      d = E.camera.getWorldDirection(new THREE.Vector3()),
      half = Math.atan(Math.tan((E.camera.fov * Math.PI) / 360) * Math.max(1, E.camera.aspect)) + 0.2; // and a little, for it moves
    return points.every(([x, y]) => {
      const dx = x - e.x,
        dz = -y - e.z,
        l = Math.hypot(dx, dz);
      return l > wide + 15 && Math.acos((dx * d.x + dz * d.z) / l / (Math.hypot(d.x, d.z) || 1)) > half + Math.asin(wide / l);
    });
  };
  const steep = Math.abs(E.camera.getWorldDirection(new THREE.Vector3()).y) > 0.8; // from high above all of it is in sight
  if (home() && !steep) {
    apart.after = new Set();
    const kits = mods.hero?.hero?.kits || {};
    for (const [name, at] of places) {
      const n = name.replace(/^siam /, ''),
        L = kits[n]?.list;
      // (a phone sees less far, and takes the block one stands in with it: js/hero/index.js says which)
      if (
        E.Q.slim && kits[n]?.at
          ? !mods.hero.hero.first(n)
          : L?.length
            ? beside(
                L.flatMap((b) => b.foot || [b.c]),
                0,
              )
            : beside(at, at.wide ?? 500)
      )
        apart.after.add(name);
    }
  }
  // How much of the district modelled building by building is up, where the city has one and the view is near it.
  // near: only the blocks round the eye count, which are built first
  const raised = (near) => {
    const h = mods.hero?.hero,
      e = E.camera.position;
    if (!home() || !h || h.ready || P.has('nohero') || Math.hypot(e.x - 700, e.z) > 4000) return 1;
    let K = Object.values(h.kits).filter((k) => k.at); // the places outside the district have none
    if (near) {
      const all = K.length;
      K = Object.keys(h.kits)
        .filter((n) => h.kits[n].at && (apart.after ? !apart.after.has('siam ' + n) : !E.Q.slim || h.first(n)))
        .map((n) => h.kits[n]);
      // the others are not begun before the first picture: whoever waited for them would wait for ever
      if (all && !K.length) return 1;
      const by = E.Q.slim ? K : K.filter((k) => Math.hypot(k.at[0] - e.x, k.at[1] + e.z) < FIRST);
      if (by.length) K = by;
    }
    if (near && K.length && K.every((k) => k.stat?.finish !== undefined)) return 1;
    return K.length
      ? Math.min(
          0.99,
          K.reduce(
            (n, k) =>
              n +
              (k.stat?.finish !== undefined
                ? 1
                : k.made
                  ? 0.5 * (1 - k.pending / (k.most = Math.max(k.most || 1, k.pending)))
                  : 0),
            0,
          ) / K.length,
        )
      : 0;
  };
  let ready = 0, // share of the shaders that are compiled
    fine = false; // the few still missing belong to things that can turn up a little later
  // A tab opened in the background gets no frames, and many come from a link opened that way: until the city stands a timer
  // stands in for them, so that it is ready, or nearly, when somebody looks.
  let turn = 0,
    long = false, // the last picture took more than 40 ms
    spent = 0; // milliseconds the loading has really been at work, however long the tab was asleep
  const next = () => {
    const mine = ++turn,
      go = (t) => mine === turn && loop(t);
    if (document.hidden && !shown) setTimeout(() => go(performance.now()), 30);
    // Where one long picture follows upon the other the browser lets everything else wait for them: a timer of 30 ms took four seconds, and with it
    // the files that had come, the answers of the workers and the whole game. So what stands in line has its turn first, then the next picture
    else if (long) setTimeout(() => requestAnimationFrame(go));
    else requestAnimationFrame(go);
  };
  document.addEventListener('visibilitychange', () => !shown && next());
  const loop = (t) => {
    if (gone) return;
    next();
    const raw = t - last,
      dt = Math.max(0, Math.min(0.1, raw / 1000)); // never backwards, or the flight turns itself inside out
    last = t;
    long = raw > 40;
    if (shown && E.Q.jobs > pace && (raised() === 1 || performance.now() - t0 > 240000)) E.Q.jobs = pace;
    if (E.Q.blind) {
      gov.pause(1500); // these say nothing about the pace of the machine
      // (a phone changes places with small pictures, for both of them have to fit for a moment, and is quickly sharp again)
      if (phone && gov.level < start) (gov.go(start), (gov.eager = !LIGHT));
    }
    if (!E.Q.blind && shown && !document.hidden && E.Q.jobs === pace) gov.frame(raw); // before drawing: a new size wipes the canvas
    if (shown) {
      const began = performance.now();
      page.step(dt);
      tick(dt);
      told(performance.now() - began);
      if (late && E.Q.jobs === pace && now0() - late > 4000) ((late = 0), sharp().then(E.reground));
    } else if (first) tick(0);
    else {
      // Nobody sees these frames, so most of each goes into building: three times what the rest of it takes, which on a slow machine is
      // much. The bar still moves a few times a second. (A hidden tab gets one turn a second, and has nobody to keep waiting.)
      const rest = Math.max(0, raw - E.Q.jobs);
      E.Q.jobs = document.hidden ? 400 : Math.round(E.Q.jobs * 0.7 + 0.3 * Math.min(240, Math.max(60, 3 * rest)));
      spent += Math.max(0, Math.min(raw, 1500));
      // Behind the loading screen nothing is drawn until everything stands: the first picture has all the shaders to compile,
      // which can take seconds, and that time goes into building
      updateMods(0, E.camera.position);
      E.stream(E.camera.position, C.t);
      const s = E.prepare();
      ready = s.left ? 1 - s.left / Math.max(s.total, 110) : 1;
      fine = s.fine && ready > 0.9;
    }
    build();
    if (!shown) {
      const drawn = first,
        near = E.stat.first ? 1 - E.stat.want / E.stat.first : 0,
        up = raised(true),
        k = (got / 3) * 0.2 + near * 0.3 + up * 0.3 + ready * 0.2;
      bar((high = Math.max(high, k * 0.95)), 'Building the city'); // never backwards; the rest is the first picture
      const placed =
          got >= 3 &&
          laid &&
          E.stat.files >= Math.min(6, E.stat.first) &&
          (LQ.length < 16 || !home()) &&
          up === 1 &&
          E.dressed() &&
          !mods.streets?.ground?.baking,
        now = spent;
      // a slow machine is given the time it needs for as long as it gets on with the work
      if (k > best + 0.004) ((best = k), (gain = now));
      // the landmarks outside that district are last in the queue: wait a moment for them, or they would be seen half built
      if (placed) stood ||= now;
      // since when each of them has been there, for whoever wants to know what the start waits for (tools/dev/frames/load.cjs)
      const has = { layers: got >= 3, ground: !!laid, squares: E.stat.files >= Math.min(6, E.stat.first), landmarks: LQ.length < 16, district: up === 1, shaders: ready === 1 }; // prettier-ignore
      for (const q in has) if (has[q]) since[q] ??= Math.round(now);
      window.B.load = { spent, stood, ready, since };
      // something that never comes must not keep anybody out: when nothing has moved for a while it is shown without
      const enough = now > 40000 && (now - gain > 12000 || now > 120000);
      if (!first && !document.hidden) {
        first =
          enough ||
          ((ready === 1 || (fine && stood && now - stood > 3000)) &&
            placed &&
            (!waiting(E.camera.position, 2000) || now - stood > 1500));
        // Drawn from the next frame on, which can hold everything up for some seconds: said before, for nothing on the page moves then
        if (first) (bar((high = 0.97), 'Opening the view'), E.rest());
        if (first && !(placed && ready === 1))
          console.warn(
            'shown without waiting any longer:',
            JSON.stringify({ seconds: Math.round(now / 1000), layers: `${got} of 3`, ground: laid, squares: E.stat, landmarks: LQ.length, district: up, dressed: E.dressed(), shaders: ready, queue: queue().left }), // prettier-ignore
          );
      }
      if (drawn) {
        bar(1, 'Opening the view');
        E.Q.jobs = raised() === 1 ? pace : 8; // the rest of the district goes up in view, briskly
        E.Q.early = false;
        apart.first = null;
        setTimeout(() => $('#load video, #load img')?.remove(), 2500);
        shown = true;
        mark(`in-${[10, 20, 40, 80, 160].find((s) => spent < s * 1000) || 'more'}`);
        late = now0();
        page.begin();
        $('#load').classList.add('done');
        gov.pause(2000);
        hold(false);
        apart.after = null;
        initMods(about, true);
        again.watch({ E, C, mods });
        if (P.has('bench'))
          import('./bench.js')
            .then((m) => m.bench(window.B, P.get('bench') === 'fixed'))
            .then((r) => (window.B.bench = r))
            .catch((e) => console.error('bench', e.stack || e));
      }
    }
  };
  next();
}
// When the graphics card gives up, or the system closes the page for want of memory, the city starts again by itself with less to carry
// (LIGHT in shade/common.js). Twice at most, then it is left to the visitor.
let gone = false;
// How far visitors get: the public site keeps a few empty files, and its server counts how often each is asked for. Nothing about who.
let inside = false,
  failed = false;
const mark = (what) => {
  if (what.startsWith('in-')) inside = true;
  if (self.va) fetch(`mark/${what}.txt`, { keepalive: true, cache: 'no-store' }).catch(() => {});
};
if (!still)
  addEventListener('pagehide', () => {
    if (!inside && !gone && !failed)
      mark(!window.B ? 'left-start' : `left-${Math.floor((+/(\d+)%/.exec($('#loadText')?.textContent)?.[1] || 0) / 25) * 25}`);
  });
const note = (k, v) => {
  try {
    if (k === 'city-light') sessionStorage.setItem('city-when', Date.now()); // forgotten ten minutes later, see LIGHT
    if (v === null) sessionStorage.removeItem(k);
    else sessionStorage.setItem(k, v);
  } catch {} // some browsers inside other apps keep nothing
};
if (!still) {
  // how far this run has come: the next one can say where the last one ended
  const t0 = performance.now();
  let last = null;
  try {
    last = sessionStorage.getItem('city-step');
  } catch {}
  if (LIGHT && last)
    $('#loadWhy').textContent = `Last time it ${last}. Starting ${LIGHT > 1 ? 'the lightest' : 'a lighter'} city.`;
  const step = (how = 'was closed') => {
    const { play } = window.B?.mods?.play || {},
      at = $('#load').classList.contains('done')
        ? { foot: 'walking', drive: 'driving', fly: 'flying' }[play?.mode] || 'on the map'
        : 'while loading ' + (/\d+%/.exec($('#loadText').textContent)?.[0] || '');
    note('city-step', `${how} after ${Math.round((performance.now() - t0) / 1000)} s (${at.trim()})`);
  };
  setInterval(() => gone || document.hidden || step(), 2000);
  cv.addEventListener('webglcontextlost', () => gone || step('lost the graphics card'));
  if (LIGHT > 2) {
    // three times is enough: better a page that stands still than one that begins again and again
    gone = true;
    note('city-light', 2);
    $('#loadText').textContent = 'This device cannot hold the city. Tap here to try again, or open it on a computer.';
    $('#load').addEventListener('click', () => location.reload(), { once: true });
  }
  const up = () => note('city-up', document.hidden ? null : '1');
  if (!gone) up();
  document.addEventListener('visibilitychange', () => {
    if (gone) return;
    up();
    document.hidden ? again.note() : (woke = performance.now());
  }); // tabs in the background are closed without it being our fault
  addEventListener('pagehide', () => {
    note('city-up', null);
    if (gone) return;
    note('city-step', null);
    again.forget(); // leaving, not lost
  });
  addEventListener('pageshow', () => !gone && up());
}
let woke = -1e9; // when somebody last came back to the page
cv.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  if (gone) return;
  gone = true;
  again.note();
  $('#load').classList.remove('done');
  const words = $('#loadText'),
    anew = () => location.reload();
  if (document.hidden) {
    // phones take the card away from tabs nobody looks at: nothing is wrong, begin again once the page is back
    words.textContent = 'Starting again';
    document.addEventListener('visibilitychange', anew, { once: true });
    return;
  }
  // or the page only hears of it when it is looked at again
  if (performance.now() - woke < 5000) {
    words.textContent = 'Starting again';
    return void setTimeout(anew, 100);
  }
  note('city-light', Math.min(2, LIGHT + 1));
  mark('lost');
  if (LIGHT < 2) {
    words.textContent = 'Too much for this graphics card. Starting a lighter city';
    setTimeout(anew, 1200);
  } else {
    words.textContent = 'This device cannot hold the city. Tap here to try again, or open it on a computer.';
    $('#load').addEventListener('click', anew, { once: true });
  }
});
if (LIGHT && !gone) window.va?.('pageview', { path: '/lighter' }); // where visitors are counted: how many needed the lighter city
if (!gone)
  boot().catch((e) => {
    console.error(e.stack || e);
    failed = true;
    const card = /webgl/i.test(String(e));
    mark(card ? 'error-card' : 'error-start');
    $('#loadText').textContent = card
      ? 'This browser will not show 3D right now. Close other tabs and tap here to try again, or open the link on a computer.'
      : 'Something failed while loading. Tap here to try again.';
    $('#load').addEventListener('click', () => location.reload(), { once: true });
  });
