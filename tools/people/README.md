# People: heads and bodies from a real human model

`fetch.sh` gets the MakeHuman base mesh, its shapes and its skins, hair, brows, lashes, eyes and teeth (all CC0 1.0; only data, no code).

- `bake.py` base mesh + shapes (`{"macrodetails/asian-male-young": 1, "head/head-oval": 0.4, ...}`), one step of Catmull-Clark -> points, normals, uv, triangles.
  Metres, y up, z to the front, soles at 0. `joint` holds the joints.
- `wear.py` hangs parts of the pack on the shaped mesh as their `.mhclo` files say, so they follow every face.
- `faces.py` four first heads; `index.html` + `look.cjs` + `shoot.sh` pictures of them.

Learned so far: cut the clear outer shell of the eyes away (alpha test 0.5), or it hides the iris. Hair: take only the brightness of the picture and
colour it nearly black; soften the edge with alpha to coverage. `short02` looks like a helmet on a man: a short Thai cut has to be made. Brows with the
shapes `eyebrows-*-inner-up` 0.35 and `mouth-corner-puller` 0.4 look friendly; without them every face looks angry. The lips of the skins are too red.
