// The old street of Chiang Khan along the Mekong. The origin is the mouth of Soi 13 in Chai Khong Road; x runs along the street, the river lies towards -z.
// the promenade on the bank, from the open map
export const PROM = [[-545.7, 37.3], [-452.2, 27.7], [-361.9, 7.9], [-327.4, 1.1], [-309.7, -4.4], [-270.8, -13.7], [-237.1, -18.7], [-198.3, -22.6], [-148.3, -24.9], [-133.1, -24.9], [-52, -25.8], [74, -22.5], [175.3, -12.4], [282.8, -4], [323.8, -0.4], [386, 6.9], [421.2, 11.2], [451.8, 21.2]]; // prettier-ignore
// the bank: all that lies further out than so many metres from the promenade
const beyond = (d, far) => [...PROM.map(([x, z]) => [x, z - d]), [452, far], [-546, far]];
export const place = {
  id: 'chiang-khan',
  name: 'Chiang Khan',
  local: 'เชียงคาน',
  lon: 101.65592,
  lat: 17.89595,
  yaw: -23.4,
  arrive: { of: 'chiang-khan', x: 9, z: 1.2, yaw: 248 },
  reach: 1500,
  pads: [
    // cut out behind the wall and the slope of stone (bank() in index.js), which lie over it
    { poly: beyond(0.8, -230), y: -2.6, soft: 1.4, cap: true },
    { poly: beyond(5, -230), y: -5.4, soft: 3.4, cap: true },
    { poly: beyond(9.5, -230), y: -8.4, soft: 4, cap: true },
    { poly: beyond(34, -230), y: -11.8, soft: 20, cap: true },
    { poly: beyond(92, -230), y: -14, soft: 26, cap: true },
  ],
  ground: [
    { poly: beyond(24, -300), kind: 8 }, // the river lays its sand bare in the dry months
    { poly: beyond(4, -80), kind: 2 },
  ],
  clear: [{ poly: [[-300, 33], [-236, 20], [-147, 1.5], [-97, -4], [-49, -3], [0, 0], [69, 7], [122, 18], [169, 24], [277, 36], [306, 38], [306, 54], [277, 52], [169, 41], [122, 34], [69, 24], [0, 17], [-49, 14], [-97, 13], [-147, 19], [-236, 38], [-300, 50]], roads: true }, { poly: [...PROM.slice(4, 15), [306, 37], [277, 35], [169, 23.5], [122, 17], [69, 6], [0, -1], [-49, -3.5], [-97, -4.5], [-147, 1], [-236, 19.5], [-300, 32.5]], roads: true }, { poly: [...beyond(-3, -90)], roads: true }], // prettier-ignore
  about:
    'Two rows of teak houses, about a hundred years old, along one street by the Mekong. In the evening it belongs to those who walk; at dawn people kneel at its edge with sticky rice for the monks.',
};
