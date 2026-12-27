// A slope of cabbages on Phu Thap Boek, below the road: a yard of trodden earth where they are loaded, the rows, the valley behind them.
// The mountain is known for its cabbages; this field and its hut are made up, on open ground of the map.
export const [ALONG, DOWN] = [[0.866, -0.5], [0.5, 0.866]]; // prettier-ignore
/** u metres along the rows, v metres down the slope -> x, z */
export const spot = (u, v) => [u * ALONG[0] + v * DOWN[0], u * ALONG[1] + v * DOWN[1]];
const field = [spot(-40, 16), spot(40, 16), spot(40, 84), spot(-40, 84)];
export const place = {
  id: 'cabbage-hill',
  name: 'The cabbage hill',
  local: 'ไร่กะหล่ำภูทับเบิก',
  lon: 101.096408,
  lat: 16.889552,
  yaw: 0,
  arrive: { x: 1, z: 5.6, y: 0.02, yaw: 158 }, // where a visitor stands first, and which way they look
  reach: 1200,
  level: 1598.1, // the yard is a terrace as high as the road, which runs along a bank here
  pads: [{ poly: [spot(-13, -7), spot(13, -7), spot(13, 7), spot(-13, 7)], y: 0, soft: 9, soil: 6 }],
  clear: [field, [spot(-18, -8), spot(18, -8), spot(18, 17), spot(-18, 17)]],
  ground: [{ poly: field, kind: 7 }],
  about: 'Cabbages like it cold. At 1,600 metres they have the fog to themselves until about eight.',
};
