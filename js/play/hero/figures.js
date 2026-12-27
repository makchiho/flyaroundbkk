// Whole people out of files (js/th/humans/) as a body for the player: person and clothes are one. Their corners and bones are brought into
// the lengths of a resting body and into the places rig.js gives its bones, so shadows, things in the hands and the points others ask for
// work as with a body made here. No three.js: tools/test/figures.mjs walks them in Node.
import * as H from '../../th/humans/index.js';
import { bones, pictures } from '../../th/humans/skeleton.js';
import { light, tones } from '../../th/humans/looks.js';
import { Pace, Skeleton } from './bones.js';
import { BONE, COUNT } from './rig.js';

/**
 * who there is; the order is what others are told (pack() in wardrobe.js): only ever add at the end.
 * hair, skin: what the painted colours are replaced by, 0xRRGGBB
 */
export const FIGURES = {
  man: { en: 'Man', th: 'ผู้ชาย', file: 'st-man', moves: 'moves-all-m', fem: 0, hair: 0x1a1512, skin: 0xcd936b },
  woman: { en: 'Woman', th: 'ผู้หญิง', file: 'st-woman', moves: 'moves-all-f', fem: 1, hair: 0x14110f, skin: 0xdaa27c },
  office: { en: 'Businessman', th: 'นักธุรกิจ', file: 'st-office', moves: 'moves-all-m', fem: 0, hair: 0x181414, skin: 0xbf845c },
};
/** for the menu, as js/play/hud/who.js wants it */
export const PEOPLE = Object.entries(FIGURES).map(([id, { en, th }]) => ({
  id,
  en,
  th,
  look: { figure: id },
  picture: new URL(`./people/${id}.webp`, import.meta.url).href,
  outfits: false,
}));
const PICTURES = 24; // of a recording a second: ours are mixed between, more would only cost memory

/** one recording on this skeleton; the hips sway about the middle, wherever the file has them */
function recording(h, moves, K, name) {
  const [all, rate, speed] = pictures(h, moves, name, PICTURES),
    mid = [0, 2].map((e) => all.reduce((s, q) => s + q.hips[e], 0) / all.length);
  for (const q of all) ((q.hips[0] -= mid[0]), (q.hips[2] += K.bones[K.of.hips].at[2] - mid[1]));
  return K.clip(all, rate, speed);
}
/** h and moves as js/th/humans/index.js reads them -> what Figure.wear() of draw.js and Person of index.js take as a body */
export function body(h, moves, { fem = 0, hair, skin } = {}) {
  const c = H.corners(h),
    K = new Skeleton(bones(h), h.tall),
    k = K.k,
    slot = h.bones.map((n) => BONE[n]),
    bind = Array.from({ length: COUNT }, () => [0, 0, 0]);
  if (slot.includes(undefined)) throw new Error('a bone without a place: ' + h.bones[slot.indexOf(undefined)]);
  slot.forEach((s, i) => (bind[s] = K.bones[i].at.map((q) => q / k)));
  const idle = recording(h, moves, K, 'stand'),
    going = ['stroll', 'walk', 'run'].map((n) => recording(h, moves, K, n));
  return {
    whole: {
      K,
      clips: () => ({ idle, pace: new Pace(going) }),
      /** the pose of a Frame, for the card: their bones in our places */
      take(frame, out) {
        const m = K.take(frame);
        slot.forEach((s, i) => {
          for (let e = 0; e < 12; e++) out[s * 12 + e] = e % 4 === 3 ? m[i * 12 + e] / k : m[i * 12 + e];
        });
      },
      normal: c.normal,
      tangent: c.tangent,
      tones: tones(h), // the means of the painted regions
      hair: hair && light(hair),
      skin: skin && light(skin),
    },
    bind, // where the joints are in the pose of the corners, by our numbers
    pos: c.position.map((q) => q / k),
    uv: c.uv,
    bones: c.bones.map((b) => slot[b]),
    shares: c.shares,
    index: c.index,
    groups: [{ start: 0, count: c.index.length }],
    rest: K.rest,
    body: { tall: h.tall, fem },
    soft: [],
  };
}
const kept = new Map();
/** a promise of one of FIGURES */
export function figure(name) {
  if (!kept.has(name)) {
    const F = FIGURES[name],
      p = Promise.all([H.file(F.file), H.file(F.moves)]).then(([h, moves]) => {
        const A = body(h, moves, F);
        A.whole.pictures = ['', '-n', '-m'].map((q) => H.HERE + F.file + q + '.webp'); // colours, relief, masks
        return A;
      });
    kept.set(name, p);
    p.catch(() => kept.delete(name)); // the next one who asks tries again
  }
  return kept.get(name);
}
