// Pads: the survey knows these rocks only as low mounds, so the land under them goes down below the sea; the beaches rise again out of it.
const EAST = [[-36, 54], [14, 86], [36, 88], [52, 82], [66, 46], [84, 10], [84, -14], [108, -36], [110, -58], [102, -80], [78, -108], [40, -120], [30, -138], [-40, -137], [-54, -112], [-66, -78], [-68, -42], [-60, -22], [-54, 0], [-52, 34]]; // prettier-ignore
const WEST = [[-74, 26], [-88, 8], [-94, -20], [-158, -26], [-172, 4], [-170, 30], [-200, 48], [-206, 100], [-190, 124], [-146, 142], [-82, 136], [-58, 124], [-36, 104], [-38, 82], [-60, 56], [-78, 48]]; // prettier-ignore
export const place = {
  id: 'ko-tapu',
  name: 'Khao Phing Kan and Ko Tapu',
  local: 'เขาพิงกัน และเขาตาปู',
  lon: 98.5013,
  lat: 8.2746,
  arrive: { of: 'ao-phangnga', x: -71, z: 9, yaw: 348, see: [[-79.5, 3, -90.5, 6], [-79.5, 10, -90.5, 6], [-79.5, 17, -90.5, 6]] }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 6000,
  look: [-79.5, 9, -90.5, 70, 12, 3], // the nail, from the beach
  pads: [
    // no tower of the land's own among ours
    { x: -45, z: -20, r: 215, y: -6, soft: 40, cap: true },
    { poly: EAST, y: -4, soft: 6, cap: true },
    { poly: WEST, y: -4, soft: 6, cap: true },
    // sandbanks in shallow water before both beaches: without them the sand would end in a step
    { poly: [[-98, -14], [-72, -26], [-56, -36], [-38, -22], [-34, 24], [-30, 46], [-42, 62], [-58, 70], [-86, 60], [-96, 30], [-88, 14], [-102, 4]], y: -0.8, soft: 20, soil: 8 }, // prettier-ignore
    { poly: [[-198, 92], [-197, 52], [-182, 34], [-162, 24], [-142, 32], [-142, 84], [-164, 96]], y: -0.8, soft: 20, soil: 8 }, // prettier-ignore
    { poly: [[-90, -4], [-70, -9], [-58, -20], [-50, -6], [-47, 24], [-45, 36], [-54, 44], [-62, 52], [-84, 50], [-90, 26], [-84, 14], [-94, 6]], y: 1.9, soft: 22, soil: 8 }, // prettier-ignore
    // blown up against the foot of the eastern hill
    { poly: [[-51, 14], [-49, 23], [-48, 31], [-42, 31], [-42, 14]], y: 2.6, soft: 6, soil: 8 },
    { poly: [[-186, 80], [-184, 58], [-176, 46], [-162, 36], [-154, 40], [-154, 78], [-166, 84]], y: 1.7, soft: 22, soil: 8 },
  ],
  clear: [[[-215, -40], [-60, -140], [40, -150], [120, -60], [90, 80], [20, 100], [-140, 150], [-215, 120]]],
  about:
    'Two wooded limestone hills that lean against each other, and before them a rock twenty metres high that is thinner at the water than at its top. The tide eats at its foot; since 1998 no boat may go near it.',
}; // prettier-ignore
