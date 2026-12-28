// Page controls: flying, landmarks, search, clock, weather, tour, name labels, and when all of it should get out of the way.
import { Vector3 } from 'three';
import * as E from './engine.js';
import { quality } from './quality.js';
import { mods } from './mods.js';
import { hooks } from './hooks.js';
import { Stick } from './controls.js';
import { cover } from './clouds.js';
import { CITY } from './city.js';
import { START, DUSK, localTime } from './place.js';
import { SPOTS, MORE, PASSING, TOUR, places } from './spots.js';
import { O, home } from './land/frame.js';
import { t, onTongue } from './play/hud/say.js';
import { welcome } from './sky/welcome.js';
import { back } from './again.js';
const $ = (i) => document.getElementById(i),
  R = Math.PI / 180,
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  coarse = matchMedia('(pointer: coarse)').matches,
  body = document.body.classList;
export function ui(C, still = false) {
  const { bird, weather, lens } = mods;
  const view = (s) => ({
    x: s[3] - O.x,
    z: -s[4] - O.z,
    y: s[5],
    d: s[6] * (innerWidth < innerHeight ? 1.35 : 1),
    yaw: s[7] * R,
    pit: s[8] * R,
  });
  let cur = null,
    hourAnim = null,
    run = false,
    names = true,
    own = false, // the visitor has set the clock, so landmarks leave it alone
    ownSky = false; // and the same for the weather
  let memory = null;
  try {
    memory = localStorage;
  } catch {}
  const guest = welcome(memory, Date.now()), // fair weather and an afternoon for whoever sees this for the first time
    byClock = () => E.followClock(true, guest.hour(Date.now()));

  // ---- clock ----
  const fmt = (h) => {
    h = ((h % 24) + 24) % 24;
    const m = Math.round(h * 60) % 1440;
    return String((m / 60) | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  };
  const hour = (h) => {
    E.setHour(((h % 24) + 24) % 24);
  };
  // also when the hour goes by the clock that all players share
  hooks.hour.push((h) => {
    $('hm').textContent = fmt(h);
    $('time').value = h;
    $('time').setAttribute('aria-valuetext', fmt(h));
  });
  const toHour = (h, sec) => {
    if (calm || !sec) return hour(h);
    const a = E.hour;
    let d = h - a;
    if (d > 12) d -= 24;
    if (d < -12) d += 24;
    hourAnim = Math.abs(d) < 0.02 ? null : { a, d, t: 0, T: sec };
  };
  $('time').addEventListener('input', (e) => {
    own = true;
    hourAnim = null;
    if (run) toggleRun();
    hour(Math.min(23.99, +e.target.value));
  });
  $('now').onclick = () => {
    guest.wake();
    own = true;
    if (run) toggleRun();
    toHour(localTime(), 2);
    // once the sun has got there, however long that takes a slow machine, it goes with the clock
    hourAnim ? (hourAnim.then = () => E.followClock()) : E.followClock();
  };
  const toggleRun = () => {
    run = !run;
    $('run').setAttribute('aria-pressed', String(run));
    $('run').textContent = run ? 'Pause the day' : 'Run the day';
  };
  $('run').onclick = () => {
    own = true;
    hourAnim = null;
    toggleRun();
  };

  // ---- weather, one word each ----
  const skies = [...$('sky').children];
  const sky = (kind, sec) => {
    weather.set(kind, calm ? 0 : sec);
    for (const b of skies) {
      const on = b.dataset.k === kind;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
  };
  for (const b of skies)
    b.onclick = () => {
      ownSky = true;
      if (b.dataset.k === 'live') guest.end();
      sky(b.dataset.k, 7);
    };
  // out in the country it is the hour it is, with the weather of the place, the same for all players, unless the visitor has chosen
  mods.play?.play?.on('mode', (mode, was) => {
    if (mode === 'map' || mode === 'fly' || (was !== 'map' && was !== 'fly')) return;
    // (a story keeps its own hour and its own weather when one lands in it)
    const told = mods.play.play.story?.run;
    if (told && !told.over) return;
    if (!own) byClock();
    if (!ownSky) sky('live', 6);
  });
  // of a group of words of which one is on, the arrow keys pick the next
  const arrows = (group) => (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const b = group[(group.indexOf(document.activeElement) + d + group.length) % group.length];
    b.focus();
    b.click();
  };
  $('sky').addEventListener('keydown', arrows(skies));

  // ---- how sharp the picture is: a line of its own, there when it is asked for ----
  const sharp = [...$('quality').children],
    picked = (v) => {
      for (const b of sharp) {
        b.setAttribute('aria-checked', String(b.dataset.k === v));
        b.tabIndex = b.dataset.k === v ? 0 : -1;
      }
    };
  for (const b of sharp) b.onclick = () => quality.pick(b.dataset.k);
  picked(quality.now);
  quality.on(picked);
  $('quality').addEventListener('keydown', arrows(sharp));
  $('more').onclick = () => {
    const open = $('quality').hidden;
    $('quality').hidden = !open;
    $('more').setAttribute('aria-expanded', String(open));
    if (open) $('quality').scrollIntoView({ block: 'nearest', inline: 'end', behavior: calm ? 'auto' : 'smooth' });
  };

  // ---- film look, sound, names, nothing at all ----
  let film = lens?.current !== 'clean';
  if (lens?.preset)
    $('film').onclick = () => {
      film = !film;
      lens.preset(film ? 'film' : 'clean');
      $('film').setAttribute('aria-pressed', String(film));
    };
  else $('film').hidden = true;
  $('film').setAttribute('aria-pressed', String(film));
  $('snd').onclick = async () => {
    const say = (on) => $('snd').setAttribute('aria-pressed', String(on));
    say(!mods.sound.playing); // it takes a moment to build; answer at once
    try {
      // nothing may be waited for if it is there already: an iPhone lets a page sound only inside the touch itself
      const sound = mods.sound.toggle ? mods.sound : await import('./mod/sound.js'),
        on = await sound.toggle();
      say(on);
      if (on === false && sound.failed) hint('This browser would not start the sound.', 5);
    } catch (e) {
      console.warn('sound', e);
      say(false);
      hint('The sound did not arrive. Loading the page again may help.', 5);
    }
  };
  // names of places: on over the map, off in flight, and each remembers what the visitor last chose
  let named = false;
  const tags = () => {
    const on = bird.flying?.() ? named : names;
    $('lab').setAttribute('aria-pressed', String(on));
    $('names').hidden = !on;
    return on;
  };
  $('lab').onclick = () => {
    if (bird.flying?.()) named = !named;
    else names = !names;
    tags();
  };
  let bare = false;
  const strip = (on = !bare) => {
    bare = on;
    if (on) document.activeElement?.blur?.();
    body.toggle('bare', on);
    if (on) hint(coarse ? 'Tap to bring the controls back.' : 'Press H to bring the controls back.', 2.6);
    else hint('');
    wake();
  };
  $('hide').onclick = () => strip(true);

  // ---- what the header says ----
  const say = (n, t, f) => {
    $('whereName').textContent = n;
    $('whereTh').textContent = t || '';
    $('fact').textContent = f || '';
    body.toggle('home', n === CITY.name); // the title need not say it twice
  };
  // over the rest of the country the name of the city would be wrong
  const city = () => (home() ? say(CITY.name, CITY.local, '') : say('', '', ''));
  const mark = (s) => {
    cur = s;
    document
      .querySelectorAll('#places button')
      .forEach((b) => b.setAttribute('aria-current', String(!!s && b.dataset.id === s[0])));
  };
  let hintEnd = 0,
    drawn = 0; // when the last picture was
  const hint = (text, sec = 0) => {
    if (text) $('hint').textContent = text;
    $('hint').classList.toggle('gone', !text);
    hintEnd = sec ? (drawn = performance.now()) + sec * 1000 : 0;
  };

  // ---- landmarks ----
  const ground = () => bird.flying?.() && bird.leave();
  const visit = (s, sec, withHour) => {
    ground();
    mark(s);
    say(s[1], s[2], s[10]);
    const b = document.querySelector(`#places [data-id="${s[0]}"]`);
    b?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
    if (withHour || !own) toHour(s[9], calm ? 0 : sec || 3);
    if (!ownSky) sky(s[12] || 'clear', sec || 4);
    if (calm) {
      const v = view(s);
      C.set(v);
      cover(v.x, v.z);
      return {};
    }
    return C.go(view(s), sec);
  };
  $('places').append(
    ...SPOTS.map((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = s[0];
      b.textContent = s[1];
      b.onclick = () => {
        endTour();
        visit(s);
        try {
          history.replaceState(null, '', '#' + s[0]);
        } catch {}
      };
      return b;
    }),
  );

  // ---- tour ----
  let touring = false;
  const endTour = () => {
    if (!touring) return;
    touring = false;
    C.tour = null;
    $('tour').textContent = 'Take the tour';
  };
  C.onTour = () => {
    touring = false;
    $('tour').textContent = 'Take the tour';
  };
  const leg = (i) => {
    const s = SPOTS.find((q) => q[0] === TOUR[i % TOUR.length]),
      f = visit(s, i ? 6.5 : 4, true);
    const dwell = () => {
      let t = 0;
      C.tour = (dt) => {
        t += dt;
        if (!calm) {
          C.g.yaw += dt * 0.05;
          C.set(C.g);
        }
        if (t > (calm ? 6 : 9)) leg(i + 1);
      };
    };
    if (calm) dwell();
    else f.end = (ok) => (ok ? dwell() : C.onTour());
  };
  $('tour').hidden = !TOUR.length;
  $('tour').onclick = () => {
    if (touring) {
      C.stop();
      endTour();
      return;
    }
    ground();
    touring = true;
    run && toggleRun();
    $('tour').textContent = 'Stop the tour';
    hint('');
    leg(0);
  };

  // ---- flying ----
  const stick = new Stick($('c'), {
    over: (e) => e.target !== $('c') && !body.contains('rest'),
    take: (how) => take(how),
    zoom: (k) => (bird.settings.zoom = Math.max(0.6, Math.min(2.6, bird.settings.zoom * k))),
  });
  bird.input?.((dt, h) => stick.read(dt, h));
  let padHand = false, // what was used last is a gamepad
    held = []; // its buttons in the last picture
  let told = false,
    opening = false;
  function take(how) {
    if (!bird.flying() || !bird.state.auto) return;
    // beside the words of the start a touch on the picture is no wish, nor is a button of a gamepad, which walks through them: they would be gone,
    // and "Fly" is one of them
    if (
      (how === 'press' || how === 'pad') &&
      !body.contains('story') &&
      $('go')?.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
      return; // (in a story they are fading, or in the page unseen)
    // whoever has just chosen to walk and holds the key for it wants to walk: the flight only goes on until there is a street to step down to
    // (not in a story: there the flight is the visitor's own from the first touch on)
    if (!body.contains('story') && $('go')?.querySelector('.chosen')) return;
    // a key or a press on the picture is a wish to steer; a gamepad only once a stick has moved
    bird.steer();
  }
  const fly = () => {
    // it is flying by itself: take it over. Already in the visitor's hands: back to the map
    if (bird.flying()) {
      stick.wake();
      return bird.state.auto ? bird.steer() : bird.leave();
    }
    endTour();
    C.stop();
    hint('');
    bird.enter({ auto: false });
  };
  // (what the word for landing says comes from js/play/hud: it names what is below)
  const wings = () => {
    for (const [id, w] of [['map', 'f_map'], ['dive', 'f_dive'], ['flap', 'f_boost']]) $(id).textContent = t(w); // prettier-ignore
  };
  wings();
  onTongue(wings);
  $('fly').onclick = () => {
    fly();
    $('fly').blur();
  };
  if (!bird.enter) $('fly').hidden = true;
  $('land').onclick = () => {
    stick.wake();
    bird.land();
  };
  $('map').onclick = () => bird.leave();
  for (const [id, k] of [
    ['flap', 'flap'],
    ['dive', 'dive'],
  ]) {
    const b = $(id);
    const set = (x) => (e) => {
      e.preventDefault();
      stick.pad[k] = x;
      stick.wake();
      if (x) take('press');
    };
    b.addEventListener('pointerdown', set(1));
    b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no long press of the phone's own
    for (const q of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(q, set(0));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  bird.onChange?.push((w) => {
    tags();
    if (w === 'enter') {
      stick.live = true;
      stick.quiet = 0;
      stick.mouse = null;
      mark(null);
      body.toggle('fly', !bird.state.auto);
      if (!bird.state.auto) tellHow();
    } else if (w === 'steer') {
      body.add('fly');
      opening = false;
      tellHow();
    } else if (w === 'glide') {
      body.remove('fly');
    } else if (w === 'leave') {
      stick.live = opening = false;
      stick.pad.flap = stick.pad.dive = 0;
      body.remove('fly');
      city();
      hint('');
      wake();
    } else if (w === 'perch') hint(bird.ways?.going?.() ? '' : t(coarse ? 'f_off_touch' : 'f_off'), 5);
    else if (w === 'away') hint('');
    else if (w === 'nowhere') hint(t('f_roof'), 3);
    else if (w === 'down') hint(t('f_down'), 4);
    $('fly').textContent = bird.flying() && !bird.state.auto ? 'Back to the map' : 'Fly the tuk-tuk';
  });
  // a gamepad outside the street: the cross walks through the words of the start and A takes one; in the air Start is the menu
  const gamepad = () => {
    const pads = [...(navigator.getGamepads?.() || [])].filter((g) => g?.connected),
      was = held;
    held = pads.length
      ? Array.from({ length: 16 }, (_, i) => pads.some((g) => g.buttons[i]?.pressed || (g.buttons[i]?.value ?? 0) > 0.4))
      : [];
    if (held.includes(true)) padHand = true;
    if (body.contains('play') || body.contains('reading')) return;
    const hit = (i) => held[i] && !was[i],
      go = $('go');
    if (go?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !go.querySelector('.chosen')) {
      const L = [...go.querySelectorAll('button')].filter((b) => b.offsetParent),
        at = L.indexOf(document.activeElement),
        by = hit(13) || hit(15) ? 1 : hit(12) || hit(14) ? -1 : 0;
      if (by || ((hit(0) || hit(9)) && at < 0)) L[at < 0 ? 0 : (at + by + L.length) % L.length]?.focus({ focusVisible: true });
      else if (hit(0) || hit(9)) L[at].click();
    } else if (hit(9) && !mods.play?.play.menu?.()) fly();
  };
  const tellHow = () => {
    if (told) return hint('');
    told = true;
    hint(t(padHand ? 'f_pad' : coarse ? 'f_touch' : 'f_keys'), 8);
  };
  // a caption for what is underneath, now and then
  let lastPlace = '',
    capped = 0;
  const passing = (now) => {
    if (now - capped < 7000) return;
    const { x, z } = bird.state.p;
    let best = 1e9,
      q = null;
    for (const p of PASSING) {
      const d = Math.hypot(p[2] - O.x - x, -p[3] - O.z - z) / p[4];
      if (d < 1 && d < best) [best, q] = [d, p];
    }
    if (!q)
      for (const s of [...SPOTS, ...MORE]) {
        const d = Math.hypot(s[3] - O.x - x, -s[4] - O.z - z) / (s[0] === CITY.start.spot ? 1 : Math.min(s[6] * 0.7, 420));
        if (d < 1 && d < best) [best, q] = [d, [s[1], s[2]]];
      }
    if (!q || q[0] === lastPlace) return;
    lastPlace = q[0];
    capped = now;
    say(q[0], q[1], '');
    body.add('cap');
  };

  // ---- the controls fade when nobody needs them ----
  let seen = performance.now(),
    resting = false;
  const inUse = () =>
    $('about').open ||
    !$('hits').hidden ||
    document.activeElement?.matches?.('#q, #time:active') ||
    document.querySelector((coarse ? '' : '#dock:hover, #find:hover, ') + '#dock :focus-visible, #find :focus-visible');
  const wake = () => {
    seen = performance.now();
    if (resting) {
      resting = false;
      body.remove('rest');
    }
  };
  const steering = () => bird.flying?.() && !bird.state.auto && bird.state.mode !== 'perch';
  addEventListener('pointermove', (e) => {
    // while the mouse steers, only the very edge of the screen calls the controls back; a finger that steers never does
    if (steering() && (e.pointerType !== 'mouse' || (e.clientY < innerHeight - 8 && resting))) return;
    wake();
  });
  addEventListener('pointerdown', () => {
    if (bare && coarse) return strip(false);
    if (!steering()) wake();
  });
  addEventListener('focusin', (e) => e.target !== $('c') && wake());
  const rest = (now) => {
    if (resting || bare || inUse()) return;
    if (now - seen > (steering() ? 1400 : 6000)) {
      resting = true;
      body.add('rest');
      if (document.activeElement?.closest?.('#dock')) document.activeElement.blur();
    }
  };
  for (const w of ['keydown', 'pointerdown']) addEventListener(w, () => (padHand = false), true);
  addEventListener('keydown', (e) => {
    if (body.contains('play') || body.contains('reading')) return; // out in the street the keys are js/play/input.js's
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return;
    if (e.metaKey || e.ctrlKey || e.altKey || $('about').open) return;
    const k = e.key.toLowerCase();
    if (k === 'tab') return wake();
    if (e.repeat) return;
    if (k === 'f') fly();
    else if (k === 'h') strip();
    else if (k === 'n' && !$('snd').hidden) $('snd').click();
    else if (k === 'escape') {
      if (bare) strip(false);
      else if (bird.flying?.()) bird.leave();
      else if (touring) $('tour').click();
      wake();
    } else if (!steering()) wake();
  });

  // for a browser that marks words all the same (see user-select in style.css)
  document.addEventListener(
    'selectstart',
    (e) => (e.target.closest ? e.target : e.target.parentElement)?.closest('input, dialog') || e.preventDefault(),
  );
  $('credit').onclick = () => $('about').showModal();
  $('about').addEventListener('click', (e) => {
    if (e.target === $('about')) $('about').close();
  });

  // ---- search ----
  let list = [],
    sel = 0,
    res = [];
  places.then((a) => (list = a));
  const KIND = { b: 'Building', t: 'Temple', s: 'Station or pier', p: 'Park or grounds', d: 'District', l: 'Landmark' };
  const search = () => {
    const q = $('q').value.trim().toLowerCase();
    res = [];
    if (q) {
      const all = [
        ...[...SPOTS, ...MORE].map((s) => [s[1], s[2], s[3], s[4], s[6], 'l', s]),
        ...list.filter((p) => !MORE.some((s) => s[1] === p[0])),
      ];
      res = all
        .map((p, i) => {
          const n = p[0].toLowerCase(),
            t = p[1] || '';
          const k = n === q ? 0 : n.startsWith(q) ? 1 : n.includes(' ' + q) ? 2 : n.includes(q) || t.includes(q) ? 3 : 9;
          return [k, i, p];
        })
        .filter((r) => r[0] < 9)
        .sort((a, b) => a[0] - b[0] || a[1] - b[1])
        .slice(0, 8)
        .map((r) => r[2]);
    }
    const u = $('hits');
    u.replaceChildren(
      ...res.map((p, i) => {
        const l = document.createElement('li'),
          m = document.createElement('small');
        l.id = 'hit' + i;
        l.role = 'option';
        l.setAttribute('aria-selected', String(i === sel));
        l.textContent = p[0] || p[1];
        m.textContent = [KIND[p[5]], p[0] ? p[1] : ''].filter(Boolean).join(', ');
        l.append(m);
        l.onpointerdown = (e) => {
          e.preventDefault();
          pick(i);
        };
        return l;
      }),
    );
    if (q && !res.length) {
      const l = document.createElement('li');
      l.textContent = list.length ? 'No match. Try a station, district or building.' : 'Places are still loading.';
      u.append(l);
    }
    u.hidden = !q;
    $('q').setAttribute('aria-expanded', String(!!q));
    if (res.length) $('q').setAttribute('aria-activedescendant', 'hit' + sel);
    else $('q').removeAttribute('aria-activedescendant');
  };
  const pick = (i) => {
    const p = res[i];
    if (!p) return;
    wake();
    endTour();
    $('q').value = '';
    search();
    $('q').blur();
    if (p[6]) {
      visit(p[6]);
      return;
    }
    ground();
    mark(null);
    say(p[0] || p[1], p[0] ? p[1] : '', '');
    const v = { x: p[2] - O.x, z: -p[3] - O.z, y: 0, d: p[4] * 1.5, yaw: C.yaw, pit: (p[5] === 'd' ? 34 : 26) * R };
    if (calm) (C.set(v), cover(v.x, v.z));
    else C.go(v);
    keep = p;
  };
  let keep = null; // a place picked from the search keeps its name in the header until the view has left it
  $('q').addEventListener('input', () => {
    wake();
    sel = 0;
    search();
  });
  $('q').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sel = Math.max(0, Math.min(res.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)));
      search();
    } else if (e.key === 'Enter') pick(sel);
    else if (e.key === 'Escape') {
      e.stopPropagation();
      $('q').value = '';
      search();
      $('q').blur();
    }
  });
  $('q').addEventListener('blur', () => setTimeout(() => ($('hits').hidden = true), 120));
  $('q').addEventListener('focus', search);

  // ---- landmark links ----
  const fromHash = () => {
    const s = [...SPOTS, ...MORE].find((q) => '#' + q[0] === location.hash);
    if (s) {
      endTour();
      visit(s);
    }
    return s;
  };
  addEventListener('hashchange', fromHash);

  // ---- floating names ----
  const lab = SPOTS.map((s) => {
      const b = document.createElement('b');
      b.textContent = s[1];
      b.style.display = 'none';
      $('names').append(b);
      return { s, b, p: new Vector3(s[3], s[11], -s[4]) };
    }),
    v = new Vector3();
  const labels = () => {
    const W = innerWidth,
      H = innerHeight,
      boxes = [];
    for (const l of lab) {
      l.p.set(l.s[3] - O.x, l.s[11], -l.s[4] - O.z);
      l.d = l.p.distanceTo(E.camera.position);
    }
    lab.sort((a, b) => a.d - b.d);
    let n = 0;
    for (const l of lab) {
      v.copy(l.p).project(E.camera);
      const x = (v.x * 0.5 + 0.5) * W,
        y = (0.5 - v.y * 0.5) * H - 50,
        w = l.s[1].length * 8.4 + 14;
      let on =
        v.z < 1 &&
        l.d < 11000 &&
        l.d > 140 &&
        x > 8 &&
        x < W - w &&
        y > 8 &&
        y < H - 170 &&
        n < (W < 700 ? 4 : 9) &&
        !(y < 150 && x < 360) &&
        !(y < 80 && x > W - 320);
      if (on)
        for (const b of boxes)
          if (x < b[0] + b[2] && x + w > b[0] && Math.abs(y - b[1]) < 26) {
            on = false;
            break;
          }
      if (on) {
        boxes.push([x, y, w]);
        n++;
        l.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        l.b.style.opacity = Math.max(0.35, Math.min(1, 1.25 - l.d / 9000)).toFixed(2);
      }
      l.b.style.display = on ? '' : 'none';
    }
  };

  // ---- where the page begins ----
  const here = [...SPOTS, ...MORE].find((q) => '#' + q[0] === location.hash),
    first = CITY.start;
  if (back) {
    // the page had to begin anew (js/again.js): the same place, the same light. The streets are left to js/play/hud/panels.js
    const { mode, E: e, N: n, up, yaw } = back,
      air = mode === 'fly',
      [x, z] = [e - O.x, -n - O.z];
    city();
    if (back.follow) E.followClock(true, back.hour);
    else ((own = true), hour(back.hour));
    if (back.sky) ((ownSky = back.sky !== 'live'), sky(back.sky, 0));
    C.set(
      mode === 'map' ? { x, z, y: up, d: back.d, yaw, pit: back.pit } : { x, z, y: 0, d: 260, yaw: air ? yaw : -yaw, pit: 0.6 },
    );
    if (air && bird.enter) {
      bird.enter({ auto: false });
      bird.from(new Vector3(x, up, z), yaw, back.v);
    }
  } else if (here) {
    mark(here);
    say(here[1], here[2], here[10]);
    C.set(view(here));
    hour(here[9]);
    sky(here[12] || 'clear', 0);
    if (!calm)
      C.tour = (dt) => {
        C.g.yaw += dt * 0.018;
        C.set(C.g);
      };
  } else {
    // nightfall over the middle of town. A tuk-tuk is already in the air; the first press or key takes it over
    const s = SPOTS.find((q) => q[0] === first.spot);
    s ? say(s[1], s[2], s[10]) : say(first.name || CITY.name, first.name ? first.local : CITY.local, first.fact);
    // (not for pictures made by a tool: they show what the city's settings say)
    hour(guest.first && !still ? guest.hour(Date.now()) : DUSK);
    sky(still ? first.weather || 'clear' : 'clear', 0);
    if (calm || !bird.enter) {
      if (s) mark(s);
      const { still: q, d = 2600, yaw = 0.35, pit = 0.34 } = first;
      C.set(
        q
          ? { x: q.at[0], z: -q.at[1], y: q.height, d: q.distance, yaw: q.turn * R, pit: q.tilt * R }
          : { x: START[0], z: -START[1], y: 0, d, yaw, pit },
      );
    } else {
      opening = true;
      bird.enter({ auto: true, fresh: true });
    }
  }
  hint('');
  let begun = false;
  const words = still ? null : import('./play/hud/start.js');
  // the loading screen has gone
  const begin = () => {
    begun = true;
    seen = performance.now();
    words?.then(
      (m) => m.early(),
      (e) => console.error('first words', e),
    ); // the rest of the game is still on its way
    if (opening) hint(coarse ? 'Touch and drag to fly.' : 'Click to fly. Esc opens the menu.', 9);
    else if (!bird.flying?.())
      hint(
        coarse
          ? 'One finger moves. Two fingers turn, tilt and zoom.'
          : 'Drag to move, right-drag to turn, scroll to zoom. F to fly.',
        9,
      );
  };
  let asked = 0;
  const step = (dt) => {
    const now = performance.now();
    if (now - asked > 500) {
      asked = now;
      // friends who are together see the same sky and the same hour
      if (mods.play?.play?.online?.room && guest.on) {
        guest.end();
        if (!own && E.following()) E.followClock();
      }
      weather.fairer(guest.fair(Date.now(), opening));
    }
    if (hourAnim) {
      const a = hourAnim;
      a.t += dt / a.T;
      const t = Math.min(1, a.t);
      hour(a.a + a.d * (t * t * (3 - 2 * t)));
      if (t >= 1) {
        if (hourAnim === a) hourAnim = null;
        a.then?.();
      }
    } else if (run) hour(E.hour + dt * 0.32);
    const up = bird.flying?.();
    if (begun) gamepad();
    if (begun) {
      rest(now);
      // a page that stands still for a moment has shown nobody anything: only the time that is drawn counts
      if (hintEnd) hintEnd += Math.max(0, now - drawn - 250);
      if (hintEnd && now > hintEnd) hint('');
      drawn = now;
      if (up) {
        passing(now);
        // hands off for three minutes: it finds its own way again. Not sooner: straight on to the next sight nobody touches the mouse for a minute
        if (!bird.state.auto && bird.state.mode === 'air' && stick.quiet > 180 && !calm) bird.glide();
      }
    }
    if (body.contains('cap') && now - capped > 4200) body.remove('cap');
    const at = keep ? [keep[2], keep[3], keep[4] * 1.5] : cur && [cur[3], cur[4], cur[6]];
    if (at && !up && !C.fly && Math.hypot(C.t.x + O.x - at[0], C.t.z + O.z + at[1]) > at[2] * 0.9 + 200) {
      mark(null);
      keep = null;
      city();
    }
    if ((up ? named : names) && (up || !resting)) labels();
  };
  return { step, begin };
}
