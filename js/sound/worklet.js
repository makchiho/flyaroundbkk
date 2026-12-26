// What runs on the browser's own thread for sound: the engines, and the guard at the very end that lets nothing get too loud.
import { Engine } from './engine.js';
const k = (name, max, min = 0, defaultValue = 0) => ({
  name,
  minValue: min,
  maxValue: max,
  defaultValue,
  automationRate: 'k-rate',
});
class EngineNode extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [k('rpm', 20000), k('load', 1, -1), k('speed', 200), k('slip', 1), k('inside', 1)];
  }
  constructor({ processorOptions: o }) {
    super();
    this.engine = new Engine(o.kind, sampleRate, o.seed);
    this.now = { rpm: 0, load: 0, speed: 0, slip: 0, inside: 0, surface: 'asphalt' };
    this.on = true;
    this.port.onmessage = (e) => (e.data === 'end' ? (this.on = false) : (this.now.surface = e.data));
  }
  process(_, [[out]], p) {
    const n = this.now;
    n.rpm = p.rpm[0];
    n.load = p.load[0];
    n.speed = p.speed[0];
    n.slip = p.slip[0];
    n.inside = p.inside[0];
    if (n.rpm > 30 || n.speed > 0.2 || this.engine.was.rpm > 30) this.engine.run(out, out.length, n);
    return this.on;
  }
}
registerProcessor('engine', EngineNode);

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
