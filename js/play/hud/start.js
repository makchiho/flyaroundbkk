// The beginning: three words over the living scene. Nothing waits for them; the opening flight goes on until somebody chooses.
import { t, dress, onTongue } from './say.js';
import { el } from './panes.js';
import { kept } from './save.js';
export function start({ walk, drive, fly, anywhere, goOn, can }) {
  const box = el('div', { id: 'go', role: 'group' }),
    add = (word, f) => {
      const b = el('button', { type: 'button' });
      b.dataset.t = word;
      b.textContent = t(word);
      b.onclick = () => {
        b.blur();
        for (const o of box.querySelectorAll('button')) o.classList.toggle('chosen', o === b);
        // on the way there; afterwards they are all alike again, for whoever comes back to the view from above
        Promise.resolve(f()).finally(() => setTimeout(() => b.classList.remove('chosen'), 1500));
      };
      box.append(b);
      return b;
    };
  add('walk', walk);
  // no word for driving before there is something to drive
  const wheels = add('drive', drive),
    there = () => (wheels.hidden = !can.drive()) && setTimeout(there, 500);
  there();
  add('fly', fly);
  add('anywhere', anywhere);
  if (kept.last && Math.hypot(kept.last[0], kept.last[1]) > 30000) add('go_on', goOn).className = 'small';
  // not in the page's bar, which fades when nobody moves: these stay until somebody has chosen
  document.getElementById('dock')?.after(box);
  onTongue(() => dress(box));
  return box;
}
