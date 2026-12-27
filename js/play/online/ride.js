// On somebody else's back seat: the mode 'guest' of js/play/index.js ('aboard' are the trains and boats). The vehicle is moved by its driver's messages (others.js); here one only sits,
// looks about, waves and gets off again. The hud shows it like any other ride.
import { play } from '../index.js';
import { hooks } from '../../hooks.js';
import * as E from '../../engine.js';
import { kinds, WET, doing } from './me.js';
import { seatsOf, halfOf } from './others.js';
import { nameOf } from './words.js';
import * as THREE from 'three';
const { sin, cos, hypot } = Math,
  at = new THREE.Vector3();
let on = null, // { o: Other, seat }
  last = null, // where it was last, for getting off when it vanishes
  shifted = null,
  eyes = false, // through my own eyes, or from behind: stays as it was for the next ride
  turned = 0; // since the picture before
// net: Net, step(dt): everybody to their places for this picture, before I sit down on mine
// left(): I have got off by myself, and not because the driver did
export function init({ net, step, left }) {
  const off = () => (left(), net.off());
  play.mode_('guest', {
    start(how) {
      on = { o: how.on, seat: how.seat };
      const id = on.o.view?.id ?? 'sedan',
        spec = kinds.specs[id === 'flying' ? 'tuktuk' : id],
        seats = spec?.seats ?? seatsOf(id).map((hip) => ({ style: 'car', hip, lean: 0.12 }));
      play.ride = { id, kind: spec?.kind ?? (WET.has(id) ? 'boat' : 'car'), label: { en: nameOf(on.o.look.name, 'en'), th: nameOf(on.o.look.name, 'th') }, guest: true, matrix: new THREE.Matrix4(), seats, seat: seats[on.seat] ?? seats[0], g: [0, 9.81, 0], look: [0, 0], speed: 0, kmh: 0, can: { horn: false, lights: false, brake: false } }; // prettier-ignore
      play.hero?.show?.(true);
      turned = 0;
      last = null;
      play.tell('ride', play.ride);
    },
    step(dt) {
      step(dt);
      const v = on?.o.view,
        s = on?.o.s,
        R = play.ride,
        i = play.input,
        { me } = play;
      if (!R || !v?.on || !s) return; // the next message says that the seat is gone
      if (i.view) eyes = !eyes;
      R.matrix.copy(v.matrix);
      const speed = hypot(s.vE, s.vN),
        k = Math.min(1, dt * 4);
      R.g[2] += (Math.max(-6, Math.min(6, s.turn * speed)) - R.g[2]) * k;
      R.g[0] += (Math.max(-6, Math.min(6, (speed - R.speed) / Math.max(dt, 0.01))) - R.g[0]) * k;
      R.speed = speed;
      R.kmh = speed * 3.6;
      at.set(...R.seat.hip).applyMatrix4(v.matrix);
      me.x = at.x;
      me.y = v.y;
      me.z = at.z;
      turned = last ? Math.atan2(sin(v.yaw - last.yaw), cos(v.yaw - last.yaw)) : 0;
      me.yaw = v.yaw;
      me.vx = s.vE;
      me.vz = -s.vN;
      me.vy = s.vy;
      last = { ...me, hw: halfOf(v.id ?? 'sedan')[1], v: speed };
      if (E.ride) {
        E.ride.on = true;
        E.ride.matrix.copy(v.matrix);
      }
      play.hero?.show?.(true);
      play.hero?.head?.(!play.view?.eyes);
      play.hero?.sit?.(R, dt, on.seat, doing()); // the first seat is the driver's
      if (i.use) off(); // at any speed: nobody is kept on a seat by a driver who does not stop
    },
    offer: () => (play.ride ? { id: 'out', d: 0, en: 'Get off', th: 'ลงรถ', go: off } : null),
    stop() {
      on = null;
      play.ride = null;
      if (E.ride) E.ride.on = false;
      play.hero?.stand?.();
      play.tell('ride', null);
      if (net.riding) off(); // left by another door: to the map, or home
    },
    camera() {
      const { me, ride: R } = play,
        m = R.matrix,
        [hl] = halfOf(R.id),
        [x, y, z] = R.seat.hip,
        bike = R.seat.style === 'bike', // there one looks over the driver's helmet, from a little further back, or through the inside of it
        e = at.set(x + (bike ? -0.2 : 0.02), y + (bike ? 0.88 : 0.7), z).applyMatrix4(m);
      if (eyes) {
        const off = play.view.yaw - me.yaw,
          pitch = Math.asin(Math.max(-1, Math.min(1, m.elements[1]))),
          roll = Math.atan2(-m.elements[9], m.elements[5]);
        return { at: [e.x, e.y, e.z], eye: [e.x, e.y, e.z], yaw: me.yaw, turned, speed: R.speed, view: 'inside', back: 1, up: 0, fov: 66, swing: 0.4, roll: -roll * 0.8 * cos(off) - pitch * sin(off) }; // prettier-ignore
      }
      return { at: [m.elements[12], me.y + 1.25, m.elements[14]], yaw: me.yaw, speed: R.speed, back: 2.6 + hl * 1.7, up: 1.1, side: 0, fov: 58, view: 'chase', matrix: m, eye: [e.x, e.y, e.z] }; // prettier-ignore
    },
  });
  net.on('seat', (who, host, seat) => {
    if (who !== 'me') return;
    if (host) play.enter('guest', { on: host, seat });
    else if (play.mode === 'guest') {
      // down on the side of the pavement: Thailand drives on the left
      const p = last ?? play.me,
        w = (last?.hw ?? 0.8) + 0.6;
      play.enter('foot', { x: p.x - cos(p.yaw) * w, z: p.z - sin(p.yaw) * w, y: p.y, yaw: p.yaw, from: 'drive' });
    }
  });
  shifted ??= hooks.shift.push((dx, dz) => last && ((last.x += dx), (last.z += dz)));
}
