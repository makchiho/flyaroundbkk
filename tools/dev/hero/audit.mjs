// What looks wrong about people of the stories, in numbers: every word of a scene (`does` in js/play/missions/bodies.js), and every change from one
// into the next. node tools/dev/hero/audit.mjs [words,...]   prints the worst of each kind; tools/test/folkmoves.mjs holds the limits.
import { MAN, WOMAN, BONE } from '../../../js/play/hero/rig.js';
import { Stir } from '../../../js/th/folk/stir.js';
import { LAST } from '../../../js/th/folk/acts.js';
import { registerHooks } from 'node:module';

const three = new URL('../../../lib/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: three, shortCircuit: true } : next(s, c)) });
const { does, sits } = await import('../../../js/play/missions/bodies.js');

const { hypot, acos, min, max, abs } = Math;
export const WORDS = 'give point take count write read beckon open laugh fan drum mend wink stand pour wear shout awning pose wai cook pick sit search press loupe rope bow close touch stamp smile hug nets salute whistle phone cup weave key catch cheer dance paint kneel wave raise ring teach listen watch'.split(' '); // prettier-ignore
export const CAST = 'stand sit write lean map row mend kneel floor watch stir khaen eat umbrella sing radio puppets pose paint listen lap carry cook doze loupe nets'.split(' '); // prettier-ignore
const at = (s, b) => s.poser.point(BONE[b], ...s.poser.rest.subarray(BONE[b] * 3, BONE[b] * 3 + 3)),
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  len = (v) => hypot(...v),
  lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  angle = (a, b) => acos(max(-1, min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (len(a) * len(b) || 1)))) * 57.3,
  // how far the turn of one bone is from that of another, degrees
  apart = (s, a, b) => {
    const q = s.poser.q, i = BONE[a] * 4, j = BONE[b] * 4; // prettier-ignore
    return 2 * acos(min(1, abs(q[i] * q[j] + q[i + 1] * q[j + 1] + q[i + 2] * q[j + 2] + q[i + 3] * q[j + 3]))) * 57.3;
  };
/** how deep a point of an arm is inside the trunk or the head, metres; the trunk: an oval round the line from the hips to the neck */
function inside(s, v) {
  const r = s.poser.rest,
    P = s.poser,
    // into the resting body, by the bone of the trunk that is nearest in height
    all = ['hips', 'spine1', 'spine2', 'chest'].map((n) => ({ n, o: at(s, n) }));
  let best = null;
  for (const a of all) if (!best || len(sub(v, a.o)) < len(sub(v, best.o))) best = a;
  const b = BONE[best.n],
    ax = [0, 1, 2].map((k) => sub(P.point(b, ...[0, 1, 2].map((j) => r[b * 3 + j] + (j === k ? 1 : 0))), best.o)),
    d = sub(v, best.o),
    q = ax.map((e) => (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / len(e) ** 2),
    h = r[b * 3 + 1] + q[1];
  let deep = 0;
  if (h > 0.86 && h < 1.4) deep = 1 - hypot(q[0] / 0.14, (r[b * 3 + 2] + q[2]) / 0.1);
  const H = at(s, 'head'),
    crown = P.point(BONE.head, 0, 1.6, 0.03);
  return max(deep * 0.1, 0.095 - len(sub(v, crown)), 0.055 - len(sub(v, lerp(H, at(s, 'neck'), 0.5))));
}
export const person = (o = {}) => ({ x: 0, y: 0, z: 0, yaw: 0, speed: 0, go: 0, steps: 0, seed: 0.37, seat: 0, base: null, act: null, t: 0, speak: 0, mood: 'plain', eyes: null, who: { size: 1 }, told: true, ...o }); // prettier-ignore
/** somebody who stands or sits as `base` says and does one word after another, one every `gap` seconds; f(stir, person, t) thirty times a second */
export function play(base, words, f, { sex = 'm', gap = 2.2, talk = true, seed = 0.37, dt = 1 / 30, look = null } = {}) {
  const p = person({ base: does(base), seat: sits(base), seed }),
    s = new Stir(p, { sex, body: sex === 'f' ? WOMAN : MAN }, 1.65);
  let n = -1;
  for (let i = 0; i < (words.length * gap + 3) / dt; i++) {
    const t = i * dt,
      w = Math.floor((t - 1) / gap);
    p.t += dt;
    if (p.act && LAST[p.act] && p.t > LAST[p.act]) p.act = null;
    if (w !== n && w >= 0 && w < words.length) {
      n = w;
      const a = does(words[w]);
      if (a && p.act !== a) ((p.act = a), (p.t = 0));
    }
    p.speak = talk && t > 1 && (t * 0.4) % 1 < 0.7 ? 1 : 0;
    if (look) p.eyes = look(t);
    s.step(dt, t, {});
    f(s, p, t);
  }
}
export function measure(s) {
  const out = { deep: 0, wrist: 0, neck: 0, thigh: 0 };
  for (const k of ['L', 'R']) {
    const e = at(s, 'fore' + k), h = at(s, 'hand' + k), f = at(s, 'middle0' + k), tip = at(s, 'middle2' + k); // prettier-ignore
    for (const [a, b, t] of [[e, h, 0.4], [e, h, 0.7], [h, h, 0], [h, f, 1], [f, tip, 1]]) out.deep = max(out.deep, inside(s, lerp(a, b, t))); // prettier-ignore
    out.wrist = max(out.wrist, angle(sub(h, e), sub(f, h)));
    for (const j of ['L', 'R']) {
      // through a thigh
      const a = at(s, 'thigh' + j), b = at(s, 'shin' + j), d = sub(b, a), v = sub(h, a); // prettier-ignore
      const u = max(0, min(1, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / len(d) ** 2));
      out.thigh = max(out.thigh, 0.07 - len(sub(h, lerp(a, b, u))));
    }
  }
  out.neck = apart(s, 'head', 'chest');
  return out;
}
const JOINTS = ['foreL', 'foreR', 'handL', 'handR', 'middle1L', 'middle1R', 'head', 'shinL', 'shinR', 'footL', 'footR'];
export function jumps() {
  let was = null, v0 = null; // prettier-ignore
  return (s, dt) => {
    const now = JOINTS.map((b) => at(s, b)),
      turn = ['foreL', 'foreR', 'foreTL', 'foreTR', 'handL', 'handR', 'armTL', 'armTR', 'head', 'chest'].map((b) => [...s.poser.q.subarray(BONE[b] * 4, BONE[b] * 4 + 4)]); // prettier-ignore
    let fast = 0, where = '', spin = 0, spun = ''; // prettier-ignore
    if (was) {
      now.forEach((p, i) => {
        const v = len(sub(p, was.now[i])) / dt;
        if (v > fast) ((fast = v), (where = JOINTS[i]));
      });
      turn.forEach((q, i) => {
        const a = (2 * acos(min(1, abs(q.reduce((n, x, k) => n + x * was.turn[i][k], 0)))) * 57.3) / dt;
        if (a > spin) ((spin = a), (spun = 'foreL foreR foreTL foreTR handL handR armTL armTR head chest'.split(' ')[i]));
      });
    }
    was = { now, turn };
    void v0;
    return { fast, where, spin, spun };
  };
}
if (process.argv[1]?.endsWith('audit.mjs')) {
  const only = process.argv[2]?.split(','),
    rows = [];
  for (const base of ['stand', 'sit'])
    for (const w of only ?? WORDS) {
      const r = { w: `${base}:${w}`, deep: 0, wrist: 0, neck: 0, thigh: 0, fast: 0, spin: 0 };
      for (const sex of ['m', 'f']) {
        const j = jumps();
        play(base, [w], (s, p, t) => {
            const m = measure(s), q = j(s, 1 / 30); // prettier-ignore
            for (const k in m) if (m[k] > r[k]) ((r[k] = m[k]), (r[k + '@'] = t.toFixed(1)));
            if (q.fast > r.fast) ((r.fast = q.fast), (r['fast@'] = q.where + ' ' + t.toFixed(1)));
            if (q.spin > r.spin) ((r.spin = q.spin), (r['spin@'] = q.spun + ' ' + t.toFixed(1)));
          }, { sex, talk: false }); // prettier-ignore
      }
      rows.push(r);
    }
  for (const [k, n] of [
    ['deep', 3],
    ['thigh', 3],
    ['wrist', 0],
    ['neck', 0],
    ['fast', 1],
    ['spin', 0],
  ]) {
    rows.sort((a, b) => b[k] - a[k]);
    console.log(k.padEnd(6), rows.slice(0, 14).map((r) => `${r.w} ${r[k].toFixed(n)}@${r[k + '@']}`).join(' | ')); // prettier-ignore
  }
  // one into the next
  const W = only ?? WORDS, worst = []; // prettier-ignore
  for (const base of ['stand', 'sit'])
    for (const a of W)
      for (const b of W) {
        if (a === b || does(a) === does(b) || (process.env.CALM && /dance|cook/.test(a + b))) continue;
        const j = jumps(), r = { w: `${base}:${a}>${b}`, fast: 0, spin: 0 }; // prettier-ignore
        play(base, [a, b], (s, p, t) => {
            const q = j(s, 1 / 30);
            if (q.fast > r.fast) ((r.fast = q.fast), (r.f = q.where + ' ' + t.toFixed(1)));
            if (q.spin > r.spin) ((r.spin = q.spin), (r.s = q.spun + ' ' + t.toFixed(1)));
          }, { gap: 1.3 }); // prettier-ignore
        worst.push(r);
      }
  worst.sort((a, b) => b.fast - a.fast);
  console.log('change, metres a second:', worst.slice(0, 14).map((r) => `${r.w} ${r.fast.toFixed(1)} ${r.f}`).join(' | ')); // prettier-ignore
  worst.sort((a, b) => b.spin - a.spin);
  console.log('change, degrees a second:', worst.slice(0, 14).map((r) => `${r.w} ${r.spin.toFixed(0)} ${r.s}`).join(' | ')); // prettier-ignore
  console.log(worst.filter((r) => r.fast > 6).length, 'of', worst.length, 'faster than 6 m/s;', worst.filter((r) => r.spin > 1500).length, 'spin more than 1500 deg/s'); // prettier-ignore
}
