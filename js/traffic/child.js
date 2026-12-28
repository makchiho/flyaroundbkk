// The face of a child, the simple figure of js/traffic/figure.js: large eyes that look at somebody, blink and rest, a mouth that speaks. Painted on the head
// as it is, so it costs no corner and no draw. For gait.js and its slim twin gait-win.js.
//
// js/th/folk tells it for those near the player (lead() of js/mod/people.js), in what two of the numbers of the crowd leave over:
//   iC.z = 5 + where the head turns: 9 bits to the left, 8 bits down       iC.y = light of the hall + 2 * (1 + eyes 5 and 4 bits, lids 4, mouth 4)
const { floor, min, max, round } = Math,
  part = (x, wide, steps) => round((min(1, max(-1, x / wide)) * 0.5 + 0.5) * steps),
  share = (x, steps) => round(min(1, max(0, x)) * steps);
/** what is added to iC.z: the head, radians to the left and down */
export const headCode = (left, down) => 1 + part(left, 1.4, 511) + 512 * part(down, 0.8, 255);
/** what is added to iC.y: the eyes in the head, radians to the left and down; how far shut, how far the mouth is open, 0..1 */
export const faceCode = (left, down, shut, open) =>
  2 * (1 + part(left, 0.45, 31) + 32 * (part(down, 0.45, 15) + 16 * (share(shut, 15) + 16 * share(open, 15))));
/** and back again, for the tests */
export function decoded(z, y) {
  const c = z - 5,
    f = floor(y / 2) - 1,
    q = floor(f / 32);
  return {
    head: [((c % 512) / 511) * 2.8 - 1.4, (floor(c / 512) / 255) * 1.6 - 0.8],
    eyes: [((f % 32) / 31) * 0.9 - 0.45, ((q % 16) / 15) * 0.9 - 0.45],
    shut: (floor(q / 16) % 16) / 15,
    open: floor(q / 256) / 15,
    light: y % 2,
  };
}
/** in the vertex shader: the light alone, the head, the face as told() below wants it (z is 0 where nobody has told) */
export const CHILD_VS = `
float hall() { return iC.y < 2. ? iC.y : mod(iC.y, 2.); }
vec2 headTold(vec2 own) { float c = iC.z - 5.; return c < -.5 ? own : vec2(mod(c, 512.) / 511. * 2.8 - 1.4, floor(c / 512.) / 255. * 1.6 - .8); }
// a soft round face: without it every fold of the simple head throws a wedge of shade beside nose and mouth
void rounded(vec3 p, inout vec3 n, inout float ao) {
  float on = .78 * smoothstep(.02, .06, p.x) * smoothstep(1.47, 1.50, p.y) * (1. - smoothstep(1.62, 1.66, p.y));
  n = normalize(mix(n, normalize((p - vec3(-.01, 1.57, 0.)) * vec3(1., .7, 1.1)), on));
  ao = mix(ao, 1., on * .7);
}
vec3 faceTold() { float f = floor(iC.y * .5) - 1., q = floor(f / 32.); return f < -.5 ? vec3(0.) : vec3(mod(f, 32.) / 31. * 2. - 1., mod(q, 16.) / 15. * 2. - 1., 1. + floor(q / 16.)); }
`;
/** childs(skin, across from the nose and up, which side (own right is plus), how much it is the front, a dot, faceTold(), whether they blink by themselves now) */
export const CHILD_FS = `
vec3 childs(vec3 skin, vec2 q, float side, float fr, float px, vec3 told, float blink) {
  float c = max(told.z - 1., 0.), shut = told.z < .5 ? blink : mod(c, 16.) / 15., open = floor(c / 16.) / 15.;
  vec2 r = (q - vec2(.044, 1.553)) * vec2(1., 1.2);
  skin *= mix(vec3(1.), vec3(1.08, .80, .76), .5 * fr * exp(-dot(r, r) * 2600.));
  // a mouth that smiles a little; open, it is dark, with the upper teeth in it
  float x = q.x / (.0185 - .0025 * open), arch = max(1. - x * x, 0.), y = q.y - 1.5165 - .0040 * x * x, dn = (.0012 + .0135 * open) * arch, w = px * .8 + .0004;
  float lips = ink(max(y - .0036 * arch * (1. - .3 * exp(-x * x * 30.)), -dn - .0044 * arch - y), w + .0006);
  skin = mix(skin, skin * vec3(.96, .52, .50), fr * lips * .8 * smoothstep(1., .9, abs(x)));
  float in_ = fr * ink(max(y - .0004, -dn - y), w) * step(abs(x), 1.);
  vec3 deep = mix(vec3(.085, .018, .016), vec3(.30, .075, .07), smoothstep(-.005, -.012, y));
  deep = mix(deep, vec3(.50, .47, .43), ink(max(-y - .0012 - .0026 * open, abs(x) - .86), w));
  skin = mix(skin, mix(skin * vec3(.45, .22, .20), deep, smoothstep(.05, .2, open)), in_ * mix(.75, 1., smoothstep(0., .2, open)));
  // the tip of the nose, two small shadows
  skin *= 1. - .45 * fr * ink(length((q - vec2(.0062, 1.5492)) * vec2(1., 1.7)) - .0026, px + .0008);
  // eyes
  vec2 e = q - vec2(.0330, 1.5862);
  e.y -= e.x * .06;
  float X = e.x / .0186, lid = max(1. - X * X, 0.), lo = -.0076 * pow(lid, .8), hi = mix(.0114 * pow(lid, .62), lo + .0004, shut), m = px * .7 + .0002;
  float seen = fr * smoothstep(-m, m, hi - e.y) * smoothstep(-m, m, e.y - lo) * step(abs(X), 1.);
  vec2 i = e - vec2(-told.x * side * .0052, .0008 - told.y * .0042);
  float d = length(i) / .0096, soft = m / .0096 + .05;
  vec3 eye = vec3(.62, .58, .55) * (.5 + .5 * smoothstep(0., .4, lid)) * (.72 + .28 * smoothstep(.05, .4, dot(skin, vec3(.3, .6, .1))));
  vec3 iris = mix(vec3(.075, .032, .015), vec3(.19, .085, .035), smoothstep(.2, -.8, i.y / .0096));
  iris = mix(iris, vec3(.012, .008, .006), max(smoothstep(.5 + soft, .5 - soft, d), smoothstep(.75, 1., d)));
  eye = mix(eye, iris, smoothstep(1. + soft, 1. - soft, d));
  eye *= mix(.5, 1., smoothstep(0., .0045, hi - e.y));
  eye += vec3(.75) * smoothstep(.0021 + m, .0021 - m, length(i - vec2(.0022 * side, .0030)));
  skin *= 1. - .22 * fr * step(abs(X), 1.05) * ink(abs(e.y - .0150 * pow(lid, .6)) - .0005, px + .0005) * (1. - shut);
  skin = mix(skin, eye, seen);
  skin = mix(skin, vec3(.022, .014, .011), .9 * fr * step(abs(X), 1.05) * ink(abs(e.y - hi) - .0010 - .0006 * lid, px * .6 + .0002));
  // brows, thin and high
  float b = (q.x - .032) / .0165, by = 1.6118 + .0036 * (1. - b * b) - .0010 * b;
  return mix(skin, vec3(.03, .02, .015), .6 * fr * step(abs(b), 1.) * ink(abs(q.y - by) - .0016 * (1. - .5 * b * b), px * .7 + .0008));
}
`;
