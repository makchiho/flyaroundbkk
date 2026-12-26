// For tests of the page without a browser: where its addresses lie on the disk, and 'three' as index.html maps it
import { registerHooks } from 'node:module';
import { readFile } from 'node:fs/promises';
export const ROOT = new URL('../../../', import.meta.url);
export const BASE = 'http://page.test/';
const real = (url) => {
  const u = new URL(String(url), BASE);
  return u.protocol === 'file:' ? new URL(u.pathname, 'file:') : new URL('.' + u.pathname, ROOT);
};
registerHooks({
  resolve: (name, ctx, next) =>
    name === 'three'
      ? { url: new URL('lib/three.module.min.js', ROOT).href, shortCircuit: true }
      : next(name.startsWith(BASE) ? real(name).href : name, ctx),
});
export const lost = new Set(); // what was asked for and is not there
globalThis.fetch = async (url) => {
  const at = real(url?.url || url),
    b = await readFile(at).catch(() => null);
  if (!b) lost.add(at.pathname.slice(ROOT.pathname.length));
  const r = new Response(b, { status: b ? 200 : 404 });
  Object.defineProperty(r, 'url', { value: String(url) });
  return r;
};
// pictures are blank, but as wide and high as the file says
export async function sizeOf(blob) {
  const b = Buffer.from(await blob.arrayBuffer()),
    kind = b.toString('latin1', 12, 16);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
  if (kind === 'VP8L') return [1 + (b.readUInt32LE(21) & 16383), 1 + ((b.readUInt32LE(21) >> 14) & 16383)];
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  return [256, 256];
}
globalThis.createImageBitmap = async (from, ...a) => {
  let [w, h] = from instanceof Blob ? await sizeOf(from) : [from.width, from.height];
  if (typeof a[0] === 'number') [w, h] = [a[2], a[3]];
  const o = a.at(-1);
  if (o?.resizeWidth) [w, h] = [o.resizeWidth, o.resizeHeight || Math.round((h * o.resizeWidth) / w)];
  return { width: w, height: h, close() {} };
};
// Something that answers everything: called, read or counted with, it is nothing in particular
export const any = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? () => [][Symbol.iterator]() : k === 'then' ? undefined : k === 'length' ? 0 : any), // prettier-ignore
  apply: () => any,
  construct: () => any,
  set: () => true,
  has: () => true,
});
const picture = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(0, w * h * 4) | 0) });
export function paper(canvas) {
  const own = {
    canvas,
    font: '10px sans-serif',
    measureText(s) {
      const px = +/([\d.]+)px/.exec(own.font)?.[1] || 10,
        w = String(s).length * px * 0.5;
      return { width: w, actualBoundingBoxAscent: px * 0.8, actualBoundingBoxDescent: px * 0.2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w, fontBoundingBoxAscent: px * 0.9, fontBoundingBoxDescent: px * 0.3 }; // prettier-ignore
    },
    getImageData: (x, y, w, h) => picture(w, h),
    createImageData: (w, h) => (typeof w === 'object' ? picture(w.width, w.height) : picture(w, h)),
    getContextAttributes: () => ({}),
    isPointInPath: () => false,
  };
  return new Proxy(own, { get: (t, k) => (k in t ? t[k] : any), set: (t, k, v) => ((t[k] = v), true) });
}
globalThis.OffscreenCanvas = class {
  constructor(w, h) {
    Object.assign(this, { width: w, height: h });
  }
  getContext() {
    return (this.ctx ??= paper(this));
  }
  transferToImageBitmap() {
    return { width: this.width, height: this.height, close() {} };
  }
  convertToBlob = async () => new Blob([]);
};
