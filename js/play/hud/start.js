// The beginning: a few words over the living scene. Nothing waits for them; the opening flight goes on until somebody chooses. They stand there
// as soon as the city does (js/ui.js), long before the last of the game has come: what is pressed by then is done when it can be.
import { t, dress, onTongue } from './say.js';
import { kept } from './save.js';
import { back } from '../../again.js';
let box = null,
  can = null, // what the words do, once the game is there
  wish = null; // the button that was pressed before
export function early() {
  if (box) return box;
  box = document.createElement('div');
  box.id = 'go';
  box.hidden = back?.mode === 'foot' || back?.mode === 'drive'; // the choice has been made already
  box.setAttribute('role', 'group');
  const words = ['walk', 'drive', 'fly', 'anywhere'];
  if (kept.last && Math.hypot(kept.last[0], kept.last[1]) > 30000) words.push('go_on');
  for (const word of words) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.t = word;
    b.textContent = t(word);
    if (word === 'go_on') b.className = 'small';
    b.onclick = () => {
      b.blur();
      for (const o of box.querySelectorAll('button')) o.classList.toggle('chosen', o === b);
      if (can) go(b);
      else wish = b;
    };
    box.append(b);
  }
  // not in the page's bar, which fades when nobody moves: these stay until somebody has chosen
  document.getElementById('dock')?.after(box);
  onTongue(() => dress(box));
  return box;
}
// on the way there; afterwards they are all alike again, for whoever comes back to the view from above
const go = (b) => Promise.resolve(can[b.dataset.t]()).finally(() => setTimeout(() => b.classList.remove('chosen'), 1500));
/** does: { walk, drive, fly, anywhere, go_on } -> what each word does; wheels(): is there something to drive? */
export function start(does, wheels) {
  early();
  can = does;
  // no word for driving where there is nothing to drive
  const drive = box.querySelector('[data-t=drive]'),
    there = () => {
      drive.hidden = !wheels();
      if (drive.hidden) return void setTimeout(there, 500);
      if (wish === drive) ((wish = null), go(drive));
    };
  if (wish && wish !== drive) {
    const b = wish;
    wish = null;
    go(b);
  }
  there();
  return box;
}
