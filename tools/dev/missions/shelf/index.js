// The lost things on a shelf, six in a row, for tools/sketch.mjs and the viewer of places: see js/play/missions/models.js
import { MODELS, tag } from '../../../../js/play/missions/models.js';
export const place = { id: 'shelf', lon: 100.5, lat: 13.7, r: 20 };
export function build(P) {
  Object.entries(MODELS).forEach(([id, m], i) =>
    P.part(id, { near: 900, close: 900 }, (g) => {
      const k = 1.5 / m.r;
      g.push()
        .move((i % 6) * 4 - 10, 0, ((i / 6) | 0) * -7)
        .size(k);
      m.draw(g, (h, l, w, t, o) => P.sign(h, l, w, t, o));
      if (m.item)
        (g
          .push()
          .move(m.r * 0.5, 0, m.r * 0.65)
          .size(m.r * 0.7),
          tag(g, (h, l, w, t, o) => P.sign(h, l, w, t, o), i + 1, 'x'),
          g.pop());
      g.pop();
    }),
  );
}
