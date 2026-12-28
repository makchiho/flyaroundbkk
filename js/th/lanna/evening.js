// The evening of the full moon of November, on any day: Yi Peng in Chiang Mai, Loy Krathong in Sukhothai; and the afternoon on which the ghosts of
// Dan Sai go round, the candles of Ubon, and the first morning of the year at Pha Taem (an entry may have its own `hour`, `line` and `next`). It is a night or two in the year, and
// nobody should have to wait for it. Whoever goes there has half past seven of that evening, with the date and the moon it really has, for
// themselves alone; until they leave the town, sleep, begin a story, or go back at the same spot.
//
//   offer(P, id, spots)          the place offers it at each [x, z, y] (its own metres), and there the way back; in the page only: from a tick
//   evenings                     { ping: {...}, 'sa-si': {...} }: name, line, each { en, th }, E, N
//   go(id, { quiet })            to that evening, from anywhere: a promise, true once the eyes are open there. quiet: no words, and a story may be on
//                                with: true it was friends who asked; then it throws when it cannot be
//   back()                       to the day and the hour it was, the clock having run on meanwhile
//   now()                        null or { id, day, date: { en, th } }
// Others hear of it: play.on('evening', (now or null, mine) => {}), mine: false when it came from friends (go(id, { with: true })).
import * as E from '../../engine.js';
import { play } from '../../play/index.js';
import { clock } from '../../play/online/clock.js';
import { hooks } from '../../hooks.js';
import { geo, toCountry } from '../../land/frame.js';
import { dayOf } from '../../sky/almanac.js';
import { here } from '../../sky/index.js';
import { fullMoon } from './yipeng.js';
import { next as ghosts } from '../dan-sai/feast.js';
import { next as candles } from '../ubon-candles/day.js';
import { next as rockets } from '../yasothon-rockets/day.js';
const { hypot, max, min } = Math;
export const HOUR = 19.5;
const add = (o) => (([o.E, o.N] = geo(o.lon, o.lat)), o);
// town: metres round it that still belong to the evening
export const evenings = {
  ping: add({ lon: 99.004123, lat: 18.787238, town: 9000, name: { en: 'Yi Peng', th: 'ยี่เป็ง' }, say: { en: 'Go to the evening of Yi Peng', th: 'ไปคืนยี่เป็ง' } }), // prettier-ignore
  'sa-si': add({ lon: 99.701338, lat: 17.019723, town: 5000, name: { en: 'Loy Krathong', th: 'ลอยกระทง' }, say: { en: 'Go to the evening of Loy Krathong', th: 'ไปคืนลอยกระทง' } }), // prettier-ignore
  'dan-sai': add({ lon: 101.1490774, lat: 17.2745174, town: 2500, hour: 16, name: { en: 'Phi Ta Khon', th: 'ผีตาโขน' }, say: { en: 'Go to the day of the ghosts', th: 'ไปวันงานผีตาโขน' }, line: { en: 'The feast of the masked ghosts', th: 'งานบุญหลวง' }, next: () => dated(ghosts()) }), // prettier-ignore
  'pha-taem': add({ lon: 105.50932, lat: 15.39765, town: 2500, hour: 6.15, name: { en: 'The first sunrise of the year', th: 'ตะวันแรกของปี' }, say: { en: 'Go to the first sunrise of the year', th: 'ไปรับตะวันแรกของปี' }, line: { en: 'New Year', th: 'ปีใหม่' }, next: () => dated(newYear(clock.date())) }), // prettier-ignore
  ubon: add({ lon: 104.861209, lat: 15.229938, town: 2500, hour: 18.6, name: { en: 'The candles of Ubon', th: 'แห่เทียนพรรษา' }, say: { en: 'Go to the evening of the candles', th: 'ไปคืนแห่เทียนพรรษา' }, line: { en: 'The full moon of July', th: 'คืนเพ็ญเดือนแปด' }, next: () => dated(candles()) }), // prettier-ignore
  yasothon: add({ lon: 104.151825, lat: 15.782788, town: 2500, hour: 15.6, name: { en: 'The rockets of Yasothon', th: 'บุญบั้งไฟยโสธร' }, say: { en: 'Go to the day of the rockets', th: 'ไปวันงานบุญบั้งไฟ' }, line: { en: 'The middle of May', th: 'กลางเดือนพฤษภาคม' }, next: () => dated(rockets()) }), // prettier-ignore
};
const line = { en: 'The full moon of November', th: 'คืนเพ็ญเดือนสิบสอง' };
for (const e of Object.values(evenings)) e.line ??= line;
const newYear = ({ year, month, day }) => dayOf(month === 1 && day === 1 ? year : year + 1, 1, 1);
const nextOf = (id) => evenings[id].next?.() ?? next(clock.date());
const hourOf = (id) => evenings[id].hour ?? HOUR;
/** for the card on the map: { day, date: { en, th }, time: '19:30' } of the next one */
export const when = (id) => ({
  ...nextOf(id),
  time: `${Math.floor(hourOf(id))}:${String(Math.round((hourOf(id) % 1) * 60)).padStart(2, '0')}`,
});
const MONTHS = 'ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.'.split(' ');
/** the next such evening from a day on, this one included: { day, date: { en, th } } */
export function next({ year, month, day }) {
  const from = dayOf(year, month, day);
  let full = fullMoon(year);
  if (full < from) full = fullMoon(year + 1);
  return dated(full);
}
const ENGLISH = 'January February March April May June July August September October November December'.split(' ');
function dated(day) {
  const d = new Date(Date.UTC(2000, 0, 1) + day * 864e5),
    [y, m, n] = [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()];
  return { day, date: { en: `${n} ${ENGLISH[m]} ${y}`, th: `${n} ${MONTHS[m]} ${y + 543}` } };
}
let on = null, // { id, day, date, was: { follow, hour, day, t }, quiet }
  busy = false,
  watch = null,
  last = null; // where one was a moment ago
export const now = () => (on ? { id: on.id, day: on.day, date: on.date } : null);

// ---- the eyes close and open again ----
let cloth = null;
const wait = (s) => new Promise((f) => setTimeout(f, s * 1000));
function lids(k, sec) {
  if (typeof document === 'undefined') return;
  if (!cloth) {
    cloth = document.createElement('div');
    cloth.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:4';
    document.body.append(cloth);
    void cloth.offsetWidth; // so that the first time is slow as well
  }
  cloth.style.transition = `opacity ${sec}s ease`;
  cloth.style.opacity = k;
}

// ---- the day and the hour ----
function set(id, quiet) {
  const { day, date } = nextOf(id),
    was = on?.was ?? { follow: E.following(), hour: E.hour, day: here.day, t: clock.time() };
  on = { id, day, date, was, quiet };
  // the hour first: by hand, or the clock of all would put its own date back
  E.setHour(hourOf(id));
  E.setDay(day);
  last = null;
  watch ??= setInterval(look, 500);
}
function unset() {
  if (!on) return;
  const { was, quiet } = on,
    mine = here.day === on.day && !E.following(); // else somebody else has set the clock since: a bed, a story, the page
  on = null;
  clearInterval(watch);
  watch = null;
  if (!mine) return;
  // it came with a story, and by now another one is on: that has its own hour already
  if (quiet && play.story?.run) return void E.setDay(was.day);
  const h = (was.hour + (clock.time() - was.t) / 3600) % 24;
  if (was.follow) E.followClock(true, h);
  else (E.setDay(was.day), E.setHour(was.hour));
}
const tell = (mine) => play.tell('evening', now(), mine);
/** is it still that evening? */
function look() {
  if (!on || busy) return;
  if (E.following() && performance.now() < on.sure && play.mode !== 'sleep')
    return void (E.setHour(hourOf(on.id)), E.setDay(on.day));
  const [e, n] = toCountry(play.me.x, play.me.z),
    { E: E0, N: N0, town } = evenings[on.id];
  if (play.story?.run && !on.quiet) {
    // a story begins, perhaps right here: in a blink it is the day it belongs to
    busy = true;
    lids(1, 0.3);
    return void setTimeout(() => {
      unset();
      busy = false;
      lids(0, 1.2);
      tell(true);
    }, 350);
  }
  if (E.following() || here.day !== on.day) return void (unset(), tell(true));
  // on the map one only looks about; the place where one stands stays the same
  if (play.mode === 'map') return void (last = null);
  const jumped = last && hypot(e - last[0], n - last[1]) > 1500;
  last = [e, n];
  if (hypot(e - E0, n - N0) < town) return;
  if (jumped) return void (unset(), tell(true));
  // on the road out of town the night passes over one's head, not in a blink
  busy = true;
  const { was } = on,
    to = (was.hour + (clock.time() - was.t) / 3600) % 24,
    d = (to - E.hour + 24) % 24,
    from = E.hour,
    t0 = performance.now();
  E.setDay(was.day);
  on.day = was.day;
  const turn = setInterval(() => {
    const k = min(1, (performance.now() - t0) / 8000);
    if (E.following()) return void (clearInterval(turn), (busy = false), unset(), tell(true)); // a bed, or the page
    E.setHour((from + d * k * k * (3 - 2 * k)) % 24);
    if (k < 1) return;
    clearInterval(turn);
    busy = false;
    unset();
    tell(true);
  }, 100);
}

// ---- there and back ----
const words = (date, { name, line: l }) => play.tell('hint', { en: `${name.en}, ${l.en[0].toLowerCase() + l.en.slice(1)}: ${date.en}`, th: `${name.th} ${l.th} ${date.th}` }, 7); // prettier-ignore
export async function go(id, { quiet = false, with: friends = false } = {}) {
  const e = evenings[id];
  if (on?.id === id && !busy) return true;
  if (!e || busy || (play.story?.run && !quiet)) {
    if (friends) throw new Error('evening: not now'); // whoever said yes for the player takes it back
    return false;
  }
  busy = true;
  try {
    // in a story it is a cut, not a sunset
    lids(1, quiet ? 0.6 : 1.6);
    await wait(quiet ? 0.7 : 1.7);
    const far = () => ((q) => hypot(q[0] - e.E, q[1] - e.N))(toCountry(play.me.x, play.me.z));
    set(id, quiet);
    if (play.mode === 'map' || play.mode === 'fly' || far() > 400) {
      if (play.jump) await play.jump(e.E, e.N, { mode: 'foot' });
      for (let i = 0; i < 40 && (play.mode !== 'foot' || far() > 400); i++) await wait(0.25);
      if (far() > 400) {
        unset();
        if (friends) throw new Error('evening: the way there failed');
        return false;
      }
    }
    // the sky is painted anew and the people of the evening come, behind closed eyes
    await wait(quiet ? 1.6 : 2);
    // the first steps on foot of a visit start the clock of everyday (js/ui.js): the evening has the last word
    if (E.following() || here.day !== on.day) (E.setHour(hourOf(on.id)), E.setDay(on.day));
    on.sure = performance.now() + 5000;
    lids(0, quiet ? 1 : 3);
    if (!quiet) words(on?.date ?? nextOf(id).date, e);
  } finally {
    lids(0, quiet ? 1 : 3);
    busy = false;
  }
  tell(!friends);
  return on?.id === id;
}
export async function back() {
  if (!on || busy) return false;
  busy = true;
  try {
    lids(1, 1.2);
    await wait(1.3);
    unset();
    await wait(1);
  } finally {
    lids(0, 2);
    busy = false;
  }
  tell(true);
  return true;
}

/** the place offers the evening at its spots, and there the way back; on the evening itself by the calendar there is nothing to offer */
export function offer(P, id, spots, r = 2.6) {
  const e = evenings[id];
  play.use('evening ' + id, (me, reach) => {
    if (busy || P.state !== 'on' || P.hidden || play.mode !== 'foot' || on?.quiet || (play.story?.run && !on)) return null;
    const [u, v] = P.toLocal(me.x, me.z);
    let d = 99;
    for (const [x, z, y] of spots) if (Math.abs(me.y - P.y0 - y) < 1.5) d = min(d, hypot(u - x, v - z));
    if (d > max(r, reach)) return null;
    if (on) return on.id !== id ? null : { id: 'evening', say: { en: 'Back to today', th: 'กลับสู่วันนี้' }, d, go: () => void back() };
    if (nextOf(id).day === here.day) return null;
    return { id: 'evening', say: e.say, d, go: () => void go(id) };
  });
}
play.evening = { evenings, go, back, now, next: (id = 'ping') => nextOf(id) };
