// Plain lettering for the boards of a place: all of them on one sheet, painted once. Invented names only.
import * as THREE from 'three';
import { spent } from '../../hooks.js';
const PX = 96; // points to the metre for a board of usual size
export class Signs {
  constructor() {
    this.list = new Map();
    this.w = 1024;
    this.h = 1024;
    this.x = this.y = this.row = 2;
    this.y = 2;
  }
  // o: back, ink: colours; font: weight; night: shines after dark 0..1; frame: a line round it; thick: the board itself; z: how far in front
  board(
    g,
    lines,
    w,
    h,
    { back = 0xf6f1e4, ink = 0x2a2018, night = 0, frame = true, thick = 0.05, weight = 600, round = false, upright = false } = {},
  ) {
    lines = [].concat(lines);
    const key = JSON.stringify([lines, +(w / h).toFixed(2), back, ink, frame, weight, upright]);
    let s = this.list.get(key);
    if (!s) {
      const k = Math.min(PX, 900 / w, 440 / h),
        W = Math.max(24, Math.round(w * k)),
        H = Math.max(24, Math.round(h * k));
      if (this.x + W + 4 > this.w) {
        this.x = 2;
        this.y += this.row + 4;
        this.row = 0;
      }
      s = { lines, x: this.x, y: this.y, W, H, back, ink, frame, weight, upright };
      this.x += W + 4;
      this.row = Math.max(this.row, H);
      if (this.y + H > 2040) console.warn('signs: the sheet is full');
      this.list.set(key, s);
    }
    // the corners say where on a sheet of 1024 x 2048 it lies
    const u0 = s.x / 1024, u1 = (s.x + s.W) / 1024, v0 = 1 - (s.y + s.H) / 2048, v1 = 1 - s.y / 2048, a = w / 2; // prettier-ignore
    g.push().ink('sign', 0xffffff, { p: night, age: Math.min(g.age, 0.3) });
    g.quad([-a, 0, thick], [a, 0, thick], [a, h, thick], [-a, h, thick], { U: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] }); // prettier-ignore
    if (thick) g.ink('plain', back, { age: 0.4 }).box(0, 0, 0, w, h, thick * 2 - 0.004, { no: 'Z', under: true });
    return g.pop();
  }
  texture() {
    if (!this.list.size) return null;
    const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 2048 }),
      x = c.getContext('2d'),
      css = (n) => '#' + n.toString(16).padStart(6, '0');
    for (const s of this.list.values()) {
      x.save();
      x.beginPath();
      x.rect(s.x - 2, s.y - 2, s.W + 4, s.H + 4);
      x.clip();
      x.fillStyle = css(s.back);
      x.fill();
      const m = Math.min(s.W, s.H) * 0.07;
      if (s.frame) {
        x.strokeStyle = css(s.ink);
        x.lineWidth = Math.max(1, m * 0.3);
        x.strokeRect(s.x + m * 0.7, s.y + m * 0.7, s.W - m * 1.4, s.H - m * 1.4);
      }
      x.fillStyle = css(s.ink);
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const L = s.upright ? s.lines.flatMap((l) => [...new Intl.Segmenter('th').segment(l)].map((q) => q.segment)) : s.lines,
        part = L.map((_, i) => (i && !s.upright ? 0.62 : 1)),
        sum = part.reduce((a, b) => a + b, 0),
        room = s.H - m * 3;
      let y = s.y + m * 1.5;
      L.forEach((l, i) => {
        const h = (room * part[i]) / sum;
        let z = h * 0.68;
        x.font = `${s.weight} ${z}px Kanit, sans-serif`;
        const w = x.measureText(l).width;
        if (w > s.W - m * 3.4) x.font = `${s.weight} ${(z *= (s.W - m * 3.4) / w)}px Kanit, sans-serif`;
        x.fillText(l, s.x + s.W / 2, y + h * 0.53);
        y += h;
      });
      x.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    return spent(t);
  }
}
