// Corners, triangles and milliseconds of a body for each way to wear hair: node tools/dev/people/make-cost.mjs
import { make } from '../../../js/play/hero/build.js';
import { STYLES } from '../../../js/play/hero/hair.js';
for (const d of [0.35, 0.15])
  for (const kind of ['none', ...Object.keys(STYLES)]) {
    const t = performance.now(),
      A = make(
        {
          sex: ['long', 'bob', 'bun', 'tail'].includes(kind) ? 'f' : 'm',
          hair: { kind },
          feet: { kind: 'sandals' },
          top: {},
          legs: {},
        },
        d,
      );
    console.log(
      d,
      kind,
      'verts',
      A.pos.length / 3,
      'tris',
      A.index.length / 3,
      A.groups.map((g) => g.kind + ':' + g.count / 3).join(' '),
      'soft',
      A.soft.length,
      (performance.now() - t).toFixed(0) + ' ms',
    );
  }
