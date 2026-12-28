// The menu: large words over the darkened street, and beside them the page that was chosen. On a phone one after the other.
import { t, dress, onTongue } from './say.js';
import { el, settings, sky, passport, garage, todo } from './panes.js';
import { onHand, hands } from '../input.js';
const PAGES = { jobs: todo, passport, garage, sky, settings };
/** api = { resume, map, photo, overview, ... } what the pages may do, see index.js */
export function menu(api) {
  const root = el('div', { id: 'menu', className: 'sheet', hidden: true, role: 'dialog', 'aria-modal': 'true' }),
    nav = el('nav', { className: 'm-words' }),
    page = el('div', { className: 'm-page' }),
    title = el('h2', { tabIndex: -1 }),
    inner = el('div', { className: 'm-in' }),
    back = el('button', { type: 'button', className: 'm-back' });
  page.append(back, title, inner);
  root.append(nav, page);
  document.body.append(root);
  root.setAttribute('data-t-label', 'menu');
  let open = false,
    now = '';
  const WORDS = ['resume', 'map', 'stories', 'jobs', 'passport', 'garage', 'wardrobe', 'departures', 'together', 'radio', 'photo', 'sky', 'settings', 'overview', 'above']; // prettier-ignore
  const build = () => {
    nav.replaceChildren(
      ...WORDS.filter((w) => api.has(w)).map((w) => {
        const b = el('button', { type: 'button', textContent: t(w) });
        b.dataset.page = w;
        b.setAttribute('aria-current', String(w === now));
        b.onclick = () => (PAGES[w] || api.pages?.[w] ? go(w) : (hide(), api[w]()));
        return b;
      }),
    );
    back.textContent = t('menu');
    dress(root);
    root.setAttribute('aria-label', t('menu'));
  };
  // opened in the first seconds, while the stories and the trains are still on their way: their words come when they do
  let waits = 0;
  const grow = () => {
    if (WORDS.filter((w) => api.has(w)).length === nav.children.length) return;
    const was = nav.contains(document.activeElement) && document.activeElement.dataset.page;
    build();
    if (was) nav.querySelector(`[data-page=${was}]`)?.focus({ focusVisible: hands.kind !== 'touch' });
  };
  const go = (w) => {
    now = w;
    title.textContent = t(w);
    inner.replaceChildren();
    root.classList.add('on-page');
    page.scrollTop = 0; // only now: while it is hidden, as on a phone, it cannot be moved
    (PAGES[w] || api.pages[w])(inner, api);
    for (const b of nav.children) b.setAttribute('aria-current', String(b.dataset.page === w));
    title.focus({ preventScroll: true });
  };
  back.onclick = () => {
    const w = now;
    now = '';
    root.classList.remove('on-page');
    nav.querySelector(`[data-page=${w}]`)?.focus();
  };
  const hide = () => {
    if (!open) return;
    open = false;
    clearInterval(waits);
    root.hidden = true;
    api.shut();
  };
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return hide();
    }
    const L = [...root.querySelectorAll('button, input, [tabindex="0"]')].filter(
      (x) => !x.disabled && x.offsetParent && x.tabIndex >= 0,
    );
    if (e.key === 'Tab') {
      // the focus stays in here
      const i = L.indexOf(document.activeElement);
      if (e.shiftKey ? i <= 0 : i === L.length - 1) (e.preventDefault(), L[e.shiftKey ? L.length - 1 : 0].focus());
    } else if (/^Arrow(Up|Down)$/.test(e.key) && nav.contains(document.activeElement)) {
      e.preventDefault();
      const N = [...nav.children];
      N[(N.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + N.length) % N.length].focus();
    }
  });
  root.addEventListener('pointerdown', (e) => e.target === root && hide());
  // a gamepad walks through the words
  onHand('pad', (i) => {
    if (!open) return;
    const L = [...root.querySelectorAll('button, input')].filter((x) => !x.disabled && x.offsetParent),
      at = L.indexOf(document.activeElement);
    if (i === 12 || i === 14) L[(at - 1 + L.length) % L.length].focus();
    else if (i === 13 || i === 15) L[(at + 1) % L.length].focus();
    else if (i === 0) document.activeElement?.click?.();
    else if (i === 1) root.classList.contains('on-page') && innerWidth < 760 ? back.click() : hide();
    else if (i === 9) hide();
  });
  onTongue(() => {
    if (!open) return;
    const w = now;
    build();
    if (w) go(w);
  });
  return {
    get open() {
      return open;
    },
    hide,
    show(w = '') {
      if (open) return w ? go(w) : undefined;
      open = true;
      root.hidden = false;
      now = '';
      root.classList.remove('on-page');
      page.classList.remove('gone');
      title.textContent = '';
      inner.replaceChildren();
      build();
      waits = setInterval(grow, 500);
      if (w) go(w);
      else nav.firstElementChild?.focus({ focusVisible: hands.kind !== 'touch' });
    },
  };
}
