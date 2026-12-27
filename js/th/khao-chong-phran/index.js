// The ridge itself is made by the pads of place.js, the bats by js/th/animals; here is only what one hears and reads.
import { place } from './place.js';
export { place };
export function build(P) {
  P.sound('birds', -80, 20, -90, { r: 120 });
  P.point({ id: 'bats', name: 'The bats at dusk', local: 'ค้างคาวร้อยล้าน', x: 60, y: 1, z: 80, r: 12, kind: 'view', about: 'Come a little before six in the evening and look up to the ridge.' }); // prettier-ignore
}
