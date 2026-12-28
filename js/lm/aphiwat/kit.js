// What the station is modelled with; its programs are in mat.js. No three.js here: the shapes are made in the yard (shapes.js).
import { Mk as Kit, rgb } from '../oldtown/mk.js';
export { rgb };
export const M = {
  concrete: 0, // panel.x: metres between joints, 0 none
  roof: 1, // standing seams: panel.x their pitch (u runs across them), panel.y length of a sheet
  glass: 2, // curtain wall; panel: width of a pane, height of a storey; second colour: light inside
  strip: 3, // glazing between the shells: panel.x width of a pane
  paving: 4, // panel: size of the slabs
  track: 5, // u: metres from the middle of the track, v along it; panel.x: 1 where the ballast has ragged edges
  platform: 6, // u across, panel.x: its width
  paint: 7, // white steel and aluminium; panel: size of the sheets, 0 none
  lamp: 8, // panel.x: strength by day, panel.y: strength by night
  sheet: 9, // corrugated iron; panel.x: metres between frames; second colour: rust
  room: 10, // opening with a lit hall behind; panel: width of a bay, height
  green: 11,
  dial: 12, // clock, u and v from -1 to 1
  board: 13, // departures
  body: 14, // side of a train: u along it from its middle, v above the rail; panel.x: half its length, panel.y: 1 for an end wall
  text: 15, // lettering from the sheet below
  rail: 16,
  dark: 17,
  ribbed: 18, // containers and wagon sides: panel.x pitch of the ribs
  gravel: 19,
  slab: 20, // bare viaduct: u along, v from its middle; panel.x: half its width. Rows of low blocks wait for rails
  top: 21, // roof of a vehicle, u along it: clean on trains, sooty and rusty on old coaches and goods wagons
  rake: 22, // a row of wagons far off: u along it, v 0 at the side's foot and 1 at its top; panel.x: length of one; second colour: seeds
  grid: 23, // large slabs with grass between them; panel: their pitch
  step: 24, // moving stairs: u metres across, v up the slope; panel.x: 1 they go up, -1 down
}; // prettier-ignore
// The kit of the old town with one thing more: `dim`, how much of the sky a surface sees. What lies below 1 is lit by lamps, day and night.
export class Mk extends Kit {
  dim = 1;
  shade(d) {
    this.dim = d;
    return this;
  }
  v(...a) {
    const i = super.v(...a);
    this.d[i * 4 + 3] = this.dim * 255;
    return i;
  }
}
/** where each sign stands on the sheet of letters: name -> [u0, v0, u1, v1, width / height]. Measured in the page, lettering() in mat.js */
export const names = {};
export const box = (k) => names[k];
