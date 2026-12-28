// Writes js/th/thi-lo-su/place.js anew from steps.js: run it when a step, a brook or the trail moves, then prettier.
import { writeFileSync } from 'node:fs';
import { pads, clear } from '../../../js/th/thi-lo-su/steps.js';
const J = JSON.stringify,
  rows = (L) => L.map((p) => '    ' + J(p).replace(/"/g, '') + ',').join('\n');
writeFileSync(
  new URL('../../../js/th/thi-lo-su/place.js', import.meta.url),
  `export const place = {
  id: 'thi-lo-su',
  name: 'Thi Lo Su',
  local: 'น้ำตกทีลอซู',
  lon: 98.753,
  lat: 15.927,
  yaw: 270, // the wall looks east, into the morning sun
  level: 590, // metres above the sea of the pool at its foot
  arrive: { of: 'thi-lo-su', x: 52.2, z: 78.4, y: 2.65, yaw: -32, pitch: 0.2 }, // on the platform, before all three groups
  reach: 1500,
  whole: true, // after a jump nobody sees it before it stands on the fine land
  // worked out by pads() and clear() of steps.js: when something moves there, node tools/dev/sukhothai/thi-lo-su-place.mjs
  // prettier-ignore
  pads: [
${rows(pads())}
  ],
  // prettier-ignore
  clear: [
${rows(clear())}
  ],
  about:
    'A whole brook falls over the edge of the forest here, in three groups side by side: a stair of terraces, a sheer wall and a row of thin streams. Most say it is the largest waterfall in Thailand. In Karen its name means black waterfall.',
};
`,
);
