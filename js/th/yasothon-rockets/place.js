// The rocket feast of Yasothon, in the park of Phaya Thaen, the king of the sky who sends the rain. x is east, z south; 0 is the middle of the oval field
// of the open map, the rockets go up from its northern half, the procession goes round it on the park's own road.
// the hole for the mud, middle and size as MUD in index.js
const MUD = Array.from({ length: 14 }, (_, i) => [
  +(25 + 5.9 * Math.sin((i / 7) * Math.PI)).toFixed(1),
  +(57 + 3.8 * Math.cos((i / 7) * Math.PI)).toFixed(1),
]);
export const place = {
  id: 'yasothon-rockets',
  name: 'Bun Bang Fai, the rockets of Yasothon',
  local: 'งานบุญบั้งไฟ ยโสธร',
  lon: 104.151825,
  lat: 15.782788,
  yaw: 0,
  arrive: { x: 5, z: 57, yaw: 353, pitch: 0.16 },
  reach: 2500,
  pads: [{ poly: MUD, y: -0.42, soft: 1.1 }],
  // mown from road to road; the road itself keeps what stands beside it
  clear: [{ poly: [[-86, -109], [82, -127], [86, -112], [105, -26], [119, 24], [103, 36], [31, 92], [1, 112], [-10, 99], [-30, 97], [-42, 104], [-70, 88], [-82, 80]] }], // prettier-ignore
  street: 'phayathaen', // stands while the park's road is closed to traffic (js/traffic/closed.js), on the days of day.js
  about:
    'Before the rice is planted, the villages round Yasothon remind the sky that it owes them rain. They fill long tubes with black powder, tie them to a tail of bamboo, and send them up to Phaya Thaen. The rocket that climbs highest wins. Whoever built one that stays on its ramp goes into the mud, and laughs loudest.',
};
