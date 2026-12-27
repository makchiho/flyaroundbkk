// Morning over still water, for the places of Sukhothai: a mist that lies on the pools before the sun is high. P.skin(morning) or P.skin(deep)
// The water itself carries it. Sheets of it over the water, thinned out by dots, look finer in a still picture, but where the engine does not gather
// several frames the dots themselves are all one sees.
import { M } from '../kit/mats.js';
const mist = (thick) => ({
  main: `
  if (id == ${M.water} && vX.x > .5) {
    // there from the first light until the sun stands a hand's breadth over the trees: it is in the east then
    float hour = smoothstep(-.16, -.03, uSun.y) * (1. - smoothstep(.20, .42, uSun.y)) * smoothstep(-.05, .15, uSun.x);
    if (hour > .01 && uRain < .3 && uRefl > .5) { // uRefl: not in the picture the water shows
      vec3 V = normalize(uCam - vP);
      vec2 w = vL.xz;
      float t = uTime, n = textureLod(tNoise, w * .0065 + vec2(t * .0009, .31), 0.).r * .6 + textureLod(tNoise, w.yx * .023 - vec2(t * .0021, .73), 1.).g * .4;
      veil.a = (1. - exp(-${thick} * smoothstep(.36, .68, n) / max(abs(V.y), .02))) * hour * smoothstep(3., 26., dist) * .92;
      float ahead = pow(max(dot(-V, uSun), 0.), 6.);
      veil.rgb = envMap(normalize(vec3(-V.x, .22, -V.z)), .55) * .92 + uSunCol * shadow(vP, vec3(0.)) * (.07 + .55 * ahead) + localLight(vP, vec3(0., 1., 0.)) * .5;
    }
  }`,
});
export const morning = mist('.095'),
  deep = mist('.127'); // a third more: over the small pond by which one arrives at Mahathat
