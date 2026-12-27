export const place = {
  id: 'amphawa',
  name: 'Amphawa Evening Market',
  local: 'ตลาดน้ำยามเย็นอัมพวา',
  lon: 99.954975,
  lat: 13.425059,
  yaw: 19.5, // z runs down the canal, towards the Mae Klong
  arrive: { of: 'amphawa', x: 1, z: 0.1, y: 2.95, yaw: 180 }, // where a visitor stands first, and which way they look
  reach: 1000,
  level: 2.4, // the boards of the banks
  pads: [
    { poly: [[-26, -88], [30, -88], [30, 60], [26, 134], [-28, 134]], y: 0, soft: 12, cap: true },
    { x: 0, z: 0, r: 20, y: 0, soft: 4 },
    { poly: [[-4.9, -90], [11, -90], [11, -38], [3.6, 84], [9.4, 134], [-10.6, 134], [-8.5, 80], [-4.9, -50]], y: -2.6, soft: 1.6, dry: true, pool: -0.7 },
  ],
  clear: [
    { poly: [[-20, -86], [-4, -86], [-4, -50], [-7, 80], [-7, 100], [-22, 100]], roads: true },
    { poly: [[10, -86], [25, -86], [25, 0], [18, 60], [17, 100], [3, 100], [3, 84], [10, -38]], roads: true },
    [[-24, 100], [-6, 100], [-6, 134], [-24, 134]],
    [[4, 100], [24, 100], [24, 134], [4, 134]],
  ],
  about:
    'Two rows of old wooden houses face each other across a canal. At the weekend the kitchens come by boat in the afternoon, and after dark one goes down the river to the trees where the fireflies are.',
}; // prettier-ignore
