// How the water of Erawan looks, and the lime it has built: a look of its own for the inks 'water', 'marble' (all that is white: falls, spray, air)
// and 'rock' of this place. See P.skin() in js/th/kit/place.js and the end of the main shader in js/th/kit/shade.js.
//   water   q = 1: its corners say how deep it is, how near a fall strikes it, how fast it runs (rock.js, pool()); else a ribbon of the brook
//   marble  q = 0 the fall, .2 loose drops before it, .5 spray at its foot, .8 air in which the light of the sun hangs. p: how much of it
//   rock    p: how wet
import { M } from '../kit/mats.js';
export const SHOAL = 16; // fish that can be seen at once
export const skin = (fish) => ({
  uniforms: { uFish: { value: fish } }, // x, z in metres of the place, which way, how deep it swims
  glsl: `
uniform vec4 uFish[${SHOAL}];
vec4 nz(vec2 p, float lod) { return textureLod(tNoise, p, lod); }
float fold(float a) { return 1. - abs(2. * a - 1.); }
// the net of light that ripples throw on the ground of a pool
float net(vec2 p, float t, float lod) {
  vec2 k = (nz(p * .23 + t * .009, lod).rg - .5) * .7;
  float a = fold(nz((p + k) * .21 + vec2(t * .010, -t * .006), lod).r), b = fold(nz((p.yx - k) * .26 - vec2(t * .008, t * .011), lod).g);
  return .62 + pow(clamp(min(a, b) * 1.1, 0., 1.), 10.) * 1.9;
}
// what lies on the ground of the pools: pale lime, stones grown over with it, fallen leaves. p: place, f: metres a pixel covers
vec3 bed(vec2 p, float f, out float high) {
  float l = max(log2(f * 512. * .4), 0.);
  vec4 a = nz(p * .061, max(l - 2.5, 0.)), b = nz(p * .37 + .3, l);
  float stone = smoothstep(.50, .60, a.g * .55 + b.r * .45);
  high = stone * .22 + b.g * .06;
  vec3 c = mix(vec3(.60, .54, .38), vec3(.36, .33, .22), smoothstep(.35, .7, a.r * .6 + b.b * .4));
  c = mix(c, vec3(.47, .44, .31) * (.7 + .6 * b.a), stone);
  c *= .72 + .5 * b.g;
  // leaves
  float near = 1. - smoothstep(.012, .05, f);
  for (int k = 0; k < 2; k++) {
    vec2 g = p / .62 + float(k) * vec2(.41, .73), i = floor(g), h = h22(mod(i, 512.) + float(k) * 31.), q = (g - i - .5 - (h - .5) * .5) * .62;
    float w = h.x * 6.2832, on = step(.60, h21(mod(i, 512.) + 7. + float(k)));
    q = vec2(q.x * cos(w) - q.y * sin(w), q.x * sin(w) + q.y * cos(w));
    float d = length(q * vec2(2.6 + 6. * abs(q.y), 1.)) - .055 - .03 * h.y;
    c = mix(c, mix(vec3(.30, .13, .035), vec3(.42, .30, .07), h.y), on * near * smoothstep(f, -f, d));
  }
  return c;
}
// 1 on the back of a fish whose middle lies at q metres from here, swimming along +y; soft: how blurred
float carp(vec2 q, float way, float beat, float soft) {
  float c = cos(way), s = sin(way);
  q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  q.x += .035 * sin(q.y * 9. - beat) * smoothstep(.25, -.35, q.y);
  float y = q.y / .30, body = .062 * sqrt(max(0., 1. - y * y)) * (1. - .45 * smoothstep(.1, -1., y));
  float tail = (.012 + .24 * max(0., -q.y - .27)) * step(-.40, q.y) * step(q.y, -.22), fin = .075 * smoothstep(.10, .06, abs(q.y - .10)) ;
  return smoothstep(soft, -soft, abs(q.x) - max(max(body, tail), fin * .9));
}`,
  main: `
  if (id == ${M.water}) {
    mat3 stand = mat3(modelMatrix);
    vec3 V = normalize(uCam - vP), up3 = vec3(0., 1., 0.);
    vec2 w = vL.xz;
    bool own = vX.y > .5;
    float deep = own ? vE.x : .03 + .22 * smoothstep(0., .9, min(vE.x, vE.y)), hit = own ? vE.y * .25 : 0., run = own ? vE.z : .8, t = uTime, lod = max(log2(px * 512. * .3), 0.);
    // the skin of the water: a slow swell, rings that a fall sends out, and the pull of the current
    vec2 along = vec2(vW.x, vW.y - t * .55);
    vec2 s = (nz(w * .09 + t * .008, lod - 1.5).rg - .5) * .07 + (nz(w.yx * .31 - t * .017, lod).rg - .5) * .07;
    s += (nz(along * vec2(.5, .16), lod).rg - .5) * .30 * run * smoothstep(.15, .8, run);
    s += ((nz(w * .55 + t * vec2(.05, -.04), lod).rg - .5) * .55 + (nz(w.yx * .9 - t * vec2(.06, .05), lod).ba - .5) * .4) * hit * hit;
    s += uRain > .001 ? ripple(w) * .12 * (1. - smoothstep(8., 30., dist)) : vec2(0.);
    vec3 Nl = normalize(vec3(s.x, 1., s.y)), Nw = normalize(stand * Nl), Vl = V * stand;
    float fr = .02 + .98 * pow(1. - max(dot(V, Nw), 0.), 5.);
    // through it, down to the ground: twice, for the stones stand up from it
    vec3 R = refract(-Vl, Nl, .75);
    vec2 slant = R.xz / max(-R.y, .35);
    float lies, f = px / max(sqrt(max(V.y, .05)), .3);
    vec3 b = bed(w + slant * deep, f, lies);
    float d = max(deep * (1. - lies), .01), way = d * (1. + 1. / max(-R.y, .35)) ;
    vec2 q0 = w + slant * d;
    float sh = shadow(vP, up3) * cloudSh(vP.xz), sunny = max(uSun.y, 0.);
    float light = net(q0, t * (1. + run), max(log2(f * 512. * .1), 0.));
    light = mix(1., light, smoothstep(.02, .4, d) * (1. - smoothstep(.02, .10, px)));
    // fish, and the shadows they have on the ground
    if (own && dist < 60. && deep > .15) {
      float over = 0., under = 0.;
      for (int i = 0; i < ${SHOAL}; i++) {
        vec4 F = uFish[i];
        vec2 e = w + slant * min(F.w, d) - F.xy;
        if (dot(e, e) > 1.4) continue;
        float beat = t * 5. + float(i) * 2.1;
        over = max(over, carp(e, F.z, beat, .008 + f));
        under = max(under, carp(q0 - F.xy + vec2(.10, .07) * (d - F.w), F.z, beat, .05));
      }
      b *= 1. - .55 * under * (1. - over);
      b = mix(b, vec3(.050, .060, .035) * (.7 + .8 * nz(w * 1.7, 0.).r), over);
      way = mix(way, way * .45, over);
    }
    vec3 day = uSunCol * sunny * sh * .85 + uSkyCol * .75 + localLight(vP, up3);
    vec3 c = b * (uSunCol * sunny * sh * .85 * light + uSkyCol * .75 + localLight(vP, up3)) * exp(-vec3(.62, .085, .13) * way);
    // lime as fine as flour hangs in the water and gives it its colour
    c += vec3(.045, .40, .335) * day * (1. - exp(-.30 * max(way - .15, 0.)));
    // white where the falls strike
    float froth = nz(w * .42 + vec2(sin(t * .7 + w.y), cos(t * .6 + w.x)) * .05, lod).r * .5 + nz(w * 1.3 - t * vec2(.07, .05), lod).g * .5;
    float white = clamp(smoothstep(.62 - .42 * hit * hit, .80 - .30 * hit, froth) * smoothstep(.45, .95, hit) + smoothstep(.86, 1.0, hit) * .55, 0., 1.);
    white = max(white, smoothstep(.62, .74, nz(along * vec2(.9, .22), lod).g) * .55 * smoothstep(.5, .9, run));
    c = mix(c, vec3(.80, .86, .84) * day, white * .9);
    // where the mirror has no picture there is the roof of leaves, not the open sky
    vec4 round = mirrored(vP, Nw, dist);
    vec3 seen = mix(envMap(reflect(-V, Nw), .02) * vec3(.24, .30, .20), round.rgb, round.a), H = normalize(V + uSun);
    c = mix(c, seen, fr * (1. - white));
    c += uSunCol * sh * pow(max(dot(H, Nw), 0.), 900.) * 6. * fr;
    gl_FragColor = vec4(c, .98);
    return;
  }
  if (id == ${M.marble}) {
    float t = uTime, lod = clamp(log2(px * 512. * .25), 0., 7.), a, rate = vX.y;
    vec3 soft = uSkyCol * .55 + uSunCol * max(uSun.y, 0.) * .10;
    if (rate < .4) {
      // the fall: strands that hold together at the lip and come apart on their way down
      float fell = vE.x * .1, loose = step(.1, rate);
      vec2 u = vec2(vW.x + .10 * sin(vW.y * .9 + seed * 9.) * fell, vW.y - .8 * fell);
      float broad = nz(vec2(u.x * .16 + seed, u.y * .020 + t * .10), lod).r, strand = nz(vec2(u.x * .50 + seed * 3., u.y * .050 + t * .27), lod + .5).g,
            fine = nz(vec2(u.x * 1.5 + seed * 7., u.y * .13 + t * .60), lod + .5).r, drops = nz(vec2(u.x * 1.9, u.y * .55 + t * 1.7 + seed), lod).b;
      float body = broad * .46 + strand * .36 + fine * .18, thick = vX.x * (1.75 - .30 * fell) + (body - .5) * 2.8 - .62;
      thick = mix(thick, vX.x * .5 + (drops - .5) * 2.2 + (strand - .5) * 1.6 - .50 + .2 * fell, loose);
      float on = smoothstep(.0, .60, thick) * mix(.97, .5, loose);
      if (on <= g0) discard;
      alb = mix(vec3(.62, .76, .74), vec3(.95, .97, .96), smoothstep(.1, 1., thick + (fine - .5) * .8));
      N = normalize(N + vec3((strand - .5) * .9, .75, 0.));
      ro = .5;
      slope = vec2(0.);
      ao = 1.;
      glow = alb * soft;
    } else {
      // spray and air: hardly anything of each sheet, and only where the light of the sun comes through
      vec3 V = normalize(uCam - vP);
      float face = smoothstep(.12, .55, abs(dot(V, normalize(mat3(modelMatrix) * vN)))), sh = shadow(vP, vec3(0.)), a;
      if (rate < .65) {
        float n = nz(vec2(vW.x * .10 + seed, vW.y * .10 - t * .035), 1.).r * .6 + nz(vec2(vW.x * .29 - t * .02, vW.y * .23 - t * .07 + seed), 1.).g * .4;
        a = vX.x * smoothstep(.30, .75, n) * .55 * face;
        soft += uSunCol * sh * .30;
      } else {
        float n = nz(vL.xy * .05 + vec2(t * .006, seed), 1.).g, ahead = pow(max(dot(-V, uSun), 0.), 4.);
        a = vX.x * (.03 + .10 * smoothstep(.35, .7, n)) * face * smoothstep(3., 9., dist) * sh;
        soft = uSunCol * (.22 + 1.1 * ahead) + uSkyCol * .2;
      }
      if (a * (1. - uNight) <= g0) discard;
      gl_FragColor = vec4(soft * mix(vec3(1.), vec3(.86, 1., .82), step(.65, rate)), 1.); // not .98: the antialiasing needs many frames to make a haze of the dots
      return;
    }
  }
  if (id == ${M.rock}) {
    // rock that the water builds: folds that hang like cloth, cream where it is young, grey and black where rain has had it, green at the wet edge
    float lod = clamp(log2(px * 512. * .3), 0., 7.), steep = 1. - smoothstep(.35, .85, up), wet = vX.x;
    // seen from the side it faces, so that the runs hang straight over every fold
    float side = smoothstep(.35, .65, abs(N.x) / (abs(N.x) + abs(N.z) + 1e-4)), bent = (n1.g - .5) * 1.5 + (n2.r - .5) * .5;
    vec2 ua = vec2(vL.x + bent, vL.y), ub = vec2(vL.z + bent + 31., vL.y);
    vec4 hang = mix(nz(vec2(ua.x * .20, ua.y * .030 + .3), lod), nz(vec2(ub.x * .20, ub.y * .030 + .3), lod), side),
         fine = mix(nz(vec2(ua.x * .83, ua.y * .16), lod), nz(vec2(ub.x * .83, ub.y * .16), lod), side),
         grain = nz(mix(vL.xz, mix(ua, ub, side), steep) * .55, lod), pit = nz(mix(vL.xz, mix(ua, ub, side), steep) * 1.7, lod + 1.);
    float drape = hang.r * .6 + fine.g * .4;
    slope = slope * .10 + vec2((fine.r - .5) * 1.1 + (hang.g - .5) * .8, (grain.g - .5) * .9) * mix(.35, 1., steep) + (pit.rg - .5) * .9;
    vec3 young = mix(vec3(.52, .42, .26), vec3(.70, .62, .46), drape), aged = mix(vec3(.13, .125, .11), vec3(.34, .31, .25), drape);
    float years = smoothstep(.38, .62, n1.r * .5 + n2.g * .3 + hang.b * .3 - wet * .22);
    vec3 r = mix(young, aged, years) * (.62 + .60 * fine.g) * (.72 + .56 * grain.r) * mix(.45, 1., smoothstep(.30, .44, pit.b)); // full of holes, as tufa is
    r = mix(r, r * vec3(1.12, .82, .55), smoothstep(.5, .7, hang.a) * .5);
    alb = mix(alb, r * mix(vec3(1.), vC.rgb / max(max(vC.r, vC.g), .1), .6), .88);
    // moss: a fur on every shoulder, and in hanging tufts beside the water
    float fur = smoothstep(.46, .62, n2.r * .45 + grain.b * .22 + n1.b * .25 + max(up, 0.) * .30 + wet * (1. - wet) * .55 - .08);
    vec3 green = mix(vec3(.035, .070, .012), vec3(.13, .20, .030), grain.g * .7 + n2.b * .5);
    alb = mix(alb, green, fur * .92);
    slope += (grain.rg - .5) * 1.6 * fur;
    float film = smoothstep(.25, .85, wet) * (1. - fur * .6);
    alb *= 1. - .45 * film;
    ro = mix(.92, .22, film);
    f0 = mix(f0, .035, film);
    age = 0.;
  }`,
});
