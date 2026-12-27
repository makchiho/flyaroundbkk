// Ko Phra Wat Noi: the great rock before the Samet Nangshe viewpoint. Behind it Ko Daeng, the red island. Outlines and heights are from the open map and the open land data, the
// pale scars at its foot and the wood on its back from a picture on Commons ("Samet Nangshe Viewpoint"). The caves and ledges are the karst's own.
import { karst, stone } from '../karst.js';
import { foam } from '../andaman.js';
import { place, FOOT, DAENG } from './place.js';
export { place };
export function* build(P) {
  stone(P);
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x4f7f78).flat([[-1500, -1500], [1500, -1500], [1500, 1500], [-1500, 1500]], 0)); // prettier-ignore
  // The survey's tops are flat; from below and from afar these rocks end in domes and teeth, so each is given a crown of its own
  const rock = yield* karst(P, 'rock', { plan: FOOT, h: 392, foot: -6, seed: 14, lean: 0.05, notch: 2, tide: 1.2, rough: 1.9, hollow: 2, ledges: 2, crags: 1.3, shoulder: 0.62, round: 0.9, tile: 160, cells: [20, 9, 3.2], near: 520, close: 40, trees: 9, tall: [6, 12], hung: 10, green: 0.75,
    profile: [[-6, -4], [0, 0], [40, 8], [100, 18], [170, 34], [230, 54], [280, 80], [315, 116], [340, 160], [356, 230], [392, 400]],
    adds: [
      { pts: [[-30, 240, -10, 90], [-34, 330, -14, 58], [-38, 368, -20, 26], [-36, 384, -18, 6]], rough: 1.5 }, // the summit
      { pts: [[60, 240, -70, 70], [72, 318, -84, 36], [76, 346, -88, 12]], rough: 1.5 }, // the eastern tooth
      { pts: [[-110, 200, -40, 62], [-128, 286, -54, 32], [-134, 316, -58, 9]], rough: 1.5 }, // the shoulder over the northern cliff
      { pts: [[-60, 200, 70, 70], [-76, 300, 96, 40], [-80, 332, 104, 11]], rough: 1.5 },
    ] }); // prettier-ignore
  const red = yield* karst(P, 'red island', { plan: DAENG, h: 124, foot: -5, seed: 31, lean: 0.03, notch: 1.8, tide: 1.2, rough: 1.5, hollow: 1.6, ledges: 1.4, crags: 1, shoulder: 0.6, round: 0.7, tile: 96, cells: [14, 6, 2.6], near: 420, close: 30, trees: 6, tall: [4, 9], hung: 6, green: 0.7,
    profile: [[-5, -2], [0, 0], [30, 5], [60, 10], [85, 18], [100, 30], [108, 50], [124, 120]],
    adds: [{ pts: [[278, 60, -880, 34], [276, 100, -884, 20], [275, 119, -886, 5]], rough: 1.2 }, { pts: [[282, 50, -810, 26], [286, 88, -800, 13], [287, 104, -798, 4]], rough: 1.2 }] }); // prettier-ignore
  foam(P, 'surf', (x, z) => rock.f(x, 0, z), [-290, -245, 250, 230], { wide: 1.2, y: 0.08, near: 260 });
  foam(P, 'surf of the red island', (x, z) => red.f(x, 0, z), [205, -985, 345, -735], { wide: 1, y: 0.08, near: 220 });
}
