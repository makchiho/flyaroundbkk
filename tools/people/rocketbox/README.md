# People from the Microsoft Rocketbox avatars (MIT, Copyright (c) 2020 Microsoft; the notice stays with every file made from them)

First look, docs/thailand/shots/rocketbox-first.jpg: `index.html` + `shot.cjs` + `p.json` (which people, which movement, where they stand).
They expect `../repo` (sparse clone of github.com/microsoft/Microsoft-Rocketbox), `tex/` (its TGA files as jpg, opacity as png) and `npm install three@0.170.0`.

- FBXLoader reads them as they are: scale 1/100, about 7,500 to 9,200 triangles, three materials: `*_body`, `*_head`, `*_opacity` (hair, lashes).
- The movements in Assets/Animations fit every body (247 tracks, bones `Bip01 ...`). `motextr_static` stands still, `motextr_xy` has the way walked taken out.
- Light: neutral tone mapping. A soft filmic curve washes the photographed skin out.
- Hair: colour multiplied by 0x8a8078, roughness 0.9, hardly any reflection of the surroundings, else it turns grey.
- To repair: the crown of the hair of Business_Male_02 and Male_Adult_07 (cards stand apart from the scalp), hair cards with hard light edges,
  the print on the T-shirt of Male_Adult_09 (take it off), clothes too warm for Thailand (suits, boots, jackets: heads fit other bodies, same skeleton).
