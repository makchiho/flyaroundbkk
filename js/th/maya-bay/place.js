// The whole of Ko Phi Phi Leh is drawn here: the survey from space has this island a hundred metres too far west and without its eastern third,
// so what it gives is taken down below the sea first; the beach and the flat wood behind it come up again.
export const EAST = [[10, -1345], [70, -1378], [125, -1345], [145, -1262], [286, -1138], [289, -1099], [244, -1013], [204, -970], [146, -984], [139, -968], [124, -819], [153, -788], [148, -760], [67, -610], [48, -559], [72, -466], [94, -418], [123, -440], [236, -455], [265, -494], [288, -484], [295, -523], [260, -569], [263, -598], [215, -606], [215, -716], [226, -793], [324, -912], [380, -836], [406, -614], [432, -538], [459, -550], [518, -491], [585, -388], [556, -337], [600, -213], [604, -63], [591, -37], [474, 52], [415, 193], [371, 256], [333, 384], [342, 426], [325, 478], [280, 517], [257, 469], [232, 452], [223, 410], [261, 384], [257, 328], [273, 308], [262, 284], [205, 262], [150, 236], [98, 214], [72, 182], [88, 120], [93, 88], [79, -34], [98, -92], [77, -117], [13, -104], [-24, -136], [-54, -285], [-139, -299], [-197, -329], [-234, -394], [-257, -318], [-230, -296], [-289, -268], [-338, -337], [-457, -318], [-467, -358], [-465, -392], [-420, -463], [-281, -611], [-190, -770], [-23, -1123], [27, -1056], [103, -1070], [117, -1107], [110, -1140], [12, -1196], [-3, -1242]]; // prettier-ignore
export const WEST = [[-128, 236], [-180, 144], [-178, 93], [-212, 34], [-274, 11], [-342, 12], [-392, 57], [-421, 62], [-460, 143], [-494, 271], [-440, 356], [-380, 460], [-296, 594], [-300, 635], [-252, 654], [-225, 648], [-201, 670], [-207, 719], [-180, 774], [-143, 790], [-105, 787], [-67, 702], [-83, 664], [-80, 600], [-32, 536], [-8, 486], [-26, 401], [-26, 363], [-14, 326], [-24, 303], [-56, 296], [-86, 262]]; // prettier-ignore
export const BEACH = [[-128, 236], [-108, 231], [-33, 200], [12, 170], [62, 112], [87, 82], [97, 90], [92, 122], [76, 178], [40, 212], [-10, 240], [-82, 266], [-118, 254]], // prettier-ignore
  FLOOR = [[-84, 262], [-20, 236], [40, 205], [78, 178], [100, 210], [205, 258], [264, 280], [262, 330], [255, 384], [222, 408], [176, 384], [171, 436], [60, 474], [12, 468], [-10, 480], [-28, 400], [-28, 363], [-16, 326], [-26, 303], [-58, 298]]; // prettier-ignore
const ALL = [[-640, -300], [-620, -470], [-480, -620], [-300, -860], [-160, -1180], [-140, -1420], [300, -1420], [330, -1080], [460, -900], [500, -620], [640, -420], [660, -20], [500, 260], [390, 520], [200, 700], [-60, 840], [-250, 840], [-380, 660], [-580, 300], [-560, -20], [-380, -90], [-380, -240]]; // prettier-ignore
export const place = {
  id: 'maya-bay',
  name: 'Maya Bay',
  local: 'อ่าวมาหยา เกาะพีพีเล',
  lon: 98.766,
  lat: 7.6785,
  calm: 420, // the cliffs keep the swell out (js/land/sea.js)
  arrive: { of: 'maya-bay', x: 0, z: 206, yaw: 330 }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 7000,
  look: [30, 14, 190, 210, 200, 7], // the beach between the cliffs, from the bay
  pads: [
    { poly: ALL, y: -5, soft: 10, cap: true },
    // pale sand under shallow water in the bay
    { poly: [[-135, 210], [-33, 185], [60, 90], [66, -30], [70, -100], [10, -95], [-60, -200], [-190, -160], [-170, 40], [-160, 140]], y: -1.9, soft: 60 },
    { poly: FLOOR, y: 3.2, soft: 9, soil: 1 },
    { poly: BEACH, y: 1.76, soft: 34, soil: 8, guests: 0.05, shallow: true },
  ], // prettier-ignore
  // broken limestone where the wood ends over the landing at the back
  ground: [{ poly: [[-16, 474], [12, 458], [60, 464], [166, 428], [172, 380], [182, 382], [196, 452], [60, 500], [-20, 500]], kind: 13 }],
  clear: [{ poly: ALL, grass: true }, BEACH], // ferns and creepers grow in the wood behind the beach
  about:
    'A bay almost closed by cliffs a hundred metres high and more, with one short beach. Too many people came; it was shut for more than three years so that corals and sharks could return. Now boats must go round to the back, people walk in over a boardwalk, and swimming is not allowed.',
}; // prettier-ignore
