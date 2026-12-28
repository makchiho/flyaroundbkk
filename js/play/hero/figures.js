// Whole people out of files (js/th/humans/) as a body for the player: person and clothes are one. Their corners and bones are brought into
// the lengths of a resting body and into the places rig.js gives its bones, so shadows, things in the hands and the points others ask for
// work as with a body made here. No three.js: tools/test/figures.mjs walks them in Node.
import { PHONE } from '../../shade/common.js';
import { chinned, elbows, smoothed, wrists } from './mend.js';
import * as H from '../../th/humans/index.js';
import { bones, pictures } from '../../th/humans/skeleton.js';
import { light, tones } from '../../th/humans/looks.js';
import { Pace, Skeleton } from './bones.js';
import { BONE, COUNT } from './rig.js';

// one man in three sets of clothes, one woman in two
const HIM = {
  moves: 'moves-player-m',
  fem: 0,
  hair: 0x1a1512,
  skin: 0xcd936b,
  arms: 0.08,
  eyes: [0.0294, 1.5875, 0.0145, 0.0082, 0, 0.067],
  iris: {
    open: [-0.0115, -0.0018, 0.0112, -0.0006],
    rim: [0.0056, 0.0044, 0.0014],
    at: [-0.0005, -0.0002, 0.0058],
    tone: 0x4a2c1c,
    ball: 0.0115,
  },
  lid: 0xd79476,
  face: {
    jaw: true,
    fore: 0xe5a787,
    fleck: [-0.048, -0.012, 1.612, 1.64],
    brow: [0.9246, -7.2, -0.53],
    neck: [1.453, 0.6, -10, 0],
  },
  shoe: [0.127, 0.32],
  socks: 0x555a62,
  pair: [0xe7e0d8, 0x605b3b, 0xe2dbd2],
  suit: [0x1f3f6b, 0xc65a35],
};
const HER = {
  moves: 'moves-player-f',
  fem: 1,
  hair: 0x14110f,
  skin: 0xdaa27c,
  arms: -0.13,
  eyes: [0.042, 1.571, 0.0235, 0.0165, 0.2, 0.095],
  iris: {
    open: [-0.0215, -0.0062, 0.0185, 0.0025],
    rim: [0.0102, 0.0094, 0.0026],
    at: [-0.0058, -0.0006, 0.0107],
    tone: 0x452a1e,
    ball: 0.017,
  },
  lid: 0xe0a080,
  face: {
    fore: 0xefb48e,
    fleck: [-0.06, -0.0155, 1.6135, 1.649],
    brow: [0.8745, -6.5, -0.479],
    bare: true,
    lapel: [1.385, 0.0485, -0.07, 0],
    jaw: true,
  },
  shoe: [0.135, 0],
  socks: 0x8d8288,
  pair: [0xede9e9, 0xa17a56, 0xeee8e8],
  suit: [0x8f2f4a, 0x1d2233],
};
/**
 * who there is; the order is what others are told (pack() in wardrobe.js): only ever add at the end.
 * hair, skin: what the painted colours are replaced by, 0xRRGGBB
 * arms: by how much the upper arms hang closer than they were recorded, radians; less than 0: wider, clear of a flared hem
 * eyes: the painted ones in the pose of the corners, metres of the resting body: from the middle, height, half as wide, half as high, slant,
 *   and how far forward the face goes there: hair may hang in front;
 *   lid: the colour painted round them
 * iris: how they are drawn close by, metres from their middle, x away from the nose; see EYES in shade-whole.js: open: the corners; rim: how high
 *   and how deep they open, how thick the lashes are; at: the iris and its radius; ball: the radius it turns on
 * face: what is mended on it, see FACE in shade-whole.js: fore: the colour of the forehead; fleck: where hair is painted on it, brow: how the skin lies there;
 *   mouth: the line between the lips; chin: height, z and radius of where one that ends in an edge gets a round outline; collar: its colour where it stands open round the neck;
 *   lapel: the edge of a jacket on a shirt, bare: on skin; jaw: cheeks and jaw have flat pieces, see smoothed() in mend.js; speck: a spot of paint; neck: how high a swimming shirt stands there
 * shoe: up to where the shoes are painted, and how much higher a metre further forward: the hem of the trousers; socks: what is seen of them without
 * suit: swimming clothes: the shirt, the shorts
 * wrist: of a bare arm: how far before the hand it still has steps in it, see wrists() in mend.js
 * pair: the painted shoes once more, to be left at the door of a temple: colour of the upper, of the sole, of the laces
 */
export const FIGURES = {
  office: {
    en: 'Businessman',
    th: 'นักธุรกิจ',
    file: 'st-office',
    moves: 'moves-player-m',
    fem: 0,
    hair: 0x181414,
    skin: 0xbf845c,
    arms: 0.08,
    eyes: [0.0297, 1.5925, 0.0135, 0.0072, 0, 0.102],
    iris: {
      open: [-0.0105, -0.0012, 0.0102, 0.0004],
      rim: [0.0052, 0.0042, 0.0014],
      at: [0, 0.0002, 0.0054],
      tone: 0x452a1c,
      ball: 0.011,
    },
    lid: 0xcd8d71,
    face: {
      fore: 0xe0a381,
      fleck: [-0.047, -0.03, 1.612, 1.65],
      brow: [0.5986, -10, -0.3],
      collar: 0x0b2f3b,
      lapel: [1.445, 0.0682, 0.13, -0.7],
      neck: [1.4975, 0.25, 7, 0],
    },
    shoe: [0.107, 0.19],
    socks: 0x2b2f3a,
    pair: [0x752e07, 0x1f120c, 0x552007],
    suit: [0x2b2f38, 0x17404f],
  },
  shirt: {
    ...HIM,
    en: 'Man',
    th: 'ผู้ชาย',
    file: 'st-shirt',
    face: { ...HIM.face, collar: 0x6a908f },
    wrist: 0.11,
    suit: [0x2f7f86, 0x23262c],
  },
  blossom: {
    ...HIM,
    en: 'Young man',
    th: 'ชายหนุ่ม',
    file: 'st-blossom',
    wrist: 0.11,
    face: {
      ...HIM.face,
      mouth: [1.5242, 0.0235, 0.0016, 1],
      chin: [1.485, 0.05, 0.062],
      collar: 0x245058,
      speck: [0.0641, 1.551, 0.007, 0.006],
    },
  },
  blouse: { ...HER, face: { ...HER.face, collar: 0x98bfbc }, en: 'Woman', th: 'ผู้หญิง', wrist: 0.12, file: 'st-blouse' },
};
/** what is sent of a figure is its place in here, so nothing may ever move; the first two once were people in jackets too warm for here */
export const SENT = ['shirt', 'blouse', 'office', 'shirt', 'blossom', 'blouse'];
/** the name of a figure as it is now, or undefined */
export const known = (name) => (Object.hasOwn(FIGURES, name ?? '') ? name : { man: 'shirt', woman: 'blouse' }[name]);
/**
 * for the menu, as js/play/hud/who.js wants it; the first is who one is before anything has been chosen. id is what is kept on the device:
 * whoever once chose `man` or `woman`, then in jackets too warm for here, has the same person in a shirt or a blouse
 */
export const PEOPLE = [
  ['young', 'blossom'],
  ['man', 'shirt'],
  ['woman', 'blouse'],
  ['office', 'office'],
].map(([id, figure]) => ({
  id,
  en: FIGURES[figure].en,
  th: FIGURES[figure].th,
  look: { figure },
  picture: new URL(`./people/${figure}.webp`, import.meta.url).href,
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
export function body(...a) {
  for (const M = making(...a); ;) {
    const { done, value } = M.next();
    if (done) return value;
  }
}
/** the same in pieces: a fifth of a second on a phone, for which the picture would stand still */
function* making(h, moves, { fem = 0, hair, skin, arms = 0, eyes, iris, face, lid, shoe, socks, suit, wrist } = {}) {
  const c = H.corners(h);
  yield;
  const K = new Skeleton(bones(h), h.tall),
    k = K.k,
    slot = h.bones.map((n) => BONE[n]),
    bind = Array.from({ length: COUNT }, () => [0, 0, 0]);
  if (slot.includes(undefined)) throw new Error('a bone without a place: ' + h.bones[slot.indexOf(undefined)]);
  slot.forEach((s, i) => (bind[s] = K.bones[i].at.map((q) => q / k)));
  const idle = recording(h, moves, K, 'stand'),
    going = [];
  for (const n of ['stroll', 'walk', 'run', 'sprint']) {
    yield;
    going.push(recording(h, moves, K, n));
  }
  yield;
  const A = {
    whole: {
      K,
      clips: () => ({ idle, pace: new Pace(going), arms }),
      /** the pose of a Frame, for the card: their bones in our places */
      take(frame, out) {
        const m = K.take(frame);
        slot.forEach((s, i) => {
          for (let e = 0; e < 12; e++) out[s * 12 + e] = e % 4 === 3 ? m[i * 12 + e] / k : m[i * 12 + e];
        });
      },
      barefoot: H.barefoot(h, 0), // the triangles without shoes and with feet, of the same corners; undefined: there are none, then socks
      // fewer triangles on the same corners, [in shoes, barefoot], for phones: `low` 3,000 for the shadow, `mid` 6,500 from some metres away (comes later, see figure())
      low: [h.get('index1'), H.barefoot(h, 1)],
      mid: null,
      normal: c.normal.slice(),
      tangent: c.tangent,
      tones: tones(h), // the means of the painted regions
      hair: hair && light(hair),
      skin: skin && light(skin),
      eyes,
      face: face && { ...face, fore: light(face.fore), collar: face.collar && light(face.collar) },
      iris: iris && { ...iris, tone: light(iris.tone) },
      lid: lid && light(lid),
      shoe,
      socks: socks && light(socks),
      suit: suit?.map(light),
    },
    bind, // where the joints are in the pose of the corners, by our numbers
    pos: c.position.map((q) => q / k),
    uv: c.uv,
    bones: c.bones.map((b) => slot[b]),
    shares: c.shares.slice(), // elbows() and wrists() change them
    index: c.index,
    groups: [{ start: 0, count: c.index.length }],
    rest: K.rest,
    body: { tall: h.tall, fem },
    soft: [],
  };
  yield;
  if (wrist) elbows(A);
  yield;
  wrists(A, wrist);
  yield;
  if (face?.chin) chinned(A, face.chin[0] - 0.011);
  yield;
  if (face?.jaw) smoothed(A.pos, A.whole.normal, A.index);
  return A;
}
// A message, not a timer: after the fifth in a row a timer waits 4 ms at least, misses its turn and with it a whole picture. On a slow laptop the
// body took three seconds that way instead of half a one, and whoever was set down there was not to be seen yet
const breath = () =>
  new Promise((go) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => (port1.close(), go());
    port2.postMessage(0);
  });
const kept = new Map();
/** its two files, asked for ahead: making the body as early as that would hold up the street */
export const files = (name) => Promise.all([H.file(FIGURES[name].file), H.file(FIGURES[name].moves)]);
/** the addresses of its pictures, known before its shape is there */
export function painted(name) {
  const at = (q) => H.HERE + FIGURES[name].file + q + '.webp';
  return { colours: at(''), masks: at('-m'), relief: at('-n') };
}
/** a promise of one of FIGURES */
export function figure(name) {
  if (!kept.has(name)) {
    const F = FIGURES[name],
      p = files(name).then(async ([h, moves]) => {
        const M = making(h, moves, F);
        let step,
          t = performance.now();
        // The picture goes on in between, but not after every little step: on a page with much to do each time costs a whole picture
        while (!(step = M.next()).done) if (performance.now() - t > 6) (await breath(), (t = performance.now()));
        const A = step.value;
        A.whole.pictures = painted(name);
        if (PHONE)
          H.file(F.file + '-mid').then(
            (m) => (A.whole.mid = [m.get('index'), H.barefoot(h, 0, m.get('index'), m.shoe)]),
            () => {}, // then it stays the finest
          );
        return A;
      });
    kept.set(name, p);
    p.catch(() => kept.delete(name)); // the next one who asks tries again
  }
  return kept.get(name);
}
