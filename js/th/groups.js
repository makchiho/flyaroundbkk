// Things that stand far from each other but were drawn as one part of a place: beside one of them all the others would be at their finest too, and all would
// be drawn as soon as one is in view. Here neighbours become a part of their own.
//   groups(P, name, o, f)   o, f: as for P.part(), and o.within: metres round the first of a group in which others belong to it
// f draws with nothing but g.at(x, y, z, turn, size, (g) => ...) at its outermost level. It runs once for every group and draws only what is in that; so
// whatever it takes from chance has to depend on the thing itself, not on the order.
export function groups(P, name, { within, ...o }, f) {
  // first only where things stand
  const spots = [],
    note = { at: (x, y, z) => (spots.push([x, z]), note) };
  const q = f(note);
  if (q?.next) while (!q.next().done);
  const C = [];
  for (const [x, z] of spots) if (!C.some((c) => Math.hypot(c[0] - x, c[1] - z) <= within)) C.push([x, z]);
  const nearest = (x, z) => {
    let k = 0;
    for (let i = 1; i < C.length; i++)
      if ((C[i][0] - x) ** 2 + (C[i][1] - z) ** 2 < (C[k][0] - x) ** 2 + (C[k][1] - z) ** 2) k = i;
    return k;
  };
  C.forEach((_, i) =>
    P.part(C.length > 1 ? `${name} ${i}` : name, o, (g) => {
      const { at } = g; // of the class: ours lies over it while nothing is being drawn
      const mine = (x, y, z, turn, size, draw) => {
        if (nearest(x, z) !== i) return g;
        g.at = at;
        at.call(g, x, y, z, turn, size, draw);
        g.at = mine;
        return g;
      };
      g.at = mine;
      return f(g);
    }),
  );
}
