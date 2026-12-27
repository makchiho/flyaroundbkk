// node tools/test/pins.mjs : a pin of FAMOUS lies where the place built by hand stands, not where somebody remembered it. Needs js/th/list.js
import './shell.mjs';
import assert from 'node:assert/strict';
const root = new URL('../../', import.meta.url).href,
  { places } = await import(root + 'js/th/index.js'),
  { site } = await import(root + 'js/th/site.js'),
  { geo } = await import(root + 'js/land/frame.js'),
  { FAMOUS } = await import(root + 'js/play/hud/thailand.js');
const FAR = 300; // metres; an island is meant as a whole, and one may arrive at its pier
// the pins whose place goes by another name; the rest share an id, or the place says it with arrive.of
const OTHER = {
  ayutthaya: 'si-sanphet',
  'wat-mahathat': 'mahathat-ayutthaya',
  lopburi: 'sam-yot',
  kwai: 'kwai-bridge',
  'pathom-chedi': 'nakhon-pathom',
  sukhothai: 'sukhothai-mahathat',
  'doi-inthanon': 'inthanon-summit',
  'wat-phumin': 'phumin',
  'khao-phing-kan': 'ko-tapu',
  'ko-panyi': 'ko-panyee',
  'phuket-town': 'phuket-old-town',
};
for (const [pin, id] of Object.entries(OTHER))
  assert.ok(FAMOUS.some((f) => f[0] === pin) && places.some((p) => p.id === id), `${pin}: ${id}`);
let n = 0;
const wrong = [];
for (const [id, , , lon, lat, kind, size] of FAMOUS) {
  const own = places.filter((p) => p.id === (OTHER[id] ?? id) || p.arrive?.of === id);
  if (!own.length) continue;
  const [E, N] = geo(lon, lat);
  // where the place lies, or where one arrives in it: the middle of Pattaya is out in the bay
  const d = Math.min(
    ...own.flatMap((p) => {
      const s = site(p),
        at = [[s.E, s.N]];
      if (p.arrive) at.push(s.toCountry(p.arrive.x, p.arrive.z));
      return at.map(([e, m]) => Math.hypot(e - E, m - N));
    }),
  );
  if (!(d < (kind === 'i' ? Math.max(FAR, size) : FAR)))
    wrong.push(`${id} is ${Math.round(d)} m from ${own.map((p) => p.id).join(', ')}`);
  n++;
}
assert.deepEqual(wrong, []);
console.log(`pins ok, ${n} of ${FAMOUS.length} pins have a place of their own`);
