// every model by its name in catalog.js
import { POSTS } from './posts.js';
import { STALLS } from './stalls.js';
export const MODELS = { ...POSTS, ...STALLS };
