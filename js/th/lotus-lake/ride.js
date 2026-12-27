// The boat for hire at the house on the water: one sits down on the front bench, the boatman takes one round through the flowers and back,
// a good two minutes. Only for the page; the way itself is plain sums, so that Node can try it.
import { SHORT, WAY } from '../../shade/lotus.js';
const { sin, cos, min, max, PI, hypot, abs, sqrt } = Math;
// from beside the ladder out to the west, through the flowers by the short way across, back on the eastern side and round to the ladder. Where it
// shares the way of the others it goes against them, so it keeps to its left as on the road
const LEFT = 2.5;
const beside = (...list) =>
  list.map((i) => {
    const [a, b, c] = [WAY[i + 1], WAY[i], WAY[i - 1]], l = hypot(c[0] - a[0], c[1] - a[1]); // prettier-ignore
    return [b[0] + ((c[1] - a[1]) / l) * LEFT, b[1] - ((c[0] - a[0]) / l) * LEFT];
  });
export const ROUND = [[7, 39.5], [4.5, 58], [-12, 80], ...beside(26, 25, 24), ...SHORT.slice(1, -1), ...beside(6, 5, 4), [22, 95], [21, 60], [19.5, 41], [16.5, 32], [11.5, 29.5], [7.8, 33]]; // prettier-ignore
const FAST = 5, SLOW = 2.9, PUSH = 0.55; // prettier-ignore
/** how fast it goes s metres on its way of `length`: away gently, slowly among the flowers, gently home */
export function pace(s, length, [from, to]) {
  const home = max(0, length - s);
  const slow = max(from - s, s - to, 0); // metres to the stretch where one looks and takes pictures
  return max(0.25, min(FAST, sqrt(SLOW * SLOW + 2 * PUSH * slow), sqrt(0.06 + 2 * PUSH * s), sqrt(2 * PUSH * home)));
}
/** where along the way the flowers are closest on both sides */
export function among(ring) {
  let from = 1e9, to = 0; // prettier-ignore
  const [a, b] = [SHORT[1], SHORT[SHORT.length - 2]];
  for (let s = 0; s < ring.length; s += 1) {
    const [x, z] = ring.at(s);
    if (hypot(x - a[0], z - a[1]) < 3) from = min(from, s);
    if (hypot(x - b[0], z - b[1]) < 3) to = max(to, s);
  }
  return [from, to];
}
// benches, as drive.js and the body know them: x forward, z to the right, 0 on the waterline
const HIP = [1.44, 0.36, 0];
/** P: the place, ring: path(ROUND), boat: { x, z, a, v, busy } which the place draws and this moves */
export async function hire(P, ring, boat, others) {
  const [{ play }, E, THREE, { motor }, { SPECS }] = await Promise.all([import('../../play/index.js'), import('../../engine.js'), import('three'), import('../../play/horn.js'), import('../../play/vehicles-specs.js')]); // prettier-ignore
  const calm = among(ring), S = SPECS.longtail, rig = { revs: 700, load: 0, speed: 0 }, here = { x: 0, y: 0, z: 0 }; // prettier-ignore
  const m = new THREE.Matrix4(), q = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(); // prettier-ignore
  let s = 0, t = 0, eyes = false, turned = 0, was = null, sound = null; // prettier-ignore
  // the boat's own axes: x forward, y up, z to the right; the place has the bow along z
  const put = () => {
    const [X, Z] = P.toScene(boat.x, boat.z), a = boat.a + P.site.turn; // prettier-ignore
    q.set(0, a - PI / 2, 0);
    m.makeRotationFromEuler(q);
    m.setPosition(X, P.y0 + boat.y, Z);
    play.ride.matrix.copy(m);
    return PI - a; // as one counts on foot: 0 north, clockwise
  };
  const ashore = () => {
    const [x, z] = P.toScene(3.2, 39.5);
    play.enter('foot', {
      x,
      z,
      y: P.y0 + 0.75,
      yaw: PI * 1.5 - P.site.turn,
      from: 'drive',
    });
  };
  play.mode_('lotus', {
    start() {
      [s, t, turned, was, eyes] = [0, 0, 0, null, true]; // the view key shows the boat from behind
      boat.busy = true;
      play.offer = null;
      play.ride = { id: 'longtail', kind: 'boat', label: S.label, guest: true, matrix: new THREE.Matrix4(), seats: [null, { style: 'boat', hip: HIP, lean: 0.12 }], g: [0, 0, 0], speed: 0, kmh: 0 }; // prettier-ignore
      play.ride.seat = play.ride.seats[1];
      play.view.yaw = put(); // over the bow
      play.view.pitch = -0.1;
      sound = motor(S, here);
      sound.start();
      play.tell('ride', play.ride);
      play.tell('hint', { en: 'Once round through the flowers', th: 'ล่องเรือชมทะเลบัวแดง' }, 4);
    },
    step(dt) {
      const { me, ride: R } = play;
      t += dt;
      const before = boat.v;
      // the boatman waits until one sits
      let want = t < 1.6 ? 0 : pace(s, ring.length, calm);
      // somebody crosses before the bow: let them pass
      for (const l of [6, 9]) {
        const [x, z] = ring.at(s + l);
        if (others.some((o) => hypot(o.x - x, o.z - z) < 2)) want = 0;
      }
      boat.v = max(before - 1.8 * dt, min(before + 0.8 * dt, want));
      s += boat.v * dt;
      if (s >= ring.length - 0.15) return ashore();
      const w = ring.at(s);
      [boat.x, boat.z] = w;
      // the way is a ring: where it closes the bow already points along the pier
      boat.a = w[2];
      if (play.input.view) eyes = !eyes;
      const yaw = put();
      boat.draw(); // the places have had their turn in this picture already
      const [nx, nz, na] = ring.at(s + boat.v * dt);
      boat.next = [nx, nz, na]; // where it is when the people are drawn
      turned = was === null ? 0 : Math.atan2(sin(yaw - was), cos(yaw - was));
      was = yaw;
      p.set(...HIP).applyMatrix4(m);
      [me.x, me.y, me.z, me.yaw] = [p.x, p.y - 0.45, p.z, yaw];
      [me.vx, me.vy, me.vz] = [sin(yaw) * boat.v, 0, -cos(yaw) * boat.v];
      R.speed = boat.v;
      R.kmh = boat.v * 3.6;
      const k = min(1, dt * 4);
      R.g[2] += ((turned / max(dt, 0.01)) * boat.v - R.g[2]) * k;
      R.g[0] += ((boat.v - before) / max(dt, 0.01) - R.g[0]) * k;
      E.ride.on = true;
      E.ride.matrix.copy(m);
      const push = max(0, R.g[0]);
      rig.revs += (750 + 330 * boat.v + 500 * push - rig.revs) * k;
      [rig.load, rig.speed] = [min(1, 0.15 + 0.08 * boat.v + push), boat.v];
      sound?.set(rig, 0, m.elements[12] - 4 * sin(yaw), m.elements[13], m.elements[14] + 4 * cos(yaw));
      const h = play.hero;
      h?.show?.(true);
      h?.head?.(!play.view.eyes);
      h?.sit?.(R, dt, 1, play.online?.doing?.act ? play.online.doing : null);
      if (play.input.use && t > 6) ashore();
    },
    offer: () =>
      t > 6
        ? {
            id: 'out',
            d: 0,
            en: 'Straight back to the pier',
            th: 'กลับท่าเรือ',
            go: ashore,
          }
        : null,
    stop() {
      sound?.stop();
      sound = play.ride = null;
      [boat.x, boat.z, boat.a] = ring.at(0);
      boat.v = 0;
      boat.busy = false;
      boat.next = null;
      E.ride.on = false;
      play.hero?.stand?.();
      play.tell('ride', null);
    },
    camera() {
      const { me, ride: R } = play, e = p.set(HIP[0] + 0.02, HIP[1] + 0.72, 0).applyMatrix4(m).toArray(); // prettier-ignore
      if (eyes)
        return {
          at: e,
          eye: e,
          yaw: me.yaw,
          turned,
          speed: R.speed,
          view: 'inside',
          back: 1,
          up: 0,
          fov: 64,
          swing: 0.3,
        };
      return { at: [e[0], e[1] + 0.1, e[2]], eye: e, yaw: me.yaw, speed: R.speed, back: 7.6, up: 1.5, side: 0, pitch: -0.16, fov: 58, swing: 0.5, view: 'chase', matrix: m }; // prettier-ignore
    },
  });
  play.use('lotus boat', (me, reach) => {
    if (P.state === 'gone' || boat.busy || play.mode !== 'foot') return null;
    const [x, z] = P.toLocal(me.x, me.z), d = hypot(x - 4.6, z - 39.5); // prettier-ignore
    if (d > reach + 0.6 || abs(me.y - P.y0 - 0.75) > 1.2) return null;
    return {
      id: 'in',
      en: 'Boat through the red lotus',
      th: 'เรือชมทะเลบัวแดง',
      d,
      go: () => play.enter('lotus', {}),
    };
  });
}
