// node tools/test/labels.mjs : no goal stands across the words, the small map or the buttons on the glass, nor in another goal, and none jumps to and
// fro between two places while it moves by a few points (js/play/hud/over.js)
import assert from 'node:assert/strict';
const el = () => ({
  style: { setProperty() {} },
  setAttribute() {},
  append() {},
  prepend() {},
  classList: { add() {}, toggle() {}, contains: () => false },
});
globalThis.document ??= {
  createElement: el,
  documentElement: el(),
  querySelector: () => null,
  addEventListener() {},
  body: el(),
};
globalThis.addEventListener ??= () => {};
const { Over } = await import('../../js/play/hud/over.js'),
  { size } = await import('../../js/play/hud/size.js');
const over = (shut) => Object.assign(new Over({ prepend() {} }, null), { shut });
const hits = (o, t) => o.sx + o.half > t.left && o.sx - o.half < t.right && o.sy > t.top && o.sy - o.tall < t.bottom;
let n = 0;
for (const [w, h] of [
  [390, 664],
  [750, 342],
  [1280, 720],
]) {
  // prettier-ignore
  Object.defineProperties(size, { w: { value: w, configurable: true, writable: true }, h: { value: h, configurable: true, writable: true } });
  const shut = [
    { left: 14, right: 126, top: 14, bottom: 126 }, // the small map
    { left: w - 140, right: w - 14, top: 139, bottom: 182 }, // the task
    { left: w - 100, right: w - 14, top: h * 0.54, bottom: h * 0.54 + 50 }, // the button that says what one can do
    { left: w - 88, right: w - 14, top: h - 134, bottom: h - 22 }, // gas
    ...(h < 400
      ? [
          { left: w - 45, right: w - 15, top: 62, bottom: 98 },
          { left: w - 78, right: w - 24, top: 148, bottom: 202 },
        ]
      : []), // on its side: the edge is full
  ];
  for (let x = 0; x <= w; x += 13)
    for (let y = 80; y <= h - 40; y += 11) {
      const v = over(shut),
        o = { words: { en: 'Siam Square', th: 'ก' }, sx: x, sy: y, d: 400, edge: false };
      v.apart(o, []);
      n++;
      for (const t of shut)
        assert(!hits(o, t), `${w}x${h}: a goal from ${x}, ${y} stands at ${o.sx}, ${o.sy} across ${JSON.stringify(t)}`);
      assert(o.sy > 0 && o.sy < h, 'it stays in the picture');
    }
  // it trembles by two points in the middle of the task: it keeps its side
  const v = over(shut),
    at = new Set();
  for (let k = 0; k < 40; k++) {
    const o = { words: { en: 'Siam Square', th: 'ก' }, sx: w - 60, sy: 191 + (k % 2 ? 2 : -2), d: 400 };
    v.apart(o, []);
    at.add(Math.round(o.sy / 10));
  }
  assert(at.size <= 2, `${w}x${h}: it jumps between ${[...at]}`);
  // two goals at the same place
  const put = [],
    a = { words: { en: 'One', th: 'ก' }, sx: w / 2, sy: h * 0.45, d: 300 },
    b = { words: { en: 'Two', th: 'ข' }, sx: w / 2 + 5, sy: h * 0.45 + 3, d: 500 };
  (v.apart(a, put), v.apart(b, put));
  assert(Math.abs(a.sy - b.sy) > 30, 'two goals stand one above the other');
}
console.log('labels ok:', n, 'places');
