// One place while it stands: everything build(P) asks for goes through here. build() runs in the worker (smith.js), which writes down what the
// page needs (lamps, trees, people, rows of copies: paper.js) and works out the models: all parts at their simplest at once, in one mesh for the
// distance, and each part again in full as the eye comes near, given back when it leaves. Only where build() hands over functions (ticks, moving
// things, skins with uniforms) it runs a second time here, in small steps, for nothing but those: see page().
import * as THREE from 'three';
import * as E from '../../engine.js';
import { from, given, later, places as jobsOf } from '../../hooks.js';
import { land } from '../../land/index.js';
import * as height from '../../land/height.js';
import { spare, stat as asked } from '../../land/stream.js';
import * as solid from '../../play/solid.js';
import { addLamps, dropLamps } from '../../lights.js';
import { plant, uproot } from '../../trees.js';
import { slotOf } from '../../species.js';
import { Luck } from '../../tree/maths.js';
import * as people from '../../mod/people.js';
import { toScene } from '../../land/frame.js';
import { site } from '../site.js';
import { lift } from '../pads.js';
import { dayOf } from '../../sky/almanac.js';
import { ATTR } from './mesh.js';
import { CHUNKS, COPY, LIST, materials } from './shade.js';
import { basinAt } from '../../sky/mist.js';
import { dampAt } from '../../sky/damp.js';
import { Pool, Sheet, several, single } from './pool.js';
import { shine } from '../lamplight.js';
import { Lettering } from './lettering.js';
import * as forge from './forge.js';
import * as grounds from './grounds.js';
import { NOTED, alive, gridded } from './paper.js';
import { chairs } from './chairs.js';
import { level as shaped } from '../pads.js';
const RAD = Math.PI / 180,
  { min, max, hypot, abs, floor, ceil, sin, cos } = Math;
const FINEST = 12; // metres: on phones no finest model is shown to an eye further away
const isGen = (o) => o && typeof o.next === 'function';
/** buffers for the graphics card from what Shape.arrays() or the smith gives */
export function geometry(A, box) {
  const q = new THREE.BufferGeometry();
  for (const k of Object.values(ATTR)) q.setAttribute(k, new THREE.BufferAttribute(...A[k]));
  q.setIndex(new THREE.BufferAttribute(A.index, 1));
  const c = new THREE.Vector3((box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2);
  q.boundingSphere = new THREE.Sphere(c, hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) / 2 + 0.5);
  q.boundingBox = new THREE.Box3(new THREE.Vector3(...box.slice(0, 3)), new THREE.Vector3(...box.slice(3)));
  return E.frugal(q);
}
// a row of copies() as the shader takes it
const copyOf = ([x, y, z, turn = 0, size = 1, colour, age = 0], i) => {
  const s = typeof size === 'number' ? [size, size, size] : size,
    k = colour === undefined ? [1, 1, 1] : [(colour >> 16) & 255, (colour >> 8) & 255, colour & 255].map((q) => q / 255);
  return [x, y, z, turn * RAD, ...s, ((i * 0.6180339) % 1) * 0.999, ...k, age];
};
const WORDS = 12; // numbers a copy
const TURN = 0.03, // radians the view may turn, and metres it may go, before see() looks again
  ROOM = 0.3,
  WIND = 0.4, // metres that cloth and leaves reach beyond their model
  pv = new THREE.Matrix4();
const gap = (b, x, y, z) => hypot(max(b[0] - x, 0, x - b[3]), max(b[1] - y, 0, y - b[4]), max(b[2] - z, 0, z - b[5]));
// The light of street lamps in a tree, 0 to 15: by the lamps that stand near its crown, and never as much as in a lit street. Only none or some:
// js/species.js has eight steps for it, and the faintest marks a kind of its own there
const lampOn = (lamps, x, z, h) => {
  let f = 0;
  for (const l of lamps) {
    const d = max(0, hypot(l.x - x, l.z - z) - h * 0.25) / (5 + 9 * l.s); // the falloff of glow.js
    if (d < 1.6) f += ((1 - d / 1.6) ** 2 / (0.35 + d * d * 2.2)) * (0.5 + l.s);
  }
  return f > 0.3 ? 4 : 0;
};
// in which order the models are made: what is near first, and the finest only after the plain ones for some thirty metres round it. Not after
// all of them, or a face before one's eyes waits for every wall within 240 m
const rank = (d) => 30 + d * 3;
const ASKED = 5; // so many at once are with the smith, enough that it never stands idle
// may the finest model of a part be shown? Only when all it has set apart is there too: see inner()
const whole = (p) => !p.nooks || p.nooks.every((q) => q.state[1] === 2);
// boats at anchor
function rock(c, rest, eye, time) {
  rest.forEach((p, i) => {
    if (hypot(p[0] - eye.x, p[2] - eye.z) > c.rock) return;
    const t = time * 0.9 + i * 1.7;
    c.set(i, [p[0] + 0.12 * sin(t * 0.31), p[1] + 0.055 * sin(t) + 0.03 * sin(t * 1.9 + 1), p[2] + 0.12 * cos(t * 0.27), p[3] + 2.2 * sin(t * 0.37 + i), p[4], p[5]]); // prettier-ignore
  });
}
let count = 0;
// the way the stem of a palm bends in its model, degrees from +x towards +z: js/grow.js gives each kind its seed, js/tree/special.js draws this first
const bent = (kind) => new Luck(slotOf[kind] * 31 + 5).r() * 360;
// people take light from four sides (LAMPS in js/play/hero/shade.js): under a roof full of lamps a white shirt would outshine the image, so they get
// the less of it the stronger a lamp is; the bulbs of a market keep half
const indoors = (s) => max(0.3, 0.6 - 0.28 * s);
export class Place {
  /** rough: only what is seen from afar, on heights that may still change, and nothing to bump into; hidden: out of sight until reveal() */
  constructor(spec, { flat = false, rough = false, hidden = false } = {}) {
    this.spec = spec;
    this.id = 'th:' + spec.id + (rough ? '~' : ''); // its lamps and trees may stand beside those of the finished one for a moment
    this.rough = rough;
    this.hidden = hidden;
    this.site = site(spec);
    this.flat = flat; // a level lawn instead of the land, for the viewer
    this.small = E.Q.slim; // phones and tablets
    this.parts = [];
    this.asked = this.waits = 0; // models the smith is making, and those still to be asked for
    this.sets = [];
    this.movers = [];
    this.ticks = [];
    this.tag = this.id + '#' + ++count; // for the smith: the same place may come back before its last stay is cleared away
    this.waters = []; // [x0, z0, x1, z1, y, outline] of each still water
    this.damps = []; // pockets of damp air, see damp()
    this.rows = { lamps: [], trees: [], people: [], files: [], sounds: [], roofs: [], points: [] };
    this.extra = []; // solids by hand
    this.meshes = new Set();
    this.look = materials(this.spec.id);
    this.letters = new Lettering(this.small);
    this.live = 0; // calls with functions that build() has made here
    this.passed = false; // has it given all of them?
    this.level = null; // viewer: everything at this level whatever the distance
    this.eye = [0, 1e6, 0];
    this.pace = 0;
    this.clock = 0;
    this.state = 'new';
    this.tally = { far: 0, near: 0, close: 0, parts: 0 }; // triangles at levels 0, 1 and 2
    this.node = new THREE.Matrix4();
    this.seeing = { view: new Float64Array(16), cone: new THREE.Frustum() }; // see()
    this.pool = new Pool(
      this.look,
      this.node,
      (m, shade) => (shade ? this.caster(m) : this.mesh(m)),
      (...m) => this.gone(...m),
      this.small,
    );
    this.pool.see = (cam) => this.sheets && this.see(cam);
    this.settle();
  }
  // ---- where ----
  // height of the zero of the place: said by the place itself (over the sea, say), or else the untouched land at its origin
  zero() {
    if (this.flat) return 0;
    const said = this.spec.level;
    // pads count from the untouched land too: what they add at the origin does not lift the place
    this.lift ??= lift(this.spec);
    // the coarse land knows nothing of the pads and often lies some metres too high: what is rough stands on what is seen, not under it.
    // At the sea it is the water that counts
    const there = land.at(...this.at) - (this.rough ? 0 : this.lift);
    return said === undefined ? there : this.rough && said > 2 ? max(said, there) : said;
  }
  settle() {
    const [x, z] = toScene(this.site.E, this.site.N);
    this.at = [x, z];
    this.y0 = this.zero();
    this.node.makeRotationY(this.site.turn).setPosition(x, this.y0, z);
    this.look.u.uHome.value.copy(this.node).invert();
    jobsOf.set(this.id, [[this.site.E, this.site.N]]); // country metres, whatever the frame: on phones work far from the eye waits
  }
  toScene(x, z) {
    const { c, s } = this.site;
    return [this.at[0] + x * c + z * s, this.at[1] - x * s + z * c];
  }
  toLocal(X, Z) {
    const { c, s } = this.site,
      x = X - this.at[0],
      z = Z - this.at[1];
    return [x * c - z * s, x * s + z * c];
  }
  /** height of the ground there, pads included, over the zero of the place */
  ground = (x, z) => (this.flat ? 0 : land.at(...this.toScene(x, z)) - this.y0);
  // ---- what build() may ask for ----
  /** a piece of the place: f(g) draws it, once for each level. o: near, close: metres at which the finer models come; solid: false = nothing to bump into,
   *  only what P.paving() and P.path() lay still carries; 'floor' = all of it carries and nothing stops one;
   *  cast: false = throws no shadow (water, mist, what lies flat or stands far out), which saves a mesh. The same for copies and moves */
  part(name, o, f) {
    if (typeof o === 'function') [o, f] = [{}, o];
    const p = {
      name,
      k: this.parts.length,
      near: 240,
      close: 26,
      solid: true,
      reach: 5,
      ...o,
      f,
      s: 0,
      box: null,
      m: [null, null, null],
      state: [2, 0, 0],
    };
    this.parts.push(p);
    return p;
  }
  /** many of the same: model(g) at 0, 0, 0; rows [x, y, z, turn = 0, size = 1 or [x, y, z], colour, age]. o: near, close, far: metres, for a thing of size 1;
   *  solid: true = one stands on them and bumps into them; a number: only on so many of the first rows, those that never move; 'floor': it carries but stops
   *  nobody. Without it they are HOLLOW: tools/test/floors.mjs asks after every floor and wall that is;
   *  ground: the height at which the floodlights stand, for what is high up on a roof or a terrace; without it each shines as if they stood at its own foot;
   *  rock: they are boats at anchor and rock on the water for whoever is within so many metres */
  copies(name, o, model, rows) {
    if (typeof o === 'function') [rows, model, o] = [model, o, {}];
    const c = {
      name,
      near: 60,
      close: 0,
      far: 900,
      solid: false,
      ...o,
      model,
      rows: [...rows],
      lists: [],
      count: [0, 0, 0],
      at: null,
    };
    const rest = c.rock && [...rows]; // where they lie in still water
    // changes one of them while the place stands; all that changed is written once, at the next picture
    c.set = (i, row) => {
      if (c.rows) return void (c.rows[i] = row);
      if (i >= c.n) return console.error('place', this.spec.id, c.name, 'has no copy', i);
      this.enter(c, i, row);
      c.at = null;
    };
    this.sets.push(c);
    if (c.rock) this.tick((dt, eye, time) => rock(c, rest, eye, time));
    return c;
  }
  /** f(dt, eye, time) before every picture while the place stands; eye: { x, y, z } in metres of the place */
  tick(f) {
    this.ticks.push(f);
  }
  /** light of the low sun through a row of doorways: o: x, w, y, h of the opening, z0, z1 its ends, stops: [[z, top]] what stands in the way, r: metres round it */
  sunway(o) {
    const { c, s } = this.site,
      turn = Math.atan2(s, c);
    this.tick((dt, e) => {
      if (hypot(e.x - o.x, max(o.z0 - e.z, 0, e.z - o.z1)) < (o.r ?? 60))
        E.sunbeam(o, [this.at[0], this.y0, this.at[1]], turn, e);
    });
  }
  /** the sun and the moon of one day of the year for whoever is within r metres: morning and evening, each [month, day] */
  sundays(morning, evening, r) {
    const [a, b] = [morning, evening].map(([m, d]) => dayOf(2026, m, d)),
      f = (h) => (h < 3 ? b : Math.round(a + (b - a) * min(1, max(0, (h - 9) / 6)))); // from one to the other through the middle of the day
    this.date = f;
    this.tick((dt, e) => {
      const near = hypot(e.x, e.z) < r * (this.dated ? 1.2 : 1);
      if (near === !!this.dated) return;
      this.dated = near;
      E.dateHere(near ? f : null);
    });
  }
  /** something that moves by itself: move(o, t, dt) sets o.position and o.rotation (a THREE.Object3D). o: at: [x, y, z], far: metres at which it is left out */
  moves(name, o, model, move) {
    const m = { name, at: [0, 0, 0], far: 400, ...o, model, move, o: new THREE.Object3D(), mesh: null };
    m.o.position.set(...m.at);
    this.movers.push(m);
    return m;
  }
  /** a lamp: a pool of light round it after dark and a point to be seen from afar. strength 1: a street lamp */
  lamp(x, y, z, strength = 0.4, colour = 0xffc27a, o = {}) {
    this.rows.lamps.push({ x, y, z, s: strength, c: colour, spark: o.spark !== false });
  }
  /** all lamps of the place give only this much of their light, 0..1: for a stage before a dance by candlelight. May be said at every picture */
  dim(k) {
    this.look.u.uDim.value = k;
    const q = Math.round(k * 6) / 6; // what is not of our making follows in steps: its map is worked out anew each time
    if (!this.spots || q === (this.dimmed ?? 1)) return;
    this.dimmed = q;
    shine(this.id, this.spots.map((l) => ({ ...l, s: (0.5 + l.s) * q - 0.5 }))); // prettier-ignore
  }
  /** colour of the floodlights that g.lit() is lit with, their strength, and how high they reach in metres.
   *  halls: how strongly P.lamp() lights a hall by day, where the sky does not reach: 0 not at all, 3 a bright one.
   *  aloft: [height, strength], a second row of lamps on the roofs, a little cooler, for a tower that rises above them;
   *  under: how much of the light gets in under a roof, 0..1, for a porch with lamps of its own */
  flood(colour = 0xffb866, strength = 1, height = 14, halls = 0, { aloft = [0, 0], under = 0.08 } = {}) {
    this.look.u.uHall.value = halls;
    this.look.u.uAloft.value.set(...aloft, under);
    const c = new THREE.Color(colour);
    this.look.u.uFlood.value.set(c.r * strength, c.g * strength, c.b * strength, height);
  }
  /** lamp: how much of a street lamp shines into the crown from below, 0 to 15; without it as much as the lamps of the place give it (P.lamp).
   *  y: height over the zero of the place, for a tree on a ledge; else it stands on the land. More than a metre over the land it has no roots; roots: true for one on ground that the place has built. Kinds, as in js/species.js: in towns rain rain2 fig tamarind mango angsana shrub mast (only beside houses, schools, temples) flame shower trumpet frangipani bamboo coconut royal banana; in the country yang teak jungle1 jungle2 young pine casuarina mangrove banyan rubber oilpalm sugar. wide: 0 to 7, 4 is usual.
   *  lean: the direction a coconut palm leans to (as turn for people: 0 is towards +z, 90 towards +x), over the water of a bay as a rule; how far is the palm's own affair */
  tree(kind, x, z, height, { turn, lamp, wide = 4, y, lean, roots } = {}) {
    const n = this.rows.trees.length;
    if (lean !== undefined && kind === 'coconut') turn = lean + bent(kind) - 90;
    this.rows.trees.push([kind, x, z, height, turn ?? (n * 137.5) % 360, lamp, wide, y, roots]);
  }
  /** people who stand about; turn: all look that way (0 is towards +z, 90 towards +x). y: over the zero of the place, else on the ground.
   *  What else js/mod/people.js can do is handed on: snap: { share, hours } so many of them raise a phone then; hours: [16.5, 19] they are there only then, [20, 2] past midnight;
   *  hall: true inside every hall of a temple: they kneel in rows towards `turn`, where the image is, barefoot and decently dressed, no monk among them;
   *  who: a role of js/th/folk/cast.js most of them have, 'beach' for shorts and singlets on the sand */
  crowd(x, z, n, radius = 3, { y, turn, hours, ...how } = {}) {
    this.rows.people.push({ is: 'crowd', x, z, n, radius, y, turn, hours, how });
  }
  /** people sitting: rows of [x, y, z, turn], y is the height of the seat, not of the feet; snap and hours as for a crowd */
  seat(rows, { hours, ...how } = {}) {
    this.rows.people.push({ is: 'seat', rows, hours, how });
  }
  /** chairs for the visitor, rows as for seat(), a fifth number: how high the seat is over its floor (0.45). Name all of a table; when(): are they there now? See chairs.js */
  chairs(rows, when) {
    chairs(this, rows, when);
  }
  /** people walking to and fro along points [x, z] or [x, y, z]; hours and who as for a crowd */
  walk(points, { width = 2.5, perMetre = 0.15, hours, who } = {}) {
    this.rows.people.push({
      is: 'walk',
      points: points.map((p) => (p.length > 2 ? p : [p[0], undefined, p[1]])),
      width,
      perMetre,
      hours,
      who,
    });
  }
  /** n people one behind the other from a to b ([x, y, z] over the zero of the place) and back: monks on their way for alms. who: a role of
   *  js/th/folk/cast.js; hours: when they are there */
  file(a, b, n, { hours = [0, 24], ...o } = {}) {
    this.rows.files.push({ a, b, n, hours, o, on: false });
  }
  /** what the evenings of Yi Peng need to know (js/th/lanna/yipeng.js): lamps: [[x, y, z], ...] little oil lamps, over the zero of the place;
   *  rings: [[x, z, y], ...] where people stand round a paper lantern before they let it go; crowd: [[x, z, n, radius, y, turn], ...] guests of that evening,
   *  seats: rows as for seat(). y may be left out where they stand on the ground */
  festival(o) {
    this.rows.festival = o;
  }
  /** lettering: draws a board w metres wide, its lower middle at 0, 0, 0 of the frame in use, facing +z. lines: ['ข้าวซอย', 'KHAO SOI'].
   *  Only inside the model of a part, which the smith works out: see signs.js */
  sign(g) {
    return g;
  }
  /** a look of its own for some material of this place: glsl: functions, main: code just before the relief is lit (see shade.js for what is at
   *  hand there), after: code when all is lit, for what lies in the air before it, uniforms: { name: { value } } or a function that gives them. Call it first of all */
  skin(o) {
    this.look.skin(o);
  }
  /** something to hear: kind is one of the sounds the game knows ('bell', 'chant', 'market', 'water', 'drum', 'birds'...), r: metres it carries */
  sound(kind, x, y, z, { r = 40, gain = 1, every = 0, n } = {}) {
    this.rows.sounds.push({ kind, x, y, z, r, gain, every, n });
  }
  /** a roof the rain is heard on. Iron and tiles over a head are found by themselves (rain.js), a hall of another stuff may be said: its middle x, z, turn in degrees, w across and l along as for shed(), y of the eaves; of: 'tin' (a thin sheet, the
   *  loudest) or 'tile'. Nothing is drawn, and what is said here is not looked for again */
  roof(x, z, turn, w, l, y = 3, of = 'tin') {
    this.rows.roofs.push({ x, z, turn, w, l, y, of });
  }
  /** steam and smoke that rise from [x, y, z, strength 0..1, kind: 0 steam | 1 a grill | 2 incense], ...: say it once for all of them. A source that
   *  moves: js/th/market/smoke.js itself, inside P.here() */
  smoke(rows) {
    if (this.rough) return; // seen from afar
    import('../market/smoke.js')
      .then((m) => this.state !== 'gone' && m.smoke(this, rows))
      .catch((e) => console.error('smoke', this.id, e.message));
  }
  /** f(P) runs in the page and never in the worker: the place for an import() of something that needs the page, and for all that asks for document */
  here(f) {
    f(this);
  }
  /** something to find or to do: { id, name, local, x, y, z, r, about, kind: 'view' | 'shrine' | 'food' | 'door' ... } */
  point(o) {
    this.rows.points.push({ r: 3, kind: 'view', y: this.ground(o.x, o.z), ...o });
  }
  /** solids by hand: { boxes: [[x, z, turn, half length, half width, y0, y1]], walls: [[ax, az, bx, bz, y0, y1]], posts: [[x, z, r, y0, y1]], floors: [[[x, y, z], [], []]],
   *  lids: [[nine numbers]] a roof that only the camera minds } */
  bump(o) {
    this.extra.push(o);
  }
  /** says that still water lies there at height y, so that the world is seen in it: P.basin() does it by itself. The engine draws one such
   *  picture at a time, for the water nearest to the eye. On winter mornings low mist lies on it: plan [[x, z], ...] is its outline, if
   *  it does not fill the rectangle */
  still(
    x0,
    z0,
    x1,
    z1,
    y,
    plan = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
  ) {
    // prettier-ignore
    const w = [x0, z0, x1, z1, y, plan];
    if (!this.waters.some((q) => q.join() === w.join())) this.waters.push(w);
  }
  /** A pocket of damp air that shows the shafts of the sun: its middle, radius and half its height in metres. k: how thick, 1 = under a
   *  waterfall; day: as thick all day (incense), else it is a quarter of itself from half past ten. Four near the eye are drawn */
  damp(x, y, z, r, h, { k = 1, day = false } = {}) {
    const p = { x, y, z, r, h, k, day };
    if (!this.damps.some((q) => JSON.stringify(q) === JSON.stringify(p))) this.damps.push(p);
  }
  mirrors(on) {
    if (on && (this.rough || this.hidden)) return;
    this.damps.forEach((p, i) => {
      const [x, z] = this.toScene(p.x, p.z);
      dampAt(this.id + ':' + i, on && { ...p, x, z, y: p.y + this.y0 });
    });
    this.waters.forEach(([x0, z0, x1, z1, y, plan], i) => {
      const [x, z] = this.toScene((x0 + x1) / 2, (z0 + z1) / 2);
      E.mirrorAt('th:' + this.id + ':' + i, on && { x, z, r: hypot(x1 - x0, z1 - z0) / 2, y: y + this.y0 });
      basinAt(this.id + ':' + i, on && { plan: plan.map(([x, z]) => this.toScene(x, z)), y: y + this.y0 });
    });
  }
  // plants strewn about: see grounds.js, which also has paving, path, basin and steps for the models
  scatter = (plan, every, f, o) => grounds.scatter(this, plan, every, f, o);
  // ---- life ----
  later(f) {
    from(this.id, () =>
      later(() => {
        if (this.state !== 'gone') f();
      }),
    );
  }
  begin(build) {
    this.state = 'build';
    forge.fetch(this.spec); // while the heights are gathered
    const { pads = [], clear = [] } = this.spec,
      c = [...pads.flatMap((p) => { const { x = 0, z = 0, r = Math.hypot(p.w, p.d) / 2 } = p; return p.poly || [[x - r, z - r], [x + r, z + r]]; }), ...clear.flatMap((p) => p.poly || p), [0, 0]], // prettier-ignore
      x = c.map((p) => p[0]),
      z = c.map((p) => p[1]);
    this.forge(build, [min(...x) - 20, min(...z) - 20, max(...x) + 20, max(...z) + 20]);
  }
  // what the smith found written in build(): parts, copies, lamps, trees, people ...
  adopt(build, { parts, sets, notes, live, skins }) {
    for (const { name, ...o } of parts) this.part(name, o, null);
    for (const { name, rows, ...o } of sets) this.copies(name, o, null, rows);
    for (const [k, a] of notes) this[k](...a);
    // after the last of the functions the rest of build() is left out; a rough one needs only the skins
    const enough = this.rough ? skins : live;
    if (!enough) return void (this.passed = true);
    const o = build(this.page());
    const step = () => {
      const t = performance.now();
      let r;
      do r = isGen(o) ? o.next() : { done: true };
      while (!r.done && this.live < enough && !r.value?.then && performance.now() - t < 2.5);
      // who waits for this looks again now, not over and over in between
      if (this.onward) (this.later(this.onward), (this.onward = null));
      if (r.done || this.live >= enough) return void (this.passed = true);
      if (r.value?.then) r.value.then(() => this.later(step));
      else this.later(step);
    };
    this.later(step);
  }
  /** the P of a build() that runs here only for its functions: what the smith has told already is passed over */
  page() {
    const place = this,
      P = Object.create(this);
    let i = 0, j = 0; // prettier-ignore
    P.brief = true; // for what is dear to work out and only good for what has been told
    const known = (o, name) => {
      if (o?.name !== name)
        throw new Error(`${place.id}: build() is not the same in the page as in the worker, from "${name}" on`);
      return o;
    };
    P.part = (name) => known(place.parts[i++], name);
    // rows that build() adds to it later have been told too
    P.copies = (name) => Object.create(known(place.sets[j++], name), { rows: { value: [], writable: true } });
    P.tick = (f) => (place.live++, place.tick(f));
    P.moves = (...a) => {
      place.live++;
      const m = place.moves(...a);
      if (place.state === 'on' && !place.rough) place.mover(m, place.movers.length - 1);
      return m;
    };
    for (const k of NOTED)
      P[k] = (...a) => {
        if (!alive(k, a)) return;
        place.live++;
        place[k](...a);
      };
    P.still = () => {};
    // what build() writes onto P stays on the place, where others look for it (P.rides: js/th/transit/hoist.js)
    const Q = new Proxy(P, { set: (t, k, v) => ((t[k] = place[k] = v), true) }); // prettier-ignore
    P.scatter = (plan, every, f, o) => grounds.scatter(Q, plan, every, f, o);
    P.here = (f) => void (this.rough || f(Q));
    return Q;
  }
  // hands the place to the smith, with the heights of the land over a rectangle [x0, z0, x1, z1]
  forge(build, [x0, z0, x1, z1], again = 0) {
    const ask = async (grid) => {
      try {
        // it wanted to know the land further out than it was told: once more with all of that
        const beyond = ({ asked: q }) =>
          grid && q && again < 2 && (q[0] < x0 - 2 || q[1] < z0 - 2 || q[2] > x1 + 2 || q[3] > z1 + 2)
            ? (this.forge(build, [min(x0, q[0] - 4), min(z0, q[1] - 4), max(x1, q[2] + 4), max(z1, q[3] + 4)], again + 1), true)
            : false;
        const told = await forge.open(this.tag, this.spec, build, { grid, small: this.small, flat: this.flat });
        if (this.state === 'gone' || beyond(told)) return;
        const making = forge.order(this.tag, 'far');
        if (!this.told) this.later(() => this.adopt(build, told));
        this.told = { live: told.live }; // the rest of it has gone into parts, sets and rows
        const o = await making;
        if (!o || this.state === 'gone' || beyond(o)) return;
        // a skin changes every material: nothing is shown before it is there
        const show = () => (this.passed || this.live >= told.skins ? this.stand(o) : (this.onward = show));
        this.later(show);
      } catch (e) {
        console.error('place', this.spec.id, e.stack || e);
      }
    };
    if (this.flat) return void ask(null);
    const step = max(1, (x1 - x0) / 400, (z1 - z0) / 400), n = ceil((x1 - x0) / step) + 2, m = ceil((z1 - z0) / step) + 2, h = new Float32Array(n * m); // prettier-ignore
    let j = 0;
    // `whole` in place.js: a long place with narrow valleys. The land that is drawn is fine only round the eye, so it asks for the true heights
    const whole = this.spec.whole && !this.rough;
    let at = this.ground;
    const rows = () => {
      if (this.state === 'gone') return;
      const t = performance.now();
      while (j < m && performance.now() - t < 2) {
        for (let i = 0; i < n; i++) h[j * n + i] = at(x0 + i * step, z0 + j * step);
        j++;
      }
      if (j < m) return void this.later(rows);
      // a few of these heights are kept, to notice when the land has become another one: see uneasy()
      this.felt = [];
      for (let k = 0; k < 25 && !whole; k++) {
        const x = x0 + ((x1 - x0) * (0.5 + (k % 5))) / 5, z = z0 + ((z1 - z0) * (0.5 + floor(k / 5))) / 5; // prettier-ignore
        this.felt.push([x, z, this.ground(x, z)]);
      }
      ask({ x: x0, z: z0, step, n, m, h });
    };
    if (!whole) return void this.later(rows);
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => this.site.toCountry(x, z)), [E, N] = [0, 1].map((k) => c.map((p) => p[k])); // prettier-ignore
    const true_ = (f) => {
      at = (x, z) => f(...this.site.toCountry(x, z)) - this.y0;
      this.later(rows);
    };
    // without the land's workers (tests) it is worked out here, which takes seconds
    if (!asked.asked) {
      const go = () => true_(height.at);
      return void height.need(min(...E), min(...N), max(...E), max(...N)).then(go, go);
    }
    const i0 = floor((min(...E) - height.WEST) / step), j0 = floor((min(...N) - height.SOUTH) / step), W = ceil((max(...E) - min(...E)) / step) + 3, H = ceil((max(...N) - min(...N)) / step) + 3, big = new Float32Array(W * H); // prettier-ignore
    // in four pieces, for so many are taken at once: a fifth would wait behind the colours, which are at it for seconds after a jump
    const todo = [], A = ceil(W / 2), B = ceil(H / 2); // prettier-ignore
    for (const b of [0, B]) for (const a of [0, A]) todo.push([a, b, min(A, W - a), min(B, H - b)]);
    let left = todo.length;
    const pull = () => {
      while (todo.length && this.state !== 'gone') {
        const [a, b, w, h] = todo[0];
        const take = (o) => {
          for (let v = 0; v < h; v++)
            for (let u = 0; u < w; u++)
              big[(b + v) * W + a + u] = o
                ? o.a[(v * w + u) * 2]
                : height.at((i0 + a + u) * step + height.WEST, (j0 + b + v) * step + height.SOUTH);
          if (!--left) true_(gridded({ x: i0 * step + height.WEST, z: j0 * step + height.SOUTH, step, n: W, m: H, h: big }));
        };
        if (!spare({ do: 'heights', l: 1, step, r: [i0 + a, j0 + b, w, h] }, take, true))
          return void setTimeout(() => this.later(pull), 40); // no hand is free: again a few frames on, not on every turn of the jobs
        todo.shift();
      }
    };
    pull();
  }
  // a model from the smith, handed on in a job of its own
  order(what, a, f) {
    const made = forge.order(this.tag, what, ...a);
    if (what === 'part') made.finally(() => this.asked--).catch(() => 0); // what went wrong is told below
    made.then(
      (o) =>
        o &&
        this.later(() => {
          this.letter(o.boards);
          if (o.nooks) this.split(a[0], o.nooks);
          f(o);
        }),
      (e) => console.error('place', this.spec.id, what, ...a, e.stack || e),
    );
  }
  // a finest model has set pieces of itself apart, each a part of its own: see Shape.nook()
  split(k, nooks) {
    const p = this.parts[k];
    p.nooks ??= nooks.map(({ name, box, ...o }) => {
      const q = this.part(name, { ...o, of: p }, null);
      if (q.k !== o.k) throw new Error(`${this.id}: ${name} is part ${q.k} here and ${o.k} with the smith`);
      if (q.cast === false) this.pool.mute.add(q.k);
      return Object.assign(q, { box, own: 0 });
    });
  }
  letter(boards) {
    this.letters.paint(boards, (t) => (this.look.u.tSign.value = t));
  }
  // a mesh, or the buffers for one of its own
  mesh(q, own, key) {
    const a = q.isMesh ? q : several(q, (sort) => this.look.mat(false, true, own, key, sort));
    a.name = this.id;
    E.scene.add(a);
    return this.pose(a);
  }
  // the same for what casts shadows; test: see js/shadows.js
  caster(q, own, key, test) {
    const b = q.isMesh ? q : single(q, this.look.mat(true, true, own, key));
    b.name = this.id;
    if (test) b.cast = test;
    E.shadowScene.add(b);
    return this.pose(b);
  }
  pose(m) {
    m.matrixAutoUpdate = false;
    m.matrix.copy(this.node);
    m.matrixWorld.copy(this.node);
    m.matrixWorldNeedsUpdate = true;
    if (this.hidden) m.visible = false;
    this.meshes.add(m);
    return m;
  }
  gone(...list) {
    for (const m of list) {
      if (!m) continue;
      m.removeFromParent();
      this.meshes.delete(m);
    }
  }
  stand(o) {
    this.letter(o.boards);
    this.parts.forEach((p, i) => (p.box = o.boxes[i]));
    if (this.rough) for (const p of this.parts) p.aloft = this.aloft((p.box[0] + p.box[3]) / 2, (p.box[2] + p.box[5]) / 2);
    for (const w of o.pools) this.still(...w);
    this.mirrors(true);
    if (o.cover) {
      // what lies under a roof: see cover.js
      const { at, w, h, sky } = o.cover, t = new THREE.DataTexture(sky, w, h, THREE.RGFormat, THREE.HalfFloatType); // prettier-ignore
      t.minFilter = t.magFilter = THREE.LinearFilter;
      this.look.u.tCap.value = given(t);
      this.look.u.uCap.value.set(...at);
    }
    if (o.any) {
      this.pool.mute = new Set(this.parts.filter((p) => p.cast === false).map((p) => p.k));
      this.pool.whole(o);
      this.tally.far = o.tris;
    }
    this.lay();
    this.tally.parts = this.parts.length;
    if (!this.rough) for (const r of o.roofs) this.roof(...r);
    if (o.glow) {
      // the light of the lamps: see glow.js
      const { at, w, h, a } = o.glow, t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.HalfFloatType); // prettier-ignore
      t.minFilter = t.magFilter = THREE.LinearFilter;
      this.look.u.tPool.value = given(t);
      this.look.u.uPool.value.set(...at);
      // and on all that is not ours: see js/th/lamplight.js
      const put = (l) =>
        (([E, N]) => ({ E, N, y: this.y0 + l.y, r: l.r, s: l.s, c: l.in ? l.c.map((v) => v * indoors(l.s)) : l.c }))(
          this.site.toCountry(l.x, l.z),
        );
      this.spots = o.glow.spots.map(put);
      shine(this.id, this.spots);
    }
    this.sets.forEach((c, i) => this.later(() => this.cast(c, i)));
    if (!this.rough) this.movers.forEach((m, i) => this.mover(m, i));
    this.later(() => this.people());
    this.state = 'on';
    E.shadowsDirty();
  }
  // all that is not a mesh of ours stands in scene metres: said again after each move of the frame. Keys stay, so nothing is doubled
  furnish() {
    const { lamps, trees } = this.rows,
      id = this.id;
    dropLamps(id);
    const L = lamps.filter((l) => l.spark);
    if (L.length)
      addLamps(id, L.map((l) => ((p) => [p[0], l.y + this.y0, p[1], l.s])(this.toScene(l.x, l.z)))); // prettier-ignore
    uproot(id);
    if (trees.length) {
      const y0 = this.y0;
      plant(
        id,
        trees.map(([kind, x, z, h, turn, lamp, wide, y, roots]) => {
          const [X, Z] = this.toScene(x, z);
          return [
            X,
            Z,
            h,
            kind,
            this.site.turn + turn * RAD,
            lamp ?? lampOn(lamps, x, z, h),
            wide,
            ...(y === undefined ? [] : [y0 + y, !roots && y - (this.flat ? 0 : this.ground(x, z)) > 1]),
          ];
        }),
        { ground: (X, Z) => (this.flat ? y0 : land.at(X, Z)) },
      );
    }
  }
  people() {
    if (this.rough || this.hidden) return;
    people.remove(this.id);
    for (const p of this.rows.people) if (!p.hours) this.folk(this.id, p);
  }
  folk(id, p) {
    if (this.spec.lay) people.lay?.add(id);
    const T = (turn) => {
        const a = turn * RAD + this.site.turn;
        return Math.atan2(-Math.cos(a), Math.sin(a));
      },
      Y = (x, y, z) => (y ?? this.ground(x, z)) + this.y0,
      at = (x, y, z) => { const [X, Z] = this.toScene(x, z); return [X, -Z, Y(x, y, z)]; }, // prettier-ignore
      few = this.small ? 0.5 : 1;
    // js/traffic/gait.js counts from the feet, and its seat lies 0.47 m above them
    if (p.is === 'seat') people.seat(id, p.rows.map(([x, y, z, t = 0, kind]) => [...at(x, y - 0.47, z), T(t), kind]), p.how); // prettier-ignore
    if (p.is === 'crowd') people.crowd(id, ...at(p.x, p.y, p.z), max(1, Math.round(p.n * few)), p.radius, p.turn === undefined ? undefined : T(p.turn), p.how); // prettier-ignore
    if (p.is === 'walk') people.walkway(id, p.points.map((q) => at(...q)), { width: p.width, perMetre: p.perMetre * few, who: p.who }); // prettier-ignore
  }
  // files of people come and go with the hour, and so does whoever has hours of their own
  files() {
    const at = ([x, y, z]) => ((p) => [p[0], -p[1], y + this.y0])(this.toScene(x, z));
    for (const [f, key] of this.timed()) {
      const [a, b] = f.hours,
        h = E.hour,
        on = a <= b ? h >= a && h < b : h >= a || h < b;
      if (on === !!f.on) continue;
      f.on = on;
      if (!on) people.remove(key);
      else if (f.is) this.folk(key, f);
      else people.file(key, at(f.a), at(f.b), f.n, f.o);
    }
  }
  /** who is there only at certain hours, each with a key of its own */
  timed() {
    const { files, people } = this.rows,
      n = files.length + people.length;
    if (this.clocked?.n !== n) {
      this.clocked = [...files.map((f, i) => [f, `${this.id}:file${i}`]), ...people.map((p, i) => [p, `${this.id}:folk${i}`]).filter(([p]) => p.hours)]; // prettier-ignore
      this.clocked.n = n; // asked for in every frame, so it is not made anew each time
    }
    return this.clocked;
  }
  unfile() {
    for (const [f, key] of this.timed()) if (f.on) ((f.on = false), people.remove(key));
    if (this.homeward) for (const key of this.homeward) people.remove(key); // who was on the way home (js/th/walking-street)
  }
  // what you bump into, part by part as their near models come
  solids(p) {
    if (this.rough || this.hidden) return;
    const put = (name, o) => {
      solid.add(`${this.id}:${name}`, { x: this.at[0], y: this.y0, z: this.at[1], yaw: this.site.turn, ...o });
    };
    if (p) return put(p.name, p.hits);
    // lists of lists of numbers, some of them typed arrays: one after the other
    const flat = (k) => {
      const all = [], into = (q) => (typeof q[0] === 'object' ? q.forEach(into) : q.length && all.push(q)); // prettier-ignore
      for (const o of this.extra) if (o[k]) into(o[k]);
      const to = new Float32Array(all.reduce((n, q) => n + q.length, 0));
      let at = 0;
      for (const q of all) (to.set(q, at), (at += q.length));
      return to;
    };
    if (this.extra.length) {
      const floors = flat('floors');
      put('by hand', {
        walls: flat('walls'),
        posts: flat('posts'),
        boxes: flat('boxes'),
        floors,
        kinds: new Uint8Array(floors.length / 9),
        lids: flat('lids'),
        box: null,
      });
    }
    for (const q of this.parts) if (q.hits) put(q.name, q.hits);
  }
  /** the frame of the scene has moved, or the land has come */
  moved() {
    const was = this.y0;
    this.settle();
    for (const m of this.meshes) this.pose(m);
    if (this.state !== 'on' || this.hidden) return;
    this.furnish();
    if (this.y0 !== was) (this.solids(), this.mirrors(true)); // else what is solid stays where it is in the country
    this.people();
    this.unfile();
  }
  // does something rough hang in the air there? The coarse land has not got every hill on which a pad was laid
  aloft(x, z) {
    const drawn = this.ground(x, z) + this.y0,
      lift = this.y0 - (this.spec.level ?? this.y0),
      meant = shaped(...this.site.toCountry(x, z), drawn, () => this.y0);
    return meant !== drawn && meant + lift - drawn > 8;
  }
  /** metres by which the land now differs, on average, from that on which the place was made; what only lifts all of it does not count */
  uneasy() {
    if (!this.felt?.length || this.flat) return 0;
    return this.felt.reduce((a, [x, z, h]) => a + abs(this.ground(x, z) - h), 0) / this.felt.length;
  }
  /** out of sight, or into it with all that belongs to it */
  conceal() {
    this.hidden = true;
    for (const m of this.meshes) m.visible = false;
    E.shadowsDirty();
  }
  reveal() {
    this.hidden = false;
    this.moved();
    // at once, not when there is time: somebody may stand on the floor of the one that goes in this picture
    if (this.state === 'on' && !this.lived) {
      this.lived = this.solid = true;
      this.solids();
    }
    for (const m of this.meshes) m.visible = true;
    this.mirrors(true);
    E.shadowsDirty();
  }
  // metres at which its plain model comes: on phones a little over half of what the place says; and at a large temple what is low (galleries, walls)
  // waits until 80 m. Not what is tall: a tower without its carving is seen from the foot of the stairs
  nearer(p) {
    if (!this.small) return p.near;
    const r = p.near * 0.55;
    return r > 80 && this.tally.far > 10000 && p.box[4] - p.box[1] < 7 ? 80 : r;
  }
  // metres at which its finest model comes
  finest(p) {
    return this.small ? min(p.close * 0.55, FINEST) : p.close;
  }
  // models of a part for near by (1) and very near (2)
  refine(p, level) {
    p.state[level] = 1;
    this.asked++;
    this.order('part', [p.k, level], (o) => {
      if (p.state[level] !== 1) return;
      p.state[level] = 2;
      if (level === 1 && o.hits) {
        p.hits = o.hits;
        this.solids(p);
      }
      if (!o.any) return;
      p.m[level] = this.pool.part(p.k, level, o);
      this.unsorted = true;
      p.tris = o.tris;
      this.tally[level === 1 ? 'near' : 'close'] += o.tris;
    });
  }
  coarsen(p, level) {
    p.state[level] = 0;
    const m = p.m[level];
    if (!m) return;
    this.pool.drop(m);
    p.m[level] = null;
    if (level === 1 && p.hits) {
      solid.remove(`${this.id}:${p.name}`);
      p.hits = null;
    }
  }
  // ---- copies ----
  // three sheets for the shader: the copies of all rows one after the other, the lists of those wanted at each level, and where each row begins
  lay() {
    if (!this.sets.length) return;
    if (this.sets.length > 256 - CHUNKS) throw new Error(`${this.id}: more than ${256 - CHUNKS} rows of copies`);
    let n = 0;
    for (const c of this.sets) {
      c.first = n;
      n += c.n = c.rows.length;
    }
    const u = this.look.u;
    this.sheets = { head: new Sheet(2 * this.sets.length, 2), list: new Sheet(3 * n, LIST, 1), copy: new Sheet(3 * n, 3 * COPY) };
    u.tHead.value = this.sheets.head.t;
    u.tList.value = this.sheets.list.t;
    u.tCopy.value = this.sheets.copy.t;
    for (const c of this.sets) {
      const { rows } = c;
      c.rows = null; // from here on they are in the sheet and nowhere else
      rows.forEach((row, i) => this.enter(c, i, row));
    }
  }
  enter(c, i, row) {
    const s = this.sheets.copy, k = (c.first + i) * WORDS; // prettier-ignore
    s.a.set(copyOf(row, i), k);
    s.touch(k, k + WORDS);
    if (c.r) this.widen(c, i);
    c.seen = null;
  }
  // how far the row reaches; a copy that moves only ever makes that larger
  widen(c, i) {
    const { a } = this.sheets.copy, k = (c.first + i) * WORDS, big = max(a[k + 4], a[k + 5], a[k + 6]), r = c.span * big, { min: b, max: t } = c.box; // prettier-ignore
    c.big = max(c.big, big);
    ((b.x = min(b.x, a[k] - r)), (b.y = min(b.y, a[k + 1] - r)), (b.z = min(b.z, a[k + 2] - r)));
    ((t.x = max(t.x, a[k] + r)), (t.y = max(t.y, a[k + 1] + r)), (t.z = max(t.z, a[k + 2] + r)));
  }
  cast(c, k) {
    c.k = k;
    c.span = c.big = 0;
    c.box = new THREE.Box3();
    c.got = [0, 0, 0]; // the models at each level: 0 not asked for, 1 asked, 2 here
    // distances of a row count for a thing of size 1, so what is large on the whole would show its finest model from too far
    const { a } = this.sheets.copy;
    let size = 0;
    for (let i = 0; i < c.n; i++)
      size += max(a[(c.first + i) * WORDS + 4], a[(c.first + i) * WORDS + 5], a[(c.first + i) * WORDS + 6]) / c.n;
    c.size = max(size, 0.5);
    const near = c.near * (this.small ? 0.6 : 1), close = this.small ? min(c.close * 0.6, FINEST / c.size) : c.close; // prettier-ignore
    c.r = [near, near * 1.12, close, close * 1.12];
    // on phones the finer ones come and go: see fetch()
    const levels = this.rough ? [0] : this.small ? (c.solid ? [0, 1] : [0]) : c.close ? [0, 1, 2] : [0, 1];
    let left = levels.length;
    for (const level of levels) this.fetch(c, level, () => !--left && (c.done = true));
  }
  fetch(c, level, then) {
    c.got[level] = 1;
    this.order('copy', [c.k, level], (o) => {
      if (o.any) this.castOne(c, level, o);
      if (level === 1 && o.hits && !c.hard) {
        c.hard = true;
        this.stamp(c, o.hits);
      }
      c.got[level] = 2;
      c.at = null;
      then?.();
    });
  }
  // nearest: metres to the nearest of the row, as for a thing of size 1, less what the eye may go meanwhile
  comeAndGo(c, nearest) {
    if (!c.done) return;
    const lead = (this.pace * 1.5) / c.size; // what the eye covers in the time a phone may take to make one
    for (const level of c.close ? [1, 2] : [1]) {
      const r = c.r[level * 2 - 1];
      if (!c.got[level] && nearest < r * 1.15 + lead) this.fetch(c, level);
      if (c.got[level] !== 2 || nearest < r * 1.4 + 6 + lead) continue;
      if (c.lists[level]) this.pool.drop(c.lists[level].m);
      c.lists[level] = null;
      c.got[level] = 0;
    }
  }
  castOne(c, level, o) {
    const b = o.box;
    c.span = max(c.span, hypot(max(-b[0], b[3]), max(-b[1], b[4]), max(-b[2], b[5])));
    for (let i = 0; i < c.n; i++) this.widen(c, i);
    c.lists[level] = { m: this.pool.copies(c, level, o), tris: o.tris };
    this.unsorted = true;
  }
  // the solids of all copies in one go
  stamp(c, { walls, floors, lids = [] }) {
    const W = [], F = [], V = [], n = typeof c.solid === 'number' ? min(c.n, c.solid) : c.n; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [x, y, z, a, sx, sy, sz] = this.sheets.copy.a.subarray((c.first + i) * WORDS, (c.first + i + 1) * WORDS);
      const q = Math.cos(a), r = Math.sin(a), at = (X, Z) => [x + X * sx * q + Z * sz * r, z + Z * sz * q - X * sx * r]; // prettier-ignore
      for (let i = 0; i < walls.length; i += 6)
        W.push(...at(walls[i], walls[i + 1]), ...at(walls[i + 2], walls[i + 3]), y + walls[i + 4] * sy, y + walls[i + 5] * sy);
      for (let i = 0; i < floors.length; i += 3)
        ((p) => F.push(p[0], y + floors[i + 1] * sy, p[1]))(at(floors[i], floors[i + 2]));
      for (let i = 0; i < lids.length; i += 3) ((p) => V.push(p[0], y + lids[i + 1] * sy, p[1]))(at(lids[i], lids[i + 2]));
    }
    this.extra.push({ walls: [new Float32Array(W)], floors: [new Float32Array(F)], lids: [new Float32Array(V)] });
    this.later(() => this.solids());
  }
  fill(c) {
    const [x, y, z] = this.eye, n = [0, 0, 0], L = c.lists, N = c.n, R = c.r, one = c.got[1] === 2, two = one && c.got[2] === 2, { list, head, copy: { a: C } } = this.sheets, a = list.a; // prettier-ignore
    let nearest = 1e9;
    for (let i = 0; i < N; i++) {
      const q = (c.first + i) * WORDS, big = max(C[q + 4], C[q + 5], C[q + 6]); // prettier-ignore
      let d = hypot(C[q] - x, C[q + 1] - y, C[q + 2] - z) / big;
      if (this.level !== null) d = [c.far * 0.5, c.r[2] + 1, 0][this.level];
      const put = (k) => {
        const l = L[k];
        if (!l) return;
        a[c.first * 3 + k * N + n[k]++] = c.first + i;
      };
      const slack = 3 / big; // the eye may go 2.5 m before this is asked again
      nearest = min(nearest, d - slack);
      if (d < c.far + slack && (d > R[0] - slack || !one)) put(0);
      if (d < R[1] + slack && (!two || d > R[2] - slack)) put(1);
      if (c.close && d < R[3] + slack) put(2);
    }
    if (this.level === null)
      c.reach = [one && R[0] ? R[0] : -2, one && R[0] ? R[1] : -1, two && R[2] ? R[2] : -2, two && R[2] ? R[3] : -1];
    if (this.small && !this.rough) this.comeAndGo(c, this.level === null ? nearest : 0);
    c.count = n;
    c.seen = null;
    n.forEach((m, k) => m && list.touch(c.first * 3 + k * N, c.first * 3 + k * N + m));
    head.a.set([...c.reach, c.far, c.first * 3, N, 0], c.k * 8);
    head.touch(c.k * 8, c.k * 8 + 8);
  }
  /** Which copies the picture shows: they go to the front of their lists, and it draws only those (c.seen: how many at each level). Shadows and
   *  mirrors draw the whole list, whatever its order. Asked before every drawing; worked out with some room to turn and walk, so mostly there is nothing to do */
  see(cam) {
    const v = this.seeing, m = pv.multiplyMatrices(cam.matrixWorldInverse, this.node).elements, was = v.view, p = cam.projectionMatrix.elements; // prettier-ignore
    // how far the view has turned and gone since. Rows of m: the axes of the camera in the frame of the place
    const same = v.wide === p[0] && v.high === p[5] && v.x === p[8] && v.y === p[9];
    let turned = 0, gone = 0; // prettier-ignore
    if (same) {
      for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10]) turned += (m[k] - was[k]) ** 2; // 8 sin2(half the angle)
      for (let k = 0; k < 3; k++) {
        const at = (q) => q[k * 4] * q[12] + q[k * 4 + 1] * q[13] + q[k * 4 + 2] * q[14];
        gone += (at(m) - at(was)) ** 2;
      }
    }
    const all = !same || turned > 2 * TURN * TURN || gone > ROOM * ROOM;
    if (all) {
      was.set(m);
      Object.assign(v, { wide: p[0], high: p[5], x: p[8], y: p[9] });
      v.cone.setFromProjectionMatrix(pv.premultiply(cam.projectionMatrix));
    }
    const { list, copy: { a: C } } = this.sheets, a = list.a, eye = [0, 1, 2].map((k) => -(was[k * 4] * was[12] + was[k * 4 + 1] * was[13] + was[k * 4 + 2] * was[14])); // prettier-ignore
    for (const c of this.sets) {
      if (!c.count || (c.seen && !all)) continue;
      c.seen = [0, 0, 0];
      for (let l = 0; l < 3; l++) {
        const from = c.first * 3 + l * c.n, to = from + c.count[l]; // prettier-ignore
        let at = from, changed = 0; // prettier-ignore
        for (let i = from; i < to; i++) {
          const id = a[i], q = id * WORDS, x = C[q], y = C[q + 1], z = C[q + 2]; // prettier-ignore
          const r = c.span * max(C[q + 4], C[q + 5], C[q + 6]) + ROOM + WIND, d = hypot(x - eye[0], y - eye[1], z - eye[2]); // prettier-ignore
          let out = false;
          // the four sides of the view; what is too far or too near is left to the lists
          for (let k = 0; k < 4 && !out; k++) {
            const { normal: n, constant } = v.cone.planes[k];
            out = n.x * x + n.y * y + n.z * z + constant < -r - TURN * (d + r);
          }
          if (out) continue;
          if (i !== at) {
            a[i] = a[at];
            a[at] = id;
            changed = i + 1;
          }
          at++;
        }
        c.seen[l] = at - from;
        if (changed) list.touch(from, changed);
      }
    }
    list.send();
  }
  // ---- moving things ----
  mover(m, k) {
    this.order('mover', [k], (o) => {
      const q = geometry(o, o.box),
        own = { uShow: { value: new Float32Array(CHUNKS).fill(1) } };
      m.mesh = [this.mesh(q, own, 'moves')];
      if (m.cast !== false) m.mesh.push(this.caster(q, own, 'moves', (tx) => tx < 0.5));
    });
  }
  // ---- every picture ----
  update(dt, eye, time) {
    if (this.state !== 'on') return;
    const [x, z] = this.toLocal(eye.x, eye.z),
      y = eye.y - this.y0,
      far = hypot(x - this.eye[0], y - this.eye[1], z - this.eye[2]),
      leap = far > 60;
    // metres a second, falling slowly: whoever comes fast needs the finer copies earlier, see comeAndGo()
    if (dt > 0) this.pace = leap ? 0 : max(min(far / dt, 40), this.pace * (1 - min(1, dt)));
    this.eye = [x, y, z];
    this.look.u.uEyeL.value.set(x, y, z);
    if (!this.lived && !this.hidden) {
      this.lived = true;
      this.later(() => {
        this.furnish();
        this.solids();
        this.solid = true;
      });
    }
    // during a jump the eye still hangs high above: what counts is where the visitor will stand
    const to = this.due && this.due.left-- > 0 ? this.due.p : null,
      show = this.look.u.uShow.value,
      wish = [];
    for (const p of this.parts) {
      const d = to ? min(gap(p.box, x, y, z), gap(p.box, ...to)) : gap(p.box, x, y, z);
      if (p.of) {
        this.inner(p, d, wish, dt, leap);
        show[p.k] = p.s;
        continue;
      }
      let want = d < this.nearer(p) ? (p.close && d < this.finest(p) ? 2 : 1) : 0;
      if (this.level !== null) want = this.level;
      if (this.rough) want = 0;
      if (want >= 1 && !p.state[1]) wish.push([d, p, 1]);
      if (want >= 2 && !p.state[2]) wish.push([rank(d), p, 2]);
      p.want = want;
      const can = p.state[1] === 2 ? (p.state[2] === 2 && whole(p) ? 2 : 1) : 0,
        s = min(want, can),
        was = p.s;
      p.s = leap || this.level !== null ? s : p.s < s ? min(s, p.s + dt * 1.8) : max(s, p.s - dt * 1.8);
      show[p.k] = p.aloft ? 2 : p.s; // as if it were near, but there is no such model
      if (was < 0.5 !== p.s < 0.5) E.shadowsDirty();
      for (const [l, r] of [
        [1, this.nearer(p)],
        [2, this.finest(p)],
      ])
        // prettier-ignore
        if (p.state[l] === 2 && want < l && p.s <= l - 1 && d > r * 1.3 + (this.small && l > 1 ? 3 : 8)) this.coarsen(p, l);
    }
    // what is nearest comes first: see rank()
    // Only a few at a time: what is asked for now is made in this order, even if by then the visitor stands somewhere else
    wish.sort((a, b) => a[0] - b[0]);
    this.waits = max(0, wish.length - max(0, ASKED - this.asked));
    for (const [, p, l] of wish.slice(0, wish.length - this.waits)) this.refine(p, l);
    if (!this.rough && !this.hidden && this.passed) {
      this.files();
      for (const f of this.ticks) f(dt, { x, y, z }, time, E.hour);
    }
    for (const c of this.sets) {
      if (!c.r) continue;
      if (c.at && hypot(c.at[0] - x, c.at[1] - y, c.at[2] - z) < 2.5 && c.was === this.level) continue;
      c.at = [x, y, z];
      c.was = this.level;
      if (this.level !== null)
        c.reach = [[-2, -1, -2, -1], [1e5, 2e5, -2, -1], [1e5, 2e5, 1e5, 2e5]][this.level]; // prettier-ignore
      this.fill(c);
    }
    if (this.sheets) for (const s of Object.values(this.sheets)) s.send();
    const w = (this.sorted ??= [0, 0, 1e9]);
    if (this.unsorted || hypot(w[0] - x, w[1] - y, w[2] - z) > 3) {
      this.sorted = [x, y, z];
      this.unsorted = false;
      this.pool.sort((k) => gap(this.parts[k].box, x, y, z), x, y, z);
    }
    for (const m of this.movers) {
      if (!m.mesh || !this.passed) continue;
      const on = hypot(m.at[0] - x, m.at[1] - y, m.at[2] - z) < m.far;
      for (const q of m.mesh) q.visible = on && !this.hidden;
      if (!on) continue;
      m.move(m.o, time, dt);
      m.o.updateMatrix();
      for (const q of m.mesh) {
        q.matrix.multiplyMatrices(this.node, m.o.matrix);
        q.matrixWorld.copy(q.matrix);
      }
    }
  }
  // the same for a piece of the finest model of another part. It comes and goes with that model, and has a finer one itself for those who stand
  // right before it
  inner(p, d, wish, dt, leap) {
    const o = p.of,
      on = o.want === 2,
      fine = on && (this.level === 2 || (this.level === null && d < this.finest(p))),
      to = fine && p.state[2] === 2 && whole(p) ? 1 : 0;
    p.want = fine ? 2 : on ? 1 : 0;
    if (on && !p.state[1]) wish.push([d, p, 1]);
    if (fine && !p.state[2]) wish.push([rank(d), p, 2]);
    const was = p.own;
    p.own = leap || this.level !== null ? to : p.own < to ? min(1, p.own + dt * 1.8) : max(to, p.own - dt * 1.8);
    if (was < 0.5 !== p.own < 0.5) E.shadowsDirty();
    p.s = o.s >= 2 ? 1 + p.own : max(0, o.s - 1);
    if (p.state[2] === 2 && !fine && !p.own && (!on || d > this.finest(p) * 1.3 + 3)) this.coarsen(p, 2);
    // the coarser one stays as long as the model it belongs to, which waits for it
    if (p.state[1] === 2 && !on && !p.s && !o.state[2]) this.coarsen(p, 1);
  }
  /** somebody is about to be put down there, in metres of the scene: said again and again until it has happened. It holds for ninety pictures more, until
   *  the eye has come down too */
  await(X, Z) {
    const [x, z] = this.toLocal(X, Z);
    this.due = { p: [x, this.ground(x, z) + 1.6, z], left: 90 };
  }
  /** have the walls and floors round a place of the scene come, so that somebody can be put down there? */
  firm(X, Z) {
    if (this.state !== 'on' || !this.lived || !this.solid) return false;
    const [x, z] = this.toLocal(X, Z);
    return this.parts.every(
      (p) => (!p.solid && !this.spec.whole) || p.near < 40 || gap(p.box, x, p.box[1], z) > 8 || p.state[1] === 2,
    );
  }
  /** is everything there that the eye can see from here? */
  get idle() {
    return (
      this.state === 'on' &&
      this.passed &&
      !this.waits &&
      (this.lived || this.hidden) &&
      this.sets.every((c) => c.done && c.at && !c.got.includes(1)) &&
      (this.rough || this.movers.every((m) => m.mesh)) &&
      this.parts.every((p) => p.state[1] !== 1 && p.state[2] !== 1)
    );
  }
  end() {
    this.state = 'gone';
    if (this.dated) E.dateHere(null);
    this.pool.end();
    for (const m of [...this.meshes]) {
      m.geometry.dispose();
      this.gone(m);
    }
    this.look.dispose();
    this.letters.end();
    this.mirrors(false);
    forge.close(this.tag);
    dropLamps(this.id);
    shine(this.id, null);
    uproot(this.id);
    people.remove(this.id);
    this.unfile();
    solid.remove(this.id + ':by hand');
    for (const p of this.parts) if (p.hits) solid.remove(`${this.id}:${p.name}`);
    jobsOf.delete(this.id);
    E.shadowsDirty();
  }
}
