// A world without a picture and a player without hands, to play every mission from start to end in a moment (tools/test/missions.mjs).
// It knows no more than the player: it goes where a mark is, slows down when a bar turns red, and presses a key when it is asked to.
import P from '../../js/play/missions/places.js';
import WAYS from '../../js/play/missions/ways.js';
import { RIDES } from '../../js/play/missions/rides.js';
import { Run, onto } from '../../js/play/missions/engine.js';
const { hypot, min, max, atan2, sin, cos } = Math,
  RAD = Math.PI / 180;
export class World {
  constructor(o = {}) {
    Object.assign(this, { hour: 18.7, sky: 'rain', crew: [], log: [], cars: {}, flags: {}, moverAt: {}, o });
    this.me = { E: 0, N: 0, up: 0, yaw: 0, v: 0, g: 0, bump: 0, ride: null, auto: false };
    this.given = [];
  }
  at = (n) => {
    if (typeof n !== 'string') return n;
    const p = P[n];
    if (!p) throw new Error('no such place: ' + n);
    return { E: p[0], N: p[1], h: 0, yaw: (p[3] ?? 0) * RAD };
  };
  path = (names, ride, f) => {
    const out = [];
    for (let i = 1; i < names.length; i++) {
      const w = WAYS[names[i - 1] + '>' + names[i]];
      if (!w) throw new Error('no way from ' + names[i - 1] + ' to ' + names[i]);
      for (let k = 0; k < w.length; k += 2) out.push([w[k], w[k + 1]]);
    }
    f(out);
  };
  clock = (h) => (this.hour = h);
  weather = (k) => (this.sky = k);
  cue = (n) => this.log.push(n);
  fade = (k) => (this.dark = k);
  move = (to, o) => {
    const p = this.at(to);
    Object.assign(this.me, {
      E: p.E,
      N: p.N,
      up: p.up ?? 0,
      v: 0,
      ride: o.ride ? { id: RIDES[o.ride].ids[0], name: o.ride, damage: 0 } : null,
    });
    if (o.hour !== undefined) this.hour = o.hour;
  };
  actor = () => {};
  company = () => {};
  vehicle = Object.assign((name, ride, place) => (this.cars[name] = { ...(place ? this.at(place) : this.me), ride }), {
    where: (n) => {
      const c = this.cars[n] ?? Object.values(this.cars).find((c) => c.ride === n);
      return c && { E: c.E, N: c.N, h: 0 };
    },
  });
  mover = (k, o) => (o ? (this.moverAt[k] = {}) : delete this.moverAt[k]);
  pose = (k, E, N) => (this.moverAt[k] = { E, N });
  scene = (s) => {
    this.staged = s;
    // the page puts the player where the scene wants them
    if (s?.at && s.you && P[s.at]?.[2] !== 'water') this.move(s.at, {});
  };
  spoken = (l) => this.o.heard?.(l);
  sees = (p) => (hypot(p.E - this.me.E, p.N - this.me.N) < 1e6 ? 0.1 : 1);
  give = (g) => this.given.push(g);
  train = () => null;
  where = null;
  settled = () => true;
  done = () => {};
}
/** Plays it. o: { pick: which answer to give, legs: metres between places, skip: impatient, lose: dawdles in races, speed(t): metres a second in races, fail(run) called every frame, book } */
export function play(mission, o = {}) {
  const W = new World(o),
    start = W.at(mission.at);
  Object.assign(W.me, { E: start.E, N: start.N });
  if (mission.id === 'bkk/sit') W.me.ride = { id: 'tuktuk', name: 'flytuk', damage: 0 };
  W.me.auto = !!mission.self;
  const run = new Run(mission, W, { book: o.book, from: o.from }),
    seen = new Set(),
    spent = {},
    failed = [],
    dt = 1 / 15;
  let asked = 0,
    from = { E: W.me.E, N: W.me.N },
    was = -1,
    stretch = 1,
    t = 0;
  while (!run.over) {
    if ((t += dt) > 3600) throw new Error(`${mission.id}: stuck at step ${run.i} ${JSON.stringify(run.step_).slice(0, 160)}`);
    const s = run.step_,
      { me } = W,
      ui = run.ui;
    seen.add(run.i);
    if (!run.down) spent[run.i] = run.t + dt; // of the last try
    W.use = W.left = W.up = W.right = W.shot = false;
    me.g = me.bump = 0;
    me.v = 0;
    if (was !== run.i) {
      was = run.i;
      from = { E: me.E, N: me.N };
      stretch = 1;
      if (s.to && s.do !== 'fly') {
        const p = W.at(s.to),
          far = hypot(p.E - from.E, p.N - from.N);
        stretch = max(1, (o.legs?.(from, s) ?? far * 1.3) / max(far, 1));
        if (far < 120) stretch = min(stretch, 1.6); // so near one sees it, and walks there
      }
    }
    // what one rides in stands where one got out
    if (me.ride) for (const c of Object.values(W.cars)) if (c.ride === me.ride.name) ((c.E = me.E), (c.N = me.N));
    if (!run.down && s) {
      if (s.do === 'wait' && run.t > 4) me.auto = false;
      if (s.do === 'off' || s.by === 'foot' || (s.do === 'meet' && !s.sit)) {
        if (me.ride) for (const c in W.cars) if (W.cars[c].ride === me.ride.name) Object.assign(W.cars[c], { E: me.E, N: me.N });
        me.ride = null;
      }
      if (ui.ask && run.t > 3) run.choose(ui.ask.of[(o.pick ?? 0) % ui.ask.of.length].i);
      else if (o.skip && ui.line && ['say', 'meet', 'scene'].includes(s.do) && ++asked % 12 === 0) run.say();
      if (s.do === 'cook') {
        const n = run.m.notes.find((q) => q.hit === null && q.at - run.t < dt * 0.6);
        if (n && run.m.notes.indexOf(n) % 11 !== 6) W[n.key] = true; // one in eleven slips by
      }
      const red = max(0, ...ui.meters.filter((m) => m.bad && ['wake', 'hush', 'seen'].includes(m.id)).map((m) => m.v));
      const pace =
        (s.do === 'fly' ? ([s.by].flat()[0] === 'paramotor' ? 14 : 22) : me.ride ? (RIDES[me.ride.name]?.pace ?? 10) : 3.6) *
        0.92;
      let v = s.keep
        ? (s.keep[0] + s.keep[1]) / 7.2
        : s.hush
          ? s.hush * (red > 0.4 ? 0.7 : 0.98)
          : s.do === 'sneak'
            ? red > 0.45
              ? 0.3
              : me.ride
                ? 1.8
                : 1.15
            : pace;
      const M = run.m.M && { ...run.m.M, path: run.m.road };
      // (whoever is carried to the finish keeps still)
      if (['race', 'chase', 'follow'].includes(s.do) && M && run.m.mine !== undefined && !run.m.gone) {
        const want = s.do === 'follow' ? M.s - max(28, (s.shy ?? 0) + 8) : run.m.mine + 1e9,
          q = M.path.pose(
            min(
              want,
              run.m.mine + (o.speed?.(run.t) ?? (s.do === 'chase' ? 1.28 : o.lose ? 0.4 : 1.12) * (s.pace ?? pace)) * dt + 0.01,
            ),
          );
        if (s.do !== 'follow' || want > run.m.mine)
          Object.assign(me, { E: q[0], N: q[1], yaw: q[2], v: s.do === 'race' ? pace : v });
      } else {
        const K = { gate: 0, ride: 1 },
          mark = s.do === 'tune' ? W.at(s.at) : ([...ui.marks].sort((a, b) => (K[a.kind] ?? 2) - (K[b.kind] ?? 2))[0] ?? (s.at && !ui.wide ? W.at(s.at) : null) ?? (s.do === 'find' ? W.at(run.m.left[0]) : null) ?? (s.do === 'tune' ? W.at(s.at) : null)); // prettier-ignore
        // on a narrow way from one bend to the next, not across
        if (s.lane && run.m.lane && me.ride) {
          const w = run.m.lane,
            i = onto(w, me).i,
            q = w.slice(i + 1).find(([E, N]) => hypot(E - me.E, N - me.N) > 1);
          if (q) Object.assign(mark, { E: q[0], N: q[1] });
        }
        if (mark) {
          const d = hypot(mark.E - me.E, mark.N - me.N),
            go = min(d, (v / stretch) * dt);
          if (mark.h !== undefined) me.up += (((s.do === 'fly' && mark.kind === 'gate' ? mark.h : 5) - me.up) * dt) / 2;
          me.yaw = atan2(mark.E - me.E, mark.N - me.N);
          // a thing to be photographed from here has no circle round it: one stands and turns
          if (
            d > (mark.kind === 'photo' && !mark.r ? 1e9 : s.do === 'hold' || mark.kind === 'photo' ? min(1, mark.r || 1) : 0.4)
          ) {
            me.E += sin(me.yaw) * go;
            me.N += cos(me.yaw) * go;
            me.v = d < 1.5 ? 0.4 : v;
          }
          if (s.stop && d < (mark.r ?? 8)) me.v = 0;
          if (mark.kind === 'ride' && d < 2.5)
            me.ride = {
              id: RIDES[s.kind ?? [].concat(s.by)[0]].ids[0],
              name: s.kind ?? [].concat(s.by).find((b) => b !== 'foot'),
              damage: 0,
            };
          // it does what it is told, and only that: without a word that names the key nobody knows how to take the picture
          if (ui.press) W.shot = true;
        }
      }
    }
    o.each?.(run, W);
    const f = run.fails;
    run.step(dt);
    if (run.fails > f) failed.push(`${run.i} ${s.do} ${run.why}`);
  }
  return { run, W, seen, spent, failed, time: run.time };
}
