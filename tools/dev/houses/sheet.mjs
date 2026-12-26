// the goods sheet without a browser: the canvas calls become flattened polygons, lines and texts, which sheet.py paints
// node tools/dev/houses/sheet.mjs calls.json && python3 tools/dev/houses/sheet.py calls.json out.png [font.ttf]
import { writeFileSync } from 'node:fs';
const { sheetJobs } = await import(new URL('../../../js/th/houses/sheet.js', import.meta.url).href);
const ops = [],
  id = [1, 0, 0, 1, 0, 0];
let m = [...id],
  st = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '10px x',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    clip: null,
  },
  path = [],
  cur = null,
  stack = [];
const P = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  K = () => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
const mul = (n) =>
  (m = [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ]);
const grad = (kind, a) => ({
  grad: kind,
  a,
  stops: [],
  addColorStop(t, c) {
    this.stops.push([t, c]);
  },
});
const ink = (s) =>
  s?.grad
    ? {
        grad: s.grad,
        a:
          s.grad === 'l'
            ? [...P(s.a[0], s.a[1]), ...P(s.a[2], s.a[3])]
            : [...P(s.a[0], s.a[1]), s.a[2] * K(), ...P(s.a[3], s.a[4]), s.a[5] * K()],
        stops: s.stops,
      }
    : s;
const to = (x, y) => (cur ? cur.p.push(P(x, y)) : path.push((cur = { p: [P(x, y)], c: false })), (last = [x, y]));
let last = [0, 0];
const px = (f) => +(/([\d.]+)px/.exec(f)?.[1] || 10);
const M = {
  save() {
    stack.push([[...m], { ...st }]);
  },
  restore() {
    const s = stack.pop();
    if (s) [m, st] = s;
  },
  translate(x, y) {
    mul([1, 0, 0, 1, x, y]);
  },
  rotate(a) {
    mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]);
  },
  scale(x, y) {
    mul([x, 0, 0, y, 0, 0]);
  },
  setTransform(...a) {
    m = a;
  },
  beginPath() {
    path = [];
    cur = null;
  },
  moveTo(x, y) {
    cur = null;
    to(x, y);
  },
  lineTo: to,
  closePath() {
    if (cur) ((cur.c = true), (cur = null));
  },
  quadraticCurveTo(a, b, x, y) {
    const [p, q] = last;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12,
        u = 1 - t;
      to(u * u * p + 2 * u * t * a + t * t * x, u * u * q + 2 * u * t * b + t * t * y);
    }
  },
  bezierCurveTo(a, b, c, d, x, y) {
    const [p, q] = last;
    for (let i = 1; i <= 16; i++) {
      const t = i / 16,
        u = 1 - t;
      to(
        u ** 3 * p + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * x,
        u ** 3 * q + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * y,
      );
    }
  },
  ellipse(x, y, r, q, k, a, b, ccw) {
    let d = b - a;
    if (Math.abs(d) >= 6.283) d = Math.sign(d) * 2 * Math.PI;
    else if (ccw && d > 0) d -= 2 * Math.PI;
    else if (!ccw && d < 0) d += 2 * Math.PI;
    for (let i = 0; i <= 40; i++) {
      const t = a + (d * i) / 40,
        c = r * Math.cos(t),
        s = q * Math.sin(t);
      to(x + c * Math.cos(k) - s * Math.sin(k), y + c * Math.sin(k) + s * Math.cos(k));
    }
  },
  arc(x, y, r, a, b, ccw) {
    M.ellipse(x, y, r, r, 0, a, b, ccw);
  },
  rect(x, y, w, h) {
    cur = null;
    to(x, y);
    to(x + w, y);
    to(x + w, y + h);
    to(x, y + h);
    M.closePath();
  },
  roundRect(x, y, w, h, r) {
    r = Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2);
    cur = null;
    for (const [X, Y, a] of [
      [x + w - r, y + r, -1],
      [x + w - r, y + h - r, 0],
      [x + r, y + h - r, 1],
      [x + r, y + r, 2],
    ])
      for (let i = 0; i <= 6; i++)
        to(X + r * Math.cos(((a + i / 6) * Math.PI) / 2), Y + r * Math.sin(((a + i / 6) * Math.PI) / 2));
    M.closePath();
  },
  fill() {
    ops.push({
      o: 'fill',
      s: path.filter((q) => q.p.length > 2).map((q) => q.p),
      i: ink(st.fillStyle),
      a: st.globalAlpha,
      c: st.clip,
    });
  },
  stroke() {
    ops.push({
      o: 'line',
      s: path.map((q) => (q.c ? [...q.p, q.p[0]] : q.p)),
      w: st.lineWidth * K(),
      i: ink(st.strokeStyle),
      a: st.globalAlpha,
      c: st.clip,
    });
  },
  fillRect(x, y, w, h) {
    const k = [path, cur, last];
    path = [];
    cur = null;
    M.rect(x, y, w, h);
    M.fill();
    [path, cur, last] = k;
  },
  strokeRect(x, y, w, h) {
    const k = [path, cur, last];
    path = [];
    cur = null;
    M.rect(x, y, w, h);
    M.stroke();
    [path, cur, last] = k;
  },
  clearRect() {},
  setLineDash() {},
  clip() {
    st.clip = path.map((q) => q.p);
  },
  measureText(t) {
    const w = [...t].filter((c) => !/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(c)).length * px(st.font) * 0.56;
    return {
      width: w,
      actualBoundingBoxAscent: px(st.font) * 0.78,
      actualBoundingBoxDescent: px(st.font) * 0.2,
      actualBoundingBoxLeft: 0,
      actualBoundingBoxRight: w,
    };
  },
  fillText(t, x, y, max) {
    ops.push({
      o: 'text',
      t,
      m: [...m],
      x,
      y,
      z: px(st.font),
      al: st.textAlign,
      bl: st.textBaseline,
      max,
      i: ink(st.fillStyle),
      a: st.globalAlpha,
      c: st.clip,
    });
  },
  strokeText() {},
  createLinearGradient: (...a) => grad('l', a),
  createRadialGradient: (...a) => grad('r', a),
  drawImage() {},
};
const c = new Proxy(
  {},
  { get: (_, k) => M[k] || (k === 'canvas' ? { width: 2048, height: 2048 } : st[k]), set: (_, k, v) => ((st[k] = v), true) },
);
for (const j of sheetJobs(c)) j();
writeFileSync(process.argv[2], JSON.stringify(ops));
console.log(ops.length, 'calls');
