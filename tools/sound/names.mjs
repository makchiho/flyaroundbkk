// Writes js/sound/names.md, the list of what can be played, from the bank itself.   node tools/sound/names.mjs
import fs from 'node:fs';
import { KINDS as PLACES } from '../../js/sound/standing.js';
import { BANK } from '../../js/sound/bank/index.js';
import { KINDS, surfaces } from '../../js/sound/engine.js';
import { MOODS, tunes } from '../../js/play/radio/score.js';
import { list } from '../../js/play/radio/list.js';
const out = [
  '# What can be played',
  '',
  'Names for `sound.play(name, …)` and `sound.loop(name, …)` of js/mod/sound.js. Written by `node tools/sound/names.mjs`, do not edit.',
  '`n`: so many different ones, chosen by chance (or `k`). `goes on`: made for `loop`; `play` cuts out a piece (`last` seconds).',
  'The loudness is in LUFS at so many metres; beyond the last number it is not heard at all.',
  '',
];
out.push(
  '## for the famous places',
  '',
  '`P.sound(kind, x, y, z, { r, gain, every })` of js/th/kit/place.js knows these kinds. Each is several sounds that come and go with the hour',
  '(js/sound/standing.js). `r`: clearly heard within so many metres, gone at two and a half times as many. `every`: seconds between two strokes or',
  'calls, on the common clock; leave it out for what suits the kind. Any name of the lists below may be a kind as well.',
  'Say `canal` for still water, `stream`, `fountain` or `waterfall` for water that runs; plain `water` is a stream, from r = 65 on a waterfall.',
  '',
  ...Object.entries(PLACES).map(
    ([k, f]) =>
      `- \`${k}\`: ${f(40)
        .map((q) => q.name + (q.every ? ` every ${q.every} s` : ''))
        .join(', ')}`,
  ),
  '',
);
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
out.push(
  '',
  '## stories',
  '',
  "`sound.cue(mood, 'music')`: plays on until the next mood, `none`, or the end of the mission; silent while the radio is on.",
  '',
  Object.keys(MOODS).join(', '),
  '',
  '`sound.cue(tune, { bpm, beats, rounds })`, the numbers of a step to be pressed in time: ' + tunes.join(', '),
);
out.push(
  '',
  '## radio',
  '',
  ...list.map(
    (s) =>
      `- \`${s.id}\` ${s.th} (${s.name}), ${s.at.toFixed(1)}: ${s.kind}${s.gift ? '. A gift of a story: on the dial once `sound.radio.given(ids)` has its id' : ''}`,
  ),
  '',
);
fs.writeFileSync(new URL('../../js/sound/names.md', import.meta.url), out.join('\n'));
