// The pages of the menu: settings, passport, garage, time and weather, things to do. Each is a function that fills an element.
import { kept, keep, purse, forget } from './save.js';
import { t, own, other, speak, lang, money, metres, tongueOf } from './say.js';
import { PROVINCES, FAMOUS, REGION } from './thailand.js';
import { hands, tilt } from '../input.js';
import { play } from '../index.js';
import { desk } from './desk.js';
import { cards } from './jobs.js';
import { DISHES } from './jobs-data.js';
const el = (tag, o = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in o)
    if (k in e && k !== 'role' && k !== 'list') e[k] = o[k];
    else e.setAttribute(k, o[k]);
  e.append(...kids.filter((x) => x !== null && x !== undefined && x !== ''));
  return e;
};
export { el };

// ---- settings ----
export function settings(box, api) {
  const S = kept.set,
    row = (label, control, note) => el('div', { className: 'row' }, el('span', { textContent: label }), control, note || null),
    toggle = (label, on, f) => {
      const b = el('button', {
        type: 'button',
        className: 'switch',
        role: 'switch',
        'aria-checked': String(on),
        'aria-label': label,
      });
      b.onclick = async () => {
        const v = b.getAttribute('aria-checked') !== 'true';
        b.setAttribute('aria-checked', String(v));
        const r = await f(v);
        if (r === false && v) b.setAttribute('aria-checked', 'false');
        keep();
      };
      return row(label, b);
    },
    pick = (label, options, now, f) => {
      const g = el('div', { className: 'pick', role: 'radiogroup', 'aria-label': label });
      g.append(
        ...options.map(([v, w]) => {
          const b = el('button', {
            type: 'button',
            role: 'radio',
            textContent: w,
            'aria-checked': String(v === now),
            tabIndex: v === now ? 0 : -1,
          });
          b.onclick = () => {
            for (const q of g.children) (q.setAttribute('aria-checked', String(q === b)), (q.tabIndex = q === b ? 0 : -1));
            f(v);
            keep();
          };
          return b;
        }),
      );
      g.onkeydown = (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const L = [...g.children],
          b = L[(L.indexOf(document.activeElement) + d + L.length) % L.length];
        b.focus();
        b.click();
      };
      return row(label, g);
    };
  const speed = el('input', { type: 'range', min: 0.3, max: 2.5, step: 0.05, value: S.look, 'aria-label': t('look_speed') });
  speed.oninput = () => ((S.look = +speed.value), keep());
  const parts = [
    pick(t('language'), [['en', 'English'], ['th', 'ไทย']], lang(), (v) => speak(v)), // prettier-ignore
    pick(t('graphics'), [['auto', t('auto')], ['high', t('high')], ['middle', t('middle')], ['low', t('low')]], S.graphics, (v) => ((S.graphics = v), api.graphics(v))), // prettier-ignore
    api.sound && toggle(t('sound'), api.sound(), (v) => api.sound(v)),
    toggle(t('calm'), S.calm, (v) => ((S.calm = v), api.calm(v))),
    toggle(t('invert'), S.invert, (v) => void (S.invert = v)),
    row(t('look_speed'), speed),
    toggle(t('small_map'), S.mini, (v) => ((S.mini = v), api.mini(v))),
    toggle(t('way_line'), S.line, (v) => void (S.line = v)),
  ];
  if (hands.kind === 'touch') {
    const note = el('p', { className: 'note', hidden: true, textContent: t('no_tilt') });
    parts.push(
      toggle(t('tilting'), S.steer === 'tilt', async (v) => {
        const ok = await tilt(v);
        S.steer = v && ok ? 'tilt' : 'stick';
        note.hidden = !v || ok;
        return ok;
      }),
      note,
      toggle(t('one_thumb'), S.pedals === 'stick', (v) => void (S.pedals = v ? 'stick' : 'buttons')),
    );
  }
  if (hands.kind !== 'keys') parts.push(toggle(t('shake'), S.buzz, (v) => void (S.buzz = v)));
  const again = el('button', { type: 'button', className: 'quiet-word', textContent: t('start_over') });
  let sure = false;
  again.onclick = () => {
    if (!sure) return ((sure = true), (again.textContent = t('sure')));
    forget();
    location.reload();
  };
  const K = [
    [['W', 'A', 'S', 'D'], 'h_drive'], [['E'], 'h_in'], [[t('space')], 'h_hand'], [['Shift'], 'h_run'], [['C'], 'h_duck'], [['H'], 'h_horn'], [['F'], 'h_lights'], [['Q'], 'h_radio'],
    [['V'], 'h_view'], [['M'], 'h_map'], [['P'], 'photo'], [['J'], 'jobs'], [['Esc'], 'h_menu'],
  ]; // prettier-ignore
  box.append(
    ...parts.filter(Boolean),
    hands.kind === 'touch'
      ? ''
      : el(
          'div',
          { className: 'keys' },
          ...K.map(([c, w]) => el('p', {}, ...c.map((x) => el('kbd', { textContent: x })), ' ' + t(w))),
        ),
    again,
  );
}

// ---- time and weather: the page's own controls, reached from here ----
export function sky(box, api) {
  const page = (id) => document.getElementById(id),
    clock = el('output', { className: 'large', textContent: page('hm')?.textContent || '' }),
    time = el('input', {
      type: 'range',
      min: 0,
      max: 23.99,
      step: 0.05,
      value: api.hour(),
      className: 'day',
      'aria-label': t('clock'),
    }),
    set = () => ((clock.textContent = page('hm')?.textContent || ''), time.setAttribute('aria-valuetext', clock.textContent));
  time.oninput = () => {
    const p = page('time');
    p.value = time.value;
    p.dispatchEvent(new Event('input', { bubbles: true }));
    set();
  };
  const now = el('button', { type: 'button', className: 'word', textContent: t('now') });
  now.onclick = () => (page('now').click(), setTimeout(() => ((time.value = api.hour()), set()), 2200));
  const kinds = el('div', { className: 'pick', role: 'group', 'aria-label': t('weather') });
  for (const k of ['live', 'clear', 'haze', 'rain', 'storm']) {
    const b = el('button', { type: 'button', textContent: t(k), 'aria-pressed': String(api.weather() === k) });
    b.onclick = () => {
      document.querySelector(`#sky [data-k=${k}]`)?.click();
      for (const q of kinds.children) q.setAttribute('aria-pressed', String(q === b));
    };
    kinds.append(b);
  }
  box.append(clock, time, now, kinds);
}

// ---- passport: seventy-seven provinces, and the places everybody has heard of ----
const INKS = ['#2d3f8f', '#8f2741', '#1f6b57', '#5a3585', '#a0461c'];
let shapes = null;
export const day = (s) => new Date(s + 'T12:00').toLocaleDateString(lang() === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); // prettier-ignore
/** The outline of a province as an SVG path inside a square of 46 round 0, 0 */
function outline(id) {
  const a = shapes?.find((p) => p.id === id);
  if (!a) return '';
  const [x0, y0, x1, y1] = a.box,
    k = 46 / Math.max(x1 - x0, y1 - y0),
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2;
  let d = '';
  for (const r of a.rings) {
    let px = 1e9,
      py = 1e9,
      s = '',
      n = 0;
    for (let i = 0; i < r.length; i += 2) {
      const x = (r[i] - cx) * k,
        y = (cy - r[i + 1]) * k;
      if (Math.abs(x - px) + Math.abs(y - py) < 0.6) continue;
      s += (n++ ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      px = x;
      py = y;
    }
    if (n > 3) d += s + 'Z';
  }
  return d;
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** A stamp as SVG: the province's shape in a double ring, its names round it, the day across it */
export function stamp(p, date, n = 0) {
  const [id, en, th] = p,
    q = typeof id === 'number' ? id : [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7),
    ink = INKS[q % INKS.length],
    turn = ((q * 47) % 23) - 11,
    d = outline(id),
    up = en.toUpperCase(),
    fit = Math.min(9, 150 / up.length);
  return `<svg viewBox="-52 -52 104 104" style="transform:rotate(${turn}deg)" role="img" aria-label="${esc(en)}, ${esc(date)}">
<defs><path id="s${id}${n}u" d="M-36.5 0A36.5 36.5 0 0 1 36.5 0"/><path id="s${id}${n}d" d="M-43 0A43 43 0 0 0 43 0"/></defs>
<g fill="none" stroke="${ink}"><circle r="49.5" stroke-width="2"/><circle r="32" stroke-width=".9"/></g>
<path d="${d}" fill="${ink}" fill-opacity=".32" stroke="${ink}" stroke-width=".7"/>
<g fill="${ink}" text-anchor="middle" font-weight="500"><text font-size="${fit}" letter-spacing="${up.length > 15 ? 0 : 0.8}"><textPath href="#s${id}${n}u" startOffset="50%">${esc(up)}</textPath></text>
<text font-size="9.5"><textPath href="#s${id}${n}d" startOffset="50%">${esc(th)}</textPath></text>
<rect x="-31" y="-6.5" width="62" height="13" fill="#efe8d8" stroke="none"/><text y="3.4" font-size="8.6" letter-spacing=".5">${esc(date)}</text></g></svg>`;
}
export function passport(box) {
  const draw = () => {
    const got = PROVINCES.filter((p) => kept.stamps[p[0]]),
      book = el('div', { className: 'book' });
    box.replaceChildren(el('p', { className: 'lead', textContent: t('provinces_n', { n: got.length }) }), book);
    for (const r in REGION) {
      const L = PROVINCES.filter((p) => p[5] === r),
        n = L.filter((p) => kept.stamps[p[0]]).length,
        page = el('section', {}, el('h3', { textContent: own(REGION[r]) }, el('small', { textContent: ` ${n} / ${L.length}` })));
      const grid = el('div', { className: 'stamps' });
      for (const p of [...L].sort((a, b) => !!kept.stamps[b[0]] - !!kept.stamps[a[0]])) {
        const c = el('div', { className: kept.stamps[p[0]] ? 'stamp' : 'stamp none', title: own([p[6], p[7]]) });
        if (kept.stamps[p[0]]) c.innerHTML = stamp(p, day(kept.stamps[p[0]]));
        else c.append(el('span', { textContent: own([p[1], p[2]]) }));
        grid.append(c);
      }
      page.append(grid);
      book.append(page);
    }
    const F = FAMOUS.filter((p) => kept.stamps[p[0]]);
    const sights = el(
      'section',
      {},
      el('h3', { textContent: t('famous') }, el('small', { textContent: ` ${F.length} / ${FAMOUS.length}` })),
    );
    const list = el('ul', { className: 'sights' });
    for (const p of [...FAMOUS].sort((a, b) => !!kept.stamps[b[0]] - !!kept.stamps[a[0]]))
      list.append(
        el(
          'li',
          { className: kept.stamps[p[0]] ? 'got' : '' },
          own([p[1], p[2]]),
          kept.stamps[p[0]] ? el('small', { textContent: day(kept.stamps[p[0]]) }) : '',
        ),
      );
    sights.append(list);
    book.append(sights);
    // the postcards whose picture was taken, as small prints
    const C = cards.filter((c) => kept.cards[c.id]);
    if (C.length)
      book.append(
        el(
          'section',
          {},
          el('h3', { textContent: t('cards') }, el('small', { textContent: ` ${C.length} / ${cards.length}` })),
          el(
            'div',
            { className: 'prints' },
            ...C.map((c) => {
              const [date, src] = kept.cards[c.id];
              return el('figure', {}, el('img', { src, alt: '' }), el('figcaption', { textContent: own(c.name) }, el('small', { textContent: day(date) }))); // prettier-ignore
            }),
          ),
        ),
      );
    const G = Object.values(kept.finds);
    if (G.length)
      book.append(el('section', {}, el('h3', { textContent: t('finds') }, el('small', { textContent: ` ${G.length}` })),
        el('ul', { className: 'sights' }, ...G.map(([date, en, th]) => el('li', { className: 'got' }, own([en, th]), el('small', { textContent: day(date) })))))); // prettier-ignore
    const D = DISHES.filter((d) => kept.food[d[0]]);
    const menu = el('ul', { className: 'sights' });
    for (const d of [...DISHES].sort((a, b) => !!kept.food[b[0]] - !!kept.food[a[0]]))
      menu.append(el('li', { className: kept.food[d[0]] ? 'got' : '', textContent: own([d[1], d[2]]) }));
    book.append(el('section', {}, el('h3', { textContent: t('food') }, el('small', { textContent: ` ${D.length} / ${DISHES.length}` })), menu)); // prettier-ignore
  };
  draw();
  if (!shapes) desk.areas().then((a) => a && ((shapes = a.provinces), box.isConnected && draw())).catch(() => {}); // prettier-ignore
}

// ---- garage ----
// what nobody knows who has not been there
const WHAT = {
  songthaew: ['a pick-up with two benches', ''],
  samlor: ['a three-wheeler with pedals', ''],
};
export function garage(box, api) {
  const draw = () => {
    const L = api.vehicles();
    box.replaceChildren(el('p', { className: 'lead', textContent: money(purse.has) }));
    const list = el('ul', { className: 'cards' });
    for (const v of L) {
      const mine = kept.garage.includes(v.id) || !v.price,
        here = play.ride?.id === v.id,
        b = el('button', { type: 'button', className: mine ? 'word' : 'main', textContent: here ? t('yours') : mine ? t('use_it') : purse.has >= v.price ? t('buy_for', { n: v.price.toLocaleString('en-US') }) : t('too_dear', { n: (v.price - purse.has).toLocaleString('en-US') }) }); // prettier-ignore
      b.disabled = here || (!mine && purse.has < v.price);
      b.onclick = () => {
        if (mine) return api.take(v);
        if (!purse.pay(v.price, own(v.label))) return;
        kept.garage.push(v.id);
        keep();
        draw();
      };
      list.append(
        el('li', {}, el('div', {}, el('b', { textContent: own(v.label) }), el('small', { textContent: [other(v.label), WHAT[v.id]?.[lang() === 'th' ? 1 : 0], v.top ? `${v.top} ${t('kmh')}` : ''].filter(Boolean).join(', ') })), b), // prettier-ignore
      );
    }
    box.append(list);
  };
  draw();
}

// ---- things to do ----
export function todo(box, api) {
  const { now, offers } = api.jobs();
  if (now)
    box.append(
      el('div', { className: 'at-hand' }, el('b', { textContent: now.title }), el('p', { textContent: now.words }), el('button', { type: 'button', className: 'word', textContent: t('give_up'), onclick: () => (api.quit(), api.close()) })), // prettier-ignore
    );
  if (!now && !offers.some((o) => o.near)) box.append(el('p', { className: 'lead', textContent: t('no_jobs') }));
  const list = el('ul', { className: 'cards' });
  for (const o of offers) {
    const b = el('button', { type: 'button', className: 'main', textContent: o.button || t('accept') });
    b.onclick = () => (api.close(), o.start());
    list.append(
      el('li', {}, el('div', {}, el('b', { textContent: own(o.title) }), el('p', { textContent: own(o.about) }), el('small', { textContent: [o.far != null ? metres(o.far) : '', o.pay ? own(o.pay) : ''].filter(Boolean).join(', ') })), b), // prettier-ignore
    );
  }
  box.append(list);
}
