// The ground of the country (js/land). Heights come out of tLand in the vertex shader, colours and kinds out of tCover_.
import { LAND_GLSL } from '../land/index.js';
import { COVER_GLSL } from '../land/cover.js';
// one square of the quadtree: position.xy counts its 32 x 32 meshes, iP is its west and south edge, its side and its level
export const LAND_VS = `
precision highp float;
precision highp int;
${LAND_GLSL}
attribute vec4 iP;
uniform vec4 uLook;  // eye x and z, its height above the ground, how fine (K of js/land/quadtree.js)
varying vec3 vP;
void main() {
  float cell = iP.z / 32.;
  vec2 g = position.xy, p = iP.xy + vec2(g.x, -g.y) * cell;
  // towards the far edge of its ring every second corner slides on to its neighbour, until the mesh is that of the next ring
  float d = length(vec3(p - uLook.xy, uLook.z)) / iP.z, m = clamp((d - uLook.w - 1.45) / (uLook.w - 1.55), 0., 1.);
  vec2 odd = mod(g, 2.) * m;
  p -= vec2(odd.x, -odd.y) * cell;
  vP = vec3(p.x, landH(p), p.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const LAND_NORMAL = `
// normal of the ground, from heights no finer than px metres
vec3 landN(vec2 xz, float px) {
  vec2 q = abs(xz - uLandC);
  float d = max(q.x, q.y);
  int l = 0;
  for (int i = 0; i < 4; i++) if (l == i && (d > uLand[i].w * .9 || px * uLand[i].z > 1.2)) l = i + 1;
  float e = 1. / uLand[l].z;
  vec2 o = vec2(e, 0.);
  return normalize(vec3(landL(l, xz - o.xy).x - landL(l, xz + o.xy).x, 2. * e, landL(l, xz - o.yx).x - landL(l, xz + o.yx).x));
}
`;
export const LAND_FS = `
${LAND_GLSL}
${COVER_GLSL}
${LAND_NORMAL}
uniform vec4 uOld;  // Bangkok's old ground: west, north, east, south in the scene
varying vec3 vP;
void main() {
  if (vP.x > uOld.x && vP.x < uOld.z && vP.z > uOld.y && vP.z < uOld.w) discard;
  float d = length(uCam - vP), px = max(length(dFdx(vP.xz)), length(dFdy(vP.xz)));
  vec3 N = landN(vP.xz, px * .7), a = groundTint(vP.xz, px * .6);
  gl_FragColor = vec4(lit(a, N, vP, .92, 0., .03, 1.), 1.);
}
`;
export const LAND_DEPTH = 'void main() { gl_FragColor = vec4(1.); }';
