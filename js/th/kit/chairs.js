// Chairs a visitor can sit down on, looking the way the chair does: at its table, at a stage, out to sea. (js/play/walk.js finds benches by
// itself, but there one looks to where one came from.) P.chairs(rows) in a place, with the rows of P.seat: all chairs of a table may be named,
// for one on which a guest of P.seat sits just now is not offered. One gets up backwards, away from the table. P.chairs(rows, when) offers them only
// while when() is true: the tables of an evening market.
const { hypot, atan2, sin, cos, PI, abs } = Math;
const rooms = new Map();
let ready = null;
/** does somebody of the place sit there at this hour? */
export const taken = (people, [x, y, z], hour) =>
  people.some(
    ({ is, rows, hours: [a, b] = [0, 24] }) =>
      is === 'seat' &&
      (a <= b ? hour >= a && hour < b : hour >= a || hour < b) &&
      rows.some((q) => abs(q[1] - y) < 0.4 && hypot(q[0] - x, q[2] - z) < 0.4),
  );
const load = () =>
  (ready ??= Promise.all([import('../../play/index.js'), import('../../play/walk.js'), import('../../engine.js')]).then(
    ([{ play }, walk, E]) =>
      play.use('place chair', (me) => {
        let best = null;
        for (const [P, sets] of rooms) {
          if (P.state === 'gone') {
            rooms.delete(P);
            continue;
          }
          const [mx, mz] = P.toLocal(me.x, me.z);
          for (const [rows, when] of sets) {
            if (when && !when()) continue;
            for (const row of rows) {
              const [x, y, z, turn = 0, high = 0.45] = row,
                d = hypot(x - mx, z - mz),
                floor = P.y0 + y - high;
              if (d > 0.95 || d > (best?.d ?? 9) || abs(me.y - floor) > 0.35 || taken(P.rows.people, row, E.hour)) continue;
              const a = (turn * PI) / 180,
                [X, Z] = P.toScene(x, z),
                [u, v] = P.toScene(x + sin(a), z + cos(a));
              best = { d, seat: { x: X, z: Z, y: floor, high, yaw: atan2(u - X, Z - v), brink: true, of: P, row } }; // brink: whoever gets up steps back
            }
          }
        }
        return best && { id: 'sit', en: 'Sit down', th: 'นั่ง', d: best.d, go: () => walk.sit(best.seat) };
      }),
  ));
export function chairs(P, rows, when) {
  rooms.set(P, [...(rooms.get(P) ?? []), [rows, when]]);
  if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
  load().catch((e) => console.error('chairs', P.id, e.message));
}
