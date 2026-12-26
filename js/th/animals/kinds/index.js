// All kinds of animals, and the coats they come in: base, saddle, belly, points
import { dog } from './dog.js';
import { buffalo } from './buffalo.js';
import { elephant } from './elephant.js';
import { macaque } from './macaque.js';
import * as birds from './birds.js';
export const KINDS = Object.fromEntries([dog, buffalo, elephant, macaque, ...Object.values(birds)].map((K) => [K.id, K]));
const c = (h) => [((h >> 16) / 255) ** 2.2, (((h >> 8) & 255) / 255) ** 2.2, ((h & 255) / 255) ** 2.2];
const set = (...L) => L.map((r) => r.map(c));
export const COATS = {
  dog: set(
    [0xa67c54, 0x92683f, 0xcdb596, 0x2e241d], // tan
    [0x2a2522, 0x1e1a18, 0x8a5f3a, 0x1a1614], // black and tan
    [0xd2c6b2, 0xc2b096, 0xe6dfd2, 0xa98a66], // cream
    [0x6b4a30, 0x4a3322, 0x9c7d5c, 0x241b15], // brown
    [0xddd8ce, 0x2b2725, 0xe8e4dc, 0x39302a], // white with patches
    [0x8a6a48, 0x3a2c20, 0xb9a284, 0x2a211b], // brindle
  ),
  elephant: set(
    [0x6f6a66, 0x8a7a68, 0x746d68, 0x4d4845],
    [0x665f5a, 0x94735a, 0x6e645e, 0x47403c], // red dust
    [0x5e5b5a, 0x6a6460, 0x686361, 0x3f3c3b],
  ),
  macaque: set([0x8b7a60, 0x7c6547, 0xc9bfae, 0x4a3d30], [0x7e6f5a, 0x6a5640, 0xbfb6a8, 0x40352a], [0x96805d, 0x8c6a3f, 0xd2c8b6, 0x54422f]),
  egret: set([0xefeee8, 0xf2f1ec, 0xffffff, 0x222222], [0xefeee8, 0xe8b878, 0xffffff, 0x222222]),
  buffalo: set(
    [0x625c57, 0x4c4743, 0x8f867d, 0x2a2725],
    [0x6d6259, 0x574c44, 0x998c7f, 0x302a27],
    [0xb28f82, 0xa58375, 0xc9ada0, 0x8d6a60], // the pink ones
  ),
};
