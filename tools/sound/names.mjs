// Writes js/sound/names.md, the list of what can be played, from the bank itself.   node tools/sound/names.mjs
import fs from 'node:fs';
import { BANK } from '../../js/sound/bank/index.js';
import { KINDS, surfaces } from '../../js/sound/engine.js';
import { list } from '../../js/play/radio/list.js';
const out = [
  '# What can be played',
  '',
  'Names for `sound.play(name, …)` and `sound.loop(name, …)` of js/mod/sound.js. Written by `node tools/sound/names.mjs`, do not edit.',
  '`n`: so many different ones, chosen by chance (or `k`). `goes on`: made for `loop`; `play` cuts out a piece (`last` seconds).',
  'The loudness is in LUFS at so many metres; beyond the last number it is not heard at all.',
  '',
];
let part = '';
for (const [k, s] of Object.entries(BANK)) {
  const p = k.split('.')[0];
  if (p !== part) out.push('', `## ${(part = p)}`);
  out.push(`- \`${k}\` ${s.loop ? 'goes on' : `n ${s.n}`}, ${s.level} at ${s.ref ?? 3} m, to ${s.reach ?? 200} m`);
}
out.push(
  '',
  '## engines',
  '',
  `\`sound.engine(kind)\`: ${Object.keys(KINDS).join(', ')}`,
  '',
  `surfaces: ${(Array.isArray(surfaces) ? surfaces : Object.keys(surfaces)).join(', ')}`,
);
out.push('', '## radio', '', ...list.map((s, i) => `${i}. ${s.th} (${s.name}), ${s.at.toFixed(1)}: ${s.kind}`), '');
fs.writeFileSync(new URL('../../js/sound/names.md', import.meta.url), out.join('\n'));
