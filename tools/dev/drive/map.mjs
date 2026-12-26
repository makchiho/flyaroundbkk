export function map(solid, cx, cz, r, d, y, me, line) {
  const D = [0, 0, 0];
  const rows = [];
  for (let z = -r; z <= r; z += d) {
    let l = '';
    for (let x = -r * 1.6; x <= r * 1.6; x += d) {
      const px = cx + x,
        pz = cz + z,
        g = solid.ground(px, pz, y),
        o = solid.push(px, pz, 0.12, Math.max(g.y, y - 0.5) + 0.4, 1.2, D, false);
      l +=
        line && line(px, pz)
          ? 'o'
          : Math.abs(px - me[0]) < d / 2 && Math.abs(pz - me[1]) < d / 2
            ? '@'
            : Math.hypot(o[0], o[1]) > 0
              ? '#'
              : g.water !== null
                ? '~'
                : g.y > y + 0.05
                  ? g.y > y + 1
                    ? '^'
                    : '+'
                  : { asphalt: '.', concrete: ',' }[g.kind] || g.kind[0];
    }
    rows.push(l);
  }
  return rows.join('\n');
}
