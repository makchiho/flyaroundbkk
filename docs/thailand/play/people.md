# Played: everyone you meet

Kind 1: breaks the game or the picture. 2: one sees at once that something is wrong. 3: a blemish.

| what I played | what was wrong | kind | mended, or whose |
| --- | --- | --- | --- |
| starting outside Bangkok | the page stopped: `Quarter.move` before its room was built | 1 | mended (js/engine.js) |
| a tuk-tuk through ten people on Sanam Luang, 10 to 17 m/s, in the page | nobody could be hit | 1 | mended with `hero` and `drive`: js/th/folk/crash.js. Two were hit, the others jumped clear, those near by turned round and spoke |
| the same | another car drove over somebody who lay in the road | 1 | mended: the traffic waits (js/th/folk/company.js). Tested in Node, not seen in the page again |
| the same | somebody put there by a place vanished at 55 m while still on the ground | 2 | mended: they stay to 160 m |
| the crowd of a street, walking and driving | people came and went before one's eyes | 2 | mended to 150 m (tools/test/staying.mjs) |
| people whom places and small scenes put there (`folk.put`) | they appeared at 42 m, in the picture | 2 | mended: 150 m where the place asks in time; the small scenes of the country 102 m at worst. The alms, tables and kerbs of `roadside` ask at 26 to 34 m, its stalls at 70 m, js/th/beach/life.js at 70 m: theirs, told |
| 28 of the 112 people of the stories, standing | patches of old paint on the trousers and cardigans of all old ladies | 2 | mended (js/th/folk/drawn.js) |
| the same | children had blank faces and pointed shoes | 2 | mended: head and shoes here, the living face is from `heads` |
| the bodies of the cast, counted | 18 had the body of another age (Ami, 28, that of an old woman); 35 changed their body at the wheel or on deck | 1 | mended: js/play/missions/bodies.js gives the seed; tools/test/castbody.mjs |
| all 65 things they do, one picture of each | the long drum was sunk into the belly, and white | 2 | mended (js/th/folk/hold.js) |
| the same | wide trousers become boxes in a deep squat (Nid, `kneel`) | 2 | mended: the cloth gathers round the folded leg (`gathered` in js/th/folk/drawn.js); the knees are still pointed |
| the same | a child does not show: map, count, close, point, take, shout | 2 | open, mine |
| the same | bow, smile, wink, raise, pick, press and the ghost dances hardly differ from standing | 3 | to look at in motion; the ghosts belong to Dan Sai |
| the same, 5 m away | the coarser figure of the old lady has torn knees when she sits, whole ones close by | 3 | open, mine |
| from `sukhothai`: Ta Tan and Uncle Kluea close by | white patches through the closed shirt; both hands or a forearm sunk into the belly of the older man | 2 | mended: js/th/folk/drawn.js (`uMend`), js/th/folk/model.js (`frontOf`), js/th/folk/stir.js (`round`) |
| the same | who works bare-chested in a story wore a black shirt | 3 | mended: an old shirt in a quiet colour |
| from `player-phone`: Pa Jaem in close-up on a phone | a coarse face without eyes | 1 | mended by `heads`; seen again on a phone page in the open, not in the scene itself |
| Pa Jaem writing | the hands lie at the thighs, no pen or pad | 3 | open, mine |
| from `hud`: the network cut while people load | whoever was half loaded stayed black for good | 2 | mended: simple figures stand in, the paint is asked for until it comes (`patient` in js/data.js, `sheet` in js/th/folk/drawn.js); seen before and after; tools/test/again.mjs |
| the same, the stand-ins | the simple figure of Bandit, a man, has long hair and a blouse | 3 | open, mine |
| Yaowarat at night, a tuk-tuk into a table with guests | whoever sat in the way slid 1.3 m aside in the sitting pose | 1 | mended: they stand up to jump and sit down again afterwards (`rises`, `sits` in js/th/folk/mind.js); tools/test/crash.mjs |
| the same (from `player-desk`: Henri Dunant Road) | people who jumped aside stood inside each other | 2 | mended (`room` in mind.js): in the test 755 pictures before, none after |
| the same, some seconds later | walkers who squeeze past the standing tuk-tuk overlap, 3 to 6 pairs of 37 | 3 | open, mine |
| hats, close by (Yai Bua, Nid) | a hat vanished when its wearer stood between the lens and the player, and the bun came through the crown | 2 | mended: js/th/folk/things.js (`worn`), extras.js (`SKULL`) |
| from `hero`: the player lies on the ground | passers-by walked through their legs | 2 | mended: 1.4 m of room (`me.lies`, js/th/folk/mind.js and index.js); in the page nobody nearer than 1.36 m; tools/test/folkmind.mjs |
| a full market street for a film | somebody close before the lens dissolves in dots | 3 | as it is meant: they would cover the player |

Not played yet: the other 84 of the cast close by, the real scenes with tools/dev/missions/live.cjs, any of this on a
phone, running into somebody on foot, stools thrown over beneath those who sit on them (tested in Node only), rain, night.
