// Works out the rock of the coasts beforehand, for the far and the near level: node tools/karst.mjs [--check] [folder, else th/karst]
// Every piece of karst() and rocks() in js/th/karst.js becomes a file (js/th/karst-tiles.js); the page fetches them instead of making them. Run it
// after every change of the code of the rocks or of a place that has some. --check: nothing is written; fails if anything is missing or left over.
// --place=NAME: the files of one place only (or how many it wants, with --check); nothing old is taken away and the stamp stays as it is.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  th = path.join(root, 'js/th'),
  args = process.argv.slice(2),
  check = args.includes('--check'),
  one = args.find((a) => a.startsWith('--place='))?.slice(8),
  out = path.resolve(args.find((a) => !a.startsWith('--')) ?? path.join(root, 'th/karst'));
// the code that shapes a piece: of karst.js only hew() counts, the rest plants and hangs things on it
const code = ['karst-field.js', 'karst-thin.js', 'karst-tiles.js'].map((f) => fs.readFileSync(path.join(th, f), 'utf8'));
code.push(/export function hew[\s\S]*?\n}\n/.exec(fs.readFileSync(path.join(th, 'karst.js'), 'utf8'))[0]);
const stamp = createHash('sha256').update(code.join('\n')).digest('hex').slice(0, 10),
  slip = `// The state of the code that shapes the rocks when their files were made: written by tools/karst.mjs, not by hand\nexport const STAMP = '${stamp}';\n`,
  slipFile = path.join(th, 'karst-stamp.js');
if (one) {
  if (!check) fs.mkdirSync(out, { recursive: true });
  // one place, in a process of its own: -> the folder, name by name
  const [{ Smith }, { Shape }, { finish }, T, m] = await Promise.all(
    ['kit/smith.js', 'kit/mesh.js', 'kit/paper.js', 'karst-tiles.js', one + '/index.js'].map((f) => import(path.join(th, f))),
  );
  const got = {};
  let level_ = 0;
  T.tally.keep = (name, piece, level) => {
    if (level !== level_) throw new Error('level');
    got[name] = [level, piece];
  };
  const s = new Smith(m.place, {});
  await s.open(m.build);
  const names = [[], []];
  for (level_ of [0, 1])
    for (const p of s.P.parts)
      if (p.ahead) {
        for (const k in got) delete got[k];
        if (check) {
          // only the names are wanted: nothing is hewn
          T.tally.list = names[level_];
        }
        await finish(p.f(new Shape(level_)));
        if (!check)
          for (const [name, [level, piece]] of Object.entries(got)) {
            fs.writeFileSync(path.join(out, name + '.' + level), zlib.deflateSync(T.pack(piece, level), { level: 9 }));
            names[level].push(name);
          }
      }
  // the run over all places asks for each in a process of its own; called by hand it only says what it has made
  if (process.send) (process.send(names), process.disconnect());
  else console.log(one + ':', names[0].length, 'pieces far,', names[1].length, 'near', check ? 'wanted' : 'written to ' + out);
} else {
  const fresh = fs.readFileSync(slipFile, 'utf8') === slip;
  if (check && !fresh) fail('the code of the rocks has changed since their files were made');
  if (!check) {
    fs.writeFileSync(slipFile, slip);
    fs.mkdirSync(out, { recursive: true });
  }
  const places = fs.readdirSync(th).filter((d) => {
    const f = path.join(th, d, 'index.js');
    return (
      fs.existsSync(path.join(th, d, 'place.js')) && fs.existsSync(f) && /from ['"]\.\.\/karst\.js['"]/.test(fs.readFileSync(f, 'utf8'))
    );
  });
  const run = (id) =>
    new Promise((yes, no) => {
      let names = null;
      const c = spawn(process.execPath, [fileURLToPath(import.meta.url), '--place=' + id, ...(check ? ['--check'] : []), out], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); // prettier-ignore
      c.on('message', (m) => (names = m));
      c.on('exit', () => (names ? yes([id, names]) : no(new Error('no rock for ' + id))));
    });
  const todo = [...places], all = []; // prettier-ignore
  await Promise.all(
    [0, 1, 2, 3].map(async () => {
      while (todo.length) all.push(await run(todo.shift()));
    }),
  );
  all.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const book = path.join(out, 'index.json');
  if (check) {
    const l = fs.existsSync(book) ? JSON.parse(fs.readFileSync(book, 'utf8')) : { far: {}, near: [] },
      near = new Set(all.flatMap(([, n]) => n[1])),
      lost = all.flatMap(([id, n]) => [...n[0].filter((k) => !l.far[k]), ...n[1].filter((k) => !l.near.includes(k) || !fs.existsSync(path.join(out, k + '.bin')))].map(() => id)); // prettier-ignore
    if (lost.length) fail(`${lost.length} pieces have no file: ${[...new Set(lost)].join(', ')}`);
    if (l.near.some((k) => !near.has(k))) fail('files are left over from before');
    console.log(
      `the files of ${all.length} rocky places are up to date: ${l.near.length} near pieces, ${Object.keys(l.far).length} far`,
    );
  } else {
    const index = { far: {}, near: [] };
    let size = 0;
    const made = new Set(['index.json']);
    for (const [id, [far, near]] of all) {
      const parts = far.map((k) => fs.readFileSync(path.join(out, k + '.0'))), b = Buffer.concat(parts), file = id + '-' + createHash('sha256').update(b).digest('hex').slice(0, 8); // prettier-ignore
      let at = 0;
      far.forEach((k, i) => ((index.far[k] = [file, at, at + parts[i].length]), (at += parts[i].length)));
      fs.writeFileSync(path.join(out, file + '.bin'), b);
      made.add(file + '.bin');
      for (const k of far) fs.rmSync(path.join(out, k + '.0'));
      let sum = b.length;
      for (const k of near) {
        fs.renameSync(path.join(out, k + '.1'), path.join(out, k + '.bin'));
        made.add(k + '.bin');
        index.near.push(k);
        sum += fs.statSync(path.join(out, k + '.bin')).size;
      }
      size += sum;
      console.log(`${id.padEnd(12)} ${far.length} far, ${near.length} near, ${(sum / 1e6).toFixed(2)} MB`);
    }
    fs.writeFileSync(book, JSON.stringify(index));
    // files of this tool that no piece asks for any more
    for (const f of fs.readdirSync(out)) if (f.endsWith('.bin') && !made.has(f)) fs.rmSync(path.join(out, f));
    console.log(`together ${(size / 1e6).toFixed(2)} MB in ${out}`);
  }
}
function fail(why) {
  console.log(`BAD  ${why}: run node tools/karst.mjs`);
  process.exit(1);
}
