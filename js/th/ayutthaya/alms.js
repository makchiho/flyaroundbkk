// Alms at daybreak: monks come barefoot in single file, stand while people kneel and give, and walk on (the scene `alms` of js/th/folk/scenes.js; the monks
// take nothing from anybody's hand, it goes into the bowl). Here is what lies beside those who give, and when they come.
import { country, guests } from '../andaman-life.js';
import { bowl } from '../mae-salong-market/wares.js';
export const DAWN = [5.6, 7.1];
/** what has been brought: a pot of rice, a tray of small bags tied with a rubber band, flowers with candles and incense; and the shoes, taken off behind the mat */
function brought(g) {
  g.solid(false).ink('bamboo', 0xb08a4c, { age: 0.3 }).box(0, 0, 0, 1.5, 0.05, 0.36, { under: true });
  g.at(-0.52, 0.05, 0, 0, 1, (g) => g.ink('steel', 0xc8ccd0, { age: 0.15 }).round([[0.11, 0], [0.14, 0.03], [0.14, 0.16], [0.15, 0.17], [0.13, 0.16]], 16).ink('plain', 0xf4f0e4).round([[0.13, 0.14], [0.07, 0.19], [0, 0.2]], 12)); // prettier-ignore
  const n = g.fine ? 8 : 3;
  for (let i = 0; i < n; i++)
    g.at(-0.2 + 0.13 * (i % 4), 0.05, i < 4 ? -0.08 : 0.08, i * 50, 1, (g) => {
      // curry, vegetables, a sweet: each in its bag, the neck tied
      g.ink('glaze', [0xc87a2a, 0x5a8a34, 0xe8d8a8, 0xa83a20, 0xf0e0c0, 0x7a9a3a, 0xd8a040, 0xc05a2a][i], { age: 0 }).round([[0.02, 0], [0.052, 0.012], [0.05, 0.06], [0.014, 0.09]], 8); // prettier-ignore
      g.ink('plain', 0xe8ecec).round([[0.012, 0.09], [0.034, 0.13], [0, 0.125]], 6).ink('plain', 0xd83a3a).round([[0.017, 0.084], [0.017, 0.094]], 6);
    });
  g.at(0.42, 0.05, 0, 20, 1, (g) => bowl(g, 1));
  for (let i = 0; i < 4; i++) {
    const x = 0.56 + 0.045 * i, z = 0.03 * (i % 2); // prettier-ignore
    g.ink('leaf', 0x4a7a30).tube([[x, 0.06, z - 0.14, 0.007], [x + 0.01, 0.07, z + 0.07, 0.006]], 4).ink('petal', i % 2 ? 0xf0a8c8 : 0xf6f0e8).ball(x + 0.01, 0.08, z + 0.1, 0.022, 0.02, 0.035, 7); // prettier-ignore
  }
  // two pairs of sandals and a pair of shoes, side by side where they were slipped off
  for (const [i, x] of [-0.5, 0.06, 0.55].entries())
    for (const s of [-1, 1])
      g.at(x + s * 0.06, 0.062, -1 + 0.03 * s, s * 6, 1, (g) => {
        g.ink('plain', [0x2a2a30, 0x8a5a34, 0x3a5a8a][i], { age: 0.4 }).box(0, 0, 0, 0.09, 0.022, 0.25, { under: true });
        if (g.fine) g.ink('plain', [0xc83a30, 0x4a2c1a, 0xe8e4da][i]).tube([[-0.04, 0.022, -0.02, 0.008], [0, 0.05, 0.05, 0.009], [0.04, 0.022, -0.02, 0.008]], 5); // prettier-ignore
      });
}
/** rows of [x, y, z, turn]: people kneel there and look along turn (0 is +z); the monks need nine free metres on level ground to both sides of the metre and a half before them */
export function alms(P, rows, hours = DAWN) {
  const away = (r) => [r[0], r[1] - 60, r[2], 0, 0.001];
  const at = rows.map(([x, y, z, turn]) => { const a = (turn * Math.PI) / 180; return [x - 0.3 * Math.sin(a), y, z - 0.3 * Math.cos(a), turn]; }); // prettier-ignore
  const set = P.copies('alms', { near: 24, close: 6, far: 60, cast: false }, brought, at);
  let was = null;
  P.tick((dt, eye, time, h) => {
    const on = h >= hours[0] && h < hours[1];
    if (on === was) return;
    was = on;
    at.forEach((r, i) => set.set(i, on ? r : away(r)));
  });
  P.here((P) =>
    rows.forEach(([x, y, z, turn], i) =>
      guests(P, [x, z], hours, (folk, say, keep) => keep(folk.scene('alms', { ...country(P, x, y, z, turn), key: `${P.id} alms ${i}` }))),
    ),
  );
}
