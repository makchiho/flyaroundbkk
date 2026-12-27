// Names of roads and stops that carry a brand: a hotel, bank, mall, petrol station, developer, factory. The map of the country has some hundreds of
// them, and none of them belongs on a sign, on the small map or in a word about where one is: such a road has no name. This is the only list;
// js/land/mapfiles.js (the roads one sees) and js/land/netfiles.js (the roads one is led along) ask it. What only sounds like a brand and is an
// old name of a place stays: Bang Chak, Kasikon, Rojana Road, Siam Square, Thung Hotel Road. tools/test/brands.mjs knows both kinds.
const EN = [
  // whatever calls itself that is a business
  '(?<!thung )hotel', 'resorts?', 'condo(minium)?', 'drive-?through', 'petrol', '(car )?park(ing)? (tesco|lot|1 tog)',
  // hotels
  'novotel', 'hilton', 'marriott', 'sheraton', 'hyatt', 'sofitel', 'mercure', 'centara', 'dusit thanee', 'dusit thani', 'the oriental', 'trok oriental', 'laguna (homes|links)', 'the lagoo?una', 'the lagoona',
  // shops, banks, petrol, food
  '7-?eleven', 'kfc', 'tesco', 'twin lotus', 'big ?c', 'makro', 'home ?pro', 'seacon', 'fashion island', 'central park', 'robinson', 'ikea', 'chartered bank', 'ptt?', 'shell', 'esso', 'caltex', 'pum bangjark',
  'central (festival|korat|plaza)', 'to central', 'terminal 21', 'fantasea', 'airport plaza', 'tops', 'lotus cherngtalay', '7-11', 'k-?bank', 'uob', 'intercontinental', 'laguna shuttle.*', 'ozo', 'wiang inn', 'dhl',
  // makers and carriers
  'dtac', 'siam commercial', 'unithai.*', 'greenbus(thailand)?', 'seatran', 'win ?tour', 't-tour', 'holiday bus.*',
  'mazda', 'langisuzu', 'isuzu', 'toyota', 'honda', '^ford$', 'rong coke', 'siam cement', 'kerry', 'sahaviriya', 'pumsahaviriya', 'kan bin thai', 'ais', 'amata', 'rojana industrial.*',
  // those who build houses by the thousand
  'land (and|&) houses?', 'supalai', 'su pha lai', 'pruksa', 'phruksa 74/3', 'phrueksa 3 village', 'sansiri', 'areeya', 'noble wana', 'perfect (place|home ?town|house)', 'the perfect.*', 'qhouse',
]; // prettier-ignore
const TH = [
  '(?<!ทุ่ง)โฮเต็?ล', 'โรงแรม', 'รีสอร์[ทต]', 'คอนโด', 'ปั[๊้็]ม', 'ไดร์ฟทรู',
  'โนโวเท', 'ดุสิตธานี', 'ดุสิตวิลล่า', 'โอเรียนเต็ล', 'ลากูนน?่า',
  'เซ็นทรัล', 'เดอะมอลล์', 'บิ๊กซี', 'แม[็ค]?คโคร', 'แม็คโคร', 'โลตัส', 'โฮมโปร', 'เซเว่น', 'เทอร์มินอล 21', 'โรบินสัน', 'วินทัวร์', 'ธนาคาร', 'แบงค์', 'ออมสิน', 'กรุงไทย \\d', 'ปตท', 'เชลล์',
  'มาสด้า', 'อีซูซุ', 'โตโยต้า', 'ฮอนด้า', 'โค้ก', 'ปูนซิเมนต์', 'สหพัฒน์', 'การบินไทย', 'อมตะ', 'นิคมอุตสาหกรรมโรจนะ', 'บริษัท', 'ais',
  'แลนด์ ?(แอนด์|&|แอนด์ ) ?เฮ้?าส์', 'ศุภาลัย', 'พฤกษา ?(วิล|อเวนิว|ไลต์|นิวทาวน์|ธารา|นารา|ดอยคำ|\\d)', 'บ้านพฤกษา', 'ซอยพฤกษา$', 'ลุมพินี ?(ทาวน์|วิ|เพลส)', 'บ้านลุมพินี', 'แสนศิริ', 'อารียา', 'โนเบิล', 'เพอร์เฟค',
]; // prettier-ignore
const en = new RegExp('(^|[^a-z])(' + EN.map((s) => s.replace(/^\^/, '(?<=^)')).join('|') + ')(?![a-z])', 'i'),
  th = new RegExp(TH.join('|'), 'i');
/** does this name of a road, in English or Thai, carry a brand? */
export const branded = (name, thai = '') => en.test(name) || en.test(thai) || th.test(thai);
/** [English, Thai, ...] as the map has it -> the same, or without both names (the number of a highway stays) */
export const plain = (n) => (branded(n[0] || '', n[1] || '') ? ['', '', ...n.slice(2)] : n);
