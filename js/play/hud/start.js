// The beginning: a few words over the living scene. Nothing waits for them; the opening flight goes on until somebody chooses. They stand there
// as soon as the city does (js/ui.js), long before the last of the game has come: what is pressed by then is done when it can be.
import { t, dress, onTongue } from './say.js';
import { kept } from './save.js';
import { back } from '../../again.js';
let box = null,
  can = null, // what the words do, once the game is there
  there = {}, // of those that need more than that: is it there yet? { story, drive } -> () => boolean
  wish = null; // the button that was pressed before
const LATE = ['story', 'drive'];
// a slow machine: whoever has waited four seconds reads under the word what is being done for them
const PATIENCE = 4000;
let slow = 0;
function press(b) {
  clearTimeout(slow);
  for (const o of box.querySelectorAll('button')) {
    o.classList.toggle('chosen', o === b);
    delete o.dataset.says;
  }
  if (b) slow = setTimeout(() => (b.dataset.says = t('wait_' + b.dataset.t)), PATIENCE);
}
export function early() {
  if (box) return box;
  box = document.createElement('div');
  box.id = 'go';
  box.hidden = back?.mode === 'foot' || back?.mode === 'drive'; // the choice has been made already
  box.setAttribute('role', 'group');
  const words = ['story', 'walk', 'drive', 'fly', 'anywhere'];
  if (kept.last && Math.hypot(kept.last[0], kept.last[1]) > 30000) words.push('go_on');
  for (const word of words) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.t = word;
    b.textContent = t(word);
    if (word === 'go_on') b.className = 'small';
    if (LATE.includes(word)) b.classList.add('later'); // in its place from the first picture on, dim until it can be had
    b.onclick = () => {
      b.blur();
      press(b);
      wish = can && !b.classList.contains('later') ? null : b;
      if (!wish) go(b);
    };
    box.append(b);
  }
  // not in the page's bar, which fades when nobody moves: these stay until somebody has chosen
  document.getElementById('dock')?.after(box);
  onTongue(() => dress(box));
  return box;
}
// on the way there; afterwards they are all alike again, for whoever comes back to the view from above
const go = (b) =>
  Promise.resolve(can[b.dataset.t]()).finally(() => setTimeout(() => b.classList.contains('chosen') && press(null), 1500));
/** does: { story, walk, drive, fly, anywhere, go_on } -> what each word does; ready: { story, drive } -> () => is it there yet? */
export function start(does, ready) {
  early();
  can = does;
  there = ready;
  look();
  return box;
}
function look() {
  let open = 0;
  for (const word of LATE) {
    const b = box.querySelector(`[data-t=${word}]`),
      late = !there[word]?.();
    b.classList.toggle('later', late);
    open += late;
  }
  // what was pressed before it could be had is done now
  if (wish && !wish.classList.contains('later')) {
    const b = wish;
    wish = null;
    go(b);
  }
  if (open) setTimeout(look, 300);
}
