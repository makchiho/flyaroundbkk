// The ground as animals ask for it: the land of the country and the streets, walls and waters of the town, by scene metres and by country metres
import { land, KIND } from '../../land/index.js';
import { relief } from '../pads.js';
import { O, toScene, toCountry, home } from '../../land/frame.js';
import { old } from '../../land/height.js';
import { CITY } from '../../city.js';
import * as solid from '../../play/solid.js';
import { region } from '../../sound/place.js';
import { sets as cables, STEP } from '../../mod/cables.js';
import { wares } from '../../mod/signs.js';
import { lampSets } from '../../lights.js';
import { clock } from '../../play/online/clock.js';
import { cluttered } from './clutter.js';
import { SITES } from './sites.js';
const NAME = Object.fromEntries(Object.entries(KIND).map(([k, i]) => [i, k])),
  PAVED = new Set(['concrete', 'tile', 'wood', 'metal', 'brick', 'stone', 'pavement']);
const G = {};
const under = (x, z, y) => solid.ground(x, z, y ?? land.at(x, z) + 0.4, G);
export const ground = (x, z, y) => under(x, z, y).y;
export const water = (x, z) => solid.wet(x, z);
// the old, flat city: the country's data call all of it town, only its own streets, waters and list of parks know better
const flat = (x, z) => old(x + O.x, -z - O.z);
// is all known that decides who lives in a square? The lakes of the old city come by a way of their own: whoever settled before them would find
// other animals than the next player. After a minute without them the square does without
let since = 0;
const known = (x, z, r) =>
  solid.ready(x, z, r) && (!flat(x, z) || solid.watered() || performance.now() - (since ||= performance.now()) > 60000);
const park = (x, z) => (CITY.parks || []).some(([E, N, r]) => Math.hypot(E - O.x - x, -N - O.z - z) < r);
// what lies there: a kind of land, or in town 'pave' and 'road'; 'none' inside a house
const kindAt = (x, z) => {
  const g = under(x, z);
  if (g.water !== null || g.kind === 'water') return 'water';
  if (flat(x, z)) return g.kind === 'asphalt' ? 'road' : park(x, z) ? 'lawn' : 'town';
  const k = NAME[land.kind(x, z)];
  if (g.kind === 'asphalt') return 'road';
  if (PAVED.has(g.kind) && (k === 'none' || k === 'town')) return 'pave';
  if (k !== 'none') return k;
  return g.kind === 'grass' ? 'grass' : g.kind === 'sand' ? 'sand' : 'town';
};
const SUNS = [
  [0.2, 0.82, 0.54],
  [-0.41, 0.82, 0.41],
]; // east, up, south; the same in every season, or they would move house
const o3 = [0, 0, 0],
  S = [0, 0];
const scene = (E, N) => {
  S[0] = E - O.x;
  S[1] = -N - O.z;
  return S;
};
export const w = {
  sites: SITES,
  region,
  scene,
  ground,
  bare: (x, z) => land.at(x, z),
  water,
  get month() {
    return clock.date().month;
  },
  at: (E, N) => land.at(...scene(E, N)),
  // a rock that a place made by hand has in the sea: its fine height, or null
  rock(E, N) {
    const r = relief(E, N, true);
    return r && r.part > 0.99 ? r.y : null;
  },
  waterAt: (E, N) => water(...scene(E, N)),
  kind: (E, N) => kindAt(...scene(E, N)),
  cover(E, N) {
    const [x, z] = scene(E, N);
    if (!land.on || flat(x, z)) return kindAt(x, z);
    return land.water(x, z) !== null ? 'water' : NAME[land.kind(x, z)];
  },
  // how built up it is; the old city has no kinds of land, there it is all town but for the parks
  town(E, N) {
    if (old(E, N)) return park(...scene(E, N)) ? 0.2 : 1;
    const k = land.kind(...scene(E, N));
    return k === KIND.town ? 0.6 : k === KIND.none && home() ? 1 : 0;
  },
  // does the open sea lie near?
  sea(E, N) {
    if (old(E, N)) return false;
    for (const [a, b] of [[0, 0], [180, 0], [-180, 0], [0, 180], [0, -180]]) {
      const [x, z] = scene(E + a, N + b),
        s = land.water(x, z);
      if (s !== null && Math.abs(s) < 1.2 && land.at(x, z) < -0.8) return true;
    }
    return false;
  }, // prettier-ignore
  // where to wait for the end of the rain: by the nearest wall that can be reached in a straight line, rather one with a roof over it;
  // without any, off into the open. [x, z, which way to look out, found one?]
  refuge(x, y, z, me) {
    let best = null,
      score = 1e9;
    for (let k = 0; k < 16; k++) {
      const a = k * 0.3927,
        ex = Math.cos(a),
        ez = -Math.sin(a),
        r = this.way(x, y, z, x + ex * 18, z + ez * 18) * 18;
      if (r >= 17.9) continue;
      const d = Math.max(0, r - 0.55),
        u = x + ex * d,
        v = z + ez * d,
        g = ground(u, v, y + 0.6);
      if (Math.abs(g - y) > 1.2) continue;
      const dry = solid.ray(u, g + 0.5, v, u, g + 5, v, 0.2) < 1,
        s = d + (dry ? 0 : 9);
      if (s < score) ((score = s), (best = [u, v, a + Math.PI, true]));
    }
    if (best) return best;
    const a = Math.atan2(me.z - z, x - me.x);
    return [x + Math.cos(a) * 60, z - Math.sin(a) * 60, a, false];
  },
  soaked(E, N, K) {
    return !K.bath && !K.wade && !K.shore && !K.flies && land.flood?.(...scene(E, N)) != null;
  },
  // free ground of radius r: no wall, no steep slope, no street
  ok(E, N, r, K) {
    const [x, z] = scene(E, N),
      y = under(x, z).y;
    if (G.kind === 'asphalt' && !K.where.includes('road')) return false;
    if (G.water !== null && G.water - y > 0.9) return false;
    // a flooded field is for buffalo, herons and frogs; the others keep their feet dry
    if (this.soaked(E, N, K)) return false;
    if (Math.abs(land.at(x + 1.5, z) - land.at(x - 1.5, z)) + Math.abs(land.at(x, z + 1.5) - land.at(x, z - 1.5)) > 2.2)
      return false;
    if (y < 1 && (wares(x, z, r + 0.6) || cluttered(E, N, r))) return false;
    solid.push(x, z, r, y, 0.5, o3);
    return Math.hypot(o3[0], o3[1]) < 0.02; // how far it was pushed
  },
  // in town: to more than half of all sides three metres and a half without a wall, and to one side twelve
  open(E, N) {
    const [x, z] = scene(E, N);
    if (!solid.stat.blocks) return true;
    const y = ground(x, z) + 0.6;
    let n = 0,
      far = false;
    for (let k = 0; k < 8; k++) {
      const c = Math.cos(k * 0.785),
        s = Math.sin(k * 0.785);
      if (solid.ray(x, y, z, x + c * 3.5, y, z + s * 3.5, 0.3) < 1) continue;
      n++;
      far ||= solid.ray(x, y, z, x + c * 12, y, z + s * 12, 0.3) >= 1;
    }
    return n > 4 && far;
  },
  // out of the sun from before noon until late in the afternoon: something stands between here and the sun of eleven, and that of half past two
  shade(E, N) {
    const [x, z] = scene(E, N),
      y = ground(x, z) + 0.3;
    for (const [e, up, s] of SUNS) if (solid.ray(x, y, z, x + e * 16, y + up * 16, z + s * 16, 0.2, true) >= 1) return false;
    return true;
  },
  free(E, N, E2, N2) {
    const [x, z] = scene(E, N),
      y = ground(x, z) + 0.3,
      [u, v] = scene(E2, N2);
    if (solid.ray(x, y, z, u, ground(u, v) + 0.3, v, 0.4) < 1) return false;
    // nor a street or water across the way
    for (let k = 1; k < 8; k++) if (water(x + ((u - x) * k) / 8, z + ((v - z) * k) / 8) !== null) return false;
    // nor what the shops have put out
    const n = flat(x, z) ? Math.ceil(Math.hypot(u - x, v - z) / 0.7) : 0;
    for (let k = 1; k < n; k++)
      if (wares(x + ((u - x) * k) / n, z + ((v - z) * k) / n, 0.8) || cluttered(E + ((E2 - E) * k) / n, N + ((N2 - N) * k) / n))
        return false;
    return true;
  },
  shore(E, N, r) {
    const [x, z] = scene(E, N);
    for (let k = 0; k < 8; k++) if (water(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r) !== null) return true;
    return false;
  },
  // something broad enough to lie on, at the height of a wall or a car, near by
  wall(E, N, s) {
    const [x0, z0] = scene(E, N),
      y0 = ground(x0, z0);
    for (let k = 0; k < 9; k++) {
      const a = s * 1.7 + k * 2.4,
        r = 0.6 + k * 0.45,
        x = x0 + Math.cos(a) * r,
        z = z0 + Math.sin(a) * r,
        h = ground(x, z, y0 + 2.4) - y0;
      if (h > 0.45 && h < 2.4) {
        const c = toCountry(x, z);
        return { E: c[0], N: c[1], h };
      }
    }
    return null;
  },
  // the nearest thing a cock can flutter up on: what stands in the way at the height of its breast, if the top is within reach.
  // [x, z, height of the top in the scene, side it was reached from]; scene metres
  rail(x, z, y, s) {
    let best = null;
    for (let k = 0; k < 24; k++) {
      const a = s + k * 0.2618,
        c = Math.cos(a),
        e = -Math.sin(a),
        d = solid.ray(x, y + 0.4, z, x + c * 15, y + 0.4, z + e * 15, 0.1, true) * 15; // no cars
      if (d > 14.9 || (best && d > best[4] - 0.4)) continue;
      for (const in_ of [0.06, 0.14, 0.3]) {
        const u = x + c * (d + in_),
          v = z + e * (d + in_),
          top = ground(u, v, y + 2.4);
        if (!G.on && top - y > 0.45 && top - y < 2.4 && top - land.at(u, v) > 0.4 && water(u, v) === null) {
          best = [u, v, top, a, d];
          break;
        }
      }
    }
    return best;
  },
  // ---- by scene metres, for the animals on their way ----
  way: (x, y, z, u, v) => solid.ray(x, y + 0.25, z, u, ground(u, v, y + 0.5) + 0.25, v, 0.3),
  // whether anything stands between two points; whether a body has room at a place
  clear: (x, y, z, u, v, q) => solid.ray(x, y, z, u, v, q, 0.12),
  room: (x, y, z, r) => solid.push(x, z, r, y + 0.1, 0.35, o3, false)[2] === 0,
  dry(x, z, K) {
    const s = water(x, z);
    return s === null || K?.swim || K?.where.includes('water') || s - land.at(x, z) < 0.25;
  },
  push(b, r) {
    if (!solid.stat.blocks) return;
    // a large one in a hurry does not go through the rails of a fence either
    const high = b.h.K.big && b.mode !== 'calm' ? Math.max(0.4, 0.6 * b.B.height * b.scale) : 0.4;
    solid.push(b.x, b.z, Math.max(0.12, r * b.scale), b.y, high, o3, b);
    b.x += o3[0];
    b.z += o3[1];
  },
  under: (x, z, y) => under(x, z, y).kind,
};
// habitat.js asks for water by country metres, life.js by scene metres
export const country = { ...w, water: w.waterAt };
Object.defineProperty(country, 'month', { get: () => clock.date().month });
// the topmost wires round x, z: [ax, ay, az, bx, by, bz, sag, length, strand], places from x, z; flocks.js along() tells where a point of one hangs
export function wires(x, z, r) {
  const out = [];
  for (const o of cables.values()) {
    const dx = o.frame[0] - O.x - x,
      dz = o.frame[1] - O.z - z;
    for (let i = 0; i < o.length; i += STEP) {
      if (o[i + 7] < 0) continue; // the line into a house
      const ax = o[i] + dx,
        az = -o[i + 1] + dz,
        bx = o[i + 3] + dx,
        bz = -o[i + 4] + dz,
        l = Math.hypot(bx - ax, bz - az);
      if (l < 6 || l > 70 || Math.hypot((ax + bx) / 2, (az + bz) / 2) > r) continue;
      // as js/mod/cables.js strings them for poles of each kind: four wires on the crossarm, in villages only the spools; its dice, in its order
      const nx = -(bz - az) / l,
        nz = (bx - ax) / l,
        how = o[i + 12],
        k2 = (l / 30) ** 2,
        [lx0, lz0, lx1, lz1] = [o[i + 8], -o[i + 9], o[i + 10], -o[i + 11]];
      let q = o[i + 6] * 233280;
      const roll = () => (q = (q * 9301 + 49297) % 233280) / 233280,
        hang = (h, w, sag) => {
          const a = w + (roll() - 0.5) * 0.04;
          (roll(), roll());
          out.push([ax + nx * a + lx0 * h, o[i + 2] + h, az + nz * a + lz0 * h, bx + nx * a + lx1 * h, o[i + 5] + h, bz + nz * a + lz1 * h, sag, l, roll()]); // prettier-ignore
        };
      if (how < 3) for (const w of [-1.05, -0.4, 0.4, 1.05]) hang(how ? 10.8 : 10.55, w, 0.45 * k2 + 0.1);
      else for (let j = 0; j < 4; j++) hang(7.2 + j * 0.2, 0.17, 0.35 * k2 + 0.12 + roll() * 0.08);
    }
  }
  // the same order for everybody, whichever cell came first
  return out.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
}
export { flat, known };
export function lamps(x, z, r, most) {
  const out = [];
  for (const { a, frame } of lampSets.values())
    for (let i = 0; i < a.length; i += 4) {
      const X = a[i] + frame[0] - O.x,
        Z = a[i + 2] + frame[1] - O.z,
        d = Math.hypot(X - x, Z - z);
      if (d < r) out.push([X, a[i + 1], Z, d]);
    }
  return out.sort((p, q) => p[3] - q[3]).slice(0, most);
}
export { solid, land, toScene, toCountry };
