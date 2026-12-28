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

## Floors that lay double
Sixty-centimetre slabs were to be looked at in six places; at the Tiger Cave the floor of the pagoda changed from tiles to marble with every step. The lid of a plinth lay at exactly the height of the
floor laid on it. `tools/dev/kit/coplanar.mjs` finds this from above in all places. Now a lid that a floor covers goes, and a smaller floor lies a centimetre higher (`over()` in mesh.js): the
Tiger Cave (1,440 m2), most of Phimai and Phanom Rung. What is left lies in files of the places, see handover/kit.md.

## Slices
No step of the kit is over 50 ms at an arrival (`stand.mjs`, six places): the longest are 44 ms at Railay before it stands and 38 ms at Phumin.

## Tried, and it did not help
- `Math.hypot` replaced everywhere: 55 models of nine places came out different, because ties (which edge is the longest?) fell the other way. Only where nothing is decided by it.
- Three numbers packed into one of more than 32 bits as key of a Map: slower than text. Two levels of small whole numbers are fast.
- Thin things (under 10 cm) left out with distance: 22 to 30 % of a temple, but only 2 % of the whole picture. Not built.
- Triangles under the ground, without area, or twice in one place: 1,026,000, 46,000 and 63,000 of 19.9 M. The first is measured on flat ground and mostly wrong for hills.
