// every model by its name in catalog.js
import { POSTS } from './posts.js';
import { STALLS } from './stalls.js';
import { SHRINES } from './shrines.js';
import { PLACES } from './places.js';
import { THINGS } from './things.js';
export const MODELS = { ...POSTS, ...STALLS, ...SHRINES, ...PLACES, ...THINGS };
