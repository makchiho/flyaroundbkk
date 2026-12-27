// The boards of a place: all on one sheet of 1024 x 2048 points (painted only as far down as they reach). Here they get their room on it and their faces; lettering.js paints them.
// Invented names only, and the place's own.
const PX = 96, // points to the metre for a board of usual size
  BIG = 80000, // and no board takes more of them than this: the large ones hang high and are seen from afar
  COL = 4, // the sheet in columns of so many points
  COLS = 1024 / COL;
export class Sheet {
  constructor() {
    this.list = new Map();
    this.top = new Uint16Array(COLS).fill(2); // how far down each column of the sheet is taken
    this.area = 0; // and how much of it all
    this.wrong = []; // boards that found no room
  }
  // the highest free spot for W x H points: over the columns it covers, the one that reaches furthest down decides
  room(W, H) {
    const n = Math.ceil(W / COL);
    let best = null;
    for (let i = 0; i + n <= COLS; i++) {
      let y = 0;
      for (let j = i; j < i + n; j++) y = Math.max(y, this.top[j]);
      if (y + H <= 2046 && (!best || y < best[1])) best = [i * COL + 2, y];
    }
    if (!best) return null;
    this.top.fill(best[1] + H, (best[0] - 2) / COL, (best[0] - 2) / COL + n);
    this.area += (W * H) / (1024 * 2048);
    return best;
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
    // boards of almost the same shape share their face, a little stretched: a street of forty shops has forty widths
    const key = JSON.stringify([lines, Math.round(Math.log(w / h) / Math.log(1.13)), back, ink, frame, weight, upright]);
    let s = this.list.get(key);
    if (!s) {
      // as the sheet fills, those that still come are drawn smaller; and smaller still before one has to say what another says
      const k = Math.min(PX, 900 / w, 440 / h, Math.sqrt(BIG / (w * h))),
        fair = this.area < 0.5 ? 1 : this.area < 0.72 ? 0.7 : 0.5;
      for (const q of [fair, 0.7, 0.5, 0.35, 0.22]) {
        if (q > fair || s) continue;
        const W = Math.max(24, Math.round(w * k * q)),
          H = Math.max(24, Math.round(h * k * q)),
          at = this.room(W + 4, H + 4);
        if (at) s = { lines, x: at[0], y: at[1], W, H, back, ink, frame, weight, upright };
      }
      if (!s) {
        // tools/test/place.mjs names them
        if (!this.wrong.length) console.warn('signs: the sheet is full, some boards say what others say');
        this.wrong.push(lines.join(' / '));
        s = [...this.list.values()].sort((a, b) => Math.abs(a.W / a.H - w / h) - Math.abs(b.W / b.H - w / h))[0];
      }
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
