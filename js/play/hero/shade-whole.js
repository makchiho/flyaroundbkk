// The programs for whole figures out of files (figures.js): no folds and no cloth of their own, one painted picture and one relief for all.
import { OWN, WAS } from './shade.js';
import { COMMON, STYLED } from '../../th/humans/shade.js';
import { BONE } from './rig.js';

const BONES = `
attribute vec4 aBones, aShares;
uniform highp sampler2D tBones;
uniform float uRow;
mat4 bones(highp sampler2D t) {
  mat4 m = mat4(0.);
  int r = int(uRow + .5);
  for (int i = 0; i < 4; i++) {
    int k = int(aBones[i] + .5) * 3;
    m += aShares[i] * mat4(texelFetch(t, ivec2(k, r), 0), texelFetch(t, ivec2(k + 1, r), 0), texelFetch(t, ivec2(k + 2, r), 0), vec4(0., 0., 0., 1.));
  }
  return m;  // rows, so that a point is multiplied from the left
}
`;
export const WHOLE_VS = `
precision highp float;
${BONES}
${WAS}
attribute vec4 aN, aT;
uniform highp sampler2D tWas;
uniform mat4 uRoot;
uniform vec3 uCam;
uniform float uGo, uBare;  // uBare 1: without the head, for the view through its eyes
varying vec3 vP, vE, vN;
varying vec4 vT;
varying vec2 vUv;
varying float vGone;
void main() {
  mat4 m = bones(tBones);
  mat3 R = mat3(uRoot);
  vec3 b = (vec4(position, 1.) * m).xyz, p = (uRoot * vec4(b, 1.)).xyz;
  came(p, uGo < .5 ? b : (vec4(position, 1.) * bones(tWas)).xyz);
  vP = p + uCam;
  vE = p;
  vN = R * (aN.xyz * mat3(m));
  vT = vec4(R * (aT.xyz * mat3(m)), aT.w);
  vUv = uv;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.);
  float head = 0.;
  for (int i = 0; i < 4; i++) head += abs(aBones[i] - ${BONE.head}.) < .5 ? aShares[i] : 0.;
  vGone = uBare > .5 && head > .3 ? 1. : 0.; // not moved away: skin that reaches from the neck into the head would be drawn out with it
}
`;
export const WHOLE_FS = `
${COMMON}
${OWN}
${STYLED}
varying vec3 vP, vE, vN;
varying vec4 vT;
varying vec2 vUv;
varying float vGone;
void main() {
  if (vGone > 0.) discard;
  vec3 N = normalize(gl_FrontFacing ? vN : -vN);
  gl_FragColor = vec4(styledLight(vP, vE, N, vT, vUv, own(vE, N, .0055)), 1.);
}
`;
export const WHOLE_CAST_VS = `
precision highp float;
${BONES}
uniform mat4 uFrom;
void main() { gl_Position = uFrom * vec4((vec4(position, 1.) * bones(tBones)).xyz, 1.); }
`;
export const WHOLE_CAST_FS = `
precision highp float;
void main() { gl_FragColor = vec4(1.); }
`;
