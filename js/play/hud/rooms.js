// Pages of the menu that belong to others: playing together (play.online), who one is and wears (play.hero), stories (play.missions), trains and boats
// (play.transit). SEAMS.md says what they are asked for.
import { play } from '../index.js';
import { kept, keep } from './save.js';
import { t, own, other, metres, minutes } from './say.js';
import { el } from './panes.js';
import { changes, choose, looks, people, who, worn } from './who.js';
const word = (w, f, cls = 'word') => el('button', { type: 'button', className: cls, textContent: w, onclick: f }),
  row = (a, ...b) => el('div', { className: 'row' }, a instanceof Node ? a : el('span', { textContent: a }), ...b),
  text = (s, cls = '') => el('p', { className: cls, textContent: s });

// the picture somebody brings along, or null; one that does not come leaves no broken frame
const face = (p) => {
  if (!p.picture) return null;
  const img = el('img', { alt: '', decoding: 'async', width: 128, height: 128 });
  img.onerror = () => img.remove();
  img.src = p.picture;
  return img;
};

const STATES = new Set(['joining', 'full', 'closed', 'old', 'rooms']);
const flip = (name, on, f) => el('button', { type: 'button', className: 'switch', role: 'switch', 'aria-checked': String(!!on), 'aria-label': name, onclick: () => f(!on) }); // prettier-ignore
export function together(box, api) {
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
      return [head, text(O.room.code, 'large code'), text(t(O.room.open ? 'meet_here' : 'room_how'), 'note'), el('div', { className: 'pick' }, copy, leave)]; // prettier-ignore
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
    const make = word(t('make_room'), async () => (await O.makeRoom(), draw()), 'main'),
      meet = word(t('meet_here'), async () => (await O.makeRoom({ open: true }), draw()));
    return [
      head,
      text(t('room_what')),
      el('div', { className: 'pick' }, make, ...(O.world ? [meet] : [])),
      row(code, word(t('join'), go)),
      note,
    ];
  };
  const others = () => {
    const back = O.hidden ? [word(t('forgive'), () => (O.forgive(), draw()))] : [];
    if (!O.near.length) return back;
    const L = el('ul', { className: 'cards' });
    for (const p of [...O.near].sort((a, b) => a.d - b.d).slice(0, 20)) {
      const who = el('div', {}, el('b', { textContent: own(p.name) }), el('small', { textContent: metres(p.d) }));
      const go = p.friend && word(t('visit'), () => (api.close(), O.visit(p.id)));
      const away = word(t('hide_them'), () => (O.hide(p.id), draw()));
      L.append(el('li', {}, who, el('span', { className: 'pick' }, ...(go ? [go] : []), away)));
    }
    return [el('h3', { textContent: t('near_you') }), L, ...back];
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
  // before anybody meets anybody: what the others see of me, and how to get away from them. Only the button in here lets one in (O.meet)
  const first = () => {
    const H = play.hero,
      doll = el('span', { className: 'doll' }),
      done = (alone) => {
        kept.told.together = 1;
        keep();
        if (!alone) O.meet();
        // straight from the link: the first page says who is there and leads to them
        if (!alone && O.room && (play.mode === 'fly' || play.mode === 'map')) return api.close();
        if (alone) {
          if (O.invited) O.leaveRoom();
          O.setAlone(true);
        }
        draw();
        box.querySelector('button')?.focus({ preventScroll: true });
      };
    const made = H && face(who(H));
    if (made) doll.append(made);
    else
      H?.picture?.(H.outfit(), 240)
        .then((c) => c && doll.append(c))
        .catch(() => {});
    const name = el('p', {}, t('first_name') + ' ', el('b', { textContent: own(O.name) })),
      words = el('div', {}, text(t('first_figure')), name, text(t('first_text')), text(t('first_place')), text(t('first_leave')));
    const pick = el('div', { className: 'pick' }, word(t('first_yes'), () => done(false), 'main'), word(t('alone'), () => done(true))); // prettier-ignore
    box.replaceChildren(
      ...(O.invited ? [text(t('first_room'), 'lead')] : []),
      el('h3', { textContent: t('first_see') }),
      el('div', { className: 'myself' }, doll, words),
      pick,
    );
  };
  // how it stands; 'alone' though one wants company: the line is only just being opened
  const stand = () => {
    if (O.alone) return t('alone_now');
    const n = Math.max(0, (O.many ?? O.near.length + 1) - 1);
    if (O.on) return t(n === 1 ? 'person_out' : n ? 'people_out' : 'nobody_out', { n });
    return O.state === 'alone' ? t('on_joining') : STATES.has(O.state) ? t('on_' + O.state) : t('not_there');
  };
  let timer = 0,
    many = 0;
  const draw = () => {
    const lead = text(stand(), 'lead'),
      name = el(
        'span',
        { className: 'pick' },
        el('b', { textContent: own(O.name) }),
        word(t('another'), () => (O.rename(), draw())),
      );
    box.replaceChildren(
      lead,
      row(
        t('alone'),
        flip(t('alone'), O.alone, (v) => (v || O.met ? (O.setAlone(v), draw()) : first())),
      ),
      ...(O.alone ? [] : [...(O.world && !O.room ? [text(t('first_place'), 'note')] : []), row(t('your_name'), name), row(t('hear'), flip(t('hear'), !O.mute, (v) => (O.setMute?.(!v), draw()))), ...riders(), ...room(), ...others()]), // prettier-ignore
    );
    // it changes while one reads; the rest stays as it is, somebody may be typing a code
    clearInterval(timer);
    many = O.near.length;
    timer = setInterval(() => {
      if (!lead.isConnected) return clearInterval(timer);
      if (many !== O.near.length && !box.contains(document.activeElement)) return draw(); // somebody has come or gone
      if (lead.textContent !== stand()) lead.textContent = stand();
    }, 700);
  };
  if (O.invited || (!O.met && !kept.told.together)) first();
  else draw();
}

export function wardrobe(box) {
  const H = play.hero,
    faces = el('div', { className: 'people' }),
    list = el('div', { className: 'outfits' }),
    one = (o) => {
      const doll = el('span', { className: 'doll' });
      return { o, doll, b: el('button', { type: 'button' }, doll, el('span', { textContent: own(o) })) };
    },
    P = people(H).map(one),
    W = (H.OUTFITS || []).map(one),
    clothes = el('div', {}, el('h3', { textContent: t('clothes') }), list);
  // the old picture stays until the new one is there
  const draw = (q, look, size, how) =>
    H.picture?.(look, size, how)
      .then((c) => c && q.want === look && q.doll.replaceChildren(c))
      .catch(() => {});
  const show = () => {
    const me = who(H),
      on = worn(H);
    for (const q of P) q.b.setAttribute('aria-pressed', String(q.o === me));
    for (const q of W) q.b.setAttribute('aria-pressed', String(q.o === on));
  };
  // nothing is drawn for somebody who cannot change
  const dolls = () => {
    clothes.hidden = !changes(H);
    if (clothes.hidden) return;
    for (const q of W) draw(q, (q.want = looks(H, who(H), q.o)), 240);
  };
  for (const q of P) {
    q.b.onclick = () => {
      if (q.o === who(H)) return;
      choose(H, { who: q.o.id });
      show();
      dolls();
    };
    const made = face(q.o);
    if (made) q.doll.append(made);
    else draw(q, (q.want = looks(H, q.o, H.OUTFITS?.[0])), 220, { part: 'head' });
    faces.append(q.b);
  }
  for (const q of W) {
    q.b.onclick = () => (choose(H, { wear: q.o.id }), show());
    list.append(q.b);
  }
  faces.classList.toggle('only', !P.some((q) => changes(H, q.o)));
  show();
  dolls();
  box.append(faces, clothes);
}

// the missions one can play, as cards: those at hand first, those already told last
export function stories(box, api) {
  const list = el('ul', { className: 'cards' }),
    L = play.missions
      .list()
      .map((m, i) => ({ ...m, i }))
      .sort((a, b) => !!a.done - !!b.done || !!a.locked - !!b.locked || a.i - b.i),
    // the one that is being played: what is to be done in it, and the way out. It is kept, and goes on from there
    run = play.story?.run,
    left = play.story?.book?.s.at?.id;
  if (run && !run.over && !run.guest) {
    // (the stories write Thai first)
    const say = (w) => own(Array.isArray(w) ? { th: w[0], en: w[1] } : w);
    box.append(
      el('div', { className: 'at-hand' }, el('b', { textContent: say(run.mission.name) }), el('p', { textContent: say(run.ui.goal) }), word(t('leave_story'), () => (api.close(), play.story.quit()))), // prettier-ignore
    );
  }
  for (const m of L) {
    if (run && !run.over && m.id === run.mission.id) continue;
    const b = word(
      t(m.done ? 'again_story' : m.id === left ? 'go_on_talk' : 'begin'),
      () => (api.close(), m.start()),
      m.done ? 'word' : 'main',
    );
    b.disabled = !!m.locked;
    const words = el('div', {}, el('b', { textContent: own(m.name) }), el('p', { textContent: own(m.locked || m.line) }));
    words.append(el('small', { textContent: [own(m.part), m.far != null ? metres(m.far) : ''].filter(Boolean).join(', ') }));
    list.append(el('li', { className: m.done ? 'done' : '' }, words, b));
  }
  box.append(list);
}

// the next trains, boats and buses from the stations round here; on board, what one can ask for
export function departures(box, api) {
  const T = play.transit,
    aboard = T.menu?.() || [],
    near = T.around?.(play.me.x, play.me.z, 1500) || [];
  if (aboard.length) {
    const g = el('div', { className: 'pick' });
    for (const c of aboard) g.append(word(own(c.label), () => (api.close(), c.use()), 'main'));
    box.append(g);
  }
  for (const s of near.slice(0, 6)) {
    const rows = el('table', { className: 'board' }),
      next = T.board(s.id ?? s.en).slice(0, 6);
    for (const d of next) {
      const line = el('td', { textContent: own(d.name) || d.line }),
        to = el('td', {}, el('b', { textContent: own(d.to) }), ' ', el('small', { textContent: other(d.to) }));
      rows.append(el('tr', {}, to, line, el('td', { textContent: d.in < 45 ? t('leaving') : minutes(d.in) })));
    }
    if (next.length) box.append(el('h3', { textContent: own(s) }), rows);
  }
  // the page promises boats: where none leaves round here, the nearest pier and the way there
  if (!aboard.length || !T.riding?.()) {
    const pier = near.some((s) => s.q?.line.water) ? null : T.around?.(play.me.x, play.me.z, 40000).find((s) => s.q?.line.water);
    if (pier) {
      const go = word(t('take_me'), () => (api.close(), api.goal(pier.q.E, pier.q.N, pier)), 'main');
      go.setAttribute('aria-label', `${t('take_me')}: ${own(pier)}`);
      const boat = [
        el('h3', { textContent: t('next_boat') }),
        row(el('span', {}, el('b', { textContent: own(pier) }), ' ', el('small', { textContent: metres(pier.d) })), go),
      ];
      // after what can be done at once, before the long list of trains
      const list = box.querySelector('h3');
      list ? list.before(...boat) : box.append(...boat);
    }
  }
  if (!box.children.length) box.append(text(t('no_trains'), 'lead'));
}
