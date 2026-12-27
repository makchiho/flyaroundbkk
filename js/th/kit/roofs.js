// The roofs of the ordinary temple halls of the country, for whoever draws them: which kind a hall has, by the part of the country and a number of
// its own, and what it looks like. The same table for plain numbers (templeRoof) and for a shader (TEMPLE_ROOF), so that a hall painted from afar
// and the one built near by never differ. No three.js here: workers may use it.
// The shares are a judgement from what is commonly seen, not a count.
//   kind    glazed: small flat tiles that shine, in a border of another colour     clay: bare tiles, faded     shingle: dark teak, or tiles as dark
//           metal: coated sheet with ribs
//   colours linear, as the ground light sees them: field, border (the broad band along all edges), edge (the line at the very rim)
//   shares, in hundredths, by REGION of js/th/houses/rules.js: Bangkok, central, north, Isan, east, west, south
// prettier-ignore
const ROWS = [
  ['orange in green',  'glazed',  [0.235, 0.092, 0.038], [0.056, 0.096, 0.058], [0.250, 0.150, 0.060], [40, 36, 14, 27, 34, 32, 32]],
  ['green in orange',  'glazed',  [0.056, 0.100, 0.060], [0.235, 0.095, 0.040], [0.250, 0.150, 0.060], [18, 14,  7, 12, 15, 14, 20]],
  ['red in green',     'glazed',  [0.140, 0.047, 0.034], [0.054, 0.090, 0.056], [0.240, 0.140, 0.056], [18, 17, 14, 20, 18, 16, 18]],
  ['blue in orange',   'glazed',  [0.050, 0.070, 0.112], [0.225, 0.098, 0.044], [0.250, 0.150, 0.065], [ 8,  7,  3,  7, 10,  6,  9]],
  ['old red',          'clay',    [0.168, 0.088, 0.062], [0.168, 0.088, 0.062], [0.140, 0.074, 0.053], [ 8, 14, 24, 10, 10, 18, 10]],
  ['dark shingle',     'shingle', [0.078, 0.060, 0.046], [0.078, 0.060, 0.046], [0.060, 0.046, 0.035], [ 0,  0, 28,  0,  0,  2,  0]],
  ['sheet, red',       'metal',   [0.150, 0.056, 0.044], [0.150, 0.056, 0.044], [0.170, 0.070, 0.055], [ 4,  6,  6, 12,  6,  6,  5]],
  ['sheet, green',     'metal',   [0.066, 0.104, 0.080], [0.066, 0.104, 0.080], [0.080, 0.120, 0.094], [ 4,  6,  4, 12,  7,  6,  6]],
];
const GLOSS = { glazed: [0.42, 0.055], clay: [0.88, 0.04], shingle: [0.92, 0.03], metal: [0.5, 0.06] }; // roughness, reflection straight on
export const BAND = 1.25, // metres from the rim to the end of the border, and of the line
  LINE = 0.36;
const N = ROWS.length,
  REGIONS = ROWS[0][5].length;
// up to which number of the hall each kind goes, region by region
const upTo = Array.from({ length: REGIONS }, (_, g) => {
  let sum = 0;
  return ROWS.map((r) => (sum += r[5][g]) / 100);
});
const frac = (v) => v - Math.floor(v),
  tone = (r) => 0.8 + 0.4 * frac(r * 61.7); // no two halls are equally old
/** region: REGION of js/th/houses/rules.js; r: 0..1, the hall's own number (evenly spread). { name, kind, field, border, edge, ro, f0 } */
export function templeRoof(region, r) {
  const at = upTo[region] ?? upTo[1],
    i = at.findIndex((v, k) => r < v || k === N - 1),
    [name, kind, ...rest] = ROWS[i],
    [field, border, edge] = rest.slice(0, 3).map((c) => c.map((v) => v * tone(r))),
    [ro, f0] = GLOSS[kind];
  return { name, kind, field, border, edge, ro, f0 };
}
const f = (v) => (Number.isInteger(+v.toFixed(4)) ? v.toFixed(1) : String(+v.toFixed(4))),
  list = (type, name, l) => `const ${type} ${name}[${l.length}] = ${type}[${l.length}](${l.join(', ')});`,
  vec = (c) => `vec3(${c.map(f)})`;
/** For a fragment shader (GLSL ES 3): vec3 templeRoof(region, r, e, x, w, ro, f0). e: metres from the rim of the roof, its overhang counted, x: metres along the ridge,
 *  w: width of a pixel in metres; ro and f0 are written. Smooth at any distance; tiles, moss and dirt are left to the caller. */
export const TEMPLE_ROOF = `
${list(
  'float',
  'TR_UPTO',
  upTo.flat().map((v, i) => f(i % N === N - 1 ? 9 : v)),
)}
${list(
  'vec3',
  'TR_INK',
  ROWS.flatMap((r) => [r[2], r[3], r[4]].map(vec)),
)}
${list(
  'vec2',
  'TR_GLOSS',
  ROWS.map((r) => `vec2(${GLOSS[r[1]].map(f)})`),
)}
vec3 templeRoof(float region, float r, float e, float x, float w, inout float ro, inout float f0) {
  int g = clamp(int(region + .5), 0, ${REGIONS - 1}) * ${N}, i = 0;
  for (int k = 0; k < ${N - 1}; k++) i += r < TR_UPTO[g + k] ? 0 : 1;
  float b = .04 + w;
  vec3 c = mix(TR_INK[i * 3 + 1], TR_INK[i * 3], smoothstep(${f(BAND)} - b, ${f(BAND)} + b, e));
  c = mix(TR_INK[i * 3 + 2], c, smoothstep(${f(LINE)} - b, ${f(LINE)} + b, e));
  ro = TR_GLOSS[i].x;
  f0 = TR_GLOSS[i].y;
  if (i > ${ROWS.findIndex((r) => r[1] === 'metal') - 1}) c *= 1. - .3 * smoothstep(.36, .5, abs(fract(x / .76) - .5)) * smoothstep(.5, .15, w);  // ribs of the sheets
  return c * (.8 + .4 * fract(r * 61.7));
}
`;
/** the table itself, for tests and for sheets of samples */
// The same roofs in two halves, for a program that draws many halls and has to stay small: the vertex shader looks the hall up, the pixels get its colours.
// Microsoft's compiler took a fifth of a second for the tables above in a fragment shader.
const PASS = `
flat varying vec4 vRa, vRb;  // field and roughness; border and reflection, below 0: ribbed sheet
flat varying vec3 vRc;
`;
/** vertex shader: void templePick(region, r) */
export const TEMPLE_PICK = `${PASS}${list(
  'float',
  'TR_UPTO',
  upTo.flat().map((v, i) => f(i % N === N - 1 ? 9 : v)),
)}
${list(
  'vec4',
  'TR_LOOK',
  ROWS.flatMap((r) => [
    `vec4(${[...r[2], GLOSS[r[1]][0]].map(f)})`,
    `vec4(${[...r[3], GLOSS[r[1]][1] * (r[1] === 'metal' ? -1 : 1)].map(f)})`,
    `vec4(${[...r[4], 0].map(f)})`,
  ]),
)}
void templePick(float region, float r) {
  int g = clamp(int(region + .5), 0, ${REGIONS - 1}) * ${N}, i = 0;
  for (int k = 0; k < ${N - 1}; k++) i += r < TR_UPTO[g + k] ? 0 : 3;
  float old = .8 + .4 * fract(r * 61.7);
  vRa = TR_LOOK[i] * vec4(vec3(old), 1.);
  vRb = TR_LOOK[i + 1] * vec4(vec3(old), 1.);
  vRc = TR_LOOK[i + 2].rgb * old;
}
`;
/** fragment shader: vec3 templePaint(e, x, w, ro, f0), as templeRoof() above */
export const TEMPLE_PAINT = `${PASS}
vec3 templePaint(float e, float x, float w, inout float ro, inout float f0) {
  vec2 rim = vec2(${f(LINE)}, ${f(BAND)}), q = smoothstep(rim - .04 - w, rim + .04 + w, vec2(e));
  ro = vRa.a;
  f0 = abs(vRb.a);
  return mix(vRc, mix(vRb.rgb, vRa.rgb, q.y), q.x) * (1. - .3 * step(vRb.a, 0.) * smoothstep(.36, .5, abs(fract(x / .76) - .5)) * smoothstep(.5, .15, w));
}
`;
export const TEMPLE_ROOFS = ROWS.map(([name, kind, field, border, edge, share]) => ({ name, kind, field, border, edge, share }));
