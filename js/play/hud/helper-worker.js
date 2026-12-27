// Worker: the one helper of the interface, see helper.js. Drawing the map and looking things up read the same files, so they share them.
import { answer } from './desk-worker.js';
import { order } from './ink-worker.js';
self.onmessage = (e) => (e.data.what ? answer(e) : order(e));
