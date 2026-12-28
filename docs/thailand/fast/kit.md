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

## Slices
`stand.mjs --profile` names the longest unbroken stretches of the page's work and what they were busy with (one run in the browser of the tools).
- Wat Mahathat Nakhon: 64 ms in one piece for what one bumps into, 52 of them only to find how far it reaches. The worker says that now: 27 ms, and no step over 11 ms in the middle round (13 before).
- Not the kit's, over 50 ms: Railay looks for the handholds of its climbers in one go (js/th/andaman-life.js:300, 73 ms); Phumin paints its murals in strips of 40 to 57 ms inside update() (js/th/phumin/mural.js:825).

## Tried, and it did not help
- `Math.hypot` replaced everywhere: 55 models of nine places came out different, because ties (which edge is the longest?) fell the other way. Only where nothing is decided by it.
- Three numbers packed into one of more than 32 bits as key of a Map: slower than text. Two levels of small whole numbers are fast.
- Thin things (under 10 cm) left out with distance: 22 to 30 % of a temple, but only 2 % of the whole picture. Not built.
- Triangles under the ground, without area, or twice in one place: 1,026,000, 46,000 and 63,000 of 19.9 M. The first is measured on flat ground and mostly wrong for hills.
