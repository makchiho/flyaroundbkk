// Sam Phan Bok. The rock itself is no model: the land takes its shape from rock.js, and what stands here is only what people have brought. Car park,
// eating places and the pool with a name after the open map; where sign, boats and stalls stand is guessed.
import { shed, stall } from '../kit/houses.js';
import { lampPost } from '../kit/parts.js';
import { boat } from '../kit/town.js';
import { boards } from '../lotus-lake/boards.js';
import { line, LOW } from './boat.js';
import { FIGURES, height, part, river, water } from './rock.js';
import { place } from './place.js';
export { place };
const { cos, sin, PI } = Math;
// the nearest spot to x, z where two feet find level rock and no water
function firm(x, z) {
  for (let i = 0; i < 160; i++) {
    const r = 0.45 * Math.sqrt(i), a = i * 2.39996, u = x + r * cos(a), v = z + r * sin(a), y = height(u, v, true); // prettier-ignore
    if (part(u, v) < 0.99 || y < water(u, v) + 0.05) continue;
    if ([0, 1, 2, 3, 4, 5].every((k) => Math.abs(height(u + 0.55 * cos(k * 1.047), v + 0.55 * sin(k * 1.047), true) - y) < 0.12))
      return [u, y, v];
  }
  return null;
}
const FINGERS = [-684, -324];
const LANDING = [58, -30]; // prettier-ignore
const HUES = [0xb8322c, 0x2a6a9a, 0x2f7a4a, 0xc88a28];
export function build(P) {
  const low = river() < 1.2;
  // ---- on the bank: where one leaves the car ----
  P.part('stalls', { close: 14 }, (g) => {
    for (const [x, z, turn, goods, i] of [[-716, -287, 135, 'food', 0], [-721, -292, 135, 'fruit', 1], [-726, -297, 135, 'cloth', 2]]) g.at(x, P.ground(x, z), z, turn, 1, (g) => stall(g, 2.4, { goods, seed: i, colour: HUES[i] })); // prettier-ignore
  });
  P.roof(-733, -276, 45, 6, 11, P.ground(-733, -276) + 2.9);
  P.part('shelter', { close: 14 }, (g) =>
    g.at(-733, P.ground(-733, -276), -276, 45, 1, (g) => shed(g, 6, 11, { h: 2.9, colour: 0x9a5a3a })),
  );
  P.part('board', { near: 120, close: 14 }, (g) =>
    g.at(-703, P.ground(-703, -304), -304, -45, 1, (g) => {
      g.ink('teak', 0x5a4030, { q: 1, age: 0.5 }).both((g) => g.box(2.1, -0.4, 0, 0.18, 3, 0.18));
      g.box(0, 1.25, 0, 4.0, 1.15, 0.1);
      g.at(0, 1.32, 0.06, 0, 1, (g) => P.sign(g, ['สามพันโบก', 'SAM PHAN BOK'], 3.7, 1.0, { back: 0x4a3424, ink: 0xf2e6cc }));
    }),
  );
  // where the trodden way leaves the bank: how far it is to what (the pool is the zero of the place, the boats lie at LANDING)
  P.part('fingers', { near: 90, close: 14 }, (g) => {
    const [x, z] = FINGERS;
    g.at(x, P.ground(x, z), z, 0, 1, (g) => {
      g.ink('teak', 0x5a4030, { age: 0.6 }).round([[0.09, -0.4], [0.08, 2.5], [0, 2.56]], 8); // prettier-ignore
      [
        ['แก่งหิน สามพันโบก', 'ROCK POOLS', 0, 0],
        ['ท่าเรือ', 'BOATS', ...LANDING],
      ].forEach(([th, en, u, v], i) => {
        const d = Math.round(Math.hypot(u - x, v - z) / 50) * 50;
        g.push().turn((Math.atan2(u - x, v - z) * 180) / Math.PI - 90).move(0.72, 1.72 - i * 0.46, 0); // prettier-ignore
        g.ink('teak', 0x4a3424, { q: 1, age: 0.4 }).box(0, 0, 0, 1.5, 0.38, 0.06);
        for (const t of [0, 180])
          (g.push().turn(t).move(0, 0.03, 0.04),
            P.sign(g, [th, `${en} ${d} m`], 1.4, 0.32, { back: 0x4a3424, ink: 0xf2e6cc }),
            g.pop());
        g.pop();
      });
    });
  });
  // ---- after dark: a bulb under every parasol, posts on the way down, a lantern where the boats lie ----
  for (const [x, z] of [[-716, -287], [-721, -292], [-726, -297], [-733, -276]]) P.lamp(x, P.ground(x, z) + 1.9, z, 0.45, 0xffd09a); // prettier-ignore
  const posts = [[-745, -272], [-712, -300], [-694, -322]]; // prettier-ignore
  P.part('lamp posts', { near: 90, close: 0 }, (g) => {
    for (const [x, z] of posts) g.at(x, P.ground(x, z), z, 0, 1, (g) => lampPost(g, 3.4));
    if (!low) return;
    // a bamboo wedged into a crack, and an oil lamp on it
    const x = LOW.out[0] - 0.9, z = LOW.out[1] + 0.3, y = height(x, z, true); // prettier-ignore
    g.ink('bamboo', undefined, { age: 0.5 }).tube([[x, y - 0.1, z, 0.03], [x + 0.05, y + 1.2, z, 0.028], [x + 0.02, y + 2.1, z - 0.02, 0.022]], 7); // prettier-ignore
    g.tube(
      [
        [x + 0.02, y + 2.0, z, 0.012],
        [x + 0.36, y + 2.06, z, 0.012],
      ],
      5,
    );
    g.at(x + 0.34, y + 1.7, z, 0, 1, (g) => {
      g.ink('metal', 0x6a2420, { age: 0.5 }).round([[0.075, 0], [0.08, 0.05], [0.04, 0.07]], 12).round([[0.05, 0.22], [0.07, 0.24], [0.03, 0.29], [0.02, 0.3]], 12); // prettier-ignore
      g.ink('lamp', 0xffc070).round(
        [
          [0.04, 0.07],
          [0.06, 0.12],
          [0.045, 0.22],
        ],
        12,
      );
      g.ink('steel').both((g) => g.tube([[0.03, 0.02, 0, 0.005], [0.085, 0.12, 0, 0.005], [0.05, 0.27, 0, 0.005], [0, 0.36, 0, 0.005]], 4)); // prettier-ignore
    });
  });
  for (const [x, z] of posts) P.lamp(x, P.ground(x, z) + 3.4, z, 0.8);
  if (low) P.lamp(LOW.out[0] - 0.9, height(...LOW.out, true) + 1.85, LOW.out[1] + 0.3, 0.7);
  // ---- the boats from upstream ----
  const y = river(), lie = [[0, 0, 62], [3.4, 2.4, 55], [-3.6, -1.6, 70]]; // prettier-ignore
  lie.forEach(([a, b, turn], i) =>
    P.moves(
      'boat ' + i,
      { at: [LANDING[0] + a, y - 0.02, LANDING[1] + b], far: 500 },
      (g) => boards(boat(g, 11, { colour: HUES[i] }), 11),
      (o, t) => {
        o.position.y = y - 0.02 + 0.02 * sin(t * 1.1 + i * 2);
        o.rotation.set(0, ((turn + 1.2 * sin(t * 0.31 + i)) * PI) / 180, 0.02 * sin(t * 0.83 + i));
      },
    ),
  );
  line(P, y, low);
  if (low) {
    // ---- people on the rock, each where there is room for two feet ----
    const near = (x, z, n, r, turn) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI + x, at = firm(x + r * cos(a), z + r * sin(a)); // prettier-ignore
        if (at) P.crowd(at[0], at[2], 1, 0.01, { y: at[1], turn: turn ?? (Math.atan2(x - at[0], z - at[2]) * 180) / PI });
      }
    };
    for (const f of FIGURES) near(f[0][0], f[0][1], 3, 4.6);
    near(-6, 8, 4, 7);
    near(38, -8, 3, 3, 60);
    near(-70, 30, 2, 3);
    near(-664, -344, 3, 3);
  }
  // ---- to find ----
  const [mouse, heart] = FIGURES.map((f) => f[0]);
  const spot = (id, name, local, x, z, r, en, th) => P.point({ id, name, local, x, z, r, y: height(x, z), about: { en, th } });
  spot('mouse', 'The Mouse', 'โบกมิกกี้เมาส์', mouse[0], mouse[1], 6, 'Three holes that have grown together: a face and two round ears. Everybody who comes here looks for it.', 'หลุมสามหลุมที่เชื่อมติดกันเป็นใบหน้ากับหูกลมสองข้าง ใครมาก็ตามหา'); // prettier-ignore
  spot('heart', 'The Heart', 'โบกหัวใจ', heart[0], heart[1], 5, 'Two holes side by side and the water between them has done the rest.', 'หลุมสองหลุมเคียงกัน แล้วสายน้ำก็แต่งต่อจนเป็นรูปหัวใจ'); // prettier-ignore
  spot('emerald', 'Emerald Pool', 'สระมรกต', 0, 0, 12, 'What the river leaves behind when it falls stays clear and green until the next rains. A stone turning in an eddy makes a hollow; the hollow keeps the stone, and flood after flood they grind on.', 'น้ำที่ค้างอยู่เมื่อแม่น้ำลดจะใสและเป็นสีเขียวจนถึงฝนหน้า ก้อนหินที่หมุนในวังน้ำวนขุดหินจนเป็นแอ่ง แล้วแอ่งก็กักก้อนหินนั้นไว้ขุดต่อทุกฤดูน้ำหลาก'); // prettier-ignore
  spot('narrows', 'The Mekong', 'แม่น้ำโขง', 60, -40, 14, 'In the rains the river fills its bed from bank to bank, half a kilometre and more. In the dry months it runs in this channel alone. The other side is Laos.', 'หน้าฝนแม่น้ำเต็มฝั่งกว้างกว่าครึ่งกิโลเมตร หน้าแล้งเหลือเพียงร่องน้ำนี้ ฝั่งตรงข้ามคือประเทศลาว'); // prettier-ignore
  spot('landing', 'Boats up the river', 'ท่าเรือหางยาว', LOW.out[0], LOW.out[1], 6, 'A boat every few minutes. It follows the only water that is left in the dry months, some fifty to a hundred metres wide between walls of rock.', 'มีเรือออกทุกไม่กี่นาที แล่นไปตามร่องน้ำเดียวที่เหลือในหน้าแล้ง กว้างราวห้าสิบถึงหนึ่งร้อยเมตรระหว่างผาหิน'); // prettier-ignore
  P.sound('water', LANDING[0], 0.3, LANDING[1], { r: 60 });
  if (low) P.sound('stream', 60, 0.3, -40, { r: 60, gain: 3 }); // the whole river goes through here
  P.sound('birds', -190, 14, 90, { r: 120 });
  P.engines = 380; // the channel lies between walls of rock: a boat is heard when it is near (js/sound/underway.js)
  if (low) for (const [x, z] of [[52, 12], [30, 4], [0, 0], [-60, 26], [-121, 41], [-151, 23]]) P.sound('hollows', x, height(x, z) ?? 0, z, { r: 26 }); // prettier-ignore
}
