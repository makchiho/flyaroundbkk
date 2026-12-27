// Whether somebody swims in the sea or in a river, from nothing but the height of the water round about: the page knows no more than that.

const RING = Array.from({ length: 12 }, (_, i) => [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)]);
/**
 * Salt is where water at the height of the sea goes on in most directions. A river as low as that near its mouth has banks; a lagoon or a
 * cove has rocks close by, but the sea all round them. A mouth wider than half a kilometre counts as sea.
 * level(x, z): whether water at the height of the sea stands there; places in metres
 */
export function salt(level, x, z) {
  if (!level(x, z)) return false;
  const round = (r) => RING.reduce((n, [a, b]) => n + (level(x + r * a, z + r * b) ? 1 : 0), 0);
  return round(250) > 4 || round(1000) > 6;
}
