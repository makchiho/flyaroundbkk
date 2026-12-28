// Chairs a visitor can sit down on, looking the way the chair does: at its table, at a stage, out to sea. (js/play/walk.js finds benches by itself, but
// there one looks to where one came from.) Any place: P.here((P) => chairs(P, [[x, z, turn, height of the seat, floor], ...])), metres of the place, turn as for P.seat.
// One gets up backwards, away from the table. Leave out the chairs on which somebody sits.
const { hypot, atan2, sin, cos, PI, abs } = Math;
const rooms = new Map();
let ready = null;
const load = () =>
  (ready ??= Promise.all([import('../../play/index.js'), import('../../play/walk.js')]).then(([{ play }, walk]) =>
    play.use('chair', (me) => {
      let best = null;
      for (const [P, rows] of rooms) {
        if (P.state === 'gone') {
          rooms.delete(P);
          continue;
        }
        for (const row of rows) {
          const [x, z, turn, high = 0.45, floor = 0] = row;
          const [X, Z] = P.toScene(x, z), d = hypot(X - me.x, Z - me.z), y = P.y0 + floor; // prettier-ignore
          if (d > 0.95 || d > (best?.d ?? 9) || abs(me.y - y) > 0.35) continue;
          const a = (turn * PI) / 180, [u, v] = P.toScene(x + sin(a), z + cos(a)); // prettier-ignore
          best = {
            d,
            seat: {
              x: X,
              z: Z,
              y,
              high,
              yaw: atan2(u - X, Z - v),
              brink: true,
              of: P,
              row,
              offer: () => meals.get(P)?.(row) ?? null,
            },
          }; // brink: whoever gets up steps back; of, row: for order.js
        }
      }
      return best && { id: 'sit', en: 'Sit down', th: 'นั่ง', d: best.d, go: () => walk.sit(best.seat) };
    }),
  ));
/** order.js: what the key does for whoever sits there, (row) => offer or null; js/play/walk.js says what an offer is */
export const meals = new WeakMap();
export function chairs(P, rows) {
  if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
  rooms.set(P, rows);
  load().catch((e) => console.error('chairs', P.id, e.message));
}
