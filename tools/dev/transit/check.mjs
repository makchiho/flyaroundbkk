// every kind that is named exists; the shaders hold no 'undefined'
import { readFileSync, readdirSync } from 'node:fs';
const D = new URL('../../../js/th/transit/', import.meta.url).pathname;
const { K } = await import(D + 'kinds.js');
for (const f of readdirSync(D).filter((f) => f.endsWith('.js')))
  for (const m of readFileSync(D + f, 'utf8').matchAll(/\bK\.(\w+)/g)) if (!(m[1] in K)) console.log(f, 'unknown kind', m[1]);
