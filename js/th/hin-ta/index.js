// The Grandfather Rock on Samui: rounded granite by the sea, the way down to it, and the lane where caramel is stirred. Outline of the rocks and the
// ways: the open map (OpenStreetMap, Overture). Shape and size of single rocks, shops and signs are made up; the stone itself is only a weathered pillar.
import { rocks } from '../karst.js';
import { foam, longtail, palms, shack, walkway } from '../andaman.js';
import { bench } from '../kit/parts.js';
import { place, LANE, VIEW } from './place.js';
export { place };
const { sin, cos, hypot, atan2, PI } = Math;
const F = 3;
// boulders: x, z, half axes, height over the floor
const SLABS = [[-20, -4, 8, 6, 0.9], [-10, 6, 9, 6, 0.55], [3, 10, 8, 6, 0.7], [15, 9, 8, 7, 1.0], [24, 0, 6, 8, 1.4], [13, -5, 8, 6, 0.8], [-3, -4, 7, 5, 0.35], [2, 17, 9, 5, -0.2], [-15, 12, 7, 5, 0.1], [22, 13, 7, 5, 0.3]], // prettier-ignore
  ROUND = [[-1.5, 13.5, 3.2, 2.4, 2.1], [8.6, 12.4, 2.8, 3, 2.5], [-9, 14, 3.4, 2.6, 1.4], [16.5, 14, 3.6, 2.8, 2.9], [21, 4.6, 3, 3.6, 3.6], [26.4, 8, 3.2, 2.8, 2.2], [11.4, 6.6, 1.9, 1.6, 1.7], [-22, 7, 3.4, 2.8, 2.2], [-26.4, 0, 2.8, 3.2, 2.9], [16, -9, 2.8, 2.2, 2.4], [22.4, -7.4, 3.4, 3, 4.3], [-17, 16.5, 2.8, 2.2, 0.8], [-5.4, 17.4, 3.6, 2.6, 3.0], [-12.5, 9.6, 3.8, 3, 3.7], [-15.6, 5.4, 2.4, 2, 1.9], [12.6, 17.4, 3.4, 2.6, 2.2], [24.6, 12.6, 2.6, 2.4, 3.5], [0.6, 18.8, 2.2, 1.8, 0.9], [7.4, 16.6, 2, 1.6, 1.2], [18.6, 0.4, 1.7, 1.5, 1.5], [-19.5, 0.6, 2.2, 1.8, 1.6]], // prettier-ignore
  SEA = [[-10, 24, 4, 3, 1.2], [0, 27, 3.4, 2.6, 0.7], [11, 26, 4.4, 3, 1.6], [25, 21, 4, 3.4, 1.8], [34, 12, 3.4, 3, 1.4], [38, 0, 3, 4, 1.7], [36, -12, 3.6, 3, 1.1], [-22, 24, 3, 2.4, 0.8], [18, 33, 2.6, 2, 0.6], [2, 58, 9, 8, 2.6], [70, 46, 8, 4, 1.5], [44, 2, 10, 14, 2.2]]; // prettier-ignore
const ring = (x, z, a, b, i) => Array.from({ length: 12 }, (_, k) => [x + a * (1 + 0.12 * sin(i * 2 + k * 1.9)) * cos(k * 0.5236), z + b * (1 + 0.12 * cos(i * 3 + k * 2.3)) * sin(k * 0.5236)]); // prettier-ignore
// Granite: crystals of white, rose and smoky grey with black mica, orange and grey lichen, dark runs of the rain, black and wet by the tide
const GRANITE = `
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
const smooth = { notch: 0, ledges: 0, drip: 0, rough: 0.05, hollow: 0, lean: 0, shoulder: 0.2, round: 1 };
export function* build(P) {
  P.skin({ main: GRANITE });
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x35a79c).flat([[-200, 14], [200, 14], [200, 200], [-200, 200]], 0)); // prettier-ignore
  const look = { colour: 0xb09c84, green: 0, age: 0.55 };
  const slabs = yield* rocks(P, 'slabs', SLABS.map(([x, z, a, b, h], i) => ({ plan: ring(x, z, a, b, i), h: F + h, foot: F - 5, seed: 20 + i, ...smooth, shoulder: 0.93, round: 0.9 })), { near: 160, close: 26, cells: [2.4, 1, 0.45], ...look }); // prettier-ignore
  const round = yield* rocks(P, 'boulders', ROUND.map(([x, z, a, b, h], i) => ({ plan: ring(x, z, a, b, i + 5), h: F + h, foot: F - 5, seed: 40 + i, ...smooth, shoulder: 0.55, lean: 0.05 })), { near: 200, close: 26, cells: [1.8, 0.8, 0.4], ...look }); // prettier-ignore
  const sea = yield* rocks(P, 'rocks in the sea', SEA.map(([x, z, a, b, h], i) => ({ plan: ring(x, z, a, b, i + 9), h, foot: -3, seed: 60 + i, ...smooth, shoulder: 0.3 })), { near: 240, close: 30, cells: [2.4, 1.1, 0.5], colour: 0x978672, green: 0, age: 0.7 }); // prettier-ignore
  // the grandfather: a pillar of granite that the weather has left standing, leaning a little towards the sea
  yield* rocks(P, 'hin ta', [{ plan: ring(4.2, 12.6, 1.25, 1.15, 3), h: F + 4.3, foot: F - 2, seed: 7, ...smooth, rough: 0.14, lean: 0.075, shoulder: 0.8, round: 0.7 }], { near: 260, close: 30, cells: [0.9, 0.4, 0.2], ...look, colour: 0xb8a48c }); // prettier-ignore
  const all = [...slabs, ...round, ...sea];
  foam(P, 'surf', (x, z) => all.reduce((m, f) => Math.max(m, f.f(x, 0, z)), -9), [-40, 6, 84, 72], { cell: 1.6, wide: 1.5, near: 200 });
  // ---- the way down and the view to the bay ----
  P.part('lane', { near: 130, close: 0 }, (g) => P.path(g, LANE, 3.4, { mat: 'slabs', colour: 0xb0a490, lift: 0.06, step: 3, ink: { age: 0.6 } }));
  P.part('view', { near: 130, close: 14 }, (g) => {
    const y = P.ground(VIEW.x - 3, VIEW.z) + 0.3;
    walkway(g, [[-14, P.ground(-14, -30) + 0.1, -30], [2, P.ground(2, -40) + 0.12, -40], [14, P.ground(14, -43) + 0.2, -43], [VIEW.x - 3, y, VIEW.z - 2], [VIEW.x + 3, y, VIEW.z]], { w: 2.2, mat: 'teak', colour: 0x8a7252, rail: 'rope', piles: 3, down: (x, z) => P.ground(x, z) - 1 }); // prettier-ignore
  });
  // ---- the lane of the caramel ----
  const SHOPS = [[1, 1, 'shop', ['กาละแมสมุย', 'KALAMAE COCONUT CARAMEL']], [2, -1, 'bar', ['มะพร้าวเย็น', 'COLD COCONUTS']], [3, 1, 'food', ['ร้านป้าแจ๋ว', 'SOM TAM & GRILL']], [4, -1, 'shop', ['ของฝากเกาะสมุย', 'SAMUI SOUVENIRS']], [5, 1, 'shop', ['กาละแมกวนสด', 'FRESH KALAMAE']]]; // prettier-ignore
  P.part('shops', { near: 130, close: 22 }, (g) => {
    SHOPS.forEach(([i, side, kind, sign], k) => {
      const a = LANE[i - 1], b = LANE[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * side, ((b[0] - a[0]) / l) * side], x = (a[0] + b[0]) / 2 + n[0] * 3.4, z = (a[1] + b[1]) / 2 + n[1] * 3.4; // prettier-ignore
      g.at(x, P.ground(x, z) + 0.05, z, (atan2(-n[0], -n[1]) * 180) / PI, 1, (g) => shack(P, g, kind, { w: 6.4, d: 4.2, sign, seed: 30 + k }));
    });
    // the pan in which it is stirred all day
    const [x, z] = [-46, -51];
    g.at(x, P.ground(x, z), z, 0, 1, (g) => {
      g.ink('brick', undefined, { age: 0.6 }).round([[0.62, 0], [0.62, 0.5], [0.5, 0.55]], 14);
      g.ink('metal', 0x2a2622, { age: 0.5 }).round([[0, 0.5], [0.45, 0.52], [0.72, 0.74], [0.74, 0.74], [0.7, 0.72]], 18);
      g.ink('glaze', 0x3a1c0c).round([[0.62, 0.68], [0, 0.68]], 16);
      g.ink('teak', 0x8a6a48).tube([[0.1, 0.66, 0, 0.03], [0.7, 1.35, 0.35, 0.025]], 6);
    });
    for (const [x, z, t] of [[-13, -27, 40], [-6, -21, 220]]) g.at(x, P.ground(x, z), z, t, 1, (g) => bench(g, 1.8, 'teak', 0x7a5c3e));
    const [sx, sz] = [-15.5, -19];
    g.at(sx, P.ground(sx, sz), sz, 200, 1, (g) => {
      g.ink('teak', 0x5a4028, { age: 0.6 }).both((g) => g.box(1.05, -0.4, 0, 0.12, 2.3, 0.12));
      g.at(0, 0.95, 0.08, 0, 1, (g) => P.sign(g, ['หินตา', 'HIN TA', 'GRANDFATHER ROCK'], 2.1, 0.9, { back: 0x3a2a1a, ink: 0xf2dc9a }));
    });
  });
  P.copies('boats', { near: 80, far: 900, close: 0, rock: 140 }, longtail, [[-44, 0, 44, 70, 1, 0x2f7fb8], [96, 0, 10, 20, 1, 0xd8452f], [120, 0, -40, 60, 1, 0x2f9a62]]); // prettier-ignore
  palms(P, [[-30, -20], [-14, -36], [8, -34], [20, -28]], 8, { seed: 3, h: [9, 14] });
  // ---- who is there ----
  const top = (x, z) => Math.max(P.ground(x, z), ...[...slabs, ...round].map((f) => f.top(x, z) ?? -9));
  P.crowd(-5, 6.5, 3, 1.4, { y: top(-5, 6.5), turn: 40, snap: { share: 0.7, hours: [7, 19] }, hours: [7, 19] });
  P.crowd(11, 1, 3, 1.4, { y: top(11, 1), turn: -30, snap: { share: 0.6, hours: [7, 19] }, hours: [8, 18] });
  P.walk(LANE, { width: 2.2, perMetre: 0.2, hours: [7, 20] });
  P.crowd(VIEW.x + 1.5, VIEW.z - 0.5, 2, 0.6, { y: P.ground(VIEW.x - 3, VIEW.z) + 0.3, turn: 90, hours: [7, 19] });
  for (const [x, z] of [[-55, -66], [-46, -57], [-36, -46], [-22, -28]]) P.lamp(x, P.ground(x, z) + 3, z, 0.4, 0xffd49a, { spark: false });
  P.point({ id: 'hin-ta', name: 'Hin Ta', local: 'หินตา', x: 2, z: 6, r: 8, kind: 'view', about: 'An old couple, says the tale, was shipwrecked here on the way to ask for a bride, and turned to stone to show that they had meant it.' }); // prettier-ignore
  P.point({ id: 'kalamae', name: 'Kalamae', local: 'กาละแม', x: -43, z: -53, r: 5, kind: 'food', about: 'Coconut milk, palm sugar and sticky rice, stirred for eight hours until it no longer clings to the paddle.' }); // prettier-ignore
}
