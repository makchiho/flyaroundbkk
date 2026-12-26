// The sun that shines through all doorways of a house at once (js/shade/beam.js has the light itself). One at a time: the place that stands
// round the eye asks for it with sunbeam(), every picture, and what is not asked for goes out.
import * as THREE from 'three';
const v = (value) => ({ value }),
  { max, min, sin, cos } = Math;
export const uniforms = {
  uBeamAt: v(new THREE.Vector4()),
  uBeamA: v(new THREE.Vector3()),
  uBeamB: v(new THREE.Vector3()),
  uBeamDoor: v(new THREE.Vector4()),
  uBeamSun: v(new THREE.Vector4()),
  uBeamC: v(new THREE.Vector3()),
};
let asked = false;
const ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
/** what lets the light through, in metres of a place: { x, w, y, h, z0, z1, stops: [[z, top]] } where it stands: [x, y, z], turn in radians; the eye in its metres */
export function sunbeam(o, at, turn, eye, sun, exposure) {
  const c = cos(turn),
    s = sin(turn),
    x = sun.x * c - sun.z * s,
    z = sun.x * s + sun.z * c,
    k = ss(0.001, 0.008, sun.y) * ss(0.16, 0.06, sun.y);
  if (k <= 0 || Math.abs(z) < 0.9) return;
  asked = true;
  const u = uniforms,
    door = z > 0 ? o.z1 : o.z0;
  u.uBeamAt.value.set(...at, turn);
  u.uBeamDoor.value.set(o.x - o.w / 2, o.x + o.w / 2, o.y, o.y + o.h);
  const along = [x / z, sun.y / z];
  u.uBeamA.value.set(o.x - o.w / 2, o.y, o.z0);
  u.uBeamB.value.set(o.x + o.w / 2, o.y + o.h, o.z1);
  // does the eye see the sun: past both ends of the row, and past what stands in the middle of it
  let sees = z > 0 ? ss(o.z1, o.z1 - 1, eye.z) : ss(o.z0, o.z0 + 1, eye.z);
  const pass = (q, half, top) => {
    const l = q - eye.z;
    if (l * z < 0) return;
    const X = eye.x + along[0] * l - o.x,
      Y = eye.y + along[1] * l;
    sees *= half
      ? ss(half, half - 0.12, Math.abs(X)) * ss(top, top - 0.12, Y)
      : max(ss(0.2, 0.32, Math.abs(X)), ss(top - 0.06, top + 0.06, Y));
  };
  pass(door, o.w / 2, o.y + o.h);
  for (const [q, top] of o.stops) pass(q, 0, top);
  u.uBeamSun.value.set(...along, door, sees);
  const e = k / max(exposure, 1e-3),
    red = ss(0.09, 0.01, sun.y);
  u.uBeamC.value.set(e, e * (0.52 - 0.12 * red), e * (0.2 - 0.1 * red));
}
/** once a picture, before the haze is drawn */
export function settle() {
  if (!asked) uniforms.uBeamC.value.set(0, 0, 0);
  asked = false;
}
