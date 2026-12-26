const D = new URL('../../../js/play/missions/', import.meta.url).pathname;
import { readdirSync } from 'node:fs';
for (const d of ['story', 'side'])
  for (const f of readdirSync(D + d))
    for (const m of (await import(D + d + '/' + f)).default)
      console.log(
        m.id,
        '|',
        (m.items ?? []).join(),
        '|',
        m.name[1],
        '|',
        m.about[0],
        '|',
        m.about[1],
        '|after',
        (m.after ?? []).join(),
        m.need ? JSON.stringify(m.need) : '',
        m.then ?? '',
        '| who',
        m.who,
        '| gives',
        Object.entries(m.gives ?? {})
          .filter((e) => e[0] !== 'baht')
          .map((e) => e.join(':'))
          .join(' '),
      );
