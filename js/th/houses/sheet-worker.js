// Paints the sheet of goods (sheet.js) beside the page, with the same letters, and sends it back in strips that go to the graphics card as they are.
// In the page its 96 squares took a second and a half of the first minute, up to 160 ms at a time. No answer: the page paints it itself (near.js)
import { sheetJobs, SIZE } from './sheet.js';
import { LETTERS } from '../../mod/shopart.js';
// the faces of a style sheet of the font service, each with the letters it is for
async function faces(href) {
  const css = await (await fetch(href)).text(),
    all = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(([, s]) => {
      const of = (name) => s.match(new RegExp(name + ':\\s*([^;]+)'))?.[1].trim();
      return new FontFace(of('font-family').replace(/['"]/g, ''), of('src'), { style: of('font-style'), weight: of('font-weight'), unicodeRange: of('unicode-range') }); // prettier-ignore
    });
  if (!all.length) throw Error('no letters');
  for (const f of all) self.fonts.add(f);
  // the squares have Thai and Latin letters only
  const got = await Promise.all(
    ['800 64px Kanit', '700 64px Kanit', '64px Chonburi', '600 64px Mitr', '64px Sriracha'].map((f) => self.fonts.load(f, 'กขA')),
  );
  if (got.some((l) => !l.length)) throw Error('no letters');
}
self.onmessage = async ({ data: { k, high } }) => {
  try {
    await faces(LETTERS);
    const [w, h] = SIZE.map((n) => n * k),
      cv = new OffscreenCanvas(w, h),
      c = cv.getContext('2d', { willReadFrequently: true });
    c.fillStyle = '#8a8274';
    c.scale(k, k);
    c.fillRect(0, 0, ...SIZE);
    for (const f of sheetJobs(c)) f();
    const strips = [];
    for (let y = 0; y < h; y += high)
      strips.push(await createImageBitmap(cv, 0, y, w, Math.min(high, h - y), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); // prettier-ignore
    self.postMessage({ strips }, strips);
  } catch (e) {
    self.postMessage({ failed: String(e) });
  }
};
