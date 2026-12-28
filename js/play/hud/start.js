// The beginning: a few words over the living scene, and with whom: everybody who is online, or nobody. The country is free to roam; the stories are in
// the menu, and here only for whoever has begun one. Nothing waits for the words; the opening flight goes on until somebody chooses. They stand there
// as soon as the city does (js/ui.js), long before the last of the game has come: what is pressed by then is done when it can be.
import { OPENINGS } from '../missions/openings.js';
import { t, own, dress, onTongue } from './say.js';
import { kept } from './save.js';
import { load } from '../missions/save.js';
import { back } from '../../again.js';
import { START, LANE } from '../spot.js';
import { hurry } from '../solid.js';
import { awaited } from '../../hooks.js';
import { camera } from '../../engine.js';
import { toCountry, toScene } from '../../land/frame.js';
let box = null,
  can = null, // what the words do, once the game is there
  there = {}, // of those that need more than that: is it there yet? { story, drive } -> () => boolean
  wish = null; // the button that was pressed before
const LATE = ['story', 'drive'];
// Whoever has begun a story finds the word "Story", which goes on with it
const begun = () => {
  const s = load();
  return !!s.at || Object.keys(s.done).length > 0;
};
// Where the first walk over Siam begins is known when it is asked for: what is to stand there is built from that moment on, not only once the rest
// of the game has come. (Whoever goes on foot takes this over, js/play/index.js)
let ahead = null;
function prepare(b) {
  const [E, N] = toCountry(camera.position.x, camera.position.z);
  if (ahead && awaited.at === ahead) awaited.at = null;
  ahead = null;
  const to = { walk: START, drive: LANE }[b?.dataset.go];
  if (!to || awaited.at || Math.hypot(E - to[0], N - to[1]) > 1500) return;
  const [x, z] = toScene(to[0], to[1]),
    mine = (awaited.at = ahead = { x, z });
  // the ground too, and all one could walk or drive into, while the game itself is still being set up
  const firm = () => {
    if (awaited.at !== mine) return;
    hurry(x, z, 34, awaited.most / 2);
    requestAnimationFrame(firm);
  };
  firm();
  // (whatever may have come of it: nothing is held back for longer than this)
  setTimeout(() => ahead && awaited.at === ahead && (awaited.at = null), 15000);
}
function press(b) {
  prepare(b);
  if (b) join();
  for (const o of box.querySelectorAll('button[data-go]')) {
    o.classList.toggle('chosen', o === b);
    delete o.dataset.says;
  }
  // in the very next picture they read under the word that it was heard, and what is being done for them
  if (b) b.dataset.says = t('wait_' + b.dataset.go);
}
const pictureOf = (o) => new URL('../../../' + o.picture, import.meta.url).href,
  inTongue = ([th, en]) => own([en, th]); // there Thai comes first

// ---- with everybody who is online, or alone ----
// Everybody meets in one Thailand; whoever would rather not presses "Singleplayer", and it is remembered (js/play/online/index.js keeps it under this name)
let solo = (() => {
    try {
      return !!JSON.parse(localStorage.getItem('flyaround.online'))?.alone;
    } catch {
      return false; // private windows have no memory
    }
  })(),
  waiting = false; // one of the words was pressed
const company = () => {
  if (new URLSearchParams(location.search).get('online') === 'no') return;
  const e = document.createElement('div'),
    note = document.createElement('p'),
    B = ['multi', 'alone'].map((word) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.t = word;
      b.onclick = () => {
        solo = word === 'alone';
        // no line is opened here, only when one goes in; an open one is closed at once
        const O = can?.friends();
        if (O && (solo || O.met)) O.setAlone(solo);
        show();
      };
      return b;
    }),
    show = () => {
      for (const b of B) ((b.textContent = t(b.dataset.t)), b.setAttribute('aria-pressed', String((b.dataset.t === 'alone') === solo)));
      note.textContent = t(solo ? 'single_what' : 'multi_what');
    };
  e.className = 'company';
  e.setAttribute('role', 'group');
  e.append(...B, note);
  show();
  onTongue(show);
  return e;
};
/** One goes in: from now on the others see one, unless one wants to be alone. The company may still be on its way here */
function join() {
  const O = can?.friends(); // undefined: not here yet; null: there is none in this copy of the game
  if (O === undefined) return void (waiting || ((waiting = true), wait()));
  if (!O) return;
  if (solo) O.setAlone(true);
  else if (O.alone) O.meet();
}
const wait = () => (can?.friends() === undefined ? setTimeout(wait, 300) : join());
// Come by a friend's link (#room=...): that comes first, and stands where the stories would. It says how it stands until one is with them
const LINK = /^#(room|meet)=[\w-]{6,}/;
let invite = null;
function invited() {
  if (!LINK.test(location.hash)) return;
  const words = document.createElement('p'),
    b = document.createElement('button');
  invite = document.createElement('div');
  invite.className = 'invite';
  invite.setAttribute('role', 'status');
  b.type = 'button';
  invite.append(words, b);
  box.prepend(invite);
  box.classList.add('invited');
  let pressed = false,
    on = 0; // since when the line stands: who is in the room is known a moment later
  const say = (w, yes, f) => {
    if (words.textContent !== w) words.textContent = w;
    b.hidden = !yes;
    if (yes && b.textContent !== yes) b.textContent = yes;
    b.onclick = f;
  };
  const look = () => {
    const O = can?.friends(), // undefined: not here yet; null: there is no company in this copy of the game
      gone = O === null || (O && !O.invited && !O.room);
    if (gone) {
      invite.remove();
      invite = null;
      return box.classList.remove('invited');
    }
    const near = O && !O.invited && O.near.find((p) => p.friend);
    if (O?.state !== 'on') on = 0;
    else on ||= performance.now();
    if (!O || O.invited) {
      say(t('first_room'), t(pressed ? 'wait_friend' : 'first_yes'), () => {
        pressed = !O;
        O ? can.together() : look();
      });
      if (O && pressed) ((pressed = false), can.together()); // pressed before the game was there
    } else if (O.asking) say(t('asked_to_come', { n: own(O.asking) }));
    else if (near) say(t('friend_here', { n: own(near.name) }), t('visit'), () => (O.visit(near.id), look()));
    else
      say(
        t(
          on && performance.now() - on > 4000
            ? 'friend_none'
            : ['full', 'closed', 'old'].includes(O.state)
              ? 'on_' + O.state
              : 'on_joining',
        ),
      );
    setTimeout(look, 400);
  };
  look();
}
export function early() {
  if (box) return box;
  box = document.createElement('div');
  box.id = 'go';
  box.hidden = back?.mode === 'foot' || back?.mode === 'drive'; // the choice has been made already
  box.setAttribute('role', 'group');
  const words = ['walk', 'drive', 'fly', 'anywhere'];
  if (kept.last && Math.hypot(kept.last[0], kept.last[1]) > 1000) words.push('go_on'); // (nearer than that Walk leads there)
  if (begun()) words.push('story');
  for (const word of words) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.go = b.dataset.t = word;
    b.textContent = t(word);
    if (word === 'go_on' || word === 'story') b.className = 'small';
    if (LATE.includes(word)) b.classList.add('later'); // it can be pressed from the first picture on, and is done when it can be
    b.onclick = () => {
      b.blur();
      press(b);
      wish = can && !b.classList.contains('later') ? null : b;
      if (!wish) go(b);
    };
    box.append(b);
  }
  const w = company();
  if (w) box.append(w);
  // not in the page's bar, which fades when nobody moves: these stay until somebody has chosen
  document.getElementById('dock')?.after(box);
  onTongue(() => dress(box));
  invited();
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
  const small = document.createElement('small');
  small.textContent = inTongue(o.line);
  p.append(inTongue(o.name), small);
  f.append(Object.assign(new Image(), { src: pictureOf(o), alt: '' }), p, document.createElement('i'));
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
