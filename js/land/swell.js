// How much swell there is: it needs room, and the sea. Of twelve directions, how many have open sea for 2300 m? Four or more: a coast (half of its
// directions are land). None or one: Maya Bay, the lagoon of Ko Hong. A lake, a river, a reservoir: none, however wide. No three.js:
// tools/test/swell.mjs runs it in Node.
const FRESH = 24; // js/land/paint.js, for some 600 m round the eye; further out all water is 9
/** Is there open sea in direction i of twelve? water(e, n): its level, or null on land; kind(e, n): what covers the ground; metres from the eye */
export function open(i, water, kind) {
  const a = (i * Math.PI) / 6,
    e = Math.cos(a),
    n = Math.sin(a);
  let wet = false;
  // it may begin with 500 m of land, for whoever stands behind the beach
  for (let d = 0; d <= 2300; d += d < 600 ? 60 : 100) {
    const w = water(e * d, n * d);
    if (w !== null && Math.abs(w) < 0.3) {
      if (d < 600 && kind(e * d, n * d) === FRESH) return false;
      wet = true;
    } else if (wet || d > 500) return false; // (the walls of Maya Bay are thin)
  }
  return true;
}
/** 0 calm, 1 a coast. ways: twelve answers */
export const strength = (ways) => Math.min(1, Math.max(0, (ways.reduce((a, b) => a + b, 0) - 1) / 3));
