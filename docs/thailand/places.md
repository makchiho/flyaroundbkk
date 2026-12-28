# Famous places by hand: brief for the eight builders of the second wave

Read first: `docs/thailand/BRIEF.md` (all of it), then `js/th/README.md` (how a place is written).

Someone who knows the place must recognise it at once, from afar, from the gate and standing in front of the altar. That is decided by proportion, plan, silhouette and by the two or three things everybody remembers: get those exactly right, then the ground people walk on, then ornament.

## Plan and proportion come from data
`python3 S/tools/plan.py LON LAT RADIUS out.png [--yaw Y]` draws the real ground plan of any spot from the open map in about ten seconds: houses, paths, walls, water, names, with a grid in the metres of your place (use the same yaw as in place.js, so you can type the numbers into build(P)); out.json has every outline and the heights of the land. Put every building where its outline is. Heights of towers, number of tiers, bays and steps, colours, materials and years come from your own knowledge and from open sources you may read through the `web-fetch` agent (Wikipedia, Wikimedia Commons descriptions, UNESCO, Fine Arts Department pages); note what you relied on in a comment at the top of index.js, one line. If you do not know a number, work it out from the outline and say so; never invent facts for `about` texts. No Google Maps, Street View or other people's 3D models.
Works by living artists (white temple, clock tower, Sanctuary of Truth and so on): your own model of the building as seen from outside, no copies of murals or single sculptures. Real shops and hotels appear in the plan with their names: build the houses, never the names.

## Looking at it
- `node tools/sketch.mjs PLACE out.png "look(...)" "eye(...)"` takes 2 to 4 seconds, needs no queue: do nearly all your looking with it, from the height of a walker's eyes as well as from above.
- Pictures with materials and light through `S/tools/page.js` (js/th/view.html) for day, golden hour, night and inside; then the whole country round your place with `S/tools/render.js`. You have the machine to yourself: look often.
- The first view: `arrive` in place.js says where a visitor stands first. Say there too what they came to see, a few points on it in metres of the place: `arrive: { x, z, yaw, see: [[x, y, z], ...] }` (a fourth number: how far round the point still belongs to it, 4 m if left out). `node tools/test/firstview.mjs PLACE` then tells whether a board, a roof, a tree or a crowd stands in the way.

## What belongs to a place
1. The buildings, walk-in where one walks in in reality; the altar; courts, walls, gates, steps. Everything can be walked on and bumped into (`solid`).
2. The ground: pads, paving, grass, ponds; trees where they stand in reality (a bodhi tree is a bodhi tree). `clear` so that no house or tree of the map stands inside yours.
3. Life: lamps, floodlights, stalls, people who visit (`P.crowd`, `P.walk`), bells and lanterns that move, points one can use (`P.point`) with one or two true sentences.
4. From afar: level 0 must already have the right silhouette and colour, because it is seen across a valley.
Budget of the README. No royal portraits or emblems, no mention of the royal family (say "built in 1345", not by whom, where it cannot be told otherwise). Temples with respect.

## Order and hand-over
Build your places in the order given, each to the end before the next: better four that are right than eight that are sketched. Commit after each place (never `js/th/list.js`, never anything in `js/th/kit/`: tell the lead when something is missing, ugly or wrong there, short and once). After your first place, and again when all are done, send the lead a message of a few lines: which places are ready, the paths of the pictures, what is still weak.
Your last report, under 300 words: what stands, what is weak or guessed, triangles per place at levels 0 and 1, what others need to know.
