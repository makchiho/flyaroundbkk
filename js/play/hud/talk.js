// Words that somebody says, and what one can answer. The same box serves the people in the street, the missions and other players' phrases:
//   box.show({ name, words, second, side, choices: [words, ...], more }, pick)   pick(i) for an answer, pick(-1) for "go on"
//   box.show(null)
// Answers can be touched, or taken with 1 to 4, with the arrows and E, or on a gamepad; the mouse stays where it is.
import { hands } from '../input.js';
import { t, tongueOf } from './say.js';
const el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
export function talkBox(root) {
  const box = el('div', 'h-talk'),
    who = el('b', ''),
    words = el('p', 'said'),
    second = el('p', 'also'),
    list = el('div', 'answers'),
    more = el('button', 'more');
  more.type = 'button';
  box.setAttribute('role', 'log');
  box.append(who, words, second, list, more);
  root.append(box);
  let now = '',
    answers = '',
    at = 0,
    n = 0,
    pick = null,
    can = false;
  const light = () => [...list.children].forEach((b, i) => b.classList.toggle('at', i === at));
  const choose = (what) => {
    if (n) {
      if (what === 'down' || what === 'up') return ((at = (at + (what === 'down' ? 1 : n - 1)) % n), light(), true);
      const i = what === 'ok' ? at : what - 1;
      if (i >= 0 && i < n) return (pick?.(i), true);
      return typeof what === 'number';
    }
    if (what === 'ok' && can) return (pick?.(-1), true);
    return false;
  };
  more.onclick = () => pick?.(-1);
  const put = (e, s = '') => {
    if (e.textContent !== s) ((e.textContent = s), (e.lang = tongueOf(s)));
    e.hidden = !s;
  };
  return {
    show(o, f) {
      const key = o ? [o.name, o.words, o.second, o.side].join('|') : '';
      pick = f;
      if (key !== now) {
        now = key;
        box.classList.toggle('on', !!o);
        if (o) {
          put(who, o.name);
          put(words, o.words);
          put(second, o.second);
          box.dataset.side = o.side || '';
        }
      }
      const A = (o?.choices || []).join('|');
      if (A !== answers) {
        answers = A;
        n = o?.choices?.length || 0;
        at = 0;
        list.replaceChildren(
          ...(o?.choices || []).map((c, i) => {
            const b = el('button', ''),
              k = document.createElement('kbd');
            b.type = 'button';
            k.textContent = i + 1;
            b.append(k, c);
            b.onclick = () => pick?.(i);
            return b;
          }),
        );
        light();
      }
      can = !!o?.more && !n;
      put(more, can ? t('go_on_talk') : '');
      hands.choose = o && (n || can) ? choose : null;
    },
  };
}
