export const place = {
  id: 'lampang-luang',
  name: 'Wat Phra That Lampang Luang',
  local: 'วัดพระธาตุลำปางหลวง',
  lon: 99.388993,
  lat: 18.217348,
  arrive: { of: 'lampang-luang', x: 4.6, z: 68, yaw: 353, pitch: 0.06 }, // where a visitor stands first, and which way they look
  yaw: 271.8,
  level: 230.3, // the court; the village lies seven metres and a half lower
  reach: 2600,
  pads: [
    // the court on its hill, which the surveyed heights do not know: they are level here, so the place raises it itself (see level);
    // the bodhi tree outside the south wall, the slope under the naga stair, the open place at its foot
    { poly: [[-38, -57.5], [33.5, -54], [35.2, 43.4], [-46, 40]], y: 0, soft: 17 },
    { x: -58, z: 18, r: 6.5, y: -2.2, soft: 7 },
    { poly: [[-3.4, 43.6], [3.4, 43.6], [3.4, 49], [-3.4, 49]], y: -3.2, soft: 5 },
    { poly: [[-3.4, 49], [3.4, 49], [3.4, 54], [-3.4, 54]], y: -5.6, soft: 5 },
    { poly: [[-18, 57.5], [18, 57.5], [18, 70], [8, 72.5], [-18, 76.5]], y: -7.65, soft: 7 },
  ],
  clear: [
    { poly: [[-38.5, -58], [34, -54.6], [35.8, 45], [5, 44], [12, 57], [14, 70], [0, 72], [-1, 63], [-12, 62], [-5, 43], [-46.6, 40.8], [-42, -11]], roads: true },
    [[-22, 54], [20, 54], [20, 69], [-22, 74]],
    [[-72, 2], [-46, 2], [-46, 34], [-72, 34]],
    [[51, -122.6], [61, -122.4], [61, -117], [51, -117]], // the halt of the carriage in the village
  ],
  about:
    'A temple like a fort, on a low hill behind walls of brick. Its great hall, probably of 1476, has no side walls at all and is one of the oldest wooden buildings of the country.',
}; // prettier-ignore
