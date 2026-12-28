// Lights that are laid over the picture after haze and sky, so that they are seen through rain and mist as far as they really are: the lamps of a
// boat, the beam of a lighthouse. A mesh given to late() is drawn there and nowhere else, added to what is behind it; its shader asks
// ahead(metres from the eye along the way it looks) how much of it stands before the rest of the picture, and dims itself with the distance.
//   LATE            for the fragment shader: uniforms and that function
//   uniforms(more)  -> what goes with it
//   late(mesh)      -> takes it away again
import * as THREE from 'three';
import { hooks } from '../hooks.js';
export const LATE = `precision highp float;uniform highp sampler2D tD;uniform vec4 uNF;
float ahead(float d){float z=texture2D(tD,gl_FragCoord.xy/uNF.zw).r;return z>=1.?1.:smoothstep(0.,.6,uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x))-d+.3);}
`;
const u = { tD: { value: null }, uNF: { value: new THREE.Vector4() } };
export const uniforms = (more) => ({ ...more, ...u });
/** the way it is mixed with the picture: added, and the fourth channel, which is a mark for the antialiasing, left alone */
export const ADD = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // prettier-ignore
let own = null;
export const lights = () => own?.children ?? []; // for tests
export function late(mesh) {
  if (!own) {
    own = new THREE.Scene();
    hooks.pass.fogged.push({
      on: () => own.children.some((m) => m.visible),
      run({ T, D, nf, renderer, camera }, src) {
        u.tD.value = D;
        u.uNF.value.set(nf.x, nf.y, T.w, T.h);
        renderer.setRenderTarget(src);
        renderer.render(own, camera);
        return src;
      },
    });
  }
  own.add(mesh);
  return () => own.remove(mesh);
}
