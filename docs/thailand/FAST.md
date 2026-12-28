# Fast, and as beautiful as now

The owner, 28 December: make it run insanely well without giving up quality, until it can be posted. Until that is reached nobody builds new places, stories or
animals. What stands already is finished and pushed; what is only begun waits. This page is the order for everybody.

## When it is fast enough

| | phone (emulated iPhone 14, packed page) | computer |
|---|---|---|
| first picture | not later than the live site, aim: half its time | the same |
| fetched before the first picture | at most 12 MB | at most 25 MB |
| page's process on foot in Bangkok | 700 MB | |
| highest moment, journeys there and back included | 1000 MB | no growth over ten journeys |
| graphics card | 250 MB | 1.2 GB |
| one frame: triangles, draw calls | 0.7 M, 200 | 3 M, 500 |
| one frame: the page's own work (JavaScript, without the card) | 4 ms middle, 10 ms the slowest hundredth | the same |
| anything longer than 50 ms after the start, on foot, driving, flying | none | none |
| after a jump: ground under one's feet, everything within 100 m | 3 s, 8 s | 2 s, 5 s |

## What counts as proof

1. The same number, taken by the same tool, before and after. One change at a time. Three runs where numbers waver; give all three.
2. A pair of pictures of the same view before and after, phone and computer, day and night: `tools/dev/compare.cjs`. A visitor must not be able to say which is
   which. Less to see, blurrier, popping up later, flatter light: that is no gain, take it back.
3. Work that is not needed goes first (drawn twice, hidden, out of sight, made again every frame, kept after the card has it), then work that can be done once
   beforehand (tools/, files), then finer steps with distance. Fewer things to see is not on the list.

This machine has no graphics card: seconds a frame say nothing here. Count triangles, calls, painted dots (how often each dot is painted over), milliseconds of
JavaScript, long tasks, megabytes. Phone memory only with `th/half` there (`python3 tools/half.py`), or large photographs falsify it.

Triangles from `render.js` and `play.js` before 28 December, 05:00 were up to a million too high: a still draws the reflections whether water is in sight or not
(Lumphini 4.07 M, really 2.81 M). Now `--count` gives what a player has, and without it the line says so. `worst.mjs` never counted reflections.
The page's own milliseconds: `tools/dev/fast/bench.cjs`, with `--names` on an unpacked checkout for the functions.

Measure the PACKED page (`node tools/build.mjs`). Tools: `tools/dev/memory/{phone,phone-places,travel,who,holders,start}.cjs`, `tools/dev/compare.cjs`, `?bench`.

## A long part has to be cut

A part becomes fine as a whole: as soon as you are within `close` metres of its nearest corner, all of it is, to the far end. So whatever is longer than about twice its `close`,
or is a row of things, is cut. What stands before the eye stays as fine as it was; keep the old distances.

- **One long body** (a rock, a wall, a way): several parts, each with the same `near` and `close`. The Three Whale Rock was cut every 62 m and is now cut every 31 m: 194,000 -> 128,000
  triangles all round its first spot on a phone, and no seam to be seen. Neighbours must take their points along the cut from the same function, or a gap shows where a fine piece meets a plain one:
  look along the cuts from 10 to 40 m away.
- **A row of fine things in one part** (stalls, houses, serpents at a bridge): `g.nook((g) => stall(g, ...), reach)` round each, with the part's own `close` as `reach`,
  or more where that is less than 12 (in the Old Town the next house lost the pattern of its floor 4 m away: 6.5 became 14; on phones only .55 of it counts). The function runs later and with
  another `g`: use the one it is given, also in helpers that hold on to the outer one.
- **More than four of the same**: `P.copies`; each then has its own distance. Light from below (`P.flood`) counts from the foot of the copy: one that stands on a roof or terrace
  needs `ground: 0` in its options (the height of the lamps), or it shines at night as if it stood on the ground.
- Compare by night too, and on a computer: both of these faults showed only there or then.
- A place has room for 128 parts, nooks among them. When they are used up, a nook is drawn with its part again, as if it were not there.
- Copies need a plain model that is really plain: it is drawn for all of them, up to `far`. `node tools/dev/isan/afar.mjs PLACE` names those where it is not.

Which part is worth it: `node tools/dev/kit/census.mjs --phone --arrival PLACE`, then `node tools/dev/kit/who.mjs PLACE 'PART' 2`.

## Who

- `frames` leads: the bench of one minute on foot, one driving, one flying over Bangkok, a small town, a mountain road (own work per frame, long tasks, by
  function), then memory over journeys. The others take from its list.
- `hero` Bangkok's hand-made blocks and the way back. `ground` land, roads and houses of the country, the files' size. `sky` the light, sky, water and everything
  painted over the whole picture. `trees` all green. `houses` and `roadside` towns and streets close by. `drive`, `walk`, `transit` all that moves, by milliseconds.
  `animals`, `sound`, `hud`, `missions` their own, and what they cost while nobody looks at them. `kit` the shapes all places share.
- `eyes` the first minute as a stranger has it: slow line, slow phone, bytes and seconds up to the first step.
- `chiangmai chiangrai ayutthaya sukhothai isan phuket andaman gulf`: a table of every own place on a phone (arrival: triangles, calls, MB, seconds until it stands),
  the worst first, each brought under the limits with a pair of pictures.

Everybody writes numbers and pairs into a file of their own, `docs/thailand/fast/NAME.md`: before, after, how measured, what was tried and did not help.
