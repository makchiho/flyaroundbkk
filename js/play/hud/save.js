// What the player has: money, stamps, pins, settings. Kept on the device and nowhere else.
const KEY = 'thailand-1';
const NEW = {
  baht: 320,
  earned: 0,
  stamps: {}, // id of a province or place -> day it was stamped, as 2026-12-26
  cards: {}, // postcards whose picture was taken
  food: {}, // street food found: id -> day
  finds: {}, // things found at the famous places: 'place/point' -> [day, English, Thai]
  pins: [], // [E, N, name]
  garage: ['tuktuk'],
  best: {}, // time trials: id -> seconds
  done: {}, // kind of job -> how often
  told: {}, // hints that have been given once
  who: null, // the person one plays, by id (js/play/hud/who.js)
  wear: null, // the outfit, by id (js/play/hero)
  last: null, // [E, N, yaw, mode, ride]: where to go on
  set: {
    lang: '', // '' follows the browser
    graphics: 'auto', // 'auto' | 'high' | 'middle' | 'low'
    calm: false,
    invert: false,
    look: 1, // how fast the view turns
    steer: 'stick', // on a phone: 'stick' | 'tilt'
    pedals: 'buttons', // 'buttons' | 'stick'
    units: 'km',
    mini: true,
    line: true, // the way drawn on the road
    buzz: true, // the phone or gamepad shakes
    radio: true, // it plays when one gets in
    station: 'lukthung', // js/play/radio/list.js
    loud: 0.7,
  },
};
const fresh = () => JSON.parse(JSON.stringify(NEW));
function read() {
  const n = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k in n) if (k !== 'set' && s[k] !== undefined && s[k] !== null) n[k] = s[k];
    for (const k in n.set) if (typeof s.set?.[k] === typeof n.set[k]) n.set[k] = s.set[k];
  } catch {} // private windows and full disks: play on without
  return n;
}
export const kept = read();
let due = 0;
const write = () => {
  due = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {}
};
/** Something has changed: written down a moment later, once for many changes */
export const keep = () => (due ||= setTimeout(write, 400));
globalThis.addEventListener?.('pagehide', () => due && (clearTimeout(due), write()));
export const today = () => new Date().toISOString().slice(0, 10);
const ears = [];
/** f(baht now, change, why) */
export const onMoney = (f) => ears.push(f);
export const purse = {
  get has() {
    return kept.baht;
  },
  add(baht, why = '') {
    baht = Math.round(baht);
    kept.baht = Math.max(0, kept.baht + baht);
    if (baht > 0) kept.earned += baht;
    keep();
    ears.forEach((f) => f(kept.baht, baht, why));
  },
  pay(baht, why) {
    if (kept.baht < baht) return false;
    this.add(-baht, why);
    return true;
  },
};
/** True the first time it is asked for a name, and never again on this device */
export const once = (name) => {
  if (kept.told[name]) return false;
  kept.told[name] = 1;
  keep();
  return true;
};
export const forget = () => {
  Object.assign(kept, fresh(), { set: kept.set });
  write();
};
