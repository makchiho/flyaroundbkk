// every model by its name in catalog.js
import { POSTS } from './posts.js';
import { STALLS } from './stalls.js';
import { SHRINES } from './shrines.js';
import { PLACES } from './places.js';
import { THINGS } from './things.js';
import { BROUGHT } from './brought.js';
import { FRONT } from './front.js';
import { VILLAGE } from './village.js';
import { YARDS } from './yards.js';
import { COUNTRY } from './country.js';
import { BEACH } from './beach.js';
import { FISHING } from './fishing.js';
import { SEAFRONT } from './seafront.js';
import { EXPRESS } from './express.js';
import { PLOTS } from './plots.js';
import { BITS } from './bits.js';
export const MODELS = {
  ...POSTS,
  ...STALLS,
  ...SHRINES,
  ...PLACES,
  ...THINGS,
  schoolRide: THINGS.scooter,
  ...BROUGHT,
  ...FRONT,
  ...VILLAGE,
  ...YARDS,
  ...COUNTRY,
  ...BEACH,
  ...FISHING,
  ...SEAFRONT,
  ...EXPRESS,
  ...PLOTS,
  ...BITS,
};
