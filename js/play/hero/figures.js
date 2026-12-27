// Whole people out of files (js/th/humans/) as a body for the player: person and clothes are one. Their corners and bones are brought into
// the lengths of a resting body and into the places rig.js gives its bones, so shadows, things in the hands and the points others ask for
// work as with a body made here. No three.js: tools/test/figures.mjs walks them in Node.
import * as H from '../../th/humans/index.js';
import { Pace, Skeleton } from './bones.js';
import { BONE, COUNT } from './rig.js';

/** who there is; the order is what others are told (pack() in wardrobe.js): only ever add at the end */
export const FIGURES = {
  man: { file: 'st-man', moves: 'moves-all-m', fem: 0 },
  woman: { file: 'st-woman', moves: 'moves-all-f', fem: 1 },
};
const PICTURES = 24; // of a recording a second: ours are mixed between, more would only cost memory

/** the skeleton of a file, standing as its skin was made */
export function skeleton(h) {
  const { W } = H.matrices(h, H.pose(h)),
    q = new Float32Array(4);
  return new Skeleton(
    h.bones.map((name, i) => ({
      name,
      parent: h.parent[i],
      at: [W[i * 12 + 3], W[i * 12 + 7], W[i * 12 + 11]],
      turn: [...turned(W, i * 12, q)],
    })),
    h.tall,
  );
}
/** the turn in three rows of four numbers */
function turned(m, o, q) {
  const [a, b, c, , d, e, f, , g, h, i] = m.subarray(o, o + 11),
    t = a + e + i;
  if (t > 0) q.set([h - f, c - g, d - b, 1 + t]);
  else if (a > e && a > i) q.set([1 + a - e - i, b + d, c + g, h - f]);
  else if (e > i) q.set([b + d, 1 + e - a - i, f + h, c - g]);
  else q.set([c + g, f + h, 1 + i - a - e, d - b]);
  const l = Math.hypot(...q);
  return q.map((x) => x / l);
}
/** one recording on this skeleton */
function recording(h, moves, K, name) {
  const c = moves.clips[name],
    n = Math.max(8, Math.round(c.secs * PICTURES)),
    P = H.pose(h),
    all = [];
  for (let i = 0; i < n; i++) {
    H.sample(h, moves, name, (i / n) * c.secs, P);
    all.push({
      turns: h.bones.map((_, b) => [...P.q.subarray(b * 4, b * 4 + 4)]),
      hips: [...P.t.subarray(0, 3)],
    });
  }
  // the hips sway about the middle, wherever the file has them
  const mid = [0, 2].map((e) => all.reduce((s, q) => s + q.hips[e], 0) / n);
  for (const q of all) ((q.hips[0] -= mid[0]), (q.hips[2] += K.bones[K.of.hips].at[2] - mid[1]));
  return K.clip(all, n / c.secs, (c.stride * h.hips) / c.secs);
}
/** h and moves as js/th/humans/index.js reads them -> what Figure.wear() of draw.js and Person of index.js take as a body */
export function body(h, moves, { fem = 0 } = {}) {
  const c = H.corners(h),
    K = skeleton(h),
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
        A.whole.pictures = [H.HERE + F.file + '.webp', H.HERE + F.file + '-n.webp'];
        return A;
      });
    kept.set(name, p);
    p.catch(() => kept.delete(name)); // the next one who asks tries again
  }
  return kept.get(name);
}
