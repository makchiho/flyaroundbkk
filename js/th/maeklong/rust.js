// How roofs of corrugated iron age here: sheet by sheet, for they were not all laid in one year. Water stands in the laps and rust begins there,
// round the nails and along the lower edge, and runs down from them; a few sheets are new and bright, a few patched with painted ones.
// Runs in the shader of the places just before the light: P.skin(RUST) as the first thing in build(). What is at hand there: kit/shade.js.
import { M } from '../kit/mats.js';
export const RUST = {
  main: /* glsl */ `
  if (id == ${M.iron} && vX.x < .5) {
    vec2 size = vec2(.76, 2.4), s = vW / size + vec2(0., .5), c = floor(s), f = fract(s); // the laps lie where the relief has them; y runs up the slope
    c += floor(seed * 91.);
    vec2 h = h22(mod(c, 509.)), k = h22(mod(c.yx + 37., 509.));
    vec2 m_ = f * size;                                       // metres from the lower left corner of the sheet
    float soft = max(px, .004);
    // the fields of chance, drawn out along the fall of the water
    vec4 run = ns(vec2(vW.x * 2.3, vW.y * .16) + h), bite = ns(vW * .9 + k);
    // from the lower edge upwards, from the lap above downwards, along the sides
    float low = exp(-m_.y / (.10 + .34 * run.r)), top = exp(-(size.y - m_.y) / (.07 + .55 * run.g * run.g)), side = exp(-min(m_.x, size.x - m_.x) / .045);
    // nails: three rows of them on every sheet, a run of brown below each
    vec2 n = vec2(abs(fract(vW.x / .19) - .5) * .19, fract(vW.y / .8 + .3) * .8);
    float spot = exp(-dot(n * vec2(1., .8), n) / .0011) + exp(-(.8 - n.y) / (.06 + .30 * run.b)) * exp(-n.x * n.x / .0005) * .75;
    spot *= 1. - smoothstep(.02, .10, px);
    // how old the sheet is: most of them middling, one in eight new, one in ten eaten through
    float old = clamp(age * 1.05 - .28 + (h.x - .5) * .55, 0., 1.);
    if (h.y < .13) old = .02;
    if (h.y > .90) old = .80;
    float t = old * .86 + (low * .72 + top * .56 + side * .34 + spot * .42) * smoothstep(0., .30, old) + (bite.r - .5) * .50 + (n4.r - .5) * .34 + (run.a - .5) * .28;
    float r = smoothstep(.62, .86, t), stain = smoothstep(.34, .70, t);
    vec3 zinc = mix(vec3(.30, .32, .325), vec3(.52, .54, .54), k.x) * (.86 + .28 * bite.g) * (1. + tone);
    if (h.y < .13) zinc = vec3(.62, .645, .65) * (1. + tone * .6);
    // here and there a sheet from another roof, its paint gone chalky
    if (k.y > .93) zinc = mix(k.x < .5 ? vec3(.10, .23, .20) : vec3(.13, .22, .36), vec3(.42), .28 + .25 * bite.b);
    vec3 brown = mix(vec3(.225, .088, .034), vec3(.088, .036, .020), clamp(n4.g * .7 + old * .5 - .15, 0., 1.));
    brown = mix(vec3(.33, .150, .058), brown, smoothstep(.66, .98, t));    // fresh rust at the rim is bright
    alb = mix(mix(zinc, zinc * vec3(.80, .64, .50), stain * .75), brown, r) * (1. - .25 * gap);
    // the shade under the edge of the sheet above
    alb *= 1. - .45 * smoothstep(size.y - .035 - soft, size.y - .005, m_.y) * (1. - smoothstep(.03, .15, px));
    me = (k.y > .93 ? .05 : .55) * (1. - r) * (1. - .5 * stain);
    ro = mix(h.y < .13 ? .30 : .46 + .2 * old, .95, max(r, stain * .4));
  }
`,
};
