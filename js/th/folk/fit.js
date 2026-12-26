// The same person, close up: from the twelve numbers a passer-by is drawn with in the crowd (js/traffic/wardrobe.js) to a look that the
// tailor of js/play/hero/build.js can make, so that somebody who comes nearer keeps face, build, clothes and colours. Runs in Node too.
//
//   fit(row, at, who) -> { look, key, sheet } or null when they cannot be dressed properly yet; they then stay as the crowd draws them
//     look   for make(look, detail);  key: names the shape, the same shape need not be made twice
//     sheet  16 colours with a pattern each, then 16 second colours: 32 x 4 numbers, as js/play/hero/shade.js has its slots;
//            then six rows for the face: uFace, uFace2, iris, brows, lips, [sweat, soaked, 0, 0]
// Only grown people: who.close (cast.js) is asked before anything else.
import { number as N } from '../../traffic/figure.js';

const part = (x, from, size) => Math.floor(x / from) % size,
  name = (kind, i) => Object.keys(N[kind])[i] ?? null,
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
// a run of dice from one seed
const roller = (seed) => {
  let s = Math.floor(seed * 4294967296) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** a packed colour as linear light; the crowd's shader squares it too */
export const light = (v) => [v % 256, Math.floor(v / 256) % 256, Math.floor(v / 65536) % 256].map((c) => (c / 255) ** 2);

export const SLOT = { body: 0, hand: 1, face: 2, ear: 3, top: 4, legs: 5, shoe: 6, lining: 7, sole: 8, lace: 9, hair: 10, hat: 11, bag: 12, under: 13, gear: 14, trim: 15 }; // prettier-ignore
// the crowd's patterns -> those of the detailed cloth
const PRINT = [0, 1, 3, 4, 0, 2, 0, 0, 0, 7, 4, 0];
const TOPS = {
  tee: { cut: { ease: 0.016 }, stuff: 'knit' },
  slipped: { cut: { ease: 0.013, hem: 0.95 }, stuff: 'knit' },
  loose: { cut: { ease: 0.03, hem: 0.85, wide: 1.12 }, stuff: 'knit' },
  open: { cut: { ease: 0.03, hem: 0.85, neck: 0.4, deep: 0.35 }, stuff: 'linen' },
  tucked: { cut: { ease: 0.02, hem: 0.95, neck: 0.2 }, stuff: 'linen' },
  blouse: { cut: { ease: 0.018, hem: 0.9, waist: 0.012, neck: 0.4 }, stuff: 'linen' },
  bodice: { cut: { ease: 0.012, hem: 0.95, waist: 0.014, neck: 0.4 }, stuff: 'linen' },
  singlet: { cut: { ease: 0.012, hem: 0.88, neck: 0.5, deep: 0.3 }, stuff: 'sport' },
  jacket: { cut: { ease: 0.034, hem: 0.88, neck: 0.1 }, stuff: 'sport' },
};
const SLEEVE = { none: 0, cap: 0.1, tee: 0.19, loose: 0.22, rolled: 0.3, long: 0.52, jacket: 0.53 };
const LEGS = {
  slim: { hem: 0.075, radius: [0.092, 0.066, 0.05], ease: 0.007 },
  hose: { hem: 0.075, radius: [0.088, 0.062, 0.046], ease: 0.005 },
  straight: { hem: 0.055, radius: [0.098, 0.08, 0.078] },
  wide: { hem: 0.045, radius: [0.105, 0.1, 0.112], ease: 0.014 },
  harem: { hem: 0.1, radius: [0.115, 0.11, 0.09], gather: 0.05, ease: 0.02 },
  cropped: { hem: 0.24, radius: [0.098, 0.08, 0.076] },
  shorts: { hem: 0.46, radius: [0.1, 0.092, 0.092] },
  brief: { hem: 0.6, radius: [0.1, 0.096, 0.098] },
};
const SKIRTS = {
  pencil: { hem: 0.47, flare: 0.02 },
  aline: { hem: 0.5, flare: 0.3 },
  mini: { hem: 0.56, flare: 0.2 },
  midi: { hem: 0.3, flare: 0.28 },
  maxi: { hem: 0.1, flare: 0.2 },
  sarong: { hem: 0.12, flare: 0.03 },
};
const FEET = {
  trainer: { kind: 'trainers' },
  leather: { kind: 'trainers', stuff: 'leather' },
  flat: { kind: 'trainers', stuff: 'leather' },
  thong: { kind: 'sandals', cut: { strap: 'thong' } },
  sandal: { kind: 'sandals', cut: { strap: 'wide' } },
};

export function fit(row, at, who) {
  if (!who.close) return null;
  const [a, b, c] = [row[at], row[at + 1], row[at + 2]],
    q = {
      head: name('head', part(a, 1, 16)),
      hair: name('hair', part(a, 16, 16)),
      trunk: name('trunk', part(a, 256, 16)),
      hat: name('hat', part(a, 32768, 8)),
      arm: name('arm', part(b, 1, 8)),
      leg: name('leg', part(b, 1024, 16)),
      skirt: name('skirt', part(b, 16384, 16)),
      foot: name('foot', part(b, 262144, 8)),
      gear: name('gear', part(c, 1, 8)),
      top: part(c, 1024, 16),
      low: part(c, 16384, 16),
    },
    top = TOPS[q.trunk],
    skirt = q.skirt === 'seat' ? null : SKIRTS[q.skirt],
    legs = LEGS[q.leg];
  if (!top || !FEET[q.foot] || q.hair === 'scarf' || q.skirt === 'pleats' || (q.skirt !== 'seat' && !skirt) || (!skirt && !legs))
    return null;
  const f = row[at + 11],
    build = Math.floor(f / 65536),
    fat = (Math.floor(f / 256) % 256) / 127.5 - 1,
    fem = (build % 16) / 15,
    old = who.age === 'old' ? clamp((Math.floor(build / 16) - 8) / 7, 0.45, 1) : 0,
    she = who.sex === 'f',
    r = roller(who.seed),
    one = (spread) => 1 + (r() + r() - 1) * spread;
  const look = {
    sex: who.sex,
    seed: 1 + Math.floor(who.seed * 64), // the folds: a few dozen ways are enough
    body: {
      old: round(old),
      belly: round(clamp(fat * 0.55 + (she ? 0 : 0.12) + old * 0.25)),
      soft: round(clamp((she ? 0.45 : 0.3) + fat * 0.4)),
      muscle: round(clamp((she ? 0.15 : 0.45) - fat * 0.15 - old * 0.25 + (r() - 0.5) * 0.3)),
      waist: round(1 + fat * 0.09),
      hip: round((she ? 1.03 : 1) + fat * 0.05),
    },
    face: {
      jaw: round((q.head === 'broad' ? 1.07 : q.head === 'round' ? 0.97 : 1) * one(0.07)),
      chin: round(one(0.12)),
      cheek: round((q.head === 'round' ? 1.08 : 1) * one(0.1)),
      nose: round((who.role === 'tourist' ? 0.96 : 1.05) * one(0.12)),
      bridge: round((who.role === 'tourist' ? 1.15 : 0.8) * one(0.15)),
      lip: round(one(0.2)),
      mouth: round(one(0.08)),
      brow: round(one(0.2)),
      eye: round(one(0.08)),
      tilt: round((r() - 0.4) * 0.8),
      fold: round(who.role === 'tourist' ? 0.1 + 0.3 * r() : 0.35 + 0.5 * r()),
      long: round(one(0.08)),
      full: round(clamp(0.3 + fat * 0.4 + (q.head === 'round' ? 0.15 : 0) - old * 0.15)),
    },
    top: { cut: { ...top.cut, sleeve: SLEEVE[q.arm] ?? 0.19 }, stuff: top.stuff },
    legs: skirt
      ? { skirt: true, cut: { ...skirt, high: 1.0 }, stuff: 'linen' }
      : { cut: legs, stuff: q.low === 4 ? 'denim' : 'linen' },
    feet: FEET[q.foot],
    hair: q.hat && q.hair !== 'crop' ? 'low' : q.hair,
    hat: q.hat,
    gear: q.gear,
  };
  // ---- colours ----
  const [trim, topC, lowC, bagC, capC, skinC, hairC, shoeC] = [3, 4, 5, 6, 7, 8, 9, 10].map((k) => light(row[at + k])),
    sheet = new Float32Array(38 * 4),
    put = (slot, rgb, print = 0, alt = trim) => {
      sheet.set(rgb, slot * 4);
      sheet[slot * 4 + 3] = print;
      sheet.set(alt, (16 + slot) * 4);
    },
    k = (rgb, m) => rgb.map((v) => clamp(v * m));
  for (const s of ['body', 'hand', 'face', 'ear']) put(SLOT[s], skinC);
  put(SLOT.top, topC, q.trunk === 'jacket' ? 0 : (PRINT[q.top] ?? 0));
  put(SLOT.legs, lowC, q.low === 4 ? 0 : (PRINT[q.low] ?? 0));
  put(SLOT.shoe, shoeC, 0, k(shoeC, 0.7));
  put(SLOT.lining, k(shoeC, 0.5));
  put(SLOT.sole, q.foot === 'trainer' ? [0.72, 0.71, 0.68] : k(shoeC, 0.6));
  put(SLOT.lace, q.foot === 'trainer' ? [0.75, 0.74, 0.72] : k(shoeC, 0.7));
  put(SLOT.hair, hairC);
  put(SLOT.hat, capC, 0, k(capC, 0.6));
  put(SLOT.bag, bagC, 0, k(bagC, 0.6));
  put(SLOT.under, [0.04, 0.045, 0.06]);
  put(SLOT.gear, bagC);
  put(SLOT.trim, trim);
  // half the mouth and the fullness of the lips follow the shape of the face (js/play/hero/face.js)
  sheet.set([0.0252 * look.face.mouth * (she ? 0.95 : 1), look.face.lip * (she ? 1.12 : 1), look.face.long * mix(1, 0.965, fem), she ? 0 : r() < 0.4 ? 0.25 + 0.5 * r() : 0.08], 32 * 4); // prettier-ignore
  sheet.set([(she ? 0.75 : 1) * one(0.25), 0, 0.0146 * look.face.eye, she ? 0.35 : 0.1], 33 * 4);
  sheet.set(
    who.role === 'tourist' && r() < 0.6 ? (r() < 0.5 ? [0.09, 0.16, 0.24] : [0.1, 0.14, 0.07]) : [0.035, 0.016, 0.008],
    34 * 4,
  );
  sheet.set(k(hairC, 0.8), 35 * 4);
  sheet.set([skinC[0] * 0.86, skinC[1] * 0.58, skinC[2] * 0.6], 36 * 4);
  return { look, key: JSON.stringify(look), sheet, tall: who.size * 1.7, tone: bagC };
}
function round(x) {
  return Math.round(x * 100) / 100;
}
