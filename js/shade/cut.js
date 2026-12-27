// The map of what gives way: where roads are cut into the ground or stand on a bank, and where houses are (drawn by js/cut.js from above,
// in two sheets round the eye: about 1 m a dot and 1 km wide, about 5 m a dot and 5 km wide).
//
//   vec4 cutAt(vec2 xz, float h)   h: height of the land there. x the finished height, y how much of it is the road's doing (1 on the road,
//                                  falling to 0 down the bank), z light of its lamps: 1 on asphalt that has some, 0 from 16 m beside it, w 1 under a house
import { four } from '../land/index.js';
export const cut = {
  tCutA: { value: null },
  tCutB: { value: null },
  uCut: { value: [four(), four()] }, // west and north edge in the scene, 1 / width, 1 if it has been drawn
};
export const CUT_GLSL = `
uniform sampler2D tCutA, tCutB;
uniform vec4 uCut[2];
vec4 cutAt(vec2 xz, float h) {
  vec4 c = vec4(0.);
  vec2 a = (xz - uCut[0].xy) * uCut[0].z, b = (xz - uCut[1].xy) * uCut[1].z, q = abs(a - .5), r = abs(b - .5);
  float m = max(q.x, q.y), n = max(r.x, r.y);
  if (n < .5 && uCut[1].w > .5) c = textureLod(tCutB, b, 0.) * (1. - smoothstep(.46, .5, n));
  if (m < .5 && uCut[0].w > .5) c = mix(textureLod(tCutA, a, 0.), c, smoothstep(.46, .5, m));
  return vec4(h + c.x * c.y, c.yzw);
}
float lampSpill(vec2 p) { return cutAt(p, 0.).z; }
`;
