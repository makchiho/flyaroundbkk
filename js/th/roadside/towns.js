// The towns named on direction signs and kilometre stones, and what kind of country lies where. Plain data and sums, for workers and Node.
// When the country's own list of places is there it is added to these (know()).
import { geo } from '../../land/frame.js';
// Thai, English, longitude, latitude, rank: 3 known all over the country, 2 capital of a province, 1 a town people drive to
const T = `กรุงเทพฯ|Bangkok|100.501|13.756|3
สมุทรปราการ|Samut Prakan|100.597|13.599|2
นนทบุรี|Nonthaburi|100.515|13.860|2
ปทุมธานี|Pathum Thani|100.525|14.021|2
พระนครศรีอยุธยา|Phra Nakhon Si Ayutthaya|100.568|14.353|2
อ่างทอง|Ang Thong|100.455|14.590|2
ลพบุรี|Lop Buri|100.653|14.800|2
สิงห์บุรี|Sing Buri|100.397|14.891|2
ชัยนาท|Chai Nat|100.125|15.186|2
สระบุรี|Saraburi|100.910|14.529|2
ชลบุรี|Chon Buri|100.985|13.361|2
พัทยา|Pattaya|100.883|12.927|2
ระยอง|Rayong|101.253|12.681|2
จันทบุรี|Chanthaburi|102.104|12.611|2
ตราด|Trat|102.517|12.243|2
ฉะเชิงเทรา|Chachoengsao|101.070|13.690|2
ปราจีนบุรี|Prachin Buri|101.371|14.050|2
นครนายก|Nakhon Nayok|101.213|14.206|2
สระแก้ว|Sa Kaeo|102.064|13.824|2
อรัญประเทศ|Aranyaprathet|102.505|13.693|1
นครราชสีมา|Nakhon Ratchasima|102.098|14.975|3
ปากช่อง|Pak Chong|101.416|14.708|1
บุรีรัมย์|Buri Ram|103.103|14.994|2
สุรินทร์|Surin|103.494|14.883|2
ศรีสะเกษ|Si Sa Ket|104.322|15.119|2
อุบลราชธานี|Ubon Ratchathani|104.859|15.244|3
ยโสธร|Yasothon|104.145|15.793|2
ชัยภูมิ|Chaiyaphum|102.032|15.807|2
อำนาจเจริญ|Amnat Charoen|104.626|15.866|2
บึงกาฬ|Bueng Kan|103.647|18.361|2
หนองบัวลำภู|Nong Bua Lam Phu|102.440|17.205|2
ขอนแก่น|Khon Kaen|102.836|16.439|3
อุดรธานี|Udon Thani|102.788|17.414|3
เลย|Loei|101.722|17.486|2
เชียงคาน|Chiang Khan|101.664|17.897|1
หนองคาย|Nong Khai|102.742|17.878|2
มหาสารคาม|Maha Sarakham|103.301|16.185|2
ร้อยเอ็ด|Roi Et|103.653|16.054|2
กาฬสินธุ์|Kalasin|103.506|16.432|2
สกลนคร|Sakon Nakhon|104.146|17.155|2
นครพนม|Nakhon Phanom|104.784|17.392|2
มุกดาหาร|Mukdahan|104.723|16.543|2
เชียงใหม่|Chiang Mai|98.985|18.788|3
ลำพูน|Lamphun|99.009|18.574|2
ลำปาง|Lampang|99.493|18.289|2
อุตรดิตถ์|Uttaradit|100.099|17.620|2
แพร่|Phrae|100.141|18.145|2
น่าน|Nan|100.773|18.784|2
ปัว|Pua|100.916|19.180|1
พะเยา|Phayao|99.902|19.166|2
เชียงราย|Chiang Rai|99.833|19.910|3
แม่สาย|Mae Sai|99.876|20.428|1
เชียงแสน|Chiang Saen|100.084|20.275|1
แม่ฮ่องสอน|Mae Hong Son|97.968|19.301|2
ปาย|Pai|98.440|19.359|1
แม่สะเรียง|Mae Sariang|97.934|18.166|1
แม่ริม|Mae Rim|98.945|18.914|1
แม่แตง|Mae Taeng|98.940|19.121|1
เชียงดาว|Chiang Dao|98.965|19.366|1
ฝาง|Fang|99.214|19.918|1
แม่อาย|Mae Ai|99.286|20.030|1
สะเมิง|Samoeng|98.733|18.849|1
หางดง|Hang Dong|98.919|18.687|1
สันป่าตอง|San Pa Tong|98.896|18.628|1
จอมทอง|Chom Thong|98.677|18.418|1
แม่แจ่ม|Mae Chaem|98.362|18.499|1
ฮอด|Hot|98.609|18.193|1
สันกำแพง|San Kamphaeng|99.119|18.745|1
ดอยสะเก็ด|Doi Saket|99.137|18.872|1
สันทราย|San Sai|99.045|18.849|1
สารภี|Saraphi|99.036|18.713|1
พร้าว|Phrao|99.202|19.365|1
เวียงป่าเป้า|Wiang Pa Pao|99.504|19.343|1
นครสวรรค์|Nakhon Sawan|100.125|15.705|3
อุทัยธานี|Uthai Thani|100.025|15.383|2
กำแพงเพชร|Kamphaeng Phet|99.522|16.483|2
ตาก|Tak|99.126|16.884|2
แม่สอด|Mae Sot|98.574|16.713|1
อุ้มผาง|Umphang|98.862|16.017|1
สุโขทัย|Sukhothai|99.823|17.006|2
พิษณุโลก|Phitsanulok|100.265|16.821|3
พิจิตร|Phichit|100.349|16.443|2
เพชรบูรณ์|Phetchabun|101.160|16.419|2
หล่มสัก|Lom Sak|101.242|16.779|1
ราชบุรี|Ratchaburi|99.813|13.528|2
กาญจนบุรี|Kanchanaburi|99.532|14.004|2
สังขละบุรี|Sangkhla Buri|98.454|15.154|1
สุพรรณบุรี|Suphan Buri|100.117|14.474|2
นครปฐม|Nakhon Pathom|100.063|13.820|2
สมุทรสาคร|Samut Sakhon|100.274|13.548|2
สมุทรสงคราม|Samut Songkhram|100.002|13.410|2
เพชรบุรี|Phetchaburi|99.944|13.112|2
ชะอำ|Cha-am|99.967|12.800|1
หัวหิน|Hua Hin|99.958|12.568|1
ประจวบคีรีขันธ์|Prachuap Khiri Khan|99.797|11.812|2
ชุมพร|Chumphon|99.180|10.493|3
ระนอง|Ranong|98.638|9.963|2
สุราษฎร์ธานี|Surat Thani|99.322|9.139|3
นครศรีธรรมราช|Nakhon Si Thammarat|99.963|8.433|3
กระบี่|Krabi|98.906|8.086|2
พังงา|Phang-nga|98.525|8.451|2
ตะกั่วป่า|Takua Pa|98.344|8.869|1
ภูเก็ต|Phuket|98.392|7.884|3
ป่าตอง|Patong|98.297|7.896|1
ถลาง|Thalang|98.334|8.031|1
กะรน|Karon|98.296|7.846|1
ราไวย์|Rawai|98.327|7.779|1
ฉลอง|Chalong|98.338|7.847|1
ท่าฉัตรไชย|Tha Chatchai|98.306|8.199|1
ตรัง|Trang|99.611|7.556|2
พัทลุง|Phatthalung|100.074|7.617|2
สตูล|Satun|100.067|6.624|2
หาดใหญ่|Hat Yai|100.475|7.009|3
สงขลา|Songkhla|100.595|7.190|2
ปัตตานี|Pattani|101.250|6.869|2
ยะลา|Yala|101.280|6.541|2
นราธิวาส|Narathiwat|101.825|6.426|2
เบตง|Betong|101.072|5.773|1`;
export const towns = T.split('\n').map((l) => {
  const [th, en, lon, lat, rank] = l.split('|'),
    [E, N] = geo(+lon, +lat);
  return { th, en, E, N, rank: +rank };
});
// more names, from th/places: [{ th, en, E, N, rank }]
export function know(list) {
  const have = new Set(towns.map((t) => t.th));
  for (const t of list) if (!have.has(t.th)) towns.push(t);
}
const BKK = towns[0];
// how far by road from the places the road is counted from: the old roads 1 to 99 from the capital, others from the nearest provincial town
export function measure(E, N, ref) {
  const n = +(ref.match(/\d+/) || [999])[0];
  let o = BKK;
  if (n > 99) {
    let best = Infinity;
    for (const t of towns)
      if (t.rank > 1) {
        const d = Math.hypot(t.E - E, t.N - N);
        if (d < best) [best, o] = [d, t];
      }
  }
  return { km: (Math.hypot(o.E - E, o.N - N) * 1.17) / 1000, from: o };
}
// Which towns lie that way? dx, dy: the direction (unit, y north). The nearest one of any size, and a big one beyond it.
export function ahead(E, N, dx, dy, wide = 0.72) {
  let near = null,
    far = null,
    nd = Infinity,
    fd = Infinity;
  for (const t of towns) {
    const x = t.E - E,
      y = t.N - N,
      d = Math.hypot(x, y);
    if (d < 2500 || d > 420000 || (x * dx + y * dy) / d < wide) continue;
    const s = d * (1.6 - (x * dx + y * dy) / d);
    if (s < nd) [near, nd] = [t, s];
    if (t.rank > 1 && s / t.rank < fd) [far, fd] = [t, s / t.rank];
  }
  return [near, far !== near ? far : null]
    .filter(Boolean)
    .map((t) => ({ ...t, km: Math.max(1, Math.round((Math.hypot(t.E - E, t.N - N) * 1.22) / 1000)) }));
}
// north, isan, centre, east, west, south; from the middle of the zone in country metres
export function region(E, N) {
  if (E > -46000 && E < 62000 && N > -48000 && N < 62000) return 'bangkok';
  if (N < -230000) return 'south';
  if (N > 395000 && E < 65000 + (N - 395000) * 0.1) return 'north';
  if (N > 30000 && E > 95000 - Math.min(0, N - 90000) * 0.4) return 'isan';
  if (E > 25000 && N < 30000) return 'east';
  if (E < -55000 && N < 260000) return 'west';
  return N > 250000 ? (E < 60000 ? 'north' : 'isan') : 'centre';
}
// what is sold by the highway there; months 1..12
export const FRUIT = {
  east: ['durianStand', 'fruitStand', 'fruitStand'],
  south: ['fruitStand', 'coconutStand', 'durianStand'],
  west: ['fruitStand', 'coconutStand', 'fruitStand'],
  centre: ['fruitStand', 'bambooRice', 'crafts'],
  bangkok: ['fruitStand', 'coconutStand', 'bambooRice'],
  isan: ['somtam', 'bambooRice', 'potteryYard', 'crafts'],
  north: ['fruitStand', 'crafts', 'somtam', 'bambooRice'],
};
