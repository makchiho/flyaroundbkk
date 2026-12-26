// The land and most houses are the map's; here are the two beaches, the lanes with their shops, the pier, the great cliffs on both bays and the
// view from above. The survey gives the flat ground between the bays the height of its roofs and trees: it is taken down.
export const WALL = [[-912, 600], [-856, 603], [-813, 655], [-794, 716], [-797, 762], [-760, 849], [-729, 1005], [-702, 1034], [-614, 1033], [-572, 1062], [-580, 1122], [-605, 1139], [-605, 1237], [-633, 1309], [-630, 1420], [-860, 1430], [-990, 1200], [-1010, 1010], [-1070, 830], [-1050, 690], [-980, 615]], // prettier-ignore
  DALUM = [[-1046, -634], [-933, -616], [-884, -588], [-849, -442], [-906, -277], [-887, -210], [-902, -110], [-1000, -100], [-1050, -240], [-1040, -400], [-1066, -520]]; // prettier-ignore
export const NORTH = [[-905, -70], [-911, -58], [-889, -42], [-773, 12], [-622, 38], [-477, 28], [-316, -38], [-212, -112], [-42, -298], [-4, -362], [14, -432], [2, -440], [-28, -372], [-119, -259], [-292, -98], [-478, -4], [-628, 15], [-760, -14], [-890, -74]], // prettier-ignore
  SOUTH = [[-895, 590], [-872, 468], [-812, 337], [-768, 282], [-673, 227], [-470, 150], [-360, 152], [-38, 243], [-7, 259], [31, 312], [31, 340], [-26, 266], [-84, 249], [-344, 176], [-470, 169], [-690, 258], [-768, 306], [-826, 390], [-884, 592]]; // prettier-ignore
// lanes of the village as the map has them
export const QUAY = [[-330, 152], [-279, 141], [-223, 157], [-133, 201], [-35, 229], [-12, 246], [43, 318], [57, 353]],
  LANES = [
    [[-109, 206], [-98, 126], [-103, 54], [-102, 5]],
    [[-170, 182], [-144, 54]],
    [[-223, 155], [-212, 124], [-210, 70]],
    [[-252, 68], [-187, 71], [-187, 55], [-144, 54], [-103, 54]],
    [[-62, -46], [-25, -103], [55, -155], [75, -188], [60, -216], [53, -267], [60, -311]],
  ],
  BARS = [[-340, -24], [-218, -98], [-46, -286]]; // prettier-ignore
const strip = (L, w) => {
  // an outline w metres to both sides of a line
  const a = [], b = []; // prettier-ignore
  L.forEach(([x, z], i) => {
    const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = ((q[0] - p[0]) / l) * w, v = ((q[1] - p[1]) / l) * w; // prettier-ignore
    a.push([x - v, z + u]);
    b.unshift([x + v, z - u]);
  });
  return [...a, ...b];
};
export const VIEW = { x: 444, z: -648, y: 160 };
export const LOW = { x: 312, z: -266, y: 64 };
export const place = {
  id: 'phi-phi',
  name: 'Ko Phi Phi Don',
  local: 'เกาะพีพีดอน',
  lon: 98.774,
  lat: 7.74,
  level: 0, // heights are metres above the sea
  reach: 6000,
  pads: [
    { poly: [[-640, 70], [-480, 24], [-300, -50], [-200, -120], [-40, -300], [0, -380], [70, -470], [110, -330], [150, -260], [195, -170], [215, -60], [190, 90], [90, 320], [45, 385], [-20, 250], [-100, 220], [-342, 155], [-470, 145], [-620, 195]], y: 3.2, soft: 130, cap: true }, // prettier-ignore
    { poly: [[-480, 24], [-300, -50], [-200, -120], [-40, -300], [0, -380], [60, -330], [90, -170], [100, 60], [70, 300], [45, 370], [-20, 250], [-100, 220], [-342, 155], [-470, 145]], y: 3.2, soft: 12 }, // prettier-ignore
    // the northern bay is so shallow that one can wade far out
    { poly: [[-850, -420], [-840, -90], [-620, -20], [-480, -40], [-300, -130], [-130, -290], [-60, -420], [-110, -560], [-330, -560], [-600, -520]], y: -1.4, soft: 120 }, // prettier-ignore
    { poly: SOUTH, y: 1.05, soft: 20 },
    { poly: NORTH, y: 1.05, soft: 34 },
    { x: VIEW.x, z: VIEW.z, r: 22, y: VIEW.y, soft: 80 },
    { x: LOW.x, z: LOW.z, r: 9, y: LOW.y, soft: 40 },
  ],
  clear: [
    WALL,
    DALUM,
    NORTH,
    SOUTH,
    { poly: strip(QUAY, 9), roads: true },
    ...LANES.map((L) => ({ poly: strip(L, 8.5), roads: true })),
    strip(BARS, 10),
    [[-420, 120], [-300, 120], [-290, 178], [-420, 178]],
    // so that one sees something from up there
    [[470, -660], [460, -620], [330, -500], [250, -560], [290, -690], [430, -690]],
    [[320, -255], [240, -190], [210, -270], [300, -285]],
  ],
  about:
    'Two mountains and between them a strip of sand so narrow that the village has a beach in front and another behind. On 26 December 2004 the sea came over it from both bays at once. People came back, and from all over the world others came to help them build it again. There are no cars.',
}; // prettier-ignore
