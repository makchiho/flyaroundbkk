// A pose in a dozen bytes, for others: how one moves is worked out again at the other end from where one is and how fast.
import { ACTS } from './acts.js';
const MODES = ['foot', 'air', 'swim', 'dive', 'climb', 'sit', 'down'],
  NAMES = ['', ...Object.keys(ACTS)],
  byte = (x) => Math.max(0, Math.min(255, Math.round(x))),
  signed = (x) => Math.max(-127, Math.min(127, Math.round(x)));
/** state as in hero.pose() -> 9 bytes: mode and act, seconds of the act, speeds, crouch, wet, where the head turns */
export function packPose(S = {}) {
  const b = new Uint8Array(9),
    v = new Int8Array(b.buffer);
  b[0] = Math.max(0, MODES.indexOf(S.mode ?? 'foot'));
  b[1] = Math.max(0, NAMES.indexOf(S.act ?? ''));
  b[2] = byte((S.t ?? 0) * 20);
  v[3] = signed((S.vx ?? 0) * 8);
  v[4] = signed((S.vy ?? 0) * 8);
  v[5] = signed((S.vz ?? 0) * 8);
  b[6] = (byte((S.crouch ?? 0) * 15) << 4) | byte((S.wet ?? 0) * 15);
  b[7] = byte((S.high ?? 0) * 50);
  b[8] = byte((S.hot ?? 0) * 255);
  return b;
}
export function unpackPose(b) {
  const g = (i) => b?.[i] ?? 0,
    s = (i) => (g(i) << 24) >> 24,
    S = {
      mode: MODES[g(0) % MODES.length],
      vx: s(3) / 8,
      vy: s(4) / 8,
      vz: s(5) / 8,
      crouch: (g(6) >> 4) / 15,
      wet: (g(6) & 15) / 15,
      hot: g(8) / 255,
    },
    act = NAMES[g(1) % NAMES.length];
  if (act) ((S.act = act), (S.t = g(2) / 20));
  if (g(7)) S.high = g(7) / 50;
  return S;
}
