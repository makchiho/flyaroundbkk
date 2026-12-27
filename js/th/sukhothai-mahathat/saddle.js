// Hiring a bicycle at the gate of a park, and the round through the old city of Sukhothai: Mahathat, Sa Si, Si Chum and back, some five kilometres,
// loveliest in the first hour of the day when the mist lies on the ponds. In the page only.
import { play } from '../../play/index.js';
import { leave } from '../../play/vehicles.js';
import { purse } from '../../play/hud/save.js';
import { toCountry } from '../../land/frame.js';
import { site } from '../site.js';
import { place as mahathat } from './place.js';
import { place as sasi } from '../sa-si/place.js';
import { place as sichum } from '../si-chum/place.js';
const { sin, cos, atan2, hypot, PI } = Math;
const PRICE = 30, NEAR = 30; // prettier-ignore
// where the roads arrive, each with a word on what is there
const ROUND = [
  { of: mahathat, at: [-26, 146], name: { en: 'Wat Mahathat', th: 'วัดมหาธาตุ' }, say: { en: 'Back at Wat Mahathat: the round is done', th: 'กลับถึงวัดมหาธาตุ ครบรอบแล้ว' } }, // prettier-ignore
  { of: sasi, at: [-92, -1], name: { en: 'Wat Sa Si', th: 'วัดสระศรี' }, say: { en: 'Wat Sa Si, across the footbridge. Next: Wat Si Chum', th: 'วัดสระศรี ข้ามสะพานไป ต่อไปวัดศรีชุม' } }, // prettier-ignore
  { of: sichum, at: [3, 148], name: { en: 'Wat Si Chum', th: 'วัดศรีชุม' }, say: { en: 'Wat Si Chum: look through the gap in the wall. Next: back to Wat Mahathat', th: 'วัดศรีชุม มองผ่านช่องกำแพง แล้วกลับวัดมหาธาตุ' } }, // prettier-ignore
].map((s) => ({ ...s, EN: site(s.of).toCountry(...s.at) }));
let tour = null,
  clock = 0; // { next, left: how many stops are still to come }
async function show() {
  const { hud } = await import('../../play/hud/index.js'),
    s = ROUND[tour.next];
  hud.goal(...s.EN, s.name);
}
function ride() {
  if (!tour || play.mode !== 'drive') return;
  const [E, N] = toCountry(play.me.x, play.me.z),
    s = ROUND[tour.next];
  if (hypot(E - s.EN[0], N - s.EN[1]) > NEAR) return;
  play.tell('hint', s.say, 7);
  if (!--tour.left) return void ((tour = null), (clock = clearInterval(clock)));
  tour.next = (tour.next + 1) % ROUND.length;
  show();
}
/** set: the copies that stand there, rows: where. */
export function hire(P, set, rows) {
  const id = P.spec.id,
    from = ROUND.findIndex((s) => s.of.id === id),
    gone = new Set();
  const nearest = (me) => {
    const [x, z] = P.toLocal(me.x, me.z);
    let best = null;
    rows.forEach((r, i) => {
      const d = hypot(r[0] - x, r[2] - z);
      if (!gone.has(i) && (!best || d < best.d)) best = { i, r, d };
    });
    return best;
  };
  const take = ({ i, r }) => {
    if (!purse.pay(PRICE, 'Bicycle')) return play.tell('hint', { en: 'Not enough money', th: 'เงินไม่พอ' }, 4);
    gone.add(i);
    set.set(i, [r[0], r[1], r[2], 0, 1e-4]);
    // drawn out of the row backwards, on to the way, and turned along it
    const a = (r[3] * PI) / 180,
      out = [r[0] - sin(a) * 1.8, r[2] - cos(a) * 1.8],
      [x, z] = P.toScene(...out),
      [u, v] = P.toScene(out[0] + cos(a), out[1] - sin(a)),
      s = leave({ id: 'bicycle', x, z, a: atan2(-(v - z), u - x) });
    play.enter('drive', { ride: { from: 'stand', v: s, id: 'bicycle' } });
    if (from < 0) return;
    clock ||= setInterval(ride, 500);
    tour = { next: (from + 1) % ROUND.length, left: ROUND.length };
    play.tell('hint', { en: 'Round the old city: follow the line from temple to temple', th: 'ปั่นรอบเมืองเก่า ตามเส้นไปทีละวัด' }, 7);
    show();
  };
  play.use('bicycle ' + id, (me, reach) => {
    if (P.state !== 'on' || P.hidden || play.mode !== 'foot') return null;
    const b = nearest(me);
    return !b || b.d > reach ? null : { id: 'bicycle', say: { en: `Hire a bicycle, ${PRICE} baht`, th: `เช่าจักรยาน ${PRICE} บาท` }, d: b.d, go: () => take(b) }; // prettier-ignore
  });
}
