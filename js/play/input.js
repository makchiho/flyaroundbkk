// What the hands say. Keys, mouse, gamepad, thumbs on glass and a tilted phone are all read once a frame into play.input; what each field
// means is written in js/play/hud/SEAMS.md. Nothing here knows what the player is doing: whoever moves the player reads what it needs.
import { play } from './index.js';
import { kept } from './hud/save.js';
const { min, max, abs, hypot, sign, asin, PI } = Math,
  cl = (x, a, b) => max(a, min(b, x));
export const hands = {
  kind: 'keys', // what was used last: 'keys' | 'pad' | 'touch'
  live: false, // the player is out there; otherwise the page's own controls have the keys (js/controls.js, js/ui.js)
  held: false, // a panel is open: the hands do nothing in the world
  at: 0, // seconds since anything was asked for
  // written by js/play/hud/touch.js
  touch: {
    x: 0,
    y: 0,
    on: false,
    lx: 0,
    ly: 0,
    gas: 0,
    back: 0,
    pedals: false,
    run: false,
    dash: false,
    brake: false,
    horn: false,
  },
  tilt: null, // -1..1 while the phone steers
  locked: false, // the mouse belongs to the picture
  skip: null, // while a scene is on: ends it (js/play/hud/story.js)
  choose: null, // while somebody waits for an answer: f(1..9 | 'up' | 'down' | 'ok') -> true if it was meant for them (js/play/hud/talk.js)
};
const down = new Set(), // keys, by where they are on the keyboard: the letters differ from country to country
  taps = new Set(), // pressed since the last frame
  ears = new Map();
/** Things that are not for the world: 'menu', 'map', 'photo', 'jobs', 'say', 'radio' (1 on, -1 back), 'kind' */
export const onHand = (name, f) => (ears.get(name) ?? ears.set(name, []).get(name)).push(f);
const tell = (name, ...a) => (ears.get(name) || []).forEach((f) => f(...a));
export const tap = (name) => taps.add(name);
// a small screen for thumbs stays with its buttons, also when a key was pressed: there is no room for both, and the button is the bigger one
const small = matchMedia('(pointer: coarse) and (max-width: 500px), (pointer: coarse) and (max-height: 500px)');
const used = (kind) => {
  if (kind === 'keys' && hands.kind === 'touch' && small.matches) return;
  hands.at = 0;
  if (hands.kind === kind) return;
  hands.kind = kind;
  tell('kind', kind);
};
export const ONCE = { KeyE: 'use', Enter: 'use', Space: 'jump', KeyF: 'lights', KeyV: 'view', KeyR: 'reset', KeyC: 'duck' };
const PAGE = { KeyM: 'map', KeyP: 'photo', KeyJ: 'jobs', KeyQ: 'radio', KeyT: 'say', Escape: 'menu', Tab: null };
let el = null,
  mx = 0,
  my = 0,
  wheel = 0,
  drag = false,
  freed = false; // we let go of the mouse ourselves
const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range';

// ---- the mouse belongs to the picture while you play, where the browser allows it; elsewhere you drag ----
export function grab() {
  if (!hands.live || hands.held || hands.kind === 'touch' || !el.requestPointerLock || document.pointerLockElement === el) return;
  try {
    el.requestPointerLock()?.catch?.(() => {});
  } catch {}
}
export function release() {
  if (document.pointerLockElement !== el) return;
  freed = true;
  document.exitPointerLock();
}
export function live(on) {
  hands.live = on;
  if (!on) release();
  down.clear();
  taps.clear();
  drag = false;
}
/** held: a panel is open */
export function hold(on) {
  hands.held = on;
  down.clear();
  taps.clear();
  drag = false;
  if (on) release();
}

export function init(canvas) {
  el = canvas;
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
    if (!hands.live) return;
    const c = e.code;
    if (hands.held) return; // the panel has its own keys
    if (c in PAGE) {
      if (c === 'Tab') return;
      e.preventDefault();
      if (!e.repeat) (used('keys'), tell(PAGE[c], c === 'KeyQ' ? (e.shiftKey ? -1 : 1) : undefined));
      return;
    }
    if (c === 'KeyX' && hands.skip) {
      if (!e.repeat) (used('keys'), hands.skip());
      return e.preventDefault();
    }
    const says =
      hands.choose &&
      (/^Digit[1-9]$/.test(c) ? +c[5] : { ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', KeyE: 'ok', Space: 'next' }[c]);
    if (says && !e.repeat && hands.choose(says)) return e.preventDefault();
    if (!/^(Key[WASDERFVHZXC]|Arrow\w+|Space|Shift\w+|Enter)$/.test(c)) return;
    // a button that has the focus keeps its own two keys
    if ((c === 'Space' || c === 'Enter') && e.target.closest?.('button, a, [role=button]')) return;
    e.preventDefault();
    // (held since before there was anybody to walk: that counts from now on)
    if (e.repeat) return void (/^(Key[WASD]|Arrow\w+)$/.test(c) && down.add(c));
    used('keys');
    down.add(c);
    if (ONCE[c]) taps.add(ONCE[c]);
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => (down.clear(), (drag = false)));
  document.addEventListener('visibilitychange', () => document.hidden && down.clear());
  el.addEventListener('pointerdown', (e) => {
    if (!hands.live || hands.held || e.pointerType !== 'mouse') return;
    used('keys');
    document.activeElement?.blur?.();
    if (document.pointerLockElement === el) {
      if (e.button === 1) taps.add('view');
      return;
    }
    grab();
    drag = true;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // the mouse was caught whole in the meantime, which is better still
    }
  });
  addEventListener('pointerup', () => (drag = false));
  addEventListener('pointermove', (e) => {
    if (!hands.live || hands.held || e.pointerType !== 'mouse') return;
    if (!hands.locked && !drag) return;
    // now and then a browser reports one enormous step while the mouse is being caught
    if (abs(e.movementX) > 300 || abs(e.movementY) > 300) return;
    mx += e.movementX;
    my += e.movementY;
    used('keys');
  });
  el.addEventListener('wheel', (e) => hands.live && !hands.held && (wheel += cl(e.deltaY, -120, 120)), { passive: true });
  document.addEventListener('pointerlockchange', () => {
    const was = hands.locked;
    hands.locked = document.pointerLockElement === el;
    // caught too late: asked for on foot, and by now one flies, or reads the menu
    if (hands.locked && (!hands.live || hands.held)) return release();
    // Esc gives the mouse back without telling anybody else: that is a wish for the menu
    if (was && !hands.locked && !freed && hands.live && !hands.held) tell('menu');
    freed = false;
  });
  el.addEventListener('click', () => hands.live && el.focus({ preventScroll: true }));
}

// ---- the phone as a steering wheel ----
let tiltOn = false;
const onTilt = (e) => {
  if (e.beta == null) return;
  const b = (e.beta * PI) / 180,
    g = (e.gamma * PI) / 180;
  hands.tilt = tiltSteer(b, g, ((screen.orientation?.angle ?? window.orientation ?? 0) * PI) / 180);
};
/** beta, gamma, and how the screen is turned, in radians -> -1..1. Which way is up, seen on the glass; works flat on the knee as well */
export function tiltSteer(b, g, turned) {
  const ux = -Math.cos(b) * Math.sin(g),
    uy = Math.sin(b),
    x = ux * Math.cos(turned) + uy * Math.sin(turned),
    a = asin(cl(-x, -1, 1)),
    dead = 0.035;
  return cl((sign(a) * max(0, abs(a) - dead)) / 0.5, -1, 1);
}
/** Needs a tap of the finger the first time: iPhones ask */
export async function tilt(on) {
  if (!on) {
    removeEventListener('deviceorientation', onTilt);
    hands.tilt = null;
    return (tiltOn = false);
  }
  try {
    const ask = globalThis.DeviceOrientationEvent?.requestPermission;
    if (ask && (await ask.call(DeviceOrientationEvent)) !== 'granted') return false;
  } catch {
    return false;
  }
  if (!tiltOn && 'DeviceOrientationEvent' in globalThis) addEventListener('deviceorientation', onTilt);
  return (tiltOn = true);
}

// ---- gamepad ----
/** A stick without its dead middle, finer near the middle than at the rim */
export const bend = (x, y, dead = 0.14, pow = 1.6) => {
  const r = hypot(x, y);
  if (r < dead) return [0, 0];
  const k = min(1, (r - dead) / (0.96 - dead)) ** pow / r;
  return [x * k, y * k];
};
const was = [];
let pad = null;
function readPad() {
  pad = null;
  for (const p of navigator.getGamepads?.() || [])
    if (p?.connected && p.buttons.length > 9 && (!pad || p.timestamp > pad.timestamp)) pad = p;
  if (!pad) return null;
  const v = (i) => pad.buttons[i]?.value || 0,
    hit = (i) => {
      const on = v(i) > 0.4,
        first = on && !was[i];
      was[i] = on;
      return first;
    };
  const [x, y] = bend(pad.axes[0] || 0, pad.axes[1] || 0),
    [lx, ly] = bend(pad.axes[2] || 0, pad.axes[3] || 0, 0.12, 2);
  const hits = pad.buttons.map((_, i) => hit(i));
  if (x || y || lx || ly || hits.some(Boolean) || v(6) > 0.1 || v(7) > 0.1) used('pad');
  return { x, y: -y, lx, ly: -ly, v, hits };
}
/** Shakes the gamepad, or the phone */
export function buzz(power = 0.5, ms = 90) {
  if (!kept.set.buzz) return;
  if (hands.kind === 'pad')
    pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: power, weakMagnitude: power }).catch(() => {}); // prettier-ignore
  else if (hands.kind === 'touch') navigator.vibrate?.(Math.round(ms * 0.35 * (0.5 + power)));
}

// ---- once a frame ----
const PADS = [null, null, 'use', 'view', 'lights', null, null, null, 'map', 'menu', 'duck', 'say', 'lights', 'photo', null, null];
let done = false;
/** Has somebody read the hands since this was last asked? js/play/index.js does it before the player moves */
export const wasRead = () => {
  const d = done;
  done = false;
  return d;
};
export function read(dt) {
  done = true;
  const I = play.input,
    S = kept.set,
    P = readPad(),
    T = hands.touch,
    K = (...k) => (k.some((q) => down.has(q)) ? 1 : 0);
  hands.at += dt;
  I.jump = I.duck = I.use = I.lights = I.view = I.reset = false;
  I.zoom = 1;
  I.kind = hands.kind;
  I.calm = S.calm;
  I.look[0] = I.look[1] = 0;
  if (P && hands.live && !hands.held) {
    P.hits.forEach((h, i) => {
      if (!h) return;
      if (i === 1 && hands.skip) return hands.skip();
      const says = hands.choose && { 12: 'up', 13: 'down', 0: 'ok', 2: 'ok' }[i];
      if (says && hands.choose(says)) return;
      const n = PADS[i];
      if (n === 'map' || n === 'menu' || n === 'photo' || n === 'say') tell(n);
      else if (i === 14 || i === 15) tell('radio', i === 15 ? 1 : -1);
      else if (n) taps.add(n);
      else if (i === 0) taps.add('jump');
    });
  } else if (P && hands.held) P.hits.forEach((h, i) => h && tell('pad', i));
  if (!hands.live || hands.held) {
    I.move[0] = I.move[1] = I.steer = I.gas = I.back = 0;
    I.run = I.brake = I.horn = false;
    mx = my = wheel = T.lx = T.ly = 0;
    taps.clear();
    return;
  }
  // sideways and forward
  const kx = K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'),
    ky = K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown');
  let x = kx,
    y = ky;
  if (x && y) ((x *= Math.SQRT1_2), (y *= Math.SQRT1_2));
  if (P && (P.x || P.y)) ((x = P.x), (y = P.y));
  if (T.on) ((x = T.x), (y = T.y));
  I.move[0] = x;
  I.move[1] = y;
  // at the wheel
  I.steer = hands.tilt !== null && hands.kind === 'touch' ? hands.tilt : T.on ? T.x : P && P.x ? P.x : kx;
  I.gas = max(ky > 0 ? 1 : 0, P ? P.v(7) : 0, T.gas);
  I.back = max(ky < 0 ? 1 : 0, P ? P.v(6) : 0, T.back);
  // Until somebody has found the pedals the stick drives as well: who pushes it forward wants to go forward. (Pulled back it only brakes and reverses once it is
  // pulled far, so that a thumb that steers and slips does nothing.) From the first pedal on it steers and nothing else
  if (T.gas || T.back) T.pedals = true;
  const lone = S.pedals !== 'stick' && !T.pedals;
  if (T.on && lone) {
    I.gas = max(I.gas, cl((T.y - 0.45) / 0.4, 0, 1));
    I.back = max(I.back, cl((-T.y - 0.6) / 0.35, 0, 1));
  }
  if (T.on && S.pedals === 'stick') {
    I.gas = max(I.gas, cl((T.y - 0.12) / 0.75, 0, 1));
    I.back = max(I.back, cl((-T.y - 0.2) / 0.7, 0, 1));
  }
  I.run = !!(K('ShiftLeft', 'ShiftRight') || T.run || T.dash || (P && (P.v(5) > 0.4 || P.v(7) > 0.4)));
  I.brake = !!(K('Space') || T.brake || (P && P.v(0) > 0.4));
  I.horn = !!(K('KeyH') || T.horn || (P && P.v(1) > 0.4));
  I.ind = K('KeyC') - K('KeyZ') || (K('KeyX') ? 2 : 0);
  // looking round
  const up = S.invert ? -1 : 1,
    k = 0.0022 * S.look;
  I.look[0] = mx * k + (P ? P.lx * 2.9 * S.look * dt : 0) + T.lx * 0.0058 * S.look;
  I.look[1] = up * (-my * k + (P ? P.ly * 1.9 * S.look * dt : 0) - T.ly * 0.0046 * S.look);
  mx = my = T.lx = T.ly = 0;
  I.zoom = Math.exp(wheel * 0.0011);
  wheel = 0;
  for (const n of taps) if (n in I) I[n] = true;
  taps.clear();
  if (I.move[0] || I.move[1] || I.gas || I.back || I.look[0] || I.look[1] || I.use) hands.at = 0;
}
