// Are the shapes of the hand-made parts of Bangkok (js/lm/) the same to the last number as before? For work that only cuts the building of them into steps.
//   NODE_PATH=$(npm root -g) node tools/dev/kit/samelm.cjs URL OUT.json [--phone] [--ms 8] EAST,NORTH[,SECONDS] ...     once for each version (unpacked checkouts)
//   node tools/dev/kit/samelm.cjs --compare BEFORE.json AFTER.json
// At each spot (metres of the plan) the page is opened anew and left for so many seconds (45). Every shape that js/lm or the kit of js/hero hands to stay() is noted as it is at that
// moment: the number of its corners and a sum over each of its lists; so is every painted picture, before its canvas is emptied, and every list of lamps, trees and walkers. OUT.json also has the jobs of the queue
// that took longer than --ms, with who queued them; the longest are told at the end. The noting itself costs time, but not within those jobs' share: it is taken off.
// Compared is what both have: how far a run gets depends on the machine, so what only one of them has is told by number.
const fs = require('fs');
const args = process.argv.slice(2),
  flag = (k) => args.includes(k) && !!args.splice(args.indexOf(k), 1),
  opt = (k, d) => (args.includes(k) ? args.splice(args.indexOf(k), 2)[1] : d);
if (flag('--compare')) {
  const [a, b] = args.map((f) => JSON.parse(fs.readFileSync(f)));
  let bad = 0;
  for (const spot of Object.keys(a.spots)) {
    if (!b.spots[spot]) continue;
    const count = (L) => L.reduce((m, s) => m.set(s, (m.get(s) || 0) + 1), new Map()),
      [x, y] = [a, b].map((q) => count(q.spots[spot])),
      less = [...x].filter(([s, n]) => (y.get(s) || 0) < n).map(([s]) => s),
      more = [...y].filter(([s, n]) => (x.get(s) || 0) < n).map(([s]) => s);
    bad += less.length + more.length;
    console.log(
      `${spot}: ${a.spots[spot].length} and ${b.spots[spot].length} shapes and pictures, ${less.length} only before, ${more.length} only after`,
    );
    for (const s of less.slice(0, 12)) console.log('   before', s.slice(0, 220));
    for (const s of more.slice(0, 12)) console.log('   after ', s.slice(0, 220));
  }
  process.exit(bad ? 1 : 0);
}
const { chromium, devices } = require('playwright');
const phone = flag('--phone'),
  MS = +opt('--ms', 8),
  [url, out, ...spots] = args;
const HASH = `
globalThis.__same = { list: [], jobs: [], off: 0 };
globalThis.__sum = (a) => {
  const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let h = 2166136261;
  for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619);
  return (h >>> 0).toString(36) + ':' + a.length;
};
// the building kit numbers its styles as the sites come, which is never twice the same: here by their first appearance in the shape
globalThis.__ranks = (a) => {
  const b = a.slice(), seen = new Map();
  for (let i = 0; i < b.length; i += 4) b[i] = seen.get(b[i]) ?? (seen.set(b[i], seen.size), seen.size - 1);
  return b;
};
globalThis.__who = () => new Error().stack.split('\\n').filter((l) => /\\/js\\//.test(l) && !/hooks\\.js/.test(l)).slice(0, 5).map((l) => l.replace(/.*\\/js\\//, '').replace(/\\)$/, '')).join(' < ');
`;
(async () => {
  const all = { spots: {}, jobs: [] };
  for (const spot of spots) {
    const [E, N, sec = 45] = spot.split(',').map(Number),
      b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
      c = await b.newContext(phone ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 640, height: 400 } }), // prettier-ignore
      p = await c.newPage();
    p.setDefaultTimeout(200e3);
    p.on('pageerror', (e) => console.log('error', e.message.slice(0, 200)));
    p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log('console', m.text().slice(0, 300)));
    const change = (file, ...pairs) =>
      p.route('**/js/' + file, async (r) => {
        const q = await r.fetch();
        let t = await q.text();
        for (const [from, to] of pairs) {
          if (!t.includes(from)) console.log('not found in', file, from);
          t = t.replace(from, to);
        }
        await r.fulfill({ response: q, body: t });
      });
    await p.addInitScript(HASH);
    await change(
      'hooks.js',
      [
        'export const later = (f) => jobs.push({ f, of: owner });',
        'export const later = (f) => jobs.push({ f, of: owner, who: __who() });',
      ],
      [
        '    const k = (took[j.of',
        `    { const d = performance.now() - s - __same.off; if (d > ${MS}) __same.jobs.push([+d.toFixed(1), j.of || '', j.who || '']); }\n    const k = (took[j.of`,
      ],
      ['    const s = performance.now();\n    try {', '    const s = performance.now();\n    __same.off = 0;\n    try {'],
      [
        '  const c = t.image;\n',
        `  const c = t.image, t0 = performance.now(), by = __who();
  if (/^(strips.js:[0-9:]+ < )?(lm|hero)\\//.test(by) && c.getContext) __same.list.push('picture ' + c.width + ' x ' + c.height + ' ' + __sum(c.getContext('2d').getImageData(0, 0, c.width, c.height).data));
  __same.off += performance.now() - t0;\n`,
      ],
    );
    await change(
      'engine.js',
      // the page takes fewer things on a slow machine, sooner in one run than in the other: here it always has all of them
      ...(phone
        ? []
        : [
            [
              '}; // quality; the governor',
              "}; Object.defineProperty(Q, 'near', { get: () => 3200, set() {} }); // quality; the governor",
            ],
          ]),
      [
        '    const [g, , sm, ro = 0, name] = a,',
        `    const t0 = performance.now(), by = __who();
    if (/(^|< )(lm|hero)\\//.test(by)) __same.list.push([a[4] || '', a[0].attributes.position?.count, ...Object.entries(a[0].attributes).map(([k, q]) => k + ' ' + (q.array ? __sum(k === 'aS' ? __ranks(q.array) : q.array) : '')).sort(), a[0].index ? 'index ' + __sum(a[0].index.array) : '', a[0].boundingSphere ? [...a[0].boundingSphere.center.toArray(), a[0].boundingSphere.radius].join() : ''].join(' '));
    __same.off += performance.now() - t0;
    const [g, , sm, ro = 0, name] = a,`,
      ],
    );
    // lists of lamps and trees, and who walks where
    const note = (what, f) =>
      `if (/(^|< )lm\\//.test(__who())) __same.list.push('${what} ' + key + ' ' + __sum(new TextEncoder().encode(JSON.stringify(${f}))));\n  `;
    await change('lights.js', ['  const a = rows.flat ?', '  ' + note('lamps', 'rows') + 'const a = rows.flat ?']);
    await change('trees.js', ['  uproot(key);\n  if (!rows', '  ' + note('trees', 'rows') + 'uproot(key);\n  if (!rows']);
    await change('mod/people.js', ['  const r = dice(seedOf(key, ...pts[0])),', '  ' + note('walk', '[pts, width, perMetre]') + 'const r = dice(seedOf(key, ...pts[0])),'], ['  const r = dice(seedOf(key, x, y)),', '  ' + note('crowd', '[x, y, h, n, radius, facing]') + 'const r = dice(seedOf(key, x, y)),']); // prettier-ignore
    // people, traffic and the hour do not matter here
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: 0, pit: 0.1, d: 100, v: 0, hour: 12, tries: 0 })); // prettier-ignore
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 }).catch((e) => console.log(spot, e.message.slice(0, 90))); // prettier-ignore
    await p.waitForTimeout(sec * 1000);
    const r = await p.evaluate(() => ({ ...__same, left: window.B?.queue().left }));
    all.spots[[E, N].join()] = r.list;
    all.jobs.push(...r.jobs);
    console.log(
      spot,
      r.list.length,
      'shapes and pictures; still waiting',
      JSON.stringify(Object.fromEntries(Object.entries(r.left || {}).filter(([k]) => !k.startsWith('siam')))),
    );
    await b.close();
    fs.writeFileSync(out, JSON.stringify(all));
  }
  const by = new Map();
  for (const [d, of, who] of all.jobs) {
    if (!/lm\//.test(who)) continue;
    const k = of + '  ' + who.split(' < ').slice(0, 3).join(' < ');
    by.set(k, [...(by.get(k) || []), d]);
  }
  for (const [k, L] of [...by].sort((a, b) => Math.max(...b[1]) - Math.max(...a[1])).slice(0, 40))
    console.log(
      Math.max(...L)
        .toFixed(0)
        .padStart(4),
      'ms',
      String(L.length).padStart(3),
      'times ',
      k,
    );
})();
