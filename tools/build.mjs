// Packs the page into a few small files, ready for any web server:
//   node tools/build.mjs [--out dist] [--data DIR] [--country DIR] [--city FILE] [--link]
//   --country  the land and map tiles round the city (th/), when js/city.js names such a folder
//   --link     points to the data instead of copying it (for trying out)
// Only the hand-made parts of the city that is built go in (js/extras/). Workers are found by themselves: every file that the code
// starts with `new Worker(new URL('…', …))` or `addModule(new URL('…', …))` is packed too and keeps its address.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import * as esbuild from 'esbuild';
import { root, cityOf, dress } from './html.mjs';
const { values: o } = parseArgs({
  options: {
    out: { type: 'string', default: path.join(root, 'dist') },
    data: { type: 'string', default: path.join(root, 'data') },
    city: { type: 'string', default: path.join(root, 'js/city.js') },
    country: { type: 'string' },
    link: { type: 'boolean', default: false },
  },
});
const out = path.resolve(o.out),
  data = path.resolve(o.data),
  cityFile = path.resolve(o.city),
  js = path.join(root, 'js'),
  city = await cityOf(cityFile),
  extras = city.extras || 'none';
if (!/^[\w-]+$/.test(extras) || !fs.existsSync(path.join(js, 'extras', extras, 'page.js')))
  throw new Error(`no js/extras/${extras}`);
if (out === root || root.startsWith(out + path.sep) || data.startsWith(out + path.sep))
  throw new Error('--out would overwrite the source');
if (fs.existsSync(out) && fs.readdirSync(out).length && !fs.existsSync(path.join(out, 'js/main.js')))
  throw new Error(`${out} is not empty and does not look like an earlier build`);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'lib'), { recursive: true });
// `import.meta.url` in the source means the file it stands in; packed, that code sits in another one. __at() gives the old address back.
const within = (f) => path.relative(js, f).split(path.sep).join('/');
const workers = new Set();
const STARTS = /(?:new Worker|addModule)\(\s*new URL\(\s*['`]([^'`?$]+\.js)[^;]{0,200}?(document\.baseURI|import\.meta\.url)/g;
function read(file) {
  let s = fs.readFileSync(file, 'utf8');
  const starts = [...s.matchAll(STARTS)];
  for (const [, to, from] of starts) workers.add(path.join(from.startsWith('doc') ? root : path.dirname(file), to));
  if (starts.length !== s.match(/new Worker\(|\.addModule\(/g)?.length && /new Worker\(|\.addModule\(/.test(s))
    throw new Error(`${within(file)} starts a worker in a way that tools/build.mjs does not see`);
  if (/[\\/]extras[\\/](ground|page)\.js$/.test(file)) s = s.replace("${CITY.extras || 'none'}", extras);
  return s.replaceAll('import.meta.url', `__at(${JSON.stringify(within(file))})`);
}
const theCity = {
  name: 'city',
  setup(b) {
    b.onResolve({ filter: /\/city\.js$/ }, (a) =>
      path.resolve(a.resolveDir, a.path) === path.join(js, 'city.js') ? { path: cityFile } : null,
    );
    b.onLoad({ filter: /\.js$/ }, (a) => ({ contents: read(a.path), loader: 'js', resolveDir: path.dirname(a.path) }));
  },
};
// one file of the source with all it needs; what is asked for later (`import()`) becomes files of its own in js/c/
async function pack(file) {
  const r = await esbuild.build({
    entryPoints: [file],
    outdir: path.join(out, 'js'),
    outbase: js,
    chunkNames: 'c/[hash]',
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    target: 'es2022',
    charset: 'utf8',
    logLevel: 'warning',
    metafile: true,
    write: false,
    external: ['three'],
    plugins: [theCity],
  });
  for (const f of r.outputFiles) {
    const up = path.relative(path.dirname(f.path), path.join(out, 'js')).split(path.sep).join('/') || '.',
      at = f.text.includes('__at(') ? `const __at=p=>new URL(${JSON.stringify(up + '/')}+p,import.meta.url).href;` : '';
    fs.mkdirSync(path.dirname(f.path), { recursive: true });
    fs.writeFileSync(f.path, at + f.text);
  }
  return r.metafile;
}
/** What an output needs before its first line runs: [files, does three.js belong to it] */
function needs(meta, from) {
  const all = [from];
  let three = false;
  for (const f of all)
    for (const i of meta.outputs[f].imports)
      if (i.kind !== 'import-statement') continue;
      else if (i.path === 'three') three = true;
      else if (!all.includes(i.path)) all.push(i.path);
  return [all.slice(1), three];
}
const plan = await pack(path.join(js, 'main.js'));
const done = new Set();
for (let more = true; more; ) {
  more = false;
  for (const w of [...workers]) {
    if (done.has(w)) continue;
    done.add(w);
    more = true;
    // a worker has no import map: neither it nor a place it builds may ask for three.js
    const meta = await pack(w);
    for (const [f, { entryPoint: e }] of Object.entries(meta.outputs))
      if (e && (path.resolve(e) === w || (/th[\\/][\w-]+[\\/]index\.js$/.test(e) && fs.existsSync(path.join(path.dirname(e), 'place.js')))) && needs(meta, f)[1])
        throw new Error(`${within(w)} would load three.js through ${e}`);
  }
}
// files that the code reads beside itself
for (const f of fs.readdirSync(js, { recursive: true }))
  if (/(^|[\\/])data[\\/][^\\/]+$/.test(f) && !f.endsWith('.js')) fs.cpSync(path.join(js, f), path.join(out, 'js', f));
// the browser fetches at once what js/main.js needs from the start
const [first] = needs(plan, Object.keys(plan.outputs).find((f) => f.endsWith('/js/main.js')));
const ahead = first.map((f) => `<link rel="modulepreload" href="js/${f.split('/js/').pop()}">\n`).join('');
fs.writeFileSync(
  path.join(out, 'index.html'),
  dress(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), city).replace(/(?=<link rel="modulepreload" href="js\/main\.js">)/, () => ahead),
);
for (const f of ['style.css', 'play.css']) fs.copyFileSync(path.join(root, f), path.join(out, f));
fs.copyFileSync(path.join(root, 'lib/three.module.min.js'), path.join(out, 'lib/three.module.min.js'));
// leaves and bark, the same in every city (tools/leaves.py, tools/bark.py)
fs.mkdirSync(path.join(out, 'js/tree'), { recursive: true });
for (const f of ['leaves.webp', 'leaves-half.webp', 'bark.webp']) fs.copyFileSync(path.join(js, 'tree', f), path.join(out, 'js/tree', f));
if (city.cover) {
  const near = path.join(path.dirname(cityFile), city.cover); // next to the city's own file, or in the repository
  fs.copyFileSync(fs.existsSync(near) ? near : path.join(root, city.cover), path.join(out, city.cover));
}
if (o.link) fs.symlinkSync(data, path.join(out, 'data'), 'junction');
else {
  fs.cpSync(data, path.join(out, 'data'), { recursive: true, dereference: true });
}
if (city.country) {
  const from = path.resolve(o.country ?? path.join(root, city.country)),
    to = path.join(out, city.country);
  if (o.link) fs.symlinkSync(from, to.replace(/[\\/]$/, ''), 'junction');
  else fs.cpSync(from, to, { recursive: true, dereference: true });
}
let later = 0;
for (const f of fs.readdirSync(path.join(out, 'js'), { recursive: true })) {
  const { size } = fs.statSync(path.join(out, 'js', f));
  if (!f.endsWith('.js')) continue;
  if (f.startsWith('c' + path.sep) && !first.some((g) => g.endsWith(f))) later++;
  else console.log(String(size).padStart(9), 'js/' + f);
}
if (later) console.log(`${later} files more for later`);
console.log(`${city.name}: ${out}`);
