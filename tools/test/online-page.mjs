// The page's side of the other players without a page: the real js/play/online/index.js with the real play object, a body and a crowd that only
// take notes, and a few lines in the place of keys. For tools/test/online-words.mjs and server/pages.mjs; one in each process or worker.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
const root = new URL('../../', import.meta.url).href;
registerHooks({
  resolve: (s, c, next) => (s === 'three' ? next(root + 'lib/three.module.min.js', c) : next(s, c)),
});
/** Socket: what stands in for the browser's WebSocket. met: the button "Play together" has been pressed; hash: the link; kept: what the device
 *  remembers. -> { S, go, play, online, hints, heard, texts, ... } */
export async function page(Socket, { met = true, hash = '', kept = {} } = {}) {
  const box = () => ((m) => ({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }))(new Map()), // prettier-ignore
    ears = {},
    on = (e, f) => (ears[e] ??= []).push(f),
    set = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  set('location', {
    search: '?online=' + (process.env.PORT || 8791),
    hostname: 'localhost',
    origin: 'http://localhost:8800',
    pathname: '/',
    hash,
  });
  set('document', { hidden: false, baseURI: 'http://localhost:8800/', addEventListener: on, createElement: () => ({ style: {}, getContext: () => null }), querySelector: () => null, body: {} }); // prettier-ignore
  set('window', globalThis);
  set('matchMedia', () => ({ matches: false, addEventListener() {} }));
  set('addEventListener', on);
  set('history', { replaceState: (_, __, u) => (location.hash = u.includes('#') ? u.slice(u.indexOf('#')) : '') });
  set('localStorage', box());
  for (const k in kept) localStorage.setItem(k, kept[k]);
  set('sessionStorage', box());
  set('WebSocket', Socket);
  const get = (p) => import(root + p),
    THREE = await get('lib/three.module.min.js'),
    E = await get('js/engine.js'),
    { play } = await get('js/play/index.js'),
    { O } = await get('js/land/frame.js'),
    index = await get('js/play/online/index.js'),
    { place } = await get('js/play/online/others.js'),
    { hud } = await get('js/play/hud/index.js'),
    { SPECS } = await get('js/play/vehicles-specs.js'),
    { purse } = await get('js/play/hud/save.js'),
    S = { mode: 'foot', E: 0, N: 0, yaw: 0, v: 0, id: 'tuktuk' },
    M = new THREE.Matrix4(),
    strays = [],
    camera = new THREE.PerspectiveCamera(),
    uses = [],
    P = { S, play, hud, index, led: 0, sat: 0, hints: [], heard: [], texts: new Set(), hash: () => ears.hashchange?.forEach((f) => f()) }; // prettier-ignore
  // every word that is handed on to be shown or read aloud, wherever it is in there
  const note = (x, deep = 0) => {
    if (typeof x === 'string') P.texts.add(x);
    else if (x && typeof x === 'object' && deep < 3)
      for (const k of ['en', 'th', 'name', 'words', 'say', 'label', 'by']) note(x[k], deep + 1);
  };
  for (const m of ['foot', 'drive'])
    play.mode_(m, {
      start(how = {}, was) {
        S.mode = m;
        const { x = play.me.x, z = play.me.z } = how;
        if (how.x !== undefined || was === 'guest' || was === 'aboard') Object.assign(S, { E: x + O.x, N: -z - O.z });
      },
    });
  const { use, tell, enter } = play;
  play.use = (n, f) => (uses.push(f), use?.call(play, n, f));
  play.tell = (what, ...a) => {
    a.forEach((x) => typeof x === 'object' && note(x)); // a bare string is a key for the program, no text
    what === 'hint' ? P.hints.push(a[0].en) : P.heard.push([what]);
    if (P.hints.length > 500) P.hints.splice(0, 400);
    if (P.heard.length > 500) P.heard.splice(0, 400);
    tell.call(play, what, ...a);
  };
  hud.goal = (e, n, name) => (note(name), (P.goal = [e, n]));
  hud.way ??= { goal: null };
  const add = purse.add;
  purse.add = (n, why) => (note(why), (P.paid = (P.paid ?? 0) + n), add?.call(purse, n, why));
  P.offers = () => uses.map((f) => f(play.me, 3)).filter((o) => (note(o), o));
  P.shown = () => {
    let s = '';
    for (const f of strays) f((k, d) => (s += `${k} at ${Math.sqrt(d).toFixed(1)} m `), camera.position);
    return s;
  };
  P.go = (o) => {
    Object.assign(S, o);
    if (play.mode !== S.mode) enter.call(play, S.mode, {});
  };
  // the bodies of js/play/hero/index.js, moved for real but without clothes and never drawn
  const Body = await get('js/play/hero/index.js'),
    sane = (a, x, z, far) => {
      const h = a.points.hips;
      assert(h?.every(Number.isFinite), 'a body in no place');
      assert(
        P.loose || Math.hypot(h[0] - x, h[2] - z) < far,
        `a body ${Math.hypot(h[0] - x, h[2] - z).toFixed(1)} m from where it should be`,
      );
    };
  const seated = (ride, dt, seat) => {
    assert(ride.matrix?.isMatrix4, 'ride.matrix is no Matrix4');
    assert(ride.matrix.elements.every(Number.isFinite));
    assert((ride.seats?.[seat] ?? ride.seat)?.hip.every(Number.isFinite), 'no such seat');
  };
  play.hero = {
    aboard() {},
    place() {},
    pose: (s) => (P.posed = s),
    head() {},
    show() {},
    sit: (ride, dt, seat = 0) => (seated(ride, dt, seat), (P.mine = seat), P.sat++),
    outfit: () => null,
    random: () => ({}),
    unpack: () => ({}),
    extra: () =>
      ((a) => ({
        look() {},
        show: (yes) => a.show(yes),
        aboard: (m) => a.aboard(m),
        place(x, y, z, yaw) {
          assert([x, y, z, yaw].every(Number.isFinite), 'a body without a place');
          a.place(x, y, z, yaw);
        },
        pose(s, dt) {
          assert(Number.isFinite(s.vx + s.vz));
          a.pose(s, dt);
          P.walked = (P.walked ?? 0) + 1;
          const p = new THREE.Vector3(a.at.x, a.at.y, a.at.z); // it may still be getting out of something
          if (a.deck) ((P.decked = (P.decked ?? 0) + 1), p.applyMatrix4(a.deck));
          sane(a, p.x, p.z, 6);
        },
        sit(ride, dt, seat, doing) {
          seated(ride, dt, seat);
          a.sit(ride, dt, seat, doing);
          sane(a, ride.matrix.elements[12], ride.matrix.elements[14], 5);
          if (doing?.act) P.act = doing.act;
          P.sat++;
          P.seat = seat;
        },
      }))(Body.extra()),
  };
  P.online = await index.init({
    E: { ...E, camera },
    C: { t: new THREE.Vector3(), d: 10 },
    Tr: { strays, sim: { cars: [] }, parked: new Map() },
    mods: { people: { lead: () => P.led++, outfitOf: () => 0, strideOf: () => 1.4 }, bird: null },
  });
  if (met) P.online.meet();
  /** real trains (js/th/transit/) without their pictures. read(name of the file) -> bytes, ids: which lines */
  P.trains = async (read, ids) => {
    const [t, ride, { readLines }, together] = await Promise.all(
        ['index', 'ride', 'lines', 'together'].map((n) => get(`js/th/transit/${n}.js`)),
      ),
      file = async (n) => ((b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))(await read(n));
    t.transit.lines = await readLines(file);
    for (const l of t.transit.lines) if (ids.includes(l.id)) await l.load(file);
    t.transit.boats = [];
    t.transit.ready = true;
    together.init();
    P.frame = () => t.hold(true);
    return { transit: t.transit, trains: ride };
  };
  play.ctx_v = (e, y, n) => new THREE.Vector3(e - O.x, y, -n - O.z); // a place on the map as a point in the scene
  P.step = (dt) => {
    P.frame?.();
    const { me } = play;
    if (play.mode === 'guest' || play.mode === 'aboard') play.step(dt);
    else {
      S.E += Math.sin(S.yaw) * S.v * dt;
      S.N += Math.cos(S.yaw) * S.v * dt;
      Object.assign(me, { x: S.E - O.x, y: 0, z: -S.N - O.z, yaw: S.yaw, vx: Math.sin(S.yaw) * S.v, vy: 0, vz: -Math.cos(S.yaw) * S.v }); // prettier-ignore
      if (play.mode === 'drive') {
        place(M, me.x, me.y, me.z, S.yaw, 0, 0);
        play.ride = {
          id: S.id,
          matrix: M,
          speed: S.v,
          colour: [0.52, 0.014, 0.014],
          look: [0, 0],
          seats: SPECS[S.id].seats,
          seat: SPECS[S.id].seats[0],
          stand: { look: { colour: [0.52, 0.014, 0.014], variant: 1, tone: 5, seed: 0.7391 } },
        };
      } else play.ride = null;
    }
    camera.position.set(me.x, me.y + 2, me.z + 5);
    index.update(dt);
    for (const p of P.online?.near ?? []) note(p);
    note(P.online?.asks);
    if (play.mode === 'guest') note(play.ride?.label);
  };
  return P;
}
