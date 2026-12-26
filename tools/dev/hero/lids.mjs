// depth of the rings round an eye, in millimetres
import { face, FACE, eyelid, HEAD, covered } from '../../../js/play/hero/face.js';
import { slope } from '../../../js/play/hero/mesh.js';
const F = face({ ...FACE, fem: 1 }),
  q = eyelid(F, 1),
  c = q.cols,
  n = q.P.length / 3 / c;
for (let r = 0; r < n; r++) {
  let s = '';
  for (let i = 17; i < 34; i++) {
    const k = (r * c + i) * 3;
    s += `${(q.P[k + 2] * 1000).toFixed(1).padStart(6)}`;
  }
  console.log(r, s);
}
const cov = covered(F);
for (let y = -0.004; y > -0.024; y -= 0.002) {
  let s = '';
  for (let x = 0.018; x < 0.056; x += 0.003) {
    s += cov(x, y + HEAD[1], 0.07) ? '#' : '.';
  }
  console.log(s);
}
const G = [0, 0, 0, 1];
for (let r = 5; r < n; r++) {
  let s = '';
  for (let i = 17; i < 34; i++) {
    const k = (r * c + i) * 3;
    s += ` ${(q.P[k] * 1000).toFixed(0)},${((q.P[k + 1] - HEAD[1]) * 1000).toFixed(0)}`;
  }
  console.log(r, s);
}
