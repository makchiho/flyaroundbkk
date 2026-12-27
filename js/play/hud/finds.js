// Things to find at the famous places. Each place that stands (js/th/index.js) says where they are and has a line about each; they show as
// small marks on the maps when one is near, are told when one stands there, and are kept in the passport.
// A find is known by 'place/point', the ids of js/th/PLACE/index.js: missions use the same two ids.
import { toCountry } from '../../land/frame.js';
const { hypot, abs, min, max } = Math,
  NEAR = 260, // metres up to which they are on the map
  STAY = 0.7; // seconds one has to be there: not in passing
export class Finds {
  /** o: standing (Map id -> place), kept (finds: { id: [day, English, Thai] }), today(), found(find, new), more(): while one stays there */
  constructor(o) {
    Object.assign(this, o);
    this.list = [];
    this.at = null; // the find one stands at
    this.due = this.stay = 0;
  }
  /** What is there now, in country metres */
  gather(me) {
    this.list = [];
    for (const [id, place] of this.standing)
      for (const p of place.rows?.points || []) {
        if (!p.id || !p.name) continue;
        const [E, N] = toCountry(...place.toScene(p.x, p.z)),
          d = hypot(E - me.E, N - me.N);
        if (d < NEAR) this.list.push({ id: `${id}/${p.id}`, E, N, y: place.y0 + (p.y || 0), r: max(2, p.r || 3), kind: p.kind, name: { en: p.name, th: p.local }, about: p.about }); // prettier-ignore
      }
  }
  tick(me, dt) {
    if ((this.due -= dt) <= 0) (this.gather(me), (this.due = 0.8));
    // the nearest whose ring one is in, on the same floor, and not driving past
    let best = null,
      d = 1;
    if (me.speed < 4)
      for (const f of this.list) {
        const l = hypot(f.E - me.E, f.N - me.N) / f.r;
        if (l < d && abs(f.y - me.y) < 4) ((d = l), (best = f));
      }
    if (best?.id !== this.at?.id) ((this.at = best), (this.stay = 0));
    if (best && this.stay < 0) this.more?.();
    if (!best || this.stay < 0 || (this.stay += dt) < STAY) return;
    this.stay = -1; // told; again only after one has left
    const fresh = !this.kept.finds[best.id];
    if (fresh) this.kept.finds[best.id] = [this.today(), best.name.en, best.name.th || ''];
    this.found(best, fresh);
  }
  marks() {
    return this.list.map((f) => ({ E: f.E, N: f.N, kind: this.kept.finds[f.id] ? 'place' : 'find', label: f.name }));
  }
}
/** A long text in pieces of two or three short lines, to be said one after another: whole sentences, or in Thai whole phrases */
export function pieces(s, most = 100) {
  const thai = /[\u0e00-\u0e7f]/.test(s),
    cut = (q, by) => {
      const out = [];
      for (const w of q.split(by)) {
        const last = out.at(-1);
        // a name alone takes the first sentence along
        if (last && last.length + w.length < (out.length < 2 && last.length < 40 ? most * 1.25 : most))
          out[out.length - 1] = `${last} ${w}`;
        else out.push(w);
      }
      return out;
    };
  if (s.length <= most) return s ? [s] : [];
  if (thai) return cut(s, /\s+/);
  // a sentence that is too long by itself is cut at a comma, and only then between words
  return cut(s, /(?<=[.!?]["”’]?)\s+(?=[A-Z0-9“"฿])/).flatMap((q) =>
    q.length <= most * 1.25 ? [q] : cut(q, /(?<=[,;:])\s+/).flatMap((r) => (r.length <= most * 1.25 ? [r] : cut(r, /\s+/))),
  );
}
/** How long a line stays to be read */
export const reading = (s) => min(14, max(5, 2 + s.length * 0.055));
