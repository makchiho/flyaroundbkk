// The small round map: turns with you, you a little below its middle so that more of it lies ahead. Drawn only when something has moved.
import { lay, fresh } from './squares.js';
import { INK } from './ink.js';
import { lang } from './say.js';
import { size } from './size.js';
const { sin, cos, hypot, min, max, abs, PI } = Math,
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export class Mini {
  constructor(canvas) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.k = 1.2; // metres to a pixel
    this.yaw = null;
    this.was = [];
    this.turn = 0;
    // what was written before its letters had arrived is written once more
    document.fonts?.addEventListener?.('loadingdone', () => (this.letter = null));
  }
  // asked of the page only when its window has changed, or as long as it is not to be seen
  fit() {
    if (this.w && this.seen === size.n) return true;
    if ((this.rest = (this.rest || 0) - 1) > 0) return false;
    const w = this.c.clientWidth || this.c.offsetWidth;
    if (!w) return ((this.rest = 15), false);
    this.seen = size.n;
    const s = min(2, devicePixelRatio || 1);
    if (this.w !== w || this.s !== s) {
      this.w = w;
      this.s = s;
      this.c.width = this.c.height = Math.round(w * s);
      this.was = [];
    }
    return true;
  }
  /**
   * now = { E, N, yaw (where the map's top points), speed, me: which way you face, line: [E, N, ...] or null, from: index on it,
   *         marks: [{ E, N, kind: 'goal' | 'pin' | 'ride' | 'place' | 'job' | 'tale' | 'other', label }] }
   */
  draw(now, dt) {
    if ((++this.turn & 1 && dt < 0.04) || !this.fit()) return;
    const { g, w, s } = this,
      sp = now.speed,
      want = sp < 2.5 ? 1 : min(4.5, 1.25 + sp * 0.105);
    this.k *= (want / this.k) ** min(1, dt * 2.5);
    this.yaw = this.yaw === null ? now.yaw : this.yaw + wrap(now.yaw - this.yaw) * min(1, dt * 9);
    const sum = [now.E / this.k, now.N / this.k, this.yaw * 80, this.k * 50, now.me * 50, fresh.n * 9, (now.marks || []).length, now.line?.length || 0, now.stamp || 0]; // prettier-ignore
    if (this.was.length && sum.every((v, i) => abs(v - this.was[i]) < 0.4)) return;
    this.was = sum;
    const k = this.k,
      r = w / 2,
      low = r * 0.3 * min(1, sp / 4 + 0.35), // how far below the middle you stand
      c = cos(this.yaw),
      n = sin(this.yaw);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = INK.land;
    g.fillRect(0, 0, w * s, w * s);
    // metres east and south, turned so that the way you look is up
    const f = s / k;
    g.setTransform(f * c, -f * n, f * n, f * c, r * s, (r + low) * s);
    g.translate(-now.E, now.N);
    const R = (r + low) * k * 1.02;
    g.imageSmoothingEnabled = true;
    lay(g, now.E - R, now.N - R, now.E + R, now.N + R, k * 1.15);
    const line = now.line;
    if (line) {
      const n = line.length / 2;
      let i = max(0, (now.from || 1) - 1),
        far = 0;
      g.beginPath();
      if (now.on) g.moveTo(now.on[0], -now.on[1]);
      else g.moveTo(line[i * 2], -line[i * 2 + 1]);
      for (i++; i < n && far < R * 4; i++) {
        g.lineTo(line[i * 2], -line[i * 2 + 1]);
        far += hypot(line[i * 2] - line[i * 2 - 2], line[i * 2 + 1] - line[i * 2 - 1]);
      }
      g.lineJoin = g.lineCap = 'round';
      g.strokeStyle = '#3b0b22';
      g.lineWidth = 7.5 * k;
      g.stroke();
      g.strokeStyle = INK.way;
      g.lineWidth = 5 * k;
      g.stroke();
    }
    g.setTransform(s, 0, 0, s, r * s, r * s);
    // what stands upright: marks, kept at the rim when they lie beyond it
    for (const m of now.marks || []) {
      const x = (m.E - now.E) / k,
        y = -(m.N - now.N) / k;
      let X = x * c + y * n,
        Y = -x * n + y * c + low;
      const d = hypot(X, Y),
        most = r - 11;
      if (d > most) {
        if (m.kind === 'place' || m.kind === 'find' || m.kind === 'other') continue;
        X *= most / d;
        Y *= most / d;
      }
      this.mark(m, X, Y, d > most);
    }
    // you
    g.save();
    g.translate(0, low);
    g.rotate(now.me - this.yaw);
    g.beginPath();
    g.moveTo(0, -9);
    g.lineTo(6.6, 7);
    g.lineTo(0, 3.6);
    g.lineTo(-6.6, 7);
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 4;
    g.strokeStyle = '#14181d';
    g.stroke();
    g.fillStyle = '#fff';
    g.fill();
    g.restore();
    // the rim, with north on it
    g.lineWidth = 1.5;
    g.strokeStyle = 'rgba(255,255,255,.62)';
    g.beginPath();
    g.arc(0, 0, r - 0.75, 0, 7);
    g.stroke();
    for (let q = 0; q < 4; q++) {
      const a = (q * PI) / 2 - this.yaw,
        x = sin(a),
        y = -cos(a);
      if (q) {
        g.beginPath();
        g.moveTo(x * (r - 7), y * (r - 7));
        g.lineTo(x * (r - 1), y * (r - 1));
        g.stroke();
        continue;
      }
      const N = this.north();
      g.drawImage(N, x * (r - 10) - 9, y * (r - 10) - 9, 18, 18);
    }
  }
  // the letter on the rim, written once: to name a font to a canvas makes the browser work out the styles of the page
  north() {
    const w = lang() === 'th' ? 'น' : 'N',
      { s } = this;
    if (this.letter?.w === w && this.letter.s === s) return this.letter.c;
    const c = document.createElement('canvas'),
      g = c.getContext('2d');
    c.width = c.height = 18 * s;
    g.scale(s, s);
    g.beginPath();
    g.arc(9, 9, 8, 0, 7);
    g.fillStyle = 'rgba(12,16,22,.78)';
    g.fill();
    g.fillStyle = '#fff';
    g.font = '500 12px Kanit, "Noto Sans Thai", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(w, 9, 9.6);
    this.letter = { c, w, s };
    return c;
  }
  mark(m, x, y, rim) {
    const g = this.g,
      dot = (r, fill, edge, w = 2) => {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.lineWidth = w;
        g.strokeStyle = edge;
        g.stroke();
        g.fillStyle = fill;
        g.fill();
      };
    if (m.kind === 'goal') {
      dot(6, INK.way, '#fff', 3);
    } else if (m.kind === 'job') {
      dot(5.5, '#fff', INK.way, 4);
    } else if (m.kind === 'tale') {
      // somebody has something to tell
      const bubble = new Path2D();
      bubble.ellipse(x, y - 0.6, 7, 5.6, 0, 0, 2 * PI);
      const tail = new Path2D();
      tail.moveTo(x - 4, y + 2);
      tail.lineTo(x - 4.2, y + 8.6);
      tail.lineTo(x + 2, y + 3.6);
      tail.closePath();
      g.lineJoin = 'round';
      g.lineWidth = 3;
      g.strokeStyle = '#fff';
      g.fillStyle = INK.way;
      for (const part of [bubble, tail]) g.stroke(part);
      for (const part of [bubble, tail]) g.fill(part);
    } else if (m.kind === 'pin') dot(4, '#fff', '#14181d');
    else if (m.kind === 'ride') {
      g.fillStyle = '#fff';
      g.strokeStyle = '#14181d';
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect ? g.roundRect(x - 5, y - 5, 10, 10, 3) : g.rect(x - 5, y - 5, 10, 10);
      g.stroke();
      g.fill();
    } else if (m.kind === 'friend') dot(5, '#ffd9e9', '#14181d');
    else if (m.kind === 'other') dot(4, m.colour || '#9fd6ff', '#14181d');
    else if (m.kind === 'find') dot(3.4, '#ffd36b', 'rgba(20,24,29,.85)', 2.5);
    else dot(2.2, 'rgba(255,255,255,.85)', 'rgba(20,24,29,.7)', 1.5);
  }
}
