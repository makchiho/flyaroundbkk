export const place = {
  id: 'floating-market',
  name: 'Damnoen Saduak Floating Market',
  local: 'ตลาดน้ำดำเนินสะดวก',
  lon: 99.95941,
  lat: 13.519457,
  yaw: -10.8,
  arrive: { of: 'damnoen', x: -0.5, z: -18, y: 2.7, yaw: 180 }, // where a visitor stands first, and which way they look
  reach: 1000,
  level: 2.8, // the boards of the banks; the origin itself lies in the bed of the canal, whose water stands 2.1 m above the sea
  pads: [
    { poly: [[-62, -62], [44, -62], [48, 70], [66, 84], [68, 106], [16, 116], [16, 176], [-30, 176], [-30, 126], [-80, 134], [-84, 104], [-62, 96]], y: 0, soft: 12 },
    { x: 0, z: 0, r: 20, y: 0, soft: 4 },
    { poly: [[-6.3, -72], [5.3, -72], [5.3, 98], [-6.3, 100]], y: -2.6, soft: 2.2, dry: true, pool: -0.7 },
    { poly: [[-78, 113], [-6, 100], [5, 98], [64, 88], [65.6, 97.6], [5.5, 108.4], [6, 174], [-6, 174], [-6.5, 110.4], [-76.2, 122.8]], y: -2.6, soft: 2.2, dry: true, pool: -0.7 },
    { poly: [[-5.6, -80], [3.6, -80], [2.4, -120], [0.4, -176], [-3.6, -208], [-12, -208], [-8.6, -176], [-6.6, -120]], y: -2.2, soft: 3 }, // the canal goes on behind the road, with the water of the map
    { poly: [[-34, -76.5], [40, -83], [40, -74.5], [-34, -69]], y: 0.1, soft: 3, dry: true }, // the road on its dam over the canal
  ],
  clear: [
    [[-36, -60], [42, -65], [42, 50], [48, 68], [34, 90], [66, 84], [68, 100], [14, 112], [14, 176], [-28, 176], [-28, 124], [-80, 130], [-82, 108], [-52, 100], [-52, 62], [-36, 34]],
    [[-34, -58], [44, -58], [44, -128], [-34, -128]], // the sheds that would close the view along the canal
  ],
  about:
    'Canals between wooden houses, boats full of fruit and small kitchens afloat. The canal of the same name was dug in the 1860s to join the Mae Klong with the Tha Chin river.',
}; // prettier-ignore
