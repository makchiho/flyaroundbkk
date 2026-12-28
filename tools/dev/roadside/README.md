Tools for what stands along the roads (numbers: docs/thailand/fast/roadside.md)

- `turn.js`: a step for tools/dev/play.js. The eye turns and runs at five speeds past 3000 random things; says how many that the picture shows were missing from a
  list made with `within()` of js/sector.js. `node ~/thai/tools/play.js roadside out.png --en 0,0,0 "2; js=$(cat tools/dev/roadside/turn.js)"` -> name: [missing, shown, kept
  in the list on average of 3000, fillings, by how many radians]. Missing has to be 0.
- `corners.sh OUT HOUR [--phone --w 390 --h 780]`: three corners of Bangkok, everything drawn in one picture by name with its triangles; `W=was` for another checkout.
  `python3 show.py OUT` prints it. It waits real seconds between the steps: play.js hurries the clock of the game but not the workers, and without that half
  of the stands had not arrived.
