// What one runs into. For each kind: posts [x, z, radius, from, to, ...] and boxes [x, z, half length, half width, from, to, ...] in the
// metres of the model; what is not named here gives way (flags, cones, flowers) or is flat.
const P = (r, h) => ({ posts: [0, 0, r, 0, h] }),
  B = (hl, hw, h, x = 0, z = 0) => ({ boxes: [x, z, hl, hw, 0, h] }),
  CART = B(0.72, 0.36, 1.0),
  shed = (l, w, more) => ({
    posts: [-1, 1].flatMap((s) => [-1, 1].flatMap((t) => [(s * l) / 2, (t * w) / 2, 0.06, 0, 2.3])),
    boxes: more,
  });
// a light roof one can stand on, in three strips from its back to its front: half its length and width, its height in the middle, how it rises to +z
const pitched = (hl, hw, y, rise) =>
  [-1, 0, 1].flatMap((k) => [0, (k * hw * 2) / 3, hl, hw / 3, y + (rise * k * hw * 2) / 3 - 0.09, y + (rise * k * hw * 2) / 3]);
const SHAPES = {
  pole: P(0.17, 11),
  poleOpen: P(0.16, 11),
  poleLow: P(0.13, 8),
  lamp: P(0.12, 9),
  lampOpen: P(0.12, 9),
  lamp2: P(0.12, 9),
  lampSwan: P(0.22, 6),
  lampNaga: P(0.22, 6),
  lampLotus: P(0.22, 6),
  rail: B(2.0, 0.12, 0.88),
  jersey: B(1.5, 0.28, 0.82),
  guide: P(0.08, 0.98),
  chevron: P(0.05, 1.7),
  chevronL: P(0.05, 1.7),
  signRound: P(0.05, 2.7),
  signWarn: P(0.05, 2.7),
  signSquare: P(0.05, 2.7),
  signStop: P(0.05, 2.7),
  signBig: { posts: [-0.42, 0, 0.05, 0, 2.7, 0.42, 0, 0.05, 0, 2.7] },
  townRound: P(0.05, 2.8),
  board: { posts: [-1.15, 0, 0.08, 0, 3.3, 1.15, 0, 0.08, 0, 3.3] },
  gantry: P(0.3, 7.9),
  shield: P(0.05, 2.4),
  stone: B(0.28, 0.17, 0.98),
  village: { posts: [-0.85, 0, 0.05, 0, 1.9, 0.85, 0, 0.05, 0, 1.9] },
  soi: P(0.05, 2.65),
  signal: P(0.1, 6),
  signal2: P(0.08, 4),
  cartGrill: CART,
  cartBalls: CART,
  cartNoodle: B(0.85, 0.42, 1.05),
  cartFruit: CART,
  cartDrinks: CART,
  cartRoti: CART,
  cartSweets: CART,
  cartFried: CART,
  cartPorridge: B(0.85, 0.42, 1.05),
  cartDough: CART,
  cartCoffee: CART,
  cartSquid: CART,
  cartInsects: CART,
  somtam: shed(2.9, 1.7, [0.25, 0.25, 0.95, 0.38, 0, 0.8]),
  fruitStand: shed(3.6, 1.8, [0, 0.3, 1.7, 0.5, 0, 0.8]),
  durianStand: shed(3, 1.7, [-0.35, 0.35, 1.0, 0.55, 0, 0.9]),
  coconutStand: B(0.6, 0.35, 0.8),
  curryStand: shed(3.2, 1.9, [0, 0.35, 1.3, 0.38, 0, 1.1]),
  garlandStand: B(0.65, 0.3, 0.8),
  lottery: B(0.5, 0.35, 0.9),
  bottleRack: B(0.5, 0.25, 1.1),
  handPump: P(0.3, 1.7),
  tyreShop: shed(2.8, 1.9, [-0.6, 0.7, 0.68, 0.33, 0, 0.8]),
  bambooRice: B(0.9, 0.4, 0.8),
  crafts: shed(3, 1.8, [0, 0, 1.2, 0.5, 0, 0.7]),
  potteryYard: B(1.4, 0.8, 0.7),
  vegStand: B(1.0, 0.5, 0.75),
  fishStand: B(1.0, 0.5, 0.8),
  clothStand: B(1.0, 0.15, 1.1),
  swimRings: B(1.05, 0.2, 1.8),
  lightBox: P(0.06, 3.2),
  bulbs: { posts: [-2.6, 0, 0.06, 0, 2.7, 2.6, 0, 0.06, 0, 2.7] },
  tourBoard: B(0.4, 0.25, 1.25),
  trinkets: B(0.8, 0.35, 0.8),
  tent: { posts: [-1, 1].flatMap((s) => [-1, 1].flatMap((t) => [s * 1.3, t * 1.3, 0.04, 0, 2.2])) },
  // the table and its stools, on which one can sit (js/play/walk.js finds seats by their height)
  tables: { boxes: [0, 0, 0.42, 0.42, 0, 0.75, ...[[-0.28, 0.6], [0.28, 0.62], [-0.26, -0.62], [0.3, -0.59]].flatMap(([x, z]) => [x, z, 0.14, 0.14, 0, 0.45])] },
  crates: B(0.35, 0.2, 0.6, -0.28, 0.04),
  spirit: B(0.5, 0.5, 1.6),
  spiritOld: B(0.4, 0.4, 1.4),
  treeShrine: P(0.75, 5),
  salaWood: { posts: [-1, 1].flatMap((s) => [-1, 1].flatMap((t) => [s * 1.7, t * 0.95, 0.08, 0, 2.4])), boxes: [0, -0.65, 1.6, 0.2, 0, 0.54, -1.4, 0.2, 0.2, 0.65, 0, 0.54] },
  sala: { posts: [-1, 1].flatMap((s) => [-1, 1].flatMap((t) => [s * 1.8, t * 1.1, 0.1, 0, 2.6])), boxes: [0, -0.9, 1.7, 0.2, 0, 0.45] },
  gate: { boxes: [-4.7, 0, 0.55, 0.55, 0, 5, 4.7, 0, 0.55, 0.55, 0, 5] },
  shelter: { posts: [-2.2, -0.7, 0.06, 0, 2.6, 0, -0.7, 0.06, 0, 2.6, 2.2, -0.7, 0.06, 0, 2.6], boxes: [0, -0.42, 1.95, 0.18, 0, 0.55] },
  police: B(1.1, 1.0, 2.6),
  // the left end of the bench is left out: the rider who sits there would be pushed off it
  winStand: {
    posts: [-1.5, 1.5].flatMap((x) => [x, -0.6, 0.04, 0, 2.2, x, 0.6, 0.04, 0, 2.35]),
    boxes: [0.425, -0.4, 0.875, 0.22, 0, 0.45, ...pitched(1.75, 0.95, 2.33, 0.11)],
  },
  carport: {
    posts: [-2.6, 0, 2.6].flatMap((x) => [x, -1.35, 0.06, 0, 2.6, x, 1.35, 0.06, 0, 2.3]),
    boxes: pitched(2.9, 1.62, 2.57, -0.12),
  },
  forecourt: { boxes: [-1, 1].flatMap((s) => [-1, 1].flatMap((t) => [s * 6, t * 2.6, 0.3, 0.3, 0, 5])) },
  pump: B(0.52, 0.27, 2),
  crabTraps: B(1.3, 0.5, 1.2),
  iceBoxes: B(1.35, 0.45, 0.9),
  squidRack: B(1.6, 0.7, 1),
  boatUp: B(3.6, 0.7, 1.4),
  column: B(0.22, 0.22, 5),
  island: { boxes: [-3.2, 0, 0.06, 0.5, 0, 0.9, 3.2, 0, 0.06, 0.5, 0, 0.9] },
  totem: B(1.3, 0.5, 7),
  shop: { boxes: [0, -3.9, 6.5, 0.12, 0, 3.6, -6.4, 0, 0.12, 4, 0, 3.6, 6.4, 0, 0.12, 4, 0, 3.6, -4, 4, 2.4, 0.1, 0, 3.4, 4, 4, 2.4, 0.1, 0, 3.4] },
  toilets: B(3.5, 1.6, 2.9, 0, -0.5),
  coffee: { boxes: [0, -1.2, 2, 0.08, 0, 2.9, -1.95, -0.2, 0.08, 1, 0, 2.9, 1.95, -0.2, 0.08, 1, 0, 2.9, 0, 0.78, 2.05, 0.2, 0, 1.2] },
  billboard: { posts: [-3.4, 0, 0.18, 0, 9, 0, 0, 0.18, 0, 9, 3.4, 0, 0.18, 0, 9] },
  billSmall: { posts: [-1.2, 0, 0.06, 0, 3, 1.2, 0, 0.06, 0, 3] },
  fairArch: { boxes: [-3.95, 0, 0.4, 0.4, 0, 5, 3.95, 0, 0.4, 0.4, 0, 5] },
  bridgeRail: B(2.0, 0.15, 0.95),
  topiary: P(0.12, 1.6),
  hedge: B(1.0, 0.4, 0.8),
  planter: P(0.3, 0.5),
  scooter: B(0.85, 0.24, 1.0),
  scooterBox: B(0.85, 0.24, 1.25),
  scooterBasket: B(0.85, 0.24, 1.0),
  pickup: B(2.5, 0.88, 1.6),
  iceTruck: B(2.6, 0.92, 1.7),
  greenTruck: B(2.6, 1.05, 2.2),
  gasRider: B(0.85, 0.36, 1.0),
  iceSacks: B(0.6, 0.36, 0.5),
  sandTable: B(0.42, 0.3, 0.3),
  fruitTruck: B(2.6, 0.95, 1.9),
  caneTruck: B(4.2, 1.2, 3.4),
  bin: B(0.28, 0.34, 1.0),
  trash: P(0.4, 0.45),
  waterBox: B(0.35, 0.3, 1.8),
  topUp: B(0.25, 0.2, 1.5),
  jars: B(0.9, 0.4, 0.8),
  bench: B(0.75, 0.25, 0.45),
  hydrant: P(0.12, 0.8),
  pots: B(0.85, 0.2, 0.4),
  potsHerbs: B(0.7, 0.3, 0.45),
  potsLotus: { posts: [-0.35, 0, 0.32, 0, 0.55, 0.38, 0.05, 0.27, 0, 0.5] },
  washing: B(0.55, 0.16, 1.1, -0.2, -0.3),
  stools: B(0.75, 0.2, 0.85),
  laundry: { posts: [-0.85, 0, 0.12, 0, 1.5, 0.85, 0, 0.12, 0, 1.5] },
  laundry2: { posts: [-0.85, 0, 0.12, 0, 1.5, 0.85, 0, 0.12, 0, 1.5] },
  laundry3: { posts: [-0.85, 0, 0.12, 0, 1.5, 0.85, 0, 0.12, 0, 1.5] },
  laundry4: { posts: [-0.85, 0, 0.12, 0, 1.5, 0.85, 0, 0.12, 0, 1.5] },
  laundryRack: { posts: [-0.85, 0, 0.12, 0, 1.5, 0.85, 0, 0.12, 0, 1.5] },
  sundries: B(0.65, 0.22, 1.7),
  jugs: B(0.75, 0.32, 0.9),
  corner: { boxes: [-0.55, -0.1, 0.22, 0.22, 0, 0.45, 0.55, -0.1, 0.22, 0.22, 0, 0.45, 0, 0.1, 0.25, 0.2, 0, 0.47] },
  grocer: { boxes: [0, -1.7, 2.6, 0.08, 0, 2.5, -2.6, 0, 0.08, 1.7, 0, 2.5, 2.6, 0, 0.08, 1.7, 0, 2.5, 0.75, 0.75, 1.3, 0.3, 0, 0.95, -1.45, 2.65, 0.85, 0.18, 0, 0.46], posts: [-2.6, 2.9, 0.04, 0, 2.2, 2.6, 2.9, 0.04, 0, 2.2] },
  grocerShut: { boxes: [0, -1.7, 2.6, 0.08, 0, 2.5, -2.6, 0, 0.08, 1.7, 0, 2.5, 2.6, 0, 0.08, 1.7, 0, 2.5, 0, 1.67, 2.6, 0.06, 0, 2.6, -1.45, 2.65, 0.85, 0.18, 0, 0.46], posts: [-2.6, 2.9, 0.04, 0, 2.2, 2.6, 2.9, 0.04, 0, 2.2] },
  fenceBamboo: B(1.2, 0.05, 1.2),
  fencePost: B(1.2, 0.05, 1.35),
  wallBlock: B(1.5, 0.08, 1.85),
  wallIron: B(1.5, 0.06, 1.95),
  telBox: B(0.48, 0.25, 1.33),
  rainJars: { posts: [-1.7, 0, 0.78, 0, 1.75, 0, 0, 0.78, 0, 1.75, 1.7, 0, 0.78, 0, 1.75] },
  tractor: { boxes: [1.1, 0, 0.6, 0.55, 0, 1.15, -1.75, 0, 1.1, 0.75, 0, 1.1] },
  tyreBin: B(0.75, 0.33, 0.75),
  straw: B(1.5, 0.85, 1.65),
  loud: P(0.3, 11),
  coinPump: { boxes: [0, 0, 0.85, 0.5, 0, 1.7] },
  hall: { posts: [-4.3, -1.45, 1.45, 4.3].flatMap((x) => [x, 2.8, 0.15, 0, 3.2]), boxes: [0, 0, 4.7, 3.2, 0, 0.3, 0, -2.8, 4.4, 0.1, 0, 2.2, -4.3, 0, 0.1, 2.8, 0, 1.05, 4.3, 0, 0.1, 2.8, 0, 1.05, -2.88, 2.8, 1.3, 0.1, 0, 1.05, 2.88, 2.8, 1.3, 0.1, 0, 1.05] },
  school: { posts: [6.9, -2.2, 0.1, 0, 8], boxes: [2.6, 0, 2.8, 0.15, 0, 1.65, -4.6, 0, 0.25, 0.25, 0, 2.3, -0.35, 0, 0.25, 0.25, 0, 2.3] },
  sand: { posts: [0, 0, 0.55, 0, 0.4] },
  longtail: { boxes: [-0.4, 0, 4.2, 0.85, 0, 0.8, 4.4, 0, 0.8, 0.35, 0, 1.4] },
  gulfBoat: { boxes: [0, 0, 2.7, 0.75, 0, 0.75] },
  squidBoat: { boxes: [-0.5, 0, 5.4, 1.75, -0.8, 0.95, -3.2, 0, 1.7, 1.15, 0.5, 2.7] },
  loungers: { posts: [0, -0.62, 0.04, 0, 2.3], boxes: [-0.62, 0.1, 0.3, 0.68, 0, 0.4, 0.62, 0.1, 0.3, 0.68, 0, 0.4] },
  loungersShut: { boxes: [-0.3, 0, 0.31, 0.85, 0, 0.95] },
  beachBar: { posts: [-2.1, 1.2, 0.06, 0, 2.3, 2.1, 1.2, 0.06, 0, 2.3], boxes: [0, 1.05, 2.25, 0.27, 0, 1.09, 0, -1.2, 2.1, 0.05, 0, 2.3, -1.65, 1.75, 0.15, 0.15, 0, 0.68, -0.55, 1.75, 0.15, 0.15, 0, 0.68, 0.55, 1.75, 0.15, 0.15, 0, 0.68, 1.65, 1.75, 0.15, 0.15, 0, 0.68] },
  swingPalm: { posts: [0, 0.1, 0.24, 0, 0.9, 0.1, 0.9, 0.2, 0.4, 1.8], boxes: [0.24, 3.9, 0.39, 0.12, 0.4, 0.52] },
  volley: { posts: [0, -4.6, 0.06, 0, 2.5, 0, 4.6, 0.06, 0, 2.5] },
  kayaks: { boxes: [0, 0, 1.35, 1.6, 0, 0.32] },
  driftwood: { boxes: [0, 0, 1.8, 0.15, 0, 0.33] },
  beachFlag: P(0.04, 3.6),
  beachLamp: P(0.05, 2.7),
}; // prettier-ignore
// The shapes of many things in one, for add() of js/play/solid.js, but with heights above the foot of each thing: postOf and boxOf say
// which thing it is (lift() below puts them on the ground). Runs in the worker.
export function shapes(names, kinds, rows, ROW) {
  const posts = [],
    boxes = [],
    postOf = [],
    boxOf = [];
  for (let i = 0; i < kinds.length; i++) {
    const s = SHAPES[names[kinds[i]]];
    if (!s) continue;
    const o = i * ROW,
      x = rows[o],
      z = rows[o + 2],
      a = rows[o + 3],
      sx = rows[o + 4],
      h = Math.abs(rows[o + 5]),
      sz = rows[o + 6],
      c = Math.cos(a),
      q = Math.sin(a),
      px = (u, w) => x + u * sx * c + w * sz * q,
      pz = (u, w) => z - u * sx * q + w * sz * c;
    if (s.posts)
      for (let k = 0; k < s.posts.length; k += 5) {
        const [u, w, r, , top] = s.posts.slice(k, k + 5);
        posts.push(px(u, w), pz(u, w), r, -0.3, top * h);
        postOf.push(i);
      }
    if (s.boxes)
      for (let k = 0; k < s.boxes.length; k += 6) {
        const [u, w, hl, hw, low, top] = s.boxes.slice(k, k + 6);
        boxes.push(px(u, w), pz(u, w), a, hl * Math.abs(sx), hw * sz, low > 0 ? low * h : -0.3, top * h);
        boxOf.push(i);
      }
  }
  return {
    posts: Float32Array.from(posts),
    boxes: Float32Array.from(boxes),
    postOf: Uint32Array.from(postOf),
    boxOf: Uint32Array.from(boxOf),
  };
}
/** Moves them by x, z and on to the heights H of their things */
// x, z: the middle of the cell; half: how far its things reach from there
export function lift({ posts, boxes, postOf, boxOf }, x, z, H, half) {
  for (let i = 0, o = 0; i < postOf.length; i++, o += 5) {
    posts[o] += x;
    posts[o + 1] += z;
    posts[o + 3] += H[postOf[i]];
    posts[o + 4] += H[postOf[i]];
  }
  for (let i = 0, o = 0; i < boxOf.length; i++, o += 7) {
    boxes[o] += x;
    boxes[o + 1] += z;
    boxes[o + 5] += H[boxOf[i]];
    boxes[o + 6] += H[boxOf[i]];
  }
  return { posts, boxes, box: [x - half, 0, z - half, x + half, 0, z + half] };
}
