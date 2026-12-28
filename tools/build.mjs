// Packs the page into a few small files, ready for any web server:
//   node tools/build.mjs [--out dist] [--data DIR] [--country DIR] [--city FILE] [--link]
//   --country  the land and map tiles round the city (th/), when js/city.js names such a folder
//   --link     points to the data instead of copying it (for trying out)
// Only the hand-made parts of the city that is built go in (js/extras/). Workers are found by themselves: every file that the code
// starts with `new Worker(new URL('…', …))` or `addModule(new URL('…', …))` is packed too and keeps its address.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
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
async function pack(file, soon) {
  const r = await esbuild.build({
    entryPoints: [file],
    outdir: path.join(out, 'js'),
    outbase: js,
    // a piece that the page and a worker share points to other files in each: they must not have one name
    chunkNames: soon ? 'c/[hash]' : `c/${within(file).replace(/\.js$/, '').replace(/\W+/g, '_')}-[hash]`,
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    target: 'es2022',
    charset: 'utf8',
    logLevel: 'warning',
    // an import() whose name is not written out in it would ask for a file that is not among the packed ones: tea could not be bought for that reason
    logOverride: { 'unsupported-dynamic-import': 'error' },
    metafile: true,
    write: false,
    external: ['three'],
    plugins: [theCity],
  });
  const { files, start } = await gather(r, soon || [[], [], []]);
  for (const [to, text] of files) {
    const up = path.relative(path.dirname(to), path.join(out, 'js')).split(path.sep).join('/') || '.',
      at = text.includes('__at(') ? `const __at=p=>new URL(${JSON.stringify(up + '/')}+p,import.meta.url).href;` : '';
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, at + text);
  }
  return { ...r.metafile, start };
}
/**
 * esbuild cuts the code wherever two things that are asked for later share some of it, which makes a hundred small files out of what every
 * visitor needs at once. Here they are put together again: one file with all that the entry needs before its first line runs and with
 * soon[0], a second one with soon[1], and a third with soon[2], which the browser is not told of beforehand. The names they give to others get a number in front, _3a is `a` of the third.
 */
async function gather({ metafile: meta, outputFiles }, soon) {
  const text = new Map(outputFiles.map((f) => [path.basename(f.path), f.text])), // the names of the pieces are hashes, so each is there once
    about = new Map(Object.entries(meta.outputs).map(([f, m]) => [path.basename(f), { ...m, f }])),
    entry = path.basename(outputFiles.find((f) => !/[\\/]c[\\/][^\\/]+$/.test(f.path)).path),
    whole = (f) => [about.get(f).f, ...needs(meta, about.get(f).f)[0]].map((g) => path.basename(g)),
    of = new Map(), // piece -> [the file it goes into, its number there]
    groups = [];
  const group = (name, list) => {
    const L = [...new Set(list)].filter((f) => f !== entry && !of.has(f));
    if (L.length < 2) return;
    const file = `${name}-${createHash('sha256').update(L.join()).digest('hex').slice(0, 8)}.js`;
    L.forEach((f, i) => of.set(f, [file, i]));
    groups.push([file, L]);
  };
  const base = path.basename(entry, '.js');
  const all = (list) =>
    list.flatMap((q) => {
      const hit = [...about].find(([, m]) => m.entryPoint && path.resolve(m.entryPoint) === path.join(js, q));
      if (!hit) console.warn(`js/${q} is not asked for by itself: does it still belong in START of tools/build.mjs?`);
      return hit ? whole(hit[0]) : [];
    });
  group(base, [...whole(entry), ...all(soon[0])]);
  group(base + '-soon', all(soon[1]));
  const early = groups.length;
  group(base + '-later', all(soon[2]));
  // points what a file asks for to where it is now; `self`: the file it goes into, inside which esbuild puts the pieces together
  const point = (code, self) => {
    const once = new Set();
    return code
      .replace(/\bimport\("((?:\.\.?\/)+(?:c\/)?)([\w-]+\.js)"\)/g, (all, dir, f) =>
        of.has(f) ? `import("${dir}${of.get(f)[0]}").then(m=>m._${of.get(f)[1]})` : all,
      )
      .replace(/\bimport(?:\{([^{}]*)\}from)?"((?:\.\.?\/)+(?:c\/)?)([\w-]+\.js)";?/g, (all, names, dir, f) => {
        if (!of.has(f) || of.get(f)[0] === self) return all;
        const [to, i] = of.get(f);
        if (names)
          return `import{${names.replace(/(^|,)\s*([\w$]+)(?:\s+as\s+([\w$]+))?/g, (_, c, a, b) => `${c}_${i}${a} as ${b || a}`)}}from"${dir}${to}";`;
        if (once.has(to)) return '';
        once.add(to);
        return `import"${dir}${to}";`;
      });
  };
  const files = [],
    dir = path.join(out, 'js/c');
  for (const [file, L] of groups) {
    const r = await esbuild.build({
      stdin: {
        contents: L.map((f, i) => {
          const names = about.get(f).exports;
          return `import"./${f}";${names.length ? `export{${names.map((n) => `${n} as _${i}${n}`)}}from"./${f}";` : ''}export*as _${i} from"./${f}";`;
        }).join('\n'),
        resolveDir: dir,
      },
      bundle: true,
      format: 'esm',
      minify: true,
      target: 'es2022',
      charset: 'utf8',
      logLevel: 'warning',
      write: false,
      plugins: [
        {
          name: 'pieces',
          setup(b) {
            b.onResolve({ filter: /.*/ }, (a) => {
              const f = path.basename(a.path);
              if (a.kind === 'import-statement' && L.includes(f)) return { path: f, namespace: 'piece' };
              return { path: a.path, external: true };
            });
            b.onLoad({ filter: /.*/, namespace: 'piece' }, (a) => ({
              contents: point(text.get(a.path), file),
              loader: 'js',
              resolveDir: dir,
            }));
          },
        },
      ],
    });
    files.push([path.join(dir, file), r.outputFiles[0].text]);
  }
  for (const f of outputFiles) if (!of.has(path.basename(f.path))) files.push([f.path, point(f.text, null)]);
  return { files, start: groups.slice(0, early).map(([file]) => `/js/c/${file}`) };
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
// What the page asks for with `import()` before the city is on show, whatever the visitor does: small things that the first steps wait for,
// and the large parts made by hand, which must not hold those up. (--list of tools/dev/frames/load.cjs shows what is fetched and when.)
const START = [
  [
    `extras/${extras}/ground.js`,
    'mod/weather.js',
    'land/mapfiles.js',
    'land/show.js',
    'mods.js',
    'traffic.js',
    'th/folk/cast.js',
    'hero/ground.js',
  ],
  [`extras/${extras}/page.js`, 'hero/furniture.js'],
  // nobody comes close enough to have a face and a voice before the city is on show
  ['th/folk/index.js', 'th/folk/close.js'],
];
if (extras === 'bangkok')
  START[1].push(
    ...['square', 'erawan', 'pathum', 'central', 'mbk', 'paragon', 'gaysorn', 'chidlom', 'ploenchit'].map((f) => `hero/${f}.js`),
  );
const plan = await pack(path.join(js, 'main.js'), START);
const done = new Set();
for (let more = true; more;) {
  more = false;
  for (const w of [...workers]) {
    if (done.has(w)) continue;
    done.add(w);
    more = true;
    // a worker has no import map: neither it nor a place it builds may ask for three.js
    const meta = await pack(w);
    for (const [f, { entryPoint: e }] of Object.entries(meta.outputs))
      if (
        e &&
        (path.resolve(e) === w ||
          (/th[\\/][\w-]+[\\/]index\.js$/.test(e) && fs.existsSync(path.join(path.dirname(e), 'place.js')))) &&
        needs(meta, f)[1]
      )
        throw new Error(`${within(w)} would load three.js through ${e}`);
  }
}
// a file that asks for one that is not there does nothing at all, and says so only in the browser
for (const f of fs.readdirSync(path.join(out, 'js'), { recursive: true }))
  if (f.endsWith('.js'))
    for (const [, to] of fs
      .readFileSync(path.join(out, 'js', f), 'utf8')
      .matchAll(/(?:\b(?:import|export)(?:[\w$*]|\s|\{[^{}]*\})*?(?:from)?|\bimport\()"(\.\.?\/[\w./-]+\.js)"/g))
      if (!fs.existsSync(path.join(out, 'js', path.dirname(f), to)))
        throw new Error(`js/${f} asks for ${to}, which was not packed`);
// files that the code reads beside itself, wherever they lie: all but the code, what is written about it and the pages for trying things out.
// (Only folders called data and files went in once, and round Phuket the land never came: its hills lay in js/land/hills/.)
for (const f of fs.readdirSync(js, { recursive: true }))
  if (/[\\/][^\\/.][^\\/]*\.(?!js$|md$|html$)\w+$/.test(f) && !/^extras[\\/]/.test(f)) fs.cpSync(path.join(js, f), path.join(out, 'js', f));
// the browser fetches at once what js/main.js needs from the start
const first = plan.start;
const ahead = first
  .map((f, i) => `<link rel="modulepreload" href="js/${f.split('/js/').pop()}"${i ? ' fetchpriority="low"' : ''}>\n`)
  .join('');
// Small lists that the first steps wait for, one after the other, come together with the code: asked for only by the code, they shared the
// line with the big pictures and held everything up for a second and a half
const lists = [...(extras === 'bangkok' ? ['hero-ground.json', 'hero.json'] : []), 'index.json', 'places.json']
  .filter((f) => fs.existsSync(path.join(data, f)))
  .map((f) => `<link rel="preload" as="fetch" href="data/${f}" crossorigin>\n`)
  .join('');
fs.writeFileSync(
  path.join(out, 'index.html'),
  dress(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), city).replace(
    /(?=<link rel="modulepreload" href="js\/main\.js">)/,
    () => ahead + lists,
  ),
);
for (const f of ['style.css', 'play.css']) fs.copyFileSync(path.join(root, f), path.join(out, f));
fs.copyFileSync(path.join(root, 'lib/three.module.min.js'), path.join(out, 'lib/three.module.min.js'));
// leaves and bark, the same in every city (tools/leaves.py, tools/bark.py)
fs.mkdirSync(path.join(out, 'js/tree'), { recursive: true });
for (const f of ['leaves.webp', 'leaves-half.webp', 'bark.webp'])
  fs.copyFileSync(path.join(js, 'tree', f), path.join(out, 'js/tree', f));
// pictures the page asks for while it runs
if (fs.existsSync(path.join(root, 'assets'))) fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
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
const lost = new Set();
for (const f of fs.readdirSync(path.join(out, 'js'), { recursive: true })) {
  const { size } = fs.statSync(path.join(out, 'js', f));
  if (!f.endsWith('.js')) continue;
  for (const [a] of fs.readFileSync(path.join(out, 'js', f), 'utf8').matchAll(/\bassets\/[\w./-]+\.\w+/g))
    if (!fs.existsSync(path.join(out, a))) lost.add(a);
  if (f.startsWith('c' + path.sep) && !first.some((g) => g.endsWith(f))) later++;
  else console.log(String(size).padStart(9), 'js/' + f);
}
if (lost.size) throw new Error('the page asks for what is not there: ' + [...lost].join(' '));
if (later) console.log(`${later} files more for later`);
console.log(`${city.name}: ${out}`);
