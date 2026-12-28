// node tools/dev/andaman/hold.mjs [PLACE ...]: writes js/th/PLACE/hold.js, where trees find hold on the rocks and dripstone hangs, for desk and
// phone. --check: only says which files are out of date (their rocks or karst-field.js have changed since).
import fs from 'node:fs';
const js = new URL('../../../js/th/', import.meta.url),
  { Smith } = await import(new URL('kit/smith.js', js)),
  { KEEP, short, pack } = await import(new URL('karst-seek.js', js)),
  check = process.argv.includes('--check'),
  names = process.argv.slice(2).filter((n) => !n.startsWith('-')),
  all = ['ko-tapu', 'railay', 'maya-bay', 'ko-panyee', 'phi-phi', 'tiger-cave', 'cheow-lan', 'phra-wat-noi', 'morakot', 'phraya-nakhon'];
for (const id of names.length ? names : all) {
  const file = new URL(id + '/hold.js', js),
    m = await import(new URL(id + '/index.js', js)),
    out = {};
  const was = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  // the old answers must not answer
  if (was) fs.renameSync(file, new URL(id + '/hold.old', js));
  try {
    for (const small of [false, true]) {
      KEEP.clear();
      await new Smith(m.place, { small }).open(m.build);
      for (const [key, o] of KEEP) out[short(key)] = o.roofs ? [pack(o.roofs), pack(o.lips)] : pack(o);
    }
  } finally {
    if (was) fs.renameSync(new URL(id + '/hold.old', js), file);
  }
  const text = `// Made by tools/dev/andaman/hold.mjs: where trees find hold and dripstone hangs. See js/th/karst-seek.js\nexport default ${JSON.stringify(out, null, 1)};\n`;
  if (check) console.log(id, was === text ? 'up to date' : 'OUT OF DATE: run tools/dev/andaman/hold.mjs ' + id);
  else (fs.writeFileSync(file, text), console.log(id, Object.keys(out).length, 'rocks', (text.length / 1024).toFixed(0), 'kB'));
}
