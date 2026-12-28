# hud: everything between the player and the world

State of branch `th/hud`. What the parts agree on is in `js/play/hud/SEAMS.md`: read that second.

## What stands
Nothing here imports `three` except line3d.js, so most of it runs in Node. All words are in say.js, English and Thai. Style: `play.css`, in the manner of `style.css` (Kanit, white letters with a shadow on the picture, thin lines, pink `--lit`, a box only round lists).

- `js/play/input.js`: keys, mouse, gamepad, thumbs, tilt -> `play.input`, once a frame. `onHand('menu' | 'map' | ..., f)` for what is not meant for the world.
- `js/play/map.js`: the country map (pan, zoom, search, cards, pins, Go there, Take me there). `js/play/route.js`: the network, A* from both ends, words at the corners.
- `js/play/hud/`:
  - `index.js` ties it together, ten times a second for words, every frame for the maps and the line. `hud` is what others may use.
  - `screen.js` (what is written), `touch.js` (thumb stick, buttons by activity, tilt), `mini.js` (round map), `line3d.js` (the way on the road, light at the goal), `over.js` (names and bubbles in the world)
  - `ink.js`, `relief.js`, `atlas.js`, `squares.js`, `ink-worker.js`: the map, painted in squares of 256 in the helper. First without hills and borders, a moment later with them
  - `desk.js`, `desk-worker.js`: the desk that looks things up: route, where am I, search, what is near. `nets.js`, `roads.js`, `areas.js`, `known.js`, `finder.js` read `th/net`, `th/areas.png`, `th/places*` and Bangkok's `data/`
  - `way.js`: the goal, following, asking again. `jobs.js` + `jobs-data.js`: rides, deliveries, 13 time trials, postcards, no page in it. `finds.js`: things to find at the famous places. `todo.js`: ties these to the page, stamps too. `thailand.js`: 77 provinces, famous places
  - `menu.js`, `panels.js`, `panes.js`, `rooms.js` (together, clothes, stories, trains and boats), `photo.js`, `start.js` (Walk, Drive, Fly), `save.js` (all that is kept, on the device only)
  - `dial.js` the radio as a tuner's glass (strip, words beside it, page of the menu); `wishes.js` the seven places of the day beside the map of the whole country
  - `story.js` draws a mission (`hud.story`), `talk.js` an answer box, `folks.js` other players and what people say
- `tools/hud-test.html` + `.js`: the interface over a still picture, `tools/hud-shots.mjs` takes pictures of it. `tools/dev/hud/`: my scripts, see below. `live.mjs` visits the real page as a visitor does, `thumb.mjs` tries two thumbs on the test page (ten seconds).

## How to look at it
```
node tools/test/{finds,words,jobs,route,find,taxi}.mjs      # seconds each. taxi: rides and deliveries in Bangkok's real streets, from first look to fare
S/tools/links.sh hud
tools/dev/hud/shots.sh a cm ask card                        # the test page: names of all 22 pictures are in the file -> S/shots/a-cm.png ...
tools/dev/hud/play.sh b "" --at 100.5095,13.7408,90 --hour 17 --w 960 --h 540 --n 4 "1 w; js=hud.goal(-3000,-100,{en:'Wat Pho'}); js=await new Promise(r=>setTimeout(r,3000)); 1 w; shot"
node tools/dev/hud/maplook.mjs DIR "cm,-168200,557400,32,800,560" && python3 tools/dev/hud/maplook.py DIR cm   # the map without a browser: name,E,N,metres a pixel,w,h. 20 s
node tools/dev/hud/{desk,far,trials,areas,gather}.mjs       # the desk with real files: search, long routes, time trials, borders, squares
```
`play.sh` exists because `?still` (render.js, play.js) leaves the interface out: it starts it by hand. `?still&hud` works as well. The test page has no `three`, no line on the road and no real modes.

## What has been seen, and what never
In the visitor's own page (`live.mjs`, 800 x 450 and 390 x 844@touch): the opening flight with Walk, Drive, Fly, Anywhere; Walk and what follows; Drive on a phone, pedal held, upright and sideways (`hud-phone-upright.jpg`, `hud-phone-flat-thai.jpg`), all of it in Thai; Anywhere, a place chosen, Walk, and the arrival on Doi Inthanon at 4 in the morning.
In the real city, stepped by `play.sh`: on foot and in the tuk-tuk, dusk and noon, with street name, small map, corner, offer, speed, radio, stamp and the line on the road; by scooter in the bends of Doi Suthep, morning.
The first story speaking over the opening flight, phone upright and sideways; Walk while it speaks.
On the test page: wide, phone upright and sideways, foldable: every page of the menu but Clothes, Stories, Trains and boats; mission box, choices, notes, title, result card; slip, stamp, phrases; the map near and far.

**Never seen by anyone**: photo mode, Clothes, Stories, Trains and boats with their real parts; the postcards in the passport; the ring at a goal from close by; the first bright seconds after a jump by day; a tablet in the real city. No radio was ever heard here. No real thumb, gamepad or tilting phone: two thumbs were only imitated by `thumb.mjs`. Never run on a real graphics card.

Proved in Node only: jobs from start to finish, directions, search, finds. Cost of the main thread in the real city, driving at 80 km/h with a route, 600 frames on a machine without a graphics card: 0.37 ms on average, half of the frames under 0.1, one in twenty over 2.2, the worst 7.7 (goal: 4). The line and the light: two draw calls, about 400 triangles.

The first minute in the running game (START as it is): 390 x 844 English from the opening to the stamp, 1280 x 720 Thai with keys as far as the ride. The arrival itself was seen only with the tuk-tuk put down 40 m before the shrine by a script. A careful automatic driver was not yet at Siam Square after 157 s of the game's time (it never passes a queue and got caught at the corner), hence the rule with the red light, seen after 13 s of driving. Drive at 390 x 844 from the press to the stamp and the buttons coming one after the other; there the script does not steer. All three stories begun from their pictures at 390 x 844.
Never seen: the first minute with a gamepad, the hint for one's phone held sideways, the province's stamp after going on from a sight. Seen after far jumps: the names of Ko Lipe and Kwan Phayao, the cloud without keys, the stamp Kwan Phayao.

## Known faults, worst first
1. Nobody has played it with their hands.
2. After a jump: see the veil below. On a real machine nobody has timed it. By the shared clock it may be night there: a new player who jumps at 4 in the morning sees little.
3. The small map may be empty for a second or two after a far jump, until the first large square is drawn.
4. `play.jump` cannot be judged with `play.sh`: it steps the game without fetching land while it waits. Start there with `--en` instead, or use `live.mjs`.
5. While the sound is off the radio still says what would be on; turning the knob switches the sound on.
6. Islands: no way over water. Bangkok to Ko Samui says "No road leads there" and shows a dotted line. Ferries are known to `transit` and should become roads of the network.
7. A lone English line at finds when the language is Thai, where a place gives `about` as a plain string (`{ en, th }` is read too; kit was told).
8. Where a fine land tile is missing the map falls back to the far picture: soft, with a straight seam. It heals as tiles arrive.
9. Highway numbers with Thai letters (มส.4024) stand in English sentences. Some U-turns in the long routes look doubtful (Betong, km 117); not looked into.
10. The first question for a long route reads the main network: about 1 s of the worker's time, later ones about 0.2 s at most.
11. `th/` is not copied by `tools/build.mjs`.

## Decided, and dead ends
- "Get on" or "Get in": an offer with id 'in' brings `astride: true` for whatever has a saddle; `play.vehicles.astride(id)` knows (two wheels, samlor, jet-ski).
- Pins of FAMOUS (thailand.js) were once written from memory. `node tools/test/pins.mjs` holds each to its place in js/th/list.js: 300 m, islands their own size.
  Those without a place were compared by hand with the names of th/places. No name found there, so unproven: `phae-mueang-phi` (the health station of its subdistrict, Nam Cham, is 2.7 km to the east).
- 'mae-salong' is the tea hills as modelled, by Ban Klang. The village itself (Wat Santi Khiri, school, tea market) is 3.7 km further west, at 99.626, 20.165.
- One thing to read at a time: a passing line and a stamp never show together, on any screen; whichever comes second waits (`held` in screen.js). On a
  phone held upright the line stands under the small map, off the player's head, and the words of a task step aside for it (a task may last a quarter of an hour).
- The opening (start.js): whoever has begun no story sees three of them as pictures (names, lines and pictures from `js/play/missions/openings.js`, which imports nothing), the first larger and with its line, and Walk, Drive, Fly, Anywhere small below. Whoever has begun one sees the word Story first, which goes on with it. Nothing is dim: what is pressed too early shows its progress in itself and is done when it can be.
  A picture starts its story with `play.story.start(id, { again: true })`: without `again` the two side stories are closed until `bkk/stool` is done and nothing would happen. While the far place loads, `meanwhile()` keeps the picture over the dark with its progress, until the clock of the story runs.
- Where one stands first after choosing a province (arrive.js): `FIRST` (number of the province -> famous place or point) and `SPOTS` (famous place -> better point). Only walkers; the map's point does not move; the card says "You start at …". `eyes` judges the arrivals of all 77 and changes these two tables. Each entry was seen by hud on arrival; Chanthaburi, Bueng Kan, Rayong, Si Sa Ket, Yasothon, Suphan Buri are left out on purpose: seen bad, or not to be judged here.
- The loading screen: the script in index.html draws `#loadSay` and `#loadRun` and reads `#loadText`, into which js/main.js writes (others read it too: leave its form "words, 42%"). First 30 %: files that have arrived, measured on the packed page (3.6 MB). A failed js/main.js, no internet and a slow line have their own words. Try it: a packed page behind a server with gzip and a throttled line.
- Words of the first minute: "Walk to the tuk-tuk" until its button is there (six metres; said again from twelve), "Hold the pink button to drive" until it rolls.
- On the start screen a touch on the picture does nothing (js/ui.js, `take`); a key or a gamepad still takes over the flight.
- A seat with an offer of its own: `offer.also` ({ by, en, th }) is the second button on the glass (`.pad.also`) and the second key beside the first.
- Flying has a goal (`js/play/hud/tour.js`): "Fly to Wat Arun" with the distance, a mark over it, the same on the small map; there, one line says what it is and 11 s later the next near place is named. Quiet during a story, with a goal of one's own, or after "Hide". Stations, airports and the Grand Palace are left out. Test: `tools/test/tour.mjs`. Seen in the game upright, sideways and on a computer; the arrival seen by setting the tuk-tuk down near the place, not by flying there.
- `node tools/dev/hud/thumbs.mjs [side]`: opens every screen of the real page on a phone and fails when anything to touch is under 44 points, under the notch or on the home bar (last run: 154 things upright, 264 sideways, none wrong). It also fails when two buttons lie on each other, with two offers at a table (`touch.js`: the second stands over the first, on a phone on its side left of it). Run it after every change to play.css.
- Seen in the game, by key and by thumb: breakfast in Trang, order at the counter, sit, "Eat" with "Stand up" beside it, stand up. Seen on a phone sideways: "Walk to the tuk-tuk" goes away beside the tuk-tuk and comes back once one has walked past it.
- `tools/test/firsttouch.mjs` (about a minute): the real page as a phone, nothing drawn. From each word of the start screen a tap and then a thumb: the first story
  and Fly are steered within a second, Walk walks (a thumb that is down before one stands counts), Drive drives and turns. It saw both faults of 28 December.
- `tools/dev/hud/cost.mjs`: what the interface costs per frame, and who asked for it; numbers in `docs/thailand/fast/hud.md`. Never ask the page for a size inside a
  frame (`innerWidth`, `clientWidth`, `ctx.font =`): use `size.js`, or keep it. `titles.mjs` now also reads the names the map draws itself, at 360 px.
- Aboard a train, a bus or somebody else's tuk-tuk the task says where it goes (`aboard()` in index.js).
- `node tools/dev/hud/titles.mjs [folder for pictures]`: puts the name of every story, race and station (English and Thai, 360 and 390 points) into the button of the offer, the task, the pay, the first picture, the card at the end, the book, the radio on the screen and in the menu; fails above two lines (one on the small radio), when cut off, hidden or beyond the edge. Run it when a name changes. It is the test page with the names put in, not a played story.
- A small touch screen keeps its buttons when a key is pressed (input.js `used`); a tablet with a keyboard goes over to keys.
- Whoever chooses a far place before the first minute is over is out of it at once (first.js, 600 m from START): name and small map are there on arrival. From the link to the temple on Doi Suthep it is three touches: Anywhere, the place, Walk.
- The first minute (first.js, picture `hud-first-minute.jpg`): only for somebody without any trace (`kept.told`, `kept.last`, stamps). `first.step`: walk, ride, go. A tuk-tuk with its driver stands at the first asphalt 7 to 15 m ahead; vehicles waiting there are taken away before anything is seen. One hint at a time, each gone when done; no district, stamp, radio, talk or jobs until the ride is over: there, or 3 s at a red light after 50 m, or 300 m, or a minute at the wheel (or walking 90 m off, flying, the map, a story). Then name and stamp, radio after 5 s, view 10, horn 15, camera 20 (`LATER`); the lamps' button only at dusk or in bad weather (`#hud.bright`). The aim is Siam Square, 460 m and one light to the left; the way to Erawan Shrine was measured at more than two minutes, 40 s of it before the first corner. The aim keeps its mark until one is there. Drive begins with the same hint at the wheel. `choosy()` replaces `folk.near` for good: 2.5 m, 50 degrees, nobody who walks away, one name held until that one is gone for a second.
- Arriving: `settled()` in index.js offers nothing while the cloud covers the picture and 2.5 s after; "Get out" only when standing. One place, one stamp: the small one first, the province when one has gone on 500 m or left the sight (todo.js). An island or sight goes by its own name before the district.
- Four seconds after a press that is not done yet, one small line under the word says what is being done (`PATIENCE` in start.js, words `wait_*`); the other words
  make room. It is written in `data-says` and drawn by the style sheet, since `dress()` replaces the text of a button.
- A narrow window with a keyboard (up to 680 wide, last block of play.css): map and speed along the foot, keys or street name over the speed, what is offered over the
  map. Pictures `narrow*` in tools/dev/hud/shots.sh; settings and large map at 360x640 are `small*en` and `small*th`.
- Large map on a phone: `--seen` is the height left above the phone's keyboard (visualViewport), the list of what was found ends there; it is chosen by a click, not
  by the first touch, so that it can be scrolled. A route is fitted between the search field and the foot when no card is open. Pictures `findkeys*`, `routemap*`,
  and `page*` for the pages of the menu; stories and departures only exist in the running game.
- All pages of the menu share one column (`--page`, 640 px; only the passport is wider), small text is 14 px, corners are 6 px. Pictures of every page at 390x844 and
  1280x720: `eye*p` and `eye*w` in tools/dev/hud/shots.sh. The photo page only opens in the running game.
- The speech bubble on the small map (kind 'tale') is the nearest of `hud.marks` with `story`, or `play.story.giver` ({ E, N, label }) if set. The large map has them all.
- What the garage brings stands on the street, up to 25 m off and often behind one: `brought()` in index.js puts a mark over it and on the small map until one
  sits in it. The first hint waits until one has landed (`falling`). "Wave it down" (js/th/transit/street.js) must rank last among the offers, or a passing
  bus takes "Get in" from under the thumb.
- Character (menu): `who.js` keeps the person (`kept.who`) and the clothes (`kept.wear`) apart, `looks()` lays one over the other. The two people are
  a stand-in until js/play/hero has `PEOPLE = [{ id, en, th, look, picture, outfits }]` (who.js says what each is); then the page shows those, however many. `outfits: false`: no clothes to
  choose, only portraits; `picture`: an image made beforehand, nothing is drawn. Pictures: `shots.sh OUT people peoplesmall peopleth peopleside`. js/play/index.js calls `dress()` before the
  body is first made. tools/test/who.mjs. A ponytail cannot be told from short hair in a portrait, hence the bob.
- The loading picture: `land` and `begin` in js/city.js, or the place of ?at= or #place (js/page.js); `#loadNote` below is empty and hidden, for a sentence and a link of the release's own.
- The first words (`early()` in start.js) are called by js/ui.js the moment the city is shown, not by the interface, which comes later (30 s on a machine without a graphics card). What is pressed before that stays lit and is done when `start()` brings the deeds.
- A picture taken right after pressing Drive can show the blink: all black. Look at a row of pictures before it is pushed.
- The menu was read as by somebody who has never played, and its unclear words changed. "Real weather" was tried and is untrue: the weather is worked out from place, season and hour. An offer without a word in say.js shows the words it brings along.
- Drive from the start screen begins in a lane chosen by hand (`LANE` in panels.js, open sky, sun on the houses ahead); within 700 m of it only. On foot the way down is `js/play/descent.js`; the search for a pavement that used to be here is gone.
- Once in about eight visits the player was set down among the cars at Siam; why is not proven. Two ways it could happen are closed in js/play/index.js (the first is the likelier; the kerbs are normally drawn after 9 s): `roomy()` took a place further along although there was no pavement within reach there, and the ground round Siam answers before its kerbs are drawn, all asphalt (`measured()` in places.js waits for `built`; whoever is set down before it all the same and has not moved is put on the pavement once it is there). `tools/dev/walk/landing.mjs` cannot show it: without a canvas there are no kerbs at Siam at all, and it always lands in the lane there.
- While the blink is shut nothing may be asked of the worker (`found` skips the look-up): on a slow machine that answer alone kept it dark for many seconds.
- In low windows (under 560 px) the small map, keys, offer and speed are a size smaller. The keys go 0.7 s after the first movement, but stay 2.5 s at least.
- The small map is drawn before the picture lifts: `want()` orders its squares while the opening flight goes on, `covered()` says whether something, however coarse, is there.
- The camera works from the air too, by the button or P: the tuk-tuk hangs still meanwhile, because the camera takes over `C.pilot`; its keys are caught on the way down (capture), else E would land the tuk-tuk behind it.
- The loading screen stays in the page as `#load.done`. Asking for `#load` alone left M over the city dead for a while.
- Keys and offers: in windows under 1100 px the row of keys stands beside the small map; what is offered always stands 88 px above the foot. A stamp comes down below the next corner. Pictures: `shots.sh OUT stampwide stamplow stampphone stampside keysnarrow keyslow keyswide`.
- `?bench` ends with one line to copy (machine, graphics card, frames a second over all and in each place, size drawn); `machine()` and `oneLine()` in js/bench.js, `node tools/test/benchline.mjs`. A star behind a place: not everything had loaded.
- The first minute, seen in the visitor's page on a desktop and a phone (`hud-first-desktop.jpg`, `hud-first-phone.jpg`): Walk, Drive and Fly each give one line of at most three hints, English and Thai (Thai seen while flying on a phone). Choosing Fly on a phone used to leave the walking buttons on top of Land, Dive and Boost. Hints count only time in which pictures are drawn (`S.tick`, `hintEnd` in ui.js).
- The way on the road is half a metre wide, faint, begins at the front of the vehicle and is gone after forty metres.
- The camera button (phone) and P (keyboard) open the camera; Save keeps the picture alone, Share passes on the print with the name of the place. The city goes on meanwhile: a car can drive into the picture.
- "Go on where you were" seen: name, bar, arrival at Doi Saket. Its ground is drawn ahead while the first words stand; that last step was only seen to load.
- The hills on the map south of N 530000 at Doi Inthanon stay soft: th/land/ has 43 tiles and 10 wide squares, and none there.
- The first step (`away()` in panels.js): the chosen word stays lit and the opening flight goes on until the street below carries (at most 8 s of a running picture, 12 s by the clock); then a blink of dark, in which the rest is made firm in one go, and one stands on the pavement or sits at the wheel. Before that the camera flew down through the station, or hung at the height of its tracks until everything around was built. `firm` in js/play/index.js lets "on foot" begin although the places around are not finished.
- Open, belongs to driving: standing at the start, a car that queues up behind pushes the camera on to the roof of the tuk-tuk, and once the tuk-tuk itself was moved 14 m on to the kerb without a key being touched.
- The file that Save writes was looked at: the picture alone (`hud-photo.jpg`). live.mjs keeps what the page saves.
- `jump()` sets the height to the ground first: with the height of the flight the tuk-tuk was set down on the roof of the station.
- A far jump (`dive()` in map.js, `share()` in hud/panels.js) stays on the map, with the place's name, its line and a bar, until land, streets, and what stands on it are there; the bar shows `E.stands()` of the engine. Twelve seconds at most once there is ground underfoot, else a minute; standstills are not counted. Seen: Doi Inthanon and Chiang Mai, `hud-arriving.jpg`. The bar holds still while the page itself does.
- On a flight the map orders only the squares of the goal and of the top of the way. It used to order everything it passed, hundreds, and the finished ones were thrown out to make room for orders: that was every empty map, large and small. What nobody looks at any more is cancelled, and hills have a queue of their own in ink-worker.js.
- Fine ground fades into the coarse where its neighbour is missing (`soften()` in atlas.js).
- Open: arriving in Chiang Mai froze the page once for 90 to 100 s here (no graphics card), between `jump` and the first streets. Not looked into; belongs to the engine.
- squares.js fills a gap from coarser squares, else from finer ones, else asks for one large square first. Only the coarser were used once: the small map went blank whenever one drove off.
- Beside the speed stands only R, never a gear.
- The line asks `ground()` for what does not move (`fixed`), else it climbs over cars. `ready()` of solid.js is dear (it once cost 27 ms in every twentieth frame): three questions at a time, no more. A point every 1.5 m, each the middle of its neighbours: hairpins need it.
- While `#go` is there and nobody has chosen, `#hud` shows only the story's words, above the four words.
- `play.jump(E, N, { mode, yaw, ride })` is in panels.js; the missions use it. From the map it goes through `dive()`: the map runs down to the place and fades when the ground there is ready, after 14 s at the latest.
- The first words stand beside `#dock`, not in it: the page fades its bar after six seconds, and they went with it.
- The line begins beside the vehicle, not in front of it: 19 m ahead nobody saw it.
- Directions announce a turn even where nothing else may be entered (one-way streets); before, those corners were silent.
- Stations that stories give (`gift`) are on the dial once given; 77.7 is below every scale, the needle stands at the edge for it.
- No boxes in the menus: `.main` is a word underlined in pink.
- Pushing the stick on runs (0.38 s at the rim); the button Run stays for those who look for it.
- One helper for everything (`helper.js` on the page, `helper-worker.js`): it draws the squares (`ink-worker.js`) and looks things up (`desk-worker.js`). It starts with the first question and is ended after 10 s without one, so on foot and standing there is none. `where` is asked only after 12 m, jobs are looked for three times in one place: whatever asks on a clock keeps it awake.
- On a phone (`SMALL`, pointer: coarse) every table is forgotten 4 s after its last use (`recall`, `brief`), and streets are cut out of the network round the player (`cut`, `narrow` in the desk; where that finds no way, the whole files). Measured at 393x852, after collection: driving 15 to 19 MB, large map 28 MB for some seconds, idle 0. Kept pictures: 14 squares, 40 while the large map is open. The large map's canvas is 0 x 0 while it is closed.
- No `closePath()` in a path with thousands of shapes: Chrome takes longer for each. It cost 12 s for four squares of Bangkok.
- A route in three pieces: streets, main roads (`main.png`), streets, joined where nodes coincide to a metre. If nothing is found it looks again with ends up to 450 m further out: loose scraps of road ended journeys before they began.
- Whole-country hills in the first drawing made squares arrive after 9 s on a busy machine: therefore two drawings.
- `play.tell('place')` belongs to walk; crossing a border is `'district'`.
- Royal names and palaces are left out of search and map (`spared()` in known.js). Three districts have no name for that reason: the province is shown.
- Finds are known as `'place/point'`. They rest while `hud.story` is set, so that a mission may use them as goals.
- "You could now": `invite()` in js/play/hud/index.js, once for good (`kept.told.could`), 40 s after landing at the earliest, when nothing else was written for 7 s and nothing is
  offered. A story within 900 m comes first, as a line; else no words at all: the picture of a tuk-tuk at the right edge for six seconds (`S.tuk`, `.h-tuk`), to be pressed, or E / X
  when nothing nearer is offered. Whoever already rides, leads the way, works or is in a story is never told. Seen in the running game at Siam, 390 x 844 (touched) and 1280 x 720 (E):
  the tuk-tuk stands at the kerb. The line about a story was seen on the test page only, the gamepad never.
- **Nothing in the middle**: no words but a talk and the offer under one's hand stand in the middle ninth of the picture for longer than 3 s. `node tools/dev/hud/middle.mjs` (half a minute,
  test page) says of every element where it lies and how long, at seven sizes in both languages, and fails otherwise; a new element belongs into its table. It knows the titles of all
  missions (they stand in the upper third, which clears for them), "once more", the row of beats, the card at the end, and the page's own `#hint`. What is said about a find comes in pieces (`pieces()` in finds.js), one after another while one stays.
- The evening of Yi Peng and of Loy Krathong (js/th/lanna/evening.js) can be gone to from the cards of `ping` and `sa-si` in Anywhere (`EVENINGS` in known.js, `evening()` in js/play/map.js),
  and back to today from there. Lanterns mark both on the map at every distance, and the Ping is always among the seven of "where to". Not offered while a story runs. Pressed in the
  running game for the Ping at both sizes, there and back (`hud-evening.jpg`), and for Wat Sa Si at 844 x 390.
- In the air on a phone the button for landing says what is below, in the words of js/play/below.js, pink when one can come down. `words()` in js/play/hud/index.js writes it,
  not js/ui.js; it stands over Map, Dive, Boost, so that nothing moves when its words change.
- In a talk on a wide picture (from 640 px, held sideways) the words stand in the free half beside the other person; `mirror` turns that round when the camera looks over the left
  shoulder (`inner().hand` in js/play/camera.js). Seen in the running game with a posed person at 1280 x 720 and 844 x 390; turned round beside a wall at 844 x 390.
  A real passer-by still walks off within seconds on a machine this slow, so nobody has seen a whole talk with one here.
- "Get out" on a phone: always until somebody has done it once, later after two seconds at no more than walking pace (2 m/s); a tuk-tuk that is let go rolls on for long.
  Touch buttons are gone as soon as a key is pressed (`data-hand`): a script that drives with `w` must touch the picture before it looks for them.
- Passing lines, offers and place names lie on a soft dark without an edge (`::before` in play.css), because a hint stood unreadable over a shop sign.
- The words after sleeping belong to js/play/sleep.js. It does not speak of mist: at Samet Nangshe the sky had none that morning (`mist.on` in js/sky/mist.js was false).
- A new stamp is small and lies at the upper left edge (on a phone under the small map) for 3 s, never while somebody talks, climbs or walks up stairs (`S.hush`). The desk
  answers "where" with a new object each time; the wait before a province's stamp began anew with each, so it came late or never. todo.js now compares names.
- In a talk in the street `camera()` of js/play/index.js hands `face` to js/play/camera.js: over the shoulder, the other one's face in the upper half (`hud-talk.jpg`). It waits 1.2 s while the
  player looks about. `tools/test/walk.mjs talk` prints where both stand in the picture. On a phone stick and buttons go meanwhile (`#hud.facing`), the answers stand at the foot.
- "Get out" / "Get off" is offered at the wheel until somebody has done it once (`kept.told.out`), later when the vehicle has stood for 2 s. On a phone there was no button for it.
- On a machine with less than ten pictures a second people one talks with drift away: they walk by the shared clock, the game takes at most 0.1 s a picture. For pictures of a
  talk put somebody there with `play.folk.put({ id, E, N, yaw, role })`.
- Jobs use Math.random(): they are the player's own, nobody else sees them. What others see must go by `js/play/online/clock.js`.
- `nets.js` and `areas.js` were written before `js/land/netfiles.js` and `js/land/placefiles.js` came; they read the same files. One reader would be enough.
- Provinces are filled only when visited; borders are in the squares.

## Who waits for whom
- From me: `missions` has `hud.story` and the page Stories (`play.missions.list()`); `transit` has the page for `play.transit = { board, around, menu }`; `people` has lift, buy (`ok`), rumour, way; `online` has names, phrases, Together; `kit` has the finds; `sound` waits for the radio.
- For me: `drive` (`play.vehicles`; without it the word Drive, the garage and paid rides stay hidden), `hero` (`play.hero.OUTFITS`), `transit` (`play.transit`), `online` with a server. In a dry run ten branches merged with mine without a clash.

## Lines in other people's files
`js/mods.js` (import, `hud` last), `js/ui.js` (keys rest while `body.play` or `.reading`; N for sound, M is the map), `index.html` (viewport-fit, play.css, keys in About), `style.css` (safe areas, header, #find, #dock), `tools/build.mjs` (one worker, play.css).

## Next ten steps
1. A real machine with a graphics card: the first minute, by hand. Walk, Drive, Anywhere, Walk. Count the seconds.
2. The standstill on arriving in a large town (see below), together with the engine.
3. The ring and the light at a goal from close by; a taxi ride and a delivery from the first look to the slip in the real page.
4. `shots.sh` with all names again after every change of play.css.
5. Listen to the radio: does the needle arrive when the hiss ends, is the loudness right.
6. 844 x 390 and 884 x 1104 in the real city: safe areas, sun behind white letters.
7. A mission from beginning to end; then Stories, Together, Clothes, Trains and boats with the real parts instead of `stubs.js`; photo mode.
8. Ferries in the network, with "Take the boat" as a step.
9. The rare frame of 5 to 8 ms (the line's heights, the small map), keyboard alone through every panel, reduced motion, a screen reader's order.
10. Search by voice of the street: "ร้านก๋วยเตี๋ยวใกล้ฉัน", "beach near Krabi"; the kinds are in the data, the words are not.

Postcards, `docs/thailand/shots/`: `hud-1.jpg` Yaowarat at dusk with the way on the road (`play.sh`, real city), `hud-2.jpg` the way from Bangkok to Mae Hong Son with visited provinces (`shots.sh OUT journey`), `hud-3.jpg` the bends up to Doi Suthep in the morning.

## The search of the map: everyday words

- `js/play/hud/daily.js`: "coffee", "food", "clothes", "toilet", "7-eleven", "hotel", "beach" ... lead to the nearest one that is there: stands along the streets that are loaded
  (`hooks.stalls`, 1 to 2 km round one), beds, and places of that kind (`desk.sort`). What is open comes first; if there is none, that is said. New words go into the list `DAILY`.
- `sure` leaves out places without a rank: the list of businesses has beaches of Krabi in the middle of Bangkok. The search by name still finds those.
- Names (`finder.js`): whole words before beginnings of words before likenesses; within 3 km a little before all others; one word that is only alike by its sound must be nearly the same by
  its letters. Test: `tools/test/find.mjs`.
- "Turn round" (`behind()` in way.js): the way goes on behind whoever stands or drives slowly; it goes when they look half way round.
