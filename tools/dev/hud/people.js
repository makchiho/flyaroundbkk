// Twelve made-up people in clothes of their own, for pictures of the menu's page "Character". Their faces lie in $THAI/work/faces/ (0.webp to
// 5.webp, squares of 256) and are not in the repository; without them the circles stay empty, which is worth a look too.
const NAMES = [['Ton', 'ต้น'], ['Mai', 'ใหม่'], ['Ploy', 'พลอย'], ['Krit', 'กฤษณ์'], ['Somying', 'สมหญิง'], ['Grandma Buppha', 'คุณยายบุปผา'], ['Uncle Prasert', 'ลุงประเสริฐ'], ['Fah', 'ฟ้า'], ['Nattapong', 'ณัฐพงศ์'], ['Dao', 'ดาว'], ['Chai', 'ชัย'], ['Kannika', 'กรรณิการ์']]; // prettier-ignore
T.play.hero = {
  PEOPLE: NAMES.map(([en, th], i) => ({
    id: 'p' + i,
    en,
    th,
    outfits: false,
    look: { figure: i },
    picture: `/work/faces/${i % 6}.webp`,
  })),
  looked: [],
  drawn: 0,
  look(o) {
    this.looked.push(o);
  },
  picture() {
    this.drawn++;
    return Promise.resolve(null);
  },
};
