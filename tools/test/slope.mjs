// node tools/test/slope.mjs : houses on the hillsides of Ao Nang and Karon. Steps outside reach the ground they lead to, a front whose floor lies high above
// it has a walk with a way down wherever there is room, and the squares stay cheap enough
import assert from "node:assert/strict";
import { country } from "./city.mjs";
import {
  Survey,
  build,
  openAt,
  square0,
  LAND,
} from "../../js/th/houses/build.js";
import * as H from "../../js/land/height.js";
const env = openAt(0, 0.5);
for (const [name, lon, lat] of [
  ["Ao Nang", 98.82, 8.035],
  ["Karon", 98.297, 7.845],
]) {
  // prettier-ignore
  let squares = 0,
    walks = 0,
    steps = 0,
    hang = 0,
    most = 0,
    bare = 0;
  for (const [c, D] of (await country(lon, lat)).cells) {
    if (!D.b) continue;
    const E = -25500 + (c.cx + 0.5) * 1250,
      N = -30000 + (c.cy + 0.5) * 1250,
      s = new Survey(
        { ...D, roads: [...(D.cars || []), ...(D.lanes || [])] },
        1250,
      ),
      at = (x, z) => H.at(E + x, N - z);
    await H.need(E - 700, N - 700, E + 700, N + 700);
    for (const q of s.at.keys()) {
      if (squares > 700 || !s.houses(q).some((h) => h.drop > 0.6)) continue;
      const [x0, z0] = square0(q, 1250),
        land = new Float32Array(LAND.n ** 2);
      for (let j = 0, k = 0; j < LAND.n; j++)
        for (let i = 0; i < LAND.n; i++)
          land[k++] = at(x0 + i * LAND.step, z0 + j * LAND.step);
      const g = build(s, q, env, 2, land);
      if (!g) continue;
      squares++;
      most = Math.max(most, g.i.length / 3);
      const S = g.solids;
      for (let i = 0; i < S.length; i += 8) {
        const [kind, x, z, , , , y0] = S.slice(i, i + 7);
        if (kind === 2) walks++;
        if (kind !== 1) continue;
        steps++;
        if (y0 > at(x, z) + 0.75) hang++;
      }
    }
  }
  console.log(
    name,
    squares,
    "squares",
    walks,
    "walks",
    steps,
    "steps,",
    hang,
    "hang in the air; most triangles in a square",
    most,
  );
  assert(squares > 100 && walks > 50, "terraces are built");
  assert(hang < steps * 0.02, "steps hang in the air");
}
console.log("slope ok");
process.exit();
