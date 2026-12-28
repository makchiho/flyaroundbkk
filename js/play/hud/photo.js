// A picture of where you are: everything written goes away, the camera comes off its tripod, and what it sees can be kept or passed on.
import { t, dress, own, tongueOf } from './say.js';
import { el } from './panes.js';
import { play } from '../index.js';
import { hands, onHand } from '../input.js';
import { toCountry } from '../../land/frame.js';
import { land } from '../../land/index.js';
import { CITY } from '../../city.js';
const { sin, cos, min, max, hypot, exp, atan2, asin, PI } = Math,
  REACH = 90; // metres the camera may go from where you stand
/** ctx: { E, C } of the engine; where(): { road, district, province }; done(): the pane has closed; taken(picture info) */
export function photo({ E, C }, { where, done, taken }) {
  const root = el('div', { id: 'photo', className: 'sheet', hidden: true }),
    shut = el('button', { type: 'button', className: 'sheet-close', textContent: t('close') }),
    take = el('button', { type: 'button', className: 'f-take' }),
    zoom = el('input', { type: 'range', min: 14, max: 90, step: 0.5, value: 50 }),
    help = el('p', { className: 'f-help' }),
    print = el('div', { className: 'f-print', hidden: true }),
    flash = el('i', { className: 'f-flash' });
  root.append(flash, shut, el('div', { className: 'f-bar' }, zoom, take), help, print);
  document.body.append(root);
  const keys = new Set(),
    touch = new Map(),
    cam = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, fov: 50, roll: 0 },
    from = { x: 0, y: 0, z: 0 };
  let open = false,
    pilot = null,
    fov0 = 50,
    blob = null,
    clean = null,
    name = '';
  const words = () => {
    dress(root);
    shut.textContent = t('close');
    take.setAttribute('aria-label', t('shutter'));
    zoom.setAttribute('aria-label', t('zoom'));
    help.textContent = hands.kind === 'touch' ? '' : 'W A S D   Q E   ' + t('h_look');
  };
  const fly = (dt) => {
    const k = (c) => (keys.has(c) ? 1 : 0),
      sp = (k('ShiftLeft') ? 14 : 4.5) * dt,
      f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + move[1],
      r = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + move[0],
      u = k('KeyE') - k('KeyQ');
    const c = cos(cam.pit);
    cam.x += (sin(cam.yaw) * c * f + cos(cam.yaw) * r) * sp;
    cam.z += (-cos(cam.yaw) * c * f + sin(cam.yaw) * r) * sp;
    cam.y += (sin(cam.pit) * f + u) * sp;
    const d = hypot(cam.x - from.x, cam.y - from.y, cam.z - from.z);
    if (d > REACH) for (const a of ['x', 'y', 'z']) cam[a] = from[a] + ((cam[a] - from[a]) * REACH) / d;
    cam.y = max(cam.y, land.at(cam.x, cam.z) + 0.35);
    const o = E.camera;
    o.position.set(cam.x, cam.y, cam.z);
    o.up.set(0, 1, 0);
    o.lookAt(cam.x + sin(cam.yaw) * c, cam.y + sin(cam.pit), cam.z - cos(cam.yaw) * c);
    o.fov = cam.fov += (+zoom.value - cam.fov) * (1 - exp(-dt * 8));
    C.t?.set(cam.x + sin(cam.yaw) * 30, max(0, cam.y - 2), cam.z - cos(cam.yaw) * 30);
    C.d = 40;
  };
  const move = [0, 0];
  root.addEventListener('pointerdown', (e) => {
    if (e.target !== root) return;
    root.setPointerCapture(e.pointerId);
    touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  root.addEventListener('pointermove', (e) => {
    const p = touch.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y,
      k = (cam.fov / 50) * 0.0034;
    if (touch.size === 2) {
      const o = [...touch].find(([i]) => i !== e.pointerId)[1];
      zoom.value = +zoom.value * (hypot(p.x - o.x, p.y - o.y) / max(20, hypot(e.clientX - o.x, e.clientY - o.y)));
      // both fingers the same way: the camera itself moves, aside and up; each of the two brings its half
      const m = (cam.fov / 50) * 0.011;
      cam.x -= cos(cam.yaw) * dx * m;
      cam.z -= sin(cam.yaw) * dx * m;
      cam.y += dy * m;
    } else {
      cam.yaw -= dx * k;
      cam.pit = min(1.5, max(-1.5, cam.pit + dy * k));
    }
    p.x = e.clientX;
    p.y = e.clientY;
  });
  for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, (e) => touch.delete(e.pointerId));
  root.addEventListener('wheel', (e) => (zoom.value = +zoom.value + e.deltaY * 0.03), { passive: true });
  const key = (e) => {
    if (!open) return;
    e.stopPropagation(); // in the air the same keys fly the tuk-tuk, and E lands it
    if (e.code === 'Escape' || e.code === 'KeyP') return (e.preventDefault(), print.hidden ? hide() : again());
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') return (e.preventDefault(), snap());
    if (e.target.tagName === 'INPUT' && e.code.startsWith('Arrow')) return;
    keys.add(e.code);
  };
  addEventListener('keydown', key, true);
  addEventListener('keyup', (e) => keys.delete(e.code));
  onHand('pad', (i) => open && (i === 0 ? (print.hidden ? snap() : again()) : i === 1 && (print.hidden ? hide() : again())));
  const again = () => {
    print.hidden = true;
    blob = clean = null;
    take.focus({ preventScroll: true });
  };
  // with: a picture with friends: { names, place, day }, then the names and the day stand on it too, and the print is what is kept
  async function snap(ev, together) {
    if (!print.hidden) return;
    setTimeout(() => cam.shots++, 600);
    const c = E.renderer.domElement;
    // the picture only exists right after it has been drawn: the same moment has to copy it
    E.frame(0.001, C.t, C.d);
    play.tell('snapped');
    const w = where(),
      place = own(w.road) || own(w.district) || 'Thailand',
      under = [own(w.district), own(w.province)].filter((x) => x && x !== place).join(', '),
      P = document.createElement('canvas'),
      long = max(c.width, c.height),
      m = Math.round(long * 0.022),
      foot = Math.round(long * 0.062),
      small = `400 ${Math.round(foot * 0.3)}px Kanit, "Noto Sans Thai", sans-serif`,
      row = foot * 0.42,
      lines = [],
      end = together && together.day + '   ' + CITY.title,
      g = P.getContext('2d');
    if (together) {
      // as many names to a line as fit, the last one beside the day
      g.font = small;
      const wide = (s) => g.measureText(s).width;
      for (const n of together.names) {
        const l = lines.length ? lines.at(-1) + ', ' + n : n;
        if (lines.length && wide(l) < c.width) lines[lines.length - 1] = l;
        else lines.push(n);
      }
      if (wide(lines.at(-1)) + wide(end) + foot * 0.6 > c.width) lines.push('');
    }
    const low = Math.round(row * lines.length);
    P.width = c.width + 2 * m;
    P.height = c.height + m + foot + low;
    g.fillStyle = '#f7f4ec';
    g.fillRect(0, 0, P.width, P.height);
    g.drawImage(c, m, m);
    g.fillStyle = '#23272e';
    g.textBaseline = 'middle';
    g.font = `400 ${Math.round(foot * 0.4)}px Kanit, "Noto Sans Thai", sans-serif`;
    g.fillText(place, m, m + c.height + foot * 0.5);
    const wide = g.measureText(place).width;
    g.fillStyle = '#6b6f76';
    g.font = `400 ${Math.round(foot * 0.3)}px Kanit, "Noto Sans Thai", sans-serif`;
    if (under && wide + g.measureText(under).width + foot < c.width)
      g.fillText(under, m + wide + foot * 0.4, m + c.height + foot * 0.52);
    if (together) {
      g.font = small;
      const y = m + c.height + foot * 0.95;
      g.textAlign = 'right';
      g.fillText(end, m + c.width, y + row * (lines.length - 1));
      g.textAlign = 'left';
      g.fillStyle = '#23272e';
      lines.forEach((l, i) => g.fillText(l, m, y + row * i));
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      flash.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    name = place.replace(/[^\wก-๙]+/g, '-');
    // kept: the picture alone, as the camera saw it. Passed on: the print, with the name of the place under it
    const alone = document.createElement('canvas');
    ((alone.width = c.width), (alone.height = c.height));
    alone.getContext('2d').drawImage(P, -m, -m);
    const jpeg = (from) => new Promise((ok) => from.toBlob(ok, 'image/jpeg', 0.92));
    [blob, clean] = await Promise.all([jpeg(P), jpeg(alone)]);
    const file = new File([blob], name + '.jpg', { type: 'image/jpeg' }),
      can = navigator.canShare?.({ files: [file] });
    P.className = 'f-paper';
    const save = el('button', { type: 'button', className: can ? 'word' : 'main', textContent: t('save') }),
      share = can && el('button', { type: 'button', className: 'main', textContent: t('share') }),
      more = el('button', { type: 'button', className: 'word', textContent: t('retake') });
    save.onclick = () => {
      const a = el('a', { href: URL.createObjectURL(together ? blob : clean), download: file.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    };
    if (share) share.onclick = () => navigator.share({ files: [file], title: place }).catch(() => {});
    more.onclick = again;
    print.replaceChildren(P, el('div', { className: 'f-do' }, share || '', save, more));
    print.hidden = false;
    (share || save).focus({ preventScroll: true });
    const [Ee, N] = toCountry(cam.x, cam.z),
      word = taken?.({ E: Ee, N, y: cam.y, yaw: cam.yaw, pit: cam.pit, fov: cam.fov }, P);
    if (word) print.prepend(el('p', { className: 'lead', textContent: word }));
  }
  take.onclick = () => snap();
  shut.onclick = () => hide();
  function hide() {
    if (!open) return;
    open = false;
    root.hidden = true;
    print.hidden = true;
    keys.clear();
    touch.clear();
    E.camera.fov = fov0;
    C.pilot = pilot;
    play.lens = null;
    done();
  }
  return {
    words,
    hide,
    snap,
    /** stand it there: { x, y, z, yaw, pit, fov }, act: the gesture all make; count: what is written meanwhile */
    aim({ count = '', act, ...at }) {
      Object.assign(cam, at);
      zoom.value = at.fov;
      cam.act = act ?? null;
      help.textContent = count;
      help.classList.toggle('count', !!count);
    },
    get open() {
      return open;
    },
    show() {
      if (open) return;
      open = true;
      words();
      root.hidden = false;
      const o = E.camera,
        v = o.getWorldDirection(o.position.clone());
      Object.assign(cam, {
        x: o.position.x,
        y: o.position.y,
        z: o.position.z,
        yaw: atan2(v.x, -v.z),
        pit: asin(max(-1, min(1, v.y))),
        fov: o.fov,
      });
      Object.assign(
        from,
        play.me.x || play.me.z ? { x: play.me.x, y: play.me.y + 1.5, z: play.me.z } : { x: cam.x, y: cam.y, z: cam.z },
      );
      fov0 = o.fov;
      zoom.value = o.fov;
      pilot = C.pilot;
      play.lens = cam; // the player poses for it: js/play/hero/manners.js
      cam.shots = 0;
      cam.act = null;
      help.classList.remove('count');
      C.pilot = fly;
      take.focus({ preventScroll: true });
    },
  };
}
