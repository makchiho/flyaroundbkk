// What a car runs over: js/th/roadside tells of each thing once when it is hit ('knock') and when it comes down again ('clatter').
//   e = { what, stuff, x, y, z, mass, speed }     stuff: plastic wood metal glass cloth leaves clay water; kilos; metres a second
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
export class Crash {
  // play(name, how): js/mod/sound.js; small: a phone, which gets half as many at once
  constructor(play, small = false) {
    Object.assign(this, { play, most: small ? 4 : MOST, begun: [], last: new Map() });
  }
  /** t: seconds. -> whether it was played */
  hear(event, e, t) {
    const v = voice(event, e);
    if (!v) return false;
    this.begun = this.begun.filter((q) => t - q < WINDOW);
    if (this.begun.length >= this.most) return false;
    // ten cones in one frame are one blow: the second of a kind has to be nearly as hard as what still rings of the first
    const was = this.last.get(v.name),
      rings = was ? was.gain * exp((was.t - t) / 0.09) : 0;
    if (v.gain < rings * 0.8 || (was && t - was.t < 0.025)) return false;
    this.last.set(v.name, { t, gain: v.gain });
    this.begun.push(t);
    this.play(v.name, { x: e.x, y: e.y, z: e.z, gain: v.gain, pitch: v.pitch, vary: 0.12, bus: 'vehicles' });
    return true;
  }
}
/** what a driver may need the next moment, so that the first blow does not come late */
export const READY = ['hit.plastic', 'hit.metal', 'hit.wood', 'bump'];
