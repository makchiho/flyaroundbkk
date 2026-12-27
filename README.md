# Samples of the country

Data made by `pipeline/country/` of the branch `thailand`, for work on it: single tiles, not the whole country, and made again from time to time
(this branch always holds one commit). Formats: `FORMAT.md`. It will be removed when the country is finished.


## Map, network, places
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

## Land
| what | from | licence |
| --- | --- | --- |
| heights, mask of water | Copernicus DEM GLO-30 | free for any use, with the notice below |
| heights of some small islands | NASADEM, NASA JPL 2020 | public domain |
| cover, pictures | ESA WorldCover 2021 v200 and its Sentinel-2 composites | CC BY 4.0 |
| water, beaches, orchards, airfields | Overture Maps, base, release 2026-12-16.0 | ODbL 1.0 |
| height of the woods | GLAD Global Forest Canopy Height 2019, University of Maryland | CC BY 4.0 |
| oil palm; coconut | Descals, doi 10.5281/zenodo.13379129 and 10.5281/zenodo.8128183 | CC BY 4.0 |
| rice | Sun, Zhang, Xu, Ji et al., doi 10.5281/zenodo.7315076 | CC BY 4.0 |
| rubber | Ahrends, Harrison, Hollingsworth, Heath, doi 10.5281/zenodo.21439869 | CC BY 4.0 |

The credit lines the licences ask for, also in `credits` of `th/land/index.json`:

- Heights: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Buildings and trees taken off
- Land cover: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0)
- Pictures: contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0), colours changed
- Water, beaches, orchards: © OpenStreetMap contributors, Overture Maps Foundation (ODbL)
- Height of the woods: Potapov et al. 2021, GLAD, University of Maryland (CC BY 4.0)
- Crops: oil palm and coconut by Descals et al., rice by Sun et al., rubber by Ahrends et al. (CC BY 4.0)

The licence of the heights also asks for this sentence where the terms of use stand: "The organisations in charge of the Copernicus programme by law or
by delegation do not incur any liability for any use of the Copernicus WorldDEM-30." The outlines of water and beaches in `th/land` are a derived database under the ODbL.
