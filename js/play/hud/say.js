// The words of the interface, in English and Thai. t('key', { name: value }) gives the words in the language that is set; an element with
// data-t="key" (or data-t-label for its aria-label) is written over whenever that changes.
import { kept, keep } from './save.js';
export const WORDS = {
  // the beginning
  story: ['Story', 'เรื่องราว'],
  wait_dark: ['Loading', 'กำลังโหลด'],
  wait_story: ['Loading the story', 'กำลังโหลดเรื่อง'],
  wait_friend: ['One moment', 'สักครู่'],
  wait_walk: ['Loading the street', 'กำลังโหลดถนน'],
  wait_drive: ['Loading your tuk-tuk', 'กำลังโหลดตุ๊กตุ๊ก'],
  wait_fly: ['Loading the sky', 'กำลังโหลดท้องฟ้า'],
  wait_anywhere: ['Loading the map', 'กำลังโหลดแผนที่'],
  wait_go_on: ['Loading your last place', 'กำลังโหลดที่ล่าสุด'],
  walk: ['Walk', 'เดิน'],
  anywhere: ['Anywhere', 'ไปไหนก็ได้'],
  where_to: ['Where do you want to go?', 'อยากไปที่ไหน'],
  drive: ['Drive', 'ขับรถ'],
  fly: ['Fly', 'บิน'],
  go_on: ['Go on where you were', 'ไปต่อจากเดิม'],
  // getting in and out
  in: ['Get in', 'ขึ้นรถ'],
  in_name: ['Get in: {name}', 'ขึ้น{name}'],
  on_name: ['Get on: {name}', 'ขึ้นขี่{name}'],
  out: ['Get out', 'ลงรถ'],
  get_off: ['Get off', 'ลงจากรถ'],
  sit: ['Sit down', 'นั่ง'],
  stand: ['Stand up', 'ลุกขึ้น'],
  boat: ['Take the boat', 'ลงเรือ'],
  board: ['Get on', 'ขึ้น'],
  open: ['Open', 'เปิด'],
  talk: ['Talk', 'คุย'],
  climb: ['Climb up', 'ปีน'],
  buy: ['Buy', 'ซื้อ'],
  eat: ['Eat', 'กิน'],
  // buttons on the glass
  run: ['Run', 'วิ่ง'],
  jump: ['Jump', 'โดด'],
  gas: ['Go', 'เร่ง'],
  back: ['Brake', 'เบรก'],
  horn: ['Horn', 'แตร'],
  hand: ['Handbrake', 'เบรกมือ'],
  view: ['View', 'มุมมอง'],
  lights: ['Lights', 'ไฟ'],
  steer: ['Steer', 'เลี้ยว'],
  look: ['Look', 'มอง'],
  menu: ['Menu', 'เมนู'],
  use: ['Use', 'ใช้'],
  // hints
  mouse: ['Mouse', 'เมาส์'],
  stick_l: ['Left stick', 'แท่งซ้าย'],
  stick_r: ['Right stick', 'แท่งขวา'],
  space: ['Space', 'Space'],
  first_walk: ['Walk to the tuk-tuk', 'เดินไปที่ตุ๊กตุ๊ก'],
  first_drive: ['Drive the tuk-tuk', 'ลองขับตุ๊กตุ๊ก'],
  first_hold: ['Hold the pink button to drive', 'กดปุ่มสีชมพูค้างไว้เพื่อขับ'],
  h_look: ['look round', 'หันมอง'],
  h_out: ['get out', 'ลงรถ'],
  h_off: ['get off', 'ลงจากรถ'],
  h_walk: ['walk', 'เดิน'],
  h_run: ['run', 'วิ่ง'],
  h_duck: ['crouch', 'ย่อตัว'],
  h_jump: ['jump', 'กระโดด'],
  h_in: ['get in and out', 'ขึ้นและลงรถ'],
  h_map: ['map', 'แผนที่'],
  h_drive: ['drive and steer', 'ขับและเลี้ยว'],
  h_hand: ['hand brake', 'เบรกมือ'],
  h_horn: ['horn', 'แตร'],
  h_lights: ['lights', 'ไฟ'],
  h_view: ['view', 'มุมมอง'],
  h_menu: ['menu', 'เมนู'],
  t_foot: ['Your left thumb walks, your right thumb looks round.', 'นิ้วโป้งซ้ายเดิน นิ้วโป้งขวาหันมอง'],
  could_story: [
    'Someone near here has a story to play. Follow the pink bubble on the small map.',
    'แถวนี้มีเรื่องให้เล่น ไปที่ฟองสีชมพูบนแผนที่เล็ก',
  ],
  today: ['Back to today', 'กลับสู่วันนี้'],
  fetch: ['Bring my tuk-tuk here', 'เรียกตุ๊กตุ๊กมาที่นี่'],
  t_drive: ['Your left thumb steers. The pedals are on the right.', 'นิ้วโป้งซ้ายเลี้ยว คันเร่งกับเบรกอยู่ขวา'],
  f_keys: ['The mouse steers, Space climbs, E lands.', 'เมาส์บังคับทิศ Space ไต่ขึ้น E ลงจอด'],
  f_pad: ['The left stick steers, A climbs, X lands.', 'แท่งซ้ายบังคับทิศ A ไต่ขึ้น X ลงจอด'],
  f_touch: ['Drag to steer. Boost climbs, Land comes down.', 'ลากนิ้วเพื่อเลี้ยว เร่งเพื่อไต่ขึ้น ลงจอดเพื่อลงพื้น'],
  steer_touch: ['Drag on the picture to steer', 'ลากนิ้วบนภาพเพื่อเลี้ยว'],
  steer_keys: ['Click, then steer with the mouse', 'คลิกแล้วใช้เมาส์เลี้ยว'],
  steer_pad: ['Steer with the left stick', 'เลี้ยวด้วยแท่งซ้าย'],
  bound_for: ['Going to {name}', 'ไป{name}'],
  no_stop: ['No fixed stops. Get off where you like.', 'ไม่มีป้ายประจำ ลงตรงไหนก็ได้'],
  fly_to: ['Fly to {name}', 'บินไป{name}'],
  flown_to: ['{name}. {line}', '{name} {line}'],
  no_goal: ['Hide', 'ซ่อน'],
  f_roof: ['No room to land here. Fly on a little.', 'ตรงนี้ไม่มีที่จอด บินต่อไปอีกหน่อย'],
  f_down: ['Coming down', 'กำลังลดระดับลง'],
  f_off: ['Space takes off.', 'กด Space เพื่อขึ้นบิน'],
  f_off_touch: ['Tap Boost to take off.', 'แตะเร่งเพื่อขึ้นบิน'],
  f_map: ['Map', 'แผนที่'],
  f_land: ['Land', 'ลงจอด'],
  f_dive: ['Dive', 'ดิ่งลง'],
  f_boost: ['Boost', 'เร่ง'],
  t_tilt: ['Tilt the phone to steer.', 'เอียงเครื่องเพื่อเลี้ยว'],
  p_foot: ['Left stick walks, right stick looks. X gets in, Start opens the menu.', 'แท่งซ้ายเดิน แท่งขวามอง X ขึ้นรถ Start เปิดเมนู'],
  p_drive: ['Right trigger goes, left trigger brakes, B is the horn.', 'ไกขวาเร่ง ไกซ้ายเบรก B บีบแตร'],
  // panels
  map: ['Map', 'แผนที่'],
  jobs: ['Things to do', 'มีอะไรให้ทำ'],
  passport: ['Passport', 'หนังสือเดินทาง'],
  garage: ['Garage', 'โรงรถ'],
  wardrobe: ['Character', 'ตัวละคร'],
  clothes: ['Clothes', 'เสื้อผ้า'],
  stories: ['Stories', 'เรื่องราว'],
  begin: ['Begin', 'เริ่ม'],
  again_story: ['Play again', 'เล่นอีกครั้ง'],
  departures: ['Trains and boats', 'รถไฟและเรือ'],
  no_trains: ['No trains or boats here. Find a station or pier on the map.', 'แถวนี้ไม่มีรถไฟหรือเรือ ดูสถานีและท่าเรือได้บนแผนที่'],
  leaving: ['now', 'ตอนนี้'],
  photo: ['Photo', 'ถ่ายรูป'],
  settings: ['Settings', 'ตั้งค่า'],
  sky: ['Time and weather', 'เวลาและอากาศ'],
  resume: ['Back to the game', 'กลับไปเล่นต่อ'],
  overview: ['Fly over the city', 'ชมเมืองจากมุมสูง'],
  above: ['See the city from above', 'ดูเมืองจากด้านบน'],
  close: ['Close', 'ปิด'],
  // map
  find: ['Find a place', 'ค้นหาสถานที่'],
  go_there: ['Go there', 'ไปที่นั่นเลย'],
  starts_at: ['You start at {name}.', 'เริ่มที่{name}'],
  next_boat: ['Nearest boat', 'เรือที่ใกล้ที่สุด'],
  take_me: ['Show the way', 'บอกทาง'],
  stop_way: ['Stop directions', 'เลิกนำทาง'],
  pin: ['Put a pin here', 'ปักหมุดตรงนี้'],
  unpin: ['Remove the pin', 'เอาหมุดออก'],
  my_pin: ['Pin', 'หมุด'],
  you: ['You', 'คุณ'],
  where_am_i: ['Where I am', 'ตำแหน่งของฉัน'],
  whole: ['All of Thailand', 'ทั้งประเทศไทย'],
  closer: ['Closer', 'ขยาย'],
  wider: ['Wider', 'ย่อ'],
  none_near: ['Nothing of that kind near here:', 'แถวนี้ไม่มี:'],
  shut_now: ['closed now', 'ปิดอยู่'],
  nothing: ['Nothing found. Try the name of a town, temple, island or province.', 'ไม่พบชื่อนี้ ลองหาชื่อเมือง วัด เกาะ หรือจังหวัด'],
  famous: ['Famous places', 'สถานที่ขึ้นชื่อ'],
  provinces_n: ['{n} of 77 provinces visited', 'ไปมาแล้ว {n} จาก 77 จังหวัด'],
  been: ['You have been here', 'เคยมาแล้ว'],
  // the way
  left: ['Turn left', 'เลี้ยวซ้าย'],
  right: ['Turn right', 'เลี้ยวขวา'],
  keepleft: ['Keep left', 'ชิดซ้าย'],
  keepright: ['Keep right', 'ชิดขวา'],
  uturn: ['Turn back', 'กลับรถ'],
  turn_round: ['Turn round', 'หันกลับไปอีกทาง'],
  arrive: ['You are there', 'ถึงแล้ว'],
  onto: ['onto {name}', 'เข้า{name}'],
  set_off: ['Start', 'เริ่มเดินทาง'],
  finding: ['Finding the way', 'กำลังหาเส้นทาง'],
  no_way: ['No road leads there. The line shows the direction.', 'ไม่มีถนนไปถึง เส้นนี้บอกแค่ทิศทาง'],
  again: ['New route', 'เปลี่ยนเส้นทาง'],
  // numbers
  kmh: ['km/h', 'กม./ชม.'],
  km: ['km', 'กม.'],
  m: ['m', 'ม.'],
  min: ['min', 'นาที'],
  h: ['h', 'ชม.'],
  height: ['height', 'สูง'],
  baht: ['฿{n}', '฿{n}'],
  // weather
  clear: ['Clear', 'ฟ้าใส'],
  haze: ['Haze', 'ฟ้าหลัว'],
  rain: ['Rain', 'ฝนตก'],
  storm: ['Storm', 'พายุ'],
  live: ['This season', 'ตามฤดูกาล'],
  mist: ['Mist', 'หมอก'],
  smoke: ['Smoke', 'ควัน'],
  cloudy: ['Cloudy', 'เมฆมาก'],
  now: ['Real time', 'เวลาจริง'],
  clock: ['Time of day', 'เวลา'],
  weather: ['Weather', 'อากาศ'],
  // photo
  shutter: ['Take the picture', 'ถ่าย'],
  save: ['Save', 'บันทึก'],
  share: ['Share', 'แชร์'],
  retake: ['Take another', 'ถ่ายใหม่'],
  zoom: ['Zoom', 'ซูม'],
  // settings
  graphics: ['Quality', 'คุณภาพภาพ'],
  auto: ['Automatic', 'อัตโนมัติ'],
  high: ['High', 'สวยสุด'],
  medium: ['Medium', 'กลาง'],
  low: ['Low, runs faster', 'ต่ำ ลื่นกว่า'],
  calm: ['Steady camera', 'กล้องไม่โคลง'],
  invert: ['Swap up and down when looking', 'สลับบนล่างตอนหันมอง'],
  look_speed: ['Camera speed', 'ความเร็วกล้อง'],
  sound: ['Sound', 'เสียง'],
  radio: ['Radio', 'วิทยุ'],
  radio_off: ['Radio off', 'ปิดวิทยุ'],
  radio_start: ['Turn it on', 'เปิดวิทยุ'],
  radio_stop: ['Turn it off', 'ปิดวิทยุ'],
  loud: ['Volume', 'ความดัง'],
  h_radio: ['radio', 'วิทยุ'],
  language: ['Language', 'ภาษา'],
  tilting: ['Steer by tilting the phone', 'เอียงเครื่องเพื่อเลี้ยว'],
  one_thumb: ['Left thumb also drives and brakes', 'เร่งและเบรกด้วยนิ้วซ้าย'],
  small_map: ['Small map', 'แผนที่เล็ก'],
  way_line: ['Draw the route on the road', 'แสดงเส้นทางบนถนน'],
  shake: ['Vibration', 'การสั่น'],
  start_over: ['Delete my progress and start over', 'ล้างทุกอย่างแล้วเริ่มใหม่'],
  sure: ['Tap again to lose money, stamps and pins', 'แตะอีกครั้งเพื่อลบเงิน ตราประทับ และหมุด'],
  keys: ['Keys', 'ปุ่ม'],
  no_tilt: ['Tilt steering does not work on this phone.', 'เครื่องนี้ใช้การเอียงเพื่อเลี้ยวไม่ได้'],
  // things to do
  accept: ['Take the job', 'รับงาน'],
  race: ['Start the race', 'เริ่มแข่ง'],
  give_up: ['Quit', 'เลิกทำ'],
  paid: ['Paid', 'ได้รับ'],
  tip: ['Tip', 'ทิป'],
  best: ['Best', 'ดีที่สุด'],
  buy_for: ['Buy for ฿{n}', 'ซื้อ ฿{n}'],
  use_it: ['Drive this one', 'ขับคันนี้'],
  waits: ['It is parked on the street. Follow the mark.', 'จอดรออยู่ริมถนน เดินตามเครื่องหมายไป'],
  too_dear: ['You need ฿{n} more', 'ขาดอีก ฿{n}'],
  yours: ['You own this', 'ของคุณ'],
  stamp_got: ['New stamp: {name}', 'ตราประทับใหม่: {name}'],
  stamps: ['Stamps', 'ตราประทับ'],
  cards: ['Postcards', 'โปสต์การ์ด'],
  food: ['Street food', 'ของอร่อยริมทาง'],
  played_with: ['Played with', 'เล่นกับ'],
  time_taken: ['Time', 'เวลา'],
  way_long: ['Distance', 'ระยะทาง'],
  against_clock: ['Race against the clock', 'แข่งจับเวลา'],
  no_road_yet: ['That road is not on the map yet.', 'ถนนเส้นนี้ยังไม่มีในแผนที่'],
  dish_new: ['{name}: {n} of {of} dishes', '{name}: {n} จาก {of} อย่าง'],
  card_ok: ['Postcard photo done: {name}', 'ได้โปสต์การ์ดแล้ว: {name}'],
  card_again: ['You already have this postcard.', 'มีโปสต์การ์ดใบนี้แล้ว'],
  card_hour: ['Right place, wrong time of day. Try again at another hour.', 'ถูกที่แล้ว แต่ยังไม่ถูกเวลา ลองใหม่เวลาอื่น'],
  card_far: ['Postcard of {name}: go closer.', 'โปสต์การ์ด{name}: เข้าไปใกล้อีก'],
  card_near: ['Postcard of {name}: go further back.', 'โปสต์การ์ด{name}: ถอยออกไปอีก'],
  card_side: ['Postcard of {name}: try from another side.', 'โปสต์การ์ด{name}: ลองถ่ายจากอีกด้าน'],
  no_jobs: ['No jobs here. Drive on a little.', 'แถวนี้ยังไม่มีงาน ลองขับต่อไปอีกหน่อย'],
  go_on_talk: ['Go on', 'ต่อไป'],
  skip: ['Skip', 'ข้าม'],
  offline: ['No internet connection. The game goes on when it is back.', 'ไม่มีอินเทอร์เน็ต เมื่อเชื่อมต่อได้อีกครั้งเกมจะเล่นต่อ'],
  offline_go: ['No internet connection. You can go there when it is back.', 'ไม่มีอินเทอร์เน็ต ไปที่นั่นได้เมื่อเชื่อมต่ออีกครั้ง'],
  online: ['Connected again', 'เชื่อมต่อได้แล้ว'],
  done: ['Done', 'สำเร็จ'],
  on_with_it: ['Go on', 'ไปต่อ'],
  pass_on: ['Skip this part', 'ข้ามช่วงนี้'],
  found: ['Found', 'เจอแล้ว'],
  finds: ['Found on the way', 'สิ่งที่เจอระหว่างทาง'],
  new_stamp: ['Stamp', 'ตราประทับ'],
  new_ride: ['Vehicle', 'พาหนะ'],
  new_outfit: ['Clothes', 'เสื้อผ้า'],
  new_radio: ['Radio', 'วิทยุ'],
  // other people
  say_it: ['Say something', 'พูดอะไรสักหน่อย'],
  yes: ['Yes', 'ได้'],
  no: ['No, thanks', 'ไม่เป็นไร'],
  together: ['Together', 'เล่นด้วยกัน'],
  alone: ['Singleplayer', 'เล่นคนเดียว'],
  multi: ['Multiplayer', 'เล่นกับทุกคน'],
  multi_what: [
    'Others see your character and a made-up name. Don’t show anyone where you live.',
    'คนอื่นเห็นตัวละครกับชื่อสมมติของคุณ อย่าพาใครไปดูบ้านของคุณ',
  ],
  single_what: ['Only you, nobody else.', 'มีแค่คุณ ไม่มีผู้เล่นอื่น'],
  alone_now: ['You are playing alone.', 'คุณกำลังเล่นคนเดียว'],
  not_there: ['Cannot connect to other players right now. You can keep playing.', 'ตอนนี้ยังต่อกับผู้เล่นอื่นไม่ได้ แต่เล่นต่อได้ตามปกติ'],
  on_joining: ['Connecting to other players.', 'กำลังเชื่อมต่อกับผู้เล่นอื่น'],
  on_full: ['The game is full. You play alone until there is room.', 'ตอนนี้คนเต็มแล้ว เล่นคนเดียวไปก่อนจนกว่าจะมีที่ว่าง'],
  on_closed: ['Playing together works again tomorrow. You can keep playing.', 'เล่นด้วยกันได้อีกทีพรุ่งนี้ ตอนนี้เล่นต่อได้ตามปกติ'],
  on_old: ['There is a new version. Reload the page to play with others.', 'มีเวอร์ชันใหม่ โหลดหน้านี้ใหม่เพื่อเล่นกับคนอื่น'],
  on_rooms: ['You meet others only in a room: make one, or join with a code.', 'เจอคนอื่นได้เฉพาะในห้อง สร้างห้องใหม่ หรือเข้าห้องด้วยรหัส'],
  // the first time somebody opens the page: what the others get to know
  first_see: ['What the others see of you', 'คนอื่นเห็นอะไรเกี่ยวกับคุณบ้าง'],
  first_figure: [
    'Your figure, your clothes, your vehicle and where you are in the game.',
    'ตัวละคร เสื้อผ้า พาหนะ และตำแหน่งของคุณในเกม',
  ],
  first_name: ['A made-up name with a number:', 'ชื่อสมมติกับตัวเลข:'],
  first_text: [
    'Nobody can write to you. There are only ready-made phrases and gestures, and nobody is asked for a real name.',
    'ไม่มีใครพิมพ์ข้อความหาคุณได้ มีแค่ประโยคสำเร็จรูปกับท่าทาง และไม่มีการถามชื่อจริง',
  ],
  first_place: [
    'The streets and houses are real. Do not show anybody where you live or go to school.',
    'ถนนและบ้านในเกมมีอยู่จริง อย่าพาใครไปดูว่าบ้านหรือโรงเรียนของคุณอยู่ที่ไหน',
  ],
  first_leave: [
    'You can leave at any time: switch on “Singleplayer” at the top of this page. If somebody bothers you, choose “Hide” beside their name.',
    'เลิกเล่นด้วยกันได้ทุกเมื่อ แค่เปิด “เล่นคนเดียว” ที่ด้านบนของหน้านี้ ถ้ามีใครกวนใจ กด “ซ่อน” ข้างชื่อเขา',
  ],
  first_room: ['A friend has sent you a link to play together.', 'เพื่อนส่งลิงก์ชวนคุณมาเล่นด้วยกัน'],
  friend_here: ['{n} is here.', '{n} อยู่ที่นี่แล้ว'],
  friend_none: ['You are in your friend’s room. Nobody else is there yet.', 'คุณอยู่ในห้องของเพื่อนแล้ว ยังไม่มีใครอยู่ในห้อง'],
  asked_to_come: ['{n} is asked whether you may come.', 'กำลังถาม {n} ว่าไปหาได้ไหม'],
  first_yes: ['Play together', 'เล่นด้วยกัน'],
  hear: ['Hear what others say', 'เห็นคำพูดของคนอื่น'],
  visit: ['Ask to come', 'ขอไปหา'],
  forgive: ['Show everybody again', 'แสดงทุกคนอีกครั้ง'],
  meet_here: ['Meet in the open game', 'เจอกันในเกมรวม'],
  g_convoy: ['Driving together', 'ขับตามกันไป'],
  g_goal: ['On the way together', 'ไปด้วยกัน'],
  g_race: ['A race', 'แข่งกัน'],
  g_taxi: ['A ride for somebody', 'ไปส่งเพื่อน'],
  g_offer: ['Waiting for the others', 'รอคนอื่นก่อน'],
  g_with: ['{n} with you', 'ไปด้วยกันอีก {n} คน'],
  leave_it: ['Leave the group', 'ออกจากกลุ่ม'],
  people_out: ['{n} other players', 'ผู้เล่นอื่น {n} คน'],
  your_name: ['You are', 'ชื่อของคุณ'],
  another: ['Another name', 'เปลี่ยนชื่อ'],
  riders: ['Who may ride with you', 'ใครนั่งไปด้วยได้'],
  ride_all: ['Anyone', 'ทุกคน'],
  ride_friends: ['Friends', 'เพื่อน'],
  ride_none: ['Nobody', 'ไม่ให้ใครนั่ง'],
  room: ['With friends', 'เล่นกับเพื่อน'],
  room_what: ['A room of your own: only people with its link are in it.', 'ห้องส่วนตัว เข้าได้เฉพาะคนที่มีลิงก์'],
  room_how: ['Send the link, or say the code.', 'ส่งลิงก์ หรือบอกรหัสนี้'],
  make_room: ['Make a room', 'สร้างห้อง'],
  leave_room: ['Leave the room', 'ออกจากห้อง'],
  copy_link: ['Send the link', 'ส่งลิงก์'],
  copied: ['Link copied', 'คัดลอกลิงก์แล้ว'],
  code: ['Code', 'รหัส'],
  join: ['Join', 'เข้าห้อง'],
  bad_code: ['There is no such room.', 'ไม่มีห้องนี้'],
  near_you: ['Near you', 'ใกล้คุณ'],
  hide_them: ['Hide', 'ซ่อน'],
  getting_there: ['Getting there', 'กำลังไป'],
  waits_for: ['Waiting for {what} …', 'กำลังรอ{what}…'],
  comes_land: ['the land', 'ผืนดิน'],
  comes_streets: ['streets and houses', 'ถนนและบ้านเรือน'],
  comes_hills: ['fields and hills', 'ทุ่งนาและภูเขา'],
  comes_life: ['trees, stalls, people', 'ต้นไม้ แผงลอย ผู้คน'],
  steering: ['Steering', 'การบังคับ'],
};
let first = ''; // the browser's own language: asked for every word that is written, so it is kept
const guess = () => (first ||= (globalThis.navigator?.languages?.[0] || 'en').startsWith('th') ? 'th' : 'en');
globalThis.addEventListener?.('languagechange', () => (first = ''));
export const lang = () => kept.set.lang || guess();
export const t = (k, o) => {
  const w = WORDS[k];
  if (!w) return k;
  const s = w[lang() === 'th' ? 1 : 0];
  return o ? s.replace(/\{(\w+)\}/g, (_, n) => o[n] ?? '') : s;
};
/** [English, Thai] or { en, th } or plain words -> in the language that is set, or whichever there is */
export const own = (n) =>
  !n
    ? ''
    : typeof n === 'string'
      ? n
      : Array.isArray(n)
        ? own({ en: n[0], th: n[1] })
        : (lang() === 'th' ? n.th || n.en : n.en || n.th) || '';
/** A number and its measure stay on one line: 10 baht, 20 m */
export const tight = (s) => s.replace(/(\d) (?=(baht|m|km|min|บาท|ม\.|กม\.|นาที)(?![a-z\u0e00-\u0e7f]))/g, '$1\u00a0');
/** The same name in the other language, for the second line; '' when there is none */
export const other = (n) => {
  if (!n || typeof n === 'string') return '';
  const o = Array.isArray(n) ? { en: n[0], th: n[1] } : n,
    s = lang() === 'th' ? o.en : o.th;
  return s && s !== own(o) ? s : '';
};
/** Which language some words are in, for the reader's voice and the right letters */
export const tongueOf = (s) => (/[\u0e00-\u0e7f]/.test(s) ? 'th' : 'en');
export function dress(root = document) {
  for (const e of root.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of root.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', t(e.dataset.tLabel));
}
const ears = [];
export const onTongue = (f) => ears.push(f);
export function speak(l) {
  kept.set.lang = l;
  keep();
  document.getElementById('hud')?.setAttribute('lang', lang());
  dress();
  ears.forEach((f) => f(lang()));
}
const n0 = (n) => n.toLocaleString('en-US');
export const metres = (m) =>
  m < 950 ? `${m < 100 ? Math.max(5, Math.round(m / 5) * 5) : Math.round(m / 50) * 50} ${t('m')}` : `${m < 9950 ? (m / 1000).toFixed(1) : n0(Math.round(m / 1000))} ${t('km')}`; // prettier-ignore
export const minutes = (s) => {
  const m = Math.max(1, Math.round(s / 60));
  return m < 60 ? `${m} ${t('min')}` : `${Math.floor(m / 60)} ${t('h')} ${m % 60 ? `${m % 60} ${t('min')}` : ''}`.trim();
};
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const money = (n) => '฿' + n0(Math.round(n));
