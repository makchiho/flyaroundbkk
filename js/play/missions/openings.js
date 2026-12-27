// The three stories anybody can begin with, for the start screen: small and without imports, so that it is there before the game is.
// Begin one: play.missions.start(id), true once it runs; play.missions exists as soon as it can. From far away it darkens the picture itself.
// Texts are [Thai, English]; the pictures are 1080 x 720, what matters lies in their middle two thirds.
export const OPENINGS = [
  { id: 'bkk/sit', picture: 'assets/openings/bkk/sit.webp', name: ['ห้ามนั่ง', 'Do Not Sit'], line: ['ตุ๊กตุ๊กคันนี้ห้ามนั่ง เพราะมันบินได้', 'A tuk-tuk nobody may sit in. It flies.'] },
  { id: 'side/saensaep', picture: 'assets/openings/side/saensaep.webp', name: ['เรือหรือวิน', 'Boat or Bike'], line: ['แข่งกับเรือคลองแสนแสบ', 'Race the canal boat across Bangkok'] },
  { id: 'side/phetchabun', picture: 'assets/openings/side/phetchabun.webp', name: ['กะหล่ำไม่มีเบรก', 'Cabbages Have No Brakes'], line: ['พากะหล่ำสองตันลงจากภูทับเบิก', 'Two tonnes of cabbage, one steep mountain'] },
]; // prettier-ignore
