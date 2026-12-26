// how far hanging hair leaves its place while the person walks: node tools/dev/hero/swing.mjs OUTFIT SPEED
import { make } from '../../../js/play/hero/build.js';
import { OUTFITS, cut } from '../../../js/play/hero/wardrobe.js';
import { Mover } from '../../../js/play/hero/motion.js';
import { Frame } from '../../../js/play/hero/pose.js';
import { Soft } from '../../../js/play/hero/soft.js';
const [, , id = 'rain', v = '1.4'] = process.argv,
  A = make(cut(OUTFITS.find((o) => o.id === id).look), 1),
  m = new Mover(A.rest, { tall: A.body.tall, fem: A.body.fem, seed: 5 }),
  f = new Frame(A.rest),
  s = new Soft(A.soft, A.rest);
for (let i = 0; i < 200; i++) {
  const z = (v * i) / 60;
  m.step(1 / 60, { x: 0, y: 0, z, yaw: Math.PI }, { vx: 0, vz: +v });
  f.bend(m.pose);
  s.step(1 / 60, f, { x: 0, y: 0, z, yaw: Math.PI, k: 1 });
  if (i > 100 && i % 25 === 0) console.log(i, s.list.slice(0, 8).map((b) => b.x.map((q, k) => ((q - b.tip[k]) * 100).toFixed(1)).join(',')).join('  ')); // prettier-ignore
}
