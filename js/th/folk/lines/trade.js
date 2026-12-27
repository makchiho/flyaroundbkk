// Buying and selling, lifts, thanks and the way to places. {item} {baht} {place} {far} {turn} {compass} are filled in.
export default `
# sell
{item} {baht} บาท{k} เอาไหม{q} | {item}, {baht} baht. Would you like some? | glad
วันนี้มี{item}{k} {baht} บาท ของดีแน่ | We have {item} today. {baht} baht, and worth it. | glad
{item}ไหม{q} {baht} บาทเอง | {item}? Only {baht} baht. | glad
เลือกดูก่อนได้นะ{q} {item} {baht} บาท | Have a look first. {item}, {baht} baht. | glad

# sold
ขอบคุณ{k} ดีแล้วบอกต่อนะ | Thank you. If you like it, tell your friends. | glad
ได้แล้ว{k} ขอบคุณมาก | Here you are. Thank you. | glad
แถมให้อีกหน่อย{k} คนกันเอง | A little extra for you. We're among friends. | glad
ขอบคุณมาก{k} คนแรกของวันเลย | Thank you so much. You're my first today. | glad at=5-9

# nosale
ไม่เป็นไร{k} แวะมาใหม่นะ | Never mind. Come again. | plain
ไว้คราวหน้าก็ได้{k} | Next time, then. | glad
เสียดายจัง เหลือไม่มากแล้วนะ{q} | What a pity. There isn't much left. | shy

# broke
เงินไม่พอเหรอ{q} ไว้คราวหน้าก็ได้ | Not enough money? Next time, then. | plain

# lift
ขอโทษ{k} ไป{place}หรือเปล่า{q} ขอติดรถไปด้วยได้ไหม | Excuse me, are you going to {place}? Could I ride along? | shy
{i}ต้องรีบไป{place}{k} ช่วยไปส่งหน่อยได้ไหม{q} ให้ {baht} บาท | I have to get to {place} in a hurry. Could you take me? I'll give you {baht} baht. | plain
รถไม่มาสักที จะไป{place}ทันไหมเนี่ย ไปด้วยได้ไหม{q} | The bus just won't come. I'll never make it to {place}. Can I come with you? | cross
เรียกรถไม่ได้เลย{k} ไป{place} {baht} บาท ไปไหม{q} | I can't get a ride at all. {place} for {baht} baht, will you go? | plain

# lifted
ขอบคุณมาก{k} วันนี้เจอคนดีแล้ว | Thank you so much. I've met a good person today. | glad
โอ้โห ใจดีจัง ขึ้นเลยนะ{q} | Oh, how kind. Shall I get in? | glad

# nolift
ไม่เป็นไร{k} เดี๋ยวก็มีคันอื่น | Never mind, another one will come. | plain
ไม่เป็นไร{k} เดินเอาก็ได้ | That's all right. I'll walk. | plain

# arrive
ถึงแล้ว ขอบคุณมาก{k} | Here we are. Thank you so much. | glad
จอดตรงนี้ได้เลย{k} โชคดีนะ | You can stop right here. Good luck to you. | glad
ถึงเร็วเกินคาด ใจ{i}ยังอยู่ที่แยกโน้น | That was fast. My heart's still at the last junction. | laugh

# wayhere
{place}เหรอ{q} ก็อยู่ตรงนี้ไง{k} | {place}? You're standing at it. | laugh
ถึงแล้ว{k} {place}อยู่ตรงหน้านี่เอง | You've arrived. {place} is right in front of you. | glad

# way
{place}เหรอ{q} {turn} | {place}? {turn}. | plain
ไป{place}นะ{q} {turn} | To {place}: {turn}. | plain
อ๋อ {place} {turn} ไม่หลงหรอก | Ah, {place}. {turn}. You can't miss it. | glad

# wayfar
{place}อยู่ไกลนะ{q} {far} ไปทาง{compass} หารถไปดีกว่า | {place} is a long way: {far}, to the {compass}. Better find a ride. | plain
โห {place} ไม่ใช่ใกล้ ๆ นะ{q} {far} ทาง{compass} | Whoa, {place}? That's not close. {far}, to the {compass}. | laugh

# noway
แถวนี้ไม่คุ้นเลย{k} ถามร้านนั้นดูนะ | I don't know this area at all. Try the shop over there. | shy

# rumour
รู้จัก{place}ไหม{q} {far} ทาง{compass} ต้องไปให้ได้นะ | Do you know {place}? {far}, to the {compass}. You really must go. | glad
ถ้าไปทาง{compass}อีก{far} จะเจอ{place} | If you go {far} to the {compass}, you come to {place}. | glad
เขาว่ากันว่า{place}สวยที่สุดแถวนี้ {far} ทาง{compass} | People say {place} is the finest thing round here. {far}, to the {compass}. | plain
หลาน{i}ไป{place}มาเมื่อวาน กลับมาพูดไม่หยุดเลย | My nephew went to {place} yesterday. He hasn't stopped talking about it. | laugh

# call role=market
มะม่วงจ้า มะม่วงหวาน ๆ | Mangoes! Sweet, sweet mangoes! | shout
สามกำยี่สิบ สามกำยี่สิบ | Three bunches for twenty! Three for twenty! | shout
ชิมก่อนได้จ้า ไม่ซื้อไม่ว่า | Have a taste! No hard feelings if you don't buy! | shout
ปลาสด ๆ เพิ่งขึ้นจากเรือจ้า | Fresh fish, just off the boat! | shout

# call role=cook
หมูปิ้งร้อน ๆ จ้า | Grilled pork, nice and hot! | shout
ข้าวเหนียวไก่ย่างจ้า | Grilled chicken and sticky rice! | shout
ผัดไทยได้แล้ว โต๊ะสาม | Pad thai ready! Table three! | shout
เส้นเล็กน้ำตกสอง | Two small noodles, dark broth! | shout

# call role=win
ไปไหน{q} มอเตอร์ไซค์ไหม | Where to? Motorbike? | shout
ว่าง ๆ เชิญ{k} | I'm free, come on! | shout

# call role=tuk
ตุ๊กตุ๊กไหม{q} ถูก ๆ | Tuk-tuk? Good price! | shout
ฮัลโหล ตุ๊กตุ๊ก ไปไหน{q} | Hello! Tuk-tuk! Where to? | shout

# call role=flower
พวงมาลัยไหม{q} ยี่สิบบาท | Garland? Twenty baht! | plain

# call role=lottery
ลอตเตอรี่ไหม{q} เลขสวย ๆ | Lottery? Pretty numbers! | plain

# call role=massage
นวดไหม{q} นวดเท้า | Massage? Foot massage? | plain

# call role=staff
ขึ้นเรือได้แล้ว{k} ชิดในหน่อย{k} | You can board now! Move along inside, please! | shout near=river
ระวังช่องว่างด้วย{k} | Mind the gap, please. | plain near=river

# call role=boat
เรือไหม{q} ไปเกาะไหม | Boat? Going to the islands? | shout near=sea
ข้ามฟากไหม{q} จะออกแล้ว | Across the river? We're leaving now! | shout near=river

# call role=school
รอด้วย | Wait for me! | shout
แข่งกันไหม | Race you! | shout

# call role=football
ยิงเลย | Shoot! | shout
เข้าแล้ว | It's in! | shout

# call role=beach
ลงน้ำกัน | Let's go in! | shout
น้ำมะพร้าวเย็น ๆ ไหม{q} | Cold coconut water? | shout

# call role=farmer
ไปไสมาน้อ | Where've you been, then? | glad in=isan
พักกินข้าวก่อน | Break for lunch! | shout at=11-13

# call role=pickup
ไปไหนกัน{q} ไปด้วยไหม | Where are you off to? Want to come? | shout
เฮ้ สวัสดี{k} | Hey! Hello! | shout

# ask.hello
สวัสดี{k} | Hello.
# ask.chat
เป็นยังไงบ้าง{q} | How are things?
# ask.way
ไป{place}ทางไหน{q} | Which way to {place}?
# ask.show
ช่วยบอกทางหน่อย{k} | Mark it on my map, please.
# ask.buy
เอา{item}หนึ่ง{k} | One {item}, please.
# ask.sell
มีอะไรขายบ้าง{q} | What do you sell?
# ask.no
ไม่เอา ขอบคุณ{k} | No, thank you.
# ask.lift
ไปสิ ขึ้นมาเลย{k} | Sure, get in.
# ask.nolift
ไปไม่ได้ ขอโทษ{k} | I can't, sorry.
# ask.rumour
แถวนี้มีอะไรน่าดู{q} | Anything worth seeing round here?
# ask.bye
ไปก่อนนะ{k} | I'll be off.
`;
