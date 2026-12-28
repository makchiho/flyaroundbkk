// The first minute of somebody who has never been here. Three things, each shown until it is done and then gone: to walk, to go to the tuk-tuk
// that stands at the kerb ahead, to drive it to the nearest sight. One line says each of them in plain words. Until that ride is over nothing else is written: no stamp, no names of
// streets and districts, no weather, no button that is not needed yet (play.css, #hud.first). Whoever begins a story learns it there instead.
//
//   first.on       it is under way: the others keep quiet      first.step   'walk' | 'ride' | 'go'
//   first.placed   somebody stands on the ground               pick(folk)   who may be spoken to, for everybody and always
import { play } from '../index.js';
import * as solid from '../solid.js';
import { leave, take, stands, solids } from '../vehicles.js';
import { START } from '../spot.js';
import { SPECS } from '../vehicles-specs.js';
import { hands } from '../input.js';
import { toCountry, geo } from '../../land/frame.js';
import { KEEP } from '../../place.js';
import { FAMOUS } from './thailand.js';
import { way, lead, stop } from './way.js';
import { kept, once } from './save.js';
import { t, own } from './say.js';
const { sin, cos, hypot, atan2, sign, min, PI } = Math;
export const first = {
  on: !kept.told.first && !kept.last && !Object.keys(kept.stamps).length && !Object.keys(kept.told).length,
  step: 'walk',
  placed: false,
};
// seconds after the first ride
const LATER = [['radio', 5], ['view', 10], ['hand', 12], ['horn', 15], ['photo', 20]]; // prettier-ignore
let H = null, // { me, S, hud }
  tuk = null, // what stands at the kerb: { s, E, N, driver }
  from = null, // where the first step was taken
  driven = 0, // metres
  waits = 0, // seconds at a red light
  sat = 0, // seconds at the wheel
  near = false, // it could be got into once
  been = false, // one has stood beside it
  aim = null,
  said = ''; // the line that stands there because of show()
// what is worth a first ride and is not in the list of famous places: English, Thai, longitude, latitude
// (to the shrine it is two long lights and a turn across the traffic, two minutes and more; to the square one light and to the left)
const NEAR = [
  ['Siam Square', 'สยามสแควร์', 100.5325, 13.7455],
  ['Erawan Shrine', 'ศาลท้าวมหาพรหม เอราวัณ', 100.5404, 13.7444],
];
const TUK = { en: 'Tuk-tuk', th: 'ตุ๊กตุ๊ก' };
const SIGHTS = [...NEAR, ...FAMOUS.map((p) => [p[1], p[2], p[3], p[4]])].map(([en, th, lon, lat]) => {
  const [E, N] = geo(lon, lat);
  return { en, th, E, N };
});
export function begin(h) {
  H = h;
  if (!first.on) return;
  h.S.root.classList.add('first');
  // a story teaches by itself, from the moment it is chosen
  play.on('story', (what) => what === 'start' && over());
  play.on('place', () => {
    if (!first.on || first.placed || (play.mode !== 'foot' && play.mode !== 'drive')) return;
    first.placed = true;
    if (play.story?.run) return over();
    if (play.mode === 'drive') return; // at the wheel from the first second: tick() sees the ride and begins with it
    // chosen on the map: that is somewhere, and it has a name; nobody is sent to a tuk-tuk there
    const [E, N] = toCountry(play.me.x, play.me.z);
    if (hypot(E - START[0], N - START[1]) > 600) return over();
    tuk = kerb(play.me);
    from = null;
    show('walk');
  });
  // one mark at a time, with its name
  h.hud.over.add('first', () => {
    if (h.hud.story) return [];
    // the aim keeps its name until one is there, also when all the rest has come
    if (play.ride && aim && way.goal?.E === aim.E) return [{ E: aim.E, N: aim.N, h: 9, kind: 'go', words: aim }];
    if (!first.on || play.ride) return [];
    return tuk ? [{ E: tuk.E, N: tuk.N, h: 2.5, kind: 'go', words: TUK }] : [];
  });
}

// ---- the tuk-tuk at the kerb: 8 to 12 metres ahead, headed the way the traffic goes on that side ----
const D = [0, 0, 0];
function kerb(p) {
  const S = SPECS.tuktuk,
    fx = sin(p.yaw),
    fz = -cos(p.yaw);
  for (const far of [11.5, 12, 11, 10, 9, 8, 13.5, 15, 7]) {
    const x = p.x + fx * far,
      z = p.z + fz * far,
      q = solid.street(x, z, 14);
    if (!q || q.half < 2) continue;
    // from the pavement towards the middle of the street, as far as the first of the asphalt: kx, kz points back to the pavement
    const side = sign((p.x - q.x) * -q.dz + (p.z - q.z) * q.dx) || 1,
      kx = -q.dz * side,
      kz = q.dx * side;
    let w = 0;
    while (w < 14 && solid.ground(x - kx * w, z - kz * w, p.y + 0.4).kind !== 'asphalt') w += 0.2;
    if (w >= 14 || !w) continue;
    w += S.size[1] / 2 + 0.3;
    const X = x - kx * w,
      Z = z - kz * w,
      // the kerb on its left, where one drives on the left
      hx = -kz * KEEP,
      hz = kx * KEEP,
      a = atan2(-hz, hx),
      y = solid.ground(X, Z, p.y + 0.6).y;
    let free = Math.abs(y - p.y) < 1.2;
    for (const u of [-0.35, 0, 0.35]) {
      const o = solid.push(X + hx * u * S.size[0], Z + hz * u * S.size[0], S.size[1] / 2 + 0.1, y + 0.4, 1.2, D);
      free &&= hypot(o[0], o[1]) < 0.02;
    }
    if (!free && !cleared(X, Z, a, S)) continue;
    const s = leave({ id: 'tuktuk', x: X, z: Z, y, a, mine: true });
    s.car = {}; // as one whose driver has just got out: its lights are on. It never drives off by itself, nobody asks it to
    const [E, N] = toCountry(X, Z);
    return { s, E, N, driver: driver(s, kx, kz, hx, hz) };
  }
  return null;
}
// A bus may be waiting just there. Nothing has been seen of this street yet, so it is taken away; false if it is no vehicle that is in the way
function cleared(x, z, a, S) {
  const c = cos(a),
    n = sin(a),
    there = solids(x, z, 4).filter((b) => {
      const dx = b.x - x,
        dz = b.z - z,
        // how far the other one reaches along and across this one
        t = Math.abs(cos(b.yaw - a)),
        q = Math.abs(sin(b.yaw - a));
      return Math.abs(dx * c - dz * n) < S.size[0] / 2 + b.hl * t + b.hw * q + 0.6 && Math.abs(dx * n + dz * c) < S.size[1] / 2 + b.hl * q + b.hw * t + 0.25; // prettier-ignore
    });
  if (!there.length || there.some((b) => b.ride.from === 'stand' || !b.ride.id)) return false;
  for (const b of there) {
    const i = stands.indexOf(take(b.ride));
    if (i >= 0) stands.splice(i, 1);
  }
  return true;
}
// leaning on it from the pavement, by the front, so that the way in is free
function driver(s, kx, kz, hx, hz) {
  const out = s.S.size[1] / 2 + 0.3,
    on = s.S.size[0] * 0.18,
    [E, N] = toCountry(s.x + kx * out + hx * on, s.z + kz * out + hz * on);
  return play.folk?.put?.({ id: 'first driver', E, N, yaw: atan2(-kx, kz), role: 'driver', act: 'lean' }) ?? null;
}

/** Nobody who has just got in is told how to get out */
export const settling = () => first.on && driven < 30;
/** Until the first ride is over only things to ride are offered: beside the tuk-tuk that one alone, and whoever walks past it to take a car out of the
 * traffic reads what E does there as well. Not where one begins, 11 m from it: a bus that stops there is not what the line speaks of */
export const allowed = (o) => {
  if (!first.on || !!play.ride || ['ride', 'wait', 'metro'].includes(o?.id)) return true; // (a train, for whoever has gone to a platform instead)
  const d = tuk ? hypot(tuk.E - H.me.E, tuk.N - H.me.N) : 0;
  if (d < 6) been = true;
  if (d < 6) return !!tuk && o?.id === 'in' && (!o.of || o.of.v === tuk.s);
  return !!tuk && ['in', 'wave'].includes(o?.id) && first.step === 'ride' && d > (been ? 10 : 17);
};

// ---- which of the three is shown ----
function show(step) {
  first.step = step;
  const { S } = H,
    how = hands.kind,
    LONG = 3600; // gone when it is done, see S.moving()
  S.root.classList.toggle('show-walk', step === 'walk');
  S.root.classList.toggle('show-gas', step === 'go');
  // it stays until the tuk-tuk can be got into, and until it drives
  if (step === 'go') said = t(how === 'touch' ? 'first_hold' : aim ? 'first_ride' : 'first_drive', { name: aim ? own(aim) : '' });
  else said = tuk ? t('first_walk') : '';
  S.line(said, LONG);
  S.keys(null);
  const W = ['W', 'A', 'S', 'D'];
  if (step === 'walk') {
    if (how === 'pad') S.keys([[[t('stick_l')], t('h_walk')], [[t('stick_r')], t('h_look')]], LONG); // prettier-ignore
    else if (how === 'keys') S.keys([[W, t('h_walk')], [[t('mouse')], t('h_look')]], LONG); // prettier-ignore
  }
  if (step === 'go') {
    if (how === 'pad') S.keys([[['RT'], t('gas')]], LONG);
    else if (how !== 'touch') S.keys([[W, t('h_drive')]], LONG);
  }
}
/** The hands have changed: what is shown is shown for the others */
export const hand = () => first.on && first.placed && show(first.step);
function ride() {
  const { me } = H;
  let least = 3000;
  // out and in again, or into another one: it stays the same place
  for (const s of aim ? [] : SIGHTS) {
    const d = hypot(s.E - me.E, s.N - me.N);
    if (d > 250 && d < least) ((least = d), (aim = s));
  }
  if (aim) lead(aim.E, aim.N, { en: aim.en, th: aim.th }, me, 'tuktuk', { near: 60, quiet: true });
  if (tuk?.driver) (tuk.driver.act(null), tuk.driver.face(me.E, me.N));
  driven = waits = sat = 0;
  show('go');
}
/** That was it, whichever way it ended: from now on everything is as for the others */
export function over() {
  if (!first.on) return;
  first.on = false;
  for (const k of ['first', 'could', 'how-foot-touch', 'how-drive-touch', 'how-foot-keys', 'how-drive-keys', 'how-foot-pad', 'how-drive-pad']) once(k); // prettier-ignore
  H.S.root.classList.remove('first', 'show-walk', 'show-gas');
  // the hint for the walk or the ride has had its time; what others have said since stays
  if (said && !H.hud.story && H.S.root.querySelector('.h-line')?.textContent === said) H.S.line('', 0);
  // what it had hidden comes one after the other, so that each is seen to come
  const { classList } = H.S.root;
  for (const [k, s] of LATER) (classList.add('no-' + k), setTimeout(() => classList.remove('no-' + k), s * 1000));
}
/** Ten times a second; dt: seconds since the last time */
export function tick(dt) {
  if (!first.on) return;
  const { me, S, hud } = H;
  if (hud.story) return over();
  if (play.mode === 'drive' && play.ride) first.placed = true;
  if (!first.placed) return;
  if (play.mode === 'fly' || play.mode === 'map' || play.mode === 'aboard') return over(); // (aboard: somebody else drives)
  if (play.ride) {
    if (first.step !== 'go') ride();
    if (play.mode !== 'drive' || play.ride.way < 1) return;
    driven += me.speed * min(dt, 0.2);
    if (driven > 4 && S.root.classList.contains('show-gas')) (S.root.classList.remove('show-gas'), S.line('', 0));
    // There, or a good stretch driven, or a minute gone, or at the first red light: that is half a minute with nothing to do, just the time for a stamp, a name
    // and the radio. The way to the sight goes on being shown
    sat += min(dt, 0.2);
    waits = me.speed < 0.6 ? waits + min(dt, 0.2) : 0;
    if ((aim && !way.goal && driven > 4) || driven > 300 || sat > 60 || (driven > 50 && waits > 3)) over();
    return;
  }
  if (first.step === 'go') {
    // out again: after a few metres it was a mistake, else that was the ride
    if (driven > 60) return (aim && way.goal && stop(), over());
    if (way.goal) stop();
    if (tuk?.s) [tuk.E, tuk.N] = toCountry(tuk.s.x, tuk.s.z);
    return show('ride');
  }
  from ??= [me.E, me.N];
  const gone = hypot(me.E - from[0], me.N - from[1]);
  if (first.step === 'walk' && gone > 2.5) show('ride');
  // somebody who has asked for the way to a place of their own knows what they want
  if (way.goal) return over();
  // nothing to ride here, or somebody who has other plans
  if (!tuk ? gone > 12 : hypot(tuk.E - me.E, tuk.N - me.N) > 90) return over();
  // now the button says it
  if (first.step === 'ride' && !near && allowed(play.offer)) ((near = true), S.line('', 0));
  // past it: said again, before one is lost
  if (first.step === 'ride' && near && hypot(tuk.E - me.E, tuk.N - me.N) > 12 && !allowed(play.offer))
    ((near = false), show('ride'));
  // the driver looks up when one comes
  if (tuk?.driver && !tuk.seen && hypot(tuk.E - me.E, tuk.N - me.N) < 5) {
    tuk.seen = true;
    tuk.driver.act(null);
    tuk.driver.face(me.E, me.N);
  }
}

// ---- who may be spoken to ----
const REACH = 2.5,
  AHEAD = cos((50 * PI) / 180),
  FLEE = new Set(['startle', 'fist']);
let held = null, // the one whose name stands there
  seen = 0, // when they were last where one can speak to them
  next = null,
  since = 0;
/** Only somebody one stands before; a name stays until that person has been gone for a second, and nobody is offered who only hurries past */
export function pick(minds, now = performance.now()) {
  if (first.on || play.mode !== 'foot') return null;
  const { me } = play,
    sx = sin(me.yaw),
    sz = -cos(me.yaw);
  let best = null,
    least = 1e9,
    there = false;
  for (const p of minds) {
    if (p.mute || (p.act && FLEE.has(p.act))) continue;
    const dx = p.x - me.x,
      dz = p.z - me.z,
      d = hypot(dx, dz);
    if (d > REACH || dx * sx + dz * sz < d * AHEAD) continue;
    if (p !== held && p.speed > 0.3 && dx * sin(p.yaw) - dz * cos(p.yaw) > 0) continue; // a back that walks away
    if (p === held) there = true;
    if (d < least) ((least = d), (best = p));
  }
  if (there) seen = now;
  if (held && now - seen < 1000) return held;
  held = null;
  if (best !== next) ((next = best), (since = now));
  if (best && now - since > 350) ((held = best), (seen = now));
  return held;
}
let wrapped = null;
/** js/th/folk/index.js offers whom its own near() finds: it is asked through this one */
export function choosy(folk) {
  if (!folk?.near || wrapped === folk) return;
  wrapped = folk;
  folk.near = () => (folk.minds ? pick(folk.minds) : null);
}
