// The three stories anybody can begin with, for the start screen: small and without imports, so that it is there before the game is.
// Begin one: play.missions.start(id), true once it runs; play.missions exists as soon as it can. From far away it darkens the picture itself.
// Texts are [Thai, English]; the pictures are 1080 x 720, what matters lies in their middle two thirds.
export const OPENINGS = [
  { id: 'bkk/sit', picture: 'assets/openings/bkk/sit.webp', name: ['ขับตุ๊กตุ๊กบินได้', 'Fly a Tuk-Tuk'], line: ['บินเหนือกรุงเทพฯ ตอนกลางคืน', 'Fly over Bangkok at night'] },
  { id: 'side/saensaep', picture: 'assets/openings/side/saensaep.webp', name: ['แข่งกับเรือคลอง', 'Race the Canal Boat'], line: ['ขี่สกู๊ตเตอร์ฝ่ารถติดในกรุงเทพฯ', 'Ride a scooter through Bangkok traffic'] },
  { id: 'side/phetchabun', picture: 'assets/openings/side/phetchabun.webp', name: ['รถกะหล่ำลงเขา', 'Mountain Truck Run'], line: ['ขับรถกะหล่ำลงจากภูเขา', 'Drive a cabbage truck downhill'] },
]; // prettier-ignore
