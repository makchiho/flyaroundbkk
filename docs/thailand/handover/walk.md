# walk: the game loop, being on foot, the camera, and what is solid

Branch `th/walk` (here `walk`). `S` is `$HOME/thai`. Read the heads of js/play/index.js and js/play/solid.js first: the contract is there.

## What stands, and where
- `js/play/index.js` modes map, fly, foot, drive (`play.mode_`, `play.enter`), what one can use (`play.use`, `play.spot`, `play.offer`), events
  (`play.on`, `play.tell`), remembered place (localStorage, country metres), whistling for the flying tuk-tuk and boarding it.
- `js/play/solid.js` ground, push, ray, near, moving things, water, `homes()` (houses with rooms take the place of their plain box), `holy`
  (grounds of temples: nobody climbs there). Country metres inside, scene metres at the door.
- `js/play/cells.js` a cell of the generated city becomes boxes, outlines, decks, stairs, trunks, in 8 x 8 blocks as the player comes near.
  `shapes.js` the solids themselves. `soup.js` triangles of a modelled thing become walls and floors, in slices.
- `js/play/places.js` everything modelled by hand: listens to `hooks.shape`, `hooks.copies`, `hooks.props`. Of a place drawn twice (plain from
  afar, fine near by) only the one on show is solid; names in the pattern `AIR` (glow, water, crowds ...) never are.
- `js/play/walk.js` the body: walk, jog, sprint, jump, fall, ledge, bench, swim, dive, knocked over, walking to a door; `pavement(x, z)`.
- `js/play/camera.js` over the shoulder, first person, calm option, free of walls. `js/play/around.js` who and what is near.
- `js/play/whistle.js`, `landing.js` the flying tuk-tuk on the ground: finds room, comes, waits, takes you up.
- `js/play/stage/` the game on a small stage of blocks without the city, for page.js.

Lines of this part in files of others: js/engine.js (`hooks.water`; `hooks.shape` called in `stay` with the mesh; `g.heir` in `thin()`; near plane
in a close view), js/hooks.js (water, shape, props, copies), js/props.js, js/temples.js and js/lm/{oldtown,aphiwat,chatuchak,pho} (`hooks.copies`),
js/mod/skywalk.js (stair heads opened in the balustrade), js/rail/shape.js, js/mod/bird.js (`from`), js/traffic/sim.js (cars give way), js/mods.js.

## How to look at it
Without a picture, from the root of the checkout, in seconds on a free machine:
- `node tools/test/solid.mjs` strolls through Yaowarat and Siam: never in a wall, never through a bridge.
- `node tools/test/walk.mjs` the body on a small stage, then Yaowarat, landing places, the river.
- `node tools/test/hills.mjs` the same on slopes (Doi Suthep, Chiang Mai). `soup.mjs` triangles to blocks. `play.mjs` all changes of mode.
- `node tools/test/places.mjs` one can walk up to the skywalk and into the courts of Wat Pho. With `SITE x z reach step` it prints a plan of all
  that can be reached on foot from there (a digit is the height in metres, blank is wall) and lists drops of more than a metre. SITE is one or
  more of js/lm/*, skywalk, mbk, paragon, square, central ...: `node tools/test/places.mjs pho -4090 -170 175 2.2`.
- `node tools/dev/walk/solids.mjs sites=pho at=-4090,-170,1,12,0.5` a close map; `line=` tells why a walker is stopped.
- `S/tools/links.sh walk` imports without an export.
- `node tools/test/page.mjs 100.5095,13.7408,120,60,22,8` the whole page on a card that draws nothing. It came with the last merge and has not
  been run on this branch: the machine had no room for it. **Run it first.**

With pictures:
- stage: `node S/tools/page.js walk S/shots/walk-s1.png js/play/stage/index.html --n 3 --w 560 --h 360 --max 240 "await put(0,3,90);await go(.5)"
  "await go(1.2,{move:[0,1]})" "await put(0,-4,90);await go(1,{move:[0,1]});await go(2.5,{use:true})" "play.whistle();await go(5)"`
- city: `node S/tools/play.js walk S/shots/walk-3.png --at 100.5095,13.7408 --hour 16.8 --w 640 --h 360 --n 5 "map=24,1; 3 w; shot=run;
  js=return play.whistle(); 3.2; shot=comes; 2.4; shot=stands; 3; shot=aloft; js=return play.mode"`. `map=` and `js=` cost nothing.

## Seen, and never seen
- Seen in the page: two early runs in Yaowarat, with a passer-by as the body, before most of what is listed above.
- Never seen in the page: the modelled body, sitting, swimming, whistle and boarding, getting into a vehicle, the hand-made places as solids, the
  stage page, any place outside Bangkok, night, rain, the first person view, phones; nor that the old views of the page are unchanged.
  Two jobs for this were still waiting in the queue and were given up for the move; the commands are the two above.
- Proven in Node only: everything the tests name. Plans printed and read by eye for pho, palace, arun, oldtown, asok, stadium, yaowarat, Siam.

## Known faults, worst first
1. The whole city has not run once with everything merged: one run ended because the machine had no memory left. Expect surprises.
2. Narrow sois: of 24,466 points of car lanes in small sois of the old town 1,995 lie in a wall or a post (453 places, 1.5 km round Yaowarat;
   counted by `drive`); on larger streets about 100 of 13,700. Not looked into. Suspects: outlines of houses over the lane in the data, lamp
   posts and trunks put on narrow pavements. Cars that leave the lane graph get stuck there; walkers slip through.
3. `cells.js` clashes with branch `houses` (`house()` there reads js/th/houses/rules.js). A solved version was made at the merge into the main
   branch: take that one, do not solve it again. Then add a stroll to solid.mjs which a near house with rooms must stop, and one through its door.
4. Copies in js/lm are solid only where `hooks.copies` is called (oldtown, aphiwat, chatuchak, pho, temples). silom, river, bridges, elephant,
   chatuchak, aphiwat, lumphini and shrewsbury have had no plan printed since the rule of the one on show.
5. The plans of the palace and the old town are coarse (step 4 to 5 m): single closed gates may hide there.
6. The box of a skywalk or temple wall is up to 0.4 m thicker than the drawing; a camera in a narrow gallery comes very close.
7. `isHoly` covers pho, arun, palace and the 1500 generated temples (22 m round each). New temples in js/th must add their own box to `solid.holy`.
8. Reactions of people: they step aside and cars brake and hoot; dogs and pigeons do nothing here.

## Decisions and dead ends
- Not one mesh for collisions: a grid of 2D shapes with heights is quicker and runs in Node. Triangles only pass through `soup.js`.
- `thin()` in the engine throws the original geometry away when the packed copy arrives; the solids listen for that, hence `g.heir`.
- `AIR` needs word boundaries: `sky` once removed the skywalk.
- A thing drawn twice cannot be told by its name; the visibility of its mesh is asked twelve frames apart, within 120 m.
- `play.enter('fly')` from foot whistles first; asked again, or with `sudden`, it goes at once. Leaving the tuk-tuk leaves it standing.
- The first cell-shaped maps by eye found more faults than any picture: closed gates, stairs behind a balustrade.
- Random strolls are seeded. Anything two players see alike is a pure function of place and js/play/online/clock.js.

## Between the parts
- For `drive`: `push(..., me === false)` and `ground` with `out.fixed` ignore what moves (a vehicle stood on its own box). It owns drive.js,
  vehicles.js, wheels*.js; seams in js/play/garage/SEAMS.md. Getting in is shared: walk to the door here, the seat there. Not yet seen together.
- For `hero`: state goes over by `hero.pose(state, dt)`, `hero.sit(ride, dt)`. Still to tell: `seat` (height of a bench under the hips) and a wish
  for an act `whistle`; unknown acts are ignored.
- For `hud`: it reads `play.offer`; events `whistle` and `board` are new; the button "fly" on foot should say that the tuk-tuk is coming.
- For `houses`: `solid.homes(cell, name, { boxes, rings, solids })`, rows of 8 numbers, `null` makes the house plain again.
- For whoever builds a place: things added with `stay` are solid by themselves; copies need one line `hooks.copies`; a kit in js/th should be
  checked with a plan before anybody asks for a picture.

## The next ten steps
1. Run page.mjs, then the stage page, look, repair. The stage takes a minute and shows body, bench, ledge and whistle.
2. One run in Yaowarat with everything merged, then one in Chiang Mai's old town (98.9931,18.787), small pictures. Read the log for errors.
3. Lanes in walls: list the 453 places, group them by cause, repair the two or three causes in cells.js.
4. The `houses` merge, a stroll through a door and up the stairs.
5. In and out of a tuk-tuk, a scooter and a boat with `drive`, seen from the chase, bonnet and inside views.
6. Eye level at Yaowarat, Tha Tien, the Siam skywalk, a soi in Thonburi, a roof: day, golden hour, night, rain. List what looks wrong at 1.7 m.
7. Camera in alleys, galleries and under eaves; first person; the calm option on a phone.
8. Plans for the sites of fault 4 and for every place in js/th.
9. Dogs that get up and trot off, pigeons that fly up, a vendor who looks: cheap, and seen in every street.
10. Old views of the page side by side with the live site, and the cost of a step in ms on a free machine.

Postcards to aim for: 1. golden hour in Yaowarat, low over the shoulder in a side street, steam and signs in front, the sun at its end.
2. Night rain on the skywalk at Siam, neon in the wet deck, a train coming in. 3. Close: sitting on the river wall at Tha Tien, feet over the water,
Wat Arun beyond.
