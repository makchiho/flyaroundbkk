// Draws a mission. Whoever runs it (js/play/missions/) sets hud.story = { ui, who(id) -> { th, en }, say(), skip(), choose(i), pass(), quit(), done() };
// ui is the plain state described at the top of js/play/missions/engine.js, its texts are [Thai, English]. null when there is none.
import { t, clock, money, lang, tongueOf } from './say.js';
import { ARROWS } from './screen.js';
import { hands } from '../input.js';
const { min, max, PI } = Math,
  el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' }),
  // [Thai, English] or { th, en } or words
  own = (n) =>
    !n
      ? ''
      : typeof n === 'string'
        ? n
        : Array.isArray(n)
          ? n[lang() === 'th' ? 0 : 1] || n[0] || n[1]
          : n[lang()] || n.en || n.th || '',
  other = (n) => {
    if (!n || typeof n === 'string') return '';
    const s = Array.isArray(n) ? n[lang() === 'th' ? 1 : 0] : n[lang() === 'th' ? 'en' : 'th'];
    return s === own(n) ? '' : s || '';
  };
export function storyBoard(root, box) {
  const bars = el('div', 'h-wide'),
    title = el('div', 'h-title'),
    again = el('div', 'h-again'),
    meters = el('div', 'h-meters'),
    lane = el('div', 'h-beat'),
    card = el('div', 'h-card'),
    c = Object.assign(document.createElement('canvas'), { width: 0, height: 0 }),
    g = c.getContext('2d'),
    pass = el('button', 'word'),
    // on the glass a tune is played with four buttons under the thumbs, whose turn it is lights up
    strike = el('div', 'h-strike'),
    struck = ['left', 'up', 'right', 'use'].map((k) => {
      const b = el('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.setAttribute('aria-label', k === 'use' ? '●' : { left: '←', up: '↑', right: '→' }[k]);
      b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${k === 'use' ? '<circle cx="24" cy="24" r="9"/>' : `<path d="${ARROWS.straight}" transform="rotate(${{ left: -90, up: 0, right: 90 }[k]} 24 25)"/>`}</svg>`;
      b.onpointerdown = (e) => (e.preventDefault(), e.stopPropagation(), run?.press?.(k));
      strike.append(b);
      return [k, b];
    }),
    // a whole scene, away at one press: at the edge of the picture, where it lies over nobody
    skip = el('button', 'h-skip'),
    key = el('kbd'),
    gone = () => run?.skip();
  title.append(el('b'), el('span'), el('small'));
  pass.type = skip.type = 'button';
  skip.append(key, el('span'));
  skip.onclick = gone;
  bars.append(skip);
  again.append(el('b'), pass);
  again.setAttribute('role', 'status');
  lane.append(c, el('p'));
  root.append(bars, title, again, lane, strike, card);
  root.querySelector('.h-task').append(meters);
  let shown = null,
    was = '',
    run = null;
  pass.onclick = () => run?.pass();
  const on = (e, v) => e.classList.contains('on') !== !!v && e.classList.toggle('on', !!v),
    put = (e, s = '') => {
      if (e.textContent !== s) ((e.textContent = s), (e.lang = tongueOf(s)));
      e.hidden = !s;
    };
  // ---- cooking along: what is to be done comes from the right and has to be done when it meets the ring ----
  const beat = (b) => {
    on(lane, b);
    on(strike, b);
    if (!b) return;
    const w = c.clientWidth,
      h = c.clientHeight,
      s = min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * s)) ((c.width = Math.round(w * s)), (c.height = Math.round(h * s)));
    g.setTransform(s, 0, 0, s, 0, 0);
    g.clearRect(0, 0, w, h);
    const x0 = 46,
      y = h / 2,
      v = 150; // pixels a second
    g.strokeStyle = 'rgba(255,255,255,.7)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x0 + 26, y);
    g.lineTo(w, y);
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = '#fff';
    g.beginPath();
    g.arc(x0, y, 25, 0, 7);
    g.stroke();
    let next = null;
    for (const n of b.notes) {
      const x = x0 + (n.at - b.t) * v;
      if (x < -30 || x > w + 30) continue;
      if (!next && !n.hit && n.at > b.t - 0.25) next = n;
      g.globalAlpha = n.hit ? max(0, 1 - (b.t - n.at) * 3) : x < x0 - 30 ? 0.35 : 1;
      g.beginPath();
      g.arc(x, y, n.hit ? 25 + max(0, b.t - n.at) * 60 : 20, 0, 7);
      g.fillStyle = n.hit ? 'rgba(255,79,157,.6)' : '#ff4f9d';
      g.fill();
      g.save();
      g.translate(x, y);
      g.strokeStyle = g.fillStyle = '#fff';
      g.lineCap = g.lineJoin = 'round';
      if (n.key === 'use') {
        if (hands.kind === 'touch') {
          g.beginPath();
          g.arc(0, 0, 6, 0, 7);
          g.fill();
        } else {
          // a dot names no key
          g.font = '600 20px ' + getComputedStyle(lane).fontFamily;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(hands.kind === 'pad' ? 'X' : 'E', 0, 1);
        }
      } else {
        g.rotate({ left: -PI / 2, right: PI / 2, up: 0, down: PI }[n.key] || 0);
        g.scale(0.46, 0.46);
        g.translate(-24, -25);
        g.lineWidth = 5.5;
        g.stroke(new Path2D(ARROWS.straight));
      }
      g.restore();
      g.globalAlpha = 1;
    }
    put(lane.lastChild, next ? own(next) : '');
    for (const [k, e] of struck) on(e, next?.key === k && next.at - b.t < 0.6);
  };
  const result = (k) => {
    if (k === shown) return;
    shown = k;
    on(card, k);
    if (!k) return;
    const L = [],
      row = (a, b) => {
        const p = el('p');
        p.append(el('span', '', a), el('b', '', b));
        L.push(p);
      };
    if (k.with?.length) row(t('played_with'), k.with.map(own).join(', '));
    if (k.time) row(t('time_taken'), clock(k.time));
    if (k.best) row(t('best'), clock(k.best));
    for (const i of k.items || []) row(own(i), '');
    for (const [w, v] of [['new_stamp', k.stamp], ['new_ride', k.car], ['new_outfit', k.outfit], ['new_radio', k.radio]]) if (v) row(t(w), own(v)); // prettier-ignore
    const b = el('button', 'main', t('on_with_it'));
    b.type = 'button';
    b.onclick = () => run?.done?.();
    card.replaceChildren(
      el('small', '', t('done')),
      el('h3', '', own(k.name)),
      ...L,
      ...(k.baht ? [el('p', 'sum', money(k.baht))] : []),
      b,
    );
  };
  return {
    /** Once a frame. -> what stands at the side ({ title, words, clock }) or null */
    draw(story) {
      run = story;
      const u = story?.ui;
      on(bars, u?.wide);
      const away = !!u?.wide && !u.ask && !u.beat && (!!u.line || !!u.title);
      put(skip.lastChild, away ? t('skip') : '');
      put(key, !away || hands.kind === 'touch' ? '' : hands.kind === 'pad' ? 'B' : 'X');
      skip.hidden = !away;
      hands.skip = away ? gone : null;
      if (root.classList.contains('wide') !== !!u?.wide) root.classList.toggle('wide', !!u?.wide);
      on(title, u?.title);
      if (u?.title) {
        put(title.children[0], own(u.title));
        put(title.children[1], other(u.title));
        put(title.children[2], own(u.title.sub));
      }
      on(again, u?.again);
      if (u?.again) {
        put(again.firstChild, own(u.again));
        put(pass, u.again.pass ? t('pass_on') : '');
      }
      beat(u?.beat);
      result(u?.card || null);
      const M = (u?.meters || []).map((m) => m.id + Math.round(m.v * 50) + own(m)).join();
      if (M !== was) {
        was = M;
        on(meters, u?.meters.length);
        meters.replaceChildren(
          ...(u?.meters || []).map((m) => {
            const d = el('div', (m.bad ? m.v > 0.7 : m.v < 0.3) ? 'low' : '');
            d.append(el('span', '', own(m)), el('i'));
            d.lastChild.style.setProperty('--v', min(1, max(0, m.v)).toFixed(3));
            return d;
          }),
        );
      }
      if (!u) return null;
      const l = u.line,
        a = u.ask,
        who = (id) => (id ? own(story.who?.(id) || id) : '');
      if (l || a)
        box.show(
          {
            // (the lamp lights): nobody says that
            name: !a && l.who === 'crowd' && /^\(.*\)$/.test(l.en) ? '' : who((a || l).who),
            words: own(a || l),
            second: other(a || l),
            side: l?.side === 'radio' ? 'radio' : '',
            choices: a?.of.map(own),
            more: !a && l?.side !== 'radio',
          },
          (i) => (i < 0 ? story.say() : story.choose(a.of[i].i ?? i)),
        );
      if (!u.mission || u.wide || u.card) return null;
      return {
        title: own(u.mission.name),
        words: [own(u.goal), own(u.more)].filter(Boolean).join('\n'),
        clock: u.clock ? clock(u.clock.left) : '',
        late: !!u.clock && u.clock.left < 12,
        quit: false,
      };
    },
    marks: (story) => (story?.ui?.marks || []).map((m) => ({ E: m.E, N: m.N, kind: m.kind === 'ride' ? 'ride' : 'job', r: m.r, h: m.h, quiet: m.quiet, peak: m.kind === 'peak', y: m.y, floor: m.kind !== 'peak' && m.kind !== 'gate' && m.y !== undefined, name: own(typeof m.name === 'string' ? story.who?.(m.name) : m.name) })), // prettier-ignore
  };
}
