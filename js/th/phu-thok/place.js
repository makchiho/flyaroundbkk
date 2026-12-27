// Wat Phu Thok: where it stands is from the open map, the heights from the open land. x is east, z south.
import { at, outline, wall, FOOT, LONG } from './rock.js';
import { CLIMB } from './way.js';
const strip = (L, w) => { const s = (k) => L.map(([x, z], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - ((b[1] - a[1]) / l) * w * k, z + ((b[0] - a[0]) / l) * w * k]; }); return [...s(1), ...s(-1).reverse()]; }; // prettier-ignore
// trodden earth round the foot of the rock
const ROUND = Array.from({ length: Math.ceil(LONG / 6) }, (_, i) => at(i * 6, Math.max(3.8, wall(i * 6, -21) + 2.8)).slice(0, 2));
// open grass from the gate up to the rock; its edge wanders, as a wood's does
const GLADE = [[-34, 246], [22, 246], [62, 150], [112, 60], [98, 14], [-10, 14], [-24, 150]].flatMap(([x, z], i, L) => { const [X, Z] = L[(i + 1) % L.length], l = Math.hypot(X - x, Z - z), n = Math.ceil(l / 4); return Array.from({ length: n }, (_, k) => { const t = k / n, w = Math.sin(Math.PI * t) * (4 * Math.sin(t * l * 0.13 + i) + 2.4 * Math.sin(t * l * 0.41 + 2 * i)); return [x + (X - x) * t + ((Z - z) / l) * w, z + (Z - z) * t - ((X - x) / l) * w]; }); }); // prettier-ignore
export const place = {
  id: 'phu-thok',
  name: 'Wat Phu Thok',
  local: 'วัดภูทอก',
  lon: 103.88186,
  lat: 18.13461,
  yaw: 0,
  arrive: { of: 'phu-thok', x: -2, z: 229, yaw: 9, pitch: 0.27 },
  reach: 6000,
  rock: { tint: 0xa35f3f, r: 420 },
  // the open heights make one smooth hill of rock and slope: what stands sheer is cut free of it, and the ridge north of it lowered
  pads: [
    { poly: [[-40, -205], [96, -205], [70, -300], [10, -390], [-40, -330]], y: -34, soft: 60, cap: true },
    // and the brow of the slope south of it, that hid the wall from whoever stands at the gate
    { poly: [[-34, 78], [100, 78], [90, 104], [-20, 104]], y: -45, soft: 62, cap: true },
    { poly: outline(9), y: FOOT, soft: 46, cap: true },
    { poly: outline(9), y: FOOT, soft: 16 },
  ], // prettier-ignore
  clear: [outline(11), { poly: strip(CLIMB, 3), grass: true }, strip(CLIMB, 1.3), { poly: GLADE, grass: true }, [[-14, 209], [6, 209], [6, 233], [-14, 233]]],
  ground: [{ poly: strip(ROUND, 1.6), kind: 7 }],
  about:
    'A rock of red sandstone stands alone in the plain of Bueng Kan. From 1969 on a forest monk and the people of the villages built stairs and walkways of wood up and round it, seven levels for seven steps of the mind. Monks live here: one goes quietly.',
}; // prettier-ignore
