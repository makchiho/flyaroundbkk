// Small groups with their things: supper at a street cart, alms at dawn, a net being mended. Each is a list of people and things in its own
// metres: x to the right and z to the back as seen by somebody who looks at it from the street; yaw 0 looks away from the street, PI at it.
// Which one stands where and when is decided in who.js (sceneOf). Runs in Node too.
//   SCENES[name](r) -> { people: [{ x, z, yaw, role, act, sit, prop, colour, dress, wear }], things: [{ name, x, z, y, yaw, colour, size }], wide, deep }
//   r: dice, 0..1 at every call; always the same row for the same place
const { sin, cos, PI, floor, min, max } = Math,
  clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const CLOTH = [[0.55, 0.04, 0.03], [0.02, 0.13, 0.4], [0.02, 0.3, 0.14], [0.6, 0.3, 0.02], [0.5, 0.48, 0.42], [0.33, 0.02, 0.2]], // prettier-ignore
  PLASTIC = [[0.62, 0.03, 0.02], [0.02, 0.12, 0.5], [0.62, 0.36, 0.02], [0.02, 0.32, 0.16]]; // prettier-ignore
const PAINT = [
  [0.3, 0.01, 0.01],
  [0.01, 0.05, 0.22],
  [0.42, 0.42, 0.4],
  [0.015, 0.016, 0.018],
  [0.02, 0.16, 0.2],
]; // motorbikes
const one = (r, list) => list[floor(r() * list.length) % list.length];
// people in a row or a ring
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i, n));
// n places strewn over a field, nobody on anybody's toes
const strewn = (r, n, wide, deep, gap) => {
  const o = [];
  for (let k = 0; o.length < n && k < 400; k++) {
    const q = [(r() - 0.5) * wide, (r() - 0.5) * deep];
    if (o.every((p) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > gap * gap)) o.push(q);
  }
  return o;
};

// there along z = a, back along z = b, at the pace of somebody who walks barefoot. Returns where the one is who goes `behind` metres after the
// first, at time t; they stand still for a while when the first is at x = stop
const round =
  ([left, right], a, b) =>
  (t, behind, stop) => {
    const PACE = 0.82,
      STAND = 15,
      w = left + right,
      d = b - a,
      L = 2 * (w + d),
      at = left + stop,
      s = t % (L / PACE + STAND),
      first = s < at / PACE ? s * PACE : max(at, (s - STAND) * PACE),
      still = first === at,
      u = (((first - behind) % L) + L) % L,
      [x, z] = u < w ? [u - left, a] : u < w + d ? [right, a + u - w] : u < 2 * w + d ? [right - (u - w - d), b] : [-left, b - (u - 2 * w - d)]; // prettier-ignore
    return { x, z, yaw: still ? PI : null };
  };

export const SCENES = {
  noodles(r) {
    const seat = one(r, PLASTIC),
      people = [{ x: -0.1, z: -0.62, yaw: 0, role: 'cook', act: 'cook' }],
      things = [{ name: 'cart', x: 0, z: 0, yaw: PI, colour: one(r, CLOTH) }];
    for (const [tx, tz] of [[-1.75, 0.35], [1.95, 0.25]]) {
      things.push({ name: 'table', x: tx, z: tz, yaw: r() * 0.2 });
      for (let k = 0; k < 4; k++) {
        const a = (k * PI) / 2,
          x = tx + sin(a) * 0.68,
          z = tz + cos(a) * 0.68;
        things.push({ name: 'stool', x, z, colour: seat });
        if (r() < 0.62) {
          // whoever sits looks at the table
          people.push({ x, z, yaw: a + PI, sit: 0.45, act: r() < 0.75 ? 'eat' : 'talk', role: r() < 0.2 ? 'office' : 'eater' });
          things.push({ name: 'bowlOn', x: tx + sin(a) * 0.24, z: tz + cos(a) * 0.24, y: 0.733 });
        }
      }
    } // prettier-ignore
    return { people, things, wide: 3.1, deep: 1.4 };
  },
  // Monks on their round before breakfast: barefoot, in single file, the eldest first. They come along the pavement, stand while people kneel
  // and give, and walk on; a little later they come back behind the others. run: metres free to the left and to the right
  alms(r, { run = [0, 0] } = {}) {
    const n = 2 + floor(r() * 3),
      walk = min(run[0], run[1]) > 3.5,
      way = round(run, 0.55, 1.4),
      gap = 1.1,
      people = row(n, (i) => ({
        x: ((n - 1) / 2 - i) * gap,
        z: 0.55,
        yaw: PI,
        role: 'monk',
        act: 'bowl',
        prop: ['almsbowl', 'L'],
        ...(walk && { course: (t) => way(t, i * gap, ((n - 1) / 2) * gap) }),
      }));
    const m = 2 + floor(r() * 3);
    row(m, (i) =>
      people.push({ x: (i - (m - 1) / 2) * 0.72, z: -0.45, yaw: 0, role: 'giver', act: 'give', prop: ['rice', 'L'] }),
    );
    return { people, things: [{ name: 'mat', x: 0, z: -0.5, colour: [0.32, 0.05, 0.04] }], wide: 2.6, deep: 1, apart: 2.3 };
  },
  // The same people under the roof of a hall: the bowls are put away, the monks sit in a row on a low dais, those who
  // have come kneel before them, lower and out of reach
  blessing(r) {
    const n = 2 + floor(r() * 2),
      m = 2 + floor(r() * 3);
    return {
      people: [
        ...row(n, (i) => ({ x: ((n - 1) / 2 - i) * 1.15, z: 1.3, yaw: PI, role: 'monk', act: 'lap', indoors: true, up: 0.24 })),
        ...row(m, (i) => ({
          x: (i - (m - 1) / 2) * 0.8,
          z: -0.85,
          yaw: (0.5 - i / max(1, m - 1)) * -0.3,
          role: 'giver',
          act: 'pray',
          indoors: true,
        })),
      ],
      things: [{ name: 'mat', x: 0, z: -0.85, colour: [0.32, 0.05, 0.04] }, ...row(n, (i) => ({ name: 'dais', x: ((n - 1) / 2 - i) * 1.15, z: 1.3, colour: [0.42, 0.2, 0.05] }))], // prettier-ignore
      wide: 2,
      deep: 1.6,
    };
  },
  chess(r) {
    const people = [
      { x: -0.62, z: 0, yaw: PI / 2, sit: 0.4, role: 'chess', act: 'chess' },
      { x: 0.62, z: 0, yaw: -PI / 2, sit: 0.4, role: 'chess', act: 'chess' },
    ];
    if (r() < 0.75) people.push({ x: 0.1, z: -0.85, yaw: 0, role: 'chess', act: 'watch' });
    if (r() < 0.45) people.push({ x: -0.75, z: -0.8, yaw: 0.75, role: 'win', act: 'watch' });
    const c = one(r, PLASTIC);
    return {
      people,
      things: [{ name: 'board', x: 0, z: 0 }, { name: 'stool', x: -0.68, z: 0, colour: c, size: 0.9 }, { name: 'stool', x: 0.68, z: 0, colour: c, size: 0.9 }],
      wide: 1.3,
      deep: 1.1,
    }; // prettier-ignore
  },
  rank(r) {
    const people = row(3, (i) => ({ x: i * 0.95 - 0.95, z: 0.72 + 0.16 * (i % 2 ? 0 : 1), yaw: (1 - i) * 1.9 + (r() - 0.5) * 0.6, role: 'win', ...(r() < 0.55 ? { sit: 0.45, act: r() < 0.5 ? 'phone' : 'talk' } : { act: r() < 0.5 ? 'phone' : 'talk' }) })), // prettier-ignore
      c = one(r, PLASTIC);
    return {
      people,
      things: [
        ...people.filter((p) => p.sit).map((p) => ({ name: 'stool', x: p.x, z: p.z, colour: c })),
        // their machines, side by side, ready to go
        ...row(3, (i) => ({ name: 'moped', x: i * 0.8 - 0.8, z: -0.68, yaw: PI + 0.42 + 0.08 * (r() - 0.5), colour: one(r, PAINT) })), // prettier-ignore
      ],
      wide: 1.8,
      deep: 1.2,
    };
  },
  // School is out, or not yet in: pupils wait two by two at the kerb, a volunteer in a bright vest walks out and holds the traffic, and over
  // they go. half: half the width of the street
  crossing(r, { half = 3.5 } = {}) {
    const K = 3 + floor(r() * 2),
      far = -(2 * half + 3.4),
      mid = -(half + 1.7),
      pace = 1.25,
      over = -far / pace + K * 0.95, // seconds until the last of them is there
      HALF = 26 + over, // they wait, and cross; then the same the other way
      // 0 on this side, 1 on the other, for somebody who sets off `late` seconds after the first
      side = (t, late, len) => {
        const u = t % (2 * HALF),
          go = clamp(((u % HALF) - 22 - late) / (len / pace));
        return u < HALF ? go : 1 - go;
      },
      people = [];
    for (let k = 0; k < K; k++)
      for (const s of [-1, 1]) {
        const x = s * 0.31 + (r() - 0.5) * 0.12,
          near = 0.05 + 0.78 * k + (r() - 0.5) * 0.14,
          there = far - 0.78 * (K - 1 - k),
          late = r() * 0.2;
        people.push({ x, z: near, yaw: PI, role: 'school', act: r() < 0.45 ? 'talk' : null, course: (t) => {
          const back = t % (2 * HALF) >= HALF,
            u = side(t, (back ? K - 1 - k : k) * 0.95 + late, near - there);
          return { x, z: near + (there - near) * u, yaw: u > 0.5 ? 0 : PI };
        } }); // prettier-ignore
      }
    // out before the first of them, in after the last
    people.push({ x: 1.45, z: -0.35, yaw: PI, role: 'warden', act: null, prop: ['paddle', 'R'], course: (t) => {
      const u = t % HALF,
        out = clamp((u - 17.5) / 2.8) * (1 - clamp((u - 22 - over) / 2.8));
      return { x: 1.45, z: -0.35 + (mid + 0.35) * out, yaw: out > 0.9 ? PI / 2 : PI, act: out > 0.6 ? 'halt' : null };
    } }); // prettier-ignore
    return { people, things: [], wide: 1.9, deep: 1.4, hold: (t) => {
      const u = t % HALF;
      return u > 17 && u < 24 + over ? { x: 0, z: mid, r: max(3.2, half + 1) } : null;
    } }; // prettier-ignore
  },
  gate(r) {
    // school is over: pupils in twos and threes, a grandmother waiting
    const people = strewn(r, 7, 4.6, 1.9, 0.62).map(([x, z], i) => ({
      x,
      z,
      yaw: r() * 6.28,
      role: 'school',
      act: i % 3 ? 'talk' : null,
    }));
    people.push({ x: -2.7, z: 0.2, yaw: PI / 2, role: 'giver', act: 'brolly', prop: ['brolly', 'R'], colour: one(r, CLOTH) });
    return { people, things: [], wide: 3, deep: 1.2 };
  },
  nets(r) {
    const n = 2 + floor(r() * 2);
    return {
      people: row(n, (i) => ({ x: i * 1.3 - 0.65 * (n - 1), z: 0.2 * (i % 2), yaw: PI + (r() - 0.5) * 0.8, role: 'fisher', act: 'mend' })),
      things: [{ name: 'basket', x: -1.9, z: 0.1 }, { name: 'basket', x: 1.95, z: -0.2, size: 0.85 }],
      wide: 2.2,
      deep: 1,
    }; // prettier-ignore
  },
  planting(r) {
    const n = 4 + floor(r() * 3);
    return { people: row(n, (i) => ({ x: i * 1.15 - 0.57 * (n - 1), z: 0.35 * sin(i * 1.7), yaw: 0.1 * (r() - 0.5), role: 'farmer', act: 'plant', hat: 'ngob' })), things: [], wide: 4, deep: 1, field: true }; // prettier-ignore
  },
  harvest(r) {
    const n = 4 + floor(r() * 3);
    return { people: row(n, (i) => ({ x: i * 1.4 - 0.7 * (n - 1), z: 0.5 * sin(i * 2.1), yaw: 0.2 * (r() - 0.5), role: 'farmer', act: 'reap', hat: 'ngob' })), things: [], wide: 4.5, deep: 1.2, field: true }; // prettier-ignore
  },
  // the fields when there is nothing to plant or to reap: the bunds are mended, somebody carries grass home for the buffalo
  hoeing(r) {
    const n = 2 + floor(r() * 3),
      far = 7 + 3 * r(),
      dig = strewn(r, n, 7, 4, 2.6).map(([x, z]) => ({ x, z, yaw: r() * 6.28 }));
    return {
      people: [
        ...dig.map((q) => ({ ...q, role: 'farmer', act: 'shovel', hat: 'ngob' })),
        // along the bund and back again, at the same moment for every player
        { x: -far, z: 4.6, yaw: PI / 2, role: 'farmer', act: null, hat: 'ngob', prop: ['bunch', 'L'], course: (t) => {
          const s = (t * 0.85) % (4 * far);
          return { x: s < 2 * far ? s - far : 3 * far - s, z: 4.6, yaw: s < 2 * far ? PI / 2 : -PI / 2 };
        } },
      ],
      things: dig.map(({ x, z, yaw }) => ({ name: 'earth', x: x + 1.05 * sin(yaw), z: z + 1.05 * cos(yaw), size: 0.55 + 0.25 * r() })),
      wide: 4.5,
      deep: 2.6,
      field: true,
    }; // prettier-ignore
  },
  // a pot of soup by the road, the neighbours round it
  stove(r) {
    const c = one(r, CLOTH),
      people = [{ x: 0, z: 0.72, yaw: PI, role: 'keeper', dress: 'weaver', act: 'squat', wear: { gear: 'apron', wear: 0 } }, { x: -1.15, z: 0.1, yaw: PI * 0.55, sit: 0.28, role: 'keeper', dress: 'farmer', wear: { gear: 0, hat: 0, wear: 0 }, act: 'chop' }]; // prettier-ignore
    if (r() < 0.7)
      people.push({
        x: 1.2,
        z: 0.35,
        yaw: -PI * 0.6,
        sit: 0.28,
        role: 'keeper',
        dress: 'farmer',
        wear: { gear: 0, hat: 0, wear: 0 },
        act: 'talk',
      });
    if (r() < 0.45) people.push({ x: 0.75, z: -0.75, yaw: -0.8, role: 'farmer', act: 'talk' });
    return {
      people,
      things: [{ name: 'stove', x: 0, z: 0 }, { name: 'stove', x: 0.5, z: 0.12, size: 0.82 }, { name: 'low', x: -1.15, z: 0.1, colour: c }, { name: 'low', x: 1.2, z: 0.35, colour: c }, { name: 'basket', x: -0.55, z: 0.55, size: 0.75 }, { name: 'mat', x: -0.95, z: 0.9, colour: one(r, CLOTH) }],
      wide: 1.8,
      deep: 1.1,
    }; // prettier-ignore
  },
  // the heat of the day
  hammock(r) {
    const people = [
      {
        x: 0,
        z: -0.08,
        yaw: 0,
        sit: 0.4,
        role: r() < 0.5 ? 'farmer' : 'keeper',
        dress: 'farmer',
        wear: { hat: 0, gear: 0, wear: 0 },
        act: 'doze',
      },
    ];
    if (r() < 0.4)
      people.push({
        x: 1.35,
        z: 0.3,
        yaw: -PI / 2,
        sit: 0.28,
        role: 'keeper',
        dress: 'weaver',
        wear: { gear: 0, wear: 0 },
        act: 'mend',
      });
    return {
      people,
      things: [{ name: 'hammock', x: 0, z: 0, colour: one(r, CLOTH) }, { name: 'basket', x: -1.2, z: 0.8, size: 0.8 }, ...(people[1] ? [{ name: 'low', x: 1.35, z: 0.3, colour: one(r, PLASTIC) }] : [])],
      wide: 1.5,
      deep: 1.6,
    }; // prettier-ignore
  },
  // ---- the ordinary day: one or two people who are simply there ----
  sweeping(r) {
    const people = [{ x: 0, z: 0, yaw: r() * 6.28, role: 'keeper', dress: 'weaver', wear: { gear: 0, wear: 0 }, act: 'sweep' }];
    if (r() < 0.4) people.push({ x: 1.9, z: 1, yaw: -PI * 0.6, sit: 0.28, role: 'keeper', wear: { gear: 0 }, act: 'watch' });
    return { people, things: [{ name: 'basket', x: -1.1, z: 0.7, size: 0.8 }, ...(people[1] ? [{ name: 'low', x: 1.9, z: 1, colour: one(r, PLASTIC) }] : [])], wide: 1.6, deep: 1 }; // prettier-ignore
  },
  bench(r) {
    const n = r() < 0.35 ? 3 : 2,
      people = row(n, (i) => ({ x: (i - (n - 1) / 2) * 0.72, z: -0.3, yaw: PI + (0.5 - i / (n - 1)) * 0.9, sit: 0.42, role: 'keeper', dress: r() < 0.5 ? 'farmer' : 'weaver', wear: { gear: 0, hat: 0, wear: 0 }, act: i || r() < 0.5 ? 'talk' : 'drink' })); // prettier-ignore
    if (r() < 0.4) people.push({ x: 0.2, z: -1.7, yaw: 0, role: 'farmer', act: 'talk' });
    return { people, things: [{ name: 'daybed', x: 0, z: 0 }, { name: 'basket', x: -1.35, z: 0.1, size: 0.7 }], wide: 1.5, deep: 1 }; // prettier-ignore
  },
  // somebody on the way home has stopped for a word
  stopped(r) {
    return {
      people: [
        { x: 0, z: -0.12, yaw: 0.5, role: 'walker', wear: { gear: 0 }, act: 'talk' },
        { x: 0.55, z: 1, yaw: PI + 0.5, role: 'keeper', wear: { gear: 0 }, act: r() < 0.5 ? 'talk' : 'laugh' },
      ],
      things: [{ name: 'moped', x: -0.75, z: 0, yaw: 0.25, colour: one(r, PAINT) }],
      wide: 1.3,
      deep: 1,
    }; // prettier-ignore
  },
  doorway(r) {
    const sits = r() < 0.6;
    return {
      people: [{ x: 0, z: 0.4, yaw: PI + (r() - 0.5) * 0.8, sit: sits ? 0.45 : 0, role: 'market', act: r() < 0.5 ? 'phone' : sits ? 'sit' : null }, { x: 0.9, z: -0.7, yaw: -0.6, role: 'walker', act: 'talk' }].slice(0, r() < 0.5 ? 2 : 1),
      things: sits ? [{ name: 'stool', x: 0, z: 0.4, colour: one(r, PLASTIC) }] : [],
      wide: 1,
      deep: 0.8,
    }; // prettier-ignore
  },
  // school is over: along the road in twos, there and back so that somebody is always under way. run: see alms
  homeward(r, { run = [6, 6] } = {}) {
    const way = round([max(run[0], 2), max(run[1], 2)], -0.1, 0.8),
      n = 4 + floor(r() * 3);
    return {
      people: row(n, (i) => ({ x: (i >> 1) * -1.3 + 1.5, z: (i % 2) * 0.75, yaw: PI / 2, role: 'school', act: null, course: (t) => {
        const q = way(t, (i >> 1) * 1.3 + (i % 2) * 0.65, 0);
        return { x: q.x, z: q.z, yaw: q.yaw };
      } })),
      things: [],
      wide: 2.4,
      deep: 0.8,
    }; // prettier-ignore
  },
  // ---- by the sea; the water is where the street is elsewhere, at z minus ----
  stroll(r) {
    const far = 9,
      n = 2 + floor(r() * 2);
    return {
      people: row(n, (i) => ({ x: i * 0.8, z: -0.4 * (i % 2), yaw: PI / 2, role: i ? 'beach' : 'tourist', wear: { gear: 0 }, act: null, course: (t) => {
        const s = (t * 0.7) % (4 * far),
          on = s < 2 * far;
        return { x: (on ? s - far : 3 * far - s) + i * 0.8, z: -0.45 * (i % 2), yaw: on ? PI / 2 : -PI / 2 };
      } })),
      things: [],
      wide: 5,
      deep: 0.8,
    }; // prettier-ignore
  },
  picnic(r) {
    const c = one(r, CLOTH);
    return {
      people: [
        { x: -0.75, z: 0, yaw: PI * 0.72, sit: 0.28, role: 'eater', act: 'eat' },
        { x: 0.75, z: 0.05, yaw: -PI * 0.72, sit: 0.28, role: 'keeper', wear: { gear: 0 }, act: 'talk' },
        { x: 0, z: 0.75, yaw: PI, sit: 0.28, role: 'keeper', wear: { gear: 0 }, act: r() < 0.5 ? 'eat' : 'laugh' },
      ],
      things: [{ name: 'mat', x: 0, z: 0, colour: c, size: 1.25 }, { name: 'low', x: -0.75, z: 0, colour: c }, { name: 'low', x: 0.75, z: 0.05, colour: c }, { name: 'low', x: 0, z: 0.75, colour: c }, { name: 'bowlOn', x: 0, z: -0.05, y: 0.02 }, { name: 'bowlOn', x: 0.22, z: 0.12, y: 0.02 }, { name: 'bowlOn', x: -0.2, z: 0.16, y: 0.02 }, { name: 'sunshade', x: 0, z: 1.25, colour: c }],
      wide: 1.6,
      deep: 1.3,
    }; // prettier-ignore
  },
  massage(r) {
    const c = one(r, CLOTH);
    return {
      people: [
        { x: 0, z: 0.35, yaw: PI, sit: 0.45, role: 'tourist', wear: { gear: 0 }, act: 'sit' },
        { x: 0, z: -0.62, yaw: 0, sit: 0.28, role: 'keeper', dress: 'weaver', wear: { gear: 'apron', wear: 0 }, act: 'knead' },
      ],
      things: [{ name: 'stool', x: 0, z: 0.35, colour: c }, { name: 'low', x: 0, z: -0.62, colour: c }, { name: 'sunshade', x: 0.75, z: 0.5, colour: c }, { name: 'basket', x: -0.75, z: -0.4, size: 0.7 }],
      wide: 1.2,
      deep: 1,
    }; // prettier-ignore
  },
  rods(r) {
    const n = 1 + floor(r() * 2);
    return { people: row(n, (i) => ({ x: i * 2.6 - 1.3 * (n - 1), z: 0.3 * (i % 2), yaw: PI + (r() - 0.5) * 0.4, role: 'fisher', act: 'angle' })), things: [{ name: 'basket', x: 0.75, z: 0.5, size: 0.7 }], wide: 1.8, deep: 0.9 }; // prettier-ignore
  },
  // three older neighbours on a mat, in northern cotton: fiddle, lute and drum
  northern() {
    return {
      people: ['sueng', 'salo', 'taphon'].map((act, i) => ({ x: (i - 1) * 0.95, z: i === 1 ? 0.25 : 0, yaw: PI + (i - 1) * 0.3, sit: 0.03, role: 'elder', act, same: true })),
      things: [{ name: 'mat', x: 0, z: 0.1, colour: [0.32, 0.05, 0.04], size: 1.75 }],
      wide: 1.6,
      deep: 0.9,
    }; // prettier-ignore
  },
  footrub(r) {
    const c = one(r, CLOTH);
    return {
      people: [
        { x: 0, z: 0, yaw: PI, sit: 0.42, role: 'guest', act: 'recline' },
        { x: 0, z: -1.36, yaw: 0, sit: 0.28, role: 'massage', dress: 'weaver', wear: { gear: 0, wear: 0 }, act: 'rub' },
      ],
      things: [{ name: 'lounger', x: 0, z: 0, yaw: 0, colour: c }, { name: 'low', x: 0, z: -1.36, colour: c }],
      wide: 0.8,
      deep: 1.8,
    }; // prettier-ignore
  },
  // a break at school: some run after one another in a ring, others stand together, a teacher looks on
  yard(r) {
    const n = 5,
      turn = r() < 0.5 ? 1 : -1,
      ring = (t, i) => {
        const a = turn * (t * 0.42 + (i * 6.283) / (n + 1.5)),
          q = 3.3 + 0.4 * sin(t * 0.7 + i * 2);
        return { x: q * sin(a), z: q * cos(a), yaw: a + (turn * PI) / 2 };
      };
    return {
      people: [
        ...row(n, (i) => ({ ...ring(0, i), role: 'school', act: null, course: (t) => ring(t, i) })),
        ...row(3, (i) => ({ x: 0.75 * sin(i * 2.1), z: 0.75 * cos(i * 2.1), yaw: i * 2.1 + PI, role: 'school', act: i ? 'talk' : 'laugh' })),
        { x: 5, z: 0.6, yaw: -PI / 2, role: 'giver', act: 'watch' },
      ],
      things: [],
      wide: 4.4,
      deep: 4.2,
    }; // prettier-ignore
  },
  tea(r) {
    const n = 3 + floor(r() * 2);
    return { people: row(n, (i) => ({ x: i * 1.3 - 0.65 * (n - 1), z: 0.2 * (i % 2), yaw: (r() - 0.5) * 0.5, role: 'hill', act: 'plant', hat: 'ngob' })), things: [{ name: 'basket', x: 1.4, z: -0.9 }, { name: 'basket', x: -1.6, z: -0.8 }], wide: 3, deep: 1.2, field: true }; // prettier-ignore
  },
  weaving(r) {
    return {
      people: [{ x: 0, z: -0.9, yaw: 0, sit: 0.4, role: 'keeper', dress: 'weaver', act: 'weave' }, { x: 1.5, z: -0.3, yaw: -1.37, role: 'keeper', act: 'squat' }],
      things: [{ name: 'loom', x: 0, z: 0, yaw: PI, colour: one(r, CLOTH) }, { name: 'low', x: 0, z: -0.93, colour: [0.2, 0.09, 0.03], size: 1.4 }, { name: 'basket', x: 1.2, z: 0.35, size: 0.7 }],
      wide: 1.8,
      deep: 1.4,
    }; // prettier-ignore
  },
  dance(r) {
    const people = row(5, (i) => ({ x: i * 1.25 - 2.5, z: 2.4, yaw: PI, role: 'dancer', act: 'dance', same: true }));
    row(6, (i) => people.push({ x: i * 1.05 - 2.6 + 0.3 * r(), z: -0.6 - 0.5 * r(), yaw: 0.3 * (r() - 0.5), role: r() < 0.3 ? 'tourist' : 'keeper', act: r() < 0.4 ? 'photo' : 'watch' })); // prettier-ignore
    return { people, things: [], wide: 3.6, deep: 3 };
  },
  drums() {
    const people = row(3, (i) => ({ x: i * 1.5 - 1.5, z: 1.7, yaw: PI, role: 'drummer', act: 'drum', same: true, prop: ['longdrum', 'belly'], colour: [0.45, 0.05, 0.02] })); // prettier-ignore
    row(3, (i) => people.push({ x: i * 1.4 - 1.4, z: 0, yaw: PI, role: 'dancer', act: 'dance', same: true }));
    return { people, things: [], wide: 2.8, deep: 2.6 };
  },
  football(r) {
    const people = strewn(r, 8, 9, 12, 1.4).map(([x, z], i) => ({ x, z, yaw: r() * 6.28, role: 'football', act: null, play: i }));
    return { people, things: [{ name: 'goal', x: 0, z: -8, y: 0 }, { name: 'goal', x: 0, z: 8 }, { name: 'football', x: 0.4, z: 0.3, y: 0.11, ball: 'pitch' }], wide: 6, deep: 9 }; // prettier-ignore
  },
  takraw() {
    const people = [[-1.3, -1.6, 0], [1.4, -1.8, 0], [0, -3.1, 0], [-1.2, 1.7, PI], [1.3, 1.5, PI], [0, 3, PI]].map(([x, z, yaw]) => ({ x, z, yaw, role: 'football', act: 'kick' })); // prettier-ignore
    return { people, things: [{ name: 'takrawnet', x: 0, z: 0 }, { name: 'takraw', x: 0, z: 0, y: 1.9, ball: 'net' }], wide: 3.6, deep: 4 }; // prettier-ignore
  },
  building(r) {
    return {
      people: [
        { x: -1.2, z: -0.5, yaw: 0.8, role: 'builder', act: 'shovel', hat: 'hardhat', colour: [0.65, 0.45, 0.02] },
        { x: 0.4, z: 0, yaw: PI, role: 'builder', act: 'hammer', hat: 'hardhat', colour: [0.65, 0.45, 0.02] },
        { x: 1.7, z: -0.4, yaw: PI * 1.2, role: 'builder', act: r() < 0.5 ? 'point' : 'talk', hat: 'hardhat', colour: [0.6, 0.6, 0.58] },
      ],
      things: [{ name: 'heap', x: -0.5, z: 0.2 }, { name: 'bricks', x: 1, z: 0.7, yaw: 0.2 }],
      wide: 2.4,
      deep: 1.2,
    }; // prettier-ignore
  },
  officer: () => ({ people: [{ x: 0, z: 0, yaw: PI, role: 'police', act: 'direct' }], things: [], wide: 0.6, deep: 0.6 }),
  musician(r) {
    // against the wall, the listeners between them and the street
    const people = [
        { x: 0, z: 2.6, yaw: PI, role: 'musician', dress: 'campus', wear: { gear: 0 }, act: 'strum', prop: ['guitar', 'belly'] },
      ],
      n = 4 + floor(r() * 5);
    row(n, (i) => {
      const a = (i / (n - 1) - 0.5) * 2.3 + (r() - 0.5) * 0.2,
        d = 2.5 + r() * 0.9;
      people.push({ x: sin(a) * d, z: 2.6 - cos(a) * d, yaw: -a, role: r() < 0.25 ? 'tourist' : 'walker', act: r() < 0.3 ? 'clap' : r() < 0.4 ? 'photo' : 'watch' }); // prettier-ignore
    });
    return { people, things: [{ name: 'guitarcase', x: 0.1, z: 1.6, yaw: PI / 2 }], wide: 3, deep: 2.8 };
  },
  birds(r) {
    const n = 3;
    return {
      people: row(n, (i) => ({ x: i * 1.2 - 1.2, z: -0.9, yaw: 0.2 * (r() - 0.5), role: 'birds', act: i ? 'watch' : 'talk' })),
      things: row(n, (i) => [{ name: 'pole', x: i * 1.5 - 1.5, z: 0.4 }, { name: 'birdcage', x: i * 1.5 - 1.5 + 0.06, z: 0.4, y: 2.5 + 0.3 * r() }]).flat(),
      wide: 2.2,
      deep: 1.4,
    }; // prettier-ignore
  },
  sunning(r) {
    const c = one(r, CLOTH);
    return {
      people: [
        { x: -0.6, z: 0, yaw: PI, sit: 0.12, role: 'beach', act: 'phone', floor: true },
        { x: 1.6, z: 0.4, yaw: PI * 1.1, role: 'beach', act: 'talk' },
      ],
      things: [{ name: 'towel', x: -0.6, z: 0.35, colour: c }, { name: 'towel', x: 0.5, z: 0.3, yaw: 0.1, colour: one(r, CLOTH) }, { name: 'sunshade', x: 0, z: -0.5, colour: c }],
      wide: 2.2,
      deep: 1.4,
    }; // prettier-ignore
  },
  surf(r) {
    return {
      people: row(3, (i) => ({ x: i * 1.3 - 1.3, z: 0.2 * i, yaw: PI + 0.4 * (r() - 0.5), role: 'surfer', act: i ? 'talk' : 'point' })),
      things: row(3, (i) => ({ name: 'surfboard', x: i * 1.3 - 0.75, z: -0.3, yaw: PI + 0.2 * r(), colour: one(r, CLOTH) })),
      wide: 2.4,
      deep: 1,
    }; // prettier-ignore
  },
  dive(r) {
    return {
      people: row(3, (i) => ({ x: i * 1.2 - 1.2, z: -0.3 * (i % 2), yaw: PI + (r() - 0.5), role: 'diver', act: i ? 'talk' : 'squat' })),
      things: row(4, (i) => ({ name: 'tank', x: i * 0.32 - 0.5, z: 0.6, colour: i % 2 ? [0.6, 0.5, 0.05] : [0.45, 0.47, 0.5] })),
      wide: 2,
      deep: 1.1,
    }; // prettier-ignore
  },
  exercise() {
    const people = [{ x: 0, z: 2.4, yaw: PI, role: 'runner', act: 'taichi', same: true }];
    row(9, (i) => people.push({ x: ((i % 3) - 1) * 1.7, z: -1.6 * floor(i / 3), yaw: 0, role: i % 2 ? 'keeper' : 'runner', wear: { gear: 0 }, act: 'taichi', same: true })); // prettier-ignore
    return { people, things: [], wide: 2.8, deep: 4 };
  },
};
/** where a ball is: over the net in turns, or wandering about the pitch. t: the world's clock */
export function ball(kind, t) {
  if (kind === 'net') {
    const f = (t / 1.25) % 2,
      u = f % 1,
      s = f < 1 ? 1 : -1;
    return [0.7 * sin(floor(t / 2.5) * 2.4), 0.6 + 6.2 * u * (1 - u), s * (1.7 - 3.4 * u)];
  }
  return [3.2 * sin(t * 0.31) + 1.1 * sin(t * 0.83), 0.11, 5.2 * sin(t * 0.23 + 1) + 1.2 * cos(t * 0.71)];
}
