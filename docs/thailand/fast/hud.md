# hud: what the words, maps and buttons over the picture cost

Tool: `NODE_PATH=$(npm root -g) node tools/dev/hud/cost.mjs URL [phone|desk] [--who] [--only stand,walk,drive,led,fly,map]`, an unpacked checkout. 12 s a case, on the
real page; every order to draw is dropped (no graphics card here), so these are milliseconds of the page's own thread. Single runs, they waver by some 0.03 ms
standing and walking and by 0.1 ms driving. One frame = own scripts (js/play/hud, js/play/map.js, js/ui.js) + styles + layouts + pre-paint + paint + layers of the
whole page, whoever asked for them.

## 28 December, before (7f9ec3370) and after

| ms a frame | phone before | phone after | desk before | desk after |
| --- | --- | --- | --- | --- |
| standing | 0.57 | 0.20 | 0.47 | 0.29 |
| walking | 0.70 | 0.25 | 0.54 | 0.26 |
| driving | 1.04 | 0.66 | 0.72 | 0.63 |
| driving with a way shown | 0.81 | 0.48 | 0.88 | 0.53 |
| flying | 0.30 | 0.17 | 0.41 | 0.14 |
| styles asked for in the middle of a script, a second (standing) | 60 | 3 | 31 | 2 |

The map after the touch on "Anywhere": there in 10 ms before and after, whole in about 1 s on the phone (files from this machine: the line is not in it). What the
closed map keeps: heap within the noise (1 MB); pictures of squares 8.3 MB before, 4.7 MB after on the phone (3.5 MB of them are the small map's).

## What it was

- `over.js` asked the window for its size at every frame (`innerWidth`): the browser goes over the styles of the page first. Now `size.js` keeps it.
- The light on the loading bar (`#load i::after`) ran on unseen for the whole game: styles and pre-paint at every frame. It ends with the loading.
- The small map asked for its own width, and named a font for the N on its rim, thirty times a second: both make the browser work out styles. The width is asked
  for when the window has changed, the N is a small picture made once (again when the letters have arrived).
- The language of the browser was asked for with every word.
- Names in the world: written only when they have moved, a box of their own (`contain: strict`), goals moved by the graphics card.

## What is left

- Driving: the number of the speed changes up to ten times a second, one layout and one paint each. The rest is the small map turning.
- `document.fonts.check` in a frame is dear (0.03 ms): tried for the N, taken back.
- There is no blur behind anything (`backdrop-filter`) and nothing animated without end in play, but the thumb shown to a newcomer until they walk.
- Not measured: a real phone, and what the text shadows cost its graphics card. They lie on layers that are painted only when words change.

Pairs of pictures (`tools/dev/hud/shots.sh`: folk, cmphone, fold, talk): the same to the dot but for squares of the small map that were still on their way.
