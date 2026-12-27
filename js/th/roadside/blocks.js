// Where things lie on the two printed sheets. Plain data, for the models (worker), the painters and the shader alike.
// block: [x, y, width, height of a cell, cells in a row, cells, which sheet: 0 painted once, 1 painted again as places come near]
export const SIZE = [2048, 2384]; // both sheets
export const BLOCKS = {
  plate: [0, 0, 128, 128, 16, 64, 0], // traffic signs
  stall: [0, 512, 256, 96, 8, 48, 0], // boards of the stalls and of village shops
  menu: [0, 1088, 128, 192, 16, 16, 0], // A-boards and menus
  bill: [0, 1280, 512, 256, 4, 8, 0], // big advert boards
  poster: [0, 1792, 128, 256, 16, 16, 0], // lamp post banners, notices
  tag: [0, 2048, 128, 48, 16, 32, 0], // prices, plates, little labels
  guide: [0, 0, 512, 256, 4, 20, 1], // direction signs
  strip: [0, 1280, 512, 128, 4, 16, 1], // names of villages, soi, rivers, stops
  stone: [0, 1792, 128, 256, 16, 16, 1], // kilometre stones (upper half: the number; lower half: a town and how far)
  tour: [0, 2144, 128, 192, 16, 16, 0], // boards behind a beach: scooters, washing, trips
  number: [0, 2336, 128, 48, 16, 16, 0], // number plates
};
export const NAMES = Object.keys(BLOCKS);
export const cells = (block) => BLOCKS[block][5];
export const cellOf = (block, i = 0) => {
  const [x, y, w, h, n] = BLOCKS[block];
  return [x + (i % n) * w, y + Math.floor(i / n) * h, w, h];
};
// the part of the sheet that holds cell i, for Form.face: [u0, v0, u1, v1], v up
export function rect(block, i = 0, [a, b, c, d] = [0, 0, 1, 1]) {
  const [x, y, w, h] = cellOf(block, i),
    e = 1;
  const X = (t) => (x + e + (w - 2 * e) * t) / SIZE[0],
    Y = (t) => 1 - (y + e + (h - 2 * e) * (1 - t)) / SIZE[1];
  return [X(a), Y(b), X(c), Y(d)];
}
// material number of a block whose cell the copy picks with its kind
export const pick = (block) => 33 + NAMES.indexOf(block);
export const BLOCK_GLSL = `
vec3 blockUv(int b, float i, vec2 u) {  // -> place on the sheet, and which sheet
  vec4 r = ${NAMES.map(
    (k, j) =>
      `${j < NAMES.length - 1 ? `b == ${j} ? ` : ''}vec4(${BLOCKS[k]
        .slice(0, 4)
        .map((v) => v + '.')
        .join(', ')})`,
  ).join(' : ')};
  vec3 n = ${NAMES.map((k, j) => `${j < NAMES.length - 1 ? `b == ${j} ? ` : ''}vec3(${BLOCKS[k][4]}., ${BLOCKS[k][5]}., ${BLOCKS[k][6]}.)`).join(' : ')};
  i = mod(floor(i + .5), n.y);
  vec2 o = r.xy + vec2(mod(i, n.x), floor(i / n.x + .001)) * r.zw + 1.;
  return vec3((o.x + u.x * (r.z - 2.)) / ${SIZE[0]}., 1. - (o.y + (1. - u.y) * (r.w - 2.)) / ${SIZE[1]}., n.z);
}
`;
