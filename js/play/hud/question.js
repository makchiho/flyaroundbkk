// While the menu or the map is open the street behind it is covered, and with it what a friend asks: may I come, may I ride along. So it is asked on
// top of them as well: whoever has just sent the link of their room is still in the menu when the friend arrives.
import { play } from '../index.js';
import { t, own } from './say.js';
import { el } from './panes.js';
/** covered: -> true while the menu or the map is open; shut: closes it, so that one sees who comes */
export function question(covered, shut) {
  const words = el('p', { role: 'status' }),
    yes = el('button', { type: 'button', className: 'main' }),
    no = el('button', { type: 'button', className: 'word' }),
    box = el('div', { className: 'asked', hidden: true }, words, el('span', { className: 'pick' }, no, yes));
  let now = null;
  const look = () => {
    const q = (covered() && play.online?.asks) || null;
    if (q === now) return;
    now = q;
    box.hidden = !q;
    if (!q) return;
    words.textContent = own(q.words); // with their name in it
    yes.textContent = t('yes');
    no.textContent = t('no');
    // inside the sheet, or the keys and the reader's voice would not get to it
    document.querySelector('.sheet:not([hidden])')?.append(box);
  };
  const say = (v) => {
    const q = now;
    if (q && q === play.online?.asks) q.answer(v);
    look();
    if (v && q?.visit) shut();
  };
  yes.onclick = () => say(true);
  no.onclick = () => say(false);
  setInterval(look, 400);
  return { look };
}
