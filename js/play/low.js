// Something low in a place made by hand: the mouth of a kiln, a tide pool, a head among roots before which one keeps one's own head down.
//   low(P, [[x, z, r, floor, { en, th }], ...])     metres of the place, r from where it is offered (1.5), floor over the zero of the place (0),
//                                                   the words if "Kneel down" does not say it
// Called in build(). There the key, and the button on a phone, offer to kneel down; C or the left stick pressed do it everywhere.
export const low = (P, rows) =>
  P.here(async (Q) => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    const [{ play }, { toCountry }] = await Promise.all([import('./index.js'), import('../land/frame.js')]);
    if (Q.state === 'gone') return;
    rows.forEach(([x, z, r = 1.5, floor = 0, words], i) => {
      const [E, N] = toCountry(...Q.toScene(x, z));
      play.low(Q.id + ' ' + i, { E, N, r, y: Q.y0 + floor, of: Q, ...words });
    });
  });
