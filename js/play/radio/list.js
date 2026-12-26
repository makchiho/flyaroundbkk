// The stations of the country, all invented. home: where they come in best. The page needs only this; the music is made in the worker.
// gift: it stands on no dial until a story has given it (the id is what a mission writes into `gives.radio`); instead: takes the place of
// another one. Never change the order: the number of a station decides what it plays.
// prettier-ignore
export const list = [
  { id: 'molam', th: 'เสียงแคนม่วน', name: 'Siang Khaen Muan', kind: 'molam and lam sing', at: 91.4, home: 'isan' },
  { id: 'lukthung', th: 'ลูกทุ่งรวงทอง', name: 'Luk Thung Ruang Thong', kind: 'country songs', at: 95.2, home: 'central' },
  { id: 'citypop', th: 'กรุงเทพราตรี', name: 'Bangkok After Dark', kind: 'city pop', at: 98.6, home: 'central' },
  { id: 'reggae', th: 'คลื่นเกาะ', name: 'Island Wave', kind: 'soi reggae', at: 101.3, home: 'south' },
  { id: 'piphat', th: 'ลานระนาด', name: 'The Ranat Court', kind: 'classical piphat', at: 92.8, home: 'central' },
  { id: 'lofi', th: 'ฝนตกตอนดึก', name: 'Late Rain', kind: 'lo-fi for the night', at: 104.7, home: 'north' },
  { id: 'southern', th: 'กลองใต้', name: 'Southern Drums', kind: 'nora and rong ngeng', at: 89.9, home: 'south' },
  { id: 'news', th: 'ข่าวด่วนทันทาง', name: 'Roads and News', kind: 'news and traffic', at: 106.1, home: 'central' },
  { id: '77.7', th: 'คลื่น 77.7', name: '77.7', kind: 'lost things, read at night', at: 77.7, home: 'south', gift: true },
  { id: 'forest', th: 'เทปจากเขาใหญ่', name: 'The Forest Tape', kind: 'gibbons at dawn, and what answers', at: 88.1, home: 'central', gift: true },
  { id: 'morlam', th: 'รถแห่ไม่มีดับ', name: 'The Truck That Never Stops', kind: 'lam sing, live and without a break', at: 90.6, home: 'isan', gift: true },
  { id: 'baba', th: 'ร้านกาแฟโกปี๊', name: 'The Kopi Shop', kind: 'old waltzes and foxtrots of the port', at: 94.3, home: 'south', gift: true },
  { id: 'i-saew', th: 'พ่อเพลงแม่เพลง', name: 'Duel in Rhyme', kind: 'i-saew, call and answer', at: 97.0, home: 'central', gift: true },
  { id: 'khaen', th: 'หลังม่าน', name: 'Behind the Curtain', kind: 'one khaen, alone', at: 93.5, home: 'isan', gift: true },
  { id: '77.7-live', th: 'คลื่น 77.7 สด', name: '77.7, live', kind: 'found things, read by the river', at: 77.7, home: 'south', gift: true, instead: '77.7' },
];
/** what stands on the dial of somebody who has been given these */
export function dial(given = []) {
  const on = list.filter((s) => !s.gift || given.includes(s.id));
  return on.filter((s) => !on.some((q) => q.instead === s.id));
}
