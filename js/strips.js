// A large picture painted on a canvas goes to the graphics card a strip at a time, one job of the queue each: 2048 x 4096 in one go hold everything
// up for 90 ms, in the middle of a flight. When all of it is there the canvas is emptied, as with spent() in js/hooks.js, and ready(t) is called:
// only then may the texture be shown.
import { renderer } from './engine.js';
import { later, spent } from './hooks.js';
const HIGH = 256; // lines at a time
export function inStrips(t, ready, whole = false) {
  spent(t, whole); // on phones at half size
  t.onUpdate = null; // it is still needed
  const from = t.image,
    { width: w, height: h } = from,
    strip = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  t.source.dataReady = false; // room on the card, and nothing in it yet
  renderer.initTexture(t);
  strip.canvas.width = w;
  const gl = renderer.getContext(),
    bind = () => renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture);
  for (let y = 0; y < h; y += HIGH)
    later(() => {
      const n = Math.min(HIGH, h - y);
      strip.canvas.height = n; // clean again
      strip.drawImage(from, 0, y, w, n, 0, 0, w, n);
      bind();
      // three.js sets these anew for every picture of its own
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, t.premultiplyAlpha);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, t.unpackAlignment);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, t.flipY ? h - y - n : y, gl.RGBA, gl.UNSIGNED_BYTE, strip.canvas);
    });
  later(() => {
    if (t.generateMipmaps) (bind(), gl.generateMipmap(gl.TEXTURE_2D));
    t.source.dataReady = true;
    strip.canvas.width = strip.canvas.height = from.width = from.height = 0;
    ready(t);
  });
}
