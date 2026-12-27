// Flying oneself: play.mode_('wing'). Small aeroplanes and helicopters stand at every airport, paramotors on beaches and fields, balloons at
// dawn in the north; from anything high up one can jump, and the parachute opens. How they fly: flight.js, what they look like: planes.js.
//
//   play.enter('wing', { kind: 'plane' | 'helicopter' | 'paramotor' | 'balloon' | 'parachute', x, y, z, yaw, speed, power })
//
// keys                    W S            A D      Shift        Space              on the glass and the gamepad: the two pedals are
//   aeroplane             climb, sink    turn     fast         slow, brakes       climb and sink
//   helicopter            forward, back  turn     down         up                 up and down, the stick leans
//   paramotor             climb, sink    turn     fast         brakes: to land    climb and sink
//   balloon               burner, vent   -        -            -                  burner and vent
//   parachute             dive, brake    turn     -            opens it           dive and brake
import { play, solid, camera } from '../../play/index.js';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
import { land, KIND } from '../../land/index.js';
import { O, geo } from '../../land/frame.js';
import { old } from '../../land/height.js';
import { clock } from '../../play/online/clock.js';
import { begin, step, lens, wind } from './flight.js';
import { AIRCRAFT } from './planes.js';
import { livery } from './kinds.js';
import { emit } from './many.js';
import { world, matrix, lean } from './axes.js';
import { transit, poolFor, parts, actors } from './index.js';
import { doze } from './ride.js';
const { hypot, sin, cos, abs, max, min, PI } = Math,
  view = play.view,
  cl = (x, a, b) => max(a, min(b, x)),
  turn = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const NAMES = {
  plane: { model: 'light', en: 'Small aeroplane', th: 'เครื่องบินเล็ก', kind: 'plane' },
  helicopter: { model: 'helicopter', en: 'Helicopter', th: 'เฮลิคอปเตอร์', kind: 'helicopter' },
  paramotor: { model: 'paramotor', en: 'Paramotor', th: 'พารามอเตอร์', kind: 'paramotor' },
  balloon: { model: 'balloon', en: 'Hot-air balloon', th: 'บอลลูน', kind: 'balloon' },
  parachute: { model: 'parachute', en: 'Parachute', th: 'ร่มชูชีพ', kind: 'parachute' },
};
const HOW = {
  plane: ['W climb, S sink, A and D turn. Shift is fast, Space is slow and brakes.', 'W ขึ้น S ลง A D เลี้ยว Shift เร็ว Space ช้าและเบรก'],
  helicopter: ['Space goes up, Shift down. W A S D fly where you want.', 'Space ขึ้น Shift ลง W A S D บินไปทางที่ต้องการ'],
  paramotor: ['W: more fan, and you rise. A and D turn. Hold Space just before you land.', 'W เร่งใบพัดแล้วลอยขึ้น A D เลี้ยว กด Space ก่อนลงพื้น'],
  balloon: ['W burns and lifts, S lets warm air out. The wind does the rest.', 'W จุดไฟให้ลอย S ปล่อยลมร้อน ที่เหลือแล้วแต่ลม'],
  parachute: ['Space opens the parachute. A and D turn, S brakes for a soft landing.', 'Space กางร่ม A D เลี้ยว S เบรกให้ลงนุ่ม'],
}; // prettier-ignore
const TOUCH = {
  plane: ['The pedals climb and sink, the stick turns.', 'แป้นขวาขึ้นและลง คันซ้ายเลี้ยว'],
  helicopter: ['The pedals go up and down, the stick flies you where you want.', 'แป้นขวาขึ้นและลง คันซ้ายบินไปทางที่ต้องการ'],
  paramotor: ['The pedals climb and sink, the stick turns.', 'แป้นขวาขึ้นและลง คันซ้ายเลี้ยว'],
  balloon: ['One pedal burns, the other lets warm air out.', 'แป้นหนึ่งจุดไฟ อีกแป้นปล่อยลมร้อน'],
  parachute: ['The stick turns, the brake makes the landing soft.', 'คันซ้ายเลี้ยว แป้นเบรกให้ลงนุ่ม'],
};

// ---- where they stand ----
// kind, longitude and latitude, and which way they look (degrees from north); the nearest open dry place there is taken
const PLACES = [
  ['balloon', 98.9905, 18.8655, 90],
  ['balloon', 98.9925, 18.8662, 40],
  ['balloon', 98.9912, 18.8674, 140],
  ['paramotor', 98.9895, 18.8648, 60],
  ['balloon', 99.7395, 19.8545, 60], // the hills west of Chiang Rai
  ['balloon', 99.741, 19.856, 120],
  ['balloon', 98.4525, 19.3645, 60], // Pai
  ['balloon', 101.385, 14.605, 20], // Pak Chong, below Khao Yai
  ['paramotor', 101.386, 14.606, 20],
  ['paramotor', 99.9775, 12.528, 160], // Hua Hin, towards Khao Takiap
  ['paramotor', 98.8085, 8.0425, 250], // Nopparat Thara
  ['paramotor', 98.2965, 8.0955, 280], // Nai Yang
  ['paramotor', 100.0165, 9.5345, 90], // Chaweng
  ['paramotor', 100.877, 12.879, 250], // Chom Thian
];
const OPEN = new Set([KIND.grass, KIND.crop, KIND.paddy, KIND.bare, KIND.sand, KIND.shrub, KIND.none]);
/** things that stand and wait: { id, kind, E, N, h, a, liv, seed } */
const parked = new Map();
const dice = (i, k) => (((i * 0.6180339 + k * 0.7548777) % 1) + 1) % 1;
function stand(id, kind, E1, N1, a, h) {
  const L = AIRCRAFT[NAMES[kind].model].look,
    n = [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7) >>> 0,
    p = { id, kind, E: E1, N: N1, h, a, pitch: 0, roll: 0, liv: livery[L[n % L.length]], seed: dice(n % 9973, 1) };
  parked.set(id, p);
  return p;
}
/** one more to fly, put down by a story: E, N, h in country metres, yaw clockwise from north. leave.gone(id) takes it away, leave.there(id): it stands or flies */
export const leave = (id, kind, E1, N1, yaw, h) => stand(id, kind, E1, N1, PI / 2 - yaw, h);
leave.gone = (id) => !parked.get(id)?.taken && parked.delete(id);
leave.there = (id) => parked.has(id);
const flat = (x, z) => {
  const h = land.at(x, z);
  if (land.water(x, z) !== null || !OPEN.has(land.kind(x, z))) return null;
  for (const [u, w] of [[7, 0], [-7, 0], [0, 7], [0, -7], [5, 5], [-5, -5]]) if (abs(land.at(x + u, z + w) - h) > 0.7 || land.water(x + u, z + w) !== null) return null; // prettier-ignore
  return solid.ground(x, z, h + 30).y > h + 1.5 ? null : h;
};
const spots = PLACES.map(([kind, lon, lat, deg], i) => ({
  id: `field ${i}`,
  kind,
  at: geo(lon, lat),
  a: PI / 2 - (deg * PI) / 180,
}));
let looked = 0;
function open(E0, N0) {
  // one place in a turn: the land has to be there, and nobody is in a hurry
  const s = spots[looked++ % spots.length],
    d = hypot(s.at[0] - E0, s.at[1] - N0),
    there = parked.get(s.id);
  if (d > 3000) return there && !there.taken && parked.delete(s.id);
  if (there || s.gone || d > 1200) return;
  const [x, z] = [s.at[0] - O.x, -s.at[1] - O.z];
  if (!land.ready(x, z)) return;
  for (let i = 0; i < 220; i++) {
    const r = 9 * Math.sqrt(i),
      b = i * 2.39996,
      h = flat(x + r * cos(b), z + r * sin(b));
    if (h !== null) return stand(s.id, s.kind, s.at[0] + r * cos(b), s.at[1] - r * sin(b), s.a, h);
  }
  s.gone = true;
}
// at an airport: on the apron, as far from the airliners as it goes
export function club(f) {
  const g = seek(f);
  for (;;) {
    const q = g.next();
    if (q.done) return q.value;
  }
}
// in small steps: a great airport takes 30 ms
function* seek(f) {
  let best = null;
  const near = (E1, N1) => {
    let d = 1e9;
    for (const s of f.stands) d = min(d, hypot(s.at[0] - E1, s.at[1] - N1) - 22);
    for (const L of f.taxi) for (let i = 1; i < L.length; i++) d = min(d, seg(E1, N1, L[i - 1], L[i]) - 8);
    for (const r of f.runs) d = min(d, seg(E1, N1, r.a, r.b ?? [r.a[0] + r.ux * r.len, r.a[1] + r.uy * r.len]) - 40);
    for (const s of f.stands) if (s.way) d = min(d, s.way(E1, N1));
    return d;
  };
  for (const A of f.apron) {
    const X = A.map((p) => p[0]),
      Y = A.map((p) => p[1]),
      step = max(12, hypot(max(...X) - min(...X), max(...Y) - min(...Y)) / 60);
    for (let e = min(...X); e < max(...X); e += step) {
      let k = 0;
      for (let n = min(...Y); n < max(...Y); n += step) {
        if (!(k++ % 6)) yield;
        let inside = false,
          rim = 1e9;
        for (let i = 0, j = A.length - 1; i < A.length; j = i++) {
          if (A[i][1] > n !== A[j][1] > n && e < A[i][0] + ((n - A[i][1]) / (A[j][1] - A[i][1])) * (A[j][0] - A[i][0]))
            inside = !inside;
          rim = min(rim, seg(e, n, A[i], A[j]));
        }
        if (!inside || rim < 12) continue;
        // a corner is a better place than the middle of everything
        const w = min(near(e, n), 45) - rim * 0.06;
        if (!best || w > best.w) best = { w, E: e, N: n };
      }
    }
  }
  if (!best || best.w < 4) {
    const r = f.runs[0],
      o = r.w / 2 + 46;
    best = { E: r.a[0] + r.ux * r.len * 0.45 + r.uy * o, N: r.a[1] + r.uy * r.len * 0.45 - r.ux * o, w: 0 };
  }
  return best;
}
const seg = (x, y, a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = cl(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return hypot(a[0] + dx * t - x, a[1] + dy * t - y);
};
let fieldTurn = 0;
let looking = null; // { f, g }
function clubs(E0, N0) {
  const F = transit.fields;
  if (!F?.length) return;
  if (looking) {
    const t = performance.now();
    while (performance.now() - t < 1.5) {
      const q = looking.g.next();
      if (!q.done) continue;
      looking.f.club ??= q.value;
      looking = null;
      break;
    }
    return;
  }
  const f = F[fieldTurn++ % F.length],
    d = hypot(f.E - E0, f.N - N0),
    id = 'club ' + f.id;
  if (d > 7000) return parked.has(id) && !parked.get(id).taken && (parked.delete(id), parked.delete(id + ' heli'));
  if (parked.has(id) || !f.pieces) return;
  if (!f.club) return void (looking = { f, g: seek(f) });
  const c = f.club,
    r = f.runs[0],
    a = Math.atan2(r.uy, r.ux) + PI / 2,
    q = [c.E + r.ux * 17, c.N + r.uy * 17];
  stand(id, 'plane', c.E, c.N, a, f.top(c.E, c.N));
  stand(id + ' heli', 'helicopter', ...q, a, f.top(...q));
}

// ---- the flight ----
let S = null, // flight.js
  mine = null, // what stood there before
  inside = false,
  was = 0,
  turned = 0,
  wreck = null,
  air = 0; // seconds since it left the ground
const at = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0 };
const W = [0, 0, 0];
const around = {
  ground(x, z) {
    const h = land.at(x, z);
    return S.y - h > 90 || !solid.ready(x, z) ? h : max(h, solid.ground(x, z, S.y + 1).y);
  },
  water(x, z) {
    if (!old(x + O.x, -(z + O.z))) return land.water(x, z);
    return S.y > 40 || !solid.ready(x, z) ? null : solid.ground(x, z, S.y + 1).water;
  },
  wind: (x, y, z) => W,
};
const days = () => {
  const d = clock.date();
  return (d.month - 1) * 30.4 + d.day;
};
function hands(kind) {
  const I = play.input,
    keys = (I.kind ?? 'keys') === 'keys',
    [r, f] = I.move,
    gas = I.gas ?? max(0, f),
    back = I.back ?? max(0, -f),
    go = gas - back,
    pull = I.kind === 'pad' ? -f : 0; // a stick is pulled to go up
  if (kind === 'plane') {
    const slow = I.brake,
      fast = keys ? I.run : false,
      ask = cl(go + pull, -1, 1);
    // the lever moves by itself: full to climb and to take off, back to sink, and in between as it likes to cruise
    const want = S.on ? (go > 0.1 ? 1 : 0) : slow ? 0.12 : fast || ask > 0.2 ? 1 : ask < -0.2 ? 0.12 : 0.58,
      high = S.y - around.ground(S.x, S.z),
      // the player says how steeply up or down; the stick does what it takes, never so much that it stalls, and rounds out over the ground
      steep = ask > 0 ? ask * 0.17 * cl((S.speed - 21) / 8, 0, 1) : ask * 0.24,
      path = high < 45 ? max(steep, -0.045 - high * 0.0045) : steep;
    return {
      roll: r,
      yaw: 0,
      pitch: S.on ? (S.speed > 27 && go > 0.1 ? 0.45 : 0) : cl((path - S.path) * 3.2, -0.6, 0.6),
      power: cl((want - S.power) * 6, -1, 1),
      brake: S.on ? (slow || go < -0.1 ? 1 : 0) : slow ? 0.7 : ask < -0.2 ? (high < 80 ? 1 : 0.4) : 0,
    };
  }
  if (kind === 'helicopter') {
    const up = keys ? (I.brake ? 1 : 0) - (I.run ? 1 : 0) : go,
      v = S.speed;
    return { pitch: -f, roll: v > 10 ? r : 0, yaw: v > 10 ? r * 0.15 : r, power: up };
  }
  if (kind === 'paramotor') {
    const ask = cl(go + pull, -1, 1),
      want = S.on ? (go > 0.1 ? 1 : 0) : ask > 0.1 ? 0.5 + ask * 0.5 : ask < -0.1 ? 0 : 0.47;
    return { roll: r, pitch: I.brake ? 1 : keys && I.run ? -1 : 0, power: cl((want - S.power) * 8, -1, 1) };
  }
  if (kind === 'balloon') return { power: go, roll: r };
  return { roll: r, pitch: S.open ? -go : -max(0, go), power: I.brake || I.jump ? 1 : 0 };
}
function tellRide() {
  const n = NAMES[S.kind];
  play.ride = {
    id: 'wing-' + S.kind,
    kind: n.kind,
    label: { en: n.en, th: n.th },
    can: { horn: false, lights: false, brake: S.kind !== 'balloon' },
    speed: 0,
    high: 0,
    revs: 0,
    craft: S.kind,
  };
  play.tell('ride', play.ride);
  const h = (play.input.kind === 'touch' ? TOUCH : HOW)[S.kind];
  play.tell('hint', { en: h[0], th: h[1] }, 9);
}
function settle() {
  at.E = S.x + O.x;
  at.N = -(S.z + O.z);
  at.h = S.y;
  at.a = PI / 2 - S.yaw;
  at.pitch = S.pitch;
  at.roll = S.roll;
}
play.mode_('wing', {
  start(how) {
    const { me } = play;
    S = begin(how.kind || 'plane', { x: how.x ?? me.x, y: how.y ?? me.y, z: how.z ?? me.z, yaw: how.yaw ?? me.yaw, speed: how.speed || 0, power: how.power || 0 }); // prettier-ignore
    for (const k of ['vx', 'vy', 'vz']) if (how[k] !== undefined) S[k] = how[k];
    mine = how.from ?? null;
    if (mine) mine.taken = true;
    S.liv = mine?.liv ?? livery[AIRCRAFT[NAMES[S.kind].model].look[0]];
    S.seed = mine?.seed ?? 0.3;
    air = 0;
    was = S.yaw;
    settle();
    inside = false;
    camera.cut(S.yaw);
    tellRide();
  },
  stop(next) {
    E.ride.on = next === 'foot';
    play.hero?.hide?.();
    if (S && mine) {
      // it stays where it was left
      Object.assign(mine, { E: at.E, N: at.N, h: at.h, a: at.a, taken: false, pitch: 0, roll: 0 });
      if (!S.on) parked.delete(mine.id);
    }
    S = mine = null;
    play.ride = null;
    play.tell('ride', null);
  },
  step(dt) {
    const t = transit.time(),
      { me, input } = play,
      x0 = S.x,
      y0 = S.y,
      z0 = S.z;
    if (input.view) inside = !inside;
    wind(S.x + O.x, max(0, S.y - land.at(S.x, S.z)), -(S.z + O.z), t, days(), 1, W);
    // close to the ground the air is quieter, and in the lee of nothing but one's own fear
    const low = S.kind === 'balloon' ? 1 : 0.6;
    ((W[0] *= low), (W[2] *= low));
    step(S, hands(S.kind), around, dt);
    air = S.on ? 0 : air + dt;
    turned = turn(S.yaw - was);
    was = S.yaw;
    settle();
    me.x = S.x;
    me.y = S.y;
    me.z = S.z;
    me.yaw = S.yaw;
    me.vx = S.vx;
    me.vy = S.vy;
    me.vz = S.vz;
    const R = play.ride;
    if (R) {
      R.speed = S.speed;
      R.high = S.y - land.at(S.x, S.z);
      R.revs = S.power;
    }
    matrix(at, E.ride.matrix.elements);
    E.ride.on = true;
    const ev = S.event;
    if (ev === 'touch') play.tell('bump', 0.25);
    if (ev === 'hard') play.tell('bump', 0.7);
    if (ev === 'open') play.tell('hint', { en: 'S brakes: just above the ground it makes you land softly.', th: 'S เบรก กดก่อนถึงพื้นจะลงได้นุ่ม' }, 5); // prettier-ignore
    if (ev === 'crash') return crash();
    if (S.kind === 'parachute' && S.on) return out(ev === 'hard' ? 'roll' : 'land');
    // walls and trees
    const v = hypot(S.x - x0, S.y - y0, S.z - z0) / max(dt, 1e-3);
    if (!S.on && v > 3 && S.y - land.at(S.x, S.z) < 160 && solid.ready(S.x, S.z)) {
      const wide = { plane: 4.6, helicopter: 3, paramotor: 0.8, balloon: 3, parachute: 0.6 }[S.kind],
        up = S.kind === 'balloon' ? 1.2 : 1.4,
        rx = cos(S.yaw) * wide,
        rz = sin(S.yaw) * wide;
      for (const k of [0, 1, -1])
        if (solid.ray(x0 + rx * k, y0 + up, z0 + rz * k, S.x + rx * k, S.y + up, S.z + rz * k, 0.3) < 1) {
          if (S.kind === 'balloon' || v < 6) {
            // it only leans on it
            ((S.x = x0), (S.z = z0), (S.vx *= -0.2), (S.vz *= -0.2), (S.speed *= 0.5));
            play.tell('bump', 0.3);
            break;
          }
          return crash();
        }
    }
    if (S.kind === 'balloon') body(dt);
    if (input.use) offer()?.go();
  },
  offer,
  camera() {
    const L = lens(S);
    if (inside) {
      const off = view.yaw - S.yaw,
        eye = world(at, ...AIRCRAFT[NAMES[S.kind].model].eye);
      return { at: eye, eye, yaw: S.yaw, speed: S.speed, back: 1, up: 0, fov: 64, view: 'inside', turned, swing: 0.4, roll: lean(at, off) }; // prettier-ignore
    }
    const up = S.kind === 'balloon' ? 6 : S.kind === 'paramotor' ? 3.2 : S.kind === 'parachute' ? 2.4 : 1.6;
    return { at: [S.x, S.y + up, S.z], yaw: S.yaw, view: 'chase', side: 0, ...L, roll: -L.roll };
  },
});
// in the basket one stands; in everything else the model has its own pilot
const board = { y: 0, nx: 0, ny: 1, nz: 0 };
function body(dt) {
  const h = play.hero;
  if (!h?.pose) return;
  const [x, y, z] = world(at, 0.1, 0.06, 0.1);
  board.y = y;
  h.show?.();
  h.place(x, y, z, view.yaw);
  h.head?.(!inside);
  h.pose({ mode: 'foot', vx: 0, vy: 0, vz: 0, ground: () => board }, dt);
}
/** what "use" does just now */
function offer() {
  if (!S) return null;
  if (S.on === 'ground' && S.speed < 1.5) {
    const f = S.kind === 'plane' && S.speed < 0.4 && fieldAt(at.E, at.N);
    if (f && !on(f.runs[0], at.E, at.N))
      return { id: 'line', d: 0, en: 'Straight to the runway', th: 'ไปที่ทางวิ่งเลย', say: { en: 'Straight to the runway', th: 'ไปที่ทางวิ่งเลย' }, go: () => lineUp(f) }; // prettier-ignore
    return { id: 'out', d: 0, en: 'Get out', th: 'ลง', go: () => out() };
  }
  const high = S.y - land.at(S.x, S.z);
  if (!S.on && S.kind !== 'parachute' && high > 150 && air > 4)
    return { id: 'leap', d: 0, say: { en: 'Jump with the parachute', th: 'กระโดดร่ม' }, en: 'Jump', th: 'กระโดดร่ม', go: leap };
  return null;
}
const fieldAt = (E1, N1) => transit.fields?.find((f) => hypot(f.E - E1, f.N - N1) < 3500);
const on = (r, E1, N1) => seg(E1, N1, r.a, [r.a[0] + r.ux * r.len, r.a[1] + r.uy * r.len]) < r.w / 2;
function lineUp(f) {
  doze(
    () => {
      if (!S) return;
      const r = f.runs[0],
        // against the wind
        back = r.ux * W[0] - r.uy * W[2] > 0,
        s = back ? r.len - 90 : 90,
        E1 = r.a[0] + r.ux * s,
        N1 = r.a[1] + r.uy * s,
        k = back ? -1 : 1;
      S = Object.assign(begin(S.kind, { x: E1 - O.x, y: f.top(E1, N1), z: -N1 - O.z, yaw: Math.atan2(r.ux * k, r.uy * k) }), { liv: S.liv, seed: S.seed }); // prettier-ignore
      camera.cut(S.yaw);
      was = S.yaw;
    },
    { en: 'Hold W: it lifts off by itself.', th: 'กด W ค้างไว้ เครื่องจะลอยขึ้นเอง' },
  );
}
function out(act) {
  const side = S.kind === 'parachute' || S.kind === 'paramotor' ? 0 : S.kind === 'balloon' ? 2 : 1.9,
    [x, , z] = world(at, S.kind === 'plane' ? 0.4 : 0, 0, -side),
    how = { x, z, y: max(S.y, land.at(x, z)), yaw: S.yaw, from: 'drive' };
  play.enter('foot', how);
  if (act) play.act(act, act === 'roll' ? 0.75 : 0.6);
}
function leap() {
  const [x, y, z] = world(at, 0, 0.3, S.kind === 'balloon' ? -1.6 : -1.5),
    how = { again: true, kind: 'parachute', x, y, z, yaw: S.yaw, speed: S.speed, vx: S.vx, vy: S.vy, vz: S.vz };
  play.enter('wing', how);
}
// nobody gets hurt: it lies there for a while, and one stands beside it
function crash() {
  const { vx, vz, kind } = S;
  play.tell('bump', 1);
  wreck = { ...at, kind, liv: S.liv, seed: S.seed, t: transit.time(), roll: at.roll + 0.18 };
  const from = mine;
  out();
  if (from) {
    // a new one stands where the old one stood
    parked.delete(from.id);
    for (const s of transit.fields || []) if (from.id.startsWith('club ' + s.id)) parked.delete('club ' + s.id);
  }
  const v = hypot(vx, vz) || 1,
    k = min(6, v * 0.3) / v;
  play.knock?.(vx * k, vz * k);
}
hooks.shift.push((dx, dz) => S && ((S.x += dx), (S.z += dz)));

// ---- getting in ----
play.use('wing', (m, reach) => {
  const E1 = m.x + O.x,
    N1 = -(m.z + O.z);
  let best = null;
  for (const p of parked.values()) {
    const d = hypot(p.E - E1, p.N - N1) - (p.kind === 'paramotor' ? 0.8 : 1.6);
    if (d < reach + 0.6 && abs(p.h - m.y) < 3 && (!best || d < best.d)) best = { p, d: max(0, d) };
  }
  if (!best) return null;
  const { p, d } = best,
    n = NAMES[p.kind];
  return {
    id: 'fly',
    d,
    en: 'Fly',
    th: 'บิน',
    say: { en: `Fly: ${n.en}`, th: `บิน${n.th}` },
    go: () => play.enter('wing', { kind: p.kind, x: p.E - O.x, y: p.h, z: -p.N - O.z, yaw: PI / 2 - p.a, from: p }),
  };
});
/** a jump from high above a point of the country, for the menu and for jobs */
export function jump(E1, N1, high = 3400) {
  doze(
    () => {
      const x = E1 - O.x,
        z = -N1 - O.z;
      play.me.x = x;
      play.me.z = z;
      play.enter('wing', { again: true, kind: 'parachute', x, y: land.at(x, z) + high, z, yaw: play.me.yaw, speed: 40 });
    },
    { en: 'Space opens the parachute.', th: 'กด Space เพื่อกางร่ม' },
  );
}

// ---- drawn with the rest ----
function draw(eye, t) {
  const E0 = eye.x + O.x,
    N0 = -(eye.z + O.z);
  const put = (p, kind, flags, spin) => {
    const d = hypot(p.E - E0, p.N - N0, p.h - eye.y),
      m = NAMES[kind].model;
    if (d > (kind === 'balloon' ? 9000 : 2500)) return;
    const pool = poolFor(m, d < 90 ? 0 : d < 500 ? 1 : 2);
    if (pool) emit(pool, p.E - O.x, p.h, -p.N - O.z, p.a, p.pitch, p.roll, p.liv, flags, p.seed, 0, spin);
  };
  for (const p of parked.values()) if (!p.taken) put(p, p.kind, 0, p.seed * 6);
  if (wreck && t - wreck.t < 40) put(wreck, wreck.kind, 0, 1);
  if (!S) return;
  // the player's own: 4 travels with the camera, 64 somebody sits in it, which the view from inside leaves out
  const kind = S.kind,
    flags = 1 + 4 + (S.on ? 0 : 8) + (inside ? 0 : 64) + (kind === 'balloon' && S.power > 0.1 ? 2 : 0);
  if (kind === 'parachute' && S.open < 0.12) {
    const pool = poolFor('diver', 0);
    if (pool) emit(pool, S.x, S.y, S.z, at.a, at.pitch - 0.1, at.roll, S.liv, flags, S.seed, 0, 0);
  } else put({ ...at, liv: S.liv, seed: S.seed }, kind, flags, kind === 'balloon' ? S.power : S.spin % (2 * PI));
}
actors.push(draw);
parts.push((dt, eye) => {
  const E0 = eye.x + O.x,
    N0 = -(eye.z + O.z);
  open(E0, N0);
  clubs(E0, N0);
});
play.movers.push((x, z, r, list) => {
  for (const p of parked.values()) {
    if (p.taken || p.kind === 'paramotor' || p.kind === 'parachute') continue;
    const X = p.E - O.x,
      Z = -p.N - O.z;
    if (hypot(X - x, Z - z) > r + 6) continue;
    const [hl, hw, y0, y1] = p.kind === 'balloon' ? [0.8, 0.8, 0, 1.15] : p.kind === 'plane' ? [3.2, 0.55, 0.4, 1.9] : [2.2, 0.8, 0.3, 2.4]; // prettier-ignore
    list.push({ x: X, z: Z, y0: p.h + y0, y1: p.h + y1, yaw: p.a, hl, hw, v: 0, id: p.id });
  }
});
Object.assign(transit, { parked, jump, flying: () => S });
