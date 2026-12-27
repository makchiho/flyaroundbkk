// Nothing but a talk and what is offered under one's hand may stand in the middle of the picture for longer than three seconds.
//   node tools/dev/hud/middle.mjs [URL]     half a minute, on the test page: every element of the HUD, at seven sizes, in English and Thai
// Says of each where it lies (the picture cut in three by three) and how long at most; ends with 1 if one breaks the rule.
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
const require = createRequire(process.env.NODE_PATH + '/x.js'),
  { chromium } = require('playwright'),
  page = process.argv[2] || 'http://localhost:8800/hud/tools/hud-test.html',
  root = new URL('../../../', import.meta.url).pathname,
  MOST = 3;
// the longest time that is asked for: S.line(words, seconds) and play.tell('hint', words, seconds), wherever they are called
const files = (d) =>
    readdirSync(root + d, { withFileTypes: true }).flatMap((f) =>
      f.isDirectory() ? files(`${d}/${f.name}`) : /\.js$/.test(f.name) ? [`${d}/${f.name}`] : [],
    ),
  asked = files('js').flatMap((f) =>
    [...readFileSync(root + f, 'utf8').matchAll(/(?:S\.line\(|tell\('hint',).*?, (\d+(?:\.\d+)?)\)/g)].map((m) => +m[1]),
  ),
  LINE = Math.max(14, ...asked); // 14: what is said about a find, by its length (reading() in js/play/hud/finds.js)
// element: [seconds at most, what may be there although it is the middle]. Until it is put away or its cause ends: Infinity
const PARTS = {
  caption: [5],
  road: [Infinity],
  dial: [Infinity],
  now: [Infinity],
  money: [5],
  turn: [Infinity],
  task: [Infinity],
  slip: [7],
  stamp: [3],
  ask: [Infinity, 'the offer'],
  keys: [14],
  line: [LINE],
  tuk: [6],
  mini: [Infinity],
  menu: [Infinity],
  photo: [Infinity],
  talk: [Infinity, 'the talk'],
};
const SIZES = [[1280, 720], [1920, 1080], [1024, 600], [600, 800], [390, 844, 1], [360, 640, 1], [844, 390, 1]]; // prettier-ignore
const b = await chromium.launch(),
  seen = new Map(),
  faults = [];
for (const [w, h, touch] of SIZES)
  for (const lang of ['en', 'th']) {
    const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }),
      p = await x.newPage();
    p.on('pageerror', (e) => faults.push('PAGEERROR ' + e.message));
    await p.goto(`${page}?mode=foot&lang=${lang}${touch ? '&touch' : ''}`);
    await p.waitForFunction(() => window.T?.hud?.hud?.S);
    await p.waitForTimeout(400);
    const at = await p.evaluate(
      async ([names, touch]) => {
        const { WORDS, t } = await import(new URL('../js/play/hud/say.js', location.href).href),
          S = T.hud.hud.S,
          out = [],
          // where the ink is, not the box round it
          box = (e) => {
            const R = [];
            const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
            for (let n; (n = w.nextNode());) {
              const r = document.createRange();
              r.selectNodeContents(n);
              R.push(...r.getClientRects());
            }
            for (const s of e.querySelectorAll('svg, canvas')) R.push(s.getBoundingClientRect());
            return R.filter((r) => r.width > 1 && r.height > 1);
          },
          note = (name, words) => {
            for (const r of box(S.$(name))) out.push([name, r.left, r.top, r.right, r.bottom, words]);
          },
          still = document.createElement('style');
        still.textContent = '*{transition:none!important;animation:none!important}';
        document.head.append(still);
        const long = [...Object.entries(WORDS)].filter(([k]) => /^(t_|p_|could|waits|no_|finding|f_)/.test(k)).map(([k]) => t(k));
        long.push(t('found') + ': ' + (document.documentElement.lang === 'th' || /lang=th/.test(location.search) ? 'แม่น้ำไหลลงมาจากดอยเชียงดาว '.repeat(4) : 'The river comes down from the mountains of the north. '.repeat(3).slice(0, 118))); // prettier-ignore
        for (const name of names) {
          const e = S.$(name);
          if (!e) continue;
          e.classList.add('on');
          if (name === 'line')
            for (const offer of ['', 'Get in: Tuk-tuk'])
              for (const s of long) {
                S.ask('E', offer);
                // written by hand: S.line would wait for a stamp that has just come down
                Object.assign(e, { textContent: s }).classList.add('on');
                note('line', s);
              }
          else if (name === 'ask') (S.line('', 0), S.ask('E', 'Go to the evening of Loy Krathong'), note('ask'), S.ask('E', ''));
          else if (name === 'caption')
            (S.caption(['Wat Phra Kaeo, Kamphaeng Phet', 'วัดพระแก้ว กำแพงเพชร'], 'Kamphaeng Phet'), note(name));
          else if (name === 'slip')
            (S.slip({ title: 'Delivered', rows: [['The way', '฿40'], ['In time', '฿20'], ['Nothing spilt', '฿20']], total: '฿80' }), note(name)); // prettier-ignore
          else if (name === 'stamp') {
            e.innerHTML = '<svg viewBox="0 0 100 100"></svg><span>New stamp: Prachuap Khiri Khan</span>';
            note(name);
          } else if (name === 'task')
            (S.task({ title: 'Midnight noodles', words: 'Take the pot to the pier at Ratchawong', clock: '4:10' }), note(name));
          else if (name === 'turn') (S.turn('left', '350 m', 'into Charoen Krung Road'), note(name));
          else if (name === 'money') (S.money('฿1,240', '+฿80', 'Noodles'), note(name));
          else if (name === 'keys') {
            if (!touch) S.keys([[['W', 'A', 'S', 'D'], t('h_drive')], [['E'], t('h_out')], [['Q'], t('h_radio')]]); // prettier-ignore
            note(name);
          } else if (name === 'dial') (S.dial(88, 'km/h', 3, 0.5), note(name));
          else if (name === 'tuk') (S.tuk(60), note(name), S.tuk(0));
          else note(name);
          e.classList.remove('on');
        }
        return out;
      },
      [Object.keys(PARTS), touch],
    );
    for (const [name, l, t, r, u, words] of at) {
      const cols = ['left', 'centre', 'right'].filter((_, i) => l < ((i + 1) * w) / 3 && r > (i * w) / 3),
        rows = ['top', 'middle', 'foot'].filter((_, i) => t < ((i + 1) * h) / 3 && u > (i * h) / 3),
        [sec, may] = PARTS[name],
        place = `${rows.join('+')} ${cols.join('+')}`;
      if (!seen.has(name)) seen.set(name, new Set());
      seen.get(name).add(place);
      if (rows.includes('middle') && cols.includes('centre') && sec > MOST && !may)
        faults.push(`${name}, ${sec} s, ${w}x${h} ${lang}: ${[l, t, r, u].map(Math.round)} ${words || ''}`);
    }
    await x.close();
  }
await b.close();
for (const [name, places] of seen)
  console.log(
    name.padEnd(8),
    String(PARTS[name][0]).padStart(8),
    's ',
    [...places].join(', '),
    PARTS[name][1] ? `(${PARTS[name][1]})` : '',
  );
console.log(faults.length ? `middle: FAULTS\n${[...new Set(faults)].join('\n')}` : 'middle ok');
process.exit(faults.length ? 1 : 0);
