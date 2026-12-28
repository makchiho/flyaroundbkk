// node tools/test/child.mjs: what the faces of the children near the player are told arrives as it was sent, through numbers of 32 bits, and leaves the light alone.
import assert from 'node:assert/strict';
import { decoded, faceCode, headCode } from '../../js/traffic/child.js';
const f = Math.fround,
  near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} for ${b}`);
for (let i = 0; i < 4000; i++) {
  const r = (a, b) => a + (b - a) * ((Math.sin(i * 12.9898 + a * 7 + b * 3) * 43758.5453) % 1) ** 2,
    [l, d, x, y, shut, open, li] = [r(-1.3, 1.3), r(-0.7, 0.7), r(-0.4, 0.4), r(-0.4, 0.4), r(0, 1), r(0, 1), r(0, 1)],
    q = decoded(f(4 + headCode(l, d)), f(faceCode(x, y, shut, open) + Math.min(li, 0.96)));
  near(q.head[0], l, 0.003, 'to the left');
  near(q.head[1], d, 0.004, 'down');
  near(q.eyes[0], x, 0.016, 'eyes');
  near(q.eyes[1], y, 0.031, 'eyes down');
  near(q.shut, shut, 0.034, 'lids');
  near(q.open, open, 0.034, 'mouth');
  near(q.light, Math.min(li, 0.96), 0.017, 'light');
}
const wild = decoded(4 + headCode(9, -9), faceCode(9, -9, 7, -3));
assert.deepEqual([wild.shut, wild.open], [1, 0]);
near(wild.head[0], 1.4, 0.001, 'clamped');
console.log('child ok');
