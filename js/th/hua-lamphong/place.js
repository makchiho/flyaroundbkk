// The old railway station of Bangkok. The zero is the middle of the glass front, at the level of the forecourt.
export const place = {
  id: 'hua-lamphong',
  name: 'Bangkok Station (Hua Lamphong)',
  local: 'สถานีกรุงเทพ (หัวลำโพง)',
  lon: 100.516714,
  lat: 13.7387,
  yaw: 8.5,
  arrive: { x: 34, z: 43, yaw: 322 }, // where a visitor stands first, and which way they look
  reach: 1500,
  pads: [{ poly: [[-51, -152], [38, -152], [38, 15.5], [-51, 15.5]], y: 0, soft: 5 }, { x: 0, z: 0, r: 10, y: 0, soft: 4 }],
  clear: [[[-46, -151], [26, -151], [26, -60], [38, -26], [38, 14], [-51, 14], [-51, -4], [-46, -60]]],
  replaces: ['Hua Lamphong Station'],
  about:
    'Opened in 1916 with a vault of steel and glass over its platforms. For a century nearly every long journey in the country began here; the long-distance trains left for a new station in 2023.',
}; // prettier-ignore
