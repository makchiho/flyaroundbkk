// The surfaces of the market by number; skin.js draws them. No three.js here: the shapes are made in the yard (shapes.js).
export const S = {
  paint: 0, // plaster or concrete under paint; panel.x: 0 weathered .. 1 kept clean
  sheet: 1, // corrugated roofing, texture x along the ridge, y up the slope; panel: length of the slope, seed; second colour: what it is patched with
  cement: 2, // the same in heavy fibre cement, older and mossier
  canvas: 3, // tarpaulin and umbrellas, the sun shines through; second colour: stripes, panel.x: their width (0 none)
  stall: 4, // front of a row of stalls; panel: width of one, height; colour: frame
  box: 5, // cooling unit with its fan on the front
  steel: 6,
  ground: 7, // panel.x: 0 asphalt, 1 concrete slabs, 2 floor under a roof, 3 pavers
  sign: 8, // a line of the sign sheet; texture 0..1; panel: line, 1 = glows after dark
  shutter: 9,
  lamp: 10, // burns after dark; panel.x: 1 = by day as well
  leaf: 11,
  cloth: 12, // clothes on hangers, stirring a little
  goods: 13, // heaps and rows of small things; panel: size of one, seed
  clock: 14,
  glass: 15,
  solar: 16,
  board: 18, // what is above the stalls: panels, stacked goods, cloth, each stall its own; panel as for stall
  clean: 20, // sheet roofing of a building that is looked after
  deck: 19, // bare concrete roof: every column leaves its stain
  slot: 21, // the slot under a vent: dark by day, the light of the stalls shines out after dark
  hall: 17, // wall of a shed or a low house: panels, a strip of windows; panel: width of a bay, height
}; // prettier-ignore
