// Things that only one place knows (the masks of Dan Sai) are not made at the start for everybody, but when that place stands. A shape is
// made in a job of its own between the frames, and all of them join the buffer of things.js in one go.
//   await bring({ 'ghost 0': () => shape })     shape: { pos, nrm, col, index } as in shapes.js; done when they can be held. Call it as
//   often as you like: each name is made once.
import { later } from '../../hooks.js';

/** made, but not in the buffer yet: [[[name, shape], ...], done] */
export const fresh = [];
const had = new Map();
export function bring(shapes) {
  const news = Object.keys(shapes).filter((k) => !had.has(k));
  if (news.length) {
    const made = [];
    const all = new Promise((done, failed) => {
      for (const k of news)
        later(() => {
          try {
            made.push([k, shapes[k]()]);
          } catch (e) {
            return failed(e);
          }
          if (made.length === news.length) fresh.push([made, done]);
        });
    });
    for (const k of news) had.set(k, all);
  }
  return Promise.all(Object.keys(shapes).map((k) => had.get(k)));
}
