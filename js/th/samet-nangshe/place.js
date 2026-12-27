/** the slope before the decks: open, or one would look into trees */
const VIEW = [[-2, -48], [40, -74], [128, -150], [150, 0], [128, 120], [40, 66], [-2, 44]]; // prettier-ignore
const CREST = [[-44, -44], [-21, -44], [-19, 0], [-21, 46], [-42, 46]]; // prettier-ignore
export const place = {
  id: 'samet-nangshe',
  name: 'Samet Nangshe Viewpoint',
  local: 'จุดชมวิวเสม็ดนางชี',
  lon: 98.4386,
  lat: 8.2393,
  arrive: { x: 8.1, z: 0.6, y: 2.2, yaw: 78 }, // where a visitor stands first, and which way they look: over Phang Nga bay, the sun rises on the right
  start: [[-21, 84, 1]],
  yaw: 0,
  level: 270, // heights are metres over this: the ridge is 276 m above the bay
  reach: 1500,
  look: [6, 4, 0, 60, 250, 14, 55],
  pads: [
    { poly: CREST, y: 5.6, soft: 7 }, // the tents
    {
      poly: [
        [-14, -29],
        [1, -29],
        [1, 15],
        [-14, 15],
      ],
      y: 1.9,
      soft: 5,
    }, // under the decks
    {
      poly: [
        [-34, 78],
        [-8, 78],
        [-8, 101],
        [-34, 101],
      ],
      y: 0.2,
      soft: 9,
      soil: 7,
    }, // where the track ends
  ],
  ground: [{ kind: 7, poly: [[-31.4, 46], [-28, 46], [-27.6, 0], [-28.4, -42], [-31, -42], [-30.6, 0]] }, { kind: 7, poly: [[-29, -4], [-20, -4.4], [-20, 0.4], [-29, 0.4]] }, { kind: 7, poly: [[-33, 44], [-29, 44], [-25, 79], [-30, 79]] }, { kind: 3, poly: [[-48, -50], [2, -50], [2, 50], [-48, 50]] }, { kind: 2, poly: VIEW }], // prettier-ignore
  clear: [{ poly: VIEW, grass: true }, [[-50, -52], [2, -52], [2, 50], [-50, 50]], [[-36, 44], [-6, 44], [-6, 104], [-36, 104]], [[-15, -30], [11, -30], [11, 16], [-15, 16]]], // prettier-ignore
  about:
    'People drive up here at four in the morning or sleep in a tent on the ridge, sit in the dark with a glass of coffee, and wait for the sun to come up over the rocks of Phang Nga bay.',
};
