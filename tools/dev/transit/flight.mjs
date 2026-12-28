// The flight along the railways: a picture from the air every so many kilometres, twenty-four to a sheet, and a list of what looks wrong by number.
//   node tools/dev/transit/flight.mjs OUT [--every 2] [--long 8] [--minutes 95] [--port 8811] [--list] [--bare] [--map URL] [line | line:km | line:km-km ...]
// Without lines: all of them, the city's and the short ones every `every` km, those over 100 km every `long` km; what several lines share only once.
// line:km is that one place, line:km-km the stretch every `every` km. --list says only what it would do. Places without a map tile are left out,
// and counted: there is nothing to judge there (--bare takes them along).
// --map http://localhost:8800/NAME takes the map from the workshop's server, which has the tiles of the whole country (tools/dev/setup.sh).
// It opens a small page of its own on that port unless one is there already, and goes on where it stopped: what OUT/flight.json holds is not flown
// again. Delete OUT to begin anew. Some 20 seconds a picture without a graphics card.
// By number, 120 m to either side of each picture (js/play/solid.js knows only what is near):
//   in the way     something solid where a train passes: house, wall, tree, pole
//   buried, hangs  the ground above the rails, or more than 1.2 m below them where no bridge, viaduct or tunnel is
//   under water    the water higher than the rails
//   no platform    a station with nothing to stand on beside the track
//   high bank      rails more than 9 m above the land or 14 m below it, and neither bridge nor tunnel: a wrong height somewhere
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = new URL('../../../', import.meta.url),
  at = (f) => fileURLToPath(new URL(f, root)),
  o = { every: 2, long: 8, minutes: 95, port: 8811 },
  names = [];
let out = null;
for (let a = process.argv.slice(2); a.length;) {
  const k = a.shift();
  if (k === '--list' || k === '--bare') o[k.slice(2)] = true;
  else if (/^--(every|long|minutes|port)$/.test(k)) o[k.slice(2)] = +a.shift();
  else if (k === '--map') o.map = a.shift();
  else if (out === null) out = k;
  else names.push(k);
}
if (!out) throw new Error('flight.mjs OUT [line | line:km | line:km-km ...]');

// ---- where to ----
const file = (f) => {
  const b = readFileSync(at(f));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const { readLines } = await import(new URL('js/th/transit/lines.js', root)),
  read = async (f) => file('js/th/transit/data/' + f),
  L = await readLines(read),
  index = (o.map ? await (await fetch(o.map + '/th/map/index.json')).json() : JSON.parse(readFileSync(at('th/map/index.json'))))
    .land,
  mod = (v) => ((v % 4) + 4) % 4;
for (const l of L) await l.curve(read);
const tile = (E, N) => {
  const a = Math.floor((E + 25500) / 5000),
    b = Math.floor((N + 30000) / 5000);
  if (a >= 0 && a <= 13 && b >= 0 && b <= 11) return true; // Bangkok has its own
  const [mask] = index[`${(a - mod(a)) / 4}_${(b - mod(b)) / 4}`] || [0];
  return !!((mask >> (mod(a) + 4 * mod(b))) & 1);
};
const P = [0, 0, 0, 0, 0],
  plan = [],
  went = [];
let bare = 0;
const go = (l, km, dear) => {
  l.course.at(km * 1000, P);
  if (!o.bare && !tile(P[0], P[1])) return void bare++;
  // what another line has shown already
  if (!dear && went.some(([E, N, id, r]) => id !== l.id && Math.hypot(E - P[0], N - P[1]) < r)) return;
  went.push([P[0], P[1], l.id, l.len > 1e5 ? 3000 : 300]);
  plan.push([l.id, km]);
};
if (names.length)
  for (const q of names) {
    const [id, w = ''] = q.split(':'),
      l = L.find((l) => l.id === id);
    if (!l) throw new Error(`no line ${id}: ${L.map((l) => l.id).join(' ')}`);
    const [a, b] = w ? w.split('-').map(Number) : [1, l.len / 1000];
    if (w && b === undefined) go(l, a, true);
    else for (let km = a; km <= Math.min(b, l.len / 1000); km += o.every) go(l, +km.toFixed(3), true);
  }
else
  for (const l of [...L].sort((a, b) => a.len - b.len))
    for (let km = 1; km < l.len / 1000; km += l.len > 1e5 ? o.long : o.every) go(l, km);
mkdirSync(out, { recursive: true });
const book = `${out}/flight.json`,
  done = existsSync(book) ? JSON.parse(readFileSync(book)) : {},
  todo = plan.filter(([id, km]) => !done[`${id} ${km}`]);
console.log(`${plan.length} places, ${plan.length - todo.length} flown already, ${bare} left out for want of a map tile`);
if (o.list) {
  console.log(plan.map((q) => q.join(':')).join(' '));
  process.exit(0);
}

// ---- in the page ----
const look = async (id, km) => {
  const l = await T.line(id),
    s = km * 1000,
    p = [0, 0, 0, 0, 0],
    q = [0, 0, 0, 0, 0],
    { O } = frame,
    R = B.E.renderer,
    { carried } = await import(new URL('js/th/transit/way.js', document.baseURI).href),
    say = [];
  T.hour(10);
  l.course.at(s, p);
  await T.goto(p[0] - p[2] * 90 + p[3] * 45, p[1] - p[3] * 90 - p[2] * 45, 0);
  l.course.at(Math.max(0, s - 90), q);
  const E = q[0] + q[3] * 28,
    N = q[1] - q[2] * 28,
    low = Math.max(land.at(E - O.x, -N - O.z), land.at(p[0] - O.x, -p[1] - O.z));
  T.eye(E, N, low + (l.rails ? Math.max(0, l.lie(s, 1)[1]) : 0) + 34, (Math.atan2(p[2], p[3]) * 180) / Math.PI - 14, -17, 62);
  await T.settle(90);
  T.step(0.02);
  // the picture is copied in the very task that has drawn it: afterwards the canvas is empty
  const c = document.createElement('canvas');
  [c.width, c.height] = [480, 270];
  const g = c.getContext('2d'),
    own = Object.prototype.hasOwnProperty.call(R, 'render'),
    f = R.render;
  R.render = function (...a) {
    f.apply(R, a);
    if (!R.getRenderTarget()) g.drawImage(R.domElement, 0, 0, 480, 270);
  };
  await T.draw(2);
  if (own) R.render = f;
  else delete R.render;
  // by number: only the railways of the country, for the city's viaducts have tests of their own
  if (!l.city) {
    for (let k = 0; k < 60 && !solid.ready(p[0] - O.x, -p[1] - O.z, 100); k++)
      (T.step(0.001), await new Promise((r) => setTimeout(r, 50)));
    const bad = {},
      add = (what, m, n = 0) => {
        const b = (bad[what] ??= [m, m, 0]);
        b[1] = m;
        b[2] = Math.max(b[2], n);
      };
    for (let m = Math.max(5, s - 120); m <= Math.min(l.len - 5, s + 120); m += 3) {
      if (l.same(m)) continue; // drawn for another line
      const how = carried(l, m),
        top = index.railTop(l, m),
        d = l.apart(m);
      l.course.at(m, q);
      for (const k of d > 0 ? [1, -1] : [0]) {
        const x = q[0] - q[3] * k * d - O.x,
          z = -(q[1] + q[2] * k * d) - O.z,
          raw = land.at(x, z);
        if (how === 'tunnel') continue;
        const it = solid.inside(x, z, 1.3, top + 0.7, 2.6)[0];
        if (it) add(`in the way (${it.block?.id ?? it.block?.name ?? it.id ?? it.constructor.name})`, m);
        const y = solid.ground(x, z, top + 1.1).y - top;
        if (y > 0.25) add('buried', m, y);
        if (how === 'bank' && y < -1.2) add('hangs', m, -y);
        if ((land.water(x, z) ?? -1e9) > top) add('under water', m, land.water(x, z) - top);
        if (how === 'bank' && (top - raw > 9 || top - raw < -14)) add('high bank', m, top - raw);
      }
    }
    for (const w in bad)
      say.push(
        `${w} km ${(bad[w][0] / 1000).toFixed(3)} to ${(bad[w][1] / 1000).toFixed(3)}${bad[w][2] ? `, ${bad[w][2].toFixed(1)} m` : ''}`,
      );
    for (const st of l.stations) {
      if (Math.abs(st.s - s) > 120 || l.hand?.gone?.includes(st.en) || l.same(st.s)) continue;
      const top = index.railTop(l, st.s),
        d = l.apart(st.s);
      let there = false;
      for (const u of [-20, 0, 20])
        for (const side of [1, -1])
          for (const a of [2.4, 3.2, 4.5]) {
            l.course.at(Math.max(0, Math.min(l.len, st.s + u)), q);
            const w = side * (d + a);
            there ||= solid.ground(q[0] - q[3] * w - O.x, -(q[1] + q[2] * w) - O.z, top + 1.3).y > top + index.rise(st) - 0.25;
          }
      if (!there) say.push(`no platform at ${st.en}, km ${(st.s / 1000).toFixed(2)}`);
    }
  }
  return { picture: c.toDataURL('image/jpeg', 0.82), say };
};

// ---- the page itself ----
const post = (path, body) =>
  new Promise((good, bad) => {
    const q = request({ port: o.port, method: 'POST', path }, (r) => {
      let s = '';
      r.setEncoding('utf8');
      r.on('data', (d) => (s += d));
      r.on('end', () => good(s));
    });
    q.on('error', bad);
    q.end(JSON.stringify(body));
  });
const begun = Date.now(),
  late = () => Date.now() - begun > o.minutes * 60000;
let page = null;
const quit = (code) => {
  // the next to be started wants the port: go when the page has gone
  if (!page || page.exitCode !== null) process.exit(code);
  page.on('exit', () => process.exit(code));
  page.kill('SIGTERM');
  setTimeout(() => process.exit(code), 15000);
  return new Promise(() => {});
};
const answers = () =>
  post('/do', { js: ['return 1'], n: 1 }).then(
    (t) => /^1/.test(t),
    () => false,
  );
if (todo.length && !(await answers())) {
  page = spawn(process.execPath, [at('tools/dev/transit/live.cjs'), 'serve', '--port', String(o.port), '--full', '--w', '640', '--h', '360'], { cwd: at('.'), stdio: 'ignore', env: { ...process.env, ...(o.map && { THAI_MAP: o.map }) } }); // prettier-ignore
  let gone = false;
  page.on('exit', () => (gone = true));
  while (!(await answers())) {
    if (gone || Date.now() - begun > 600000) {
      console.log('the page did not come up');
      await quit(2);
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
}
let failed = 0;
for (const [id, km] of todo) {
  if (late()) break;
  const text = await post('/do', { js: [`return (${look})(${JSON.stringify(id)}, ${km})`], n: 1 }).catch(
    (e) => 'FAIL ' + e.message,
  );
  let d = null;
  try {
    d = JSON.parse(text.split('\n').find((q) => q.startsWith('{"picture')));
  } catch {}
  if (!d?.picture) {
    console.log(`${id} ${km}: ${text.slice(0, 300)}`);
    if (++failed > 5) break;
    continue;
  }
  failed = 0;
  const name = `${id}-${String(km).padStart(4, '0')}.jpg`;
  writeFileSync(`${out}/${name}`, Buffer.from(d.picture.split(',')[1], 'base64'));
  done[`${id} ${km}`] = { name, say: d.say };
  writeFileSync(book, JSON.stringify(done));
  if (d.say.length) console.log(`${id} ${km}: ${d.say.join('; ')}`);
}

// ---- the sheets, and the list ----
const flown = plan.filter(([id, km]) => done[`${id} ${km}`]),
  wrong = flown.filter(([id, km]) => done[`${id} ${km}`].say.length);
if (flown.length) {
  const { chromium } = createRequire(import.meta.url)('playwright'),
    b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 1440, height: 1218 } });
  for (let k = 0; k < flown.length; k += 24) {
    const cell = ([id, km]) => {
      const { name, say } = done[`${id} ${km}`];
      return `<div style="background:url(data:image/jpeg;base64,${readFileSync(`${out}/${name}`).toString('base64')}) 0 0/100% 100%;${say.length ? 'outline:4px solid red;outline-offset:-4px' : ''}"><b>${id} ${km}</b> ${say.map((q) => q.split(' km ')[0]).join(', ')}</div>`;
    };
    await p.setContent(`<style>body{margin:0;display:grid;align-content:start;grid-template-columns:repeat(4,360px);background:#000}div{height:203px;box-sizing:border-box;padding:5px 7px;font:12px sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000}</style>${flown.slice(k, k + 24).map(cell).join('')}`); // prettier-ignore
    await p.screenshot({ path: `${out}/sheet-${String(k / 24 + 1).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 85 });
  }
  await b.close();
}
writeFileSync(`${out}/wrong.txt`, wrong.map(([id, km]) => `${id} ${km}: ${done[`${id} ${km}`].say.join('; ')}\n`).join(''));
console.log(
  `${flown.length} of ${plan.length} flown, ${wrong.length} with something to look at: ${out}/wrong.txt, ${out}/sheet-*.jpg`,
);
quit(flown.length < plan.length ? 3 : 0);
