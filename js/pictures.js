// Pictures that come as files, for figures and clothes. The browser unpacks one where it is first sent to the card, in the middle of a frame, and
// 1024 x 1024 dots of it held one up for a good while. Here it is unpacked beside the page, and sent as a piece of work of its own when it is its turn.
//   ahead(t, image)   t: a texture without a picture so far; image: the <img> that has arrived -> a promise: t is on the card
// Until then t has no picture and draws as three.js does without one. Afterwards t.image is `image` again, which weighs only its file.
import { Q, renderer } from './engine.js';
import { later } from './hooks.js';
const now = () => !renderer || Q.early || Q.landing || Q.blind; // somebody waits for it, or nobody sees the frame
export async function ahead(t, image) {
  let bits = null;
  try {
    // turned over beforehand: the card cannot do that with these
    bits = await createImageBitmap(image, {
      imageOrientation: t.flipY ? 'flipY' : 'none',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    });
  } catch {
    // an old browser: as before
  }
  const send = () => {
    const { flipY, onUpdate } = t;
    t.image = bits ?? image;
    t.needsUpdate = true;
    if (!bits) return;
    t.flipY = false;
    t.onUpdate = null;
    renderer.initTexture(t);
    t.flipY = flipY;
    t.onUpdate = onUpdate;
    t.image = image;
    bits.close();
    onUpdate?.(t);
  };
  if (now()) return send();
  return new Promise((ok) => later(() => (send(), ok())));
}
