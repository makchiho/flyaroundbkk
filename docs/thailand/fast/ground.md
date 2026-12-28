# Speed of the land: numbers

Every line: what, tool, before, after. This machine has no graphics card: times compare, they are not those of a phone.

| What | Tool | Before | After |
| --- | --- | --- | --- |
| Phone, Ko Lipe, page's heap at its peak | tools/dev/memory | 133 to 153 MB | 93 to 102 MB |
| Phone, Nakhon Pathom, arrays of the railways' worker at the end | who.cjs | 105 to 147 MB | 9 MB |
| Phone, Nakhon Pathom, whole browser at its peak | arriving | 1529, 1380, 1410 MB | 1465, 1427, 1334 MB (no gain to be claimed) |
| Phone, start in Bangkok, all there for the first picture | tools/dev/frames/load.cjs --phone --bare --mbit 100 | 4.14, 4.29, 4.69, 4.77 s | 4.36, 4.48, 4.53, 4.74 s (the same) |
| edges.mjs, now in two | itself | 83 s | 77 s and 6 s |

What a phone fetches after a jump (tools/dev/ground/fetched.cjs): Chiang Mai 20.9 MB, Nakhon Pathom 13.0, Isan 9.1, Doi Inthanon 6.8, Patong 3.5,
Doi Suthep 0.5. The wide squares th/land/mg are 3.1 to 4.5 MB of it: next.

## Triangles of bare land and sea on a phone, 28 December

`WAIT=40 node tools/dev/ground/tris.cjs URL phone LON,LAT ...`, both on `th/next` of that morning; thousands (before: 30 or 25 s wait).

| Place | Before | After | of it sea |
| --- | --- | --- | --- |
| Chiang Mai, street 98.9885,18.7882 | 156 | 75 | 6 |
| Samila 100.5955,7.2140 | 261 | 87 | 54 |
| Patong 98.29663,7.90121 | 292 | 152 | 36 |
| Phuket Town 98.3880,7.8846 | 244 | 126 | 19 |
| Doi Suthep 98.9216,18.8050 | 250 | 96 | 3 |
| Sum | 1203 | 536 | 118 |

Not touched: the hills' own shadows, up to 39 + 72 + 83 at Doi Suthep. What is lost stays under nine tenths of a dot, at shores a tenth of that.

Main thread while walking in Nan (`bench.cjs URL phone --secs 20 --only nan,walk --names`, two runs each, in turns): the land's `draw` 0.92 and 0.85 ms
before, 1.00 and 0.91 after; the whole frame's median 8.3 and 7.4 before, 8.5 and 7.4 after: no gain there, within the noise. Draw calls 145 -> 152.

Undergrowth near the eye on a phone (`plants 0` and `plants 1`), the same number of plants to a square metre, but in squares of a quarter of the size, so that
fewer stand beside the picture: Phu Kradueng 101.7996,16.8705 109k -> 59k, Patong 98.29663,7.90121 54k -> 43k.

## Does one see the ground change its fineness?

`tools/dev/ground/step.js`, whole game, full quality, 800x450, with eye, clock and chance standing still, sixteen pictures from an empty memory each. The same picture
again differs in 0 dots; an eye 2 cm higher is seen (75 to 560,000 dots in a million). All squares changed at once from coarse to full, far more than ever change in one
picture (dots in a million that differ by more than 8 of 255; by more than 24: none anywhere):

| | places | dots in a million | greatest | triangles saved |
|---|---|---|---|---|
| Samila, 150 m up | 4 | 22 to 139 | 20 | 249 to 308k |
| Samila, from a car | 1 | 0 | 7 | 292k |
| Doi Suthep, 150 m up | 4 | 19 to 28 | 23 | 181 to 198k |
| Doi Suthep, from a car | 2 | 0 | 0 | 296 to 312k |
| Doi Suthep, 600 m up, evening | 1 | 6 | 13 | 126k |

So a single step is not to be seen in these places, at the shore or on a ridge. No moving film was made. (An earlier version of this table, with leaves and waves
moving, could not tell and is gone.)

## The hills' own shadows

A ray on its way to the sun enters a hill only where the ground rises towards the sun more steeply than the ray. A square without such a place throws no shadow and is
left out of the three maps (`shades()` in js/land/coarse.js). Doi Suthep, triangles of the hills in the three maps together, before and after; the picture is the same but
for what the meshes above change (`step.js`, maps drawn anew each time):

| | before | after |
|---|---|---|
| 150 m up, 9 h | 136k | 11k |
| 300 m up, 8 h | 125k | 38k |
| 600 m up, 16 h | 72k | 37k |
| from a car, 16.30 h | 184k | 137k |

Moving at 80 km/h 60 m above the ground there, 9 h, 240 pictures: 137k before, 10k after; choosing them .05 ms a picture (before .02 and .11 in two runs), drawing the land
3.3 ms in the middle both times (on this machine without a graphics card, with the measuring of squares in it).

In the last hour before the sun sets it saves next to nothing: then nearly every slope is steeper than the light. Tried and taken back: fewer corners in the maps. With
every fourth one a mountain square loses .3 to 10 m, and the shadows would change.

## Memory while a phone arrives: it is not the satellite pictures

`tools/dev/ground/peak.cjs 3 phi-phi URL URL`, unpacked page, highest moment of the page's process, MB: as it is 1067, 1034, 1192; with no satellite picture opened at
all (a version for this test only) 1220, 1158, 1208. So the 40 (Phi Phi) and 35 (Thi Lo Su) pictures unpacked in an arrival cost time, not the peak. Tried
on the recorded questions: keeping more or smaller pieces in the same memory saves 5 to 10 of the 40. Not built.
At the peak (`account.cjs`, 65 s, 986 MB): arrays 376, scripts' heaps 263 with 89 in use, malloc 126, webgl 55. The land's worker holds 100 to 135 of the arrays.

Garbage while driving in Bangkok (`tools/dev/drive/ms.cjs ground --go drive --garbage`): js/land/boulders.js 31 KB in every picture before, below the 25 largest and
out of the list after: it looks round again only when the eye has moved six metres or something is missing. Ko Nang Yuan: 246 boulders before and after, same places.

## The land's worker on a phone: what it holds, and what it throws away

The worker gives the same land byte for byte (checksum of all 146 pieces round Phi Phi, Patong, Chiang Mai: `tools/dev/ground/worker-memory.mjs`; new there: `WHO=1` says which line holds what).

- **Held.** What covers the ground is kept as blocks of 4 x 4 dots, each pattern once (js/land/tight.js), a tile 0.7 to 0.9 MB for 4.2; the towns behind beaches only where there are any;
  the water's surface as whole numbers. Tables known by name, without the 10.5 MB that only the test adds: Phi Phi 103 -> 60 MB, Patong 105 -> 65, Chiang Mai 69 -> 53 (with up to 25 of
  unpacked pictures in them, which go after three seconds). What is left: heights of four tiles 17, two tables of what is built 8.4, the wide cover 6.7 (would be some 2 with 78 m).
- **Thrown away** (`tools/dev/ground/young.cjs`: small things only, first 80 s of an arrival at Phi Phi, sampled): the land's worker **21.3 GB before, 2.2 to 2.5 after**; the page 1.7 to 1.8; the smith of the
  rocks 0.8 to 1.2, too much, see below; nobody else above 0.2. Nearly all of the 21 came from js/th/pads.js: for every point of the ground the whole outline of every place about was walked, each corner taken as a
  list of two. Now flat numbers in strips. 338,160 points of 175 places answer as before but for three, which lie at exactly `soft` metres from the box of an outline and further from the outline itself:
  there the old one said "within", wrongly.
- **In the browser** at Phi Phi, `account.cjs` at the highest moment, one run each: arrays 325 -> 247 MB, scripts' heaps 354 -> 230, of that room for young things in the workers 120 -> 30, the process 1017 -> 935.
  The page itself still takes 64 MB of such room and has no single culprit: the largest, `next` (lists taken apart), is 5 % of it.
- **Until the land stands** (`tools/dev/ground/arrive.cjs`, a quarter / half / all of the windows, s, in turns): Phi Phi middle of three 9.0 / 10.9 / 70.0 before, 9.5 / 10.4 / 55.0 after (all: 62 to 75 against 54 to 64);
  Doi Suthep, one pair, 8.7 / 9.8 / 59.5 and 9.5 / 10.3 / 15.5. The first quarter waits for the page, not for the worker.

## The wide squares (th/land/mg): lighter files, tools/wide.py

`python3 tools/wide.py [land folder]` writes, from th/land/mg, `th/land/ms/` for everybody (without the two tables of water, which nobody reads) and says `"slim": true` in th/land/index.json. Only with
`--phones` it also writes `th/half/mg/` for phones (cover with a dot for every 78 m, the kind most of the four have) and says `"half": true`: that waits until after the post; `--check` compares every number. Without these words, or where a file is missing, the game reads mg/ as before:
run it again after the pipeline has written the index. mg/ itself is not touched, but no longer needed online.

- 157 squares here: 88.5 MB -> 80.2 without the water, 43.8 with 78 m; an arrival reads four of them. 90 s for all, the check 11 s. With 78 m the land's worker on a phone holds 3 MB less.
- Computers: heights and cover the same number for number. Phones: pictures at 844 x 390 (three times as many dots) from 300 m up at Phu Kradueng, Khao Yai and Chiang Mai, two ways each, in the dry
  season and in September. Dots that differ by more than 8 of 255, a million: Phu Kradueng 1661 and 650 dry, 4037 and 6443 in September (fields seen past the edge of the plateau); Khao Yai as many as between two
  runs of the same; Chiang Mai 464 and 130 dry (none between two runs), in September fewer than between two runs. Side by side at six times the size I cannot tell which is which, so 78 m will do at every distance.
- A first round of these pictures was worth nothing: the server of the workshop gives out its own copy of the index (.work/th), and both rounds read mg/. The numbers above are from runs whose files were
  counted in the server's log.

## Before the first picture: triangles of the water and main roads of Bangkok (tools/shore.mjs)

js/static.js reads js/land/cut.bin (141 kB) for data/watercut.png (480 kB) and js/land/mains.bin (203 kB) for data/major.png (330 kB): **811 -> 344 kB**. Files in data/ are unchanged, and where a new one is missing
the old one is read (looked at: phone and computer start, nothing but two warnings).

- The triangles were whole numbers, three to a triangle; now one, the corner over a side that is known (js/triangles.js). The same 282,068, each the same way round: the tool checks it whenever it writes.
- Main roads in steps of 5 cm (they were 32-bit floats). Of 54,109 points none moves by more than 3 cm on either axis; of 151,286 street lamps along them there are 4 fewer.
- The worker is no slower: water after 0.7 to 0.8 s, 0.8 to 1.2 before, one run each way, twice. `node tools/shore.mjs --check` says whether the three files go with the data.

## The beach and the rocks: rubbish

- **js/th/beach/index.js**: standing at Patong 11 to 12 kB a picture before, 1.3 after (tests of half the ground still missing, software renderer; `andaman` had measured 32 to 35 in another way), .018 to .021 -> .011 ms.
  Squares by number, looked through anew only after six metres, at the hour the loungers are put away, when a place is to be asked about again, and every sixth picture while ground is missing. Old and new
  walked side by side through a made-up country, 60,000 pictures at 1.4 to 60 m/s: the same squares whenever the eye rests, the same 570 laid out; on the move the edge 520 m away comes some metres later.
- **js/th/karst-field.js, karst-thin.js**: three rocks with everything on them 2.1 -> 1.05 GB and 1.70 -> 1.41 s (middle of five), 869,792 numbers the same; all 882 pieces of th/karst at 15 places come out the same byte for byte.
  In the page this is little: the 0.8 to 1.2 GB above were measured in a workshop without th/karst, where every rock is hewn. With the files, as online, the smith makes 650 MB before and 550 after, one run each.
- js/th/karst-stamp.js is left as it is, so the files of th/karst online go on being found, and rightly. But `node tools/karst.mjs --check` says that the code has changed, until the tool has run again: then every file
  has a new name, and stamp and files must go online together.
