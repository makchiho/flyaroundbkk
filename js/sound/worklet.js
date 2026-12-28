// What runs on the browser's own thread for sound: the engines, and the guard at the very end that lets nothing get too loud.
import { Engine } from './engine.js';
// All engines in one node, each at an output of its own: a node costs as much as the engine in it, however little it does.
//   { at, kind, seed }      a new engine at this output       { orders: [{ at, to: { rpm, load, speed, slip, inside, surface } }, ...] }   where they go from here
//   { at }                  silence
const GLIDE = { rpm: 0.03, load: 0.05, speed: 0.05, slip: 0.05, inside: 0.05 }; // seconds
class Engines extends AudioWorkletProcessor {
  constructor() {
    super();
    this.all = [];
    this.port.onmessage = ({ data: m }) => {
      if (m.orders) m.orders.forEach((q) => this.go(q));
      else if (m.kind)
        this.all[m.at] = {
          engine: new Engine(m.kind, sampleRate, m.seed),
          now: { rpm: 0, load: 0, speed: 0, slip: 0, inside: 0, surface: 'asphalt' },
          to: null,
        };
      else this.all[m.at] = null;
    };
  }
  go({ at, to }) {
    const q = this.all[at];
    if (!q) return;
    q.to = to;
    q.now.surface = to.surface;
  }
  process(_, outs) {
    for (let i = 0; i < outs.length; i++) {
      const q = this.all[i];
      if (!q?.to) continue;
      const { engine, now, to } = q,
        out = outs[i][0];
      if (!out) continue;
      // how many samples come at once is the browser's business
      this.step ??= Object.entries(GLIDE).map(([k, sec]) => [k, 1 - Math.exp(-out.length / sampleRate / sec)]);
      for (const [k, f] of this.step) now[k] += (to[k] - now[k]) * f;
      if (now.rpm > 30 || now.speed > 0.2 || engine.was.rpm > 30) engine.run(out, out.length, now);
    }
    return true;
  }
}
registerProcessor('engines', Engines);

// Looks 4 ms ahead and turns down before a peak arrives, so that nothing ever clips; below that it leaves the sound alone.
class Limit extends AudioWorkletProcessor {
  constructor({ processorOptions: o }) {
    super();
    this.top = o?.top ?? 0.84;
    this.n = Math.round(sampleRate * 0.004);
    this.late = [new Float32Array(this.n), new Float32Array(this.n)];
    this.at = 0;
    this.gain = this.goal = 1;
    this.hold = 0;
    this.free = Math.exp(-1 / (sampleRate * 0.18));
    this.dc = [0, 0, 0, 0];
    this.on = true;
    this.port.onmessage = () => (this.on = false);
  }
  process([src], [out]) {
    const { late, n, top, dc, free } = this,
      a = src[0],
      b = src[1] || a,
      L = out[0],
      R = out[1] || L;
    if (!a) return this.on;
    let { at, gain, goal, hold } = this;
    for (let i = 0; i < L.length; i++) {
      // a slow push of the membrane costs loudness and gives nothing: away with it
      dc[0] = 0.9985 * (dc[0] + a[i] - dc[1]);
      dc[1] = a[i];
      dc[2] = 0.9985 * (dc[2] + b[i] - dc[3]);
      dc[3] = b[i];
      const l = dc[0],
        r = dc[2],
        p = Math.max(Math.abs(l), Math.abs(r)),
        want = p > top ? top / p : 1;
      if (want < goal) {
        goal = want;
        hold = n;
      } else if (hold > 0) hold--;
      else goal = 1 - (1 - goal) * free;
      gain += (goal - gain) * (goal < gain ? 5 / n : 0.02);
      const x = late[0][at] * gain,
        y = late[1][at] * gain;
      late[0][at] = l;
      late[1][at] = r;
      if (++at === n) at = 0;
      L[i] = x > 0.98 ? 0.98 : x < -0.98 ? -0.98 : x;
      R[i] = y > 0.98 ? 0.98 : y < -0.98 ? -0.98 : y;
    }
    Object.assign(this, { at, gain, goal, hold });
    return this.on;
  }
}
registerProcessor('limit', Limit);
