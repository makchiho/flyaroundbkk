// How the lime and the water that runs over it look: a skin for this place. The pools and the foam are those of Erawan; the rock is one of its own.
//   rock   u: metres across, v: metres down the stream along the slope; e: how much water runs there, how steep it falls, how deep it is, .55 in a crease .. .95 on the back of a lobe (1 is any other rock)
import { M } from '../kit/mats.js';
import { SHOAL, skin as erawan } from '../erawan-falls/water.js';
const none = new Float32Array(SHOAL * 4).fill(1e4);
const theirs = erawan(none),
  cut = theirs.main.indexOf(`if (id == ${M.rock})`);
if (cut < 0) throw new Error('js/th/erawan-falls/water.js has changed');
export const skin = () => ({
  uniforms: theirs.uniforms,
  glsl: theirs.glsl,
  main: `${theirs.main.slice(0, cut)}
  if (id == ${M.rock} && vE.w > .5 && vE.w < .97) {
    float lod = clamp(log2(px * 512. * .3), 0., 7.), wet = clamp(vE.x, 0., 1.), fall = vE.y, deep = vE.z, back = clamp((vE.w - .55) * 2.5, 0., 1.), t = uTime;
    vec2 u = vW;
    vec4 big = nz(u * vec2(.071, .052), lod - 1.), mid = nz(u * vec2(.36, .20) + .3, lod),
      fine = mix(nz(mat2(.8, .6, -.6, .8) * u * .37, lod), nz(mat2(.6, -.8, .8, .6) * u * .53 + .4, lod), .5), grit = mix(nz(mat2(.9, .44, -.44, .9) * u * 1.13, lod + .5), nz(mat2(.3, -.95, .95, .3) * u * .71, lod + .5), .5);
    // two nets of them laid over each other at odd angles, or one sees them repeat; and their contrast back
    fine = clamp((fine - .5) * 1.4 + .5, 0., 1.); grit = clamp((grit - .5) * 1.4 + .5, 0., 1.);
    // the crust: cream and ochre, darker in the creases between its lobes, full of pores
    float lobe = mid.r * .4 + fine.g * .25 + back * .35;
    vec3 c = mix(vec3(.36, .27, .155), vec3(.70, .62, .47), smoothstep(.22, .72, lobe));
    c = mix(c, vec3(.56, .43, .25), smoothstep(.50, .70, big.b) * .5);
    c *= (.74 + .46 * fine.b) * mix(.74, 1.08, smoothstep(.28, .66, grit.r)) * mix(.52, 1.06, smoothstep(.0, .42, back));
    // from close by: pores and a fine grain, gone before one could see them repeat
    float near = smoothstep(.012, .002, px), pore = near > 0. ? nz(mat2(.8, .6, -.6, .8) * u * 2.7, lod + 1.5).r * .5 + nz(mat2(.5, -.87, .87, .5) * u * 3.7, lod + 1.5).b * .5 : .5;
    c *= 1. + near * (smoothstep(.34, .64, pore) - .6) * .32;
    slope = slope * .1 + (mid.rg - .5) * .25 + (fine.rg - .5) * .85 + (grit.rg - .5) * .8;
    slope += near * vec2(pore - .5, .5 - pore) * .8;
    // out of the water it goes grey, and moss and algae have it
    float dry = 1. - smoothstep(.08, .75, wet + (fine.r - .5) * .5);
    vec3 old = mix(vec3(.135, .125, .10), vec3(.34, .31, .245), lobe);
    c = mix(c, old * (.7 + .6 * fine.g), dry * smoothstep(.25, .62, big.r * .5 + mid.b * .6));
    float fur = smoothstep(.50, .66, mid.g * .42 + big.b * .30 + grit.g * .22 + dry * .15 - wet * .16 + (.5 - back) * .12) * (.25 + .75 * dry);
    c = mix(c, mix(vec3(.022, .040, .008), vec3(.085, .125, .022), fine.g * .6 + grit.b * .4), fur * .9);
    // the water: a clear skin that shivers, drawn out straight down the slope, and white threads where it breaks over a knob
    float v = 1.1 + 2.4 * fall;
    float side = u.x + (nz(vec2(u.x * .11, u.y * .035), 1.).r - .5) * .9;
    float a = nz(vec2(side * .55, u.y * .045 - t * v * .045), lod).r, b = nz(vec2(side * 1.6 + .4, u.y * .11 - t * v * .11), lod).g,
          d = nz(vec2(side * 3.6, u.y * .42 - t * v * .42), lod + .5).b;
    float thread = a * .36 + b * .38 + d * .26 + (back - .45) * .10;
    float white = smoothstep(.545 - .035 * fall, .69 - .02 * fall, thread) * smoothstep(.35, .9, wet) * (.24 + .76 * smoothstep(.02, .45, fall));
    white *= 1. - smoothstep(.25, .6, deep);
    c *= mix(1., .62, wet);
    c = mix(c, vec3(.80, .85, .84), white * .80);
    slope = mix(slope, slope * mix(.25, .55, fall) + vec2(b - .5, d - .5) * mix(.75, 1.3, fall), wet * .85);
    ao = mix(.62, 1., smoothstep(0., .5, back));
    alb = mix(alb, c, .96);
    ro = mix(mix(.93, mix(.15, .13, fall), wet), .5, white);
    f0 = mix(.03, .02, wet);
    age = 0.;
  } else ${theirs.main.slice(cut)}`,
});
