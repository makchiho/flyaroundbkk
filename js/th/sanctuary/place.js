export const place = {
  id: 'sanctuary',
  name: 'Sanctuary of Truth',
  local: 'ปราสาทสัจธรรม',
  lon: 100.88913,
  lat: 12.97277,
  yaw: 310,
  arrive: { of: 'sanctuary', x: -45, z: 130, y: 11.8, yaw: 19, pitch: 0.2 }, // where a visitor stands first, and which way they look
  reach: 2500,
  level: 6, // the court lies about six metres above the sea
  pads: [
    // the wooded head of land: the survey took the crowns for the ground
    { poly: [[8,-72],[32,-106],[60,-106],[86,-54],[80,-30],[84,-4],[64,-14],[56,-44],[24,-54]], y: 0.6, soft: 12, cap: true },
    { x: -45, z: 146, r: 24, y: 11, soft: 62 }, // the hill the deck stands on: the survey smoothed it away with the town behind
    // the court and the banks of the lagoon
    { poly: [[-128,16],[-60,-22],[-20,-46],[20,-46],[62,-26],[62,20],[36,46],[32,76],[4,98],[-48,105],[-108,105],[-122,80]], y: 0, soft: 17 },
    { poly: [[-113,60.8],[-47,59.8],[-27,65],[-20.5,71],[-18.2,76.5],[-21,79.2],[-34,79.2],[-49.5,76],[-59.5,89.2],[-79,89.2],[-87.6,82.4],[-96,69.8],[-109.5,66.6]], y: -3.2, soft: 2.6, dry: true, pool: -0.7 },
    { x: -45, z: 127, w: 21, d: 17, y: 11.3, soft: 5 }, // the deck from which one sees it first
    { x: 0, z: 0, r: 30, y: 0, soft: 6 },
  ],
  clear: [
    [[14, -76], [60, -60], [96, -34], [96, 22], [56, 30], [56, -26], [16, -46]], // no signs of a country road on the way round the point
    [[-60, -24], [-16, -46], [16, -46], [60, -26], [60, 22], [34, 46], [28, 78], [2, 98], [-28, 108], [-28, 142], [-62, 142], [-64, 108], [-108, 104], [-124, 80], [-128, 16]],
  ],
  about:
    'A temple all of wood on a point of land by the sea, put together without nails of iron. The carvers have been at work since 1981 and are not done yet.',
}; // prettier-ignore
