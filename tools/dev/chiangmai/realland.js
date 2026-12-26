// For js/th/view.html?place=ID&land=1, which does not fetch the land by itself. As the first piece of js given to page.js:
//   await (await import('/NAME/tools/dev/chiangmai/realland.js')).bring()
// NAME is the checkout. Fetches the land round the eye until nothing is missing and sets the place on it. After a far look call it again.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export async function bring(seconds = 60) {
  const { E, P, THREE } = window,
    focus = new THREE.Vector3(P.at[0], P.y0, P.at[1]);
  let still = 0;
  for (const begun = performance.now(); performance.now() - begun < seconds * 1000 && still < 4;) {
    E.stream(E.camera.position, focus);
    await wait(15);
    still = E.idle() ? still + 1 : 0;
  }
  P.moved(); // the heights are only known now
  console.log('land', still < 4 ? 'NOT complete' : 'complete', 'zero of the place at', P.y0.toFixed(1), 'm');
}
