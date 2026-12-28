// The railing along a kerb (kind 1) is open where the buses stop, or nobody gets to their doors: 6 metres to either side of a shelter
export function openRail([k, line], stops, r = 6) {
  if (k !== 1) return [[k, line]];
  const out = [];
  let now = [];
  const end = () => (now.length > 1 && out.push([k, now]), (now = []));
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      d = [b[0] - a[0], b[1] - a[1]],
      l = Math.hypot(...d) || 1,
      at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t];
    // from, to: the shares of this piece within reach of a shelter
    const shut = stops
      .map(({ x, y }) => {
        const m = ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / l,
          h = r * r - (((x - a[0]) * d[1] - (y - a[1]) * d[0]) / l) ** 2;
        return h > 0 ? [(m - Math.sqrt(h)) / l, (m + Math.sqrt(h)) / l] : null;
      })
      .filter((s) => s && s[1] > 0 && s[0] < 1)
      .sort((p, q) => p[0] - q[0]);
    let t = 0;
    for (const [from, to] of shut) {
      if (from > t) now.push(...(now.length ? [] : [at(t)]), at(from));
      if (to > t) (end(), (t = to));
    }
    if (t < 1) now.push(...(now.length ? [] : [at(t)]), b);
  }
  end();
  return out;
}
