// What is seen of a change of sharpness (js/govern.js): the same standing view, frame by frame round the change. In the page, or in tools/dev/play.js:
//   js=return (import('/tools/dev/sky/rung.js').then(r=>r.run(B,{scale:.85})))
// run(B, to): settles 40 frames, sets `to` on E.Q, resizes, draws 12 frames more -> for each how far it is from the last one before the change
// (mean of the difference, and the share of dots that differ by more than 12 of 255), and how long it took
export async function run(B, to, { frames = 12, step = 1 / 60 } = {}) {
  const { E, C } = B,
    gl = E.renderer.getContext(),
    W = 390,
    H = 664,
    see = document.createElement('canvas'),
    x = ((see.width = W), (see.height = H), see.getContext('2d', { willReadFrequently: true })),
    shot = () => {
      x.drawImage(gl.canvas, 0, 0, W, H);
      return x.getImageData(0, 0, W, H).data;
    },
    frame = () => {
      const t = performance.now();
      E.frame(step, C.t, C.d);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - t;
    };
  for (let i = 0; i < 40; i++) frame();
  let ms = 0;
  for (let i = 0; i < 4; i++) ms += frame() / 4;
  const was = shot().slice(),
    out = [`before: ${ms.toFixed(0)} ms`],
    look = (name, ms) => {
      const d = shot();
      let sum = 0,
        many = 0,
        light = 0;
      for (let i = 0; i < d.length; i += 4) {
        const e = Math.max(Math.abs(d[i] - was[i]), Math.abs(d[i + 1] - was[i + 1]), Math.abs(d[i + 2] - was[i + 2]));
        sum += e;
        many += e > 12;
        light += d[i + 1] - was[i + 1];
      }
      const n = d.length / 4;
      out.push(
        `${name}: ${(sum / n).toFixed(2)} apart, ${((100 * many) / n).toFixed(2)} % of the dots, ${(light / n).toFixed(2)} lighter, ${ms.toFixed(0)} ms`,
      );
    };
  look('one frame on, no change', frame());
  Object.assign(E.Q, to);
  E.resize(innerWidth, innerHeight);
  for (let i = 0; i < frames; i++) look('frame ' + i, frame());
  return out.join('\n');
}
