// How far the lowest skin of every pose is above (+) or under (-) the ground, in millimetres, and which bone that is: nothing floats, nothing sinks.
//   node tools/dev/animals/low.mjs [kind ...]
import { grow } from '../../../js/th/animals/flesh.js';
import { rigOf, posture } from '../../../js/th/animals/rig.js';
import { KINDS } from '../../../js/th/animals/kinds/index.js';
const L = process.argv.slice(2); // POSE=sleep: only that one
for (const [id, K] of Object.entries(KINDS)) {
  if ((L.length && !L.includes(id)) || !K.poses || !K.shape) continue;
  const A = grow(K, [2]),
    M = A.levels.filter(Boolean)[0],
    out = new Float32Array(A.bones.length * 12),
    say = [];
  for (const [name, p] of Object.entries(K.poses)) {
    if (process.env.POSE && !process.env.POSE.split(',').includes(name)) continue;
    const rig = rigOf(K, A);
    rig.solve(posture(p), 0, 0, 0, null, out);
    let low = 9,
      part = {},
      who = 0;
    for (let i = 0; i < M.pos.length / 3; i++) {
      let y = 0;
      for (let k = 0; k < 4; k++) {
        const w = M.wei[i * 4 + k] / 255,
          b = M.bon[i * 4 + k] * 12;
        if (w) y += w * (out[b + 4] * M.pos[i * 3] + out[b + 5] * M.pos[i * 3 + 1] + out[b + 6] * M.pos[i * 3 + 2] + out[b + 7]);
      }
      const q = A.bones[M.bon[i * 4]].replace(/[RL]?\d*[RL]?$/, '');
      part[q] = Math.min(part[q] ?? 9, y);
      if (y < low) ((low = y), (who = M.bon[i * 4]));
    }
    say.push(`${name} ${(low * 1000).toFixed(0)} ${A.bones[who]} (${['hips', 'loin', 'chest', 'neck', 'head', 'arm', 'hand', 'thigh', 'foot'].filter((q) => q in part).map((q) => q + ' ' + (part[q] * 1000).toFixed(0)).join(', ')})`);
  }
  console.log(id.padEnd(9), say.join(' | '));
}
