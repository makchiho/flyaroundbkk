// What a car runs over: js/th/roadside tells of each thing once when it is hit ('knock') and when it comes down again ('clatter').
//   e = { what, stuff, x, y, z, mass, speed }     stuff: plastic wood metal glass cloth leaves clay water; kilos; metres a second
// Others tell of 'crash' (two cars: { x, y, z, mass, speed, into }), of people who are knocked over ('struck') and who jump aside ('dodge'):
//   { x, y, z, who: 'man' | 'woman', speed }     a thud, and somebody who is surprised. Nobody here is ever in pain
const { min, max, exp } = Math,
  cl = (x, a, b) => max(a, min(b, x));
const HIT = { glass: 'glass', water: 'splash.small' },
  FALL = { glass: 'bottles', clay: 'hit.clay', cloth: 'hit.cloth', leaves: 'hit.leaves', water: 'splash.small' },
  SOFT = { clay: 0.35, cloth: 0.4, leaves: 0.4 }; // these have no fall of their own: it is the blow, played softer
const MOST = 7, // voices begun within
  WINDOW = 0.3; // so many seconds. A whole market stall is a heap of sounds, not forty of them
/** which sound a thing makes, how loud and how deep: { name, gain, pitch }, or null when nobody would hear it */
export function voice(event, { stuff, mass = 8, speed = 5 }) {
  const down = event === 'clatter',
    own = /^(plastic|wood|metal)$/.test(stuff),
    name = down ? (FALL[stuff] ?? 'fall.' + (own ? stuff : 'plastic')) : (HIT[stuff] ?? 'hit.' + (own || SOFT[stuff] ? stuff : 'plastic')), // prettier-ignore
    kilos = cl(mass || 1, 0.3, 400),
    gain = (cl(speed || 0, 0, 40) / (down ? 5 : 11)) ** 0.9 * (kilos / 8) ** 0.22 * (down ? (SOFT[stuff] ?? 1) : 1);
  return gain < 0.06 ? null : { name, gain: min(gain, 2.2), pitch: cl((8 / kilos) ** 0.14, 0.55, 1.5) };
}
/** and what all of them together sound like: [{ name, gain, pitch }, ...] */
export function voices(event, e) {
  const speed = cl(e.speed || 0, 0, 40);
  if (event === 'crash') {
    // one of a row of parked scooters goes over: plastic first, then the engine and the stand on the ground
    if (e.into === 'fall') return [{ name: 'hit.plastic', gain: 0.55, pitch: 0.8 }, { name: 'fall.metal', gain: 1.5, pitch: 0.7, delay: 0.05 }]; // prettier-ignore
    if (speed < 0.8 || e.into === 'person') return []; // who is hit is told by themselves
    if (e.into === 'bike') return [{ name: 'bump', gain: cl(speed / 9, 0.15, 1), pitch: 1.3 }, { name: 'hit.metal', gain: cl(speed / 9, 0.15, 1.3), pitch: 0.95 }]; // prettier-ignore
    const pitch = cl((1200 / (e.mass || 1200)) ** 0.25, 0.7, 1.5),
      L = [
        speed > 7
          ? { name: 'bump.big', gain: min(1.3, speed / 14), pitch }
          : { name: 'bump', gain: cl(speed / 7, 0.15, 1.1), pitch },
      ];
    if (speed > 6) L.push({ name: 'glass', gain: min(1, speed / 16), pitch: 1 });
    if (e.into === 'tree') L.push({ name: 'hit.wood', gain: min(1.2, speed / 10), pitch: 0.7 });
    if (e.into === 'rail') L.push({ name: 'hit.metal', gain: min(1.4, speed / 9), pitch: 0.75 });
    return L;
  }
  const who = /^(f|w|girl)/.test(e.who?.sex ?? e.who) ? 'woman' : 'man';
  if (event === 'dodge') return [{ name: 'yelp.' + who, gain: 0.8, pitch: 1 }];
  if (event === 'struck')
    return [
      { name: 'body.fall', gain: 1 + min(1, speed / 12), pitch: 0.9 },
      { name: 'oh.' + who, gain: 2, pitch: 1, delay: 0.06 },
    ];
  const v = voice(event, e);
  return v ? [v] : [];
}
export class Crash {
  // play(name, how): js/mod/sound.js; small: a phone, which gets half as many at once
  constructor(play, small = false) {
    Object.assign(this, { play, small, most: small ? 4 : MOST, begun: [], last: new Map(), turn: new Map() });
  }
  /** t: seconds. -> whether it was played */
  hear(event, e, t) {
    if (event === 'knock' && e.what === 'person') event = 'struck';
    if (event === 'struck') {
      // two parts of the game may tell of the same fall
      const o = this.fell;
      if (o && t - o.t < 0.4 && Math.hypot(o.x - e.x, o.z - e.z) < 1.5) return false;
      this.fell = { t, x: e.x, z: e.z };
    }
    const all = voices(event, e);
    let any = false;
    for (const v of all) any = this.one(v, e, t) || any;
    return any;
  }
  one(v, e, t) {
    this.begun = this.begun.filter((q) => t - q < WINDOW);
    // somebody who is hit in the middle of a falling stall is heard all the same
    const body = /^(body|oh|yelp)/.test(v.name);
    if (this.begun.length >= this.most && !body) return false;
    // ten cones in one frame are one blow: the second of a kind has to be nearly as hard as what still rings of the first
    const was = this.last.get(v.name),
      rings = was ? was.gain * exp((was.t - t) / 0.09) : 0;
    if (v.gain < rings * 0.8 || (was && t - was.t < 0.025)) return false;
    this.last.set(v.name, { t, gain: v.gain });
    this.begun.push(t);
    // one after the other, so that the same is never heard twice in a row
    const k = ((this.turn.get(v.name) ?? -1) + 1) % held(v.name, this.small);
    this.turn.set(v.name, k);
    this.play(v.name, {
      x: e.x,
      y: e.y,
      z: e.z,
      k,
      gain: v.gain,
      pitch: v.pitch,
      delay: v.delay,
      vary: 0.12,
      bus: /^(oh|yelp)/.test(v.name) ? 'voices' : 'vehicles',
    });
    return true;
  }
}
/** what a driver may need the next moment, so that the first blow does not come late: how many of each a phone holds. A computer holds twice as many */
export const READY = {
  'hit.plastic': 2,
  'hit.metal': 2,
  'hit.wood': 2,
  'hit.clay': 1,
  'hit.cloth': 1,
  'hit.leaves': 1,
  'fall.plastic': 2,
  'fall.metal': 2,
  'fall.wood': 1,
  bump: 2,
  'bump.big': 2,
  glass: 2,
  scrape: 0.5, // it is long, and one is enough
  'body.fall': 1,
  'oh.man': 2,
  'oh.woman': 2,
};
export const held = (name, small) => (READY[name] ? Math.ceil(READY[name] * (small ? 1 : 2)) : 99);
