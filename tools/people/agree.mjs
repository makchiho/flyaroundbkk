// Does a person stand the same by js/th/humans and by the hero's own bones.js? node tools/people/agree.mjs [folder with js/play/hero]
import fs from 'node:fs';
const here = new URL('../../js/', import.meta.url),
  hero = process.argv[2] ? new URL(`file://${process.argv[2]}/js/play/hero/`) : new URL('play/hero/', here);
const H = await import(new URL('th/humans/index.js', here)),
  { bones, pictures } = await import(new URL('th/humans/skeleton.js', here)),
  { Skeleton } = await import(new URL('bones.js', hero)),
  { Chain } = await import(new URL('limbs.js', hero)).catch(() => ({}));
const file = (n) => {
  const b = fs.readFileSync(new URL(`th/humans/files/${n}.bin`, here));
  return H.read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
let worst = 0;
for (const n of [
  'st-man',
  'st-woman',
  'st-office',
  'st-nurse',
  'st-chef',
  'st-mechanic',
  'st-field',
  'st-athlete',
  'st-shaved',
  'st-shirt',
  'st-blossom',
  'st-blouse',
  'st-uncle',
  'st-elder',
  'st-granny',
]) {
  const h = file(n),
    moves = file('moves-all-' + h.sex),
    B = bones(h),
    f = new Skeleton(B, h.tall);
  if (Object.keys(f.of).length !== h.bones.length) throw new Error(n + ': bones not known by the hero: ' + B.filter((_, i) => f.ours[i] < 0).map((b) => b.name)); // prettier-ignore
  for (const clip of ['walk', 'run', 'sprint', 'stand', 'sit', 'sit2', 'wave', 'text']) {
    const [list, rate, speed] = pictures(h, moves, clip),
      c = f.clip(list, rate, speed);
    let most = 0;
    for (const k of [0, 0.3, 0.7]) {
      const i = Math.floor(k * list.length),
        P = { q: Float32Array.from(list[i].turns.flat()), t: Float32Array.from(h.get('bone.p')) };
      P.t.set(list[i].hips);
      const mine = H.matrices(h, P).W,
        chain = new Chain(f.rest),
        pose = c.poses[i];
      const frame = { p: [[0, 1, 2].map((e) => f.rest[0][e] + pose.at[e])], whole: (b) => chain.of(pose, b).r };
      f.take(frame);
      B.forEach((b, j) => {
        const m = f.m.subarray(j * 12, j * 12 + 12),
          at = [0, 1, 2].map((r) => m[r * 4] * b.at[0] + m[r * 4 + 1] * b.at[1] + m[r * 4 + 2] * b.at[2] + m[r * 4 + 3]);
        most = Math.max(most, Math.hypot(...at.map((x, r) => x - mine[j * 12 + 3 + r * 4])));
      });
    }
    worst = Math.max(worst, most);
    console.log(n, clip, 'at', c.speed.toFixed(2), 'joints differ by at most', (most * 1000).toFixed(1), 'mm');
  }
}
console.log(worst < 0.01 ? 'ok' : 'FAIL');
process.exit(worst < 0.01 ? 0 : 1);
