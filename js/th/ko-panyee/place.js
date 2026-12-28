// The whole village stands over water: the land the survey thinks is there goes down to the bed of the sea.
export const ROCK = [[-133, -122], [-130, -207], [-116, -216], [-79, -195], [-32, -266], [15, -341], [54, -419], [76, -427], [94, -404], [97, -387], [121, -347], [122, -334], [92, -316], [60, -290], [30, -256], [12, -232], [-8, -172], [-32, -130], [-60, -112], [-92, -110]]; // prettier-ignore
export const place = {
  id: 'ko-panyee',
  name: 'Ko Panyee',
  local: 'เกาะปันหยี',
  lon: 98.503,
  lat: 8.3355,
  arrive: { of: 'ko-panyi', x: -98, z: 15.5, y: 0.7, yaw: 34, see: [[-39.5, 19, -84.2, 8], [-39.5, 24, -84.2, 8], [-24, 60, -160, 90]] }, // where a visitor stands first: on the floating pitch, village, mosque and rock before them
  level: 0, // heights are metres above the sea
  reach: 6000,
  pads: [
    { poly: [[-150, -120], [-145, -225], [-60, -240], [40, -440], [90, -445], [140, -350], [125, -220], [130, -30], [200, 20], [205, 235], [130, 290], [90, 385], [40, 385], [-25, 240], [-60, 90], [-90, 40], [-150, 0]], y: -2.6, soft: 25, cap: true }, // prettier-ignore
  ],
  clear: [{ poly: [[-170, 60], [-170, -240], [40, -450], [150, -450], [180, -110], [250, -10], [260, 220], [100, 390], [30, 390], [-60, 100]], roads: true }], // prettier-ignore
  about:
    'Sixteen hundred people live here on piles, in the shelter of one rock. Fishermen from the south founded the village in the 1880s; the only firm ground carries the well and the graves. As there was no room to play, boys nailed a football pitch together from old rafts in 1986.',
}; // prettier-ignore
