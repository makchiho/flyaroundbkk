// The lamps and shops of the main streets on the houses beside them at night, in the towns of the country: a map of six kilometres round
// the eye, made again as it travels. It takes the place of Bangkok's avenues on the sheet (js/lightmap.js) while the eye is out there.
import { G, S, cells } from './engine.js';
import { hooks } from './hooks.js';
import { CITY } from './city.js';
import { elsewhere, steps } from './lightmap.js';
import { toCountry } from './land/frame.js';
import { own } from './country.js';
import { CELL, even, shed } from './avenuelight.js';
import { TUNNEL } from './roadbed.js';
const N = 256,
  WIDE = N * CELL,
  UNPAVED = 8,
  UNLIT = 128;
let out = false, // Bangkok's avenues are not on the sheet
  busy = false,
  news = 0, // cells that have come or gone
  known = -1,
  when = 0;
const mid = { E: 0, N: 0 };
hooks.cell.push((c) => c.wild && news++);
hooks.drop.push((c) => c.wild && news++);
function* build(E, M) {
  const box = { x: E - WIDE / 2, y: M + WIDE / 2, w: N, h: N, rgba: new Float32Array(N * N * 4) };
  for (const c of [...cells.values()]) {
    const ox = CITY.grid.x + (c.cx + 0.5) * S,
      oy = CITY.grid.y + (c.cy + 0.5) * S;
    if (!c.wild || Math.max(Math.abs(ox - E), Math.abs(oy - M)) > (WIDE + S) / 2) continue;
    for (const L of c.plan.cars || []) if (L.c <= 3 && !(L.f & (UNLIT | UNPAVED | TUNNEL))) shed(box, L, ox, oy);
    yield;
  }
  even(box.rgba);
  yield* elsewhere({ x: box.x, y: box.y, cell: CELL, w: N, h: N }, box.rgba);
}
const run = (it) => {
  busy = true;
  steps(it, () => (busy = false));
};
hooks.under.push((eye) => {
  if (busy) return;
  const [E, M] = toCountry(eye.x, eye.z),
    away = !own(Math.floor((E - CITY.grid.x) / 5000), Math.floor((M - CITY.grid.y) / 5000));
  if (!away) {
    if (out) run(elsewhere(null));
    out = false;
    return;
  }
  const far = Math.max(Math.abs(E - mid.E), Math.abs(M - mid.N)) > WIDE * 0.15,
    now = performance.now();
  if (G.uNight.value < 0.01 || (out && !far && (known === news || now - when < 4000))) return;
  out = true;
  known = news;
  when = now;
  mid.E = Math.round(E / CELL) * CELL;
  mid.N = Math.round(M / CELL) * CELL;
  run(build(mid.E, mid.N));
});
