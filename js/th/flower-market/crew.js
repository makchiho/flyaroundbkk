// Who works here. The street is busiest from two to six in the morning, when nobody else in the city is out: so these come by the hour of the
// market and not by that of the town (js/mod/people.js), which leaves one in twenty at that time. Only for the page.
import { bloom, mound } from '../kit/flowers.js';
import { rank } from '../airport/rank.js';
const { sin, cos, PI, hypot, atan2 } = Math;
/** how full it is, 0..1: the small hours, a second wind before the evening's temple flowers, never empty */
export const full = (h) => (h < 1 ? 0.6 : h < 6.5 ? 1 : h < 9 ? 0.75 : h < 16 ? 0.45 : h < 21 ? 0.65 : 0.5);
const PACE = 0.85; // of a porter with a full cart
/** where porter i is at that time: up one side of the lane and down the other. -> { s, off, way: 1 down the lane, -1 up } */
export function porter(i, t, long) {
  const run = long - 6,
    u = ((((t * PACE) / run + i * 0.53) % 2) + 2) % 2,
    down = u < 1;
  return { s: 3 + (down ? u : 2 - u) * run, off: (down ? 1 : -1) * (0.55 + 0.25 * (i % 2)), way: down ? 1 : -1 };
}
/** o: sellers: [[x, z, turn], ...] behind their tables; buyers: [[x, z, turn], ...] before them; near: [{ x, z, turn, role, act }, ...] the ones
 *  with a face, near where a visitor arrives; scooters: [[x, z, turn], ...]; porters: how many; on(s, off): the lane; way: its direction, degrees */
export function crew(P, { sellers, buyers, near, scooters, porters, on, long, way }) {
  if (globalThis.process?.versions?.node) return;
  let folk = null,
    people = null;
  const seen = new Map(); // porter -> steps so far
  P.here(() => {
    import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('sellers', e.message));
    import('../../mod/people.js').then((m) => (people = m)).catch((e) => console.error('porters', e.message));
    rank(P, { cars: scooters.map(([x, z, turn]) => ({ id: 'scooter', x, z, turn })) }).catch((e) =>
      console.error('scooters', e.message),
    );
    import('../folk/index.js')
      .then(async ({ folk }) => {
        await folk.up;
        if (P.state === 'gone') return;
        const there = near.map(({ x, z, turn, ...o }, i) => {
          const [E, N] = P.site.toCountry(x, z),
            [e, n] = P.site.toCountry(x + sin((turn * PI) / 180), z + cos((turn * PI) / 180));
          return folk.put({ id: `${P.id} ${i}`, E, N, y: P.y0 + P.ground(x, z), yaw: atan2(e - E, n - N), ...o });
        });
        const watch = setInterval(() => {
          if (P.state === 'gone') (clearInterval(watch), there.forEach((p) => p?.remove()));
        }, 1000);
      })
      .catch((e) => console.error('faces', e.message));
  });
  P.tick((dt, eye, time, hour) => {
    if (!folk || !people || hypot(eye.x, eye.z) > 170) return;
    const f = full(hour);
    sellers.forEach(([x, z, turn], i) => {
      if ((i * 0.618) % 1 < f) folk.sit(P, x, P.ground(x, z), z, turn, 900 + i, folk.seller(900 + i, i % 3 === 0), 0);
    });
    buyers.forEach(([x, z, turn], i) => {
      if ((i * 0.618 + 0.3) % 1 < f) folk.sit(P, x, P.ground(x, z), z, turn, 960 + i, folk.guest(960 + i), 0);
    });
    for (let i = 0; i < porters; i++) {
      const p = porter(i, time, long),
        [x, z] = on(p.s - 1.15 * p.way, p.off), // behind the cart, hands on its bar
        [X, Z] = P.toScene(x, z),
        a = ((way + (p.way < 0 ? 180 : 0)) * PI) / 180 + P.site.turn,
        who = folk.seller(990 + i, false),
        seed = folk.seedOf(990 + i),
        steps = (seen.get(i) ?? 0) + (dt * PACE) / people.strideOf(PACE, seed, who);
      seen.set(i, steps % 1000);
      people.lead(X, P.y0 + P.ground(x, z), Z, atan2(-cos(a), sin(a)), 1, steps, PACE, 0, seed, who, 0);
    }
  });
}
/** a cart for sacks and bundles, pushed: its bar is at -z, 0.95 high */
export function cart(g, colours) {
  g.ink('metal', 0x4a6a8a, { age: 0.6 }).box(0, 0.3, 0.1, 0.72, 0.05, 1.3, { under: true });
  for (const x of [-0.33, 0.33]) g.tube([[x, 0.33, -0.55, 0.018], [x, 0.98, -0.72, 0.018]], 6); // prettier-ignore
  g.tube([[-0.33, 0.98, -0.72, 0.018], [0.33, 0.98, -0.72, 0.018]], 6); // prettier-ignore
  g.ink('plain', 0x1c1c1e);
  for (const x of [-0.39, 0.39]) for (const z of [-0.3, 0.5]) g.push().move(x, 0.15, z).turn(90).tilt(90).round([[0, -0.03], [0.15, -0.03], [0.15, 0.03], [0, 0.03]], g.fine ? 14 : 7).pop(); // prettier-ignore
  let k = 0;
  for (const [x, z, y] of [
    [-0.18, -0.25, 0.33],
    [0.18, 0.1, 0.33],
    [-0.17, 0.45, 0.33],
    [0.02, 0.12, 0.78],
  ]) {
    // prettier-ignore
    const c = colours[k++ % colours.length];
    g.at(x, y, z, k * 50, 0.8, (g) => {
      g.ink('plain', 0xd8d4c4, { age: 0.3 }).round([[0.2, 0], [0.27, 0.12], [0.27, 0.42], [0.2, 0.46]], g.fine ? 12 : 7); // prettier-ignore
      if (!g.close) return void mound(g, 0, 0.4, 0, 0.27, 0.22, c, 14);
      for (let i = 0; i < 16; i++) { const r = 0.23 * Math.sqrt((i + 0.5) / 16), a = i * 2.4; bloom(g, r * sin(a), 0.54 - r * 0.3, r * cos(a), 0.075, c); } // prettier-ignore
    });
  }
}
