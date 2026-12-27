// How the painted sheet of shop signs is divided: known to the painter (shopart.js) and to every shader that reads from it. In parts of the sheet:
// 6 x 24 wide signs, nine for each of the sixteen kinds of shop, and below them a row of 16 upright ones.
export const NINE = 9,
  ACROSS = 6,
  DOWN = 30, // rows if all of it were wide signs
  WIDTH = 2048 / ACROSS,
  LOW = 0.8, // where the upright ones begin
  WIDES = 16 * NINE;
