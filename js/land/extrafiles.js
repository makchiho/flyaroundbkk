// What is neither house nor road, by land tiles (th/extra/A_B.png, layout in th/FORMAT.md): runways, piers, dams, pylons, tanks ... for the
// page, workers and Node.
import { bytes } from '../data.js';
import { unpack } from './mapfiles.js';
import { ints } from './netfiles.js';

export const KINDS =
  '- runway taxiway apron helipad pier breakwater dam weir pylon powerline watertower mast tank silo windturbine solar wall cablecar lighthouse lookout'.split(
    ' ',
  );
const FORMS = ['point', 'line', 'area'];
let base = 'th/extra/',
  have;
// url: where th/extra/ lies, with a slash at the end, for workers and tests
export const extraAt = (url) => (base = url);

// -> [{ kind, form, width, height, kv, name: [English, Thai], xy }] or null
//   xy: Float64Array x0, y0, x1, y1 ... in country metres: one point, a line, or the outline of an area (not closed)
//   width: metres, of lines and points; height: metres; kv: only power lines, thousands of volts (0: not known)
export async function extra(A, B) {
  have ??= fetch(base + 'index.json').then((r) => r.json());
  if (!(await have).includes(`${A}_${B}`)) return null;
  const t = unpack(await bytes(`${base}${A}_${B}.png`)),
    m = t.k.length,
    n = ints(t.n, m, false),
    q = ints(t.q, m, false),
    all = n.reduce((s, v) => s + v, 0),
    dx = ints(t.x, all, true),
    dy = ints(t.y, all, true),
    out = [];
  for (let i = 0, p = 0, x = 0, y = 0; i < m; i++) {
    const xy = new Float64Array(n[i] * 2),
      kind = KINDS[t.k[i]],
      line = kind === 'powerline';
    for (let j = 0; j < n[i]; j++, p++) {
      xy[j * 2] = (x += dx[p]) / 10;
      xy[j * 2 + 1] = (y += dy[p]) / 10;
    }
    const h = t.h[i] / 10;
    out.push({
      kind,
      form: FORMS[t.f[i]],
      width: t.w[i] / 10,
      height: line ? 0 : h,
      kv: line ? h : 0,
      name: q[i] ? t.names[q[i] - 1] : ['', ''],
      xy,
    });
  }
  return out;
}
