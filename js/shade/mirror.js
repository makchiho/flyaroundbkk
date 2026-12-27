// The picture that lies in still water: the scene drawn once more, upside down, below the water nearest to the eye. In Bangkok that is the
// river (js/shade/water.js); elsewhere a pond or lake that a place has asked for with mirrorAt() of js/engine.js.
//
//   vec4 mirrored(vec3 P, vec3 N, float d)   what is seen at a point of the water, d metres from the eye, N its rippled normal.
//                                            a: how much of it there is; the rest is sky (envMap)
import { Matrix4 } from 'three';
export const mirror = {
  tRefl: { value: null },
  uRVP: { value: new Matrix4() },
  uRefl: { value: 0 }, // 1 when it has been drawn
  uProj: { value: 1.3 },
  uLevel: { value: 0 }, // height of the water it belongs to
  uTurned: { value: 0 }, // 1 while it is being drawn: then the front of a face counts as its back
};
export const MIRROR_GLSL = `
uniform sampler2D tRefl;
uniform mat4 uRVP;
uniform float uRefl, uProj, uLevel;
vec4 mirrored(vec3 P, vec3 N, float d) {
  if (uRefl < .5 || abs(P.y - uLevel) > .9) return vec4(0.);
  vec4 q = uRVP * vec4(P.x, uLevel, P.z, 1.);
  // a ripple moves the picture up and down more than sideways, and less the further away it is
  vec2 uv = q.xy / q.w * .5 + .5 + vec2(N.x, -abs(N.z)) * vec2(.35, .6) * uProj * 40. / (40. + d);
  // a ripple that points just past the rim of the picture sees what is at the rim: else ragged bits of bright sky stand along it
  float ok = step(-.06, uv.y) * step(abs(uv.x - .5), .56) * step(uv.y, 1.06);
  // the picture is half as large as the screen and its edges are not smoothed: four looks, or the coping of a pond's wall lay in it as a saw blade
  uv = clamp(uv, .002, .998);
  vec2 t = .5 / vec2(textureSize(tRefl, 0));  // (further apart a firefly would lie there as four dots)
  vec4 m = vec4(0.);
  for (int i = 0, n = turns(4); i < n; i++) {
    vec4 o = textureLod(tRefl, uv + t * vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.), 0.);
    m += vec4(o.rgb * o.a, o.a);  // what is empty has no colour to give
  }
  m = vec4(m.rgb / max(m.a, 1e-3), m.a * .25);
  m.rgb *= 5. / max(5., max(m.r, max(m.g, m.b)));  // a lamp is a streak here, not a spark
  return vec4(m.rgb, m.a * ok);
}
`;
