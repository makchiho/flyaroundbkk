// The beginning: three words over the living scene. Nothing waits for them; the opening flight goes on until somebody chooses.
import { t } from './say.js';
import { el } from './panes.js';
import { kept } from './save.js';
export function start({ walk, drive, fly, goOn }) {
  const box = el('div', { id: 'go', role: 'group' }),
    add = (word, f) => {
      const b = el('button', { type: 'button' });
      b.dataset.t = word;
      b.textContent = t(word);
      b.onclick = () => (b.blur(), f());
      box.append(b);
      return b;
    };
  add('walk', walk);
  add('drive', drive);
  add('fly', fly);
  if (kept.last && Math.hypot(kept.last[0], kept.last[1]) > 30000) add('go_on', goOn).className = 'small';
  document.getElementById('dock')?.prepend(box);
  return box;
}
