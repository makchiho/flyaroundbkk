// The great drum stands in the open in front, where one hears it best; behind it the shed with the lathe, the small ones and the skins.
import { COPY } from '../kit/mats.js';
import { shed } from '../kit/houses.js';
import { drum } from '../kit/parts.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
export function build(P) {
  P.part('great drum', { near: 60, close: 14, far: 200 }, (g) => {
    g.ink('teak', 0x6a4a30, { age: 0.6 }).box(0, 0, 0, 2.2, 0.16, 1.9, { under: true });
    g.at(0, 0.16, 0, 0, 1, (g) => drum(g, 1.15));
  });
  P.part('shed', { near: 90, far: 350 }, (g) => g.at(-4.4, 0, -3.6, 90, 1, (g) => shed(g, 6, 11, { h: 3 })));
  P.part('floor', { near: 60, far: 200, solid: 'floor' }, (g) =>
    g.ink('concrete', 0xa8a296, { age: 0.6 }).box(-4.4, -0.3, -3.6, 10.6, 0.36, 5.6),
  );
  // long drums and barrels in a row, as they come off the lathe: some bare wood, some already red
  const long = [], barrels = []; // prettier-ignore
  for (let i = 0; i < 7; i++)
    long.push([-8.9 + i * 0.62, 0.06, -5.6, noise(i) * 360, 0.85 + 0.25 * noise(i + 5), i % 3 ? 0x9a6a3c : 0x8a1c14]);
  for (let i = 0; i < 9; i++)
    barrels.push([
      -3.4 + (i % 5) * 0.72,
      i > 4 ? 0.62 : 0.06,
      i > 4 ? -5.65 : -5.6,
      noise(i + 9) * 360,
      1,
      [0x8a1c14, 0x9a6a3c, 0x8a1c14, 0x4a2a18][i % 4],
    ]);
  P.copies('long drums', { near: 40, close: 9, far: 120, solid: true }, (g) => {
    g.ink('teak', COPY, { age: 0.3 }).round([[0.13, 0], [0.16, 0.03], [0.08, 0.3], [0.09, 0.55], [0.17, 0.75], [0.185, 1], [0.16, 1.18]], g.close ? 18 : 9);
    g.ink('plain', 0xb99f74).round([[0.168, 1.13], [0.166, 1.18], [0.15, 1.195], [0, 1.2]], g.close ? 18 : 9);
    if (g.close) for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI, b = a + 0.22; g.ink('plain', 0xd8c49a).tube([[0.17 * cos(a), 1.12, 0.17 * sin(a), 0.004], [0.185 * cos(b), 0.78, 0.185 * sin(b), 0.004]], 3); } // prettier-ignore
  }, long); // prettier-ignore
  P.copies('barrels', { near: 40, close: 9, far: 120, solid: true }, (g) => {
    g.ink('lacquer', COPY, { age: 0.3 }).round([[0.23, 0.02], [0.28, 0.14], [0.29, 0.27], [0.28, 0.4], [0.23, 0.53]], g.close ? 20 : 10);
    g.ink('plain', 0xb99f74).round([[0.255, 0.47], [0.235, 0.535], [0.2, 0.545], [0, 0.545]], g.close ? 20 : 10);
    g.ink('plain', 0x2a1c14).round([[0.085, 0.546], [0, 0.55]], 12);
  }, barrels); // prettier-ignore
  // hides stretched on frames in the sun
  P.copies('hides', { near: 60, close: 12, far: 160 }, (g) => {
    g.push().tilt(-14).ink('bamboo', 0xb09868);
    g.box(-0.85, 0, 0, 0.06, 2, 0.06).box(0.85, 0, 0, 0.06, 2, 0.06).box(0, 1.86, 0, 1.9, 0.06, 0.06).box(0, 0.2, 0, 1.9, 0.06, 0.06);
    g.ink('cloth', COPY, { age: 0.3 }).sheet((u, v) => { const a = u * 2 * PI, r = v * (0.62 + 0.09 * cos(4 * a) + 0.04 * sin(3 * a)); return [r * cos(a) * 1.05, 1.06 + r * sin(a), 0.02 + 0.03 * sin(a * 3) * v]; }, 26, 4, { thick: 0.012 });
    if (g.fine) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, r = 0.62 + 0.09 * cos(4 * a) + 0.04 * sin(3 * a), k = Math.min(0.85 / Math.abs(cos(a) * 1.05 || 1e-3), 0.83 / Math.abs(sin(a) || 1e-3)); g.ink('plain', 0xd8c49a).tube([[r * cos(a) * 1.05, 1.06 + r * sin(a), 0.03, 0.006], [k * cos(a) * 1.05, 1.06 + k * sin(a), 0, 0.006]], 3); } // prettier-ignore
    g.pop();
  }, [[-7.6, 0, 3.6, 150, 1, 0xc8a878], [-5.2, 0, 4.6, 165, 1, 0xb08a5c], [-2.7, 0, 5.2, 178, 1, 0xd8c09a]]); // prettier-ignore
  P.copies('logs', { near: 50, far: 150, solid: true }, (g) => {
    g.push().move(0, 0.34, 0).roll(90).ink('bark', 0x6a5644).round([[0.34, -0.9], [0.35, 0], [0.33, 0.9]], 12).ink('teak', 0xc89a64).round([[0.34, 0.9], [0.17, 0.905], [0.16, 0.9], [0.15, 0.5], [0, 0.5]], 12).pop(); // prettier-ignore
  }, [[5.6, 0, -5.2, 10], [5.7, 0, -4.4, 8], [5.6, 0.6, -4.8, 12], [7.6, 0, -4.8, 95]]); // prettier-ignore
  P.part('name', { near: 60, far: 200 }, (g) => g.at(6.4, 0, 4.6, 60, 1, (g) => { g.ink('teak', 0x5a3a24).both((g) => g.box(0.9, 0, 0, 0.09, 1.9, 0.09)); P.sign(g.move(0, 1.35, 0.06), ['ลุงกลอง ทำกลองทุกขนาด', 'DRUMS, ANY SIZE'], 1.9, 0.6, { back: 0x7a1c14, ink: 0xf4e2b0, thick: 0.05 }); })); // prettier-ignore
  P.tree('mango', -9.6, 6.6, 6);
  P.lamp(-4.4, 2.7, -3.6, 0.8, 0xffe0b0);
  P.seat([[-1.4, 0.5, -4.4, 20]]);
  P.point({ id: 'great', name: 'The great drum', local: 'กลองใหญ่', x: 0, z: 3.2, r: 4, kind: 'view', about: 'It ought to go boom-BOOM.' }); // prettier-ignore
}
