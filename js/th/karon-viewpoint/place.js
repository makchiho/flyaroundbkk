export const UPPER = 13.6; // radius of the round terrace under the pavilion
export const STEP = -1.6; // the lower terrace round it, metres under that; the upper one is a drum of concrete that stands on it
// the edge of the lower terrace, from the steps in the south round by the west and the north to the car park
export const EDGE = [[-13, 24], [-24, 17], [-28, 4], [-25, -11], [-14, -20], [2, -22], [14, -17]]; // prettier-ignore
/** what has to be open so that one sees the bays: from the terrace down over the hillside */
export const VIEW = [[22, -14], [44, -70], [96, -330], [-40, -430], [-270, -340], [-215, -140], [-96, -10], [-44, 20], [-26, 27], [-20, 0]]; // prettier-ignore
export const place = {
  id: 'karon-viewpoint',
  name: 'Karon Viewpoint: three bays',
  local: 'จุดชมวิวกะรน (สามหาด)',
  lon: 98.302185,
  lat: 7.7972482,
  arrive: { x: -10, z: -16.5, y: -1.5, yaw: 350 }, // where a visitor stands first, and which way they look
  yaw: 0,
  reach: 1200,
  pads: [{ poly: [...EDGE, [22, 2], [18, 26], [-4, 28]], y: STEP, soft: 7 }],
  clear: [{ poly: VIEW, grass: true }, [[-30, -24], [34, -24], [34, 10], [18, 24], [-30, 28]]], // prettier-ignore
  // shrubland: thick undergrowth, and none of the forest's trees
  ground: [{ kind: 2, poly: VIEW }],
  about:
    'Three bays behind one another: Kata Noi close below, then Kata with the little island of Pu before it, then the long sands of Karon. The road from Kata to Rawai climbs to this hill, and for two generations everybody who came over it has stopped here, eaten a slice of mango and taken the same photograph.',
};
