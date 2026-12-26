// Two pages of the menu that belong to others: playing together (play.online) and clothes (play.hero). SEAMS.md says what they are asked for.
import { play } from '../index.js';
import { kept, keep } from './save.js';
import { t, own, metres } from './say.js';
import { el } from './panes.js';
const word = (w, f, cls = 'word') => el('button', { type: 'button', className: cls, textContent: w, onclick: f }),
  row = (a, ...b) => el('div', { className: 'row' }, el('span', { textContent: a }), ...b),
  text = (s, cls = '') => el('p', { className: cls, textContent: s });

export function together(box) {
  const O = play.online;
  const room = () => {
    // a room of one's own: whoever has the link is in it
    const head = el('h3', { textContent: t('room') });
    if (O.room) {
      const copy = word(
        t('copy_link'),
        async () => {
          const url = O.room.link;
          if (navigator.share && matchMedia('(pointer: coarse)').matches) return void navigator.share({ url }).catch(() => {});
          copy.textContent = await navigator.clipboard.writeText(url).then(
            () => t('copied'),
            () => url,
          );
        },
        'main',
      );
      const leave = word(t('leave_room'), () => (O.leaveRoom(), draw()));
      return [head, text(O.room.code, 'large code'), text(t('room_how')), el('div', { className: 'pick' }, copy, leave)];
    }
    const code = el('input', {
        type: 'text',
        className: 'code-in',
        maxLength: 9,
        autocomplete: 'off',
        spellcheck: false,
        placeholder: t('code'),
        'aria-label': t('code'),
      }),
      note = el('p', { className: 'note', hidden: true, textContent: t('bad_code') }),
      go = async () => ((await O.joinRoom(code.value)) === false ? (note.hidden = false) : draw());
    code.onkeydown = (e) => e.key === 'Enter' && go();
    const make = word(t('make_room'), async () => (await O.makeRoom(), draw()), 'main');
    return [head, text(t('room_what')), make, row(code, word(t('join'), go)), note];
  };
  const others = () => {
    if (!O.near.length) return [];
    const L = el('ul', { className: 'cards' });
    for (const p of [...O.near].sort((a, b) => a.d - b.d).slice(0, 20)) {
      const who = el('div', {}, el('b', { textContent: own(p.name) }), el('small', { textContent: metres(p.d) }));
      L.append(
        el(
          'li',
          {},
          who,
          word(t('hide_them'), () => (O.hide(p.id), draw())),
        ),
      );
    }
    return [el('h3', { textContent: t('near_you') }), L];
  };
  const riders = () => {
    if (!O.riders) return [];
    const g = el('div', { className: 'pick', role: 'group', 'aria-label': t('riders') });
    for (const k of ['all', 'friends', 'none']) {
      const b = el('button', { type: 'button', textContent: t('ride_' + k), 'aria-pressed': String(O.riders === k) });
      b.onclick = () => (O.setRiders(k), draw());
      g.append(b);
    }
    return [row(t('riders'), g)];
  };
  const draw = () => {
    const flip = el('button', { type: 'button', className: 'switch', role: 'switch', 'aria-checked': String(!!O.alone), 'aria-label': t('alone') }); // prettier-ignore
    flip.onclick = () => (O.setAlone(!O.alone), draw());
    const lead = O.alone ? t('alone_now') : !O.on ? t('not_there') : t('people_out', { n: O.many ?? O.near.length }),
      name = el(
        'span',
        { className: 'pick' },
        el('b', { textContent: own(O.name) }),
        word(t('another'), () => (O.rename(), draw())),
      );
    box.replaceChildren(
      text(lead, 'lead'),
      row(t('alone'), flip),
      ...(O.alone ? [] : [row(t('your_name'), name), ...riders(), ...room(), ...others()]),
    );
  };
  draw();
}

export function wardrobe(box) {
  const H = play.hero,
    list = el('div', { className: 'outfits' });
  for (const o of H.OUTFITS) {
    const b = el('button', { type: 'button', 'aria-pressed': String(kept.wear === o.id) }),
      doll = el('span', { className: 'doll' });
    b.append(doll, el('span', { textContent: own(o) }));
    b.onclick = () => {
      kept.wear = o.id;
      keep();
      H.look(o.look ?? o);
      for (const q of list.children) q.setAttribute('aria-pressed', String(q === b));
    };
    H.picture?.(o.look ?? o, 240)
      .then((c) => c && doll.append(c))
      .catch(() => {});
    list.append(b);
  }
  box.append(list);
}
