// How these people take the light of the page. Their pictures stay what they are: here is only light, a little warmth for the skin and dark for the hair.
import { COMMON as PLAIN } from '../../shade/common.js';
import { LAMPS } from '../../play/hero/shade.js';
import { DRESS_GLSL } from './looks.js';
import { KEY_GLSL } from '../../play/hero/key.js';
// the sky as a rough and rounded thing mirrors it: without this the horizon draws a hard line across cheeks
export const COMMON = PLAIN.replace(
  'float g = smoothstep(.02, -.10, d.y);',
  'float w = r * .85, g = smoothstep(.02 + w, -.10 - w, d.y);',
).replace('r * 7.)', 'min(r * 7. + 2. * smoothstep(.1, .4, r), 7.))');
/** sculpted, painted figures of one picture: styledLight(place, from the camera, normal, tangent, uv, what of the sun reaches it past the figure itself) */
export const STYLED =
  LAMPS +
  KEY_GLSL +
  DRESS_GLSL +
  `
uniform sampler2D tColour, tRelief, tMask; uniform vec4 uHair, uSkin, uTop, uLegs;  // relief: slope in red and green, how much it shines in blue
uniform float uSoaked;
vec3 styledLight(vec3 P, vec3 E, vec3 N, vec4 T, vec2 uv, float self) {
  vec3 s = texture2D(tColour, uv).rgb, V = -normalize(E), R = texture2D(tRelief, uv).rgb;
  vec3 alb = dressed(s * s * (s * .305306 + .682171) + s * .012523, texture2D(tMask, uv).rgb, uHair, uSkin, uTop, uLegs);
  vec2 g = R.rg * 2. - 1.;
  vec3 t = normalize(T.xyz - N * dot(T.xyz, N) + 1e-6), M = normalize(t * g.x + cross(N, t) * T.w * g.y + N * sqrt(max(1. - dot(g, g), .05)));
  M = normalize(M + V * max(.12 - dot(M, V), 0.));
  float rough = clamp(1. - R.b * .8, .38, .95);
  alb *= mix(1., .6, uSoaked); rough = mix(rough, .3, uSoaked * .7);
  float sh = uSunCol.r + uSunCol.b > 1e-4 ? shadow(P, N) * cloudSh(P.xz) : 0.;
  gVis = 0.; gWet = 0.; gLoc = .16; gGlow = .25;
  vec3 c = lit(alb, M, P, rough, 0., .02, 1.) + lamplight(alb, M, V, P, rough, .028, 1., .3, .6);
  // the edge of the shade is soft and warm, as on a painted figure
  float n0 = dot(M, uSun), n1 = dot(N, uSun);
  vec3 wrap = vec3(.22, .13, .10), dif = clamp((mix(n0, n1, .3) + wrap) / (1. + wrap), 0., 1.);
  c += alb * uSunCol * dif * mix(self, 1., .06) * sh;
  float F = .028 + .97 * pow(1. - max(dot(normalize(V + uSun), V), 0.), 5.);
  c += uSunCol * sh * self * F * smoothstep(-.02, .16, n1) * ggx(M, V, uSun, rough);
  return c + key(alb, M, V);
}
`;
/** PART 0 body with clothes and hands, 1 head, 2 hair and lashes. humanLight(...): alpha is the coverage of the hair, else 1 */
export const human = (PART) =>
  LAMPS +
  KEY_GLSL +
  `
uniform sampler2D tColour, tRelief;  // relief: slope in red and green, how much it shines in blue
uniform vec3 uSkin, uHair, uCloth;   // what the colours are multiplied with
uniform float uSoaked;
vec4 humanLight(vec3 P, vec3 E, vec3 N, vec4 T, vec2 uv, float ball, float self) {
  vec4 S = texture2D(tColour, uv);
  vec3 s = S.rgb, V = -normalize(E), R = ${PART === 2 ? 'vec3(.5, .5, .25)' : 'texture2D(tRelief, uv).rgb'};
  vec3 alb = s * s * (s * .305306 + .682171) + s * .012523;
  vec2 g = (R.rg * 2. - 1.) * vec2(1., 1.);
  vec3 t = normalize(T.xyz - N * dot(T.xyz, N) + 1e-6), M = normalize(t * g.x + cross(N, t) * T.w * g.y + N * sqrt(max(1. - dot(g, g), .05)));
  M = normalize(M + V * max(.22 - dot(M, V), 0.));  // no slope of the picture turns away from whoever looks: there it would mirror the horizon as a white line
  bool eye = ball > .5;
  // what is skin says its colour: warm, not dark, red over green over blue
  float l = dot(alb, vec3(.35, .5, .15)), warm = alb.r / max(alb.b, .003);
  float skin = ${PART === 2 ? '0.' : 'eye ? 0. : smoothstep(.035, .10, l) * smoothstep(1.35, 1.8, warm) * smoothstep(9., 6., warm) * smoothstep(1.02, 1.2, alb.r / max(alb.g, .003))'};
  float hair = ${PART === 1 ? 'eye ? 0. : smoothstep(.075, .02, l)' : PART === 2 ? '1.' : '0.'};
  alb *= mix(${PART === 0 ? 'uCloth' : 'vec3(1.)'}, uSkin, skin);
  alb = mix(alb, mix(vec3(l), alb, .5) * uHair, hair);
  float rough = mix(${PART === 0 ? 'mix(.88, .42, smoothstep(.15, .8, R.b))' : '.6'}, mix(.56, .40, smoothstep(.15, .6, R.b)), skin), ao = 1.;
  rough = eye ? .22 : mix(rough, .62, hair);
  alb *= mix(1., .55, uSoaked * (1. - skin) * (eye ? 0. : 1.));
  rough = mix(rough, .32, uSoaked * .7);
  if (eye) {
    // brown eyes in the shade of their lids: the upper one throws most
    M = N;
    float up = dot(N, normalize(vec3(0., 1., 0.) - V * V.y));
    ao = mix(1., .38, smoothstep(-.05, .42, up)) * mix(1., .75, smoothstep(.45, .8, length(N - V * dot(N, V))));
    alb *= mix(vec3(.80), vec3(.50, .42, .36), smoothstep(1.25, 1.9, warm));
  }
  float sh = uSunCol.r + uSunCol.b > 1e-4 ? shadow(P, N) * cloudSh(P.xz) : 0.;
  gVis = 0.; gWet = 0.; gLoc = .16; gGlow = .25;
  vec3 c = lit(alb, M, P, mix(rough, 1., hair), 0., eye ? .02 : mix(.03, .018, skin) * (1. - hair), ao) ;
  c += lamplight(alb, M, V, P, rough, .028, ao, mix(.2, .4, skin), .8 - .4 * hair);
  // light that has been under the skin comes out red, and most where the surface turns away
  float n0 = dot(N, uSun), n1 = dot(M, uSun);
  vec3 wrap = mix(vec3(.02), vec3(.30, .13, .08), skin), dif = clamp((mix(vec3(n1), vec3(n0), vec3(.7, .35, .2) * skin) + wrap) / (1. + wrap), 0., 1.);
  dif *= mix(vec3(1.), mix(dif, vec3(1.), .45), skin);
  vec3 vis = mix(vec3(self), pow(vec3(self), vec3(.72, .95, 1.)), skin);
  c += alb * uSunCol * dif * vis * sh * (eye ? ao : 1.);
  vec3 am = mix(uGndCol, uSkyCol, N.y * .5 + .5);
  c += .5 * skin * alb * (vec3(1.15, .66, .46) * dot(am, vec3(.3, .55, .15)) - am * .3);
  float F = .028 + .97 * pow(1. - max(dot(normalize(V + uSun), V), 0.), 5.);
  F *= smoothstep(-.02, .16, n0);
  c += uSunCol * sh * self * F * (1. - .75 * hair) * mix(${PART === 0 ? '.5 + R.b' : '1.'}, 1., skin) * (eye ? ggx(N, V, uSun, .12) : ggx(M, V, uSun, rough));
  if (eye) {
    // the sky as a small soft window, high on the ball
    vec3 r = reflect(-V, N), aside = normalize(vec3(V.z, 0., -V.x) + 1e-5), at = normalize(V + aside * .45 + vec3(0., .55, 0.));
    float grey = dot(uSkyCol, vec3(.33));
    c += envMap(r, .15) * .03 + (.45 * grey + .22 * dot(uSunCol, vec3(.33)) * sh + .22 * uNight) * smoothstep(.972, .992, dot(r, at));
  }
  if (hair > 0.) c += hair * dot(uSkyCol, vec3(.3, .55, .15)) * vec3(1., .96, .92) * .010 * (1. + 4. * l) * smoothstep(-.2, .8, N.y);
  c += key(alb, M, V) * ao;
  return vec4(c, ${PART === 2 ? 'clamp((S.a - .5) / max(fwidth(S.a), .02) + .5, 0., 1.)' : '1.'});
}
`;
