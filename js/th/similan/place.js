// Donald Duck Bay on Ko Similan, the eighth of the nine islands. Outlines of the bare rock, the beach, the steps and the huts: the open map.
export const NORTH = [[-55, -116], [-68, -138], [-98, -157], [-58, -156], [-4, -142], [51, -118], [84, -105], [114, -116], [136, -143], [93, -143], [65, -146], [-12, -180], [-82, -190], [-120, -200], [-187, -246], [-196, -271], [-243, -279], [-226, -246], [-249, -242], [-229, -223], [-192, -202], [-167, -168], [-146, -139], [-76, -122], [-72, -89], [-108, -78], [-76, -63], [-54, -65], [-48, -103], [-35, -103], [-22, -81], [-6, -83], [3, -88], [30, -82], [41, -90], [16, -114], [-3, -120], [-38, -128]]; // prettier-ignore
// the whole headland: between those bare slabs there is forest
export const HEAD = [[-22, -76], [30, -76], [62, -98], [84, -105], [114, -116], [136, -143], [93, -143], [65, -146], [-12, -180], [-82, -190], [-120, -200], [-187, -246], [-196, -271], [-243, -279], [-249, -242], [-192, -202], [-167, -168], [-146, -139], [-76, -122], [-72, -89], [-108, -78], [-76, -63], [-54, -65], [-46, -98]]; // prettier-ignore
export const EAST = [[148, -160], [162, -172], [186, -183], [196, -201], [237, -206], [274, -201], [264, -152], [273, -69], [248, -22], [244, -10], [220, 41], [280, 155], [329, 254], [382, 330], [343, 245], [297, 148], [258, 56], [254, -12], [290, -66], [280, -155], [284, -225], [244, -272], [206, -259], [184, -280], [156, -266], [124, -226], [124, -201]]; // prettier-ignore
export const WAY = [[37, 22], [46, 4], [58, -19], [64, -33], [66, -44], [62, -54], [52, -62], [41, -71], [30, -82], [21, -91], [12, -99]]; // prettier-ignore
export const SAIL = [-5, -111];
export const place = {
  id: 'similan',
  name: 'Ko Similan, Donald Duck Bay',
  local: 'เกาะสิมิลัน อ่าวเกือก',
  lon: 97.64809,
  lat: 8.66624,
  level: 0, // heights are metres above the sea
  reach: 5000,
  arrive: { of: 'similan', x: -8, z: 14, yaw: 340, see: [[9, 21, -103, 25], [9, 25, -103, 25]] }, // on the sand, looking up to the Sail Rock
  // the headland: the survey sees the sea on three sides of it and makes it a flat tongue
  pads: [
    // a hollow in the floor of the bay, deep enough to dive between what has rolled into it
    { poly: [[-128, -52], [-112, -57], [-94, -55], [-85, -46], [-85, -35], [-100, -29], [-126, -32]], y: -4.4, soft: 13 }, // prettier-ignore
    { poly: [[-120, -168], [-40, -146], [30, -132], [80, -124], [80, -120], [28, -122], [-44, -130]], y: 7, soft: 30, soil: 6 }, // prettier-ignore
    { x: 8, z: -106, r: 12, y: 15, soft: 40, soil: 6 },
    // no height, only leaves on the ground of the wood
    { poly: HEAD, y: 99, soft: 1, cap: true, soil: 1 },
    // the reef edge: beside the gardens the bed falls eight metres, in spurs with gullies of sand between them, and runs on into the deep water to the north-west
    { poly: [[-128, -80], [-139, -74], [-141, -66], [-127, -61], [-126, -59], [-142, -56], [-146, -49], [-140, -43], [-124, -40], [-123, -37.5], [-139, -35], [-143, -30], [-141, -22], [-131, -19], [-130, -16.5], [-144, -13], [-150, -5], [-145, 3], [-128, 5], [-127, 7.5], [-143, 11], [-147, 18], [-134, 24], [-134, 26.5], [-150, 29], [-156, 40], [-200, 58], [-300, 30], [-420, -40], [-560, -120], [-620, -260], [-520, -330], [-430, -230], [-300, -140], [-200, -100]], y: -11, soft: 6.5, cap: true },
    { x: 26, z: -92, r: 46, y: 99, soft: 1, cap: true, soil: 1 },
  ],
  clear: [{ poly: HEAD }, { poly: [[28, 24], [34, 0], [50, -24], [56, -50], [24, -76], [30, -90], [50, -74], [78, -52], [72, -30], [56, 4], [46, 26]] }],
  about:
    'Nine islands of granite two hours out from Khao Lak. At the end of the white bay a rock stands on the rocks like a sail; seen from the water it is a duck with a hat. From the middle of May to the middle of October everything is closed, and the turtles have the beach to themselves.',
}; // prettier-ignore
