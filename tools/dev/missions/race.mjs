import { play } from '../../../tools/test/robot.mjs';
import { mission } from '../../../js/play/missions/book.js';
for (const id of process.argv.slice(2)) {
  let last = -1;
  const r = play(mission[id], {
    each(run, W) {
      const s = run.step_;
      if (s?.do !== 'race' || !run.m.M) return;
      const k = Math.floor(run.t / 8);
      if (k !== last) {
        last = k;
        console.log(
          id,
          run.t.toFixed(0),
          'mine',
          run.m.mine | 0,
          'rival',
          run.m.M.s | 0,
          'v',
          run.m.M.v.toFixed(1),
          'long',
          run.m.M.path.long | 0,
          'me',
          W.me.E | 0,
          W.me.N | 0,
          W.me.ride?.name,
        );
      }
    },
  });
  console.log(id, 'won', r.run.vars.won);
}
