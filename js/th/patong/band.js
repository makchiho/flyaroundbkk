// Who makes the evening of Bangla Road: two guitars and a drum before the painted wall at its beginning, one alone with a guitar further up,
// those who stop and listen, and the cooks behind the food stalls. js/th/folk draws them while somebody is near.
import { country, guests } from '../andaman-life.js';
const { sin, cos, atan2, PI } = Math;
const EVENING = [18, 24];
// [s, t] on the street (metres along, metres across), the turn against the street, who plays, where the listeners stand: [degrees from the way the
// players look (to their left plus), metres, what they do]; before the trio the way from the arrival (azimuths -50 to 30) stays open
const BANDS = [
  { id: 'trio', at: [19.9, 1.3], turn: -90, play: [['strum', -1.25], ['strum', 0.1], ['drum', 1.4]], hear: [[-64, 3.3, 'clap'], [-79, 2.7, 'watch'], [38, 3.5, 'watch'], [72, 3.2, 'photo']] },
  { id: 'alone', at: [220, 4.4], turn: -90, play: [['strum', 0]], hear: [[-30, 2.7, 'watch'], [-8, 3, 'clap'], [30, 2.9, 'watch']] },
]; // prettier-ignore

/** what they have with them: boxes of sound with a cable, stands for the voices, the open case, a string of bulbs on the ground */
function gear(g, P, { play }) {
  const l = play.length > 1 ? 2.2 : 1.1;
  for (const x of play.length > 1 ? [-l, l] : [l])
    g.at(x, 0, -0.35, x * -8, 1, (g) => {
      g.ink('plain', 0x1c1a1c, { age: 0.3 })
        .box(0, 0, 0, 0.46, 0.7, 0.36, { under: true })
        .ink('steel', 0x4a4c50)
        .box(0, 0.06, 0.185, 0.38, 0.58, 0.02);
      if (g.fine) for (const [y, r] of [[0.22, 0.13], [0.5, 0.07]]) g.ink('plain', 0x0c0c0e).ball(0, y, 0.19, r, r, 0.02, 10); // prettier-ignore
      g.ink('lamp', 0xff4030, { glow: 0.8 }).box(0.15, 0.62, 0.196, 0.02, 0.02, 0.01);
    });
  if (g.fine) {
    g.solid(false);
    for (const [act, x] of play)
      if (act === 'strum') {
        g.ink('steel', 0x2a2c30).tube([[x + 0.3, 0.02, 0.62, 0.012], [x + 0.3, 1.32, 0.62, 0.012], [x + 0.05, 1.43, 0.4, 0.01]], 4); // prettier-ignore
        for (const a of [0, 120, 240]) g.tube([[x + 0.3, 0.12, 0.62, 0.01], [x + 0.3 + 0.24 * sin((a * PI) / 180), 0.01, 0.62 + 0.24 * cos((a * PI) / 180), 0.01]], 3); // prettier-ignore
        g.ink('steel', 0x8a8c90).ball(x + 0.02, 1.44, 0.375, 0.03, 0.03, 0.045, 6);
      }
    // the case lies open before them, some notes and coins in it
    g.at(0, 0, 1.35, 8, 1, (g) => {
      g.ink('plain', 0x201c1e)
        .box(0, 0, 0, 1.1, 0.09, 0.42, { under: true })
        .ink('cloth', 0x7a1f2a, { glow: 0 })
        .box(0, 0.085, 0, 1.0, 0.012, 0.34);
      g.push().move(0, 0.09, -0.21).tilt(-72).ink('plain', 0x201c1e).box(0, 0, 0, 1.1, 0.05, 0.4, { under: true }).pop();
      for (const [x, z, a, c] of [[-0.3, 0.05, 20, 0x5a9a5a], [-0.12, -0.06, -35, 0x4a78b0], [0.14, 0.04, 60, 0x5a9a5a], [0.32, -0.04, 5, 0xb05a50]]) g.at(x, 0.1, z, a, 1, (g) => g.ink('plain', c).box(0, 0, 0, 0.14, 0.004, 0.07)); // prettier-ignore
    });
    // bulbs along the ground from box to box, before their feet
    const at = (t) => [-l + 2 * l * t, 0.02, 0.86 + 0.16 * sin(t * PI)];
    g.ink('rope', 0x1c1a18).tube(Array.from({ length: 9 }, (_, i) => [...at(i / 8), 0.008]), 3); // prettier-ignore
    g.ink('lamp', 0xffc070, { glow: 1 });
    for (let i = 0; i < l * 5; i++) { const [x, y, z] = at((i + 0.5) / (l * 5)); g.ball(x, y + 0.045, z, 0.04, 0.05, 0.04, 5); } // prettier-ignore
    g.solid(true);
  }
}

/** W(s, t): from the street to the place; turn: the street's own turn; stalls: [s, t, turn] of those that cook */
export function music(P, W, turn, stalls) {
  const y = P.ground;
  for (const b of BANDS) {
    const [x, z] = W(...b.at), a = turn + b.turn, r = (a * PI) / 180, h = y(x, z) + 0.05; // prettier-ignore
    const out = (u, v) => [x + u * cos(r) + v * sin(r), z - u * sin(r) + v * cos(r)];
    P.part('street music ' + b.id, { near: 70, close: 10 }, (g) => g.at(x, h, z, a, 1, (g) => gear(g, P, b)));
    const [lx, lz] = out(0, 1.2);
    P.lamp(lx, h + 2.6, lz, 0.75, 0xffc888, { spark: false, r: 6 });
    P.sound('street music', x, h + 1, z, { r: 28, n: b.play.length }); // js/sound/buskers.js
    guests(P, [x, z], EVENING, (folk, say) => {
      // only the nearest have whole bodies and something in their hands: those who play come first, however full the street is
      const tell = say;
      say = (o) => tell({ ...o, star: o.role === 'musician' ? 16 : 3 });
      b.play.forEach(([act, u], i) => {
        const [X, Z] = out(u, act === 'drum' ? 0.25 : 0);
        say({ ...country(P, X, y(X, Z) + 0.05, Z, a - u * 7), id: `${P.id} ${b.id} ${i}`, role: 'musician', same: true, rate: 2.1, dress: 'campus', wear: { gear: 0 }, act, prop: act === 'drum' ? ['longdrum', 'belly'] : ['guitar', 'belly'] }); // prettier-ignore
      });
      b.hear.forEach(([w, d, act], i) => {
        const [X, Z] = out(sin((w * PI) / 180) * d, cos((w * PI) / 180) * d);
        say({ ...country(P, X, y(X, Z) + 0.05, Z, (atan2(x - X, z - Z) * 180) / PI), id: `${P.id} ${b.id} ear ${i}`, role: i % 2 ? 'walker' : 'tourist', act }); // prettier-ignore
      });
    });
  }
  for (const [i, [s, t, w]] of stalls.entries()) {
    const [x, z] = W(s, t), a = turn + w, r = (a * PI) / 180, X = x - 0.95 * sin(r), Z = z - 0.95 * cos(r); // prettier-ignore
    P.lamp(x, y(x, z) + 2.0, z, 0.5, 0xffd8a0, { r: 5 });
    guests(P, [x, z], [16, 24], (folk, say) => say({ ...country(P, X, y(X, Z) + 0.05, Z, a), id: `${P.id} cook ${i}`, role: 'cook', act: 'cook' })); // prettier-ignore
  }
}
