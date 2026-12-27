// How the water of Erawan looks, and the lime it has built: a look of its own for the inks 'water', 'marble' (all that is white: falls, spray, air)
// and 'rock' of this place. See P.skin() in js/th/kit/place.js and the end of the main shader in js/th/kit/shade.js.
//   water   q = 1: its corners say how deep it is, how near a fall strikes it, how fast it runs (rock.js, pool()); else a ribbon of the brook
//   marble  q = 0 the fall, .2 loose drops before it, .35 the foam where it strikes, .5 spray at its foot, .8 air in which the light of the sun hangs. p: how much of it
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
    float t = uTime, lod = clamp(log2(px * 512. * .25), 0., 7.), rate = vX.y;
    vec3 soft = uSkyCol * .78 + uSunCol * max(uSun.y, 0.) * .20; // light goes through water with air in it
    if (rate < .3) {
      // the fall. What is seen h metres under the lip left it sqrt(2 h / g) ago: threads grow longer by themselves on their way down and all of it
      // speeds up. The cover is what the threads leave of it, never a threshold: a hard edge in a stretched pattern is an upright bar
      float fell = vE.x * 10., loose = step(.1, rate), burst = vE.z, big = min(vE.w * .2, 1.), beat = t - 1.35 * sqrt(.204 * (fell + .12));
      float x = vW.x + (nz(vec2(vW.x * .06 + seed * 5., fell * .03), 3.).r - .5) * min(fell, 4.) * .35, broken = smoothstep(1.5, 9., fell);
      vec2 l3 = vec2(lod + 1.2, lod + 2.6);
      // where the lip lets much through and where little: that stays
      float much = smoothstep(.36, .64, nz(vec2(x * .19 + seed, fell * .012), 1.).r * .55 + nz(vec2(x * .52 + seed * 3., fell * .022 + .4), max(lod, 1.)).g * .45);
      float pulse = smoothstep(.3, .7, nz(vec2(x * .07 + seed, beat * .13), 1.).a);
      float thread = nz(vec2(x * 1.7 + seed, beat * .42), l3.x).r - .5, hair = nz(vec2(x * 4.6 + seed * 7., beat * .80), l3.y).g - .5,
            drops = nz(vec2(x * 2.3, beat * 1.5 + fell * .14 + seed), l3.x + .4).b - .5, puff = nz(vec2(x * .5 + seed, fell * .16 - t * .45), lod).g - .5;
      float side = smoothstep(-.12, mix(.25, .85, big), vE.y - .45 * burst * big + (nz(vec2(seed * 7. + step(0., vW.x) * .37, fell * .05 - t * .03), 3.).r - .5) * mix(.3, 1.3, big));
      float a = vX.x * mix(.80, .30 + 1.0 * much, smoothstep(.0, .8, fell * .5 + 1. - big)) * (.78 + .34 * pulse);
      a += (nz(vec2(x * .8 + seed * 2., beat * .28 + fell * .02), l3.x - 1.).a - .5) * 1.5 + thread * (.55 + .45 * broken) + hair * 1.0 - .04 * broken + drops * (.4 + 1.1 * broken) + burst * (.06 + puff * 1.5);
      // lower down it is as much air as water, and at the foot it stands in its own spray
      a += smoothstep(2.4, 0., vW.y) * big * (.16 + puff);
      a = mix(a, drops * 2.6 + hair * 1.6 + .30 * much * vX.x + .25 * burst - .22, loose) * side;
      a = clamp(a * 1.12 - .04, 0., 1.);
      if (a * mix(.95, .5, loose) <= g0) discard;
      // glassy green where it is thin and still whole, white where there is air in it
      float air = clamp(.15 + smoothstep(.0, 2.5, fell) * .4 + a * .55 + burst * .5 + loose + hair, 0., 1.);
      alb = mix(vec3(.36, .52, .47), vec3(.95, .975, .97), air);
      N = normalize(N + vec3(thread * 1.6 + hair, .6, puff * (.4 + burst)));
      ro = mix(.16, .6, air);
      slope = vec2(0.);
      ao = 1.;
      glow = alb * soft * (.42 + .42 * a + .9 * (thread + hair));
    } else if (rate < .4) {
      // foam: thick where the water strikes, further out a net of it that opens and is carried off
      vec2 q = vec2(vW.x, vW.y - t * .35);
      vec2 k = (nz(q * .21 + t * .03, lod).rg - .5) * 1.1;
      float a = nz((q + k) * .33, lod).r * .55 + nz((q.yx - k) * .8 + t * .05, lod).g * .45, cell = fold(nz((q + k) * .24 + 7., lod).b);
      float boil = nz(vec2(vW.x * .7, vW.y * .7) + vec2(sin(t * 1.3), cos(t * 1.1)) * .12, lod).g;
      float thick = vX.x * vX.x * 1.7 + (a - .5) * 2.2 + (cell - .6) * 1.1 * (1. - vX.x) - .55 + (boil - .5) * vX.x;
      // a crisp lace, never a scatter of dots: on moving water the antialiasing remembers two or three frames only
      if (smoothstep(.16, .34, thick) * smoothstep(.05, .12, vX.x) <= g0) discard;
      alb = mix(vec3(.72, .84, .80), vec3(.97, .98, .97), smoothstep(.1, .9, thick));
      N = normalize(vec3((a - .5) * 1.2, 1., (boil - .5) * 1.2));
      ro = .6;
      slope = vec2(0.);
      ao = 1.;
      glow = alb * soft * .8;
    } else {
      // spray and air: hardly anything of each sheet, and only where the light of the sun comes through
      vec3 V = normalize(uCam - vP);
      // where one looks through them into the pool they are left out: each dot before moving water would stay a dot (see the foam)
      float pooled = max(vW.y, 0.) * length(V.xz) / max(V.y, 1e-3), dry = V.y <= 0. ? 1. : smoothstep(rate < .65 ? 2.5 : 7., rate < .65 ? 6. : 14., pooled);
      if (dry <= 0.) discard;
      float face = smoothstep(.12, .55, abs(dot(V, normalize(mat3(modelMatrix) * vN)))), sh = shadow(vP, vec3(0.)), a;
      if (rate < .65) {
        float n = nz(vec2(vW.x * .10 + seed, vW.y * .10 - t * .035), 1.).r * .6 + nz(vec2(vW.x * .29 - t * .02, vW.y * .23 - t * .07 + seed), 1.).g * .4;
        a = max(vX.x * smoothstep(.20, .66, n) * (.34 + .85 * smoothstep(3., 0., vW.y)) * face - .05, 0.); // a dot here and there would never become a haze
        soft = uSkyCol * 1.05 + uSunCol * (sh * .42 + max(uSun.y, 0.) * .24);
      } else {
        float n = nz(vL.xy * .05 + vec2(t * .006, seed), 1.).g, ahead = pow(max(dot(-V, uSun), 0.), 4.);
        // the leaves cut the light into shafts by their own shadow; they are strongest in the damp of the morning and when the sun is low
        float low = mix(.45, 1., smoothstep(.80, .30, uSun.y));
        a = max(vX.x * (.03 + .24 * smoothstep(.30, .65, n)) * face * smoothstep(3., 9., dist) * sh * low - .015, 0.);
        soft = uSunCol * (.30 + 1.1 * ahead) + uSkyCol * .2;
      }
      if (a * dry * (1. - uNight) <= g0) discard;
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
         // from above and from the side: what the three show is mixed, never the places where they look, or every bend of the rock is full of lines
         grain = mix(nz(vL.xz * .55, lod), mix(nz(ua * .55, lod), nz(ub * .55, lod), side), steep),
         pit = mix(nz(vL.xz * 1.7, lod + 1.), mix(nz(ua * 1.7, lod + 1.), nz(ub * 1.7, lod + 1.), side), steep);
    float drape = hang.r * .6 + fine.g * .4;
    slope = slope * .10 + vec2((fine.r - .5) * 1.1 + (hang.g - .5) * .8, (grain.g - .5) * .6) * mix(.35, 1., steep) + (pit.rg - .5) * .5;
    vec3 young = mix(vec3(.56, .47, .32), vec3(.84, .78, .64), drape), aged = mix(vec3(.17, .165, .145), vec3(.44, .41, .34), drape);
    float years = smoothstep(.42, .68, n1.r * .42 + n2.g * .2 + hang.b * .48 - wet * .20);
    vec3 r = mix(young, aged, years) * (.66 + .62 * fine.g) * (.84 + .32 * grain.r) * mix(.62, 1., smoothstep(.27, .42, pit.b)); // full of holes, as tufa is
    r = mix(r, r * vec3(1.12, .82, .55), smoothstep(.5, .7, hang.a) * .5);
    alb = mix(alb, r * mix(vec3(1.06), vC.rgb / max(max(vC.r, vC.g), .1), .35), .92);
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
