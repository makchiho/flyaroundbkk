# All of Thailand

Programs that make `th/`, the data of the country beyond Bangkok. Layout of the files: `th/FORMAT.md`.

## Buildings, roads, names (`map*.py`, `net.py`)

```
export COUNTRY_WORK=...   # work folder: lists, state, some 1 GB
export COUNTRY_OUT=...    # where th/ is written
python pipeline/country/map.py            # th/map/: goes on where it stopped; --blocks=I_J,I_J only some, --again also finished ones
python pipeline/country/net.py            # th/net/: finding the way
python pipeline/country/map_places.py     # th/areas.png, th/places.png, th/places/
python pipeline/country/map_extra.py      # th/extra/: runways, piers, dams, pylons
python pipeline/country/map_draw.py out.png 98.987,18.788,2200 98.99,18.79,500,k   # plans to look at: k by kind, h by height
node tools/test/mapfiles.mjs              # reads what was made and checks known places
```

`map.py` works on blocks of 40 km, famous places first, then the most built-up; each block is a step of its own (`blocks/I_J.json` in the work
folder says what it holds and which version of the program made it). One process needs up to 2 GB; a block takes from a few seconds to four minutes. The whole country: 442 blocks,
20,515 tiles, 39.4 million buildings, 587 MB, some three hours with two processes.
Nothing large is kept on disk: every source is read by the parts a block needs.

- `map_base.py` places, borders, writing files; `map_fetch.py` Overture by its groups of rows; `map_ways.py` numbers and lanes of the roads
- `map_buildings.py` height, kind, use, colour of every building: height from the map, else its floors, else measured from space in towns, else what is
  usual for such a building; kinds from use, size, shape, neighbours and the street it stands on
- `map_rim.py` the seam to Bangkok's own tiles (`city()` in `map_base.py` says which those are): roads that cross it are drawn once
- `map_roads.py` centre lines, widths, bridges in one piece; `map_trees.py` trees in towns; `map_signs.py` points beside the road
- `map_places.py` names; `map_famous.py` the hundred sights everybody knows, their importance written down by hand
- `map_tiles.py` packs all that; `map_far.py` what is seen from far away; `map_space.py` reads the satellite pictures

Weak: most village houses have a guessed height; bridges have the usual height for their level, not a measured one; the map lacks many small shrines,
bus stops and traffic lights; names of districts in Thai are taken from what offices and places in them are called.

### Sources and credits

| what | from | licence |
| --- | --- | --- |
| buildings, roads, rail, names, borders | Overture Maps, release 2026-12-16.0: © OpenStreetMap contributors, Microsoft, Google, Overture Maps Foundation | ODbL 1.0 |
| shops, markets, temples, offices as points | Overture Maps, places | CDLA Permissive 2.0 |
| numbers and lanes of roads | Layercake by OpenStreetMap US: © OpenStreetMap contributors | ODbL 1.0 |
| heights of buildings in towns | Google Open Buildings 2.5D Temporal | CC BY 4.0 |
| colours of roofs, land cover | © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) | CC BY 4.0 |
| trees in towns | Global canopy height maps by Meta and the World Resources Institute | CC BY 4.0 |

Credit lines for the page are in `credits` of `th/map/index.json`. Files made from OpenStreetMap data (`th/map`, `th/net`, `th/places`, `th/extra`,
`th/areas.png`) are a derived database under the ODbL.
