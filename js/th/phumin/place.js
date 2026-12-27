export const place = {
  id: 'phumin',
  name: 'Wat Phumin',
  local: 'วัดภูมินทร์',
  lon: 100.771548,
  lat: 18.774569,
  yaw: 176.4, // the great stair looks north, to the square of the old town
  arrive: { x: -5.4, z: 29, yaw: 14, pitch: 0.06 }, // where a visitor stands first, and which way they look
  reach: 900,
  pads: [
    { poly: [[31.7, 43.5], [11.1, 45.6], [6, 64], [-28, 64], [-32.3, 44.4], [-34.8, -69.2], [-35.6, -101.7], [-6, -103.7], [30.3, -3.4]], y: 0, soft: 6 }, // prettier-ignore
    { x: 0, z: 0, r: 26, y: 0, soft: 4 },
  ],
  clear: [
    { poly: [[31, 43], [11.1, 45], [-32, 44], [-34.3, -69.2], [-35, -101], [-6.4, -103], [29.8, -3.4]], roads: true, parked: true }, // prettier-ignore
    {
      poly: [
        [33.2, 44.9],
        [11.2, 47.1],
        [-7.5, 46.7],
        [-33.8, 45.9],
        [-36.3, -69.2],
        [-37.1, -103.1],
        [-4.9, -105.3],
        [31.8, -3.7],
        [32.1, -0.1],
      ],
      parked: true,
    }, // the wall and 1.5 m beyond: no scooter stands in it. prettier-ignore
  ],
  replaces: ['วัดภูมินทร์', 'Wat Phumin', 'จิตรกรรมฝาผนังปู่ม่านย่าม่าน"กระซิบรักบันลือโลก"', 'กระซิบรักที่น่าน'],
  about:
    'A hall in the shape of a cross, built in 1596 and renewed in the 1860s. Two great nagas pass beneath it, heads to the north and tails to the south, as if they carried it. Four doors, and behind each the face of one of four images that sit back to back.',
};
