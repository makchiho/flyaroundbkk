export const place = {
  id: 'hariphunchai',
  name: 'Wat Phra That Hariphunchai',
  local: 'วัดพระธาตุหริภุญชัย',
  lon: 99.007778,
  lat: 18.577335,
  yaw: 286.7, // the front looks to the river Kuang
  arrive: { x: 3.4, z: 107, yaw: 4 }, // beside the lane from the river, before the lions: the chedi shows over the gate
  reach: 2400,
  pads: [
    { poly: [[-38, -67], [51.5, -67], [51.5, 28], [49, 30], [49, 84], [-42.5, 84], [-42, 36]], y: 0, soft: 6 },
    { poly: [[-10, 84], [4, 84], [4, 104], [-9, 104]], y: 0, soft: 6 },
  ],
  clear: [
    [[-38, -67], [51.5, -67], [51.5, 28], [49, 30], [49, 85], [-42.5, 85], [-42, 36]],
    [[-12, 84], [6, 84], [6, 112], [-10, 112]],
    { poly: [[-38, -67], [51.5, -67], [51.5, 28], [49, 30], [49, 84], [-42.5, 84], [-42, 36]], parked: true },
    { poly: [[-14, 84], [9, 84], [9, 106], [-13, 106]], parked: true }, // nobody parks before the lions
  ],
  replaces: ['Wat Phra That Hariphunchai'],
  about:
    'The great relic of Lamphun, begun more than nine hundred years ago, when the town was called Hariphunchai. A golden chedi 46 metres high, a hall on red columns, and a gong so large that one feels it rather than hears it.',
}; // prettier-ignore
