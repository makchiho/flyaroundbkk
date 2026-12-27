// The water of the canals: green with silt, nearly still, so that it holds the picture of the boats; and behind each boat under way its wake.
export const BOATS = 12; // as many wakes as there may be
export const wakes = new Float32Array(BOATS * 4); // of each boat: x, z, and the way it heads, times how deep it cuts (0: none)
export const water = {
  uniforms: { uWake: { value: wakes } },
  glsl: `
uniform vec4 uWake[${BOATS}];
// slope of the water behind the boats, in metres of the place; z: how dark it is right beside a hull
vec3 wake(vec2 p, float fine) {
  vec3 o = vec3(0.);
  for (int i = 0; i < ${BOATS}; i++) {
    vec2 q = p - uWake[i].xy, f = uWake[i].zw;
    float back = -dot(q, f), side = dot(q, vec2(f.y, -f.x)), w = abs(side);
    if (back < -4.5 || back > 26. || w > 9. || dot(f, f) < .5) continue;
    float b = back + 3.0;                                  // from the bow
    float arm = w - .30 * b - .25, fade = smoothstep(26., 4., back) * smoothstep(-.4, .8, b);
    float a = exp(-arm * arm * (.9 + 4. / (1. + max(b, 0.)))) * sin(arm * 7. - b * .6) * fade * fine;
    o.xy += normalize(vec2(f.y, -f.x) * sign(side) + f * .35) * a * .035;
    float t = exp(-w * w * 3.2) * smoothstep(1.5, 4., back) * smoothstep(20., 4., back) * fine; // what the paddle stirred up
    o.xy += f * sin(back * 5.2 + uTime * 3.) * t * .02;
    o.z += exp(-max(w - .3, 0.) * 5.) * smoothstep(3.6, 2.6, abs(back));
  }
  return o;
}`,
  main: `
  if (id == WATER) {
    if (uRefl < -.5) discard; // not in its own mirror
    vec2 w = vL.xz;
    float near = 1. / (1. + dist * .035), fine = clamp(.035 / max(px, 1e-4), 0., 1.);
    vec3 k = wake(w, fine);
    // a breath of wind in patches, and small rings that run through one another
    float air = smoothstep(.42, .68, ns(w * .013 + uTime * .0021).r);
    vec2 s = (ns(w * .055 + vec2(uTime * .006, 0.)).rg - .5) * .030 + (ns(w.yx * .21 - uTime * .011).rg - .5) * (.022 + .035 * air) * near
           + (ns(w * .83 + uTime * .024).gr - .5) * (.012 + .05 * air) * near * fine;
    s += k.xy;
    s += uRain > .001 ? ripple(w) * .12 * (1. - smoothstep(8., 30., dist)) : vec2(0.);
    vec3 W = normalize(vec3(s.x, 1., s.y)), V = normalize(uCam - vP);
    float fr = .022 + .978 * pow(1. - max(dot(V, W), 0.), 5.), sun = shadow(vP, vec3(0., 1., 0.));
    // silt: green in the light, brown in the depth of the shade
    vec3 silt = mix(vec3(.092, .104, .040), vec3(.128, .118, .052), ns(w * .021).g);
    vec3 c = silt * (uSkyCol * .75 + uSunCol * max(uSun.y, 0.) * .55 * sun) + localLight(vP, vec3(0., 1., 0.)) * silt * .22; // lamplight goes into the depth and stays there
    c *= 1. - .55 * min(k.z, 1.);
    vec4 round = mirrored(vP, W, dist);
    vec3 seen = mix(envMap(reflect(-V, W), .02), round.rgb, round.a);
    c = mix(c, seen, fr);
    vec3 H = normalize(V + uSun);
    c += uSunCol * pow(max(dot(H, W), 0.), 700.) * 5. * fr * sun;
    // a breath of the lamps of the quay; their pictures come from the mirror
    vec4 pool = textureLod(tPool, (vL.xz - uPool.xy) * uPool.zw, 0.);
    c += pool.rgb * uNight * (.006 + .035 * fr);
    // a leaf, a petal, a bit of foam that drifts
    vec2 e = w * 1.7 + vec2(0., uTime * .03), ce = floor(e), fe = fract(e) - .5;
    float r0 = fract(sin(dot(ce, vec2(41.3, 289.1))) * 43758.5);
    vec2 of = vec2(fract(r0 * 17.), fract(r0 * 31.)) - .5;
    float leaf = step(.955, r0) * smoothstep(.055, .035, length((fe - of * .7) * vec2(1., 1.8))) * fine;
    c = mix(c, mix(vec3(.10, .15, .03), vec3(.34, .28, .12), step(.985, r0)) * (uSkyCol * .8 + uSunCol * max(uSun.y, 0.) * sun), leaf);
    gl_FragColor = vec4(c, .98);
    return;
  }`,
};
