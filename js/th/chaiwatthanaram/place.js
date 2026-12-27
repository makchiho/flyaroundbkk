export const place = {
  id: 'chaiwatthanaram',
  name: 'Wat Chaiwatthanaram',
  local: 'วัดไชยวัฒนาราม',
  lon: 100.541846,
  lat: 14.342954,
  arrive: { of: 'chaiwatthanaram', x: -14, z: 66, yaw: 12 }, // where a visitor stands first, and which way they look
  yaw: 249.5,
  reach: 2600,
  level: 3.35, // the zero the land gave it (tools/dev/sukhothai/zero.mjs), said so that it stays there
  pads: [
    { poly: [[-72, -108], [83, -108], [83, 119], [-72, 119]], y: 0, soft: 7 },
    { x: 0, z: 0, r: 60, y: 0, soft: 10 },
  ],
  clear: [
    [[-73, -110], [82, -110], [82, 123], [-73, 123]],
    // the bank before the quay: grass and reeds stay at its ends; before the towers it is kept short, so that one sees them from a boat
    [[-46, 123], [46, 123], [46, 138], [-46, 138]],
    { poly: [[-73, 123], [-46, 123], [-46, 138], [-73, 138]], grass: true },
    { poly: [[46, 123], [82, 123], [82, 138], [46, 138]], grass: true },
    { poly: [[-53, -55], [82, -55], [82, 121], [-53, 121]], roads: true },
    { poly: [[-34, 214], [-12, 214], [-12, 224], [-32, 224]], grass: true },
    { poly: [[16, 214], [30, 214], [28, 224], [16, 224]], grass: true },
    [[-12, 214], [16, 214], [16, 224], [28, 224], [22, 264], [-24, 264], [-32, 224], [-12, 224]], // the landing on the other bank, from where one sees it all
  ],
  replaces: [],
  about:
    'A royal monastery of 1630 on the west bank of the Chao Phraya, left when the old capital fell in 1767. A tall prang stands in the middle of four small ones, and eight tapering towers joined by a gallery stand round them.',
}; // prettier-ignore
