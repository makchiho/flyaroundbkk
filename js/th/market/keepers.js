// Somebody behind the table: sellers for the stalls of kit/houses.js. rows: [x, z, turn, y, wide] as the stall was put (turn as for g.at, its goods
// towards +z, y the ground it stands on); they sit on a stool at its back while hours [from, to] last. first: a number of their own for their clothes.
const { sin, cos, PI, hypot } = Math;
export function keepers(P, rows, hours, first) {
  const S = rows.map(([x, z, turn, y = 0], i) => { const a = (turn * PI) / 180, out = 0.86, off = 0.3 * sin(first + i * 2.4), k = first + i; return [x - out * sin(a) + off * cos(a), y, z - out * cos(a) - off * sin(a), turn + 10 * sin(k * 3.1), k]; }); // prettier-ignore
  P.copies('stools', { near: 40, far: 90 }, (g) => g.ink('plain', 0xb8302a).round([[0.17, 0], [0.13, 0.43], [0.16, 0.44], [0, 0.45]], g.fine ? 12 : 6), S.map(([x, y, z]) => [x, y, z])); // prettier-ignore
  P.here((P) => {
    import('./folk.js').then(({ sit, seller }) => P.tick((dt, eye, t, h) => { // prettier-ignore
      if (h < hours[0] || h >= hours[1]) return;
      for (const [x, y, z, a, k] of S) if (hypot(x - eye.x, z - eye.z) < 90) sit(P, x, y + 0.45, z, a, k, seller(k, h > 6.5 && h < 17.5), 7);
    })).catch((e) => console.warn('keepers', e)); // prettier-ignore
  });
}
