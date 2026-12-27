// Granite for places by the sea: `P.skin({ main: GRANITE })` once, first thing in build(P); it is the material `rock` from then on
// Granite: crystals of white, rose and smoky grey with black mica, orange and grey lichen, dark runs of the rain, black and wet by the tide
export const GRANITE = `
  if (abs(kind - 12.) < .5) {
    vec3 bw = pow(abs(N), vec3(4.));
    bw /= bw.x + bw.y + bw.z;
    vec2 q = bw.y > max(bw.x, bw.z) ? vL.xz : bw.x > bw.z ? vL.zy : vL.xy;
    vec4 a0 = ns(q * .047), a1 = ns(q * .23 + .3), a2 = ns(q.yx * .71), a3 = ns(q * 1.83 + .7);
    float at = smoothstep(.012, .003, px), y = vL.y + (a1.g - .5) * .5;
    alb = mix(vec3(.30, .225, .155), vec3(.42, .335, .25), smoothstep(.35, .65, a0.r * .6 + a1.b * .4));
    // the crystals
    alb *= mix(1., .74 + .52 * a3.r, at);
    alb = mix(alb, vec3(.62, .52, .44), smoothstep(.60, .70, a3.g) * .55 * at);
    alb = mix(alb, vec3(.055, .05, .05), smoothstep(.66, .73, a3.b) * .75 * at);
    // rain runs down the steep sides, dust and lichen lie on top
    float steep = smoothstep(.75, .35, abs(N.y)), run = textureLod(tNoise, vec2((bw.x > bw.z ? vL.z : vL.x) * .32, vL.y * .035), max(log2(px * 160.), 2.6)).r;
    alb = mix(alb, vec3(.11, .10, .09), smoothstep(.52, .70, run * .75 + a1.r * .25) * steep * .75);
    alb = mix(alb, vec3(.25, .235, .21), smoothstep(.54, .68, a1.g * .6 + a2.r * .4) * .6);
    alb = mix(alb, vec3(.46, .22, .055), smoothstep(.63, .70, a2.g * .55 + a0.b * .45) * .55);
    // granite splits along three planes, nearly straight and many metres long, not every one of them open
    vec3 J = vec3(dot(vL, vec3(.30, .06, .11)), dot(vL, vec3(-.09, .10, .26)), dot(vL, vec3(.03, .36, .05))) + (a0.rgb - .5) * .16 + (a1.rgb - .5) * .02;
    vec3 open_ = step(.45, fract(floor(J + .5) * .618 + vec3(.1, .4, .7))) * smoothstep(.42, .52, ns(q * .17 + .5).rgb);
    float w = .012 + px * .7;
    vec3 c3 = (1. - smoothstep(w * .4, w, abs(.5 - abs(fract(J) - .5)) / .3)) * open_ * min(1., .014 / w);
    float cut = max(c3.x, max(c3.y, c3.z));
    alb *= 1. - .6 * cut;
    // the tide
    alb = mix(alb, vec3(.045, .043, .036), smoothstep(1.7, 1.0, y) * .85);
    ro = mix(.88, .38, smoothstep(1.1, .3, y));
    vec2 e = (ns((q + vec2(.05, 0.)) * .61).rg - ns(q * .61).rg) * .9 + (a3.rg - .5) * .16 * at;
    vec3 t = abs(N.y) > .7 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), N));
    N = normalize(N + t * e.x + cross(N, t) * e.y);
    slope = vec2(0.);
    ao *= 1. - .4 * cut;
    age = 0.;
  }
`;
