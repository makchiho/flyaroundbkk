// The shoes somebody has taken off, side by side where they were left: cut out of the body they were worn with, so they are the very same pair.
import { Matrix4 } from 'three';
import { Figure } from './draw.js';
import { pairOf } from './build.js';

const turn = new Matrix4();
/** puts them down: like is the figure that wore them, for the colours. -> a Figure to free() again, or null */
export function leave(A, like, { x, y, z, yaw }, size) {
  const pair = pairOf(A);
  if (!pair) return null;
  let f;
  try {
    f = new Figure(false);
  } catch {
    return null; // too many people
  }
  for (let i = 0; i < f.bones.length; i++) f.bones[i] = i % 12 === 0 || i % 12 === 5 || i % 12 === 10 ? 1 : 0; // every joint at rest
  for (const k of ['uCol', 'uAlt']) f.u[k].value.forEach((c, i) => c.copy(like.u[k].value[i]));
  f.low = true;
  f.wear(pair);
  f.root
    .makeTranslation(x, y, z)
    .multiply(turn.makeRotationY(Math.PI - yaw))
    .scale({ x: size, y: size, z: size });
  f.show(true);
  return f;
}
