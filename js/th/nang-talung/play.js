// When the shadow theatre plays and who is on its cloth: for the figures (index.js) and for what one hears (js/sound/shadow.js). Knows nothing else.
export const SHOW = [19, 23], // hours
  LOOP = 120, // seconds: the tree, the hermit, the clowns, the giant, the rider on the cloud, the clowns again, the tree
  TURN = 3.4, // so long one clown speaks, then the other; the first turn begins at FIRST
  FIRST = 32;
/** 0 the clown on the left, 1 the one on the right, at t seconds of the loop */
export const speaks = (t) => ((Math.floor((t - FIRST) / TURN) % 2) + 2) % 2;
