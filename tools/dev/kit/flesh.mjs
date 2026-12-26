// node tools/dev/kit/flesh.mjs: a first seated body laid with js/th/kit/flesh.js. Says what it costs and whether the net is closed and looks outward
import { Flesh, trunk, limb, flip, lay } from '../../../js/th/kit/flesh.js';
import { Shape } from '../../../js/th/kit/mesh.js';
// shares of the height from the seat to the crown, as in kit/figures.js
const TORSO = [[0.02, 0.2, 0.15, -0.05], [0.12, 0.185, 0.14, -0.045], [0.2, 0.152, 0.112, -0.04], [0.28, 0.146, 0.104, -0.035], [0.37, 0.168, 0.114, -0.03], [0.46, 0.202, 0.124, -0.026], [0.54, 0.222, 0.122, -0.028], [0.6, 0.216, 0.104, -0.034], [0.64, 0.17, 0.082, -0.036], [0.664, 0.1, 0.068, -0.034], [0.69, 0.064, 0.06, -0.028], [0.74, 0.058, 0.057, -0.02]]; // prettier-ignore
const shoulder = [0.222, 0.582, -0.036, 0.06], elbow = [0.305, 0.4, -0.045, 0.047], ramp = [0.5, 0.58, 0.006, 0.05]; // prettier-ignore
export const seated = new Flesh(
  [
    { of: trunk(TORSO) },
    { of: limb([[-0.1, 0.105, -0.03, 0.115], [-0.405, 0.088, 0.14, 0.085], [0.14, 0.138, 0.258, 0.05]], 1), k: 0.03, join: 0.05 }, // prettier-ignore
    { of: limb([[0.1, 0.105, -0.03, 0.115], [0.405, 0.084, 0.14, 0.083], [-0.08, 0.05, 0.3, 0.049], [-0.2, 0.04, 0.29, 0.035]], 1), k: 0.03, join: 0.02 }, // prettier-ignore
    { of: flip(limb([shoulder, elbow, [0.335, 0.26, 0.14, 0.034], [0.342, 0.2, 0.225, 0.027]])), k: 0.004, join: ramp },
    { of: limb([shoulder, elbow, [0.215, 0.276, 0.1, 0.042], [0.09, 0.21, 0.19, 0.029]]), k: 0.004, join: ramp },
  ],
  { floor: 0.002 },
);
for (const cell of [0.07, 0.034, 0.0165]) {
  const t = performance.now(), { P, N, I } = seated.net(cell), ms = performance.now() - t, sides = new Map(); // prettier-ignore
  let inward = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => P.subarray(I[i + k] * 3, I[i + k] * 3 + 3)), n = N.subarray(I[i] * 3, I[i] * 3 + 3), u = b.map((q, k) => q - a[k]), v = c.map((q, k) => q - a[k]); // prettier-ignore
    if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0)
      inward++;
    for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) { const e = I[i + p] < I[i + q] ? `${I[i + p]} ${I[i + q]}` : `${I[i + q]} ${I[i + p]}`; sides.set(e, (sides.get(e) || 0) + 1); } // prettier-ignore
  }
  const g = new Shape(2);
  lay(g, seated, cell, [[() => g.ink('cloth', 0xe08020), (p) => 0.6 + p[0] * 1.1 - p[1]], [() => g.ink('gold')]]);
  console.log(`cell ${cell}: ${I.length / 3} triangles in ${ms | 0} ms, ${inward} look inward, ${[...sides.values()].filter((n) => n % 2).length} open edges; laid in two inks ${g.tris}`); // prettier-ignore
}
