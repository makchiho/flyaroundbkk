export const place = {
  id: 'inthanon-summit',
  name: 'The summit of Doi Inthanon',
  local: 'ยอดดอยอินทนนท์ และ เส้นทางศึกษาธรรมชาติอ่างกา',
  lon: 98.486567,
  lat: 18.588148,
  yaw: 0,
  arrive: { of: 'doi-inthanon', x: 78.5, z: -46, yaw: 13 }, // where a visitor stands first, and which way they look
  level: 2566.2, // the zero the game finds here by itself; a pool has to know it
  reach: 900,
  // the land of the game has the wood taken off its heights: a gentle back, not the 30 m down to the bog that a radar sees over the trees
  pads: [
    { x: 1, z: 4, r: 12, y: 0, soft: 7 },
    { x: -20, z: 9, r: 9, y: -0.6, soft: 7 },
    { x: -51.6, z: -27.2, r: 7, y: -1.2, soft: 7 },
    { x: 80, z: -52, r: 9, y: 1.8, soft: 9 },
    { x: -141, z: -90, r: 8, y: -3.3, soft: 9 }, // the bog
    { x: -139, z: -91.5, r: 1.8, y: -3.85, soft: 1.8, dry: true, pool: -3.22 }, // its open water, to the knee
  ],
  clear: [
    [[-11, -8], [12, -8], [14, 14], [-14, 20], [-28, 17], [-28, 0]], // prettier-ignore
    [[-59, -33], [-44, -33], [-44, -20], [-59, -20]], // prettier-ignore
    { poly: [[-86, -42], [-84, -58], [-92, -84], [-95, -104], [-120, -116], [-164, -109], [-188, -94], [-194, -76], [-184, -42], [-130, -46]], grass: true }, // prettier-ignore
    [[18, -10], [40, -16], [57, -35], [74, -46], [70, -58], [80, -64], [92, -58], [96, -46], [84, -40], [66, -28], [42, -7]], // prettier-ignore
  ],
  replaces: ['Doi Inthanon Summit', 'ยอดดอยอินทนนท์', 'Angkha Nature Trail', 'สูงสุดแดนสยาม อุทยานแห่งชาติดอยอินทนนท์'],
  about:
    'The highest ground in Thailand, 2565 metres. It is a wood, not a peak: old trees furred with moss and fern, a cold bog with a boardwalk round it, and a sign everybody wants to stand beside.',
};
