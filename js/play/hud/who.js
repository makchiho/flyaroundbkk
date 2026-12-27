// Who one plays and what they wear: two choices that are kept apart, so that everybody can put on every outfit. The page of the menu is
// wardrobe() in rooms.js; the body itself belongs to js/play/hero/.
//
// hero may bring its own people: `hero.PEOPLE = [{ id, en, th, look, picture, outfits }]`.
//   look      any words hero.look() understands. They lie over the outfit's, so they are what belongs to the person and nothing they wear
//   picture   a small square picture made beforehand, as an address the page can load; without it hero.picture() draws one
//             (adults only)
//   outfits   false: a whole figure in its own clothes. Nothing to choose then, and `look` is handed over just as it stands
import { kept, keep } from './save.js';

const PEOPLE = [
  {
    id: 'man',
    en: 'Man',
    th: 'ผู้ชาย',
    look: { sex: 'm', build: 'medium', face: 'a', skin: 'honey', hair: 'short', dye: 'black' },
  },
  {
    id: 'woman',
    en: 'Woman',
    th: 'ผู้หญิง',
    look: { sex: 'f', build: 'medium', face: 'c', skin: 'honey', hair: 'bob', dye: 'black' },
  },
];
// what a man wears where the outfit was cut for a woman
const HIS = {
  temple: { legs: 'trousers', legsc: 'brown' },
  beach: { top: 'holiday', topc: 'yellow', legs: 'chino', legsc: 'sand' },
  swim: { top: 'rash' },
  south: { head: 'none' },
};
export const people = (H) => (H.PEOPLE?.length ? H.PEOPLE : PEOPLE);
const pick = (list, id) => list.find((q) => q.id === id) ?? list[0];
export const who = (H) => pick(people(H), kept.who);
export const worn = (H) => pick(H.OUTFITS || [], kept.wear);
/** whether this person can change clothes */
export const changes = (H, person = who(H)) => person.outfits !== false && H.OUTFITS?.length > 0;
/** this outfit on this person, as hero.look() and hero.picture() want it */
export function looks(H, person = who(H), outfit = worn(H)) {
  if (!changes(H, person)) return { ...person.look };
  return { ...(outfit.look ?? outfit), ...(person.look?.sex === 'm' && HIS[outfit.id]), ...person.look };
}
/** Puts on what was chosen last; at the start before anything else is made, so that nobody changes before one's eyes */
export const dress = (H) => H.look(looks(H));
/** { who, wear }: an id each, or only one of them */
export function choose(H, o) {
  Object.assign(kept, o);
  keep();
  return dress(H);
}
