# Fast on foot

How it is measured: the whole page in Node on a card that draws nothing (three.js' own drawing is not in it), a minute of jogging at 60 pictures a second.

    node --expose-gc tools/dev/walk/ingame.mjs 100.5345,13.7460 "$(cat tools/dev/walk/minute.js)"     milliseconds by function, garbage by function
    node --expose-gc tools/dev/walk/ingame.mjs 100.5345,13.7460 "$(cat tools/dev/walk/weight.js)"     what js/play/solid.js holds

The milliseconds of this machine waver by a third from one hour to the next: compare only runs that alternate. Garbage and megabytes hold still.

## Where the time goes (28 December, before; the middle picture, goal 4 ms, slowest hundredth 10)

| | middle | one in a hundred | worst | garbage a picture |
|---|---|---|---|---|
| Siam 100.5345,13.7460 | 7.3 ms | 16.9 | 70 | 6.4 MB |
| Yaowarat 100.5095,13.7405 | 8.2 | 18.7 | 118 | 6.2 |
| flower market 100.4965,13.7411 | 7.6 | 18.4 | 68 | |
| village 98.3625,18.4980 | 2.7 | 7.0 | 19 | 2.5 |

By part, Siam / Yaowarat / market / village: animals 2.5 / 2.2 / 1.9 / 1.4 (flocks.js `race` and `chase` alone 0.6), traffic 1.9 / 2.4 / 2.1 / - (`update` in js/traffic.js leaves
1.3 MB a picture behind), E.stream 0.9 / 1.1 / 1.1 / 0.5 (`warm` 0.4), everything of play/ 0.8 / 0.9 / 0.8 / 0.5, of which the player's figure 0.5; people 0.5 / 1.0, folk 0.4 / 0.8,
transit 0.35, rail 0.34. Walker and camera together are 0.02 ms in the test course of feel.mjs.

## Done

| solid.js in Node, shapes + lists in arrays | before | after |
|---|---|---|
| Siam | 33.1 MB | 17.1 |
| Yaowarat | 24.4 MB | 8.7 |

(Chrome keeps shorter pointers: there both are smaller.)

- Copies of one thing that stand all over the city lay in 16 x 16 blocks however far apart: 3.6 km each, so 29,484 boxes were made for nothing in Yaowarat. Now as many blocks as it takes.
- The numbers of boxes, walls and triangles lie in shared long arrays, not each in an object of its own. 400,000 random shapes give the same answers to the last digit.
- What lies near is found by squares of a kilometre, not by going through 1,900 sources at each question.
- js/traffic/about.js: the cars near by without going through all of them, for vehicles.js and around.js.
- No Math.hypot in what runs in every picture (it leaves garbage behind; js/play/len.js), no lists made anew for boxes that move; `dice` (js/play/online/clock.js) without lists, same numbers.
- What is taken away: 480 m from the player before, 345 now.

Yaowarat, old and new in turn, half a minute each: garbage 5.8, 5.9, 7.0 MB before, 4.5, 4.1 after; play/ 1.12, 1.28, 1.24 ms before, 0.96, 1.03 after; the whole page 9.3, 13.8, 12.8 ms before,
10.7, 9.9 after: too unsteady to say more than "not slower".

**The player's figure (28 December, second round).** In js/play/hero/: `mixed` (bones.js) mixes poses in place, `Frame.bend` (pose.js) writes into the arrays of the last time, `grip`
(limbs.js) keeps the fingers it was asked for last. Old and new code side by side over 20,000 and 5,000 random poses: not one bit differs. Mixing 51 and 63 to 19 and 27 µs, bending with
both hands 17 to 12 µs.

| Yaowarat, Node, one run each | before | mixing | and bending, gripping |
|---|---|---|---|
| the figure (`pose`) | 0.44 ms | 0.31 | 0.28 |
| all of play/ | 0.66 ms | 0.52 | 0.47 |

What is left of the figure lies in some fifty small places, none above 0.02 ms.

**The packed page**, `bench.cjs`, walk in Bangkok, a minute each, old (ac82081d5, before the speed work) and new (555cdd4cb) in turn, three pairs. The new one holds what all
others did in the meantime too, traffic above all. Middle / slowest hundredth, ms:

| | old | new |
|---|---|---|
| phone | 13.2 / 29.4, 13.7 / 32.4, 13.2 / 25.4 | 9.6 / 18.0, 11.0 / 23.3, 10.1 / 20.1 |
| computer | 21.8 / 46.5, 17.3 / 34.8, 16.8 / 27.6 | 14.3 / 29.1, 15.4 / 31.6, 15.0 / 23.9 |

Goal 4 / 10: far off. The profile of the phone page (12.5 ms with the profiler on): 5.7 are three.js drawing (300 calls; 1.8 of it uploads), traffic 1.5, animals 0.8, people 0.8,
folk 0.65, play/ 0.64 and the camera 0.34, transit 0.35. Tasks over 50 ms: one or two a minute on the phone, none to nine on the computer.

**Rays and triangles** (shapes.js, `Tri.misses`): a triangle the ray cannot meet is told by its box, before the root. 3 million random pairs with 39,863 hits: the same answers. On
the bench's way 0.3 to 2.8 µs a ray before, 0.3 to 1.8 after; a picture's camera asks some dozens.

Of `ground` in solid.js (0.25 ms) three quarters are the animals asking (`under`, js/th/animals/world.js, nearly all from `bird` in life.js).

**What the figure and the rays throw away** (`ms.cjs CHECKOUT --go drive --garbage`, KB a picture, one run each; the tool's numbers waver by a tenth):

| | before | after |
|---|---|---|
| `of` in limbs.js | 239 | not seen any more |
| `cut` in shapes.js | 78 | not seen any more |
| all of js/play/hero | about 385 | 65 |
| the whole page | 1999 | 1602 |

`of` went up the skeleton with half a dozen lists for every bone, some sixty times a picture for two hands on a wheel. `cut` held a small function that shared two numbers with it: that
makes objects of them in every call. Numbers kept in the file itself (`let NX`) are objects too; they lie in a Float64Array now. At the wheel the figure takes 39 us instead of 72
(Node, three pairs). The same to the last bit: 17,360 poses (every vehicle, both bodies, all acts, swimming, climbing), 6,400 figures from files, 400,000 shapes with 23,576 hits.

**What is solid in a place made by hand** (js/play/places.js, soup.js; reported by `houses` with 16 to 18 ms in one picture). Reading a shape, putting it together, and packing and
handing it over were one job; now they are three, and the reading stops by the clock (2 ms) instead of after 3000 triangles. Lines are found by numbers, not by a text made for every
triangle; packing no longer goes through `from` with a function per number. Computer, software drawing, 131 shapes, all jobs together, one run before, two after:

| | before | after |
|---|---|---|
| the Grand Palace | 1096 ms | 558 ms |
| Yaowarat | 955 ms | 387 ms |
| packing alone, palace / Yaowarat | 326 / 218 ms | 37 and 57 / 30 and 38 ms |

(The second run after held an empty loop of 2 ms before each slice as a control, so its sum of all jobs does not count.) Slices of 10 to 19 ms still turn up in the lists, but the empty loop
shows them as well, up to 13 ms, a tenth of them over 4 ms: that is this machine, not the work. The longest slice on a real phone has not been measured.
The same walls and floors to the last bit: 400 random shapes, 655,001 walls, 696,829 floors.

**Shop windows at a distance** (`stock` in js/hero/facade.js): boards, gaps, figures and panels instead of flat colour, no more looks into textures. Whole picture in front of the glass tower at
night, software drawing, old/new in turn: 593/592, 614/799, 581/588 ms. The 799 did not come back in the other pairs; a real phone has not been asked.

**Who orders the 300 drawings of a picture on foot** (phone, Siam, straight on from the start, 600 pictures; `tools/dev/walk/calls.cjs URL`, new: counts and times every order by who put the
thing there, by pass and by name; nothing is really drawn, so it is the page's own work):

| who | orders | ms | thousand triangles |
|---|---|---|---|
| squares of the city, the far city, walls of the hero blocks (engine.js add) | 94 | 1.11 | 862 |
| small things of the hero blocks (js/hero/parts, kit, furniture) | 70 | 0.48 | 124 |
| ground, banks, water (engine.js) | 35 | 0.26 | 59 |
| traffic | 21 | 0.27 | 90 |
| railway (js/rail/shape.js) | 21 | 0.14 | 41 |
| passes over the whole picture | 17 | 0.16 | 0 |
| roofs (js/mod/rooftops.js) | 9 | 0.08 | 15 |
| people, folk, the player | 9 | 0.35 | 95 |
| ground and signs of the hero blocks | 8 | 0.22 | 163 |
| trains, boats | 7 | 0.15 | 27 |
| the rest | 17 | 0.38 | 117 |

All of render() 5.7 ms, in the orders themselves 3.6. No single one is dear (some 12 us each). What could be one: the 79 of parts, kit, furniture and rooftops, 74 kinds of which have under
2000 triangles in sight. Kinds of one shader differ in one number, `uRange`: as a value of each copy, with the shapes in one buffer, they could be drawn with one order a shader
(WEBGL_multi_draw, as js/th/kit/pool.js does). At most 0.5 ms are in it. In 169 changes of material 119 stay within one shader.

### The traffic's garbage (28 December; js/traffic.js, js/traffic/{sim,net,fleet,river,about}.js, two functions of js/hero/ground.js)

By `tools/dev/drive/same-pictures.mjs` (new: Siam in Node, everything that goes to the card added up, then who makes how much), KB a picture:

| | before | after |
| --- | --- | --- |
| on foot, 20 s, seed 7 (1300 cars) | 371 | 84 |
| on foot, 10 s, seed 3 (still warming up) | 508 | 126 |
| along Rama I at 50 km/h, 20 s, seed 5 (2000 cars) | 508 | 112 |
| the simulation alone, KB a step (827 cars) | 116 | 3.6 |

Of the 84, 27 are one job of js/traffic/express.js at the start. The slowest hundredth of the pictures there: between 4.2 and 7.6 ms before, 2.8 and 5.6 after; it wavers. In the browser at the
wheel (`ms.cjs walk --go drive --garbage`), the traffic's files together: about 250 KB a picture before, about 90 after; the whole page 1123 before, 930 and 873 after. js/rail/folk.js was
already done (fast/transit.md).

The proof: the sum of same-pictures.mjs is equal for all three drives, that of ms-sim.mjs for six (on foot, at the wheel, a player's car in the jam: `car` is new) of three runs each; each() of about.js:
80,000 questions, 4.4 million cars, the same ones in the same order.

What made it, for whoever looks for the same elsewhere:

- **A function that holds another one** makes an object at every call if the inner one uses anything of the outer's, even when it goes back in the first line. `tight(w)` had its answer ready and cost 16 KB a
  step; a `.every((b) => .. v ..)` inside a loop costs one object for each v whether it runs or not. So did `cut` of the triangles in js/play/shapes.js, for each triangle a ray passes. The rare part goes
  into a function of its own.
- **Something written over that was handed in** (`dt = ...` in step(dt)) stays an object: a `let` of its own.
- **A list emptied with `length = 0`** gives its memory back and grows again from nothing: count, and write over.
- **Numbers with a fraction handed to a function that is not built into its caller**, and the answer: a kept Float64Array. Functions of a module asked for through its name (`hero.inArea`) are never built in: take them out once.
- **A key of a Map worked out with Math.floor** is a decimal to the browser: `| 0`.
- **The first time a field gets another sort of value** (a whole number so far, now one with a fraction) every compiled function that knows such things is thrown away. `mould()` in js/traffic/net.js puts every sort into
  the first car, way, lane and street. At the wheel: 69 such throwings away before, 8 after.

## Tried and taken back

- **Sending only what differs between two materials of one shader** (in the place of `WebGLUniforms.upload`; 28 December). A picture sends some 6000 values for 169 changes of material, nearly all the same
  as before. Looking at each and leaving out the same ones: 4.3 -> 4.4 and 3.7 -> 3.6 ms, nothing. Knowing the differences of each pair beforehand: 4.2 -> 4.1 and 6.2 -> 5.7 ms (old and new in turn in
  the same page). Sending nothing at all would save 1.0 to 1.8, of which some 0.4 are pictures. And it is dangerous: who uploads a picture in the middle of render(), as the passers-by do, would leave a wrong
  one on the next wall. Two pages one after the other differ by more than this change; compare within one page.

- Solids only to 180 m instead of 300: half the memory and 1.4 ms less, but the milliseconds were animals that were no longer there: in the old city they settle only where solid.js knows the ground.

## Left

- The sources with their lists: about 10 MB + 12 MB in arrays in Siam (canal banks 4.6, water 1.6).
- The rest of the player's figure, about 0.3 ms: small arrays in motion.js, recorded.js and limbs.js.
