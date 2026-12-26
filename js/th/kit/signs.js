// The boards of a place: all on one sheet of 1024 x 2048 points. Here they get their room on it and their faces; lettering.js paints them.
// Invented names only, and the place's own.
const PX = 96; // points to the metre for a board of usual size
export class Sheet {
  constructor() {
    this.list = new Map();
    this.w = 1024;
    this.x = this.y = this.row = 2;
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
}
