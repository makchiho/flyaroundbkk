// Tea in the open: one asks for it where it is made, sits down where there is a view, and drinks it in four sips. For any place, also on a slope:
//   tea(P, { at: [x, y, z], r: 1.7, hours: [6, 18], dish: { id, en, th, baht }, ask: { en, th }, answer: { en, th }, by: () => folk handle or null, act: null,
//            seats: [[x, y, z, turn, high = 0.45], ...], top: 0.69, reach: 0.6, cup: (g, full) => ... })
//   at: where one stands to ask. seats: y is the height of the seat (as for P.seat), high: over its floor, turn: the way one looks. top: how high over the floor
//   the cup stands, reach: how far before the middle of the seat.
// The seats are there for everybody, with tea or without. Call it in build(): it lays P.moves(). What one drinks is seen by oneself alone.
// (js/th/trang-breakfast/order.js is the same for a meal at the tables of a house.)
import { taken } from '../kit/chairs.js';
const { sin, cos, PI, hypot, abs, atan2, max } = Math;
const POUR = 1.4, // seconds until it stands there
  SIP = 3.2,
  SIPS = 4;
export const word = { buy: ({ en, th, baht }) => ({ en: `Buy ${en}, ${baht} baht`, th: `ซื้อ${th} ${baht} บาท` }), drink: { id: 'drink', en: 'Drink the tea', th: 'ดื่มชา' } }; // prettier-ignore
export function tea(
  P,
  { at, r = 1.7, hours, dish, ask, answer, by = () => null, act = null, seats, top = 0.69, reach = 0.6, cup },
) {
  const o = { paid: false, row: null, left: 0, t: 0, sip: 0 }; // row: the seat it is brought to; left: sips
  let hour = 0;
  const lay = (name, full) =>
    P.moves(name, { at: [at[0], at[1] - 90, at[2]], far: 30, cast: false }, (g) => cup(g, full), (m) => {
      if (!o.row || o.t < POUR || o.left > 0 !== full) return void m.position.set(at[0], at[1] - 90, at[2]);
      const [x, y, z, turn, high = 0.45] = o.row, a = (turn * PI) / 180, k = max(0, 1 - (o.t - POUR) * 2.5); // prettier-ignore
      m.position.set(x + reach * sin(a), y - high + top + 0.14 * k * k, z + reach * cos(a));
    }); // prettier-ignore
  lay('tea', true);
  lay('empty cup', false);
  P.here(async (Q) => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    let play, walk, E, pay; // prettier-ignore
    try {
      [{ play }, walk, E, { eaten: pay }] = await Promise.all(['play/index.js', 'play/walk.js', 'engine.js', 'play/hud/todo.js'].map((f) => import(new URL('../../' + f, import.meta.url).href))); // prettier-ignore
    } catch (e) {
      return console.error('tea', P.id, e.message);
    }
    if (Q.state === 'gone') return;
    const { body } = walk,
      name = 'tea of ' + Q.id,
      mine = (row) => body.mode === 'sit' && body.seat?.of === Q && body.seat.row === row;
    function buy() {
      if (!pay(dish, dish.baht)) return;
      Object.assign(o, { paid: true, row: null, left: 0, t: 0, sip: 0 });
      play.tell('say', { who: null, name: null, ...ask, secs: 2.2, mood: 'plain', you: true });
      setTimeout(() => by()?.say?.(answer).act?.('give'), 1500);
      setTimeout(() => by()?.act?.(act), 4200);
    }
    const sip = () => ((o.sip = SIP), play.act('drink', SIP - 0.4));
    const seat = (row, floor) => {
      const [x, , z, turn, high = 0.45] = row, a = (turn * PI) / 180, [X, Z] = Q.toScene(x, z), [u, v] = Q.toScene(x + sin(a), z + cos(a)); // prettier-ignore
      return {
        x: X, z: Z, y: floor, high, yaw: atan2(u - X, Z - v), brink: true, of: Q, row,
        // one stands up with the usual key when there is nothing (more) to drink
        offer: () => (row !== o.row || !o.left ? null : o.t < POUR + 0.6 || o.sip > 0 ? { ...word.drink, busy: true } : { ...word.drink, go: sip }),
      }; // prettier-ignore
    };
    play.use(name, (me) => {
      if (Q.state === 'gone') return (play.use(name, null), null);
      const [x, z] = Q.toLocal(me.x, me.z), y = me.y - Q.y0; // prettier-ignore
      let best = null;
      for (const row of seats) {
        const [u, v, w, , high = 0.45] = row, d = hypot(u - x, w - z); // prettier-ignore
        if (d > 1.05 || d > (best?.d ?? 9) || abs(y - v + high) > 0.45 || taken(Q.rows.people, row, E.hour)) continue;
        best = { id: 'sit', en: 'Sit down', th: 'นั่ง', d, go: () => walk.sit(seat(row, Q.y0 + v - high)) };
      }
      if (best || o.paid || hour < hours[0] || hour >= hours[1] || abs(y - at[1]) > 1.2) return best;
      const d = hypot(at[0] - x, at[2] - z);
      return d > r ? null : { id: 'order', d, ...word.buy(dish), go: buy };
    });
    Q.tick((dt, eye, time, h) => {
      hour = h;
      const row = seats.find(mine) ?? null;
      if (o.paid && row) Object.assign(o, { paid: false, row, left: SIPS, t: 0, sip: 0 });
      if (!o.row) return;
      o.t += dt;
      if (row !== o.row) {
        o.sip = 0;
        // got up: it waits a while where it stands
        if (hypot(eye.x - o.row[0], eye.z - o.row[2]) > 14) o.row = null;
      } else if (o.sip > 0 && (o.sip -= dt) <= 0) o.left--;
    });
  });
}
/** a cup without a handle on 0, tea in it or a rest of leaves */
export function bowl(g, full) {
  g.ink('glaze', 0xf2eee4).round([[0.02, 0], [0.024, 0.006], [0.042, 0.052], [0.038, 0.052], [0.02, 0.01], [0, 0.009]], g.sides(18, 9)); // prettier-ignore
  g.ink('glaze', full ? 0xa8782c : 0x6a5228);
  g.round(full ? [[0.036, 0.044], [0, 0.044]] : [[0.022, 0.014], [0, 0.014]], g.sides(18, 9)); // prettier-ignore
}
