// What a vehicle sounds like to js/mod/sound.js: engine by turns and load, tyres, horn, doors, indicator, knocks. Only names and numbers; the
// sounds themselves are made there. Silent as long as that part, or the visitor's wish to hear anything, is missing.
let sound = null;
import('../mods.js').then((m) => (sound = m.mods.sound));
const at = (p, more) => ({ x: p.x ?? p[0], y: (p.y ?? p[1]) + 0.6, z: p.z ?? p[2], ...more }),
  once = (name, p, more) => sound?.play?.(name, at(p, more)),
  cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function motor(S, p) {
  let e = null,
    rub = null, // the bodywork along a wall or over the ground, or tyres in gravel
    hold = 0,
    then = 0;
  const q = { rpm: 0, load: 0, speed: 0, slip: 0, surface: 'asphalt', inside: 0, x: 0, y: 0, z: 0 };
  // steel squeals on a wall and lower on the road; a keel on sand, or tyres that slide where nothing makes them sing, grate. The physics says
  // it only every other frame: between two touches it goes on for a moment
  function rubs(scraping, { x, y, z, slip, speed, surface }) {
    const now = performance.now() / 1000,
      loose = S.water || !scraping,
      much = scraping || (/asphalt|concrete|paving|water|metal|wood/.test(surface) ? 0 : slip * cl(speed / 5)),
      name = loose ? 'skid.loose' : 'scrape';
    hold = Math.max(much, hold - (now - then) * 4);
    then = now;
    if (hold < 0.06 || (rub && much && rub.name !== name)) {
      rub?.stop(0.12);
      rub = null;
    }
    if (hold < 0.06 || !sound?.loop) return;
    const how = { x, y: y - 0.3, z, gain: cl(hold * (0.35 + speed / 14), 0, 1.3), pitch: 0.75 + cl(speed / 25) * 0.55 };
    if (rub) rub.set(how);
    else if (much) rub = sound.loop(name, { ...how, rise: 0.04, bus: 'vehicles' });
  }
  return {
    start() {
      if (!sound?.engine) return;
      e = sound.engine(S.sound, at(p, { own: true }));
      e.start?.();
    },
    set(rig, inside, x, y, z) {
      if (!e) return;
      const w = rig.wheels?.find((k) => k.on);
      q.x = x;
      q.y = y + 0.6;
      q.z = z;
      q.rpm = rig.revs;
      q.load = rig.load;
      q.speed = Math.abs(rig.speed);
      q.slip = cl(Math.max(0, ...(rig.wheels || []).map((k) => (k.on && k.slide ? k.slip / 9 : 0))));
      q.surface = w?.kind || 'water';
      rubs(rig.scraping || 0, q);
      q.inside = inside;
      e.set(q);
      sound.inside?.(inside);
    },
    stop() {
      e?.stop?.();
      rub?.stop(0.1);
      e = rub = null;
      sound?.inside?.(0);
    },
  };
}
// the wipers: k 0 on their way up, 1 on their way back; time: seconds of both together
export const wipe = (k, time, inside) =>
  sound?.play?.('car.wiper', { k, pitch: 1.4 / time, gain: inside ? 1 : 0.3, bus: 'own', vary: 0.02 });
let hooting = null;
export function horn(S, yes, p) {
  hooting?.stop?.(0.05);
  hooting = null;
  if (!yes || !sound) return;
  if (S.horn === 'horn.bell') once('horn.bell', p);
  else hooting = sound.loop?.(S.horn, at(p));
}
export function door(S, p, opens) {
  if (S.two || S.water || S.kind === 'cycle' || S.kind === 'tuktuk') return;
  once(S.id === 'van' || S.id === 'bus' ? 'door.van' : 'door.car', p, { pitch: opens ? 1.12 : 1, gain: opens ? 0.6 : 1 });
}
export const tick = (on, inside) => sound?.play?.('indicator', { gain: inside ? 0.8 : 0.25, pitch: on ? 1 : 0.86 });
export const gear = (S, p) => once('gear', p, { gain: S.mass > 5000 ? 0.7 : 0.3 });
// power: metres a second into it; into: 'car' | 'wall' | 'tree' | 'rail' | 'person', if one knows. What it sounds like: js/sound/crash.js
export const bump = (power, p, S, into) =>
  sound?.hits?.({ ...at(p), speed: power, mass: S.mass, into }) ?? once('bump', p, { gain: cl(power / 8, 0.15, 1) });
export const land = (power, p) => once('land', p, { gain: cl(power / 8, 0.1, 1) });
// a joint in the deck of a bridge under one axle, and the gate that knows you
export const joint = (fast, S, p, inside) =>
  once('land', p, { gain: cl(fast / 60, 0.05, 0.4) * (inside ? 1 : 0.6), pitch: S.mass > 5000 ? 1.1 : 1.7 });
export const beep = (p) => once('ui.beep', p, { gain: 0.6 });
export const splash = (power, p) => once('splash', p, { gain: cl(power / 5, 0.2, 1) });
