// Small words that stand in the world: the name of somebody, what they say, where to go. Anyone may add to them:
//   over.add(name, (me) => [{ x, y, z (scene metres) or E, N, h (metres above the ground), words, note, kind, far }])
// kind: 'say' (a speech bubble), 'name', 'go' (stays at the edge of the picture when it is out of sight). far: metres up to which it is shown
import { O } from '../../land/frame.js';
import { land } from '../../land/index.js';
import { own, tongueOf, metres } from './say.js';
import { size } from './size.js';
import { active as falling } from '../descent.js';
const { hypot, max, min, abs, round, atan2, PI } = Math,
  MOST = 14,
  // what is written or pressed on the glass: no goal stands across it
  THERE =
    '.h-task, .h-mini, .h-road, .h-caption.on, .h-turn.on, .h-line.on, .h-stamp.on, .h-ask.on, .h-menu, .h-photo, .h-tuk.on, .stick, .pad';
export class Over {
  constructor(root, camera) {
    this.box = document.createElement('div');
    this.box.className = 'h-over';
    this.box.setAttribute('aria-hidden', 'true');
    root.prepend(this.box);
    this.cam = camera;
    this.from = new Map();
    this.pool = [];
    this.raised = new Set(); // names standing above another one just now
    this.root = root;
    this.shut = null; // where the words of the task stand: no goal is written across them
    this.look = 0;
    this.sizes = new Map(); // name -> [half its width, its height], once it has been seen
    this.side = new Map(); // name -> up (-1) or down (1), while it has had to move
  }
  add(name, f) {
    f ? this.from.set(name, f) : this.from.delete(name);
  }
  /** Moves a goal up or down, no farther than it must, until it stands neither in the words of the task, the small map, the next turning or a button,
   *  nor, far off, in another goal */
  apart(o, put) {
    const words = own(o.words) || '',
      [half, tall] = this.sizes.get(words) ?? [max(34, min(115, words.length * 4.3)), words ? 62 : 42],
      gap = 6,
      least = half,
      most = max(half, size.w - half), // never beyond the edge
      X = max(least, min(most, o.sx)),
      was = this.side.get(words) || 0,
      inward = X > size.w / 2 ? -1 : 1;
    let best = null,
      cost = 1e9;
    // where it belongs, and, where buttons fill the whole edge, further in
    for (let k = 0; k < 6 && !best; k++) {
      const sx = X + inward * k * 34;
      if (sx < least || sx > most) break;
      const L = this.shut.filter((t) => sx > t.left - half && sx < t.right + half);
      if (o.edge || o.d > 60)
        for (const q of put) if (abs(q.sx - sx) < q.half + half) L.push({ top: q.sy - q.tall + 8, bottom: q.sy - 8 });
      const free = (y) => L.every((t) => y - tall >= t.bottom || y <= t.top);
      if (free(o.sy)) best = [sx, o.sy];
      else
        for (const t of L)
          for (const y of [t.bottom + tall + gap, t.top - gap]) {
            // on the side where it stood in the last picture, or it would jump to and fro between the two
            const far = abs(y - o.sy) + (was && Math.sign(y - o.sy) !== was ? 40 : 0);
            if (y - tall > 4 && y < size.h - 4 && far < cost && free(y)) ((cost = far), (best = [sx, y]));
          }
    }
    const [sx, y] = best ?? [X, o.sy];
    if (y !== o.sy) this.side.set(words, Math.sign(y - o.sy));
    else if (was) this.side.delete(words);
    ((o.tall = tall), (o.half = half), (o.sx = sx), (o.sy = y));
    put.push(o);
  }
  draw(me) {
    let n = 0;
    const put = [];
    const c = this.cam;
    if (c?.matrixWorldInverse) {
      const v = c.matrixWorldInverse.elements,
        p = c.projectionMatrix.elements,
        W = size.w,
        H = size.h,
        L = [];
      for (const [name, f] of this.from)
        try {
          for (const o of f(me) || []) L.push(o);
        } catch (e) {
          this.from.delete(name);
          console.error('over', name, e.stack || e);
        }
      // on the way down from the sky a goal would run across the whole picture and its words: it waits until one stands
      const air = falling();
      for (const o of L) {
        o.ok = false;
        if (air && o.kind === 'go') continue;
        const x = o.x ?? o.E - O.x,
          z = o.z ?? -o.N - O.z,
          y = o.y ?? land.at(x, z) + (o.h ?? 2.2),
          X = v[0] * x + v[4] * y + v[8] * z + v[12],
          Y = v[1] * x + v[5] * y + v[9] * z + v[13],
          Z = v[2] * x + v[6] * y + v[10] * z + v[14];
        o.edge = false;
        o.arrow = 0;
        o.d = hypot(X, Y, Z);
        if (o.d > (o.far ?? (o.kind === 'go' ? 1e9 : o.kind === 'say' ? 26 : 60))) continue;
        let u = (p[0] * X) / max(0.01, abs(Z)),
          w = (p[5] * Y) / max(0.01, abs(Z));
        const behind = Z > -0.1;
        if (o.kind !== 'go') {
          if (behind || abs(u) > 1.05 || abs(w) > 1.05) continue;
        } else {
          // behind or beside: at the edge, on the side one has to turn to, an arrow instead of the dot, and the lower the further behind
          if (behind) ((u = u < 0 ? -2 : 2), (w = 0));
          const k = max(abs(u) / 0.92, abs(w) / 0.72);
          if (k > 1) {
            ((u /= k), (w /= k), (o.edge = true));
            // which way: 0 up, a quarter to the right, a half behind one
            const turn = behind ? atan2(X, -Z) : abs(u) > abs(w) ? (u < 0 ? -PI : PI) / 2 : atan2(u, w);
            o.arrow = round((turn * 12) / PI) * 15;
            if (behind) w = -0.24 * min(1, max(0, (abs(turn) - PI / 2) / (PI / 2)));
          }
        }
        o.sx = (u * 0.5 + 0.5) * W;
        o.sy = (0.5 - w * 0.5) * H;
        o.ok = true;
      }
      // a look at the page costs, and the words seldom change
      if (this.wide !== size.n) ((this.wide = size.n), (this.look = 0)); // a phone was turned: everything stands elsewhere
      if (this.look-- <= 0 && L.some((o) => o.ok && o.kind === 'go')) {
        this.shut = [...this.root.querySelectorAll(THERE)]
          .filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width && r.height);
        this.look = 20;
      }
      const names = []; // where a name stands already in this picture: [x, y, half its width]
      // the nearest in front
      for (const o of L.filter((q) => q.ok).sort((a, b) => a.d - b.d)) {
        if (n >= MOST) break;
        if (o.kind === 'go') this.apart(o, put);
        const e = (this.pool[n] ||= this.make()),
          words = typeof o.words === 'string' ? o.words : own(o.words),
          note = o.note ?? (o.kind === 'go' && o.d > 15 ? metres(o.d) : '');
        if (e.words !== words) ((e.b.textContent = e.words = words), (e.lang = tongueOf(words)));
        if (e.note !== note) e.i.textContent = e.note = note;
        const cls = `${o.kind || 'name'}${o.edge ? ' edge' : ''}${o.you ? ' you' : ''} on`;
        if (e.cls !== cls) e.className = e.cls = cls;
        if (o.edge && e.arrow !== o.arrow) e.style.setProperty('--turn', (e.arrow = o.arrow) + 'deg');
        // a goal at the edge keeps its name inside the picture; it is measured only when its words are new
        if (o.kind === 'go') {
          if (e.sized !== words + note.length)
            ((e.sized = words + note.length), (e.half = e.offsetWidth / 2 + 6), this.sizes.set(words, [e.half, e.offsetHeight]));
          o.sx = max(e.half, min(size.w - e.half, o.sx));
        }
        const big = o.kind === 'go' ? 1 : min(1, max(0.72, 9 / max(o.d, 1)));
        // several of us in a row: the name of whoever is further off stands above that of the nearer one
        if (o.kind?.startsWith('name')) o.sy = this.above(o.sx, o.sy, words, big, names);
        // written only when it has moved
        const X = round(o.sx),
          Y = round(o.sy),
          Z = round(big * 100);
        if (e.X !== X || e.Y !== Y || e.Z !== Z) {
          e.style.transform = `translate(${X}px,${Y}px) translate(-50%,-100%) scale(${Z / 100})`;
          ((e.X = X), (e.Y = Y), (e.Z = Z));
        }
        n++;
      }
    }
    for (let i = n; i < this.pool.length; i++) if (this.pool[i].cls) this.pool[i].className = this.pool[i].cls = '';
  }
  // -> how high a name can stand without lying on another one. Once raised it stays so a little longer, or it would hop to and fro
  above(x, y, words, big, names) {
    const half = words.length * 4 * big,
      high = 17 * big,
      kept = this.raised.has(words) ? 8 : 0,
      y0 = y;
    for (let k = 0; k < names.length; k++) {
      const [x1, y1, half1] = names[k];
      if (abs(x - x1) < half + half1 + kept && abs(y - y1) < high) ((y = y1 - high - 1), (k = -1));
    }
    if (y === y0) this.raised.delete(words);
    else this.raised.add(words);
    names.push([x, y, half]);
    return y;
  }
  make() {
    const e = document.createElement('div');
    e.b = document.createElement('b');
    e.i = document.createElement('small');
    e.append(e.b, e.i);
    e.style.zIndex = MOST - this.pool.length; // the nearest in front
    this.box.append(e);
    return e;
  }
}
