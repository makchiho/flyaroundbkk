# hero: the person you play

Folder `js/play/hero/`, API and agreements in `js/play/hero/SEAMS.md`. One skinned body made in code (no files are loaded), dressed from a
wardrobe, moved by code alone. The game already uses it: `js/play/index.js` imports `./hero/index.js` and lets it take the place of the passer-by.

## What stands and where
- `index.js` the API: look, place, pose, sit, extra, points, on('step'), getting in and out. Bodies come from a worker (`work.js`), eight are kept.
- `rig.js` bones, resting places, weights; `pose.js` rotations to matrices, `Frame`, `skinned()` for Node; `maths.js`, `shapes.js` distance shapes.
- `form.js` the solid of the trunk and limbs; `face.js` the solid of head and ears, strips round lids and lips, `FACE` = numbers of a face.
- `mesh.js` surface nets (`net`, `lines` with uneven steps), cut, mirror; `chart.js` flat coordinates with seams.
- `build.js` `make(look, detail, own)`: everything together -> typed arrays. detail 1 near, 0.5 friends, 0.35 and 0.2 passers-by (js/th/folk uses it).
- `thin.js` takes triangles away where the surface is flat, in all three poses of the cloth at once, until 35,000 are left (`MOST` in build.js);
  seams, borders, face, hands and ears are spared.
- `garments.js` cuts, `cloth.js` tailor -> hold -> follow -> drape -> follow -> takeBack, `falls.js` the three poses the cloth is dropped in (standing,
  arms raised, sitting). The differences are kept per corner as foldA and foldB, so folds change with the pose at no cost.
- `shoes.js`, `gear.js` (hats, bags, helmet, glasses, life jacket), `hair.js` (a close cap, locks over it, chains of soft bones, lashes).
- `wardrobe.js` OUTFITS, CHOICES, random(), cut() (shape), paint() (colours), pack/unpack in 16 bytes; `wire.js` a pose in 9 bytes.
- `goods.js` what the hands hold (phone, bowl, chopsticks, noodles, bottle, umbrella): the gestures write `mover.held`, `Person.shelter()` in index.js
  decides about the umbrella. `getin.js` the way through a car's door, both directions; `ajar(w)` there also moves the door in js/play/drive.js.
- `motion.js` `Mover.step()`: legs, balance, blending; `gait.js` the stride; `acts.js` gestures; `modes.js` air, swim, climb, sit, ride, down;
  `limbs.js` chains and grips; `soft.js` hair, straps and hems that lag behind.
- `shade.js` GLSL for skin with eyes, cloth, hair; `draw.js` materials, bones in a texture, a shadow map of its own, shadow on the ground and walls;
  `picture.js` little pictures for the menu.

## How to look at it
Node, no browser (pictures go to `$HOME/thai/shots`, set THAI for another place):
- `node tools/test/hero.mjs [-v]` feet that slide, joints past their limits, arms through the trunk, in 47 ways of moving; packing. A minute.
- `node tools/test/steps.mjs` the same while somebody plays (js/play/walk.js): stops, corners, about turns, taps; `node tools/dev/hero/steps.mjs -v` says when and which foot.
- `lit.mjs` (portraits in Node) is **out of date**: shade.js has moved on and it was not copied across. Judge light in the browser.
- `node tools/dev/hero/fits.mjs hero-x 1 all day market` outfits front and back; ids of OUTFITS, a number for random(seed), or `"{...}"`. `head`
  for heads, or a list of views as above (N=2 pictures across).
- `node tools/dev/hero/strip.mjs hero-x "{n:8,T:1.1,f:t=>({v:[0,0,-1.4]})}"` eight phases of a movement (NEW=1 makes the body again; do this once
  before `ride.mjs`, which reads the same body). `sh tools/dev/hero/acts.sh` gestures, roll, jump, climb, swim. `ride.mjs` all kinds of seats.
- `count.mjs`, `time.mjs`, `hairs.mjs`, `whole.mjs`, `lids.mjs`, `drape.mjs`, `slip.mjs`: one line of help at the head of each.
Browser, a page that stays open, so that a picture takes seconds (pictures in `~/thai/shots/OUT.png`):
- `node tools/dev/hero/stay.cjs &` once, then `R=1 W=420 H=520 N=4 tools/dev/hero/s.sh OUT "await(shot({wear:'day',v:1.3,t:1.6,yaw:200}))" ...`.
  R=1 loads the page again after a change of code. `shot({ wear, state, t, v, face, at, size, yaw, pit, h, fov, n, wet, look })`: see test.js.
- In the country: `stay.cjs 8812 &`, `PORT=8812 PAGE='index.html?still&n=1&at=98.774,7.74'`, and `take({...})` from `tools/dev/hero/city.js`.
  A place is brought in only while time passes: read `on` in the answer ("water" on a pier means it is not there yet) and take it again.
- If a picture does not change, look at its time first: a page whose body failed to build waits for ever and the old picture stays.
- `inout.js` in the country: into a car and out again, played by the game's own keys, as a row of pictures; the recipe is at its head.
- `swing.mjs OUTFIT SPEED` how far hanging hair leaves its place. `count.mjs 1 day,market` triangles by part.

## What has really been seen, and what never
All in software rendering, no real graphics card. Seen in the browser: walk and jog from all sides; all 13 outfits walking, front and back, and seven
random ones; all gestures; swim, tread water, dive, fall, lie, sit; scooter, tuk-tuk as passenger, jet ski, car; getting into and out of car, scooter and
tuk-tuk; stairs and slopes up and down (the steps themselves not drawn); standing at the longtail's tiller, the speedboat's wheel; night, rain, golden hour; face, ears, hats, laugh and teeth near; the whole game on Phi Phi and in Yaowarat at night in rain.
Climbing a ledge of 1.5 m; waving and a wai from the back seat of a tuk-tuk (`sit(ride, dt, seat, { act, look })`); the scooter in Yaowarat;
getting into all seven cars by the right door, one by the left (test page, single phases); eating, drinking, phone and photo with the things in the hands;
an umbrella coming out by itself in the rain in Yaowarat; old man and old woman (`look({ ..., old: 1 })`).
Into the saloon by either door and out by the right one, in the whole game in Yaowarat, at its own pace (single pictures of it).
Jogging up and down the steep stairs of a teak house in Chiang Mai (`x:-6905.9, z:2562`).
**Never seen:** getting out by the left door in the whole game; the umbrella through one's own eyes; climbing in the country itself; picture.js; hands on a bar from very near; phones; Windows; anything at the speed of play. **The cost on a graphics card has
never been measured.** `tools/test/heroglsl.mjs` compiles all six
programs, also in the variant for Windows, and forbids derivatives in branches (`apt-get install glslang-tools`). That proves the language, not Direct3D.

Measured: pose 0.05 to 0.4 ms on the main thread; making a body 1.1 to 2 s in the worker; near 35,000 triangles in every outfit
(five counted; about 44,000 before thinning, side by side no difference was seen). An umbrella adds 600.

Postcards: `docs/thailand/shots/hero-1.jpg` to `hero-5.jpg` (5: the umbrella in Yaowarat, full quality).

## Known faults, worst first
1. **Cost** on a graphics card is unknown; 2 ms is a goal.
2. **Hair**: tips of long hair are ragged from behind and it parts at the nape; no flyaway hair. (The hairline thins out now, because the cap stays
   above the skin until it has gone: `bare` in hair.js.)
3. **Points of light through straw** are in the shadow map (CAST_FS) but could not be made out in any picture: the holes are about as small as its grain.
4. Face: calm and alive (a faint smile that moves, blinking, glances), but the face is perfectly even.
5. Wet cloth was too much like latex and is rougher now; look at it at every lamp. Long hair wet is only darker, it does not cling.
6. A finger goes through the sling bag, its strap is twisted; straps of the life jacket are stiff.
7. Doors: van, bus and lorry have none that open, there one still glides through; from the left the hand does not reach the door it shuts. The hand of a
   woman in a tube skirt can stand in the cloth. No children, one kind of trainers. `old` is not on the menu and is not sent to other players.
8. The first body takes a second or two at the start; it could be kept in IndexedDB.

## Decisions, and dead ends nobody need walk again

- Pockets on the pavement: `tools/dev/hero/pockets.cjs` finds where somebody who walks straight on gets stuck and has to go back. Things of the survey that stand
  in the way are moved in `MOVED`, js/hero/ground.js, not in the data. Round the start at Siam (200 m, plan looked through, not every place walked) one was a real
  trap, the traffic light at Henri Dunant Road; the rest are fences one sees, the undersides of stairs, and gaps behind planters.
- Dressed always: the default is clothed, clothes come with the body, plain sports underwear is part of the mesh, no further detail under clothes.
  Every figure is clearly an adult. Pictures are made with clothes on. No badges, no real brands.
- Rotating bones only; no blend shapes. Lids, brows, jaw and corners of the mouth are bones. Lids close by turning round the ball of the eye.
- Skin under cloth is cut away (`slips`: sleeves leave more of it). Waistbands are pulled 8 mm in below a shirt (`tuck`). Cloth simulated while playing was
  not tried: too dear with several people; three draped poses and soft bones do it.
- One bigger mesh for head and body gave a coarse nose or too many triangles: head grid with uneven steps, strips laid round eyes and lips instead.
  The strips slip under the skin at their outer rings (`under` in face.js) and need the same reach of occlusion as the skin, or seams show.
- `lips()` in face.js and the outline of the lips in SKIN_FS are the same formula. Change both.
- The inside of the mouth (`inside()` in face.js) is a dark hollow and eight upper teeth drawn with the white of the eye; only near.
- Hats give way where a head is wider (`head`, `clear` in `turned()`), so no forehead comes through. Under a brim there is less skylight (`dark`).
- `tools/test/hero.mjs` also builds three bodies: a mistake in build.js once passed every test and left an empty page.
- Feet: planted feet are held in the scene and the leg reaches for them; on stairs steps are shorter. Slip is at most 0.81 cm in the test.
- Shadow of the body: the city's map is too coarse and is kept between frames, hence the map in draw.js.
- A flat-shaded Node picture makes any face look like a mask. Judge faces with lit.mjs or in the browser only.

- Antialiasing: once js/engine.js has `MARK`, every point writes where it was in the last picture (`came()` in draw.js, `WAS` in shade.js). Without it
  the old marks stay, so the warnings of tools/links.sh about MARK and wasVP mean only that it is not there yet. On foot `E.ride` is the body itself:
  ask `figure.rides`, not `E.ride.on`, whether somebody sits in something.
- Dark single facets on arms in the rain came from js/shade/rain.js, not from the skin: it takes whatever lies level for wet road. It now leaves out
  pixels that carry the mark of a person.
- From behind: `uReach` (how far each upper arm points forwards) and `uTwist` draw the folds of the back in CLOTH_FS; the trunk uses its place on the
  resting body, not the flat pattern, which is torn down the middle of the back. `heat` in index.js (sun, running, less in shade, rain and water) sweats the
  shirt through and makes one wipe the forehead. At rest: `hip` and `clasp` in acts.js; a hand in the pocket went through every shirt that hangs over it.
  Before and after in Yaowarat at 9:00, 17:30, 21:00: `docs/thailand/shots/hero-back.jpg`. The first six of OUTFITS differ from afar.
- Shaders: slopes come from `vE` (place as seen from the eye), never from `vP`, which has steps of millimetres 40 km from the middle of the scene: black
  specks. Whoever uses SKIN_FS, CLOTH_FS or HAIR_FS with a vertex shader of their own (js/th/folk/close.js) has to set it.
- The sleeve's flat pattern ends beside the armpit: `region()` in build.js and `seam` in CLOTH_FS know the same line; change both or a sawtooth shows.
- A film instead of single pictures: `tools/dev/hero/film.sh OUT ground|stairs [outfit] [from second] [seconds]`, six pictures a second from behind, with
  stay.cjs running. It showed at once what no picture had: shorts through the shirt when braking, legs crossed when turning (`docs/thailand/shots/hero-film.jpg`).
- Hands with things: `docs/thailand/shots/hero-hands.jpg`. An umbrella is clasped like a handlebar (`clasped`, `TUBE` in limbs.js).
- manners.js: at rest the player looks at people close by, longer while they speak, always in a conversation, and answers a wai with a wai (once per
  person in 40 s; not with an umbrella up, not walking, not in a scene). In a conversation they turn to the other one, greet, nod, smile with the mood
  of what is said, move lips and one hand while they speak (`play.tell('say', { you: true })`). While `play.lens` is there (photo mode) they turn to the
  camera, smile and pose, another pose after each picture; at a temple only a wai. The game is paused then: js/play/index.js gives time only to the pose
  of somebody who stands still. Pictures: `docs/thailand/shots/hero-talk.jpg`, `hero-photo.jpg`. `uGrin` draws the folds of a smile. It is a gesture of the body alone: players online do not see it.
- The grain of the skin comes from pore() in shade.js, not from the noise picture: that one does not meet itself at its edge and drew lines.
- The bright window in the eyes is laid in by hand (shade.js, "wet"); the clear part over the iris bulges only for the light.
- `mover.load`: the side a shoulder bag hangs on; that arm hangs outside it and swings less.
- Steep stairs: the next spot lies far above the body, so `tame()` in gait.js holds the foot to the body's height, from the first stair on; in motion.js
  the hips follow a foot that has just landed only little by little. Measure with `node tools/dev/hero/steep.mjs`; test.js draws stairs (`hill: 'steep'`).
- Ground at height 0 in Chiang Mai means old samples of the country: run tools/dev/setup.sh again.
- A test of getting in needs a body: without `play.hero` a mistake in the call of `sit()` stays hidden (it did; tools/test/getin.mjs has a stand-in).

## Who waits for what
- walk (js/play/index.js): nothing to change there. Needs to know that `play.act(name, seconds)` takes the names of ACTS.
- drive: `hero.sit(ride, dt)` with their seats, grips and pedals; agreed in js/play/garage/SEAMS.md. For the doors: `ride.hinge` (from the garage), `ride.way`, `ride.side`; getting
  into a car takes 1.7 s instead of 1.1 and one stands half a metre behind the seat (`door` in vehicles-specs.js), clear of the swinging door.
- people (js/th/folk): uses build, rig, shade, hair. Their two changes (own cuts, broader hair far off) are in this branch, word for word, so
  merging their branch may need a hand but no thought. Keep the names of uniforms. `body.old` 0..1 changes the shape; for lines and
  spots on the skin they have to give `-old` as the fourth number of `uFace2` (below 0 it is age, above 0 blush). One word in their shapes.js: `Shape` is exported.
- online: `extra()`, `pack` 16 bytes, `packPose` 9 bytes. hud: CHOICES, `picture()`.
- Lines in files of others: `lawn()` in js/shade/rain.js counts only colours at the height of the ground (a green shirt was taken for a lawn and
  left a dry patch round its wearer); `draw: []` in js/hooks.js; in js/engine.js the call of `hooks.draw` after the camera is fixed, and `camera.closest`.

## The next steps
1. Read the milliseconds on a real graphics card and on a phone. 2. Climbing in the country.
3. Tips of long hair. 4. Points of light through straw (perhaps drawn in SKIN_FS instead of the shadow map).
5. Menu pictures.
- The dark spot beside the neck was the neckline running back on itself (tailor() in cloth.js spreads the corners of every hem now) and the turned-in
  edge, which is a sheet that shows its FRONT: `within` in CLOTH_FS lets the day through to it.
- The thinned nape of HAIR_FS counts on `hem` (metres to the hairline): closed long hair (js/th/folk/mane.js) must give the way to its tips there.
- Portraits: `tools/dev/hero/portrait.sh OUT` (man and woman in four lights; SIZE, Y, TURN). It takes the clouds away: one stood before the sun on
  the test page and made every face look flat. Before and after: `docs/thailand/shots/hero-face.jpg`.
- `uneven()` stands twice, in face.js (shape) and in shade.js (paint): change both. `dim` in SKIN_FS is the painted shade of nose, brow and lip.
- A dark line that shows in every term of a shader is not the shader: it was the picture's own shading at the step where the neck lay on the chest.
- The head's net is laid out from the middle outwards; from ear to ear it covered half of one eye of the passers-by.
- Inside a temple at night the lamps are known only to js/th/kit/shade.js; `uRoom` (key.js, set in weather() of index.js) gives their light to the
  player and to passers-by close to them. It is one even warm light, not the lamps' real places, and stays off in other lit rooms.
- `S.holy`: on the ground of a temple no hand on the hip and no stretching, also without a camera.
- Lips stay closed in every smile; the jaw opens for talking and for a laugh (`smile` above .88). Teeth are drawn with the eyes, marked by uv 9.
- The fifth lamp of `lamplight` leans towards whoever looks, so that a face in the dark has form: a liberty, not where the lamp stands.
- Open: skin showing as spikes through the hairline of passers-by.
- With a monk (`who.role === 'monk'`, manners.js): nearer than 1.45 m the player steps back first (`input.back` in walk.js), then the deep wai
  (`respect`), hands folded (`fold`), a small smile, no gestures of speech, and the wai again on parting. Nothing is ever handed to him.
  Monks for a picture: Phra Singh, arrive at 6:24; they stay when the clock is turned on.
- Speech: jaw and lips in `talk()` of manners.js, counted from the beginning of the sentence; shut only between words.
- Open: a dot of hair at the temple under a fringe.
- Hairline of passers-by (mane.js): the cap stays `clear` above the coarse skin near its edge, and only what stands off further than the hair is thick
  counts as hanging. Faces of passers-by without the country: `PAGE=js/th/folk/test.html` with `s.sh`, then `S.cast([...])`.
- Shoes: `threshold()` in index.js takes them off under the roof of a temple hall (raised floor, roof on three sides) and leaves the pair there
  (left.js, cut out of the worn body by `pairOf`); they are on again after a second outside. `outfit` stays what was chosen, `wears` is what is on.
  Others' slippers beside the middle door: js/th/kit/slippers.js. Passers-by who wake up in a hall, and all who give alms, are barefoot (fit.js);
  whoever walks in from outside keeps their shoes. `docs/thailand/shots/hero-shoes.jpg`.
- Open, for the kit: on courts laid by `P.paving` in a part with `solid: false` feet stand on the land, 6 to 7 cm below the slabs one sees.
- For hair `turnA` is the way of the strands, not a fold: the vertex shaders (shade.js, js/th/folk/close.js) leave it out of the normal. With the arms up
  it had turned the normals round, a black hole at the parting.
- The life jacket is shaped over the shirt that is worn (`stands` in gear.js); what of the shirt lies well under it is left out of the body.

## Figures from elsewhere (new, no figure hung on it yet)

The people are to be stylized figures made as files by `heads`; faces, hair and skin of the present body are not worked on any more.

- `js/play/hero/bones.js`: `new Skeleton(bones, tall)` finds the bones by name (Biped, Mixamo, humanoid, and Hips/Spine02/Spine01/Spine), makes a
  resting body with the figure's own lengths (`.rest`, for `Mover` and `Frame`), turns recordings into poses (`.clip(pictures, rate, speed)`) and puts
  a finished pose on to their bones (`.take(frame)` -> `.m`, three rows of four per bone, which `Figure` can carry: at most 117 bones).
- `js/play/hero/recorded.js`: on foot with recordings, used when `mover.clips = { idle, pace: new Pace([walk, run]) }` is set. All else (gestures,
  looking round, seats, swimming, climbing) runs as before and lands on their bones.
- `tools/test/bones.mjs` (`--say` prints the numbers) walks stick figures. Seen by nobody yet: no picture exists.
- Next: the reader of `heads` -> `Skeleton`, a plain material, `PEOPLE` for the menu (js/play/hud/who.js), `whole()` and `pack()` must carry its `id`.
- Wheel, handlebar and a ledge are in that test too. Stairs with recordings are tried with numbers only.
- The monks of `blessing` (js/th/folk/scenes.js) kneel, with a robe cut to the knee (`kneels` in fit.js); docs/thailand/shots/hero-monk.jpg.
- `tools/dev/hero/climb.mjs` draws the way up on to a ledge without a browser.

## Whole figures out of files
- `hero.look({ figure: 'shirt' })`, `'blossom'`, `'blouse'` or `'office'` (`man` and `woman`, in jackets, are gone: `SENT` and `known()` in figures.js turn them into
  shirt and blouse, and what is sent to others is the place in `SENT`, so nothing in it may move): person and clothes are one, read from js/th/humans/files/ by `figures.js`, lit by `shade-whole.js`. Every other movement of the player works on them unchanged. `PEOPLE` in `figures.js` puts them into the menu, where they take the place of the two bodies made here; take that word out of the exports of `index.js` and those are back.
- `node tools/test/figures.mjs --say`: recordings against the file's own way of reading them, slip and depth of the soles from 0 to 6 m/s.
- On the stage: `await shot({ wear: { figure: 'shirt' }, v: 1.4, t: 2 })`. In a street: docs/thailand/shots/hero-man-street.jpg.
- `pack()` carries the figure: bit 4 of the first byte, its number in the second. FIGURES only grows at the end.
- Their pictures for the menu are cut from the stage: js/play/hero/people/.
- Helmet: a thing like those in the hands (`HELMET`, kind `helmet` in goods.js), on where a seat has `helmet: true`; the hair is pressed into its room by the corners' program. Lids and socks are only colour, laid over the picture in `shade-whole.js` (`over`); where eyes and shoes are painted stands in FIGURES. `eyes` there also has how far forward the face goes, or hair in front would be painted as lid.
- `arms` in FIGURES: the upper arms hang that much closer than recorded. From 3 m/s up `sprint` is mixed in, a real run of 5 m/s, played 1.2 to 1.3 times as fast at a full sprint.
- Tried in the browser as a visitor: the page "Character", all three, close, walk; saved choices of before (`who: woman, wear: temple`, and ones that no longer exist). In the game (`inout.js`): car, tuk-tuk and scooter, in and out.
- The menu has blossom (first, so the default), shirt, blouse, office; `man` and `woman` in their jackets stay in FIGURES for others who still send them, and what was kept as `man` or `woman` opens shirt and blouse. `arms` below 0 keeps her hands out of the flared hem.
- The player loads 0.77 MB before the first step (blossom: corners, colours, masks, `moves-player-*` with the five clips used here). The relief, 0.14 MB, is
  fetched in `paint()` of draw.js once the city is idle, at the latest after 600 pictures; until then `FLAT` stands in.
- Nothing of that is fetched before somebody lands or gets on something: `dress` in js/play/index.js. `init({ later: true })` puts nothing on by itself.
- Through one's own eyes (`uBare`): the neck is drawn together at its root (`uNeck`, a lid on the hollow clothes), hair goes by its mask, and `ready()` in
  draw.js moves the body back until its eyes are where the camera is (aboard a train that looks from the middle of the body), except in a vehicle of one's own.
  Who looks back over a shoulder would see the closed collar from above: there the body gives way forwards (`back`). At about 95 degrees a fold still shows.
- hero-six.jpg: the four at 1.5 m in Railay, Doi Suthep, Patong, Bangkok by lamplight, there in the rain, and Chiang Mai in the rain.
- At night `settled()` in shade-whole.js takes a part of the lamps' tint off skin (most) and cloth, or skin beside strong lamps is flat orange.
  The hall's own light (`uRoom`) gives way as far as `shines()` in js/th/lamplight.js says that lamps light one: by distance and by brightness (hero-hall.jpg).
- `swim.js`: swimming clothes without a file: the corners of a whole figure drawn in to a body, painted by `suited()` in shade-whole.js (colours: `suit` in
  figures.js). `change()` in index.js: on when somebody swims in the sea, off 20 s after coming out, in a temple or by the wardrobe. Sea is water at
  sea level that goes on in 5 of 12 directions at 250 m or 7 at a kilometre (`sea.js`), outside the old map of Bangkok; a river takes one as one is. One ducks under with the first
  stroke (`duck`) and has changed when the head comes up. Made in small steps near the shore (`sew()`), about 200 ms in all, no step longer than 8 ms.
  Its first step divides wide triangles (`dividing()` in mend.js), so the swimming body has corners, bones and an index of its own.
  Whether a dark place is hair or a fold of the old collar the mask does not know: see `scrap` in swim.js and `nape` in shade-whole.js.
  Weak: a faint line at the woman's ankle, small notches in her hem, a nick where the men's chest meets the arm.
- `mend.js` `wrists()`: the hands were set into the arms with a step; on bare arms it lies up to 11 cm before the joint (`wrist` in figures.js).
- Handlebars at full lock: the trunk leans and turns, the shoulder comes forward, at last the hand slides along the bar (arms in modes.js).
- Fins only for whoever has feet: the businessman keeps his shoes on.
- `snorkel.js`: mask, snorkel and fins, cut to each whole figure from its corners; put on with the first dip in the sea within a reef of
  js/th/animals/sites.js (`masked` in index.js), off on land; at rest under water the body hangs nearly level (`drift` in modes.js); no mask through one's own eyes. The pane has no glass (hero-dive.jpg).
- For passers-by out of files, ready to take over (skin that stays skin under strong lamps): in js/th/humans/shade.js put `TINT` of shade-whole.js before
  `styledLight` and end it with `return settled(c + key(alb, M, V), alb, texture2D(tMask, uv).g);`, then take `TINT`, `LAST` and that replacement out of
  shade-whole.js, or it is done twice.
- After a change of when something is made also run `tools/test/shaders.mjs`.
- Hands: `recorded.js` lays a relaxed `grip()` over the recorded fingers, which hang flat with the thumb ahead.
- Barefoot in temple halls: `paint(shut, unshod)` swaps the index for `whole.barefoot`; figures without feet of their own (man, office) get socks.
- Steep roofs: js/play/soup.js makes walls of slopes steeper than 53 degrees, so in the middle of a central Thai hall a look straight up finds the sky.
  `gabled()` in index.js looks slantwise; tried over the whole ground of the Blue Temple: exactly the hall, nothing outside. Picture: hero-temple.jpg.
- Rain: `WET` in `shade-whole.js`, by the masks: cloth dark, hair and skin shine; put into the light of js/th/humans/shade.js by its words like the lids (tools/test/heroglsl.mjs watches). Pictures: hero-rain.jpg; night was looked at in Yaowarat too. Friends: hero-friends.jpg; beyond four at once or 32 m js/play/online/others.js draws a passer-by in other clothes.
- Eyes: the painted ones are some fifteen dots wide, in pieces all over the picture, so nothing can be shifted in it. `EYES` in shade-whole.js draws
  them anew within 8 m, from `iris` in figures.js (corners, lashes, iris; measured on the picture projected from the front) and `uLook`; lids are part of it.
  `gaze.js` says where they look: rests, jumps, a face eye by eye with looks away, the head later and less, more blinks on wide jumps. Plain numbers, no
  three.js, no bones: the crowd can have both. Whom to look at is `manners.js` (also the camera close by, `watched`); in a story the other one is
  looked at, but whether they look back is part `people`. The wardrobe shows cards only, there is no close view in it.
- `FACE` in shade-whole.js mends what the painting left, by place in the pose of the corners (`face` in figures.js): hair painted on the forehead, the line of
  a mouth, the ragged edge between neck and an open collar (what is further from the middle of the neck than it is thick is cloth). The young man's chin ended in an
  edge: `chinned()` in mend.js divides it (22 corners more) and draws it round; its relief goes, which was made for the old slopes. The businessman's
  jacket ends on his shirt along one drawn line (`lapel`), hers on the skin (`bare`). Cheeks and jaws get even slopes (`jaw`) from `smoothed()`. In swimwear every
  sleeve gets a new end from `cuff()` in swim.js.
- Swimming clothes (swim.js): corners in one place stay together whatever they are marked as (figures.mjs checks it); arms are divided finer, or the hem of
  the old sleeve shows as a step; men have a stand-up collar with a drawn edge (`neck`). Under the
  arms the old shirt was open, `lining()` closes it. The businessman in swimwear has 20,880 triangles, the most any figure may have.
- Bare arms under short sleeves hung partly on the trunk and came out in points at a handlebar: `elbows()` in mend.js.
- The young man's head once had a beard: `stubble` (hair runs out before the ears) and `olive` (skin of the jaw) in shade-whole.js.
- `sea.js`: sea or river, by water at the height of the sea all round; `node tools/test/hero-sea.mjs --map` shows it on the real tiles. A river 400 m wide and
  more counts as sea (the last bend below Krabi, the Kraburi at Ranong).
- Weak: on men in swimming clothes a nick at the edge of the chest in profile. Not the
  radius of that sleeve and not the bones: both tried.
- Missing: the businessman's socks in temples have the shape of a shoe; the pair at the edge of the floor (`pair` in FIGURES: its colours, read off their pictures; `sill()` in index.js: where) is a pair of trainers of ours, also for the businessman.
- The movements are recordings under the MIT licence: js/city.js names them in the credits, and LICENSE.txt stays beside the files.

## Going down low
`crouch` up to .5 is the stoop of someone who sneaks; from there to 1 `recorded.js` goes down into a squat: hips lower and farther back (`squat`),
knees up in front between the arms, forearms over them. Creeping, the hips stay behind the feet, or the hind knee would have no room, and the feet are
hardly lifted. Knees touch the front of the shirt a little when standing still in it.
