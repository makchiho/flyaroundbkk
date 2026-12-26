# What routes, search and the country map (hud) need from th/net and th/places
A proposal. Whatever `mapdata` settles in th/FORMAT.md is fine; the reader is written to it.

1. **net, main**: ONE graph of motorway..tertiary with their links (plus unclassified where they join villages, if it stays under
   about 8 MB), as a `table()` PNG so js/data.js reads it. Nodes: E, N in whole metres or decimetres. Edges only between junctions:
   from, to, class, flags (1 link, 2 one-way from->to, 4 bridge or raised), km/h if known, index of the name, index of the ref (route
   number), and the points between the ends (delta coded, simplified to about 3 m). Names once in a string list, English and Thai
   ("en|th" lines, UTF-8 bytes in a 'B' array is fine).
2. **net, fine**: the same per land tile (20 km, A_B) with every street you can drive, sois with their names. Where a junction is also in
   the main graph its position is exactly the same number, so the two are joined by position.
3. **areas**: provinces (77) and districts (about 928): outlines simplified to about 60-100 m WITHOUT gaps between neighbours, names
   en/th, the province of each district, the main town. One file, under 1 MB. Bangkok's khet count as districts. It says where you are and
   draws the borders on the map.
4. **places**: [name, thai, E, N, kind, size or rank, province index]; one small file for the whole country (towns, famous temples, islands,
   peaks, beaches, national parks, waterfalls, airports, stations, piers: up to about 20,000), finer ones by square. The famous places with
   a line each are written by hand by `hud`.

Early samples that help most: Bangkok (land tiles 1_1, 0_1) and Chiang Mai.
