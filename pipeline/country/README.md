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

## Land: heights, water, cover, pictures (`land*.py`)

```
export LAND_WORK=...   # work folder: downloads and the two steps made once, some 5 GB; thailand.wkb (the border) lies beside it
export LAND_OUT=...    # th/land
python pipeline/country/land.py fetch       # water, land use and crop maps (3 GB) and the height of the woods, once
python pipeline/country/land.py water       # outlines, kind and height of all water of the country, once (13 minutes)
python pipeline/country/land.py light       # a small picture of the whole country: haze, usual colour of woods and sea; islands the map lacks, once (3 minutes)
python pipeline/country/land.py tiles       # all tiles that are not there yet, famous places first; with names (-8,29 0,0) these again
python pipeline/country/land.py wide        # squares of 80 km and far.*, from the finished tiles; before that from coarser sources
python pipeline/country/land.py check       # what is missing, sizes, whether neighbours meet
node tools/test/landfiles.mjs               # known heights and waters, through the decoder of the page
```

Up to 2.5 GB, some 10 s a tile on a free machine; several can run side by side (`turns.json` in the work folder keeps them off neighbouring tiles). Every tile is a file of its own, so `tiles` can be stopped at any time (or by a file
`stop` in the output folder) and goes on where it was. After a change to the programs `touch $LAND_WORK/since`: what is older gets made again.
Heights, cover and pictures are read over the net by the parts a tile needs.

- `land_sources.py` the layers and where they lie; `land_fetch.py` downloads
- `land_height.py` bare earth: the height of the woods is taken off, what stands above its open surroundings counts for little, and every place is
  smoothed as widely as its shape allows, from 25 m on a cliff to 600 m on a plain. Banks, beds and Bangkok's flat area come after that
- `land_water.py` outlines from the map, rivers as lines widened to their size, surfaces that fall downstream; islands that the map has under
  water are cut out of the sea again, some 90 of them
- `land_cover.py` 17 kinds of ground from ESA's map, four crop maps, the map and the slope; `land_light.py` haze, woods, sea
- `land_wide.py` the view from further away; `land_files.py` packing, the counterpart of `js/land/files.js`; `land_tone.json` the colours of Bangkok's picture

Weak: heights under dense forest are 3 to 8 m off, terraces and road cuttings are not seen; pictures are the median of 2021, so fields show the dry
season in the north-east; orchards other than rubber, oil palm and coconut are only known where somebody drew them.

### Sources and credits

| what | from | licence |
| --- | --- | --- |
| heights, mask of water | Copernicus DEM GLO-30 | free for any use, with the notice below |
| heights of 70 small islands the first model has in pieces | NASADEM HGT v001, NASA JPL, through OpenTopography | public domain |
| cover, pictures | ESA WorldCover 2021 v200 and its Sentinel-2 composites | CC BY 4.0 |
| water, beaches, orchards, airfields | Overture Maps, base, release 2026-12-16.0 | ODbL 1.0 |
| height of the woods | GLAD Global Forest Canopy Height 2019, University of Maryland | CC BY 4.0 |
| oil palm; coconut | Descals, doi 10.5281/zenodo.13379129 and 10.5281/zenodo.8128183 | CC BY 4.0 |
| rice | Sun, Zhang, Xu, Ji et al., doi 10.5281/zenodo.7315076 | CC BY 4.0 |
| rubber | Ahrends, Harrison, Hollingsworth, Heath, doi 10.5281/zenodo.21439869 | CC BY 4.0 |

The credit lines the licences ask for, also in `credits` of `th/land/index.json`:

- Heights: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Buildings and trees taken off
- Heights of some small islands: NASADEM, NASA JPL 2020 (public domain)
- Land cover: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0)
- Pictures: contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0), colours changed
- Water, beaches, orchards: © OpenStreetMap contributors, Overture Maps Foundation (ODbL)
- Height of the woods: Potapov et al. 2021, GLAD, University of Maryland (CC BY 4.0)
- Crops: oil palm and coconut by Descals et al., rice by Sun et al., rubber by Ahrends et al. (CC BY 4.0)

The licence of the heights also asks for this sentence where the terms of use stand: "The organisations in charge of the Copernicus programme by law or
by delegation do not incur any liability for any use of the Copernicus WorldDEM-30." The outlines of water and beaches in `th/land` are a derived database under the ODbL.
