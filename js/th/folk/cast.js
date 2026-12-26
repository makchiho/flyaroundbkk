// Who somebody is, read off the twelve numbers the crowd is drawn with (js/traffic/wardrobe.js), and what each role puts on. Node as well.
//
//   whoIs(row, at, seed, role, region)   -> { sex, age: 'child' | 'grown' | 'old', role, name: [Thai, English], seed, close }
//   dressFor(r, role, kind, act)         -> twelve numbers
//
// `close`: may be drawn with the detailed body (close.js). That body is for grown people only. Children and pupils, whatever their size,
// stay the simple figures of js/traffic/figure.js at every distance; whatever cannot be read with certainty counts as a child.
import { dress } from '../../traffic/wardrobe.js';
import { number as N } from '../../traffic/figure.js';
import { nameOf } from './names.js';

const part = (x, from, size) => Math.floor(x / from) % size;
/** the shapes, back from the numbers */
export function read(row, at = 0) {
  const [a, b, c] = [row[at], row[at + 1], row[at + 2]],
    build = Math.floor(row[at + 11] / 65536),
    name = (kind, i) => Object.keys(N[kind]).find((k) => N[kind][k] === i) ?? null;
  return {
    head: name('head', part(a, 1, 16)),
    hair: name('hair', part(a, 16, 16)),
    trunk: name('trunk', part(a, 256, 16)),
    skirt: name('skirt', part(b, 16384, 16)),
    gear: name('gear', part(c, 1, 8)),
    act: part(c, 64, 16),
    fem: (build % 16) / 15,
    years: Math.floor(build / 16) % 16, // 0..7 a child, 8 grown, more: old
    size: 0.55 + (0.65 * (row[at + 11] % 256)) / 255, // 1 = 1.70 m
  };
}
/** only a grown head on a body marked as grown, tall enough, and not in school uniform */
export const grown = (q, role) =>
  q.years >= 8 && q.head !== null && q.head !== 'child' && q.size > 0.86 && q.skirt !== 'pleats' && role !== 'school';

export function whoIs(row, at, seed, role = null, region = 'central') {
  const q = read(row, at),
    close = grown(q, role),
    age = !close ? 'child' : q.years > 8 ? 'old' : 'grown',
    sex = q.hair === 'shaved' && q.trunk === 'robe' ? 'm' : close ? (q.fem > 0.5 ? 'f' : 'm') : q.skirt === 'pleats' ? 'f' : seed * 97 - Math.floor(seed * 97) < 0.5 ? 'f' : 'm'; // prettier-ignore
  role = q.trunk === 'robe' ? 'monk' : age === 'child' ? 'school' : role || (q.trunk === 'jacket' ? 'win' : q.gear === 'apron' ? 'market' : q.gear === 'pass' ? 'office' : 'walker'); // prettier-ignore
  return { sex, age, role, seed, region, close, size: q.size, name: nameOf(seed, sex, age, role) };
}

// role -> the look of js/traffic/wardrobe.js that comes nearest, seen from afar
const LOOK = {
  office: 'office', campus: 'campus', school: 'school', market: 'market', cook: 'market', monk: 'monk', win: 'rider', rider: 'rider', tourist: 'tourist',
  runner: 'sport', football: 'sport', keeper: 'elder', chess: 'elder', giver: 'elder', guard: 'office', police: 'office', staff: 'office', flower: 'market',
  farmer: 'market', fisher: 'casual', hill: 'elder', surfer: 'sport', beach: 'casual', dancer: 'silk',
}; // prettier-ignore
export function dressFor(r, role, kind = 'walk', act = null) {
  if (role === 'school') return dress(r, 'child', act, 'school');
  return dress(r, kind, act, LOOK[role] || null);
}
