// Where to? Seven places down the length of the country, others every day (but always the river with its night of lanterns), written beside the map of all of Thailand with a line to each.
import { known, EVENINGS } from './known.js';
import { t, own, tongueOf } from './say.js';
import { el } from './panes.js';
import { today } from './save.js';
// from north to south, so that the lines to them do not cross; one of each row a day
const ROWS = [
  [
    'phu-chi-fa',
    'pai',
    'white-temple',
    'doi-suthep',
    'golden-triangle',
    'doi-inthanon',
    'mae-salong',
    'samoeng',
    'blue-temple',
    'doi-chiang-dao',
    'su-tong-pae',
  ],
  ['ping'],
  ['sukhothai', 'pha-sorn-kaew', 'hin-sam-wan', 'red-lotus', 'phu-kradueng', 'phu-thok'],
  ['ayutthaya', 'phanom-rung', 'khao-yai', 'kwai', 'lopburi', 'sam-phan-bok', 'pasak'],
  ['maeklong', 'sanctuary', 'amphawa', 'hua-hin', 'ko-chang', 'sam-roi-yot'],
  ['ko-tao', 'khao-sok', 'ko-samui', 'nang-yuan', 'ko-phangan'],
  ['phi-phi', 'railay', 'samet-nangshe', 'promthep', 'ko-panyi', 'maya-bay', 'ko-lipe', 'morakot'],
];
export function ofTheDay(date) {
  const n = Math.floor(Date.parse(date) / 864e5);
  return ROWS.map((r, i) => known.find((p) => p.id === r[(n + i * 3) % r.length]))
    .filter(Boolean)
    .sort((a, b) => b.N - a.N);
}
/** go(place): somebody has chosen; look(): another one is being looked at, the picture has to be drawn again */
export function wishes(go, look) {
  const box = el('div', { className: 'a-wish', role: 'group' }),
    list = ofTheDay(today());
  const W = {
    box,
    list,
    at: null, // the one that is being looked at
    words() {
      box.setAttribute('aria-label', t('where_to'));
      box.replaceChildren(
        ...list.map((p) => {
          const name = own({ en: p.name, th: p.th }),
            b = el('button', { type: 'button' }, el('b', { textContent: name, lang: tongueOf(name), className: EVENINGS.has(p.id) ? 'lit' : '' }), el('span', { textContent: own(p.line) })), // prettier-ignore
            on = () => W.see(p);
          b.onpointerenter = (e) => e.pointerType === 'mouse' && on();
          b.onfocus = on;
          b.onpointerleave = (e) => e.pointerType === 'mouse' && W.see(null);
          b.onclick = () => go(p);
          return b;
        }),
      );
    },
    see(p) {
      if (W.at === p) return;
      W.at = p;
      [...box.children].forEach((b, i) => b.classList.toggle('at', list[i] === p));
      look();
    },
    /** Each as level with its place as the others allow, so that the lines run straight across. y(place): its height on the screen */
    lay(y, H) {
      const B = [...box.children].filter(shown),
        P = list.filter((p, i) => shown(box.children[i]));
      if (row()) return void (box.style.height = '');
      const h = Math.max(...B.map((b) => b.offsetHeight)) + 6,
        top = Math.min(104, H * 0.16),
        low = H - 56,
        at = P.map((p) => y(p) - 16);
      for (let i = 0; i < at.length; i++) at[i] = Math.max(at[i], i ? at[i - 1] + h : top);
      for (let i = at.length - 1; i >= 0; i--) at[i] = Math.min(at[i], i < at.length - 1 ? at[i + 1] - h : low - h);
      B.forEach((b, i) => {
        const s = `translateY(${Math.round(at[i])}px)`;
        if (b.style.transform !== s) b.style.transform = s;
      });
    },
    /** Where the line to each begins: [place, x, y]. In a strip under the thumb there are no lines, only the light of the one in the middle */
    ends: () => (row() ? [] : [...box.children].map((b, i) => [list[i], shown(b) && b.firstChild.getBoundingClientRect()]).filter(([, r]) => r).map(([p, r]) => [p, r.right + 12, (r.top + r.bottom) / 2])), // prettier-ignore
  };
  // on a low screen two of them are left out, so that a thumb finds the others (play.css)
  const shown = (b) => b.offsetHeight > 0,
    row = () => getComputedStyle(box).flexDirection === 'row',
    middle = () => {
      if (!row()) return;
      const m = box.getBoundingClientRect().left + parseFloat(getComputedStyle(box).paddingLeft);
      let best = 0,
        d = 1e9;
      [...box.children].forEach((b, i) => {
        const l = Math.abs(b.getBoundingClientRect().left - m);
        if (l < d) ((d = l), (best = i));
      });
      W.see(list[best]);
    };
  box.addEventListener('scroll', middle, { passive: true });
  W.show = () => (W.see(null), middle());
  return W;
}
