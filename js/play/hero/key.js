// The light a film crew brings along: one soft lamp on everybody of the story while a scene is on, so that a face in the dark can be read.
// The player and those close by share it. js/play/missions/world.js holds it; without it the colour is black and nothing changes.
import * as THREE from 'three';
export const KEY = { uKeyAt: { value: new THREE.Vector3(0, 1, 0) }, uKeyCol: { value: new THREE.Vector3() } };
export const KEY_GLSL = `
uniform vec3 uKeyAt, uKeyCol; // the way to the lamp; what it gives
vec3 key(vec3 a, vec3 n, vec3 v) {
  float d = dot(n, uKeyAt);
  return uKeyCol * (a * pow(clamp(d * .72 + .28, 0., 1.), 1.4) + .05 * pow(1. - max(dot(n, v), 0.), 4.) * max(d + .3, 0.));
}
`;
