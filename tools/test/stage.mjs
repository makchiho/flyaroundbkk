// Runs the camera through every scene of every mission: it must stand still in the numbers, not in somebody's head, not below the ground,
// and whoever speaks has to be in the picture unless the scene asks for something else: node tools/test/stage.mjs [part of an id]
import { MISSIONS } from '../../js/play/missions/book.js';
import { flatten, readTime } from '../../js/play/missions/steps.js';
import { who as cast } from '../../js/play/missions/cast.js';
import { Stage, spokenTo } from '../../js/play/missions/stage.js';
import { MODELS } from '../../js/play/missions/models.js';
import { RIDES } from '../../js/play/missions/rides.js';
import P from '../../js/play/missions/places.js';
const only = process.argv[2],
  RAD = Math.PI / 180,
  { sin, cos, hypot, acos } = Math;
let scenes = 0,
  pictures = 0;
const wrong = [];
for (const [m, screen] of [1.78, 0.46].flatMap((a) => MISSIONS.map((m) => [m, a]))) {
  if (only && !m.id.includes(only)) continue;
  let before = null;
  flatten(m.steps).steps.forEach((s, i) => {
    const spec = s.do === 'scene' ? s.spec : s.do === 'meet' ? { cast: { [s.who]: null }, ...s.scene } : null;
    if (!spec) return;
    if (spec.keep && before) ((before.lines = s.lines), (before.spec = { ...before.spec, shots: spec.shots }));
    else {
      const o = P[spec.at ?? s.at] ?? [0, 0, 'road', 0],
        yaw = (o[3] ?? 0) * RAD,
        put = ([r = 0, a = 0, t = 0] = []) => ({ E: o[0] + sin(yaw) * a + cos(yaw) * r, N: o[1] + cos(yaw) * a - sin(yaw) * r, y: 0, yaw: yaw + t * RAD, tall: 1.6 }),
        people = { you: put(spec.at ? spec.you : [0, -1.8, 0]) }; // prettier-ignore
      for (const k in spec.cast)
        people[k] = { ...put(spec.cast[k] ?? [0, 0, 180]), tall: cast(k)?.look?.tall ?? (cast(k)?.animal ? 0.5 : 1.6) };
      before = new Stage(
        {
          who: (id) => people[id] ?? null,
          place: (n) => (P[n] ? { E: P[n][0], N: P[n][1], y: P[n][2] === 'roof' ? 20 : 0, yaw: 0 } : null),
          high: () => 0,
          size: (n) => (MODELS[n] ? { r: MODELS[n].r / 10, mid: MODELS[n].mid / 10 } : null),
          clear: () => 1,
          aspect: () => screen,
        },
        spec,
        s.lines,
      );
      before.people = people;
    }
    for (const c of [...Object.values(spec.shots ?? {}), ...s.lines.map((l) => l[3]?.shot)])
      if (c?.[0] === 'insert' && !MODELS[c[1]] && !RIDES[c[1]])
        wrong.push(m.id + ' ' + i + ': a picture of ' + c[1] + ', and nobody has made one');
    scenes++;
    const S = before;
    for (const [n, l] of s.lines.entries()) {
      S.line(n, l);
      const long = readTime(l[1], l[2]);
      // two who talk stay left and right from shot to shot, whoever asks for the picture
      {
        const [kind, a, b] = S.shot,
          pair = ['two', 'over', 'close'].includes(kind) && S.people[a] && [a, S.people[b] ? b : S.other(a)].sort();
        if (pair && S.people[pair[1]] && pair[0] !== pair[1]) {
          const f = S.frame(0),
            [p, q] = pair.map((k) => S.people[k]),
            side = Math.sign((q.E - p.E) * (f.eye[1] - p.N) - (q.N - p.N) * (f.eye[0] - p.E)),
            // (whoever sits turned away is seen from where their face is)
            [u, o] = [S.people[a], S.people[pair.find((k) => k !== a)]],
            aside = acos(cos(Math.atan2(o.E - u.E, o.N - u.N) - u.yaw)),
            key = pair.join('+');
          S.turned ??= new Set();
          if (aside > 1.1) S.turned.add(key);
          S.sides ??= {};
          // (a new picture of two may, where a third one would stand before them: the others after it go along)
          if (
            S.sides[key] &&
            S.sides[key] !== side &&
            !(kind === 'two' && S.cast.length > 2) &&
            !(kind !== 'two' && S.turned?.has(key))
          )
            wrong.push(`${m.id} ${i} line ${n} (${S.shot}): across the line of ${key}`);
          S.sides[key] = side;
        }
      }
      for (let t = 0; t < long; t += 0.25) {
        const f = S.frame(0.25);
        pictures++;
        const at = `${screen < 1 ? 'upright: ' : ''}${m.id} ${i} line ${n} (${S.shot})`;
        if (!f || ![...f.eye, ...f.at, f.fov].every(Number.isFinite)) return void wrong.push(at + ': no picture');
        if (f.eye[2] < 0.2) wrong.push(at + ': below the ground');
        for (const k in S.people) {
          const p = S.people[k],
            d = hypot(p.E - f.eye[0], p.N - f.eye[1]);
          if (d < 0.3 && f.eye[2] < p.y + p.tall + 0.2) return void wrong.push(`${at}: the camera is in ${k}'s head`);
        }
        // whoever the picture is named after has their head in it, at the start, in the middle and at the end
        if (['two', 'over', 'close', 'wide'].includes(S.shot[0]) || (S.shot[0] === 'crane' && t > Math.max(3, S.shot[4] ?? 5)))
          for (const id of S.shot.slice(1, S.shot[0] === 'two' || S.shot[0] === 'crane' ? 3 : S.shot[0] === 'over' ? 3 : 2)) {
            const q = S.people[id] && S.head(id, 1);
            if (!q || (S.shot[0] === 'over' && id === S.shot[1])) continue;
            const w = [0, 1, 2].map((k) => f.at[k] - f.eye[k]),
              v = [0, 1, 2].map((k) => q[k] - f.eye[k]),
              flat = hypot(w[0], w[1]),
              deep = (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / hypot(...w),
              right = (v[0] * w[1] - v[1] * w[0]) / flat,
              up = (v[2] * flat - ((v[0] * w[0] + v[1] * w[1]) / flat) * w[2]) / hypot(...w),
              half = Math.tan((f.fov / 2) * RAD);
            // 16 to 9 or an upright phone, and the lowest fifth belongs to the words
            if (deep <= 0 || Math.abs(right) > deep * half * screen * 0.96 || up > deep * half * 0.98 || up < -deep * half * 0.62)
              wrong.push(`${at}: ${id}'s head is out of the picture`);
          }
        const p = S.people[l[0]];
        if (p && ['two', 'over', 'close'].includes(S.shot[0]) && !s.spec?.shots?.[n] && t > long * 0.6) {
          const v = [p.E - f.eye[0], p.N - f.eye[1], p.y + p.tall * 0.9 - f.eye[2]],
            w = [0, 1, 2].map((k) => f.at[k] - f.eye[k]),
            a = acos((v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / (hypot(...v) * hypot(...w))) / RAD;
          if (a > f.fov * 0.8 && screen > 1)
            return void wrong.push(`${at}: ${l[0]} speaks out of the picture (${a | 0} degrees off, ${f.fov | 0} wide)`);
        }
      }
    }
  });
}
// Heads sway, a leaf or a shoulder comes between now and then, the ground has steps: within a shot the camera neither leaps nor trembles
{
  let t = 0,
    seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    A = { E: 0, N: 0, y: 0, yaw: 0, tall: 1.6 },
    B = { E: 0, N: 1.5, y: 0, yaw: Math.PI, tall: 1.6 },
    S = new Stage(
      {
        who: (id) => ({ you: A, a: { ...B, E: 0.05 * sin(t * 2), N: 1.5 + 0.04 * sin(t * 3) } })[id] ?? null,
        place: () => null,
        high: () => (r() < 0.1 ? 1.1 : 0),
        size: () => null,
        clear: () => (r() < 0.2 ? 0.5 + 0.5 * r() : 1),
        aspect: () => 1.78,
      },
      { cast: { a: null } },
    );
  for (const shot of [
    ['two', 'you', 'a'],
    ['over', 'you', 'a'],
    ['close', 'a'],
    ['wide', 'a'],
  ]) {
    // prettier-ignore
    S.cut(shot, 0);
    let was = S.frame(0.03),
      most = 0,
      back = 0,
      last = 0;
    for (t = 0; t < 7; t += 1 / 30) {
      const f = S.frame(1 / 30),
        d = hypot(...f.eye.map((v, k) => v - was.eye[k]));
      most = Math.max(most, d);
      const up = f.fov - was.fov;
      if (Math.abs(up) > 0.05 && up * last < 0) back++;
      if (Math.abs(up) > 0.05) last = up;
      was = f;
    }
    if (most > 0.35 || back > 1) wrong.push(`${shot}: the camera leaps ${most.toFixed(2)} m, the lens turns back ${back} times`);
  }
}
// a scene is set while the land still comes in: a hill thirty metres too high, a wall on both sides. When all stands it is set once more, and
// then the camera is where it would have been
{
  const at = { you: [0, 3, Math.PI], a: [0, 0, 0] };
  let raw = true;
  const w = { who: (id) => at[id] && { E: at[id][0], N: at[id][1], y: 0, yaw: at[id][2], tall: 1.6 }, place: () => null, high: () => (raw ? 30 : 0), clear: () => (raw ? 0.2 : 1), aspect: () => 1.78 }, // prettier-ignore
    set = () => {
      const S = new Stage(w, { cast: { a: 1 } });
      S.line(0, ['a', '', 'Why bother? I always miss it, every time.']);
      return S;
    },
    early = set();
  for (let t = 0; t < 2; t += 0.1) early.frame(0.1);
  raw = false;
  early.anew();
  const [f, g] = [early.frame(0.1), set().frame(0.1)];
  if (Math.hypot(...f.eye.map((v, k) => v - g.eye[k])) > 0.01)
    wrong.push(`a shot set before the land was there stays at ${f.eye}`);
}
// whoever hands something over does it to the player, and a face is seen from the side it looks to, even when somebody else of the cast is nearer
{
  const at = { you: [0, 3, Math.PI], a: [0, 0, 0], b: [0.5, -1.5, 0] },
    w = { who: (id) => at[id] && { E: at[id][0], N: at[id][1], y: 0, yaw: at[id][2], tall: 1.6 }, place: () => null, high: () => 0, clear: () => 1, aspect: () => 1.78 }, // prettier-ignore
    S = new Stage(w, { cast: { a: 1, b: 1 }, shots: { 0: ['close', 'b'], 1: ['close', 'a'] } });
  S.line(0, ['b', '', 'Well?']);
  for (const o of [{ act: 'give' }, {}]) {
    S.line(1, ['a', '', 'Here.', o]);
    const f = S.frame(0.1);
    if (f.eye[1] < 0.3) wrong.push(`a close shot shows the back of the head ${JSON.stringify(o)}`);
  }
  // three of them, no picture asked for: whoever speaks is seen from beside the one spoken to
  const T = new Stage(w, { cast: { a: 1, b: 1 } });
  T.line(0, ['a', '', 'I lent it to somebody with a standing ticket, all the way to the end.']);
  if (!T.shot.includes('you')) wrong.push(`a word to the player is filmed as ${T.shot}`);
  if (
    spokenTo('a', { act: 'give' }, 'b') !== 'you' ||
    spokenTo('a', {}, 'b') !== 'b' ||
    spokenTo('a', { look: 'c', act: 'give' }, 'b') !== 'c'
  )
    wrong.push('looks at the wrong one');
}
console.log(wrong.length ? [...new Set(wrong)].join('\n') : `stage: ${scenes} scenes, ${pictures} pictures, all well`);
process.exit(wrong.length ? 1 : 0);
