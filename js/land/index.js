// The ground of the country: how high it is, what grows on it and where the water stands. All places are scene metres (js/land/frame.js).
// Until the land is there it is flat, dry and at height 0, as Bangkok always was.
export const KIND = {
  none: 0,
  forest: 1,
  shrub: 2,
  grass: 3,
  crop: 4,
  paddy: 5,
  town: 6,
  bare: 7,
  sand: 8,
  water: 9,
  marsh: 10,
  mangrove: 11,
  orchard: 12,
  rock: 13,
};
export const land = {
  on: false,
  at: (x, z) => 0,
  normal: (x, z, out = [0, 1, 0]) => ((out[0] = 0), (out[1] = 1), (out[2] = 0), out),
  water: (x, z) => null, // height of the water surface there, or null on dry land
  kind: (x, z) => KIND.none,
  ready: (x, z) => true, // the fine heights of that place have arrived
};
// for vertex and fragment shaders alike: the same height as land.at()
export const LAND_GLSL = 'float landH(vec2 xz) { return 0.; }\n';
