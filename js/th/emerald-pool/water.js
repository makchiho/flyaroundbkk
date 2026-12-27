// The look of the water here: that of the falls of Erawan (js/th/erawan-falls/water.js), but over a floor of pale marl, clearer and greener, without its
// fish. What is replaced is named word for word; where a word is no longer found the water stays as it is there.
import { skin } from '../erawan-falls/water.js';
const change = (s, L) => L.reduce((s, [a, b]) => s.replace(a, b), s);
/** young: how far the lime is kept from growing grey, dye: how much the colour of the ink says about it. Water whose corners say 0 in the fourth place is that of a river
 *  in the forest: darker, olive.
 *  glow: how strongly the lime in the water shines, drink: how fast it swallows red, green and blue, by the metre */
export function emerald({
  glow = [0.02, 0.42, 0.31],
  drink = [0.7, 0.07, 0.17],
  pale = 0.62,
  moss = 0.17,
  young = 0,
  dye = 0.35,
} = {}) {
  const v = (c) => `vec3(${c.map((x) => x.toFixed(3)).join(', ')})`,
    nobody = new Float32Array(64).fill(1e4),
    { uniforms, glsl, main } = skin(nobody);
  return {
    uniforms,
    glsl: change(glsl, [
      ['c *= .72 + .5 * b.g;', `c = mix(c, vec3(.69, .67, .53) * (.80 + .30 * a.b), ${pale.toFixed(2)}); c *= .76 + .42 * b.g;`],
    ]),
    main: change(main, [
      ['exp(-vec3(.62, .085, .13) * way)', `exp(-mix(vec3(.75, .55, .98), ${v(drink)}, own ? vE.w : 1.) * way)`],
      ['vec3(.045, .40, .335) * day', `mix(vec3(.030, .044, .024), ${v(glow)}, own ? vE.w : 1.) * day`],
      // people walk here: little moss, and only where it is dry
      ['+ wet * (1. - wet) * .55 - .08)', `+ wet * (1. - wet) * .3 - .08 - ${moss.toFixed(2)})`],
      ['smoothstep(.42, .68, n1.r * .42', `smoothstep(${(0.42 + young).toFixed(2)}, ${(0.68 + young).toFixed(2)}, n1.r * .42`],
      ['max(max(vC.r, vC.g), .1), .35), .92)', `max(max(vC.r, vC.g), .1), ${dye.toFixed(2)}), .92)`],
    ]),
  };
}
