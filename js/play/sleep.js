// Sleep until dawn: beside a bed, a tent or a mat one can lie down, the sky turns over one's head, and it is twenty to six in the morning.
//
// A place says where in its place.js, as plain data:  beds: [[x, z, y, yaw], ...]
//   x, z: metres of the place, where one stands beside the bed: it is offered there, and there one gets up again; y: the floor, over the zero of the place;
//   yaw: what one looks at from there, a compass bearing in a place that is not turned (as in `arrive`)
//
// The hour belongs to this visitor alone: afterwards their clock runs on from dawn, as from any hour set by hand. Friends in one room see one sky,
// so with them it is only a nap: the eyes close for a moment and the clock stays as it is. Whoever goes to a room later comes back to the clock of all.
import { play } from './index.js';
import * as camera from './camera.js';
import * as solid from './solid.js';
import { site } from '../th/site.js';
import { list } from '../th/list.js';
import { zero } from '../th/index.js';
import { toCountry, toScene } from '../land/frame.js';
const { cos, hypot, min, sin, PI } = Math;
export const DAWN = 5 + 40 / 60,
  LONG = 6; // seconds one lies there
const NEAR = 1.7,
  UP = 0.44; // how far one looks up at first, radians
/** every bed of the country: { place, E, N, y, yaw in radians }; the places that have any are few */
export const beds = list
  .filter((p) => p.beds)
  .map((p) => {
    const s = site(p);
    return { id: p.id, reach: p.reach, E: s.E, N: s.N, of: p.beds.map(([x, z, y = 0, yaw = 0]) => ({ at: s.toCountry(x, z), y, yaw: (yaw * PI) / 180 - s.turn })) }; // prettier-ignore
  });
/** hours from h to the next dawn */
export const night = (h) => (((DAWN - h) % 24) + 24) % 24;
/** where the sun is after k (0..1) of the sleep that began at h: it starts and stops gently */
export const hourAt = (h, k) => (h + night(h) * k * k * (3 - 2 * k)) % 24;
const together = () => !!play.online?.room;
let E = null, // the engine
  mine = false; // this visitor has slept, and their clock is ahead
let now = null; // { bed, x, y, z, from: the hour, t, due, nap, dark }
let cloth = null;
function lids(k) {
  if (typeof document === 'undefined') return;
  if (!cloth) {
    if (!k) return;
    cloth = document.createElement('div');
    cloth.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:4';
    document.body.append(cloth);
  }
  cloth.style.opacity = k;
}
/** the bed somebody at x, y, z (scene metres) stands beside, or null */
export function beside(x, y, z, reach = NEAR) {
  const [e, n] = toCountry(x, z);
  let best = null;
  for (const p of beds) {
    if (hypot(p.E - e, p.N - n) > p.reach) continue;
    const y0 = zero(p.id);
    if (y0 === null) continue;
    for (const b of p.of) {
      const d = hypot(b.at[0] - e, b.at[1] - n);
      if (d < min(reach, best?.d ?? 9) && Math.abs(y0 + b.y - y) < 1) best = { ...b, d, id: p.id };
    }
  }
  return best;
}
play.use('bed', (me, reach) => {
  if (play.story?.run || !E) return null; // a story has its own hours
  if (mine && together()) {
    // whoever has slept and then joins friends sees the same hour as they do
    mine = false;
    if (E.following()) E.followClock();
  }
  const b = beside(me.x, me.y, me.z, min(reach, NEAR));
  if (!b) return null;
  const nap = together();
  if (!nap && (night(E.hour) < 0.4 || night(E.hour) > 22)) return null; // it is dawn, or early morning: one has only just got up
  return {
    id: 'bed',
    d: b.d,
    en: nap ? 'Lie down for a while' : 'Sleep until dawn',
    th: nap ? 'นอนพักสักครู่' : 'นอนถึงเช้า',
    say: nap ? { en: 'Lie down for a while', th: 'นอนพักสักครู่' } : { en: 'Sleep until dawn', th: 'นอนถึงเช้า' },
    go: () => play.enter('sleep', { bed: b, nap }),
  };
});
function wake() {
  const { nap, from } = now;
  if (!nap) {
    // got up before the time, or called away: it is as late as the sky says
    E.followClock(true, now.t >= LONG ? DAWN : hourAt(from, now.t / LONG));
    mine = true;
  }
  lids(0);
}
play.mode_('sleep', {
  start({ bed, nap }) {
    const [x, z] = toScene(...bed.at),
      y = zero(bed.id) + bed.y;
    now = { bed, nap, x, z, y: solid.ground(x, z, y + 0.4).y, from: E.hour, t: 0, due: 0 };
    Object.assign(play.me, { x, y: now.y, z, yaw: bed.yaw, vx: 0, vy: 0, vz: 0 });
    play.hero?.hide?.();
    camera.cut(bed.yaw);
  },
  step(dt) {
    const n = now;
    if (!n) return;
    [n.x, n.z] = toScene(...n.bed.at); // the frame of the scene may have moved
    Object.assign(play.me, { x: n.x, y: n.y, z: n.z });
    n.t += dt;
    // on one's back, the stars above; towards morning the look sinks to the horizon. What the player turns is added to it
    const sink = (t) => { const k = Math.max(0, min(1, (t / LONG - 0.45) / 0.5)); return UP * (1 - k * k * (3 - 2 * k)); }; // prettier-ignore
    camera.view.pitch += sink(n.t) - sink(n.t - dt);
    // a nap is dark most of the time; of a night one sees the stars go round between two blinks
    const a = min(1, n.t / 0.7), b = min(1, (LONG - n.t) / 0.7), shut = n.nap ? min(a, b) : 0.94 * (1 - min(1, Math.abs(n.t - 0.45) / 0.45)); // prettier-ignore
    lids(Math.max(0, shut).toFixed(2));
    if (!n.nap && (n.due -= dt) < 0) {
      n.due = 0.1;
      E.setHour(hourAt(n.from, min(1, n.t / LONG)));
    }
    if (n.t < LONG && !(n.t > 1 && play.input.use)) return;
    play.input.use = false;
    if (!n.nap) n.t = LONG; // whoever is impatient sleeps the rest at once
    const { nap } = n;
    play.enter('foot', { x: n.x, z: n.z, y: n.y, yaw: n.bed.yaw, sudden: true });
    if (!nap) play.tell('hint', { en: 'Twenty to six. The sky is getting light', th: 'ตีห้าสี่สิบ ฟ้าเริ่มสางแล้ว' }, 5);
  },
  stop() {
    if (now) wake();
    now = null;
    play.hero?.show?.();
  },
  camera() {
    if (!now) return null;
    const { x, y, z, bed } = now,
      k = now.t / LONG,
      up = y + 0.75 + 0.75 * k * k * (3 - 2 * k), // from lying to standing
      eye = [x + sin(bed.yaw) * 0.1, up, z - cos(bed.yaw) * 0.1];
    return { at: eye, eye, yaw: bed.yaw, pitch: UP, speed: 0, back: 1, up: 0, fov: 62, view: 'inside', clear: true };
  },
});
/** called by js/play/index.js once the page is there */
export function init(c) {
  E = c.E;
}
