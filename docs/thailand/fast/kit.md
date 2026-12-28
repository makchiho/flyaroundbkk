# kit: what the places made by hand cost, before and after

All numbers from Node, without a browser, as on a phone (`small`), over all 165 folders of js/th. Tools: `tools/dev/kit/census.mjs` (triangles, by shape),
`tools/dev/kit/same.mjs --was=OTHER/` (is every model the same as before? and how long did both take), `tools/dev/kit/stand.mjs` (seconds until a place stands, and the page's own work).

## What it cost before
- All near models together 19.9 M triangles, the finest 55.0 M, from afar 1.8 M.
- The dearest shapes, near / finest, in thousands: images of the Buddha 2,808 / 6,663 (43 places), halls 1,546 / 3,195, altars 676 / 32, roofs 483 / 2,094, offerings 466 / 3,320,
  singhas 351 / 616, solids of revolution 261 / 655, stalls 220 / 1,443, salas 203 / 583, chedis 194 / 295.
- The same by the function that draws: karst.js 1,342 / 6,548, heads 1,139 / 1,939, ayutthaya/worn.js 1,035 / 1,908, bodies 779 / 1,357, andaman.js 674 / 1,510, patong/street.js 638 / 1,913,
  the rock of Erawan 567 / 1,694, scrolls of gables 460 / 1,334, market/goods.js 436 / 1,534, khmer.js 419 / 2,046, Hang Hong 311 / 1,183.
- The dearest parts: hall of Mae Klong 92,000, pagoda of the Tiger Cave 81,000, chedi of Wat Mahathat Nakhon 79,000, hall of Phumin 55,000.
- In the whole picture of a phone at six arrivals (1.0 to 1.4 M triangles a frame) **a place is only 12 to 18 %. The bare land is a third (262,000 to 392,000)**, the houses 72,000 to 154,000 and their shadows.

## What has been made faster
| what | before | after |
| --- | --- | --- |
| worker, all models of all places (10,209) | 271 s | 226 s (-17 %) |
| worker, eight temples (Phumin, Mahathat Nakhon, Chedi Luang, Chalong, Nong Waeng, Doi Suthep, Hariphunchai, Phra Singh) | 10.0 s | 6.8 s (-33 %) |
| of that: walls and floors to bump into (solids.js) | 2.4 s | 0.9 s |
| of that: the scrolls of a gable (`pack`) | 0.5 s | under 0.06 s |
| gables on phones, near models: Phumin, Chalong, Phra Singh | 187,000, 299,000, 301,000 | 168,000, 262,000, 277,000 |

One run each, on a shared machine; the old and the new were timed in turn in the same process, model by model. **The first four rows change no picture: all 10,209 models came out the same,
corner for corner** (`same.mjs`, before the next section was built). How: one list of numbers instead of an array for every triangle; whole numbers instead of texts as keys; the room for each
circle kept from one circle to the next; a limb whose box is too far away to matter is not asked (exact, not a guess); the square root for lengths where nothing is decided by them.

## Copies outside the picture are not drawn
A row of copies was drawn whole as soon as one of them was in view (found by `gulf`). Now each list is put in order, those in the picture first, and the picture draws only these; shadows and mirrors draw
the whole list as before. No shader changed, no call more, no list more (`see()` in js/th/kit/place.js). It is worked out for a view a little wider than the real one and only again when
the eye has turned by 0.03 or gone 30 cm. `tools/dev/kit/insight.cjs` on an emulated phone draws the same moment with and without it, at the arrival, looking four ways (0, 90, 180, 270 degrees):

| place | triangles of the place before, in thousands | after | points of the picture that differ |
| --- | --- | --- | --- |
| Mae Klong | 356, 309, 231, 219 | 227, 158, 160, 73 | none |
| Amphawa | 72, 47, 67, 53 | 46, 22, 45, 16 | none |
| Sukhothai, Mahathat | 113, 18, 13, 26 | 109, 9, 6, 10 | none |

Its price: 0.14 ms a picture in Node while the eye turns all the time, next to nothing when it rests. tools/test/place.mjs turns a camera 60 times in every place and fails if a copy that could be in
view is left out, or one is lost. A first margin of 0.12 (7 degrees) saved only 27,000 at Mae Klong instead of 129,000: a phone sees some 30 degrees.

## Floors that lay double
Sixty-centimetre slabs were to be looked at in six places; at the Tiger Cave the floor of the pagoda changed from tiles to marble with every step. The lid of a plinth lay at exactly the height of the
floor laid on it. `tools/dev/kit/coplanar.mjs` finds this from above in all places. Now a lid that a floor covers goes, and a smaller floor lies a centimetre higher (`over()` in mesh.js): the
Tiger Cave (1,440 m2), most of Phimai and Phanom Rung; by hand in the files of Nakhon Pathom, Nong Waeng, Big Buddha, Chiang Khan, Ko Panyee, Sam Yot and Sakae Krang.

## Bangkok's places made by hand (js/lm/) no longer hold the page up
Asked for by the table in houses.md, "Every task over 50 ms on three drives". Two means:
- **The yard** (js/lm/yard.js, yard-worker.js): the shapes of the bridges, the palace, Lumphini, Wat Arun, Wat Pho, the old town, the central station and the weekend market are made in one worker of
  their own, nearest place first. The page gets finished lists. `?still` pictures and browsers without that worker make them in the page, by the same code.
- **Steps** (js/lm/steps.js) for what has to stay in the page. `inOrder(k, builder)` runs a site of the building kit: what a piece tells the kit to do (walls, signs, trees, lamps) is noted down
  and then done for about 4 ms at a time, in the order it always had, because the kit numbers its parts as they come. `pace()` for loops, `board()` for large painted pictures: the browser
  only notes down what is painted and does all of it at the first read, so each step now reads one point.

All building jobs of js/lm in the page's queue, computer, one browser alone, six spots of 40 to 80 s (Asok, ICONSIAM, weekend market, Yaowarat, Democracy Monument, elephant building), one run each,
`th/next` at 1ce14de8e against th/kit; both runs stop after the same time, not after the same work:

| | longest | over 50 ms | over 16 ms | over 8 ms |
| --- | --- | --- | --- | --- |
| before | 304 ms | 8 | 66 | 191 |
| after | 66 ms | 1 | 13 | 88 |

The 66 ms were letters of Yaowarat; painted for real step by step since, the longest letter is 25 ms (292 letters, 2.5 ms on average).
**The aim of 8 ms is not reached everywhere**: single towers, signs and solids of the kit take 10 to 28 ms, and they are one call each.

Same shapes to the last number: `tools/dev/kit/samelm.cjs` notes every shape, lamp, tree, walker and painted picture of js/lm and of the building kit and compares two versions. No difference at the
river (924 and 924), Silom and Asok (559 and 559), weekend market (550 and 550); at Yaowarat, the old town, Wat Pho and Arun, the central station, Lumphini and the elephant building none in
what both runs had reached. It found two real faults on the way, both repaired (Soi Cowboy threw its dice in another order, Asok's trees came late).

**What the drives of `houses` say: nothing.** `bench.cjs desk --ways drives.json --only drive --rung 0` on packed pages, Yaowarat: before 30, 32, 22 tasks over 50 ms, after 107, 20, 51 (the first of each 180 s, the
others 90 s); old town 34 before, 93 after, one run; Hat Yai, where nothing of this is, 17 and 20. The same version differs by more than twice from run to run, so this neither shows a gain nor rules out a
loss. The tool waits until everything stands before it counts, so building is mostly not in it. A profile of both (`--names`, 90 s, Yaowarat) has nothing of js/lm in the twelve longest tasks of either, and the
same functions with the same shares: 24.7 and 25.5 ms a frame.

Still over 16 ms, in files of others: the first strip of a large picture (js/strips.js, 37 to 145 ms, once 305: the emulated card makes room for the whole picture there), `finish()` of the building kit
(js/hero, Asok 82 ms, Silom 33, river 28), js/lightmap.js 20 ms.

## Slices
`stand.mjs --profile` names the longest unbroken stretches of the page's work and what they were busy with (one run in the browser of the tools).
- Wat Mahathat Nakhon: 64 ms in one piece for what one bumps into, 52 of them only to find how far it reaches. The worker says that now: 27 ms, and no step over 11 ms in the middle round (13 before).
- Not the kit's, over 50 ms: Railay looks for the handholds of its climbers in one go (js/th/andaman-life.js:300, 73 ms); Phumin paints its murals in strips of 40 to 57 ms inside update() (js/th/phumin/mural.js:825).

## Tried, and it did not help
- `Math.hypot` replaced everywhere: 55 models of nine places came out different, because ties (which edge is the longest?) fell the other way. Only where nothing is decided by it.
- Three numbers packed into one of more than 32 bits as key of a Map: slower than text. Two levels of small whole numbers are fast.
- Thin things (under 10 cm) left out with distance: 22 to 30 % of a temple, but only 2 % of the whole picture. Not built.
- Triangles under the ground, without area, or twice in one place: 1,026,000, 46,000 and 63,000 of 19.9 M. The first is measured on flat ground and mostly wrong for hills.
- Rooms not drawn from outside: what stands inside the closed halls of the kit is 7 % of all near triangles (1.0 of 14.3 M), but at the first spots of the places only the White Temple,
  Phutthaisawan and Plai Laem draw any of it from more than 50 m away (about 20,000 each). Better done there, with a smaller `near` for a part of its own, than by a rule for all.
- A third, coarser near model for parts beyond 30 m (nothing under 10 cm, a third fewer sides): 73,000 -> 55,000 all round a place, on the average of 15; of the picture itself under 1 %. Not built.
- Copies outside a shadow map: there are none to speak of. The nearest map is 140 m wide, and at Mae Klong, Amphawa and Phutthaisawan 99 to 100 % of what is drawn into it lies within it.
- Images of the Buddha with a coarser net on phones: 30 % fewer triangles, about 1 % of the picture at a temple. Left as they are; they are what people look at.

## What a phone draws at four arrivals, a picture (all passes; `th/kit` with the above)
| | all | land | the place itself | its shadows | houses near and far |
| --- | --- | --- | --- | --- | --- |
| Phumin | 956,000 | 312,000 | 127,000 | 19,000 | 87,000 |
| Phutthaisawan | 1,090,000 | 205,000 | 144,000 | 47,000 | 248,000 |
| Sukhothai, Mahathat | 788,000 | 282,000 | 124,000 | 24,000 | 27,000 |
| Mae Klong | 1,480,000 | 274,000 | 333,000 | 118,000 | 105,000 |

## Dearest at the arrivals, all round, on a phone (`census.mjs --phone --arrival`), 160 places, 13.3 M
Shapes of the kit: images of the Buddha 1,182,000 (30 places), halls 697,000 (23), stalls 540,000 (32), roofs 357,000 (22), houses on stilts 253,000 (10), singhas 194,000 (8), pots 177,000 (38), boats 164,000 (34).
Shapes of the regions: ayutthaya/worn.js 707,000 (7), karst.js 619,000 (13), erawan-falls/rock.js 373,000 (9), phanom-rung/khmer.js 349,000 (2), andaman.js 314,000 (20), market/goods.js 261,000 (13),
phu-kradueng/low.js 199,000 (5), pha-sorn-kaew 187,000 (1), hin-sam-wan 186,000 (1).

Limestone (karst.js) looks dear in this list only because it is in 13 places: about 4,000 triangles for 48 m of cliff, 48,000 on average all round a place. Looked at, left alone.

### Heavy single parts, made lighter
A long part turns fine as a whole as soon as one end of it is near. These are cut now, by `g.nook()` or into several parts, with the same distances as before: what stands before the eye is as fine as it was.
Triangles of the whole place, all round its first spot, phone (`census.mjs --phone --arrival`, the same tool on both states):
| | before | after | how |
| --- | --- | --- | --- |
| Three Whale Rock | 194,000 | 128,000 | pieces of 31 m instead of 62 |
| Tiger Cave | 239,000 | 175,000 | the 16 small chedis of the pagoda are copies |
| Ko Panyee | 176,000 | 122,000 | lanes in squares of 90 m; posts without lids nobody sees |
| Golden Triangle | 161,000 | 110,000 | each kiosk for itself |
| Phanom Rung | 187,000 | 145,000 | each serpent's hood of a bridge for itself |
| Phuket Old Town | 235,000 | 204,000 | each house for itself |
| Chiang Mai Gate | 63,000 | 44,000 | each stall for itself |
| Phra Singh | 196,000 | 183,000 | each side of the library for itself |
| Phu Kradueng | 247,000 | 237,000 | twigs of the pine without lids |

Whole picture, in the same spots, before and after: Three Whale Rock 818,000 -> 702,000, Old Town 1,180,000 -> 1,113,000, Tiger Cave 848,000 -> 784,000, Ko Panyee 896,000 -> 846,000, Golden Triangle 837,000 -> 816,000.
One run each; people and cars differ from run to run and are in these numbers.
The Old Town now has 128 parts, as many as a place may have: whoever adds some there takes them from the houses.
Left alone: the heap of cabbages (57,000; it is 3 m wide, and seen from near it is meant to be fine). Not mine: the gates of Phanan Choeng, Phumin's hall.
`node tools/dev/kit/who.mjs PLACE 'PART' [LEVEL]` says which lines draw a part.

Seen again by night (phone) and on a computer's screen, day: two faults, both repaired. The small chedis of the Tiger Cave shone in the floodlight as if they stood on the ground (`g.base()`), and on phones the
next house in the Old Town lost the pattern of its floor 4 m away (`reach` 14 instead of 6.5). In the Old Town the parts run out: `census.mjs` gives them to the streets first, the game to the houses one arrives at.

### Copies whose plain model was hardly plainer (`tools/dev/isan/afar.mjs`), triangles of one from afar
Ladders and gangways of the river places 264 -> 124, buckets of flowers 98 -> 54, sacks 134 -> 62 (`mound()` in flowers.js, so every heap of flowers from afar).
All round the first spot, phone: Sakae Krang 62,000 -> 53,000, the flower market 192,000 -> 183,000, River South 73,000 -> 67,000. Still in that list, small: chairs of Kata and Karon, boards with wares on Phi Phi, benches of Hua Lamphong.
