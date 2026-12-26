#!/bin/bash
# tools/dev/ayutthaya/town.sh [BLOCKS] : roads, houses and trees round Ayutthaya (0_2) and Lopburi (0_3) for this machine only, until th-samples
# has them. Run land.py first: it makes $THAI/th-own. A box stands in for the border of the country.
S=${THAI:-$HOME/thai}; R=$(cd "$(dirname "$0")/../../.." && pwd)
export COUNTRY_WORK=$S/work/country COUNTRY_OUT=$S/th-own
if [ -L "$S/th-own/map" ]; then
  rm "$S/th-own/map"; mkdir -p "$S/th-own/map/far"
  ln -s "$S"/th/map/*.png "$S/th-own/map/" 2>/dev/null; ln -s "$S"/th/map/far/* "$S/th-own/map/far/" 2>/dev/null
  cp "$S/th/map/index.json" "$S/th-own/map/index.json"
fi
[ -f "$COUNTRY_WORK/thailand.wkb" ] || python3 -c "import shapely,sys;open(sys.argv[1],'wb').write(shapely.to_wkb(shapely.box(97.3,5.6,105.7,20.5)))" "$COUNTRY_WORK/thailand.wkb"
exec nice python3 "$R/pipeline/country/map.py" --blocks="${1:-0_2,0_3}" --jobs 1
