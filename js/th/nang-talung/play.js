// When the shadow theatre plays and who is on its cloth: for the figures (index.js) and for what one hears (js/sound/shadow.js). Knows nothing else.
export const SHOW = [19, 23], // hours
  LOOP = 120, // seconds: the tree, the hermit, the clowns, the giant, the rider on the cloud, the clowns again, the tree
  TURN = 3.4, // so long one clown speaks, then the other; the first turn begins at FIRST
  FIRST = 32;
/** 0 the clown on the left, 1 the one on the right, at t seconds of the loop */
export const speaks = (t) => ((Math.floor((t - FIRST) / TURN) % 2) + 2) % 2;
// the cloth in the metres of the place: where it hangs, its lower edge and its size
export const CLOTH = { z: -10.4, foot: 2.35, wide: 4.7, high: 2.05 };
// A story may borrow the theatre (js/play/missions/world.js, the shots called 'screen'): on: a scene is played here, the company keeps quiet; act: what is on
// the cloth instead of the evening's piece: 'pilot' somebody rides a cloud, 'blur' the air grows thick, 'land' they come down on a roof, 'counter' the clerk
// whose roof it is, 'low' the same two and nobody loud, 'fog' nothing but the roof in it, 'dark' the lamp is out
export const told = { on: false, act: null };
