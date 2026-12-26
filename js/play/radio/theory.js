// What a composer knows: scales, chords, how to lead voices, and how to make a tune one can hum. Pitches are midi numbers, and may lie
// between the keys: the classical music of the country divides the octave into seven equal steps.
const { abs, floor, max, min, sin, PI, round } = Math;
export const SCALE = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  five: [0, 2, 4, 7, 9], // major pentatonic: most country songs
  lai: [0, 3, 5, 7, 10], // minor pentatonic: the modes of the khaen
  blues: [0, 3, 5, 6, 7, 10],
  east: [0, 1, 4, 5, 7, 8, 11], // of the dances of the deep south
  seven: [0, 1, 2, 3, 4, 5, 6].map((i) => (i * 12) / 7),
  thai: [0, 1, 2, 4, 5].map((i) => (i * 12) / 7), // the five main tones among the seven
};
const QUALITY = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], sus: [0, 5, 7], '7s': [0, 5, 7, 10],
  9: [0, 4, 10, 14], m9: [0, 3, 10, 14], M9: [0, 4, 11, 14], 13: [0, 4, 10, 21], m11: [0, 3, 10, 17], dim: [0, 3, 6, 9], 5: [0, 7], add: [0, 4, 7, 14], '7b9': [0, 4, 10, 13],
}; // prettier-ignore
const STEP = { I: 0, bII: 1, II: 2, bIII: 3, III: 4, IV: 5, '#IV': 6, V: 7, bVI: 8, VI: 9, bVII: 10, VII: 11 };
/** 'I | VIm7 | IIm7 V7' over a key -> [{ bar, beat, len, root, tones }], one bar between the strokes, its beats shared out evenly */
export function chart(text, key, beats = 4) {
  const out = [];
  text.split('|').forEach((bar, i) => {
    const c = bar.trim().split(/\s+/);
    c.forEach((q, j) => {
      const [, step, kind] = q.match(/^([b#]?[IV]+)(.*)$/);
      const root = key + STEP[step];
      out.push({
        bar: i,
        beat: (j * beats) / c.length,
        len: beats / c.length,
        root,
        tones: QUALITY[kind].map((t) => root + t),
        name: q,
      });
    });
  });
  out.bars = text.split('|').length;
  return out;
}
/** the chord that sounds at a beat of a chart that goes round */
export const over = (c, b, beats = 4) => {
  const bar = floor(b / beats) % c.bars,
    beat = b % beats;
  return c.find((q) => q.bar === bar && beat >= q.beat - 1e-6 && beat < q.beat + q.len - 1e-6) || c[0];
};
/** the notes of a chord between lo and hi, as near as possible to where the hand was */
export function voice(tones, was, lo, hi) {
  const place = (t) => {
      const l = [];
      for (let m = t - 48; m <= hi; m += 12) if (m >= lo) l.push(m);
      return l;
    },
    pick = (t, near) => place(t).reduce((a, b) => (abs(b - near) < abs(a - near) ? b : a), place(t)[0]);
  if (!was || !was.length) {
    const mid = (lo + hi) / 2;
    return tones.map((t, i) => pick(t, mid - 5 + i * 3.5)).sort((a, b) => a - b);
  }
  const c = was.reduce((a, b) => a + b, 0) / was.length,
    left = [...was],
    out = [];
  for (const t of tones) {
    // each tone goes to the finger that is nearest, all of them lean to the middle
    let best = null;
    for (const m of place(t)) for (const w of left.length ? left : [c]) {
      const cost = abs(m - w) + 0.25 * abs(m - (lo + hi) / 2) + (out.includes(m) ? 9 : 0);
      if (!best || cost < best[0]) best = [cost, m, w];
    } // prettier-ignore
    out.push(best[1]);
    left.splice(left.indexOf(best[2]), 1);
  }
  return out.sort((a, b) => a - b);
}
/** every note of a scale between two pitches */
export function ladder(key, scale, lo, hi) {
  const out = [];
  for (let o = -10; o <= 10; o++) for (const s of scale) {
    const m = key + o * 12 + s;
    if (m >= lo - 0.01 && m <= hi + 0.01) out.push(m);
  } // prettier-ignore
  return out;
}
export const closest = (list, m) => list.reduce((a, b) => (abs(b - m) < abs(a - m) ? b : a));
const same = (a, b) => abs(((((a - b) % 12) + 18) % 12) - 6) < 0.3;
export const inside = (m, tones) => tones.some((t) => same(m, t));

const CONTOUR = [
  (q) => sin(PI * q) * 1.1 - 0.35, // an arch
  (q) => 0.75 - 1.5 * q, // down
  (q) => -0.7 + 1.35 * q, // up, a question
  (q) => 0.35 * sin(2 * PI * q) - 0.1, // round about
  (q) => (q < 0.3 ? 0.9 : 0.9 - 1.5 * (q - 0.3)), // a high start, then home
];
/**
 * A tune over a chart. form: letters, two bars each; the same letter is the same thought, fitted to other chords; a capital comes higher.
 * cells: rhythms of one bar in the style, [[beat, length], ...]. -> [{ b, d, m, v, line, last }]: beats, midi, loudness, which phrase
 */
export function tune(
  r,
  { chords, form = 'abac', beats = 4, scale, key, lo, hi, cells, tail, wide = 1, chromatic = 0, span = 2 },
) {
  const L = ladder(key, scale, lo, hi),
    mid = (L.length - 1) / 2,
    ideas = {},
    out = [];
  let at = round(mid);
  [...form].forEach((letter, n) => {
    const id = letter.toLowerCase();
    const idea = (ideas[id] ??= {
      cells: Array.from({ length: span }, (_, i) => (i === span - 1 ? r.pick(tail || cells) : r.pick(cells))),
      bend: r.pick(CONTOUR),
      odd: Array.from({ length: 40 }, () => r()),
    });
    const notes = idea.cells.flatMap((c, i) => c.map(([b, d]) => ({ b: b + i * beats, d }))),
      up = letter !== id ? 0.35 : 0,
      size = mid * 0.8 * wide,
      closing = n === form.length - 1,
      half = !closing && n % 2 === 1;
    let leap = 0;
    notes.forEach((q, i) => {
      const t = n * span * beats + q.b,
        c = over(chords, t, beats),
        strong = q.b % 2 < 0.01 || q.d >= 1.5,
        goal = mid + size * (idea.bend(q.b / (span * beats)) + up),
        end = i === notes.length - 1;
      let best = null;
      for (let k = max(0, at - 5); k <= min(L.length - 1, at + 5); k++) {
        const m = L[k],
          step = k - at,
          // to land on a tone of the chord where it counts; small steps; not too many repeats; after a leap back the other way
          cost =
            (inside(m, c.tones) ? 0 : strong ? 3.2 : 0.7) +
            // a half step above a tone of the chord grates, the more the longer it lasts
            (c.tones.some((t) => same(m, t + 1)) ? (q.d >= 0.75 || strong ? 3.5 : 1) : 0) +
            [0.9, 0, 0.35, 1.3, 2, 3][abs(step)] +
            (leap && step * leap > 0 ? 2.2 : 0) +
            0.55 * abs(k - goal) +
            (end && closing ? (same(m, key) ? 0 : 6) : 0) +
            (end && half ? (same(m, key) ? 1.6 : same(m, key + 7) || same(m, key + 2) ? 0 : 0.6) : 0) +
            1.1 * idea.odd[(i * 7 + k) % 40];
        if (!best || cost < best[0]) best = [cost, k];
      }
      leap = abs(best[1] - at) >= 3 ? best[1] - at : 0;
      at = best[1];
      let m = L[at];
      if (chromatic && !strong && !end && r.is(chromatic)) m -= 1;
      out.push({ b: t, d: q.d, m, v: (strong ? 0.86 : 0.7) + 0.1 * r(), line: n, last: end });
    });
  });
  return out;
}
/** the silences of a tune, for others to answer in: [[beat, length], ...] of at least `least` beats */
export function gaps(notes, total, least = 1.5) {
  const out = [];
  let t = 0;
  for (const n of [...notes, { b: total, d: 0 }]) {
    if (n.b - t >= least) out.push([t, n.b - t]);
    t = max(t, n.b + n.d);
  }
  return out;
}
/** a run through a ladder that arrives at `goal` with its last note: n notes with turns in it */
const TURNS = [[-3, -2, -1, 0], [3, 2, 1, 0], [1, -1, 1, 0], [-1, 1, -1, 0], [2, 1, -1, 0], [-2, -1, 1, 0], [0, -1, -2, 0], [1, 2, 1, 0], [-1, -2, -1, 0], [2, 0, 1, 0]]; // prettier-ignore
export function run(r, L, from, goal, n = 8) {
  const at = (m) => L.indexOf(closest(L, m)),
    out = Array(n);
  let end = at(goal);
  const start = at(from);
  for (let g = n / 4 - 1; g >= 0; g--) {
    let best = null;
    // where this group should begin: on the straight way from where the line was
    const want = start + ((end - start) * g) / (n / 4);
    for (const t of TURNS) {
      const first = end + t[0];
      if (end + min(...t) < 0 || end + max(...t) >= L.length) continue;
      const cost = abs(first - want) + r() * 1.7;
      if (!best || cost < best[0]) best = [cost, t];
    }
    const t = best ? best[1] : [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) out[g * 4 + i] = L[max(0, min(L.length - 1, end + t[i]))];
    const first = end + t[0],
      from = g ? first + (want > first ? 1 : want < first ? -1 : r.sign()) : 0;
    end = max(0, min(L.length - 1, from));
  }
  return out;
}
