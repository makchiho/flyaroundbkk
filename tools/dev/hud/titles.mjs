// The names of all stories, small jobs, races and stations, wherever they are shown on a phone: at most two lines, nothing cut off, nothing beyond the edge.
//   node tools/dev/hud/titles.mjs     half a minute, on the test page, at 360 and 390 points, in English and Thai; ends with 1 if one does not fit
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.NODE_PATH + '/x.js')('playwright'),
  shots = process.argv[2], // a folder for a picture of the longest one in every place
  b = await chromium.launch(),
  faults = [];
let all = 0;
for (const [w, h] of [
  [360, 640],
  [390, 844],
])
  // prettier-ignore
  for (const lang of ['en', 'th']) {
    const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }),
      p = await x.newPage();
    p.on('pageerror', (e) => faults.push('PAGEERROR ' + e.message));
    await p.goto(`http://localhost:8800/hud/tools/hud-test.html?mode=foot&lang=${lang}&touch`);
    await p.waitForFunction(() => window.T?.hud?.hud?.S);
    await p.waitForTimeout(500);
    await p.evaluate(async () => {
      const { list } = await import('/hud/js/play/radio/list.js');
      T.ctx.mods.sound = { radio: { list, station: 1, playing: false, on() {}, off() {}, tune() {}, volume() {}, now: () => null } };
    });
    await p.addStyleTag({ content: '*, *::before { transition: none !important }' });
    await p.waitForTimeout(600);
    await p.evaluate(() => (window.requestAnimationFrame = () => 0)); // the page stands still, so that nothing is wiped off again
    await p.waitForTimeout(300);
    const names = await p.evaluate(async () => {
      const at = (f) => import(new URL('../js/' + f, location.href).href),
        i = document.documentElement.lang === 'th' || new URLSearchParams(location.search).get('lang') === 'th' ? 0 : 1,
        { MISSIONS } = await at('play/missions/book.js'),
        { TRIALS } = await at('play/hud/jobs-data.js'),
        radio = (await at('play/radio/list.js')).list;
      const S = T.hud.hud.S;
      document.getElementById('hud').style.setProperty('pointer-events', 'none');
      window.fits = (e, most) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        const q = r.getBoundingClientRect(),
          lines = new Set([...r.getClientRects()].map((c) => Math.round(c.bottom / 6))).size,
          bad = [];
        if (!q.height || !e.checkVisibility({ visibilityProperty: true })) bad.push('is not drawn');
        if (lines > most) bad.push(lines + ' lines');
        if (q.left < 0 || q.right > innerWidth + 0.5) bad.push(`beyond the edge, ${Math.round(q.left)} to ${Math.round(q.right)}`);
        for (let o = e; o; o = o.parentElement) if (getComputedStyle(o).opacity === '0' && !o.classList.contains('on')) bad.push('is hidden');
        for (let o = e; o && o.id !== 'hud' && o !== document.body; o = o.parentElement) {
          const c = getComputedStyle(o),
            k = o.getBoundingClientRect();
          if (c.overflowX !== 'visible' && o.scrollWidth > o.clientWidth + 1 && c.overflowX !== 'auto') bad.push('cut off at the side');
          if (o.tagName === 'BUTTON' && !o.matches('.h-radio') && (q.top < k.top - 1 || q.bottom > k.bottom + 1 || q.left < k.left || q.right > k.right)) bad.push('runs out of its button'); // prettier-ignore
        }
        return bad.join(', ');
      };
      const put = {
        // under one's thumb, beside the one who gives the story
        offer: (m) => {
          const e = document.querySelector('.pad.use:not(.also)');
          e.hidden = false;
          e.firstChild.textContent = i ? `Begin “${m.name[1]}”` : `เริ่ม "${m.name[0]}"`;
          return [[e.firstChild, 2]];
        },
        task: (m) => {
          S.task({ title: m.name[i], words: m.about?.[i] || '' });
          const e = document.querySelector('.h-task');
          return [[e.children[0], 2]];
        },
        // over the first picture of a story
        title: (m) => {
          const e = document.querySelector('.h-title');
          e.classList.add('on');
          [...e.children].forEach((c, k) => ((c.hidden = false), (c.textContent = [m.name[i], m.name[1 - i], m.about?.[i] || ''][k])));
          return [[e.children[0], 2]];
        },
        // when it is done
        card: (m) => {
          const e = document.querySelector('.h-card');
          e.classList.add('on');
          e.innerHTML = '<small>Done</small><h3></h3><p><span>Best time</span><b>1:20</b></p><p class="sum">฿120</p><button class="main">Go on</button>';
          e.children[1].textContent = m.name[i];
          return [[e.children[1], 2]];
        },
        // in the book of stories in the menu
        book: (m) => {
          if (!document.querySelector('#menu.on-page')) (document.querySelector('.h-menu').click(), document.querySelector('[data-page=settings]').click());
          const box = document.querySelector('.m-in');
          box.innerHTML = '<ul class="cards"><li><div><b></b><p></p><small></small></div><button class="main"></button></li></ul>';
          const [name, about, small] = box.querySelector('div').children;
          name.textContent = m.name[i];
          about.textContent = m.about?.[i] || '';
          small.textContent = '123 km';
          box.querySelector('button').textContent = i ? 'Begin' : 'เริ่ม';
          return [[name, 2]];
        },
        // the glass of the radio while one turns it, and its page in the menu
        radio: (m) => {
          const e = document.querySelector('.h-radio');
          e.classList.add('on');
          document.getElementById('hud').classList.add('driving', 'tuning');
          document.getElementById('hud').classList.remove('first', 'no-radio');
          const c = e.firstChild.children;
          [m.name[0], i ? m.name[1] : '', i ? 'Last Boat Home, Dao Rung' : 'เรือเที่ยวสุดท้าย · ดาวรุ่ง'].forEach((w, k) => ((c[k].hidden = !w), (c[k].textContent = w)));
          return [[c[i], 1]];
        },
        dial: (m) => {
          if (!document.querySelector('.r-name')) {
            document.querySelector('.m-back').click();
            document.querySelector('[data-page=radio]').click();
          }
          const c = document.querySelector('.r-name').children;
          [m.name[0], i ? m.name[1] : '', i ? 'Last Boat Home, Dao Rung' : 'เรือเที่ยวสุดท้าย · ดาวรุ่ง'].forEach((w, k) => (c[k].textContent = w));
          return i ? [[c[0], 2], [c[1], 2]] : [[c[0], 2]]; // prettier-ignore
        },
        slip: (m) => {
          S.slip({ title: m.name[i], rows: [[i ? 'Fare' : 'ค่าโดยสาร', '฿120']], total: '฿120' });
          return [[document.querySelector('.h-slip h3'), 2]];
        },
      };
      const L = [
        ...MISSIONS.map((m) => ({ name: m.name, about: m.about })),
        ...TRIALS.map((r) => ({ name: [r.title[1], r.title[0]], about: [r.about[1], r.about[0]] })),
        ...radio.map((s) => ({ name: [s.th, s.name], station: true })),
      ];
      window.put = put;
      window.LIST = L;
      return L.map((m) => m.name[i]);
    });
    // only one of them at a time
    const clear = () => document.querySelectorAll('#hud > .on').forEach((e) => e.classList.remove('on'));
    const radios = await p.evaluate(() => LIST.filter((m) => m.station).length);
    for (const place of ['offer', 'task', 'slip', 'title', 'card', 'radio', 'book', 'dial']) {
      await p.evaluate(clear);
      const R = await p.evaluate(
        (place) =>
          LIST.map((m) =>
            (/radio|dial/.test(place) === !!m.station ? put[place](m) : [])
              .map(([e, most]) => fits(e, most))
              .join(''),
          ),
        place,
      );
      all += place === 'radio' || place === 'dial' ? radios : R.length - radios;
      R.forEach((bad, i) => bad && faults.push(`${w} ${lang} ${place}: "${names[i]}" ${bad}`));
      if (shots) {
        const long = names.reduce((a, n, i) => ((place === 'radio' || place === 'dial') === i >= names.length - radios && (a < 0 || n.length > names[a].length) ? i : a), -1);
        await p.evaluate(([place, k]) => put[place](LIST[k]), [place, long]);
        await p.waitForTimeout(500);
        await p.screenshot({ path: `${shots}/titles-${w}${lang}-${place}.png` });
      }
    }
    await x.close();
  }
await b.close();
for (const f of faults.slice(0, 40)) console.log(f);
console.log(faults.length ? `titles: ${faults.length} of ${all} do not fit` : `titles ok, ${all}`);
process.exit(faults.length ? 1 : 0);
