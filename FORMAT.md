# The files of the country (th/)

All places in country metres: UTM 47N minus (665500, 1520000), E east, N north. Tables are the 8-bit grey PNG containers of `js/data.js` (`table()`), unless stated.

## Squares
- **Map tile** `a_b`: 5 km, west edge E = -25500 + 5000 a, south edge N = -30000 + 5000 b, a and b whole numbers, negative west and south of Bangkok. Same grid as Bangkok's data/t files (0..13, 0..11), which stay in use there.
- **Land tile** `A_B`: 20 km = 4 x 4 map tiles, west edge E = -25500 + 20000 A, south edge N = -30000 + 20000 B. Bangkok lies in A 0..3, B 0..2.
- **Frame**: 80 km, middle at a multiple of 80000 m (js/land/frame.js).

## th/land/: heights, water, cover, pictures (written by pipeline/country/land.py, read by js/land/files.js)
Read it only through `js/land/files.js`: plain functions on typed arrays, no three.js, DOM or canvas (only `picture()` makes an ImageBitmap,
on the page or in a worker). It keeps nothing; you keep what you need. All grids: first point south-west, eastwards, row by row to the north;
`h`, `w`: whole numbers, **metres = -100 + 0.05 n** (`BASE`, `UNIT`).
```js
const T = await tile(A, B)          // one file, th/land/g/A_B.png, everything but the picture; null: nothing there (open sea, abroad)
heights(T, n = 513)                 // Uint16Array n x n, points shared with the neighbours along the edges; n = 1025: 19.5 m, sharper cliffs
water(T)                            // { n: 513, level, kind }: surface and kind of the nearest water, filled in everywhere; kind 0 = none within 400 m
shore(T, { n, x, y, size, nodes })  // Int16Array n x n, decimetres to the shore, positive on water, +-508 m. Default 2048 x 2048 at (i + .5) / n.
                                    // Worked out from the outlines: ask for any part as fine as you like (2.5 km at 2.4 m takes 20 ms)
cover(T)                            // Uint8Array 2048 x 2048 at (i + .5) / 2048 (9.77 m)
await picture(A, B, flip)           // ImageBitmap 2048 x 2048, north up (flip: south up like the grids)
wide(a, b), widePicture(a, b)       // squares of 80 km, a = floor(A / 4), b = floor(B / 4): the same functions work on them,
                                    //   heights 513 x 513 (156 m), cover and picture 2048 x 2048 (39 m); no shore()
far(), farPicture()                 // the whole country, see below
bank(h, d, w, sea), BANK_GLSL       // the ground where land meets water, see below
```
**Heights are those of the bank, also above water.** Narrow rivers and cliffs do not fit on a grid, so the water is not cut into `h`: near a shore
`h` goes on over the water as high as the land beside it stands (further out than 60 to 160 m it sinks to the surface). The ground is
`bank(h, d, w, sea)` with d from `shore()`, w = `level`, sea = `kind == 1`: exact to a few metres whatever the grid. On land it is never lower
than the water beside it. Wide squares and `far` have the bed cut in already (water 3 m deep or more).
- Bare earth: buildings and trees taken off. Plains are smooth to 0.3 m, slopes keep their detail (source: 30 m). Error usually 1 to 3 m, under
  dense forest up to 8. Bangkok's old area (E -20500..44500, N -30000..25000) is 0, the land rises from it over 7 km.
- `kind` of water: 1 sea (level 0), 2 river (falls steadily downstream), 3 lake or reservoir (level), 4 canal, 5 pond. Outlines from the map (a few
  metres exact); rivers drawn as a line only are 14 m wide, canals 9, or as wide as the map says; ponds the map lacks come from the satellite (3 to
  5 m exact, over 0.4 ha). Streams and ditches are not water here. In the old area of Bangkok all but the sea lies at -0.5.
- `cover`: KIND of js/land/index.js and **14 rubber, 15 oil palm, 16 coconut**. How sure: water, mangrove, town 95 %; forest, paddy, rubber, oil palm 85 to
  90 %; crop 80 % (all fields that are not rice: cane, cassava, maize, vegetables); sand on sea coasts 80 %, coconut 70 %; orchard only where the map
  draws one (many are missing and say forest); grass, shrub, marsh and bare often mixed up; rock = walls steeper than 45 degrees and what the map
  draws. `forest` in the plains is any group of trees larger than about 30 m, the trees of a village too.
- Pictures: the median of a year (Sentinel-2, 2021), haze off, colours as in Bangkok's data/g0.webp. Sea and wide water are blurred to one soft colour.
- `index.json`: `{ version, tiles: ["A_B", ...], wide: ["a_b", ...], far, credits }`: what is there.
- `far()`: the region with its neighbours, E -385500..602500, N -950000..802000. Its head `T.c`: `e, n` = country metres of the first height, `step` = 1000,
  `cols` x `rows` = 989 x 1753: `heights(T)` gives them all, row by row from the south-west, sea and wide water at -4, mountains at nearly their full
  height; `farShore(T)` = `{ d, sea }` at the same points. `cover(T)` and `farPicture()` have points of `pstep` = 500 m, `pcols` x `prows` = 1976 x 3504,
  corner at `pe, pn`.
- The wide squares reach some 45 km beyond the border and the coast. Until the tiles of a place are made they are drawn from coarser sources (the
  head says how many of its 16 tiles a square was made from: `T.c.tiles`); they are drawn again when the country is through.
- Rubber on some islands is a guess where the source has gaps. The sea in the pictures is one smooth colour, turquoise in the shallows.
- Size: a tile is 0.6 MB on average (open sea 0.01, at most 1.2), 0.4 of it `g/` (cover and heights about half each) and 0.2 the picture. The whole
  country: 1,858 tiles, 1.02 GB; 183 wide squares, 0.12 GB; `far.*` 2.5 MB. Tiles end 17.5 km beyond the border and the coast.

## th/map/: buildings, roads, rail, trees (written by pipeline/country/map.py, read by js/land/mapfiles.js)
`await mapIndex()` once, then `has(a, b)`, and `await mapTile(a, b)` gives the table js/worker.js knows from data/t*.png (pipeline/FORMAT.md,
"Layout of the PNG tables") or `null`. Works on the page, in workers (`mapIndex('/th/map/')` where the address is another) and in Node. A
file holds up to 16 neighbours; the last 24 files are kept, so neighbours cost nothing, and `bytes` counts each file once.

What is new against Bangkok's tiles:
- `rf` flags: 1 link, 2 one-way, 4 has heights, **8 unpaved, 16 bridge, 32 tunnel, 64 track** (two wheel ruts).
- `rq` and `names`: `names[rq[i] - 1]` = `[English, Thai, number]` of road i (any may be ''), `rq[i] == 0`: no name. Numbers are those of the
  signs: '1', '118', '1095', 'ชม.3029' (rural roads of a province).
- **Bridges (16)** are one line from bank to bank, up to 5 km, never cut. The deck hangs on a straight line between the heights of the ground
  at its first and its last point; `rh`, if there (4), is what it rises **above that line**: flyovers climb over the road below, long bridges
  arch a little, short ones have none. **4 without 16** (branches of large interchanges, elevated railways): above the ground at that very
  point. Where a bridge begins both are the same, so everything meets.
- Tunnels (32) have no heights: from mouth to mouth in a straight line, or below the street in a town.
- Building kinds as in Bangkok: 0 row of shophouses, 1 house with a pitched roof, 2 plain low building, 3 flats, 4 offices, 5 hall, shed,
  greenhouse, 6 large and broad, 7 temple hall, 8 roof on posts. Of a kind 7 the wall is 0.55 `bh` high, the roof 0.62 of the width
  (js/shade/box.js).
- **`bu`, `pu`**: what a building is used for, beside `bk` and `pk`; 0 mostly: nobody knows. 1 school, 2 hospital, clinic, 3 office, authority, police,
  4 hotel, resort, 5 factory, warehouse, 6 farm building, 7 greenhouse, 8 shop, market, 9 surely a dwelling, 10 roof of a petrol station, 11 mosque,
  church, 12 on temple ground but no hall, 13 sports hall. Temple halls (kind 7) have 0.
- **`sx sy sk sq`**: points beside the road, places like `bx by`, `sq` like `rq`; `c[k][8]` says how many lie in cell k. Kinds `sk`: 1 traffic lights,
  2 crossing, 3 bus stop, 4 petrol station (without a name: no brands), 5 market, 6 toll booth, 7 motorway exit (its number as third part of the
  name), 8 kilometre stone (the distance as third part, if known), 9 viewpoint, rest area, 10 police, 11 street lamp. Far from complete.
- `rw`, the width of the asphalt with its shoulders: from the number of lanes where the map has it (45 % of trunk and primary roads, 29 % of class 3, 17 % of class 4), else by class.
- One long outline along a street that is a row of shophouses stays one box of kind 0: divide it by some 4 m.
- Single trees only where the land's cover says town (6), thinning out with the houses; everywhere else `js/land/` plants. Bangkok's own tiles (data/t1..13_0..10 without t12_0 and t13_0) are not here. The row b = 11, the column a = 0 and the tiles 12_0 and 13_0 are the country's: Bangkok's houses begin at E -22917 and end at N 25265. `own(a, b) = a > 0 && a < 14 && b >= 0 && b < 11 && !(b === 0 && a >= 12)`. A road across the seam is drawn once: here is only what Bangkok's own tiles do not draw. Houses stand clear of streets of class 0 to 5 as far as a third of a house allows; on class 6 (service lanes, driveways) some still stand in the way. The whole country: 20,515 tiles in 5,553 files, 587 MB, the largest 0.56 MB; `far/` 124 files, at most 0.18 MB.

Files: `index.json` = `{version, release, land: {"A_B": [mask, cut]}, credits}`; bit i + 4 j of `mask`: tile (4 A + i)_(4 B + j) exists.
`cut` 16: all in `A_B.png`. Otherwise by quarters, `A_Ba.png` (south-west), `b` south-east, `c` north-west, `d` north-east; where bit q of
`cut` is set, quarter q is cut into single tiles `A_Bqa` ... `A_Bqd`, in the same order. A file is a PNG container (`bytes()` of js/data.js):
u32 length of a JSON head `{"a_b": [offset, length]}`, then the tables. In a table (`d: 1` in its head) `px py` and `rx ry` are kept as steps
from point to point, each ring and line starting anew; `unpack()` adds them up. Empty arrays are left out and come back empty.

Far view: `far/X_Z.png`, one for each frame of 80 km (X = O.x / 80000, Z = O.z / 80000 of js/land/frame.js; `index.far` lists them), read with
`await farView(X, Z)` -> `{major, sky}` or `null`: the arrays of data/major.png (classes 0 to 3 and rail, thinned) and data/sky.png (buildings
higher than 25 m or larger than 3000 m2). There x is metres east and y metres north **of the frame's middle**.

## th/net/: finding the way (written by pipeline/country/net.py, read by js/land/netfiles.js)
- `main.png`: all roads from motorway to tertiary with their links. `trunk.png`: motorways and trunk roads only, coarser, for a first drawing.
- `A_B.png`: every street that can be driven in that land tile (service roads and tracks too, without driveways and parking aisles), main roads
  included. `index.json`: `{tiles: ["A_B", ...], main: true, trunk: true}`. Bangkok has them too. Sizes: 2.7 MB,
  0.2 MB, and 5 to 880 kB a tile (60 MB in all).
- Everywhere a node is a junction, given in whole **decimetres** of country metres, and the same junction has the very same two numbers in every
  file: join tiles with their neighbours and with the main graph by `x, y`. Every node of the main graph is also a node of its tile, and where a
  main road leaves a tile there is a node of the main graph on either side, so from any street the search reaches the main graph within the
  tile. An edge that crosses the border is in one of the two tiles only.
- `await net(url)` -> `{nodes, edges, x, y, from, to, cls, flags, kmh, name, ref, first, px, py, long, names, refs}`, plain typed arrays, explained
  at the head of js/land/netfiles.js. `kmh` is the speed one really drives there (class, surface, bends), `long` metres along the line. Edges
  with flag 2 only from -> to. Flags as in the map tiles: 1 link, 2 one-way, 8 unpaved, 16 bridge, 32 tunnel. Points between the ends are
  within 3 m of the road in the main graph and 1.2 m in the tiles.

- Ferries are not in it: Ko Samui, Ko Chang, Ko Lanta ... are nets of their own. Expect "no way".

## th/areas.png, th/places.png, th/places/: names (written by pipeline/country/map_places.py, read by js/land/placefiles.js)
- `await areas()` -> `{provinces: [{en, th, box, rings}], districts: [{en, th, province, x, y, box, rings}], where(x, y)}`: 77 provinces, 928
  districts (Bangkok's khet too), `province` a number into `provinces`, `x, y` the district's main town, `rings` in country metres (steps of
  10 m, some 50 to 100 m from the true border, neighbours share the very same line; islands under 4 ha left out). Districts of a provincial
  capital are "Mueang ...", "เมือง...". Three districts have no name (`''`): show their province.
- `await places()`: what is worth knowing in the whole country; `await placesOf(A, B)`: everything with a name in a land tile, or `null`.
  Rows `[English, Thai, E, N, kind, rank, province]`; one of the names may be `''`; rank 0 to 9 = how early to show it.
  Kinds: capital, city, town, village, hamlet; airport, station, bus, pier; island, beach, bay, cape, peak, waterfall, cave, spring, lake, dam;
  park (national), reserve, garden, zoo, view, historic, museum; wat, mosque, church, shrine; market, hospital, clinic (health station), school,
  university, police, golf; `fuel` and `shop` have no name (no brands).
- Palaces and what bears the name of a member of the royal family are left out on purpose. Please do not add them.

## th/extra/: neither house nor road (written by pipeline/country/map_extra.py, read by js/land/extrafiles.js)
`await extra(A, B)` -> `[{kind, form, width, height, kv, name, xy}]` or `null`; `xy` in country metres. Runways, taxiways, piers and power lines are
mostly lines with a `width`, aprons, dams and some piers areas, pylons, water towers, masts, wind turbines points with a `height` (measured only
now and then, else usual for its kind; pylons as high as the voltage of their line needs). `kv`: 500, 230, 115 ... or 0. Kinds: see KINDS there.
