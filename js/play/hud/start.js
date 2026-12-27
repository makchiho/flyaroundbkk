// The beginning: three stories as pictures and a few words over the living scene. Nothing waits for them; the opening flight goes on until somebody chooses. They stand there
// as soon as the city does (js/ui.js), long before the last of the game has come: what is pressed by then is done when it can be.
import { t, own, dress, onTongue } from './say.js';
import { kept } from './save.js';
import { load } from '../missions/save.js';
import { back } from '../../again.js';
let box = null,
  can = null, // what the words do, once the game is there
  there = {}, // of those that need more than that: is it there yet? { story, drive } -> () => boolean
  wish = null; // the button that was pressed before
const LATE = ['story', 'drive'];
// The stories to begin with, by the id of the mission; the pictures lie in assets/openings/, 3:2, called after it. Whoever has begun one already
// finds the word "Story" instead, which goes on with it
const OPENINGS = [
  { id: 'bkk/sit', line: ['Dust the tuk-tuk. It takes off with you.', 'แค่ปัดฝุ่นตุ๊กตุ๊ก มันก็พาบิน'] },
  { id: 'side/saensaep', line: ['Canal boat or motorbike: who is faster?', 'เรือคลองกับวิน ใครเร็วกว่า'] },
  { id: 'side/phetchabun', line: ['Two tonnes of cabbage and no brakes', 'กะหล่ำสองตัน ไม่มีเบรก'] },
];
const begun = () => {
  const s = load();
  return !!s.at || Object.keys(s.done).length > 0;
};
// a slow machine: whoever has waited four seconds reads under the word what is being done for them
const PATIENCE = 4000;
let slow = 0;
function press(b) {
  clearTimeout(slow);
  for (const o of box.querySelectorAll('button')) {
    o.classList.toggle('chosen', o === b);
    delete o.dataset.says;
  }
  if (b) slow = setTimeout(() => (b.dataset.says = t('wait_' + b.dataset.go)), PATIENCE);
  far();
}
/** How far it is with what was pressed: the bar in the picture. The rest of the game comes in two parts, the interface and the stories */
function far() {
  const b = box.querySelector('.card.chosen');
  b?.style.setProperty('--of', there.story?.() ? 1 : can ? 0.7 : 0.35);
}
const pictureOf = (id) => new URL(`../../../assets/openings/${id.replace('/', '-')}.webp`, import.meta.url).href,
  card = ({ id, line }) => {
    const b = document.createElement('button'),
      i = document.createElement('img'),
      w = document.createElement('span');
    b.className = 'card';
    b.dataset.id = id;
    i.src = pictureOf(id);
    i.alt = '';
    i.width = 720;
    i.height = 480;
    i.draggable = false;
    const say = () => (w.textContent = own(line));
    say();
    onTongue(say);
    b.append(i, w);
    return b;
  };
export function early() {
  if (box) return box;
  box = document.createElement('div');
  box.id = 'go';
  box.hidden = back?.mode === 'foot' || back?.mode === 'drive'; // the choice has been made already
  box.setAttribute('role', 'group');
  const pictures = !begun(),
    words = [...(pictures ? OPENINGS : ['story']), 'walk', 'drive', 'fly', 'anywhere'];
  box.classList.toggle('pictures', pictures);
  if (kept.last && Math.hypot(kept.last[0], kept.last[1]) > 30000) words.push('go_on');
  const row = (cls) => box.appendChild(Object.assign(document.createElement('div'), { className: cls })),
    cards = pictures && row('cards'),
    ways = pictures ? row('ways') : box;
  for (const word of words) {
    const b = word.id ? card(word) : document.createElement('button');
    b.type = 'button';
    b.dataset.go = word.id ? 'story' : word;
    if (!word.id) {
      b.dataset.t = word;
      b.textContent = t(word);
    }
    if (word === 'go_on') b.className = 'small';
    if (LATE.includes(b.dataset.go)) b.classList.add('later'); // it can be pressed from the first picture on, and is done when it can be
    b.onclick = () => {
      b.blur();
      press(b);
      wish = can && !b.classList.contains('later') ? null : b;
      if (!wish) go(b);
    };
    (word.id ? cards : ways).append(b);
  }
  // not in the page's bar, which fades when nobody moves: these stay until somebody has chosen
  document.getElementById('dock')?.after(box);
  onTongue(() => dress(box));
  return box;
}
// on the way there; afterwards they are all alike again, for whoever comes back to the view from above
const go = (b) =>
  Promise.resolve(can[b.dataset.go](b.dataset.id)).finally(() =>
    setTimeout(() => b.classList.contains('chosen') && press(null), 1500),
  );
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
    const late = !there[word]?.();
    for (const b of box.querySelectorAll(`[data-go=${word}]`)) b.classList.toggle('later', late);
    open += late;
  }
  far();
  // what was pressed before it could be had is done now
  if (wish && !wish.classList.contains('later')) {
    const b = wish;
    wish = null;
    go(b);
  }
  if (open) setTimeout(look, 300);
}

/** A story that begins far off: its picture stays over the dark until the place stands. share: () => 0..1, ready: () => has it begun? */
export function meanwhile(id, share, ready) {
  const o = OPENINGS.find((q) => q.id === id);
  if (!o) return;
  const e = document.createElement('div'),
    f = document.createElement('div'),
    p = document.createElement('p'),
    from = performance.now();
  e.id = 'go-away';
  p.textContent = own(o.line);
  f.append(Object.assign(new Image(), { src: pictureOf(id), alt: '' }), p, document.createElement('i'));
  e.append(f);
  let of = 0.1; // (all may have come and still have to settle: it never says it is done before it is)
  const look = () => {
    // a minute at the most: whatever has gone wrong then is better seen than hidden
    if (ready() || performance.now() - from > 60000) {
      e.classList.add('gone');
      return void setTimeout(() => e.remove(), 900);
    }
    of = Math.max(of, Math.min(share(), 0.15 + 0.8 * (1 - Math.exp((from - performance.now()) / 9000))));
    e.style.setProperty('--of', of);
    setTimeout(look, 200);
  };
  document.body.append(e);
  look();
}
