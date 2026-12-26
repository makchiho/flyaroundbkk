// One wind for everything that moves in it: leaves, grass, cloth, flags, smoke, rain and water.
//
// GLSL:  WIND_GLSL gives  vec2 windAt(vec2 p)  metres a second, east and south, at a place of the scene (P.xz), gusts included. Add uWind and
//        uGust from here (or ...wind) to the uniforms; materials made with mat() of the engine have them already.
// JS:    windAt(x, z) -> [east, south], the very same figures
// The gusts are some sixty to three hundred metres wide and travel with the wind, so that one can see them cross a field.
export const SPAN = 4096; // metres after which the pattern of gusts repeats
const K = (2 * Math.PI) / SPAN,
  WAVES = [
    [14, 8, 1, 0],
    [-11, 31, 0.6, 1.3],
    [72, -46, 0.4, 4],
  ];
const f = (x) => (Number.isInteger(x) ? x + '.' : String(+x.toFixed(6)));
export const WIND_GLSL = `
uniform vec4 uWind;  // metres a second east and south, and how far the gusts have come
uniform float uGust;  // 0 steady .. 1 wild
vec2 windAt(vec2 p) {
  p -= uWind.zw;
  float g = ${WAVES.map(([a, b, w, o]) => `${f(w)} * sin(dot(p, vec2(${f(a * K)}, ${f(b * K)})) + ${f(o)})`).join(' + ')};
  return uWind.xy * max(1. + uGust * .62 * g, .1);
}
`;
export const wind = {
  uWind: { value: { x: 1, y: 0.4, z: 0, w: 0 } },
  uGust: { value: 0.3 },
};
export function windAt(x, z) {
  const w = wind.uWind.value,
    p = x - w.z,
    q = z - w.w;
  let g = 0;
  for (const [a, b, k, o] of WAVES) g += k * Math.sin((p * a + q * b) * K + o);
  const s = Math.max(1 + wind.uGust.value * 0.62 * g, 0.1);
  return [w.x * s, w.y * s];
}
/** the weather sets it once a frame: the mean wind east and south, how gusty, how far the frame of the scene has moved (O of js/land/frame.js) */
let far = [0, 0];
export function blow(east, south, gust, dt, O) {
  const w = wind.uWind.value,
    k = 1 - Math.exp(-dt / 2.5);
  w.x += (east - w.x) * (dt ? k : 1);
  w.y += (south - w.y) * (dt ? k : 1);
  wind.uGust.value += (gust - wind.uGust.value) * (dt ? k : 1);
  // gusts run a little ahead of the mean wind
  far = [(far[0] + w.x * 1.25 * dt) % SPAN, (far[1] + w.y * 1.25 * dt) % SPAN];
  w.z = far[0] - (O.x % SPAN);
  w.w = far[1] - (O.z % SPAN);
}
