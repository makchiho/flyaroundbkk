// Puts the city's own words into the page (index.html is written for Bangkok; tools/html.mjs does the same beforehand, for the first
// moment and for search engines).
import { CITY } from './city.js';
import { DUSK, ll, isLonLat } from './place.js';
const all = (q, f) => document.querySelectorAll(q).forEach(f);
document.title = CITY.title || CITY.name;
document.querySelector('meta[name=description]').content =
  CITY.about || `${CITY.name} as a 3D model that you fly through in the browser.`;
all('[data-city]', (e) => (e.textContent = CITY[e.dataset.city] || (e.dataset.city === 'land' ? CITY.name : '')));
// whoever follows a link to a place reads its name there
const begin = document.querySelector('#load small'),
  spot = [...(CITY.spots || []), ...(CITY.more || [])].find((q) => '#' + q[0] === location.hash),
  at = (new URLSearchParams(location.search).get('at') || '').split(',').map(Number);
if (begin && at.length > 1 && at.every(Number.isFinite)) {
  const [x, z] = isLonLat(at[0], at[1]) ? ll(at[0], at[1]) : at;
  begin.textContent = '';
  if (CITY.country)
    import('./play/hud/desk.js')
      .then(({ desk }) => desk.where(x, -z))
      .then((w) => (begin.textContent = [w?.district?.[0], w?.province?.[0]].filter(Boolean).join(', ')))
      .catch(() => {}); // then without a name
} else if (begin && spot) begin.textContent = spot[1];
document.getElementById('c').setAttribute('aria-label', `3D view of ${CITY.land || CITY.name}`);
document.getElementById('q').setAttribute('aria-label', `Find a place in ${CITY.land || CITY.name}`);
document.getElementById('whereTh').lang = CITY.lang || '';
document.getElementById('time').value = DUSK;
// paragraphs about hand-made parts, and those for a city without them
all('[data-extras]', (e) => (e.hidden = e.dataset.extras !== (CITY.extras || 'none')));
// the picture behind the loading bar
if (!CITY.cover) all('#load img, #load video', (e) => e.remove());
else all('#load img', (e) => e.getAttribute('src') !== CITY.cover && (e.src = CITY.cover));
document.getElementById('sources').prepend(
  ...(CITY.credits || []).map((t) => {
    const l = document.createElement('li');
    l.textContent = t;
    return l;
  }),
);
if (CITY.support) {
  const a = document.createElement('a');
  a.id = 'coffee';
  a.href = CITY.support;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = 'Buy me a coffee';
  document.getElementById('credits').prepend(a);
}
