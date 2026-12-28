// A large picture painted on a canvas goes to the graphics card a strip at a time, one job of the queue each: 2048 x 4096 in one go hold everything
// up for 90 ms, in the middle of a flight. When all of it is there the canvas is emptied, as with spent() in js/hooks.js, and ready(t) is called:
// only then may the texture be shown.
import { renderer } from './engine.js';
import { later, spent } from './hooks.js';
export const HIGH = 256; // lines at a time
export function inStrips(t, ready, whole = false) {
  spent(t, whole); // on phones at half size
  t.onUpdate = null; // it is still needed
  const from = t.image,
    { width: w, height: h } = from,
    strip = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  strip.canvas.width = w;
  send(
    t,
    (y, n) => {
      strip.canvas.height = n; // clean again
      strip.drawImage(from, 0, y, w, n, 0, 0, w, n);
      return strip.canvas;
    },
    () => {
      strip.canvas.width = strip.canvas.height = from.width = from.height = 0;
      ready(t);
    },
  );
}
/** the same for strips HIGH lines high that a helper has painted, from the top; the picture must not be turned over (flipY) */
export function fromStrips(t, w, h, strips, ready) {
  t.image = { width: w, height: h };
  t.needsUpdate = true;
  send(t, (y) => strips[y / HIGH], () => (strips.forEach((q) => q.close()), ready(t))); // prettier-ignore
}
function send(t, at, done) {
  const { width: w, height: h } = t.image,
    gl = renderer.getContext(),
    bind = () => renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture);
  t.source.dataReady = false; // room on the card, and nothing in it yet
  renderer.initTexture(t);
  for (let y = 0; y < h; y += HIGH)
    later(() => {
      const n = Math.min(HIGH, h - y),
        image = at(y, n);
      bind();
      // three.js sets these anew for every picture of its own
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, t.premultiplyAlpha);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, t.unpackAlignment);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, t.flipY ? h - y - n : y, gl.RGBA, gl.UNSIGNED_BYTE, image);
    });
  later(() => {
    if (t.generateMipmaps) (bind(), gl.generateMipmap(gl.TEXTURE_2D));
    t.source.dataReady = true;
    done();
  });
}
