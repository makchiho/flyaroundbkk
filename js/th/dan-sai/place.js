// Wat Phon Chai in Dan Sai. x is east, z south; gate, hall, stupa, museum and the lanes round the yard stand where the open map has them.
import { LANE } from '../dan-sai-feast/lane.js';
// the southern stretch, where the open map has only a track through the grass: trodden earth, three metres and a half wide
const SOUTH = LANE.slice(11);
const side = (w) => SOUTH.map(([x, z], i) => { const a = SOUTH[Math.max(0, i - 1)], b = SOUTH[Math.min(SOUTH.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [+(x - ((b[1] - a[1]) / l) * w).toFixed(1), +(z + ((b[0] - a[0]) / l) * w).toFixed(1)]; }); // prettier-ignore
const TRACK = [...side(1.8), ...side(-1.8).reverse()];
export const place = {
  id: 'dan-sai',
  name: 'Wat Phon Chai, Dan Sai',
  local: 'วัดโพนชัย ด่านซ้าย',
  lon: 101.1490774,
  lat: 17.2745174,
  yaw: 0,
  arrive: { of: 'dan-sai', x: -11.6, z: 0.6, yaw: 82 },
  reach: 3000,
  pads: [{ x: 0, z: 0, r: 2, y: 0.2, soft: 6 }, { poly: [[-17, -27], [50, -27], [50, 32], [-17, 32]], y: 0.2, soft: 9 }],
  clear: [{ poly: [[-19, -28], [50, -28], [50, 32], [-19, 32]] }, { poly: [[-34, -8], [-19, -8], [-19, 11], [-34, 11]], parked: true }, TRACK],
  ground: [{ poly: TRACK, kind: 7 }],
  about:
    'The home of the masked ghosts. In June or July, on a day the spirit medium of Dan Sai chooses, the young people of the town put on masks of rice baskets and palm leaf and clothes of rags, hang bells on their hips and dance through the streets. The rest of the year their masks hang in the museum of the temple, and in the yard somebody is always practising.',
}; // prettier-ignore
