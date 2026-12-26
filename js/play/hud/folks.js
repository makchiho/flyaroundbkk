// The people round you, as words on the screen: what they say in the street, what one can answer, the names of other players and what one
// can say to them. The people are js/th/folk/ (play.folk), the players js/play/online/ (play.online); either may be missing. SEAMS.md
import { play } from '../index.js';
import { onHand } from '../input.js';
import { t, own, other } from './say.js';
export function folks({ S, hud }) {
  const said = []; // what is in the air: { l, till }
  let last = null, // what was said last in the talk one is having
    asking = 0; // the list of phrases: 0 shut, 1 the groups, or a group of them
  const now = () => performance.now();
  play.on('say', (l) => {
    const w = play.folk?.with;
    if (w && (l.you || l.who === w.who)) return void (last = l);
    said.push({ l, till: now() + 1000 * (l.secs || 3.5) });
    if (said.length > 8) said.shift();
  });
  play.on('folk', (what) => what === 'bye' && (last = null));
  hud.over.add('say', () => {
    const L = [],
      n = now();
    for (let i = said.length - 1; i >= 0; i--) {
      const { l, till } = said[i],
        p = n < till && play.folk?.head?.(l.who);
      if (!p) said.splice(i, 1);
      else L.push({ x: p[0], y: p[1], z: p[2], words: l, kind: 'say', you: l.you, far: l.mood === 'shout' ? 45 : 26 });
    }
    return L;
  });
  const near = () => play.online?.near || [];
  hud.over.add('players', () =>
    near().map((p) => {
      const o = { E: p.E, N: p.N, y: p.y + 2.1 };
      return p.say
        ? { ...o, words: p.say, note: own(p.name), kind: 'say', you: p.friend, far: 80 }
        : { ...o, words: own(p.name), kind: p.friend ? 'name friend' : 'name', far: p.friend ? 400 : 45 };
    }),
  );
  // ---- to say something: first what kind of thing, then the thing. The same box as any other answer ----
  const say = document.createElement('button');
  say.type = 'button';
  say.className = 'h-say';
  say.dataset.tLabel = 'say_it';
  say.setAttribute('aria-label', t('say_it'));
  say.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 11h30v20H23l-9 8v-8H9z"/></svg>';
  const ask = () => (asking = asking || !play.online?.groups ? 0 : 1);
  say.onclick = ask;
  S.root.append(say);
  onHand('say', ask);
  const phrases = () => {
    const G = play.online.groups;
    if (asking === 1)
      return { name: t('say_it'), choices: [...G.map((g) => own(g.name)), t('close')], pick: (i) => (asking = G[i] || 0) };
    const g = asking;
    return {
      name: own(g.name),
      choices: g.say.map(own),
      pick(i) {
        asking = 0;
        play.online.say(g.say[i]);
      },
    };
  };
  let shown = false;
  return {
    /** Once a frame: what the box should show, or null */
    talk() {
      const some = near().length > 0;
      if (some !== shown) say.classList.toggle('on', (shown = some));
      if (!some) asking = 0;
      const w = play.folk?.with;
      if (w) {
        const mine = last?.you,
          L = w.ask || [];
        return {
          name: mine ? t('you') : [own(w.name), own(w.what)].filter(Boolean).join(', '),
          words: own(last),
          second: other(last),
          choices: mine ? [] : L.map(own),
          pick: (i) => L[i] && play.folk.answer(L[i].key),
        };
      }
      last = null;
      // somebody asks for something: to ride along, to race
      const q = play.online?.asks;
      if (q) return { name: own(q.name), words: own(q.words), choices: [t('yes'), t('no')], pick: (i) => q.answer(i === 0) };
      return asking ? phrases() : null;
    },
    marks: () => near().map((p) => ({ E: p.E, N: p.N, kind: p.friend ? 'friend' : 'other', colour: p.colour })),
  };
}
