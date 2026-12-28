# Hills the height filter has cut down

`bare()` in pipeline/country/land_height.py takes what rises above the plain for a roof or trees. Limestone hills went with it.

**How it was found**: the complete land files (heights, 39 m) against the raw surface model they were made of (Copernicus, 30 m), for all 1858 tiles.
A place counts when it rises more than 32 m over the lowest ground within 800 m, less than half of that rise is left, and more than 28 m are missing
(crowns of trees explain less) or a peak of the open map lies within 450 m. Left out: Bangkok's own ground, what is further than 6 km from a main
road of Thailand, places mostly town (towers) or water.

**How many**: 10,816 places, 1,848 of them more than 40 m short. Khao Chong Phran, the known case: 66 m in the raw model, 8 m in ours.
Of 1,156 peaks with a height in the open map, where the raw model agrees with it, ours is more than 15 m lower at 156, more than 25 m at 48; of the
254 small ones (under 120 m over their foot) at 75 and 39. These heights are probably read from the same raw model (median difference 0.0 m): they
show what was lost on the way to our files, not that the raw model is right.

**The list**: lost-hills.csv, the first 400 by what is missing and by how many see it (`seen`: main roads within 1, 2.5 and 5 km by their size, a place of
ours within 3 or 8 km). lon, lat; E, N country metres; lost, raw, ours, rise in metres; ha; metres to the next main road; name and height of a peak;
place nearby. Few have a name. Patches over 150 ha are left out: wide woods or the border's escarpment, not looked into.

**Not certain**: tall forest (dipterocarps of 40 m) can pass for a hill, most of all in the wooded uplands; the list was not looked at one by one, nor against
photographs.

What became of it: handover/ground.md, "Hills given back".
