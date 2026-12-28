// node tools/test/clear.mjs: the drawn way keeps off the kerb in the middle of a wide street, and stays where it is everywhere else
import assert from 'node:assert/strict';
import { clear, OUT, ROOM } from '../../js/play/hud/clear.js';
// a street to the east, its middle at N = 0, the median from -m to m, asphalt as far as w
const street = (m, w) => (E, N) => (Math.abs(N) < m || Math.abs(N) > w ? 'concrete' : 'asphalt');
assert.equal(clear(street(0, 7), 0, 3.2, 0, 1), 0, 'no median');
assert.equal(clear(street(1, 9), 0, 3.2, 0, 1), 0, 'a narrow one');
for (const m of [1.8, 2.5, 3.1, 4]) {
  const d = clear(street(m, 11), 0, 3.2, 0, 1);
  assert(d > 0 && 3.2 + d - ROOM >= m && 3.2 + d - ROOM < m + 0.5, m + ' m: ' + d);
}
assert.equal(
  clear(() => 'concrete', 0, 3.2, 0, 1),
  0,
  'a bridge of concrete',
);
assert.equal(clear(street(4, 5), 0, 3.2, 0, 1), 0, 'too narrow beside it');
// a mountain road of three metres to either side, where the map thinks of a wide one
for (const w of [2.6, 3, 3.5, 4.2]) {
  const at = 3.4 + clear(street(0, w), 0, 3.4, 0, 1);
  assert(at + OUT <= w && at > 0.8, w + ' m: ' + at);
}
assert.equal(clear(street(0, 4.6), 0, 3.4, 0, 1), 0, 'wide enough');
console.log('clear ok');
