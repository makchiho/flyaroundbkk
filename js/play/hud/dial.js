// The radio, as the glass of an old tuner: a strip from 88 to 108 with a needle that glides to the station while the sound itself hisses.
// Under the speed for a few seconds after somebody has turned the knob; on glass it stays, small, because a thumb needs something to touch;
// large in the menu, where it can be dragged. The music is js/play/radio/; which station, how loud and on or off are kept in save.js.
import { play } from '../index.js';
import { onHand } from '../input.js';
import { kept, keep } from './save.js';
import { t, own, lang } from './say.js';
import { el } from './panes.js';
const { abs, exp, min, max, round } = Math,
  FROM = 87,
  TO = 109, // megahertz at the ends of the glass
  OFF = 108.6, // where the needle rests when it is off
  SHOWN = 5; // seconds
// a story gives a station that is below every scale: the needle stands at the very edge of the glass for it
const EDGE = 87.4,
  share = (at) => (max(at, EDGE) - FROM) / (TO - FROM);
/** The place on the glass nearest to a point 0..1 of it: a station's number in L, or -1 for off, beyond the last one */
export function nearest(L, x) {
  const at = FROM + x * (TO - FROM);
  let best = -1,
    d = abs(OFF - at);
  L.forEach((s, i) => {
    const e = abs(max(s.at, EDGE) - at);
    if (e < d) ((d = e), (best = i));
  });
  return best;
}
/** The next station along the glass; after the last one comes off (-1), and after that the first */
export function along(L, now, d) {
  const order = [...L.keys()].sort((a, b) => L[a].at - L[b].at);
  order.push(-1);
  return order[(order.indexOf(now) + d + order.length) % order.length];
}

// the glass: ticks for every half, numbers for every fourth
function glass() {
  const W = 220,
    x = (at) => (share(at) * W).toFixed(1);
  let fine = '',
    long = '',
    nums = '';
  for (let f = 88; f <= 108; f += 0.5) {
    const whole = f % 4 === 0;
    if (whole) ((long += `M${x(f)} 0V9`), (nums += `<text x="${x(f)}" y="21">${f}</text>`));
    else fine += `M${x(f)} 0V${f % 1 ? 3 : 5}`;
  }
  const e = el('span', { className: 'glass' });
  e.innerHTML = `<svg viewBox="0 0 ${W} 24" aria-hidden="true"><path class="fine" d="${fine}"/><path d="${long}"/>${nums}</svg><i class="needle"></i>`;
  const needle = e.lastElementChild;
  return { e, needle, put: (at) => needle.style.setProperty('--x', (share(at) * 100).toFixed(2) + '%') };
}
/** What stands beside it: the name in its own tongue, then the one for readers of the other, then the song */
function words(now) {
  if (!now) return [t('radio_off'), '', ''];
  const th = lang() === 'th',
    title = (th && now.titleTh) || now.title,
    by = (th && now.byTh) || now.by;
  return [now.th, th ? '' : now.station, [title, by].filter(Boolean).join(th ? ' · ' : ', ')];
}

export function dial({ S, ctx }) {
  const radio = () => ctx.mods?.sound?.radio,
    list = () => radio()?.list || [],
    snd = () => document.getElementById('snd'),
    heard = () => snd()?.getAttribute('aria-pressed') !== 'false',
    big = glass(),
    text = el('span', { className: 'names' }, el('b', { lang: 'th' }), el('span'), el('small')),
    box = el('button', { type: 'button', className: 'h-radio', tabIndex: -1 }, text, big.e);
  S.root.append(box);
  let needle = OFF,
    till = 0,
    due = 0,
    page = null; // the large one in the menu, while it is open
  const at = () => {
      const R = radio(),
        i = list().findIndex((s) => s.id === kept.set.station);
      if (i >= 0 || !R?.playing) return i; // -1: none of them
      kept.set.station = R.list[R.station].id; // a story has put another one in its place
      return R.station;
    },
    now = () => (kept.set.radio ? at() : -1),
    aim = () => max(EDGE, list()[now()]?.at ?? OFF),
    // a car has loudspeakers; everywhere else it is the telephone in the pocket
    where = () => (!play.ride || /cycle|scooter|bike|boat|longtail|jetski/.test(play.ride.kind || '') ? 'phone' : 'car');
  function set(i, show = true) {
    const R = radio();
    if (!R) return;
    if (i >= 0 && show && !heard()) snd()?.click(); // whoever turns the knob wants to hear something
    kept.set.radio = i >= 0;
    if (i >= 0) kept.set.station = R.list[i].id;
    keep();
    R.volume(kept.set.loud);
    if (i < 0) R.off();
    else {
      if (R.station !== i || !R.playing) R.tune(i);
      if (!R.playing || R.where !== where()) R.on(where());
    }
    box.setAttribute(
      'aria-label',
      `${t('radio')}: ${list()[i] ? own({ en: list()[i].name, th: list()[i].th }) : t('radio_off')}`,
    );
    if (show) ((till = performance.now() + SHOWN * 1000), S.tell(words(i >= 0 ? { ...list()[i], station: list()[i].name } : null).filter(Boolean).join(', '))); // prettier-ignore
    due = 0;
  }
  const turn = (d) => set(along(list(), now(), d));
  onHand('radio', turn);
  box.onclick = () => turn(1);
  // getting in: it plays what it played last time. Getting out: silence, unless it was the telephone all along
  play.on('ride', (r) => {
    const R = radio();
    if (!R) return;
    if (r && kept.set.radio && !r.guest)
      (set(max(0, at() < 0 ? list().findIndex((s) => !s.gift) : at()), false),
        (till = heard() ? performance.now() + SHOWN * 1000 : 0));
    else if (!r && R.where === 'car') R.off();
  });
  // the needle: quick at first, then settling, like a cord on a wheel
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function draw(dt, clock) {
    const R = radio(),
      goal = aim();
    needle = calm.matches ? goal : needle + (goal - needle) * (1 - exp(-dt * 7));
    if (abs(goal - needle) < 0.02) needle = goal;
    if (needle !== draw.was) ((draw.was = needle), big.put(needle), page?.put(needle));
    if (clock < due) return;
    due = clock + 250;
    const on = !!R && clock < till,
      playing = !!R?.playing,
      w = words(R?.now());
    [...text.children].forEach((e, i) => S.write(e, w[i]));
    S.show(box, on);
    box.classList.toggle('rest', !on && !!R && !!play.ride && !play.ride.guest); // what a phone keeps to touch
    box.classList.toggle('lit', playing);
    S.root.classList.toggle('tuning', on);
    page?.words(w, playing);
  }
  /** The page of the menu: the same glass, large enough for a finger, and how loud */
  function pane(root) {
    const g = glass(),
      name = el('p', { className: 'r-name' }, el('b', { lang: 'th' }), el('span'), el('small')),
      loud = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: kept.set.loud, 'aria-label': t('loud') }),
      knob = el('div', { className: 'r-glass', tabIndex: 0, role: 'slider', 'aria-label': t('radio'), 'aria-valuemin': 88, 'aria-valuemax': 108 }, g.e); // prettier-ignore
    const sw = el('button', { type: 'button', className: 'main r-switch' });
    sw.onclick = () => (radio()?.playing ? set(-1) : set(max(0, at() < 0 ? list().findIndex((s) => !s.gift) : at())));
    let down = false,
      over = null;
    const point = (e) => {
      const r = g.e.getBoundingClientRect(),
        i = nearest(list(), max(0, min(1, (e.clientX - r.left) / r.width)));
      if (i !== over) set((over = i));
    };
    knob.onpointerdown = (e) => ((down = true), (over = null), knob.setPointerCapture(e.pointerId), point(e));
    knob.onpointermove = (e) => down && point(e);
    knob.onpointerup = knob.onpointercancel = () => (down = false);
    knob.onkeydown = (e) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) (e.preventDefault(), e.stopPropagation(), turn(d));
    };
    loud.oninput = () => ((kept.set.loud = +loud.value), radio()?.volume(kept.set.loud), keep());
    // a dot for every station, so that one sees that there is something to find
    for (const s of list()) g.e.append(el('u', { style: `--x:${(share(s.at) * 100).toFixed(2)}%` }));
    root.append(name, sw, knob, el('div', { className: 'row' }, el('span', { textContent: t('loud') }), loud));
    page = {
      put: g.put,
      words(w, lit) {
        if (!root.isConnected || !name.isConnected) return void (page = null);
        [...name.children].forEach((e, i) => e.textContent !== w[i] && (e.textContent = w[i]));
        const say = t(lit ? 'radio_stop' : 'radio_start');
        if (sw.textContent !== say) sw.textContent = say;
        knob.classList.toggle('lit', lit);
        knob.setAttribute('aria-valuenow', round(aim() * 10) / 10);
        knob.setAttribute('aria-valuetext', w.filter(Boolean).join(', '));
      },
    };
    g.put(needle);
    due = 0;
    draw(0, performance.now());
  }
  return { draw, pane, turn, get page() { return page; } }; // prettier-ignore
}
