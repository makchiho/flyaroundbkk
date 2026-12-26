// A bench for the desk: buttons for every sound, engine and station; and record(seconds, f) for tests: what came out, drawn and measured.
import * as desk from './mixer.js';
import { Radio } from '../play/radio/index.js';
import { KINDS } from './engine.js';
import { loudness, peak } from './dsp.js';
const $ = (id) => document.getElementById(id);
let on = false,
  radio;
async function start() {
  if (on) return;
  await desk.open(new URLSearchParams(location.search).has('phone'));
  desk.main.gain.value = 0.8;
  radio = new Radio(desk, () => true);
  setInterval(() => (desk.mix(), radio.update(0.1)), 100);
  setInterval(desk.quick, 33);
  on = true;
}
// records what the loudspeakers get
async function record(sec, during) {
  await start();
  const { ctx, an } = desk;
  await ctx.audioWorklet.addModule(
    URL.createObjectURL(new Blob([`registerProcessor('tape', class extends AudioWorkletProcessor { process([i]) { if (i[0]) this.port.postMessage(i.map((c) => c.slice())); return true; } })`], { type: 'text/javascript' })), // prettier-ignore
  );
  const tape = new AudioWorkletNode(ctx, 'tape'),
    L = [],
    R = [];
  tape.port.onmessage = ({ data }) => {
    L.push(data[0]);
    R.push(data[1] || data[0]);
  };
  an.connect(tape);
  const t0 = ctx.currentTime,
    p0 = performance.now();
  await during?.({ desk, radio, wait: (s) => new Promise((r) => setTimeout(r, s * 1000)) });
  while (ctx.currentTime < t0 + sec) await new Promise((r) => setTimeout(r, 50));
  an.disconnect(tape);
  const flat = (a) => {
      const o = new Float32Array(a.length * 128);
      a.forEach((q, i) => o.set(q, i * 128));
      return o;
    },
    ch = [flat(L), flat(R)],
    sr = ctx.sampleRate;
  let jump = 0,
    holes = 0,
    quiet = 0;
  for (let i = 1; i < ch[0].length; i++) {
    jump = Math.max(jump, Math.abs(ch[0][i] - ch[0][i - 1]));
    // digital silence in the middle of something: a gap between two pieces
    if (ch[0][i] === 0) quiet++;
    else {
      if (quiet > 40 && quiet < sr && i > quiet + 10) holes++;
      quiet = 0;
    }
  }
  picture(ch, sr);
  const say = `${(ch[0].length / sr).toFixed(1)} s of ${((performance.now() - p0) / 1000).toFixed(1)}, ${loudness(ch, sr).toFixed(1)} LUFS, peak ${peak(...ch).toFixed(2)}, jump ${jump.toFixed(2)}, holes ${holes}, ${JSON.stringify(desk.count)}`;
  $('say').textContent = say;
  console.log(say);
  return ch;
}
function picture([l], sr) {
  const c = $('c'),
    g = c.getContext('2d'),
    N = 1024,
    img = g.createImageData(c.width, c.height),
    re = new Float32Array(N),
    im = new Float32Array(N);
  for (let x = 0; x < c.width; x++) {
    const o = Math.floor((x / c.width) * (l.length - N));
    for (let i = 0; i < N; i++) ((re[i] = l[o + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N))), (im[i] = 0));
    fft(re, im);
    for (let y = 0; y < c.height; y++) {
      // up to 10 kHz
      const k = Math.floor(((1 - y / c.height) * 10000 * N) / sr),
        d = Math.max(0, Math.min(1, (10 * Math.log10(re[k] ** 2 + im[k] ** 2 + 1e-9) + 45) / 75)),
        p = (y * c.width + x) * 4;
      img.data.set([255 * d ** 0.8, 255 * d ** 2, 180 * Math.sin(Math.PI * d) + 60 * d, 255], p);
    }
  }
  g.putImageData(img, 0, 0);
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) (([re[i], re[j]] = [re[j], re[i]]), ([im[i], im[j]] = [im[j], im[i]]));
  }
  for (let m = 2; m <= n; m <<= 1)
    for (let i = 0; i < n; i += m)
      for (let k = 0; k < m / 2; k++) {
        const a = (-2 * Math.PI * k) / m,
          c = Math.cos(a),
          s = Math.sin(a),
          p = i + k,
          q = p + m / 2,
          x = re[q] * c - im[q] * s,
          y = re[q] * s + im[q] * c;
        re[q] = re[p] - x;
        im[q] = im[p] - y;
        re[p] += x;
        im[p] += y;
      }
}
Object.assign(window, { desk, record, start });
const button = (text, f) => {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = async () => (await start(), f());
  $('b').append(b);
};
fetch('js/sound/names.md')
  .then((r) => r.text())
  .then((t) => {
    for (const m of t.matchAll(/^- `([\w.]+)`/gm)) button(m[1], () => desk.shot(m[1], { last: 3 }));
  });
for (const k in KINDS)
  button('engine ' + k, () => {
    const e = new desk.Motor(k, { own: true });
    let t = 0;
    const i = setInterval(
      () => (e.set({ rpm: 900 + 500 * t, load: t < 5 ? 1 : 0, speed: 4 * t }), (t += 0.05) > 7 && (clearInterval(i), e.stop())),
      50,
    );
  });
button(
  'radio: next station',
  () => (
    radio.playing ? radio.next() : radio.on('car'),
    setTimeout(() => ($('say').textContent = JSON.stringify(radio.now())), 1500)
  ),
);
button('radio off', () => radio.off());
document.title = 'ready';
