# Handover: the rounds through the whole game

Pictures of every round lie in `docs/thailand/shots/eyes-rN-*`. What was found and repaired is in the texts of the commits.

## Tests

- `node tools/test/station-ways.mjs [part of a name]` (about 2 minutes, half a minute of it for the page): the five stations made by hand round Siam
  (`js/rail/station.js`). From both ends and the middle of every edge of every platform to the street, and from the street up to each of them, on
  squares of 0.25 m, with the step, width and height of the player (`js/play/walk.js`), through all that is solid in the whole page.
  Run it after any change to `js/rail/station.js`, `js/mod/skywalk.js`, `data/hero-ground.json` or `js/play/solid.js`.
  It does not see holes beside the way.
- `node tools/test/walkway-edge.mjs` (about a minute): the elevated walkway round Siam (`js/mod/skywalk.js`). Every half metre of its edge: does one fall
  into the street? And can every stair be walked down? With `--write` it writes the balustrades the map does not have to `js/hero/edges.js`: run it so
  after a change to `data/hero-ground.json` or when a new building touches the walkway, then once more without. Every foot
  has to stand on the pavement. The stair at x 142, z -176 of the map has no room beside the building and is left out.
- `node tools/test/transit-halls.mjs` (seconds): the same question for the 138 stations built from the map (`js/th/transit/halls.js`), shape by shape,
  without the page round them.

Run by name before a push that touches any of this: `rail-folk station-ways walkway-edge transit-halls transit-city solid walk play page`.

## Tools

- `node tools/dev/eyes/minute.cjs FOLDER OUT.json [--phone] [--slow 4] [--step --late]`: a stranger's first minute on a slow line, file by file; what came of it: `docs/thailand/fast/eyes.md`.
- `HOUR=11 tools/dev/eyes/ordinary.sh NAME [place ...]`: walks through ordinary streets, not the famous ones; pictures in `$THAI/shots/ordinary`.

Stairs of the walkway: `data/hero-ground.json` stays as it is; where a foot was in the road, `js/hero/stairs.js` says where the stair stands instead.
Do not change that by hand: `node tools/dev/eyes/stairs.mjs --write` finds the nearest place on the pavement with room to pass, then
`node tools/test/walkway-edge.mjs --write` renews the balustrades, and `node tools/test/siam.mjs` says which of the sellers stand in the way.
- `node tools/dev/eyes/phone.mjs`: a phone that stays open and is played by commands (fingers, seconds, pictures); upright by default, `side` for on its side. `drive` steers simply and gets entangled with buses: what it runs into is not always a fault of the game.
- `node tools/dev/eyes/towns.mjs`: which of the 77 provincial towns lack their land, or their streets and houses. On the samples alone it names towns that the game does have: open a page from the workshop server first (tools/dev/serve.py).
