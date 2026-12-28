// The colours and kinds of the ground round the eye: five windows (js/land/windows.js) in one stack of pictures, tCover. Layer 0 says what
// lies there, metre by metre: kind, stage of the field, distance to its edge, direction of its rows. Layers 1 to 4 are the satellite's
// picture, each four times as wide as the one before, with the kind of ground in the alpha.
import { O } from './frame.js';
import { WEST, SOUTH } from './height.js';
import { Window } from './windows.js';
import { cover as kinds, four } from './index.js';
export const TEXELS = [1.220703125, 2.44140625, 9.765625, 39.0625, 156.25];
export let size = 2048;
export let layers = [];
export function open(n) {
  size = n;
  layers = TEXELS.map((step, l) => Object.assign(new Window(n, step, l ? 128 : 64), { l, texel: step }));
  Object.assign(kinds, new Window(n, TEXELS[0], 64), { a: new Uint8Array(n * n), stage: new Uint8Array(n * n) });
  for (let l = 0; l < 5; l++) uniforms.uCover_.value[l].z = 1 / (n * TEXELS[l]);
  uniforms.uCoverN.value = n;
}
export const uniforms = {
  tCover_: { value: null },
  uCover_: { value: TEXELS.map(() => four()) }, // as uLand, but 1 / width of the window
  uCoverN: { value: size },
  uGreen: { value: 0 }, // how far the rains have come here, 0 to 1: js/land/rains.js
};
export function place() {
  for (const w of layers) {
    const u = uniforms.uCover_.value[w.l],
      i = Math.floor(w.i0 / size) * size,
      j = Math.floor(w.j0 / size) * size;
    u.x = WEST + i * w.step - O.x;
    u.y = -(SOUTH + j * w.step) - O.z;
    u.w = w.reach;
  }
}
// groundInfo: kind (0 to 31), stage or number, metres to the edge of the field, direction of the rows in radians; kind -1 out of reach
// groundTint: linear colour of the ground as seen from above, for dots px metres wide, and in w the kind (the nearest dot's)
export const COVER_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray tCover_;
uniform vec4 uCover_[5];
uniform float uCoverN;
vec2 coverUv(int l, vec2 xz) { return vec2(xz.x - uCover_[l].x, uCover_[l].y - xz.y) * uCover_[l].z; }
vec4 groundInfo(vec2 xz) {
  vec2 q = abs(xz - uLandC);
  if (max(q.x, q.y) > uCover_[0].w) return vec4(-1., 0., 8., 0.);
  vec2 u = coverUv(0, xz);
  vec4 a = textureLod(tCover_, vec3(u, 0.), 0.), b = texelFetch(tCover_, ivec3(ivec2(floor(fract(u) * uCoverN)), 0), 0);
  return vec4(floor(b.r * 255. + .5), b.g, (abs(a.b - b.b) < .12 ? a.b : b.b) * 8., b.a * 3.14159265);
}
// how much of the ground there is of kind k, 0 to 1: the nearest four dots of the table, by their distance
float shareOf(float k, vec2 xz) {
  vec2 u = coverUv(0, xz) * uCoverN - .5, i = floor(u), f = u - i;
  vec4 s;
  for (int n = 0; n < 4; n++) {
    vec2 o = vec2(float(n & 1), float(n >> 1));
    s[n] = abs(texelFetch(tCover_, ivec3(ivec2(mod(i + o, uCoverN)), 0), 0).r * 255. - k) < .5 ? 1. : 0.;
  }
  return mix(mix(s.x, s.y, f.x), mix(s.z, s.w, f.x), f.y);
}
vec4 tintL(int l, vec2 xz) { return textureLod(tCover_, vec3(coverUv(l, xz), float(l)), 0.); }
// The picture was taken in the dry season. In the rains whatever grows on a slope or a meadow is green, as bright as before; sand, rock and roofs
// stay as they are
uniform float uGreen;
vec3 rained(vec3 c, int l, vec2 xz) {
  float k = floor(texelFetch(tCover_, ivec3(ivec2(floor(fract(coverUv(l, xz)) * uCoverN)), l), 0).a * 255. + .5);
  float w = k == 1. || k == 2. || k == 3. || k == 12. || (k > 13.5 && k < 16.5) ? 1. : k == 10. || k == 4. || k == 5. ? .6 : k == 6. || k == 7. ? .35 : 0.;
  float lum = dot(c, vec3(.3, .55, .15));
  w *= smoothstep(.70, 1., c.r / (c.g + .002)) * (1. - smoothstep(.26, .42, lum));  // what is green already has nothing to gain
  return mix(c, vec3(.76, 1.30, .38) * lum * .94, w * uGreen * .85);
}
vec3 groundTint(vec2 xz, float px) {
  vec2 q = abs(xz - uLandC);
  float d = max(q.x, q.y);
  int l = 1;
  if (d > uCover_[1].w || px > 5.) l = 2;
  if (d > uCover_[2].w || px > 20.) l = 3;
  if (d > uCover_[3].w || px > 80.) l = 4;
  vec3 c = tintL(l, xz).rgb;
  if (l < 4) {
    float t = l == 1 ? 2.44 : l == 2 ? 9.77 : 39.1;
    float k = max(clamp((d / max(uCover_[l].w, 1.) - .75) * 4., 0., 1.), clamp((px / t - 1.) , 0., 1.));
    if (k > 0.) c = mix(c, tintL(l + 1, xz).rgb, k);
  }
  // the satellite writes down light, not what a screen makes of it, and saw it through a blue veil: read as a photograph everything
  // would be far too dark and grey
  c = pow(c, vec3(1.75)) * 1.1;
  c = max(mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.45), 0.) * vec3(1.06, 1., .86);
  if (uGreen > 0.) c = rained(c, l, xz);
  return c;
}
// the kind of ground from the coloured layers, for places beyond groundInfo
float groundKind(vec2 xz) {
  vec2 q = abs(xz - uLandC);
  float d = max(q.x, q.y);
  int l = d < uCover_[1].w ? 1 : d < uCover_[2].w ? 2 : d < uCover_[3].w ? 3 : 4;
  return floor(texelFetch(tCover_, ivec3(ivec2(floor(fract(coverUv(l, xz)) * uCoverN)), l), 0).a * 255. + .5);
}
`;
