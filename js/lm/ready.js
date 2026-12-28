// The last sums over a shape before the graphics card gets it, done where it is built (yard-worker.js): how far it reaches, and its corners' numbers in
// the smaller type if that will do. The same sums as three.js, to the last digit. No drawing code in here.
/** p: places, three numbers each -> [least x, y, z, greatest x, y, z] */
export function boxOf(p) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const v = p[i + k];
      if (v < b[k]) b[k] = v;
      if (v > b[k + 3]) b[k + 3] = v;
    }
  return b;
}
/** -> middle and radius of the ball round it */
export function ballOf(p, b = boxOf(p)) {
  const x = (b[0] + b[3]) * 0.5,
    y = (b[1] + b[4]) * 0.5,
    z = (b[2] + b[5]) * 0.5;
  let r = 0;
  for (let i = 0; i < p.length; i += 3) {
    const dx = x - p[i],
      dy = y - p[i + 1],
      dz = z - p[i + 2];
    r = Math.max(r, dx * dx + dy * dy + dz * dz);
  }
  return [x, y, z, Math.sqrt(r)];
}
/** o: { p, i, ... } of typed arrays */
export function ready(o) {
  o.box = boxOf(o.p);
  o.ball = ballOf(o.p, o.box);
  if (o.p.length / 3 <= 65535 && !(o.i instanceof Uint16Array)) o.i = Uint16Array.from(o.i);
  return o;
}
/** the triangles all (three corners each) in two lists: own(first corner) says which belong to the second; see split.js */
export function cut(all, own) {
  let n = 0;
  for (let i = 0; i < all.length; i += 3) if (own(all[i])) n += 3;
  const parts = [new all.constructor(all.length - n), new all.constructor(n)],
    at = [0, 0];
  for (let i = 0; i < all.length; i += 3) {
    const q = own(all[i]) ? 1 : 0;
    for (let k = 0; k < 3; k++) parts[q][at[q]++] = all[i + k];
  }
  return parts;
}
/** middle and radius of the ball round the box of the corners J of p, as getBoundingSphere() of three.js has it */
export function ballOfBox(p, J) {
  const a = [Infinity, Infinity, Infinity],
    b = [-Infinity, -Infinity, -Infinity];
  for (const j of J)
    for (let k = 0; k < 3; k++) {
      const v = p[j * 3 + k];
      if (v < a[k]) a[k] = v;
      if (v > b[k]) b[k] = v;
    }
  const d = b.map((v, k) => v - a[k]);
  return [...a.map((v, k) => (v + b[k]) * 0.5), Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) * 0.5];
}
