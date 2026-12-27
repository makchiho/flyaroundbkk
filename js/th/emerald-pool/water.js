// The look of the water here: that of the falls of Erawan (js/th/erawan-falls/water.js), but over a floor of pale marl, clearer and greener, without its
// fish. What is replaced is named word for word; where a word is no longer found the water stays as it is there.
import { skin } from '../erawan-falls/water.js';
const change = (s, L) => L.reduce((s, [a, b]) => s.replace(a, b), s);
/** glow: how strongly the lime in the water shines, drink: how fast it swallows red, green and blue, by the metre */
export function emerald({ glow = [0.02, 0.42, 0.31], drink = [0.7, 0.07, 0.17], pale = 0.62, moss = 0.17 } = {}) {
  const v = (c) => `vec3(${c.map((x) => x.toFixed(3)).join(', ')})`,
    nobody = new Float32Array(64).fill(1e4),
    { uniforms, glsl, main } = skin(nobody);
  return {
    uniforms,
    glsl: change(glsl, [
      ['c *= .72 + .5 * b.g;', `c = mix(c, vec3(.69, .67, .53) * (.80 + .30 * a.b), ${pale.toFixed(2)}); c *= .76 + .42 * b.g;`],
    ]),
    main: change(main, [
      ['exp(-vec3(.62, .085, .13) * way)', `exp(-${v(drink)} * way)`],
      ['vec3(.045, .40, .335) * day', `${v(glow)} * day`],
      // people walk here: little moss, and only where it is dry
      ['+ wet * (1. - wet) * .55 - .08)', `+ wet * (1. - wet) * .3 - .08 - ${moss.toFixed(2)})`],
    ]),
  };
}
