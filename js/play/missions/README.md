# Missions

Eighty-eight stories: thirty-two on the main line, fifty-six off it. One frame: the lost property room at the old Bangkok station has
seventy-seven things that nobody ever came for, one from each province, and closes on Loy Krathong night. Take them home.

- `story/*.js`, `side/*.js`: the missions, plain data written with the words of `steps.js`
- `cast.js`: the people, their voices, looks and where they are at which hour. `items.js`: the seventy-seven things
- `places.js`: every place by name, on real roads, paths, shores and waters. `ways.js`: the line of every race and chase
- `engine.js`: plays one mission. It knows no page and no three.js; the world comes in as `W`, the picture goes out as `ui`
- `world.js`: `W` in the game. `stage.js`: the camera of the scenes. `bodies.js`: looks and gestures for js/th/folk
- `book.js`, `save.js`: what has been done, what is open, kept on the device. `index.js`: ties it to the page
- `node tools/test/missions.mjs [part of an id] [--times]`: a robot plays every mission, every answer, every failure, and checks texts and places

## For others

`play.story` = `{ start(id), quit(), run, book, share(), adopt(o) }`; `play.missions.list()` for the menu; `hud.story` while one is played.
Events: `play.on('story', (what, id) => {})` with 'start', 'end', 'done'.

**The interface** draws `ui` (all of it is described above `blank()` in `engine.js`). It is one object for the whole mission, read every frame.

**Playing together.** `play.story.share()` is a small object (about 100 bytes): send it when it changes and every few seconds; whoever gets
one gives it to `play.story.adopt(o)`. Steps only lead forward, so whoever is furthest is right and no referee is needed. Rivals and people
one follows run along the lines of `ways.js`; `adopt` puts them right when they are more than 25 m off. `W.crew = [{ E, N, i, ready }]` are the
others in the party (`i`, `ready` from their share: `i` and `r`): then anybody of the party can reach a mark, and steps with `who: 'all'` wait for all.
`mission.online = { n: [from, to], how: 'together' | 'against' }` says how many can play; `n: [1, 1]` is for one alone.

**Sound.** `mods.sound.cue(name)`. Short: gate found nothing shutter hit miss oops title, and from lines `whistle`, `horn` ... Music, set by a step's
or scene's `music`: the list is printed by `node tools/test/missions.mjs --cues`.

**Another mission** is one more object in a list: copy a short one from `side/small.js`, give it an id, a place from `places.js`, and run the test.

## Rules of the house
No crime, no weapons, nobody is a joke because of where they come from, how old they are or what they believe. Shoes off in the temple, nobody
stands above the Buddha, monks are not touched. No kings, no politics, nobody real. Failing costs seconds: every step can be begun again on its
own, limits grow by a fifth with each try, and after three tries one may go on regardless. A line fits two rows on a phone.

## A story for two
Whoever drives plays it; the friend on the back seat sees the same aim, words, scenes, clock and card and decides nothing (`guest.js`).
- the driver's page: `play.story.friend(true)` while somebody sits behind; `play.story.word()` -> one number of 32 bits, 0 without a story, to be said
  again when it has changed (at most some 170 times in a story, mostly the clock in steps of 5 s); `play.story.answer(k, i)` when the friend has answered
- the friend's page: `play.story.hear(n, (k, i) => tell the driver)`; `hear(0)` when they get off. A story of their own waits where it was
- `choose(ask, ...answers, { theirs: true })` is the friend's question; alone, or after 25 s, whoever drives answers it themselves
- not carried over: rivals and those one follows, and who sits in the vehicle: `play.story.run.along` (a Set of ids) says it on the driver's side
- `node tools/test/missions-guest.mjs` plays all of them with a friend who hears nothing but the numbers
