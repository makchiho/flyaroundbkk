// The sandstone of Pha Taem for P.skin(): beds that lie level, buff where a block came off, grey and black where rain runs, rusty bands of iron,
// and on top a pavement cracked into plates under a dark crust. The smooth wall by the path keeps pale: there the old paint is (paint.js).
// The painted wall carries U = [1024 + s, metres over the foot] (index.js).
export const STONE = `
  if (abs(kind - 12.) < .5) {
    vec3 bw = pow(abs(N), vec3(4.));
    bw /= bw.x + bw.y + bw.z;
    bool lying = bw.y > max(bw.x, bw.z);
    bool board = vW.x > 1000.;
    float across = vL.x * .87 - vL.z * .49;
    vec2 q = lying ? vL.xz : vec2(across, vL.y);
    vec4 a0 = ns(q * vec2(.031, .06)), a1 = ns(q * .19 + .3), a2 = ns(q.yx * .67), a3 = ns(q * 2.1 + .7);
    float at = smoothstep(.014, .003, px), mid = smoothstep(.07, .02, px), steep = smoothstep(.8, .45, abs(N.y)), over = smoothstep(-.1, -.5, N.y);
    float hang = (a0.g - .5) * 1.4 + (a1.r - .5) * .22 + across * .07 * smoothstep(.54, .62, ns(vec2(across * .009, vL.y * .09)).b);
    float b = vL.y + hang, big = textureLod(tNoise, vec2(.13, b * .053), 1.).r, thin = textureLod(tNoise, vec2(.41, b * .37), max(log2(px * 95.), .5)).g, fine = textureLod(tNoise, vec2(.77, b * 1.9), max(log2(px * 480.), .5)).b;
    vec3 own = board ? mix(alb, vC.rgb, .8) : alb; // the wall with the paint is one smooth face, not plates
    alb = mix(own * vec3(.74, .70, .66), own * vec3(1.18, 1.16, 1.10), smoothstep(.28, .72, big * .5 + a0.r * .5));
    if (!lying) {
      alb *= 1. + mid * (thin - .5) * (board ? .42 : .6) + at * (fine - .5) * .3;
      // iron: rusty bands along the beds
      alb = mix(alb, vec3(.36, .19, .085), smoothstep(.60, .72, thin) * smoothstep(.48, .66, a1.g) * (board ? .4 : .6) * mid);
      // the grey crust of old faces, off in crisp patches
      float crust = smoothstep(.47, .50, a1.b * .55 + a2.r * .25 + a0.a * .20);
      alb = mix(alb, mix(alb, vec3(.20, .185, .165), .62), crust * (board ? .24 : .8) * (1. - .7 * over));
      // rain runs black from every edge; under the roof it is dry
      float run = textureLod(tNoise, vec2(across * .21, vL.y * .015), max(log2(px * 110.), 1.6)).r, hair = textureLod(tNoise, vec2(across * .9, vL.y * .03), max(log2(px * 460.), 1.6)).g;
      alb = mix(alb, vec3(.045, .042, .038), smoothstep(.52, .68, run * .7 + hair * .3) * smoothstep(.55, .2, abs(N.y)) * (board ? smoothstep(3.4, 5.2, vW.y) * .5 : .8) * step(-.2, N.y));
      alb = mix(alb, vec3(.44, .41, .35), smoothstep(.60, .70, run * .3 + a1.r * .7) * steep * .35);
      // soot and lime under the roof
      alb = mix(alb, alb * vec3(.62, .60, .60), over * smoothstep(.4, .65, a1.r));
      float pit = smoothstep(.60, .70, a3.r * .6 + a2.b * .4) * smoothstep(.50, .62, a0.b * .5 + thin * .5) * steep * at * (board ? .35 : 1.);
      alb *= 1. - .5 * pit;
      ao *= 1. - .5 * pit;
      if (board) {
        // grains, chips and thin upright cracks
        alb *= 1. + at * ((a3.b - .5) * .5 + (a3.r - .5) * .3);
        float chip = smoothstep(.585, .60, a2.b * .6 + a3.g * .4), split = 1. - smoothstep(.0, .010 + px * 1.5, abs(ns(vec2(across * .21, vL.y * .05) + (a2.rg - .5) * .05).b - .5));
        alb *= 1. - .22 * chip * mid;
        alb *= 1. - .5 * split * smoothstep(.5, .6, a0.a * .5 + a1.g * .5) * mid;
        ao *= 1. - .25 * chip * mid;
      }
      if (board) alb = mix(alb, vec3(dot(alb, vec3(.33))) * vec3(1.17, 1.0, .80), .4) * (.80 + .42 * smoothstep(.36, .62, a0.b * .5 + a1.r * .5));
      // the lowest hand is dusty and red with the earth of the path
      if (board) alb = mix(alb, vec3(.30, .19, .11), smoothstep(.7, .0, vW.y + (a2.g - .5) * .5) * .55);
    } else {
      // on top: a dark crust of lichen, worn pale where people walk and water runs, cracked into plates
      float wear = a0.r * .55 + a1.g * .30 + a2.r * .15;
      alb = mix(vec3(.135, .125, .112), own * vec3(.92, .90, .86), smoothstep(.44, .60, wear));
      alb = mix(alb, vec3(.37, .345, .29), smoothstep(.57, .66, a1.r * .6 + a3.g * .4) * .5);
      alb = mix(alb, vec3(.060, .056, .050), smoothstep(.56, .66, a1.b * .6 + a2.g * .4) * .6);
      // plates of two to four metres, a finger of soil between them
      vec2 g = vL.xz * .36 + (a1.rg - .5) * .9 + (a2.rg - .5) * .28, gi = floor(g), gf = fract(g);
      float d1 = 9., d2 = 9.;
      for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
        vec2 o = vec2(float(i), float(j)), h = mod(gi + o, 509.);
        vec2 c = o + .1 + .8 * vec2(h21(h), h21(h + 17.)) - gf;
        float l = dot(c, c);
        if (l < d1) { d2 = d1; d1 = l; } else if (l < d2) d2 = l;
      }
      float e = sqrt(d2) - sqrt(d1), cr = (1. - smoothstep(.0, .035 + px * .8, e)) * smoothstep(.30, .52, a0.b * .5 + a1.a * .5);
      alb *= 1. - .6 * cr * smoothstep(.12, .02, px);
      ao *= 1. - .3 * cr;
      alb *= mix(1., .82 + .36 * a3.b, at);
    }
    ro = .94;
    float lift = (textureLod(tNoise, vec2(.41, (b + .03) * .37), 1.).g - textureLod(tNoise, vec2(.41, (b - .03) * .37), 1.).g) * 3.2 + (fine - .5) * .4 * at;
    vec2 e2 = (ns((q + vec2(.05, 0.)) * .67).rg - ns(q * .67).rg) * (board ? .7 : 1.5) + (a3.rg - .5) * (board ? .18 : .32) * at + vec2(0., lying ? 0. : -clamp(lift, -.5, .5) * mid * (board ? .45 : 1.));
    vec3 t = abs(N.y) > .7 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), N));
    N = normalize(N + t * e2.x + cross(N, t) * e2.y);
    slope = vec2(0.);
    age = 0.;
  }
`;
