#!/bin/bash
# The human base mesh, its shapes, skins, hair, brows, lashes, eyes and teeth: MakeHuman, all CC0 1.0 (LICENSE.md, section C, there; the pack says so
# for each part). Only data is taken, no code. Everything goes to $MH (~/thai/mh), nothing of it into the repository: 60 MB and 300 MB.
MH=${MH:-~/thai/mh}; mkdir -p $MH/pack && cd $MH || exit 1; D=makehuman/data
[ -d repo ] || git clone -q --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman repo
git -C repo sparse-checkout set --no-cone "/LICENSE*" "/$D/3dobjs/base.obj" "/$D/targets/" "/$D/rigs/" "/$D/eyes/"
# if the server says 429, wait some minutes; do not ask again and again
[ -s pack.zip ] || curl -fsS -o pack.zip https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip || { rm -f pack.zip; exit 1; }
python3 -I - <<'P'
import zipfile
z=zipfile.ZipFile('pack.zip')
for i in z.infolist():
    p=i.filename
    if '..' in p or p.startswith('/') or p.endswith('/'): continue
    if p.split('/')[0] in('skins','hair','eyebrows','eyelashes','teeth','tongue','eyes','packs') and 'toon' not in p: z.extract(i,'pack')
P
