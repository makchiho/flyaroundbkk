// The stations of the country, all invented. A name says plainly what one hears, in at most 24 characters, and so do titles and players in stations/. home: where they come in best. The page needs only this; the music is made in the worker.
// gift: it stands on no dial until a story has given it (the id is what a mission writes into `gives.radio`); instead: takes the place of
// another one. Never change the order: the number of a station decides what it plays.
// prettier-ignore
export const list = [
  { id: 'molam', th: 'เพลงหมอลำ', name: 'Northeast Folk', kind: 'folk songs from the northeast', at: 91.4, home: 'isan' },
  { id: 'lukthung', th: 'เพลงลูกทุ่ง', name: 'Thai Country', kind: 'country songs', at: 95.2, home: 'central' },
  { id: 'citypop', th: 'เพลงป๊อปกรุงเทพ', name: 'Bangkok Pop', kind: 'pop songs', at: 98.6, home: 'central' },
  { id: 'reggae', th: 'เร็กเก้เกาะ', name: 'Island Reggae', kind: 'reggae', at: 101.3, home: 'south' },
  { id: 'piphat', th: 'ดนตรีไทยเดิม', name: 'Thai Classical', kind: 'old Thai music', at: 92.8, home: 'central' },
  { id: 'lofi', th: 'เพลงฟังสบาย', name: 'Calm Music', kind: 'slow and quiet', at: 104.7, home: 'north' },
  { id: 'southern', th: 'เพลงพื้นบ้านใต้', name: 'Southern Folk', kind: 'drums and dances of the south', at: 89.9, home: 'south' },
  { id: 'news', th: 'ข่าวและจราจร', name: 'News and Traffic', kind: 'news and traffic', at: 106.1, home: 'central' },
  { id: '77.7', th: 'ประกาศของหาย 77.7', name: 'Lost and Found 77.7', kind: 'a voice reads out lost things at night', at: 77.7, home: 'south', gift: true },
  { id: 'forest', th: 'เสียงป่าเขาใหญ่', name: 'Khao Yai Forest Sounds', kind: 'sounds of the forest', at: 88.1, home: 'central', gift: true },
  { id: 'morlam', th: 'หมอลำซิ่ง', name: 'Mor Lam Dance Songs', kind: 'fast dance music from the northeast', at: 90.6, home: 'isan', gift: true },
  { id: 'baba', th: 'เพลงเต้นรำยุคเก่า', name: 'Old Dance Music', kind: 'old dance music', at: 94.3, home: 'south', gift: true },
  { id: 'i-saew', th: 'เพลงอีแซว ร้องโต้กัน', name: 'Singing Contest', kind: 'two singers answer each other', at: 97.0, home: 'central', gift: true },
  { id: 'khaen', th: 'เดี่ยวแคน', name: 'Khaen Mouth Organ', kind: 'a bamboo mouth organ', at: 93.5, home: 'isan', gift: true },
  { id: '77.7-live', th: 'ประกาศของที่ได้คืน 77.7', name: 'Found Things 77.7', kind: 'a voice reads out found things', at: 77.7, home: 'south', gift: true, instead: '77.7' },
];
/** what stands on the dial of somebody who has been given these */
export function dial(given = []) {
  const on = list.filter((s) => !s.gift || given.includes(s.id));
  return on.filter((s) => !on.some((q) => q.instead === s.id));
}
