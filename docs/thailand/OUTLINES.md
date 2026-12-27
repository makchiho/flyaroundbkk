# Rectangles or outlines: what would change in Bangkok

For a decision; nothing has been changed. `pipeline/buildings.py` turns a house into its best fitting rectangle unless it is over 130 m²,
fills less than 82 % of that rectangle and is no shophouse, pitched-roof house or shed (`poly = ...`, near the end of `run`).
The question was whether outlines for skewed houses would free the lanes that run through something solid (509 points within 1.5 km of Yaowarat).

## How it was measured

The outlines of 36,410 houses of today's Overture map (Yaowarat and a suburb near Lat Phrao, 3 km a side each) were put through the same rules and
laid over the blocked points. 477 of the 509 are blocked by houses; the same 477 come out blocked with rectangles from this map, so the sample is
the same map as ours. The rest are posts, boxes and decks and have nothing to do with it.

| what | houses changed | points still blocked (of 477) | data |
|---|---|---|---|
| as it is | 0 | 477 | 51.3 MB in all `data/t*.png` |
| **rectangle shrunk to the true area** (same middle, angle and proportions) | all, most by next to nothing | 381 | the same |
| outline where it fills < 90 % and is over 40 m², any kind | 11 % | 348 | about +3.3 MB (+7 %) |
| outline where it fills < 95 % and is over 40 m², any kind | 18 % | 297 | about +5 to 6 MB (+11 %) |
| outline for every house | 96 % | 289 | about +12 MB (+25 %) |

The megabytes are reckoned, not built: packed size of a house in the sample (a rectangle 11 bytes, an outline 15 to 22) times Bangkok's 3.04 million rectangles.
The sample has only two districts, so take them as good to a third or so.

## What it says

- **Outlines cure at most four in ten.** 289 points stay blocked with the exact houses: there the line of the street itself passes through a house in the map,
  or closer to it than half a car. That can only be cured on the side of the streets (move the line to the free middle, or let no cars into such a lane).
  My earlier note that the rectangles were the cause of all the rest was wrong.
- Most houses are rectangles already: half of them fill 99.8 % of theirs, three quarters more than 96.9 %.

## What outlines would cost in looks and time

- Kinds 0, 1 and 8 (rows of shops, houses with a pitched roof, sheds) are drawn as instances of one box, with roofs, shopfronts, awnings and signs that
  know a front and a depth. An outline is a mesh of its own with a flat roof (js/worker.js). A shophouse as an outline loses its pitched roof
  and what is hung on its front, unless `houses`, `signs` and the roofs learn to work on outlines. That is most of Yaowarat's charm.
- Each outline has 4 corners a wall and its own roof instead of a place in a list of instances: 24 to 34 bytes raw instead of 16 in the file, and hundreds of
  bytes instead of a few dozen on the card.
- All of Bangkok would have to be built anew, and what is made by hand and finds its houses by place (`hero.ring`, heroes, tests) looked through again.

## Proposal

1. Do not go over to outlines.
2. When Bangkok's data is built anew for another reason, shrink rectangles that fill less than about 95 % to their true area. No bytes, no change of kinds,
   up to 96 points fewer (that many when all are shrunk). The price: gaps of a few decimetres may open in rows of skewed shophouses. Look at Yaowarat and Talat Noi before keeping it.
3. The larger half belongs to the streets: when a lane is read, `js/traffic/net.js` could move it to the free middle, up to 1.3 m (with `drive`).
