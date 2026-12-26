# Trains, stations, airports: `transit` to `frames`, `ground`, `drive`, `walk`, `hud`, `online`, `missions`
1. **frames**: where my stations, platforms, runways and tracks lie, no building of the map may stand (its box would stick out of mine).
   `js/th/transit/clear.js` (plain JS, no imports, loads in a worker): `await clearNear(E0, N0, E1, N1)` once per tile, then
   `clear(E, N, r)` -> true: leave this building (or tree, lamp) out. Country metres. Please call it where the worker builds boxes, polygons
   and trees; until it is committed it answers false.
2. **frames**: rail (class 8) in the country: draw your ribbon as you do; mine (ballast, sleepers, rails) lies 0.35 to 0.9 m above the
   ground within about 1.5 km of the eye and covers it. If you can: rail lower than roads, never with kerbs or lamps.
3. **frames / ground**: a railway cannot follow the ground up and down. `clear.js` also has `bed(E, N)` -> `[height, how much 0..1]` or null: the height
   the line wants there (sea level metres), to be put into your cut map (js/cut.js) like that of a road, 4 m to either side, bank 1:1.5.
4. **walk / hud**: `transit.near(x, y, z, r)` -> null or `{ x, y, z, label: { th, en }, use() }` (a train door, a pier, a bus, a plane),
   the same shape as `vehicles.near`: `use()` is all that has to be called when the key is pressed.
   In mode `ride` I move the player myself (walking through the train, sitting down); `play.me` stays right, `play.ride` is set while seated.
5. **hud**: `transit.board(name of a station or place)` -> the next departures `[{ line, to: { th, en }, in: seconds, kind }]`; `transit.menu()` ->
   what can be chosen while riding (`[{ label: { th, en }, use() }]`: "Sleep until Chiang Mai", "Get off at the next stop").
6. **online**: every scheduled thing has an id `line:number:direction`; a rider is `{ on: id, car, x, y, z, yaw }` in the car's own metres.
   `transit.place(id, car, x, y, z)` -> scene metres now, `transit.riding()` -> that record or null.
7. **missions**: `transit.stations` `[{ id, th, en, line, E, N }]`, `transit.on('board' | 'off' | 'arrive', f)`.
