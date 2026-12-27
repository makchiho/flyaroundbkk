// The red sandstone of Phu Thok for P.skin(): thin beds that lie level and here and there cross each other, a crust that comes off in plates,
// black runs of rain under every edge, holes like a honeycomb where the wall is dry, pale lichen on what lies open.
export const STONE = `
  if (abs(kind - 12.) < .5) {
    vec3 bw = pow(abs(N), vec3(4.));
    bw /= bw.x + bw.y + bw.z;
    bool lying = bw.y > max(bw.x, bw.z);
    float across = bw.x > bw.z ? vL.z : vL.x;
    vec2 q = lying ? vL.xz : vec2(across, vL.y);
    vec4 a0 = ns(q * vec2(.031, .06)), a1 = ns(q * .19 + .3), a2 = ns(q.yx * .67), a3 = ns(q * 2.1 + .7);
    float at = smoothstep(.014, .003, px), mid = smoothstep(.07, .02, px), steep = smoothstep(.8, .45, abs(N.y));
    // the beds: some dip against the others
    float hang = (a0.g - .5) * 1.6 + (a1.r - .5) * .25 + across * .09 * smoothstep(.52, .60, ns(vec2(across * .008, vL.y * .09)).b);
    float b = vL.y + hang, big = textureLod(tNoise, vec2(.13, b * .053), 1.).r, thin = textureLod(tNoise, vec2(.41, b * .37), max(log2(px * 95.), .5)).g, fine = textureLod(tNoise, vec2(.77, b * 1.9), max(log2(px * 480.), .5)).b;
    vec3 own = alb;
    alb = mix(own * vec3(.62, .52, .50), own * vec3(1.14, 1.32, 1.34), smoothstep(.28, .72, big * .55 + a0.r * .45));
    if (!lying) {
      alb *= 1. + mid * (thin - .5) * .75 + at * (fine - .5) * .42;
      alb = mix(alb, vec3(.52, .37, .24), smoothstep(.62, .72, thin) * smoothstep(.45, .62, a1.g) * .5 * mid);
    }
    // where the dark crust came off the stone is fresh and orange, its edge crisp
    float crust = smoothstep(.485, .50, a1.b * .55 + a2.r * .25 + a0.a * .20);
    alb = mix(alb, alb * vec3(.66, .60, .62), crust * .65);
    // rain
    float run = textureLod(tNoise, vec2(across * .21, vL.y * .017), max(log2(px * 110.), 1.6)).r, hair = textureLod(tNoise, vec2(across * .9, vL.y * .03), max(log2(px * 460.), 1.6)).g;
    alb = mix(alb, vec3(.050, .040, .036), smoothstep(.55, .70, run * .7 + hair * .3) * steep * .72 * step(-.2, N.y));
    alb = mix(alb, vec3(.40, .37, .30), smoothstep(.60, .70, run * .3 + a1.r * .7) * steep * .28);
    // holes of the wind, in rows along the beds
    float pit = smoothstep(.60, .70, a3.r * .6 + a2.b * .4) * smoothstep(.50, .62, a0.b * .5 + thin * .5) * steep * at;
    alb *= 1. - .55 * pit;
    // lichen and dust on top, sand where feet go
    float lies = smoothstep(.55, .9, N.y);
    alb = mix(alb, vec3(.27, .255, .21), lies * smoothstep(.50, .62, a1.g * .6 + a3.g * .4) * .55);
    alb = mix(alb, vec3(.085, .075, .062), lies * smoothstep(.56, .66, a1.r * .6 + a2.g * .4) * .6);
    alb *= mix(1., .82 + .36 * a3.b, at);
    // on the top the leaves of many years lie as brown earth
    float earth = smoothstep(21.4, 23.2, vL.y + (a1.g - .5) * 4. + (a2.r - .5) * 1.2) * lies;
    alb = mix(alb, mix(vec3(.060, .038, .022), vec3(.17, .105, .055), a3.r * .6 + a2.b * .4) * (1. - .35 * a1.r), earth);
    ro = .93;
    // the beds stand out a little, and all is rough
    float lift = (textureLod(tNoise, vec2(.41, (b + .03) * .37), 1.).g - textureLod(tNoise, vec2(.41, (b - .03) * .37), 1.).g) * 3.4 + (fine - .5) * .5 * at;
    vec2 e = (ns((q + vec2(.05, 0.)) * .67).rg - ns(q * .67).rg) * 1.5 + (a3.rg - .5) * .34 * at + vec2(0., lying ? 0. : -clamp(lift, -.5, .5) * mid);
    vec3 t = abs(N.y) > .7 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), N));
    N = normalize(N + t * e.x + cross(N, t) * e.y);
    slope = vec2(0.);
    ao *= 1. - .5 * pit;
    age = 0.;
  }
`;
