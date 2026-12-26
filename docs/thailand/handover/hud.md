# hud: everything between the player and the world

State of branch `hud` when it moved to a machine of its own. What the parts agree on is in `js/play/hud/SEAMS.md`: read that second.

## What stands
Nothing here imports `three` except line3d.js, so most of it runs in Node. All words are in say.js, English and Thai. Style: `play.css`, in the manner of `style.css` (Kanit, white letters with a shadow on the picture, thin lines, pink `--lit`, a box only round lists).

- `js/play/input.js`: keys, mouse, gamepad, thumbs, tilt -> `play.input`, once a frame. `onHand('menu' | 'map' | ..., f)` for what is not meant for the world.
- `js/play/map.js`: the country map (pan, zoom, search, cards, pins, Go there, Take me there). `js/play/route.js`: the network, A* from both ends, words at the corners.
- `js/play/hud/`:
  - `index.js` ties it together, ten times a second for words, every frame for the maps and the line. `hud` is what others may use.
  - `screen.js` (what is written), `touch.js` (thumb stick, buttons by activity, tilt), `mini.js` (round map), `line3d.js` (the way on the road, light at the goal), `over.js` (names and bubbles in the world)
  - `ink.js`, `relief.js`, `atlas.js`, `squares.js`, `ink-worker.js`: the map, painted in squares of 256 in a worker. First without hills and borders, a moment later with them
  - `desk.js`, `desk-worker.js`: the desk that looks things up: route, where am I, search, what is near. `nets.js`, `roads.js`, `areas.js`, `known.js`, `finder.js` read `th/net`, `th/areas.png`, `th/places*` and Bangkok's `data/`
  - `way.js`: the goal, following, asking again. `jobs.js` + `jobs-data.js`: rides, deliveries, 13 time trials, postcards, no page in it. `finds.js`: things to find at the famous places. `todo.js`: ties these to the page, stamps too. `thailand.js`: 77 provinces, famous places
  - `menu.js`, `panels.js`, `panes.js`, `rooms.js` (together, clothes, stories, trains and boats), `photo.js`, `start.js` (Walk, Drive, Fly), `save.js` (all that is kept, on the device only)
  - `story.js` draws a mission (`hud.story`), `talk.js` an answer box, `folks.js` other players and what people say
- `tools/hud-test.html` + `.js`: the interface over a still picture, `tools/hud-shots.mjs` takes pictures of it. `tools/dev/hud/`: my scripts, see below.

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
Seen: the first version of the screen, the menu, the map and the passport over a still picture, wide and on a phone (light type, much picture, the stamp is good). The painted map at six scales with maplook (`docs/thailand/shots/hud-map-*.jpg`), names not among them.

**Never seen by anyone** (the queue never came to it; the only pictures of these were empty because of a fault in the test page, mended since):
- the interface in the real running city, not once: walking, minimap, the line on the road (`line3d.js`), hints, the start words, photo mode, stamps coming down
- a mission's box, choices, letterbox, rhythm notes, result card; names, bubbles and the box to answer; Together, Stories, Trains and boats, Clothes, Garage; the postcards in the passport
- the map since names of the whole country, the no-double-names rule and the space kept round "Where I am" and "All of Thailand"
- 844 x 390 and the folding phone with any of the newer things; anything in daylight; a real thumb, gamepad or tilting phone

Proved in Node only: jobs from start to finish, directions, search, finds. The cost was measured on the test page alone: 0.03 to 0.06 ms a frame.

## Known faults, worst first
1. Nobody has played it. Expect something to be plainly broken in the real page.
2. The radio has no key and no button yet (see the steps).
3. Two tries in the real city gave no picture: the first timed out waiting for the page, the second had the city up after 356 s and was stopped some minutes later, before its first picture. The machine was crowded; I took it for slow, not hung, but that is not proved.
4. Islands: no way over water. Bangkok to Ko Samui says "No road leads there" and shows a dotted line. Ferries are known to `transit` and should become roads of the network.
5. A lone English line at finds when the language is Thai, where a place gives `about` as a plain string (`{ en, th }` is read too; kit was told).
6. Where a fine land tile is missing the map falls back to the far picture: soft, with a straight seam. It heals as tiles arrive.
7. Highway numbers with Thai letters (มส.4024) stand in English sentences. Some U-turns in the long routes look doubtful (Betong, km 117); not looked into.
8. The first question for a long route reads the main network: about 1 s of the worker's time, later ones about 0.2 s at most.
9. `th/` is not copied by `tools/build.mjs`.

## Decided, and dead ends
- The desk is one worker for everything (search, route, near, where). About 140 MB with the country read.
- A route in three pieces: streets, main roads (`main.png`), streets, joined where nodes coincide to a metre. If nothing is found it looks again with ends up to 450 m further out: loose scraps of road ended journeys before they began.
- Whole-country hills in the first drawing made squares arrive after 9 s on a busy machine: therefore two drawings.
- `play.tell('place')` belongs to walk; crossing a border is `'district'`.
- Royal names and palaces are left out of search and map (`spared()` in known.js). Three districts have no name for that reason: the province is shown.
- Finds are known as `'place/point'`. They rest while `hud.story` is set, so that a mission may use them as goals.
- Jobs use Math.random(): they are the player's own, nobody else sees them. What others see must go by `js/play/online/clock.js`.
- `nets.js` and `areas.js` were written before `js/land/netfiles.js` and `js/land/placefiles.js` came; they read the same files. One reader would be enough.
- Provinces are filled only when visited; borders are in the squares.

## Who waits for whom
- From me: `missions` has `hud.story` and the page Stories (`play.missions.list()`); `transit` has the page for `play.transit = { board, around, menu }`; `people` has lift, buy (`ok`), rumour, way; `online` has names, phrases, Together; `kit` has the finds; `sound` waits for the radio.
- For me: `drive` (`play.vehicles`; without it the word Drive, the garage and paid rides stay hidden), `hero` (`play.hero.OUTFITS`), `transit` (`play.transit`), `online` with a server. In a dry run ten branches merged with mine without a clash.

## Lines in other people's files
`js/mods.js` (import, `hud` last), `js/ui.js` (keys rest while `body.play` or `.reading`; N for sound, M is the map), `index.html` (viewport-fit, play.css, keys in About), `style.css` (safe areas, header, #find, #dock), `tools/build.mjs` (two workers, play.css).

## Next ten steps
1. Real page, `play.sh`, on foot in Yaowarat, one picture at a time: does the screen come, is the minimap right, the line on the road, the district's name. Mend until it is a pleasure.
2. `shots.sh` with all names. Read every picture as somebody who has never seen it, three worst things each, five rounds.
3. **The radio.** `ctx.mods.sound.radio` (js/mod/sound.js, js/play/radio/): `on('car' | 'phone')`, `off()`, `next(±1)`, `tune(i)`, `volume(0..1)`, `list`, `now()` -> `{ station, th, at, title, titleTh, by, byTh, talk }` or null. My plan: a strip of the old tuner's glass, 88 to 108, under the speed; the needle glides to `at` while the sound itself hisses, the station's name in its own tongue large, the song small, all of it gone after 5 s. `Q` next, `Shift Q` back, off beyond the last one (Q is free); on a gamepad the cross left and right; on glass a tap on the strip; on foot a page "Radio" in the menu with the eight stations as a tuner to drag. Keep station, loudness and on or off in save.js; `on('car')` when getting in, `off()` or `'phone'` when getting out. Reduced motion: no gliding.
4. Drive a taxi ride and a delivery from the first look to the slip in the real page as soon as `play.vehicles` is there.
5. The start: Walk, Drive, Fly over the opening flight; the first ten seconds after the tap decide everything. Look at them.
6. 844 x 390, 390 x 844, 884 x 1104: nothing under a thumb, safe areas, sun behind white letters (a bright noon picture as `bg`).
7. A mission from beginning to end with `missions` merged; then Stories, Together, Clothes, Trains and boats with the real parts instead of `stubs.js`.
8. Ferries in the network, with "Take the boat" as a step.
9. Cost in the real page (under 1 ms a frame, no spike over 4 ms at the start), keyboard alone through every panel, reduced motion, a screen reader's order.
10. Search by voice of the street: "ร้านก๋วยเตี๋ยวใกล้ฉัน", "beach near Krabi"; the kinds are in the data, the words are not.

Three postcards: (1) dusk in Yaowarat on foot, the pink line running between the stalls, minimap and one hint, nothing else; (2) the whole country at night on the map with visited provinces lit and a route from Bangkok to Mae Hong Son; (3) a phone held upright in the Mae Hong Son curves in morning mist, the next bend announced, a stamp just coming down.
