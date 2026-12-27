// The stage of the hall and the wall behind it, in metres of the place: for what is built (index.js), for those who dance there (dance.js), and for
// the test that they come out on the boards and not into the wall (tools/test/khantoke.mjs)
export const STAGE = { x: 9.3, x0: 6, x1: 13.1, z: 4.7, y: 0.8 };
// a way out at either side: the middle of the wall, how far its two openings lie from the middle of the stage, and how wide they are
export const WAY = { x: STAGE.x1 + 0.1, at: 3.25, wide: 1.25 };
