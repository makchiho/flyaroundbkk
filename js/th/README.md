# Places

A place is a folder `js/th/NAME` with two files. `place.js` is plain data (workers and Node read it, so nothing but a literal):

```js
export const place = {
  id: 'wat-example', name: 'Wat Example', local: 'วัดตัวอย่าง',
  lon: 98.99, lat: 18.78,      // where its origin stands
  yaw: 90,                     // compass bearing, clockwise from north, of its -z. 0: x is east, -z north. A temple that faces east has yaw 270
  reach: 1500,                 // metres at which it is set up (its simplest model shows from there)
  whole: true,                 // only for a long place with narrow valleys: built on the true heights, not on the drawn land (fine only round the eye); a jump ends in the cloud until it stands
  beds: [[x, z, y, yaw]],      // beds one can sleep in (js/play/sleep.js): where one stands beside it, its floor, the bearing one looks at
  gates: [[x, z]],              // only for a long place with a `level`: further spots, far from the origin, where one may enter it
  pads: [{ x: 0, z: 0, r: 30, y: 0, soft: 10 }, { poly: [[-60, -40], [60, -40], [60, 80], [-60, 80]], y: 0 }],
                               // ground made level at y metres over the origin. Later ones win. Always one at the origin with y 0
  level: 1.5,                  // only for places on a shore or in the sea: metres above the sea of the zero of the place. Else it is the land at the origin
  clear: [[[-70, -50], [70, -50], [70, 90], [-70, 90]]],   // outlines in which the map's own houses, trees (and with {poly, roads: true} roads) give way; {poly, parked: true}: nobody parks there
  replaces: [],                // only for places in Bangkok: names of the simple landmarks there that it stands in for
  about: 'One or two sentences for the card in the game.',
};
```

`index.js` says what stands there:

```js
import { hall } from '../kit/halls.js';
import { chedi } from '../kit/chedi.js';
export { place } from './place.js';
export function build(P) {
  P.flood(0xffc080, 1, 14);                                     // floodlights: colour, strength, height they reach
  P.part('vihara', (g) => hall(g, { style: 'lanna', w: 11, l: 26, altar: true }));
  P.part('chedi', { near: 300 }, (g) => g.at(0, 0, -30, 0, 1, (g) => chedi(g, 22, { skin: 'gold' })));
  P.part('court', { solid: false }, (g) => P.paving(g, [[-20, -40], [20, -40], [20, 30], [-20, 30]], { mat: 'slabs' }));
  P.tree('fig', 18, 10, 14);
  P.crowd(0, 18, 12, 6);
  P.point({ id: 'altar', name: 'The old image', local: 'พระประธาน', x: 0, z: -8, r: 5, kind: 'shrine',
    about: { en: '…', th: '…' } });
}
```

Nothing else is needed: `node tools/test/place.mjs NAME` sets it up, moves it and takes it down without a browser and says what breaks; `node tools/places.mjs` finds the folder and writes `list.js` (**do not commit `list.js`**, it is written again after each merge); the loader sets a place up and takes it down.

**See it**: `node tools/sketch.mjs NAME out.png "look(0,5,0,60,30,12)" "eye(0,2,30,0,2,0)"` is a plain sketch in 2 seconds without a browser or a queue: use it for shapes. With materials and light: `node S/tools/page.js YOU out.png "js/th/view.html?place=NAME" "await look(0,5,0,60,30,12)" "await hour(19.5)" "await walkTo(0,30,0,0)"`. Functions: `look(x,y,z,distance,turn,tilt,field)`, `eye(x,y,z,tx,ty,tz)`, `walkTo(x,z,tx,tz)`, `hour(h)`, `weather('rain')`, `level(0|1|2|null)`, `show(NAME)` (another place in the same go), `stats()`; `&land=1` for the real land, `&live` in a browser to turn it with the mouse. `?place=forms` and `?place=swatches` show the vocabulary and all materials.

## Rules of the frame
Metres, x to the right, y up, **z towards you**: fronts look to +z. All angles are degrees; `turn(90)` makes what looked at you look to the right (+x). Never use scene or country coordinates: the site moves under you every 80 km. `P.ground(x, z)` is the height of the land, pads included.

Pads count from the untouched land at the origin (or from `level`), later ones win, and they do not lift the place itself: with a pad of `y: 4` under the origin build on height 4. `soil: 3` on a pad (3 grass, 6 trodden, 7 bare earth) says what the ground is there whatever the map says.

## Parts and levels
`P.part(name, { near: 240, close: 26, solid: true }, f)`: `f(g)` is called once for each level, `g.level` 0 (far; all parts in one mesh), 1 (within `near`), 2 (within `close`). The shapes thin themselves out: fewer sides, small mouldings dropped. Help them: `if (g.fine)` (level 1 and 2), `if (g.close)`, `if (g.shows(0.2))` (is something 20 cm large worth drawing now?). At most 128 parts to a place; one part is one building or one group within 40 m or so, up to about 40,000 triangles at level 1. 
**The models are worked out in a worker.** `build(P)` runs there and is written down: parts, copies, lamps, trees, people, sounds. In the page it runs a second time only when it hands over functions (`P.tick`, `P.moves`, a `P.skin` with uniforms), and only as far as the last of these: so put them early, before what is dear to work out. In that second run `P.brief` is true, and everything but the functions is passed over. Code that only the page should run goes into `P.here((P) => import(...))`; steam and smoke that stay where they are are a note like a lamp: `P.smoke([[x, y, z, strength, kind], ...])`. **Never ask `typeof document` first**: the worker has none, so nothing tells the page that something waits there. What `build()` writes onto `P` (`P.rides`) arrives. `node tools/test/handover.mjs NAME` compares what a place hands over with and without the worker. Every `f(g)` runs only in the worker. So a place imports nothing of three.js, the engine or the page, and uses no `Math.random()` (take `dice(seed)` from kit/ruins.js): both runs must ask for the same parts in the same order. `build` and `f` may be generators; a yielded promise (a file of data that is still coming) is waited for.
`g.bar([[x, y, z], …], height)`: a rail of thin poles stops nobody by itself (solids.js finds no wall in a few centimetres). This says where it stands; it draws nothing, and holds also in a part with `solid: 'floor'` (steep stairs of planks: the treads carry, only the rails stop).
`g.nook((g) => …, reach)` inside a part: things made to be looked at from near (an altar, a vase of flowers, a lion at a door). The finest model of the part leaves them out and each becomes a small part of its own, which is fine only within `reach` metres. `buddha()`, `singha()` and `offerings()` do it by themselves. Also for each of a row of stalls or houses in one long part: see "A long part has to be cut" in docs/thailand/FAST.md.

`P.copies(name, { near, close, far, solid }, (g) => …, [[x, y, z, turn, size, colour, age], …])` for everything there are more than four of: columns, trees of stone, images in a gallery, lamps. Those that stand high up on a roof or a terrace need `ground: 0`, the height where the floodlights are, or each shines at night as if they stood at its foot (`node tools/dev/kit/high.mjs PLACE` finds them). It gives back a set: `set(i, row)` changes one copy while the place stands (a hundred things that move cost no draw call of their own). Ink with `COPY` (from kit/mats.js) takes the colour of the copy.
`P.moves(name, { at, far }, model, (o, t, dt) => { o.rotation.y = t % (2 * Math.PI); })` for what turns, floats or swings. `t` is the time in seconds of the clock that all players share (a large number: take `%` before it goes to the card): what moves is a function of `t` alone, never a sum of `dt` or `Math.random()`.
`rock: 140` among the options of `P.copies` lets boats at anchor rock for whoever is within 140 m, without a tick.

`P.tick((dt, eye, t) => …)` runs before every picture while the place stands; `eye` in metres of the place, `t` the same clock.

## The clay (`g`)
`box beam round ball tube plate sheet loft courses sweep flat quad tri`, `at each ring both push pop move turn tilt roll size grow` (`grow(h)` is `size(h)` for masonry: bricks and plaster keep their real measure): see the comments in kit/mesh.js. `g.ink(material, colour, { p, q, age, glow })` sets what follows is made of; `kit/mats.js` lists the materials and what p and q do. `age` 0 new to 1 very old (black runs, moss, rust, silver teak); `g.lit(1)` or `glow`: how much of the floodlights it gets; `g.base(y)`: where its foot is, for damp and floodlight; `g.solid(false)`: nothing to bump into. A face gets its own borders and joints from its edges, so cut walls at real corners, not in between.

## Vocabulary
- `roof.js`: `roof(g, { style: 'central'|'lanna'|'isan'|'south'|'plain', w, l, y, h, laps, front, back … })`, `chofa hanghong bargeboard pediment pyramid bracket`
- `halls.js`: `hall(g, { style, w, l, floor, wall, bays, porch, aisles, open, colonnade, altar … })`, `sala cloister platform wall frame column altar offerings candle vase`
- `flowers.js`: `bloom(g, x, y, z, r, colour, kind)`: a flower with petals instead of a ball, for buckets, arches, vases and sacks. kind: `mum`, `rose`, `leaf`. It looks up; `g.at(x, y, z, turn, 1, (g) => bloom(g.tilt(60), 0, 0, 0, r, colour))` lets it look elsewhere. From afar it is a ball again
- `chedi.js`: `chedi` (bell), `lanna`, `lotusBud` (Sukhothai), `prang` (slim 0 Khmer … 1 Bangkok), `that` (north-east), `srivijaya`, `niche rings bellShape chattra`; `skin`: 'gold' 'wash' 'brick' 'carved' 'china' … or a function
- `figures.js`: `buddha(g, h, { pose: 'earth'|'meditation'|'standing'|'walking'|'reclining', skin, manner, robe, base })`, `naga singha elephant yaksha throne head`
- `parts.js`: `precinct` (walls that follow the land), `gate`, `nagaStair`, `sema bell bells drum belfry lantern tung flag lampPost jar pot bench spiritHouse`
- `houses.js`: `stilt` (four regions), `shophouse` ('sino'|'wood'|'modern'), `shed stall parasol awning barn kalae`; `town.js`: `clockTower dial truss rails pillar jetty boat pedestal`
- `ruins.js`: `ruinWall` (broken top, openings), `stump rubble base`, `dice(seed)`, and `round4(g, w, n, f)`, which sets something n times along each side of a square: `round4(g, 14, 5, (g) => elephant(g, 2, { half: true, skin: 'stucco' }))` is a base borne by elephants, with `niche` or `buddha` a wall of images
- `outline.js`: plans (`square octagon polygon indented cross`) and mouldings (`lotus lion step stack`) for `g.courses(plan, profile)`

## The rest of P
`P.crowd(x, z, n, r, { y, turn, hall: true })` in a hall with an image: they kneel towards `turn`, barefoot and covered (tools/test/temple.mjs asks for it) · `P.lamp(x, y, z, strength, colour)` pool of light on the place and on all that comes near (people, cars, grass, damp air: js/th/lamplight.js), and a point seen from afar · `P.flood(colour, strength, height)` · `P.tree(kind, x, z, height, { turn, wide, y, lean })` (y: over the zero of the place, for a ledge or a roof; else on the land; lean: the direction a coconut palm leans to, as `turn` for people) · `P.crowd(x, z, n, radius, { y, turn, snap, hours })`, `P.seat([[x, y, z, turn]], { snap, hours })` (hours: [16.5, 19] they are there only then, [20, 2] past midnight; give the rows of one crowd different hours and it fills by and by; snap: { share, hours } raise a phone then), `P.walk([[x, z], …], { width, perMetre })` · `P.sign(g, ['ไทย', 'THAI'], w, h, { back, ink, night })` (invented names; a place's own name) · `P.paving(g, plan, { mat, kerb })`, `P.path(g, line, width, { smooth, edge })`, `P.basin(g, plan, y, { rim })` (its water mirrors what stands round it; other still water, drawn with ink 'water', needs `P.still(x0, z0, x1, z1, y)` for that), `P.steps(g, { x, z, turn, w, y })` all follow the land · `P.scatter(plan, every, (x, z, r) => …)` · `P.sound(kind, x, y, z, { r, every })` · `P.point({ id, name, local, x, z, r, kind, about: { en, th } })` things to find or do: a mark on the map, and a line for whoever stands within r. id and name are needed; `about` in both languages, under some 140 letters each, and true · `P.bump({ boxes, walls, posts, floors })` solids by hand, turns in radians. `solid`: parts are solid, **copies are hollow** until they say `solid: true` (or a number: only the first so many, where the rest move); `solid: 'floor'` carries and stops nobody, for courts, mats and tracks; in a part with `solid: false` what `P.paving` and `P.path` lay carries all the same. `node tools/test/floors.mjs [PLACE]` asks after every floor and wall that is hollow. Rain is heard on roofs of iron and tiles by itself; `P.roof(x, z, turn, w, l, y, 'tin' | 'tile')` says it for one of another stuff. Walls, floors and stairs are read off your level 1 models by themselves: what looks like a doorway is one.

**Light**: `P.sunway({ x, w, y, h, z0, z1, stops: [[z, top]], r })` lets the low sun shine through a row of doorways of that opening from z0 to z1. `P.sundays([month, day], [month, day], r)` gives whoever is within r metres the sun of one date in the morning and of another in the evening. `P.damp(x, y, z, r, h, { k, day })` is a pocket of damp air in which the sun through leaves or a door shows as shafts: middle, radius, half its height; k 1 is the air under a waterfall; it stands from sunrise to nine and thins out until half past ten, with `day` it stays (incense). The four nearest within 130 m are drawn.

**A look of one's own**, when no material will do (a reef under water, a wall of images made by a formula): `P.skin({ glsl: 'functions', main: 'code', uniforms: { name: { value } } })` as the first thing in `build`. `main` runs just before light meets the surface and may change `alb` (colour), `ro`, `me`, `ao`, `slope`; to read there: `id` (compare with `M.name` of kit/mats.js), `vL` (metres of the place), `N`, `px` (size of a pixel in metres), `dist`, `n1`..`n4` (noise). No textures inside `if` or loops, except `textureLod`. After every change: `node tools/test/skinsglsl.mjs PLACE`. A skin that does not compile is left out and the place stands in the plain look; the console says so in one line.

## Budget
A whole place: under 25,000 triangles at level 0, under 500,000 at level 1 with the eye in its middle, 40 draw calls. Say what yours costs (`stats()`). Parts, levels and copies share a few large buffers (kit/pool.js), so splitting a thing into more parts or rows costs next to nothing; only each `P.moves` still costs two calls. At most 128 parts and 128 rows of copies.

Temples are treated with respect: images of the Buddha are not climbed on, stood on or made fun of. No real persons, no real brands.
