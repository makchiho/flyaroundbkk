// Light and weather over the real land, without houses: js/land/test.js draws the ground, this adds the weather and the camera's lens.
//   node S/tools/page.js NAME out.png js/sky/country.html "await view({ lon: 98.49, lat: 18.59, up: 40, yaw: 90, hour: 6.8, day: [2026, 1, 10], w: 'live' })"
import { look } from '../land/test.js';
import * as THREE from 'three';
import * as E from '../engine.js';
import * as weather from '../mod/weather.js';
import * as lens from '../mod/lens.js';
import { dayOf } from './almanac.js';
import { climate } from './climate.js';
import { HOUSE_DAY, here } from './index.js';
import { mist } from './mist.js';
import { toCountry } from '../land/frame.js';
document.title = 'wait';
await weather.init({ still: true });
await lens.init();
const ahead = new THREE.Vector3();
/** lon, lat, up, yaw, pit, fov as in look(); hour, day [y, m, d], w (weather); the rest wins over the climate, see force in weather.js */
window.view = async ({
  lon,
  lat,
  up = 1.7,
  yaw = 0,
  pit = 0,
  fov = 60,
  hour = 17,
  day,
  w = 'live',
  frames = 6,
  storms,
  say,
  ...f
}) => {
  E.setDay(day ? dayOf(...day) : HOUSE_DAY);
  for (const k in weather.force) delete weather.force[k];
  await look({ lon, lat, up, yaw, pit, fov, h: hour, n: 1 });
  const [e, n] = toCountry(E.camera.position.x, E.camera.position.z);
  if (storms)
    f.storms = storms.map((q, i) => {
      const s = {
        east: 0,
        north: 20000,
        r: 5000,
        top: 12000,
        grown: 1,
        rain: 1,
        anvil: 1,
        bolts: 0,
        lean: [0.3, 0.1],
        id: 0.37 * (i + 1),
        k: [i, 1, 1],
        ...q,
      };
      return { ...s, E: e + s.east, N: n + s.north, dist: Math.hypot(s.east, s.north) };
    });
  Object.assign(weather.force, f);
  weather.set(w, 0);
  for (let i = 0; i < frames; i++) {
    weather.update(i ? 0 : 0.016, E.camera.position);
    E.camera.getWorldDirection(ahead).multiplyScalar(60).add(E.camera.position);
    E.frame(i ? 0 : 0.016, ahead, 60);
    await new Promise((r) => setTimeout(r, 0));
  }
  if (say) {
    const { storms: S, season, ...c } = climate(e, n, here.day, hour, weather.now.sec);
    for (const k in c) if (typeof c[k] === 'number') c[k] = +c[k].toFixed(2);
    console.log(
      JSON.stringify({
        ...c,
        near: S.slice(0, 3).map((q) => [q.dist | 0, +q.rain.toFixed(2)]),
        floor: here.floor | 0,
        relief: here.relief | 0,
        town: here.town,
        sunk: mist.sunk,
      }),
    );
  }
};
Object.assign(window, { weather, lens, here, mist });
document.title = 'ready';
