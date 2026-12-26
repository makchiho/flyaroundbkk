// points of a turned group in the metres of its place, for --walk: node tools/dev/phuket/turn.mjs x z turn  x1 z1 x2 z2 ...
const [ox, oz, t, ...p] = process.argv.slice(2).map(Number), a = (t * Math.PI) / 180, R = [Math.cos(a), -Math.sin(a)], F = [-R[1], R[0]]; // prettier-ignore
const out = [];
for (let i = 0; i < p.length; i += 2)
  out.push([ox + R[0] * p[i] + F[0] * p[i + 1], oz + R[1] * p[i] + F[1] * p[i + 1]].map((q) => q.toFixed(2)).join());
console.log(out.join(' '));
