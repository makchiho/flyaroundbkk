// node tools/test/again.mjs : a picture that cannot be unpacked for a moment (a telephone short of memory) is asked for again; the page a server
// sends for a file it lacks is not unpacked as a picture, and not asked for again.
import assert from 'node:assert/strict';
import { again, blob, grab } from '../../js/data.js';
let answers = [],
  asked = 0;
globalThis.fetch = async (url) => (
  asked++,
  { ok: answers[0] === 200, status: answers.shift(), blob: async () => 'picture ' + url }
);
let short = 2;
const unpack = async (b) => {
  if (short-- > 0) throw new Error('The source image could not be decoded');
  return b;
};
answers = [200, 200, 200];
assert.equal(await again(async () => unpack(await blob('a.webp'))), 'picture a.webp');
assert.equal(asked, 3);
asked = 0;
answers = [404, 200];
await assert.rejects(
  again(async () => unpack(await blob('b.webp'))),
  / 404$/,
);
assert.equal(asked, 1, 'what is not there is asked for once');
short = 9;
answers = [200, 200, 200, 200];
await assert.rejects(
  again(async () => unpack(await blob('c.webp'))),
  /decoded/,
);
// a question nobody answers is asked once more after eight seconds; one that has an answer, or fails, is not
const real = globalThis.setTimeout,
  waits = [];
globalThis.setTimeout = (f, ms) => (waits.push(ms), real(f, 5));
asked = 0;
globalThis.fetch = (url, how) =>
  asked++
    ? Promise.resolve({ ok: true, url })
    : new Promise((_, no) => how.signal.addEventListener('abort', () => no(new Error('aborted'))));
assert.equal((await grab('d.png')).url, 'd.png');
assert.equal(asked, 2, 'asked once more');
assert.deepEqual(waits, [8000]);
asked = 0;
globalThis.fetch = async () => (asked++, Promise.reject(new TypeError('no line')));
await assert.rejects(grab('e.png'), /no line/);
assert.equal(asked, 1, 'a line that is down is told at once');
globalThis.setTimeout = real;
console.log('again ok');
