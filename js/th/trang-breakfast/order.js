// A word at a counter, and what was ordered stands on the table once one has sat down; then it is eaten in four bites. For any place whose
// seats come from chairs() in chairs.js:
//   const meal = order(P, { at: [x, z], r: 1.7, hours: [5.5, 11], dish: { id, en, th, baht }, ask: { en, th }, answer: { en, th }, by: () => folk handle, act: 'chop',
//                           tray: (g) => ..., bites: [(g) => ..., x 4], top: 0.76, reach: 0.38 })
//   at: where one stands to order. by: who hears it, one of guests() in ../andaman-life.js, and what they go back to. tray, bites: models on 0, + z looks to
//   who eats. top: height of the table over the floor of the seat, reach: from the middle of the seat to the plate.
// Each press of the key is a mouthful (the offer of the seat); where nobody asks the seat for its offer one eats by oneself.
// Call it in build(), it lays P.moves(). What one eats is seen by oneself alone.
const { sin, cos, PI, hypot, max } = Math;
import { meals } from './chairs.js';
const SERVE = 1.4,
  BITE = 5,
  CHEW = 3.4; // seconds until it is on the table, from one mouthful to the next, and how long one takes // prettier-ignore
export function order(P, { at, r = 1.7, hours, dish, ask, answer, by, act = null, tray, bites, top = 0.76, reach = 0.38 }) {
  const o = { paid: false, row: null, left: 0, t: 0, chew: 0, asked: false }; // row: the seat it is served at; left: mouthfuls
  let hour = 0;
  const lay = (name, model, there) =>
    P.moves(name, { at: [at[0], 0, at[1]], far: 30, cast: false }, model, (m) => {
      if (!o.row || o.t < SERVE || !there()) return void m.position.set(at[0], -60, at[1]);
      const [x, z, turn, , floor = 0] = o.row, a = (turn * PI) / 180, k = max(0, 1 - (o.t - SERVE) * 2.5); // prettier-ignore
      m.position.set(x + reach * sin(a), floor + top + 0.14 * k * k, z + reach * cos(a)); // set down from a hand's height
      m.rotation.set(0, a + PI, 0);
    });
  lay('tray', tray, () => true);
  bites.forEach((model, i) => lay('bite ' + (i + 1), model, () => i < o.left));
  P.here(async (Q) => {
    const name = 'meal ' + P.id;
    let play, body, pay; // prettier-ignore
    try {
      if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
      [{ play }, { body }, { eaten: pay }] = await Promise.all([import('../../play/index.js'), import('../../play/walk.js'), import('../../play/hud/todo.js')]); // prettier-ignore
    } catch (e) {
      return console.error('order', P.id, e.message);
    }
    if (Q.state === 'gone') return;
    play.use(name, (me) => {
      if (Q.state === 'gone') return (play.use(name, null), null);
      if (o.paid || hour < hours[0] || hour >= hours[1] || Math.abs(me.y - Q.y0) > 1.5) return null;
      const [x, z] = Q.toScene(...at), d = hypot(x - me.x, z - me.z); // prettier-ignore
      if (d > r) return null;
      return { id: 'order', d, en: `Buy ${dish.en[0].toLowerCase()}${dish.en.slice(1)}, ${dish.baht} baht`, th: `ซื้อ${dish.th} ${dish.baht} บาท`, go: buy };
    });
    function buy() {
      if (!pay(dish, dish.baht)) return;
      Object.assign(o, { paid: true, row: null, left: 0, t: 0 });
      play.tell('say', { who: null, name: null, ...ask, secs: 2.2, mood: 'plain', you: true });
      const cook = by();
      setTimeout(() => cook?.say?.(answer).act?.('give'), 1500);
      setTimeout(() => cook?.act?.(act), 4200);
    }
    const bite = () => ((o.chew = CHEW), play.act('eat', CHEW - 0.5));
    meals.set(Q, (row) => {
      o.asked = true;
      if (row !== o.row || !o.left) return null;
      const word = { id: 'eat', en: 'Eat', th: 'กิน' };
      return o.t < SERVE + 0.6 || o.chew > 0 ? { ...word, busy: true } : { ...word, go: bite };
    });
    Q.tick((dt, eye, time, h) => {
      hour = h;
      const row = body.mode === 'sit' && body.seat?.of === Q ? body.seat.row : null;
      if (o.paid && row) Object.assign(o, { paid: false, row, left: bites.length, t: 0, chew: 0 });
      if (!o.row) return;
      o.t += dt;
      if (row !== o.row) {
        o.chew = 0;
        // got up: it waits a while on the table
        if (hypot(eye.x - o.row[0], eye.z - o.row[1]) > 14) o.row = null;
        return;
      }
      if (o.chew > 0) {
        const was = o.chew;
        o.chew -= dt;
        if (was > CHEW - 2.2 && o.chew <= CHEW - 2.2) o.left--; // it has gone from the plate
      } else if (!o.asked && o.left && o.t > SERVE + 1.2 + (bites.length - o.left) * BITE) bite();
    });
  });
  return o;
}
