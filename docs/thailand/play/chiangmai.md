# Played: Chiang Mai, and six stories of the north

Played with real keys (computer, 960x540) and real touches (emulated iPhone 14) through `tools/dev/chiangmai/hands.cjs`; the robot of the
missions says where to go, the keys and thumbs go down for real. Where the robot walked into a wall it was lifted on: such stretches count as
not played. How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| what | seen on | fault | bad | state |
| --- | --- | --- | --- | --- |
| page opened far from Bangkok | computer | `Quarter.move` fell over a quarter with nothing built yet, the page stopped at loading (only seen with `?still`) | 1 | mended (`js/engine.js`) |
| every meeting | both | whoever is met kept the heading of the place: back or hair to the player and the camera | 2 | mended for all stories (`world.js`, `scene`) |
| every scene in a full place | computer | the crowd takes 40 people; after that whoever the story needs did not come (Nid at the last scene of the brick) | 1 | mended (`js/th/folk/company.js`), test in `folkcompany.mjs` |
| district and province of one name | both | "Phra Nakhon Si Ayutthaya, Phra Nakhon Si Ayutthaya" | 3 | mended (`js/play/hud/index.js`) |
| north/brick, start | both | Nid and the player talked in the lane, cars went by at arm's length | 2 | mended: on the pavement before the ruins |
| north/brick, river | both | the boat began in a pond with no way to the river: the crossing could not be made | 1 | mended: begins on the Chao Phraya; `tools/dev/chiangmai/boats.js` fills the water for every boat trip of all stories: all 29 can be made |
| north/brick, light | both | 18:36 and dark on the river, then 18:00 and golden ashore | 2 | mended |
| north/brick, end | both | the wrapped brick hung in the air while "a brick goes home"; the last picture was a floor | 2 | mended: it sits in the wall, both kneel beside it, the last line has the towers behind it |
| north/spectacles, chase | both | two monkeys: the thief of the first scene stayed, and the close-up showed that one, head down | 2 | mended (`world.js`, `mover`) |
| north/spectacles, end | both | "(puts them on)", and there were no spectacles on her | 2 | mended (`wears` on a line) |
| boat and mark | both | the mark over the water points straight at the bank where the river bends | 3 | `hud` |
