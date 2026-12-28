// The middle of Betong: the clock tower on its roundabout, and on the green at the corner the old giant of a postbox, a red column of concrete
// near three metres high that had a loudspeaker in its head, for the news. 0 is the island of the roundabout, +x east, +z south.
import { clockTower } from '../kit/town.js';
import { mound } from '../kit/flowers.js';
import { BOX } from './place.js';
export { place } from './place.js';
const { sin, cos, PI } = Math,
  RED = 0xb81d1f;
function letterbox(g) {
  const n = g.close ? 40 : g.fine ? 24 : 12;
  g.ink('terrazzo', 0xb7b0a4).round([[1.5, -0.5], [1.5, 0.12], [1.46, 0.14], [1.12, 0.14], [1.12, 0.28], [1.09, 0.3], [0.62, 0.3]], n); // prettier-ignore
  g.ink('lacquer', 0x23201e, { age: 0.3 }).round([[0.62, 0.3], [0.62, 0.52], [0.58, 0.56], [0.52, 0.58]], n); // prettier-ignore
  // the column, a belt under its head, the head itself and a cap like a lid
  g.ink('lacquer', RED, { age: 0.25 }).round([[0.52, 0.58], [0.52, 2.16], [0.56, 2.2], [0.58, 2.26], [0.56, 2.32], [0.53, 2.35], [0.53, 2.78], [0.62, 2.82], [0.65, 2.88], [0.62, 2.94], [0.5, 3.04], [0.3, 3.13], [0.1, 3.17], [0, 3.18]], n); // prettier-ignore
  g.ball(0, 3.22, 0, 0.09, 0.08, 0.09, 12);
  // slits all round the head, where the voice came out
  g.ink('plain', 0x140908);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; g.push().turn((a * 180) / PI).box(0, 2.42, 0.531, 0.05, 0.27, 0.012).pop(); } // prettier-ignore
  // the mouth, with its lip, and the plate with the hours
  g.box(0, 1.79, 0.505, 0.4, 0.055, 0.045);
  g.ink('lacquer', RED, { age: 0.15 }).push().move(0, 1.865, 0.53).tilt(28).box(0, 0, 0.03, 0.5, 0.022, 0.1).pop(); // prettier-ignore
  g.ink('gold').push().move(0, 1.5, 0.505).box(0, 0, 0, 0.42, 0.02, 0.05).pop(); // prettier-ignore
  if (!g.fine) return;
  g.ink('steel', 0xc9b27a).box(0, 0.78, 0.512, 0.36, 0.44, 0.022).ink('plain', 0x2a1a12).box(0.12, 0.98, 0.524, 0.03, 0.05, 0.01); // prettier-ignore
}
export function build(P) {
  P.part('clock tower', { near: 130, close: 34, far: 1200 }, (g) => {
    g.ink('concrete', 0xa8a294, { age: 0.5 }).round([[2.9, -0.5], [2.9, 0.34], [2.8, 0.4], [2.3, 0.4]], 28); // prettier-ignore
    g.ink('mud', 0x5a4530).round(
      [
        [2.3, 0.33],
        [0, 0.34],
      ],
      20,
    );
    g.at(0, 0.3, 0, 0, 1, (g) => clockTower(g, 11.5, { style: 'plain', colour: 0xefe6d0, hour: 6.02 }));
  });
  P.part('flowers', { near: 45, close: 12, far: 200 }, (g) => {
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; mound(g, 2.52 * cos(a), 0.36, 2.52 * sin(a), 0.3, 0.26, [0xf2c22e, 0xc9455a, 0xf4efe2, 0xb877c4][i % 4], g.close ? 22 : 10); } // prettier-ignore
  });
  P.part('postbox', { near: 90, close: 16, far: 900 }, (g) =>
    g.at(...BOX, 135, 1, (g) => {
      letterbox(g);
      g.push().move(0, 1.19, 0.535);
      P.sign(g, ['ไปรษณีย์', 'POST'], 0.52, 0.26, { back: 0xf7f2e6, ink: 0xa3141a, thick: 0.02 });
      g.pop();
    }),
  );
  P.lamp(-15.9, 4.75, 13.4, 0.7, 0xffdca8);
  P.part('lantern', { near: 60, far: 400 }, (g) =>
    g.at(-15.9, 0.95, 13.4, 0, 1, (g) => {
      g.ink('metal', 0x2c3a36, { age: 0.3 }).round([[0.13, -0.3], [0.13, 0.3], [0.05, 0.5], [0.045, 3.6], [0, 3.6]], 10); // prettier-ignore
      g.ink('lamp', 0xffe6bc).ball(0, 3.8, 0, 0.17, 0.2, 0.17, 12).ink('metal', 0x2c3a36).round([[0.2, 3.95], [0.03, 4.12], [0, 4.12]], 12); // prettier-ignore
    }),
  );
  P.crowd(-9.2, 14.6, 2, 1.1, { y: 0.75, turn: 235, hours: [7, 21], snap: { share: 0.6 } });
  P.point({ id: 'betong-postbox', name: 'The giant postbox', local: 'ตู้ไปรษณีย์ใหญ่', x: -10.6, z: 13, r: 4, about: { en: 'There was a loudspeaker in its head. People stood round it for the news.', th: 'ข้างในหัวตู้เคยมีลำโพง คนมายืนฟังข่าวกันรอบ ๆ' } }); // prettier-ignore
}
