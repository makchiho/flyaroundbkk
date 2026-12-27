// The shelter over kilns 42 and 123 of the potters of Sangkhalok, at Ban Ko Noi on the bank of the Yom, north of Si Satchanalai
export const place = {
  id: 'sangkhalok',
  name: 'Kilns of Sangkhalok, Ban Ko Noi',
  local: 'เตาสังคโลก บ้านเกาะน้อย',
  lon: 99.75537,
  lat: 17.47629,
  yaw: 356.5, // along the walls of the shelter
  arrive: { of: 'sangkhalok', x: -52, z: 3, yaw: 92 },
  reach: 1400,
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 46, y: 0, soft: 14 },
    // mounds of older kilns that nobody has opened
    { x: -58, z: 33, r: 3, y: 1.7, soft: 6 }, { x: -30, z: 46, r: 2.5, y: 1.3, soft: 5 }, { x: 26, z: 47, r: 4, y: 2, soft: 7 }, { x: 58, z: 26, r: 3, y: 1.5, soft: 6 },
    { x: -20, z: -40, r: 4, y: 1.8, soft: 7 }, { x: 22, z: -46, r: 3, y: 1.5, soft: 6 }, { x: 56, z: -26, r: 4, y: 1.9, soft: 7 }, { x: -64, z: -26, r: 3, y: 1.4, soft: 6 },
  ],
  // prettier-ignore
  clear: [{ poly: [[-58, -14], [36, -17], [36, 32], [-46, 32], [-58, 16]], parked: true }, [[-164, 0], [-34, 0], [-34, 6], [-164, 6]], { poly: [[62, -3], [76, -5], [150, -24], [150, 30], [76, 12], [62, 8]], parked: true, grass: true }],
  // prettier-ignore
  ground: [
    { kind: 6, poly: [[-36, -2], [-31, -2], [-31, 9], [-36, 9]] },
    // grass up to the edge of the bank and over it, then the mud that the river leaves bare in the dry months
    { kind: 3, poly: [[58, -9], [70, -16], [80, -34], [93, -62], [97, -30], [99, -12], [98.5, 4], [100, 18], [96, 34], [90, 60], [80, 38], [72, 18], [58, 11]] },
    { kind: 7, poly: [[93, -62], [97, -30], [99, -12], [98.5, 4], [100, 18], [96, 34], [90, 60], [112, 60], [114, 0], [112, -62]] },
  ],
  about:
    'Under one roof on the bank of the Yom lie the kilns in which the dishes of Sangkhalok were fired: kiln upon kiln, for as soon as one fell in the next was built on it. From here plates with a fish in the middle went by ship as far as Java and Japan.',
};
