// These people for js/play/hero/bones.js: `new Skeleton(bones(h), h.tall)`, and recordings for its clip(): `figure.clip(...pictures(h, moves, 'walk'))`.
// Nothing of the hero is loaded here; tools/people/agree.mjs compares both ways of taking a pose
import { pose, sample, matrices, ground } from './index.js';
const FINGER = { thumb: 'Thumb', index: 'Index', middle: 'Middle', ring: 'Ring', little: 'Pinky' },
  BODY = { hips: 'Hips', spine1: 'Spine02', spine2: 'Spine01', chest: 'Spine', neck: 'neck', head: 'Head' },
  LIMB = {
    clav: 'Shoulder',
    arm: 'Arm',
    fore: 'ForeArm',
    hand: 'Hand',
    thigh: 'UpLeg',
    shin: 'Leg',
    foot: 'Foot',
    toe: 'ToeBase',
  };
/** our name of a bone in the words of the figures it came from */
export function called(n) {
  if (BODY[n]) return BODY[n];
  const side = { L: 'Left', R: 'Right' }[n.at(-1)],
    f = n.match(/^(thumb|index|middle|ring|little)(\d)[LR]$/);
  return f ? `${side}Hand${FINGER[f[1]]}${+f[2] + 1}` : side && LIMB[n.slice(0, -1)] ? side + LIMB[n.slice(0, -1)] : n;
}
/** every bone in the pose the skin was made in, measured in the figure's own space: metres, y up, looking along z, x to their own left, soles at 0 */
export function bones(h) {
  const { W } = matrices(h, pose(h)),
    q = h.get('bone.q'),
    turns = [];
  return h.bones.map((n, i) => {
    const own = [...q.slice(i * 4, i * 4 + 4)],
      up = h.parent[i];
    turns[i] = up < 0 ? own : mul(turns[up], own);
    return { name: called(n), parent: up, at: [W[i * 12 + 3], W[i * 12 + 7], W[i * 12 + 11]], turn: turns[i] };
  });
}
const mul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
/** a clip as [pictures of { turns, hips }, pictures a second, metres a second]; of what goes round the last picture, which is the first again, is left out */
export function pictures(h, moves, clip, rate = 30) {
  const c = moves.clips[clip],
    n = Math.max(2, Math.round(c.secs * rate)),
    P = pose(h),
    out = [];
  for (let i = 0; i < n + (c.loop ? 0 : 1); i++) {
    sample(h, moves, clip, Math.min((i / n) * c.secs, c.secs - 1e-5), P);
    out.push({ turns: h.bones.map((_, b) => [...P.q.slice(b * 4, b * 4 + 4)]), hips: [...P.t.slice(0, 3)] });
  }
  return [out, n / c.secs, moves.shared ? ground(h, moves, clip).speed : ((c.stride ?? 0) * h.hips) / c.secs];
}
