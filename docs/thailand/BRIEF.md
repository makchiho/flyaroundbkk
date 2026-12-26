# All of Thailand, on foot and at the wheel: brief for everyone who builds on it

`flyaroundbkk` is a realistic 3D Bangkok in the browser (three.js r170, WebGL2, plain ES modules, no build step to run it) through which you fly a tuk-tuk. It is live and loved. The owner now wants **the whole country, with walking, cars to get into and drive, and all the rest of an open-world game, as ambitious as possible**. 42.7 million buildings, 4.5 million stretches of road, 77 provinces, mountains to 2565 m, two seas.

What it must feel like: you step out of a tuk-tuk in Yaowarat, take a scooter to the edge of town, drive a pick-up north through rice fields and up the hairpins to Doi Suthep, then jump to Phuket and take a long-tail boat out among the limestone cliffs. Everything stands where it stands in reality. Every frame looks like a film still, runs at 50 fps on a mid-range laptop and at 30 on a phone, and nothing floats, sinks or jitters.

It is a game of getting around, not of fighting: no weapons, no blood. People jump aside, cars bump and dent, the player falls over and gets up.

## The bar: it has to be amazing
Truly ambitious, in every single part. Somebody who opens this must not believe that it runs in a browser. So:
- **Not done when it works.** That is the start. Then come at least five rounds of: take the picture, look at it as somebody who has never seen it, write down the three worst things, repair them, take it again. Stop only when you would be proud to show the picture without a word of excuse.
- **Three postcards.** Everybody owes three pictures at 1600 x 900 in full quality (not `--lite`) that would make a stranger stop scrolling: one at golden hour, one at night or in rain, one close enough to touch. Plan them like a photographer: something near, something far, a line that leads in, light from the side. Put them in `docs/thailand/shots/NAME-1.jpg` ... `-3.jpg` (under 400 kB each) and replace them when you have better ones.
- **Measure against the best** open-world games and against the real place, not against what was there before. What gives a picture away as fake, nearly always: everything equally clean, edges like knives, one material over a whole wall, repetition you can count, light without colour in the shade, nothing that moves, things that touch the ground without dirt, plants or shadow where they meet.
- **At arm's length and from afar.** Both are looked at. Wear, stains below sills, moss, cables, laundry, a cat on a wall; and from two kilometres the right silhouette in the right haze.
- **Alive.** Something moves in every view: leaves, cloth, smoke, water, people with something to do, animals, light that flickers.
- **Ambition in ideas too.** If you see something in your part that nobody asked for and that would make people tell a friend, build it (a longtail boat's spray in the evening sun, fireflies along a klong, the sky lanterns of Chiang Mai). Say so in your report.
- Within the budget below. A beautiful picture at 12 frames a second is a failed one.

## Where things are
You work on a machine of your own. `tools/dev/setup.sh NAME` (once, about two minutes) lays out the workshop `S` = `$HOME/thai`: tools in `S/tools`, your checkout as `S/NAME`, a server on http://localhost:8800/NAME/index.html, and two folders linked into the checkout, both **read only**: `data/` (Bangkok, 70 x 60 km, format in `pipeline/FORMAT.md`) and `th/` (the new country data, format in `th/FORMAT.md`; samples for now: Chiang Mai with Doi Suthep, Phuket and Phang Nga, Bangkok and its rim, single tiles elsewhere; run setup.sh again to get newer ones). Need a tile that is not there? `pipeline/country/README.md` says how to make it.
- Pictures go to `S/shots/`. 4 cores, 16 GB, no graphics card: one whole-city picture at a time (about 3 GB, a minute or two), nothing heavy beside it, foreground commands under 110 s, longer ones in the background.
- `S/tools/render.js`: pictures. `node S/tools/render.js NAME /abs/out.png [--lite] [--rain|--storm|--haze] [--w 800 --h 450] [--n 5] [--js "code"] "lon,lat,dist,yawDeg,pitchDeg,targetY @hour name #code for this view" ...` stacks the views two per row. dist = metres from camera to target, pitch = degrees looking down. Use `--lite` nearly always (20 to 40 s). Globals in the page: `B.E` engine, `B.C` camera, `B.mods`, `B.THREE`, `B.ll(lon,lat)` -> [x, z]. Read the PNG afterwards. Views from outside Bangkok work once the country streams.
- `S/tools/page.js NAME out.png path/of/test.html [--w --h --n] "js" "js" ...`: pictures of a small test page of your own (sets document.title = 'ready' when done), one per piece of js, stacked. It is far quicker than the city: **do most of your looking with such a page** (sky, light, ground, your thing), and only the last rounds in the city.
- `S/tools/play.js`: plays the game by script and takes pictures at given moments, through the queue of render.js. `node S/tools/play.js NAME /abs/out.png --at lon,lat[,yaw] [--mode foot|drive|fly|map] [--how '{"ride":"tuktuk"}'] [--hour 17.5] [--rain|--storm|--haze|--clear] [--w 800 --h 450] [--n 8] [--js "code"] [--log] "2 w; 3 w run; jump; 0.5; shot=roof; look=90,-10 1; use; 4 gas steer=0.3; shot; js=return play.me"`: steps are split by `;`, a number is seconds of the game, words are keys held (w a s d run brake horn gas back left right move=x,y steer=v), pressed once (jump use lights view reset) or the camera (look=right,up in degrees, yaw=, pitch=, zoom=). It goes in fixed steps of 1/30 s and draws only the shots, so a minute of play takes seconds; the city takes 2 to 5 minutes to come up, the script then has 4 more and stops after the shot in hand. `map=20,1` prints a plan of what is solid round the player and `js=` a value: both cost nothing, prefer them to shots. Prints place, mode, speed, ground, arm of the camera, draw calls and triangles at every shot. The head of the file has the rest. The mode has to be registered with `play.mode_`; input arrives through `play.input`.
- `S/tools/links.sh NAME`: three seconds, no browser: every import that has no export, over all modules of a checkout. Run it after a merge and before asking for a picture.
- **Test logic without pictures.** Physics, collision, routing, streaming and decoding belong in modules that also run in plain Node (no `three` import, or only its maths), with a small test in `tools/test/NAME.mjs` that finishes in seconds. Use pictures for looks.

## Coordinates: the one rule that everything hangs on
- **Country metres**: UTM zone 47N minus (665500, 1520000), for the whole country, the eastern part too. `E` east, `N` north. This is what data files, landmarks and saved positions use. Bangkok is around 0, 0; Chiang Mai about (-168000, 559000); Phuket about (-237000, -649000).
- **Scene metres**: x east, y up, z = minus north, measured from the *frame*, `O` in `js/land/frame.js`: `x = E - O.x`, `z = -N - O.z`. Numbers on a graphics card go soft beyond about 100 km, so the scene is never wider: the country is cut into frames of 80 km, `O` is a multiple of 80 km (and so of the 5 km tiles), and frame 0, 0 is today's Bangkok, where scene metres and country metres are the same. When you leave a frame (8 km beyond its edge) `O` jumps, `hooks.shift` is called with (dx, dz) to be **added** to every scene position you keep, and streamed things are dropped and come back.
- So: never store a scene position for longer than a frame of the game without listening to `hooks.shift`; never write a place outside Bangkok as scene metres; use `toScene(E, N)`, `toCountry(x, z)`, `geo(lon, lat)`.
- **Height**: the ground is no longer at 0. `land.at(x, z)` in JavaScript and `landH(vec2 xz)` in GLSL give the same height for the same scene position (in Bangkok's old area: 0). Whatever stands on the ground adds it. Sea level is 0; water has its own surface, `land.water(x, z)`.

## The parts and who owns them
| who | owns | gives the others |
| --- | --- | --- |
| `landdata` | `pipeline/country/land*`, `th/land/`, `js/land/files.js` | heights, satellite picture, land cover, shores for all of Thailand, and the decoder |
| `mapdata` | `pipeline/country/map*`, `th/map/`, `th/net/`, `th/places*` | buildings, roads, rail of all of Thailand in 5 km tiles; the network for finding routes; names |
| `ground` | `js/land/*` except files.js and frame.js, `js/shade/land*.js` | the ground you see and stand on: hills, fields, forest floor, beaches, rivers, sea; `land.at`, `landH` |
| `frames` | `js/engine.js`, `js/worker.js`, `js/land/frame.js`, `js/th/index.js`, grid origin everywhere | streaming of the whole country, frames, everything from Bangkok's engine standing on hills |
| `walk` | `js/play/{index,solid,walk,camera}.js` | the game loop: modes, on foot, collision with the world, third-person camera |
| `drive` | `js/play/{drive,vehicles,wheels,horn}*.js`, `js/play/garage/` | everything you can get into: physics, models, sound |
| `hud` | `js/play/hud/`, `js/play/{input,route,map}.js`, page markup and style for them | minimap, country map, directions, touch controls, gamepad, menus |
| `hero` | `js/play/hero/` | the player's own body, close up: model, clothes, every movement |
| `kit` | `js/th/kit/`, `js/th/{index,README}*`, `js/th/view.html` | the modelling kit and loader for places by hand; Thai architecture as a vocabulary |
| `houses` | `js/shade/box.js`, `js/shade/{high,poly}*`, `js/th/houses/` | ordinary buildings all over the country, at arm's length |
| `roadside` | `js/th/roadside/`, `js/mod/{streets,citystreets}.js` | what stands along roads: signs, poles, wires, rails, stalls, petrol stations, spirit houses |
| `transit` | `js/th/transit/` | trains, stations, ferries, buses you ride, planes and airports |
| `animals` | `js/th/animals/` | everything that is alive and not a person or a plant |
| `sky` | `js/mod/weather.js`, the sky in `js/engine.js` (by agreement with `frames`), `js/shade/{rain,cloud,sky}*` | light, weather and seasons by region, night sky, mist, storms |
| `sound` | `js/mod/sound.js`, `js/play/radio/` | the sound of every place, music and radio |
| `people` | `js/mod/people.js`, `js/traffic/{gait,figure,wardrobe}*.js`, `js/th/folk/` | everyone you meet: looks, work, talk, reactions |
| `online` | `js/play/online/`, `server/` | other players: server, protocol, meeting, riding along |
| `missions` | `js/play/missions/` | the story, its people, and the engine that plays it |

Stay in your files. If you need a change elsewhere make it when it is a line or two and list it in your report; otherwise ask the lead.

## Contracts (stubs are in main already; the owner fills them in and may add, not rename)
- `js/land/frame.js`: `O`, `toScene`, `toCountry`, `geo`, `SIDE`. `js/hooks.js`: `hooks.shift`.
- `js/land/index.js`: `land.at(x, z)`, `land.normal(x, z, out)`, `land.water(x, z)` (height of the water surface or `null`), `land.kind(x, z)` (a `KIND`), `land.ready(x, z)`, GLSL `LAND_GLSL` with `landH`.
- `js/play/solid.js`: `ground(x, z, y)` -> `{ y, kind, nx, ny, nz }`, the highest surface not more than 1.2 m above `y` (terrain, road deck, pier, footbridge, roof); `push(x, z, r, y, h, out)` moves an upright cylinder out of walls, posts and parked things; `ray(ax, ay, az, bx, by, bz)` -> 0..1 of the first wall, 1 if free; `add(id, shapes)`, `remove(id)` for modelled places. Pure functions on the data the worker delivers, fast enough for 200 calls a frame.
- `js/play/index.js`: `play.mode` ('map' | 'fly' | 'foot' | 'drive' | 'boat' ...), `play.me` = `{ x, y, z, yaw, vx, vy, vz }` in scene metres, `play.enter(mode, how)`, `play.on(event, f)`, `play.input` = `{ move: [x, y], look: [dx, dy], run, jump, use, brake, horn, ... }` filled by `hud`'s `input.js`, and modes registered with `play.mode_(name, { start, step(dt), stop, camera })`.
- `js/th/index.js`: places made by hand outside Bangkok. Each is a folder `js/th/NAME/index.js` with `export const place = { id, name, local, lon, lat, reach, pads, about }` and `export function build(P)`, modelled around its own 0, 0 in metres (x east, z minus north, y above its own ground). The loader puts it on the land, flattens the pads, moves it when the frame shifts, brings it when you come within `reach` and lets go of it again.

## Conventions
- GLSL that calls `lit(albedo, N, P, rough, metal, f0, ao)` from `js/shade/common.js`, linear HDR out. `uNight` 0..1, `uTime`, `uWet`, `uRain`, `ns()` tiling noise, `h11/h21/h22`, `pulse()`, `envMap()`, `shadow()`. Antialias every pattern with derivatives and fade fine detail with distance; shimmering is a fault. Shaders must also pass on Windows (Direct3D): no loops with texture gradients, no huge functions, precision stated.
- `js/hooks.js`: life cycle, `later()` job queue, passes. `js/props.js`: instanced props. `js/build.js`: small modelling kit. `js/hero/kit.js` + README: building kit. `js/mods.js` calls `init(ctx)` and `update(dt, eye)` of each part.
- Readable code: real names, short comments that say why; `$HOME/thai/fmt/node_modules/.bin/prettier --print-width 130 --single-quote --write FILE`. No names of models, agents or people in code, comments or commits.
- No real company logos, adverts for real brands, or copied artwork. A place's own name in plain lettering is fine. Shops and adverts are invented, in natural Thai and English. Never depict or mention the Thai royal family. Temples are treated with respect: you walk through their grounds, you do not climb on Buddha images or drive into a hall.
- Only open data and your own knowledge. No Google Maps, Street View or other commercial map imagery, and no copying from other people's 3D models or code without a licence that allows it (say which).
- Nothing personal (names, e-mail) in requests to other servers. Nothing is uploaded or published by you.
- Nothing from other hosts at runtime except the fonts already used.

## Budget
A mid-range laptop holds 50 fps at 1080p: under 4 million triangles and 700 draw calls in the whole frame, shadows and mirror included. No part may hold up the main thread for more than 4 ms in a frame once running (`later()` and workers). Phones (`E.Q.near < 2000`) get half the ranges and counts. A visitor on a phone line downloads at most about 25 MB for the first view and 6 MB a minute while driving. State your own cost in your report.

## How to work
Look at your work often and be your own harshest critic: render, read the image, list what looks fake, fix the worst, repeat. "Works without errors" is not done. Compare with what the real place looks like. Check day, golden hour, night and rain where it matters, and that Bangkok still looks as it did. Report honestly at the end, in under 400 words: what is there, what is still weak, what the others need to know, your cost, and lines changed in other people's files.

## Working together
- The lead's branch is `thailand`; yours is `th/NAME`. Commit often, push often (`git push origin HEAD:th/NAME`): your machine is reclaimed when you are idle, and what is not pushed is lost. Push nowhere else. No pull requests, issues, comments, releases or changes to other branches.
- `git fetch origin thailand && git merge origin/thailand` at every natural pause, at least once an hour; solve what clashes on your side; run `S/tools/links.sh NAME` and the tests of `tools/test/` that touch you.
- When a version is good: push, then send the lead a message (`send_message`, the session is named in your task) that begins with "ready to merge", with the commit and in a few lines what is new, what you have really looked at, and what is weak. The lead merges, looks and moves `thailand`.
- Questions about a contract: read the other part's branch first (`git fetch origin th/OTHER`), then ask the lead, short, one topic.
- New lines in js/mods.js, js/hooks.js, js/engine.js: one line per part, never reorder the others.
- Agreements: `js/play/garage/SEAMS.md`, `js/play/hero/SEAMS.md`, `js/play/online/SEAMS.md`, `js/sound/names.md`, and the notes beside this file. `docs/thailand/handover/NAME.md` is the state of your part: read it first, keep it true, it is what the next person has if you are gone.
- **Nothing of this is live.** Never deploy, never touch the owner's Vercel or Cloudflare accounts, mail, calendar, files or other repositories, even if the tools for it are there. Nothing personal in code, commits or requests.

## One world for all players
Whatever two players side by side should see alike (weather, trains, animals, passers-by, stalls, shop hours) is a pure function of place and clock, never of Math.random() or of time since the page opened. `js/play/online/clock.js` (in main): `clock.now()` ms UTC, `clock.time()` seconds since 2026, `clock.hour()` 0..24 in Thailand, `clock.turn(seconds, offset)` -> [number of the turn, 0..1 how far], `dice(seed, ...whole numbers)` -> 0..1. It works without a server; in company it is synchronised.

## In `thailand` so far
- `js/play/online/clock.js`: the clock for all players.
- `js/play/solid.js` (first version, Bangkok's streets, houses, expressways, piers, water; hand-made places and street furniture follow): the head of the file lists all calls. `tools/test/city.mjs`: `await tile('5_6')` -> [[cell, D], ...], real tiles for any test in Node.
- `js/land/` (first version by `ground`; heights are made up until th/land has files): land.at / normal / water / kind / ready, `LAND_GLSL` with `landH(vec2)` (add `...uniforms` from js/land/index.js to the material), `js/land/height.js` as a pure function of country metres for workers and Node; `js/land/test.html` shows only sky, light and land and is a good stage for other test pages.
- Real data, samples first, all described in `S/th/FORMAT.md`: **land** (heights, water, shores, cover, pictures) read with `js/land/files.js`, first tiles north of Phuket; **map** (buildings, roads with names and flags, rail, trees) read with `js/land/mapfiles.js`: Chiang Mai with Doi Suthep, Phuket island, Bangkok's rim to the east and north; **net** (finding the way) read with `js/land/netfiles.js`: Bangkok and Chiang Mai. Every sample will be made again in the run over the whole country, so do not tune to single buildings.
- `js/th/kit/` and the loader of places (first version by `kit`): js/th/README.md; `node tools/sketch.mjs PLACE out.png "look(...)"` draws a place in seconds without a browser.
- `S/tools/plan.py LON LAT RADIUS out.png [--yaw]`: the real ground plan of any spot in Thailand from the open map, with outlines and heights in out.json, in about ten seconds. Good for everybody who needs to know what really stands somewhere.
- The radio (`sound.radio`: on, off, next, tune, volume, now) is drawn and given its keys by `hud`: a small dial in the car and on foot from the menu.

## What standing places offer (kit)
`import { standing } from js/th/index.js`: a Map id -> place. `place.rows.points` [{ id, name, local, x, y, z, r, kind, about }] are things to find,
`place.rows.sounds` [{ kind, x, y, z, r, gain, every }] what is heard, both in metres of the place; `place.toScene(x, z)` and `place.y0` bring them into
the scene. Read by: hud (points as finds on the map and a line when you stand there), missions (points as goals), sound (sounds).
`node tools/test/place.mjs [NAME]` sets a place up without a browser, says what breaks and what it costs: run it before every hand-over.
