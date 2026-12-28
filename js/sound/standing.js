// What the famous places give to hear (rows.sounds of a place of js/th/): which sounds of the bank a kind means, and when.
//   sounds(kind, r)              -> [{ name, when(h, wet) 0..1, every: seconds or 0 for one that goes on, gain }]
//   strikes(key, every, t0, t1)  -> the numbers of the turns that begin between two moments of the clock, the same for every player
// A kind may also be any name of js/sound/names.md, for whoever wants exactly that sound. Knows nothing of Web Audio.
import { dice } from '../play/online/clock.js';
const { min, max, floor, cos, PI, abs } = Math,
  cl = (x) => max(0, min(1, x)),
  about = (mid, wide) => (h) => {
    const d = ((h - mid + 36) % 24) - 12;
    return abs(d) >= wide ? 0 : 0.5 + 0.5 * cos((PI * d) / wide);
  },
  sum =
    (...f) =>
    (h, wet) =>
      cl(f.reduce((s, q) => s + (typeof q === 'number' ? q : q(h, wet)), 0)),
  always = () => 1,
  dawn = about(6.2, 1.8),
  day = (h) => cl((h - 5.4) / 0.8) * cl((18.8 - h) / 0.8),
  cool = (h) => day(h) * (1 - 0.65 * about(13, 2.6)(h)), // in the heat of noon the birds sit still
  night = (h) => 1 - day(h),
  evening = (h) => (h < 12 ? 0 : cl((h - 16) / 1.2) * cl((23.4 - h) / 1)),
  open = (h) => cl((h - 5.8) / 1) * cl((19.5 - h) / 1),
  // the monks chant in the morning and towards evening; in between a temple is quiet
  service = sum(about(5.6, 1.6), about(17.7, 1.9)),
  late = (h) => (h > 12 ? cl((h - 18.5) / 2) : cl((3.4 - h) / 1.2)),
  ghosts = (h) => ((h > 9.5 && h < 11) || (h > 15.4 && h < 17.6) ? 1 : 0), // SHOW of js/th/dan-sai
  dinner = (h) => cl((h - 16.3) / 0.8) * cl((22.7 - h) / 0.7),
  go = (name, when = always, gain = 1) => ({ name, when, gain, every: 0 }),
  now = (name, every, when = always, gain = 1) => ({ name, when, gain, every });
/* prettier-ignore */
export const KINDS = {
  // temples
  bell: () => [now('temple.bell', 45, sum(0.55, about(17.5, 2)), 0.7)],
  // a great bell in a tower by a river, heard on the other bank: as loud as the others beside it, but it carries (give it r: 160)
  'far bell': () => [{ ...now('temple.bell', 45, sum(0.55, about(17.5, 2)), 0.8), ref: 60 }],
  bells: () => [go('temple.chimes')],
  'beach bar': () => [], // the radio of the bar and its bottles (beach.js), from half past nine in the morning to one at night
  'street music': () => [], // guitars in the evening, { n: 3 } with a drum or one alone (buskers.js)
  wild: () => [], // houses in the wild: no town noises, no birds of the plain (place.js)
  still: () => [], // a court behind walls and trees: the street and the houses round it are soft there (place.js)
  gong: () => [now('temple.gong', 90, sum(0.4, service), 0.7)],
  // a shrine of Chinese families: the box of sticks somebody shakes until one falls out, the two wooden halves that are thrown for an answer, the big bell
  'chinese shrine': () => [now('sticks.shake', 31, sum(day, evening)), now('blocks.fall', 23, sum(day, evening)), now('temple.gong', 140, sum(day, evening), 0.4), now('talk.woman', 34, sum(day, evening), 0.5)],
  drum: () => [now('temple.drum', 70, sum(0.3, about(11, 0.6), about(18.5, 0.8)), 0.7)],
  chant: () => [go('temple.chant', service, 0.9)],
  // people
  market: () => [go('crowd.market', open), go('crowd.night', evening, 0.7), now('vendor.call', 19, open, 0.8), now('talk.woman', 8, sum(open, evening), 0.8), now('mortar', 16, open, 0.7), now('knife', 11, open, 0.7)],
  // Pak Khlong Talat never closes, and most is sold between midnight and dawn
  'flower market': () => [go('crowd.market', sum(0.45, late, (h) => 0.55 * about(4, 3)(h)), 0.8), now('talk.woman', 7), now('talk.man', 13), now('knife', 11), now('laugh.woman', 45), now('vendor.call', 38, always, 0.5)],
  'night market': () => [go('crowd.night', evening), go('fry', evening, 0.8), now('wok.clank', 9, evening), now('vendor.call', 23, evening, 0.7), now('laugh.woman', 26, evening, 0.7)],
  crowd: () => [go('crowd.hall', sum(open, evening)), now('talk.man', 12, open), now('talk.woman', 11, open), now('laugh.child', 40, day)],
  // a street where people go out at night, until three in the morning
  'party street': () => [go('crowd.night', late, 1.8), now('laugh.woman', 9, late, 1.3), now('laugh.man', 11, late, 1.3), now('shout.man', 40, late, 0.5), now('shout.woman', 60, late, 0.4), now('crowd.cheer', 50, late, 0.35)],
  kitchen: () => [go('fry', sum(open, evening)), now('wok.clank', 8, sum(open, evening)), now('mortar', 14, open), now('knife', 9, open)],
  // a kitchen on a raft with tables under bulbs: quiet by day, full from the late afternoon on (the guests of js/th/ayutthaya/banks.js)
  'river kitchen': () => [go('water.lap', always, 0.6), go('crowd.night', dinner, 0.45), go('fry', dinner, 0.5), now('plates', 5, dinner), now('talk.woman', 9, dinner), now('talk.man', 11, dinner), now('wok.clank', 13, dinner, 0.8), now('laugh.woman', 37, dinner, 0.6), now('laugh.man', 53, dinner, 0.6)],
  // salo, sueng and drums on a mat in the street, at a dinner, at a fair
  'shadow play': () => [], // band and voices of the shadow theatre, 19 to 23 h (shadow.js); z of the place is where the audience sits
  'northern band': () => [go('band.north', sum(open, evening))],
  // Phi Ta Khon at Dan Sai, when they dance there: the drummers, and the bells at the hips of the ghosts
  'ghost drums': () => [go('dance.ghosts', ghosts)],
  'ghost bells': () => [go('dance.bells', ghosts)],
  // the two giants of bamboo that lead them: a stick with bells and a string of tins
  'giant bells': () => [go('dance.giants', ghosts)],
  // the candles of Ubon on their evenings: three long drums and small cymbals before every wagon; the place says on which days
  'candle drums': () => [go('dance.candles', (h) => (h > 17.6 && h < 22.2 ? 1 : 0))],
  // the same drums before the rockets of honour of Yasothon, by day
  'rocket drums': () => [go('dance.candles', (h) => (h > 9 && h < 17.6 ? 1 : 0))],
  school: () => [go('crowd.school', sum(about(7.8, 0.6), about(12.2, 1), about(15.6, 0.8)))],
  station: () => [now('station.speaker', 50, sum(open, evening)), now('station.chime', 100, sum(open, evening))],
  // water
  // so named are also beaches, rivers and lakes: they are wide, and lap; the waves themselves come from the shore (surf() in js/mod/sound.js)
  water: (r) => (r >= 50 ? KINDS.canal() : KINDS.stream()),
  waterfall: () => [go('water.fall')],
  // a wood fire in the mouth of a kiln, from dusk to dawn as js/th/sangkhalok lights it
  fire: () => [go('fire.kiln', (h) => (h >= 17.3 || h < 6.3 ? 1 : 0))],
  // a thin skin of water over a wide rock
  'water film': () => [go('water.film')],
  stream: () => [go('water.stream')],
  canal: () => [go('water.lap')],
  fountain: () => [go('water.stream', always, 0.7)],
  surf: () => [now('sea.wave', 7, always, 0.8), go('water.lap', always, 0.6)],
  // a sea that lies too far off to see its waves: r reaches to where one listens
  'far sea': () => ['sea.far', 'sea.swell'].map((n) => ({ ...go(n), ref: 100 })),
  // rock full of holes: the wind over their rims, water that moves a little at the bottom, a drop now and then
  // what one walks on, for the steps of all: boards of js/play/solid.js sound as this within r (js/mod/sound.js)
  'bamboo floor': () => [],
  'old planks': () => [],
  'wet rock': () => [],
  // the village loudspeakers begin twenty minutes later and 8 dB softer: js/sound/masts.js
  'soft masts': () => [],
  // soup in a big pot, bowls, plastic stools on stone
  'noodle shop': () => [go('pot.simmer', open), now('ladle.pot', 12, open), now('wok.clank', 21, open, 0.5), now('stool.drag', 17, open), now('talk.woman', 26, open, 0.8), go('radio.news', open, 0.7)],
  'wind pump': () => [go('wind.pump')],
  'salt birds': () => [now('bird.stilt', 11, cool), now('bird.wader', 8, cool)],
  hollows: () => [go('wind.hollow'), go('water.lap', always, 0.4), now('drip', 7, always, 1.2)],
  drip: () => [now('drip', 3)],
  // animals
  birds: () => [now('bird.bulbul', 13, sum(dawn, (h) => 0.45 * cool(h))), now('bird.dove', 21, sum(dawn, (h) => 0.5 * cool(h)), 0.9), now('bird.myna', 24, cool, 0.9), now('bird.koel', 47, sum(dawn, about(17.5, 1.6), (h) => 0.25 * cool(h)), 0.7), now('bird.owl', 70, night, 0.7)],
  'mountain birds': () => [now('bird.forest', 14, sum(dawn, (h) => 0.5 * cool(h))), now('bird.hill', 34, cool, 0.8), now('bird.bulbul', 29, sum(dawn, (h) => 0.3 * cool(h)), 0.7), now('bird.owl', 90, night, 0.6)],
  pigeons: () => [now('bird.dove', 9, day), now('bird.flap', 21, day)],
  forest: () => [now('bird.forest', 11, sum(dawn, (h) => 0.5 * cool(h))), now('bird.barbet', 28, cool), now('bird.hill', 31, cool), now('gecko.tokay', 60, night), go('cicada.forest', sum(about(18.3, 1), (h) => 0.35 * day(h)), 0.7)],
  cicadas: () => [go('cicada.noon', sum(about(12.5, 4), about(18.3, 1)))],
  crickets: () => [go('cricket', night)],
  frogs: () => [go('frog.paddy', (h, wet) => cl(night(h) * (0.4 + wet))), now('frog.tree', 13, night)],
  monkeys: () => [now('monkey.chatter', 17, day)],
  elephants: () => [now('elephant.rumble', 34, always, 0.8), now('elephant.trumpet', 210, day, 0.6)],
  dogs: () => [now('dog.bark', 55, always, 0.7)],
  rooster: () => [now('bird.rooster', 40, sum(about(5.2, 2), (h) => 0.2 * day(h))), now('bird.hen', 23, day)],
  // things
  wind: () => [go('wind.high')],
  leaves: () => [go('wind.leaves')],
  bamboo: () => [now('bamboo', 12), go('wind.leaves', always, 0.6)],
  boats: () => [now('water.stroke', 9, day), go('water.lap', always, 0.7)],
  tv: () => [go('tv', sum(open, evening))],
};
const known = new Map();
/** names: the bank as the desk knows it, { name: { loop } } */
export function sounds(kind, r = 40, every = 0, names = {}) {
  const key = `${kind}|${r}|${every}`;
  let a = known.get(key);
  if (a) return a;
  if (KINDS[kind]) a = KINDS[kind](r);
  else if (names[kind]) a = [names[kind].loop ? go(kind) : now(kind, 20)];
  else return [];
  // a place that says how often means its bell or its birds, not each of a market's noises
  if (every) a = a.map((s) => (s.every ? { ...s, every: a.filter((q) => q.every).length > 2 ? s.every : every } : s));
  known.set(key, a);
  return a;
}
/** key: a number of its own for each source; the turns are uneven, as if somebody did it by hand */
export function strikes(key, every, t0, t1) {
  const out = [],
    a = floor(t0 / every) - 1,
    b = floor(t1 / every);
  for (let n = a; n <= b; n++) {
    const at = (n + 0.15 + 0.7 * dice(key, n, 3)) * every;
    if (at >= t0 && at < t1) out.push(n);
  }
  return out;
}
