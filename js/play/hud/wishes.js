// Where to? Seven places down the length of the country, others every day, written beside the map of all of Thailand with a line to each.
import { known } from './known.js';
import { t, own, tongueOf } from './say.js';
import { el } from './panes.js';
import { today } from './save.js';
// from north to south, so that the lines to them do not cross; one of each row a day
const ROWS = [
  ['phu-chi-fa', 'white-temple', 'golden-triangle', 'mae-salong', 'blue-temple'],
  ['pai', 'doi-suthep', 'doi-inthanon', 'samoeng', 'doi-chiang-dao', 'su-tong-pae'],
  ['sukhothai', 'pha-sorn-kaew', 'hin-sam-wan', 'red-lotus', 'phu-kradueng', 'phu-thok'],
  ['ayutthaya', 'phanom-rung', 'khao-yai', 'kwai', 'lopburi', 'sam-phan-bok', 'pasak'],
  ['maeklong', 'sanctuary', 'amphawa', 'hua-hin', 'ko-chang', 'sam-roi-yot'],
  ['ko-tao', 'khao-sok', 'ko-samui', 'nang-yuan', 'ko-phangan'],
  ['phi-phi', 'railay', 'samet-nangshe', 'promthep', 'ko-panyi', 'maya-bay', 'ko-lipe'],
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
            b = el('button', { type: 'button' }, el('b', { textContent: name, lang: tongueOf(name) }), el('span', { textContent: own(p.line) })), // prettier-ignore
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
    /** Where the line to each begins: [place, x, y]. In a strip under the thumb there are no lines, only the light of the one in the middle */
    ends: () => (row() ? [] : [...box.children].map((b, i) => [list[i], b.firstChild.getBoundingClientRect()]).map(([p, r]) => [p, r.right + 12, (r.top + r.bottom) / 2])), // prettier-ignore
  };
  const row = () => getComputedStyle(box).flexDirection === 'row',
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
