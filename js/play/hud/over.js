// Small words that stand in the world: the name of somebody, what they say, where to go. Anyone may add to them:
//   over.add(name, (me) => [{ x, y, z (scene metres) or E, N, h (metres above the ground), words, note, kind, far }])
// kind: 'say' (a speech bubble), 'name', 'go' (stays at the edge of the picture when it is out of sight). far: metres up to which it is shown
import { O } from '../../land/frame.js';
import { land } from '../../land/index.js';
import { own, tongueOf, metres } from './say.js';
const { hypot, max, min, abs, round } = Math,
  MOST = 14;
export class Over {
  constructor(root, camera) {
    this.box = document.createElement('div');
    this.box.className = 'h-over';
    this.box.setAttribute('aria-hidden', 'true');
    root.prepend(this.box);
    this.cam = camera;
    this.from = new Map();
    this.pool = [];
    this.root = root;
    this.shut = null; // where the words of the task stand: no goal is written across them
    this.look = 0;
  }
  add(name, f) {
    f ? this.from.set(name, f) : this.from.delete(name);
  }
  // moves a goal down until it stands neither in the words of the task, the small map or the next turning, nor in another goal
  apart(o, put) {
    const tall = own(o.words) ? 62 : 42; // with a name over the metres
    // half as wide as its name, and never beyond the edge
    const half = max(34, min(115, (own(o.words) || '').length * 4.3)),
      sx = max(half, min(innerWidth - half, o.sx));
    for (const t of this.shut)
      if (sx > t.left - half && sx < t.right + half && o.sy > t.top && o.sy - tall < t.bottom) o.sy = t.bottom + tall + 4;
    for (let k = 0; k < 6; k++) {
      const q = put.find((q) => abs(q.sx - o.sx) < 46 && o.sy - q.sy < tall - 8 && q.sy - o.sy < (q.tall ?? 42) - 8);
      if (!q) break;
      o.sy = q.sy + tall - 6;
    }
    o.tall = tall;
    put.push(o);
  }
  draw(me) {
    let n = 0;
    // a look at the page costs, and the words seldom change
    if (this.look-- <= 0) {
      this.shut = [...this.root.querySelectorAll('.h-task, .h-mini, .h-turn.on')]
        .filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
        .map((e) => e.getBoundingClientRect())
        .sort((a, b) => a.top - b.top);
      this.look = 20;
    }
    const put = [];
    const c = this.cam;
    if (c?.matrixWorldInverse) {
      const v = c.matrixWorldInverse.elements,
        p = c.projectionMatrix.elements,
        W = innerWidth,
        H = innerHeight,
        L = [];
      for (const [name, f] of this.from)
        try {
          for (const o of f(me) || []) L.push(o);
        } catch (e) {
          this.from.delete(name);
          console.error('over', name, e.stack || e);
        }
      for (const o of L) {
        const x = o.x ?? o.E - O.x,
          z = o.z ?? -o.N - O.z,
          y = o.y ?? land.at(x, z) + (o.h ?? 2.2),
          X = v[0] * x + v[4] * y + v[8] * z + v[12],
          Y = v[1] * x + v[5] * y + v[9] * z + v[13],
          Z = v[2] * x + v[6] * y + v[10] * z + v[14];
        o.ok = o.edge = false;
        o.d = hypot(X, Y, Z);
        if (o.d > (o.far ?? (o.kind === 'go' ? 1e9 : o.kind === 'say' ? 26 : 60))) continue;
        let u = (p[0] * X) / max(0.01, abs(Z)),
          w = (p[5] * Y) / max(0.01, abs(Z));
        const behind = Z > -0.1;
        if (o.kind !== 'go') {
          if (behind || abs(u) > 1.05 || abs(w) > 1.05) continue;
        } else {
          // behind or beside: at the edge, on the side one has to turn to
          if (behind) ((u = u < 0 ? -2 : 2), (w = 0));
          const k = max(abs(u) / 0.92, abs(w) / 0.72);
          if (k > 1) ((u /= k), (w /= k), (o.edge = true));
        }
        o.sx = (u * 0.5 + 0.5) * W;
        o.sy = (0.5 - w * 0.5) * H;
        o.ok = true;
      }
      // the nearest in front
      for (const o of L.filter((q) => q.ok).sort((a, b) => a.d - b.d)) {
        if (n >= MOST) break;
        if (o.kind === 'go' && (o.edge || o.d > 60)) this.apart(o, put);
        const e = (this.pool[n] ||= this.make()),
          words = typeof o.words === 'string' ? o.words : own(o.words),
          note = o.note ?? (o.kind === 'go' && o.d > 15 ? metres(o.d) : '');
        if (e.words !== words) ((e.b.textContent = e.words = words), (e.lang = tongueOf(words)));
        if (e.note !== note) e.i.textContent = e.note = note;
        const cls = `${o.kind || 'name'}${o.edge ? ' edge' : ''}${o.you ? ' you' : ''} on`;
        if (e.cls !== cls) e.className = e.cls = cls;
        // a goal at the edge keeps its name inside the picture; it is measured only when its words are new
        if (o.kind === 'go') {
          if (e.sized !== words + note.length) ((e.sized = words + note.length), (e.half = e.offsetWidth / 2 + 6));
          o.sx = max(e.half, min(innerWidth - e.half, o.sx));
        }
        const size = o.kind === 'go' ? 1 : min(1, max(0.72, 9 / max(o.d, 1)));
        e.style.transform = `translate(${round(o.sx)}px,${round(o.sy)}px) translate(-50%,-100%) scale(${size.toFixed(2)})`;
        e.style.zIndex = MOST - n;
        n++;
      }
    }
    for (let i = n; i < this.pool.length; i++) if (this.pool[i].cls) this.pool[i].className = this.pool[i].cls = '';
  }
  make() {
    const e = document.createElement('div');
    e.b = document.createElement('b');
    e.i = document.createElement('small');
    e.append(e.b, e.i);
    this.box.append(e);
    return e;
  }
}
