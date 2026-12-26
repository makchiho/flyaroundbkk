// For pictures of the railway market with the real train: in the page js/th/view.html?place=maeklong&land=1
//   await (await import('/gulf/tools/dev/gulf/train.js')).default(P)   brings js/th/transit into the viewer; then
//   trainAt(u, way)   stops the clock at a moment when the front of a train is at u metres along the rail (0: the middle of the market);
//                     way -1: it comes in, 1: it leaves; u = null: nobody near
import { clock } from '../../../js/play/online/clock.js';
import { transit, life, settled } from '../../../js/th/transit/index.js';
import { consist } from '../../../js/th/transit/consist.js';
import { S0 } from '../../../js/th/maeklong/track.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export default async function (P) {
  life.init({ still: true });
  while (!transit.ready) await wait(50);
  const line = transit.lines.find((l) => l.id === 'maeklong'),
    f = P.update;
  P.update = (dt, eye, t) => (life.update(dt, eye), f.call(P, dt, eye, t));
  // the timetable of a line comes when the eye is near it
  for (let i = 0; i < 600 && !line.plan; i++) (P.update(0.1, E.camera.position, 0), await wait(50));
  const real = clock.time;
  window.trainAt = async (u, way = -1) => {
    let best = null,
      off = 1e9;
    for (let t = Math.floor(real()); t < real() + 5000; t += 0.25) {
      let near = false;
      line.each(t, S0 - 400, S0 + 300, (no, w, kind, s, v) => {
        near = true;
        const half = consist(line, line.kindOf(no), no, w).len / 2, front = S0 - s - w * half, d = Math.abs(front - u); // prettier-ignore
        if (u !== null && -w === way && Math.abs(v ?? 4) > 1 && d < off) [off, best] = [d, t];
      });
      if (u === null && !near) ((best = t), (t = 1e18));
      if (off < 0.6) break;
    }
    clock.time = () => best;
    console.log('train', u, 'off by', off.toFixed(1), 'm');
    for (let i = 0; i < 40; i++) {
      P.update(0.3, E.camera.position, best);
      await wait(20);
      if (i > 8 && settled()) break;
    }
  };
}
