// What people say in the street. A heading names the topic and who says it when; below it one line each: Thai | English | mood.
// {k} is the polite word at the end (khrap or kha), {q} the same in a question, {i} "I", {you} how they address you, {name} their own name.
// Headings: # topic  role=a,b  at=5-10 (hours)  wx=rain,hot  in=isan,north (region)  sex=f  age=old,child  near=sea,river  month=11-2
export default `
# hello
สวัสดี{k} ไปไหนมา{q} | Hello! Where have you been? | glad
สวัสดี{k} มีอะไรให้ช่วยไหม{q} | Hello. Can I help you with anything? | plain
สวัสดี{k} กินข้าวหรือยัง{q} | Hello. Have you eaten yet? | glad
อ้าว สวัสดี{k} | Oh, hello there. | glad
{q} ว่าไง{q} | Yes? What is it? | plain
ยิ้มให้หน่อยสิ{q} เมืองนี้ใจดี | Give us a smile. It's a kind town. | laugh
หลงทางหรือเปล่า{q} ถามได้นะ | Are you lost? Go on, ask. | plain
หน้าคุ้น ๆ นะ{q} เคยเจอกันไหม | You look familiar. Have we met? | shy

# hello at=5-10
อรุณสวัสดิ์{k} ตื่นเช้าจังนะ{q} | Good morning. You're up early. | glad
สวัสดีตอนเช้า{k} กาแฟหรือยัง{q} | Good morning. Had your coffee yet? | glad
เช้านี้อากาศดีนะ{q} รีบเดินก่อนแดดจะแรง | Lovely morning. Walk now, before the sun gets fierce. | glad

# hello at=11-14
เที่ยงแล้ว หิวไหม{q} | It's noon. Hungry? | plain
หาร่ม ๆ เดินนะ{q} แดดเปรี้ยงเลย | Keep to the shade. The sun is merciless. | plain

# hello at=18-23
สวัสดีตอนค่ำ{k} ออกมาหาอะไรกินเหรอ{q} | Good evening. Out looking for something to eat? | glad
ค่ำนี้ลมดีนะ{q} | There's a nice breeze tonight. | glad

# hello at=23-5
ดึกแล้วนะ{q} ยังไม่นอนอีกเหรอ | It's late. Not in bed yet? | plain
กลับบ้านดี ๆ นะ{q} | Get home safely. | plain

# hello wx=rain
โอ๊ย ฝนตกหนักเลย หลบตรงนี้ก่อน{k} | Goodness, what a downpour. Shelter here for a bit. | glad
เปียกหมดแล้วสิ{q} | You're soaked, aren't you? | laugh
เดี๋ยวก็หยุด{k} ฝนไล่ช้าง | It'll stop soon. It's the kind of rain that chases elephants. | plain

# hello wx=hot
ร้อนไหม{q} ดื่มน้ำเยอะ ๆ นะ | Hot enough for you? Drink plenty of water. | plain
ร้อนตับแตกเลยวันนี้ | It's hot enough to burst your liver today. | laugh

# hello in=north
สวัสดีเจ้า มาแอ่วกาเจ้า | Hello! Come to visit, have you? | glad sex=f
สวัสดีครับ มาแอ่วกาครับ | Hello! Come to visit, have you? | glad sex=m
กิ๋นข้าวแล้วก่อเจ้า | Have you eaten yet? | glad sex=f
จะไปไหนกาเจ้า ค่อย ๆ ไปเน้อ | Where are you off to? Take it slowly. | glad sex=f
ยินดีต้อนรับครับ เมืองเหนือบ้านเฮา | Welcome to our north. | glad sex=m

# hello in=isan
สบายดีบ่ กินข้าวแล้วบ่ | How are you? Eaten yet? | glad
มาแต่ไสน้อ | Where have you come from, then? | glad
มา ๆ นั่งก่อนเด้อ กินน้ำก่อน | Come, sit down first. Have some water. | glad
ไปไสมาล่ะ ฮ้อนบ่ | Where have you been? Hot, isn't it? | plain

# hello in=south
หวัดดี{k} กินข้าวแล้วยัง | Hello. Eaten yet? | glad
ไปไหนมาล่ะ{q} แหลงใต้ได้ม่าย | Where've you been? Can you speak southern? | laugh
มาเที่ยวเหอ พักหลายวันม่าย | On holiday? Staying long? | glad

# hello age=child
สวัสดี{k} พี่มาจากไหน{q} | Hello! Where do you come from? | shy
หวัดดี{k} | Hi! | laugh
พี่ ๆ ขอดูรถหน่อยได้ไหม{q} | Hey, can I look at your vehicle? | glad
หนูไม่กลัวพี่หรอก | I'm not scared of you, you know. | laugh

# hello age=old
มา ๆ ลูก นั่งพักก่อน | Come, child, sit and rest a while. | glad
จะไปไหนล่ะลูก เดินดี ๆ นะ | Where are you off to, dear? Mind your step. | plain
เออ สวัสดี ๆ หลานเอ๊ย | Ah, hello, hello, young one. | glad

# chat
อยู่แถวนี้มาตั้งแต่เกิด เห็นทุกอย่างเปลี่ยนไปหมดแล้ว{k} | I've lived here since I was born. I've seen everything change. | plain
ซอยเรานี่ดีอย่าง เดินไปไหนก็มีของกิน{k} | The good thing about our lane: wherever you walk there's food. | glad
เมื่อคืนฟุตบอลดูไหม{q} {i}ไม่ได้นอนเลย | Did you see the football last night? I didn't sleep at all. | laugh
หมาตัวนั้นชื่อถุงทอง ไม่กัด แต่ขี้เกียจ | That dog's called Moneybag. He doesn't bite, he's just lazy. | laugh
ถ้ามีเวลา ลองนั่งเรือดูนะ{q} เห็นเมืองอีกแบบเลย | If you have time, take a boat. You see a different town. | glad
ใจเย็น ๆ เดี๋ยวก็ถึง | Take it easy. You'll get there. | plain
ชีวิตก็แบบนี้แหละ{k} มีงานก็ทำ มีข้าวก็กิน | That's life. When there's work you work, when there's rice you eat. | plain
{i}ชื่อ{name}{k} แล้ว{you}ล่ะ{q} | I'm {name}. And you? | glad
เห็นแมวส้มผ่านมาไหม{q} หายไปตั้งแต่เช้า | Have you seen a ginger cat go by? He's been gone since morning. | plain
รถติดเหมือนเดิมเลยนะ{q} | Traffic's as bad as ever, isn't it? | plain
{i}ว่าจะไปทะเลเสาร์นี้ ถ้าฝนไม่ตกนะ | I'm hoping to go to the sea on Saturday, if it doesn't rain. | glad
เดี๋ยวนี้อะไร ๆ ก็แพง ไข่ยังแพงเลย | Everything's expensive these days. Even eggs. | cross
อย่าลืมยิ้มเวลาถ่ายรูปนะ{q} | Don't forget to smile when you take pictures. | laugh
ที่นี่ใคร ๆ ก็รู้จักกันหมด{k} | Everybody knows everybody here. | glad
ข้าวเหนียวมะม่วงร้านหัวมุมอร่อยที่สุดในโลก ไม่เชื่อลองดู | The mango sticky rice at the corner is the best in the world. Try it if you don't believe me. | glad
วันนี้หวยออกหรือเปล่านะ{q} | Is it lottery day today? | plain
{i}ฝันเห็นงูเมื่อคืน เขาว่าจะเจอเนื้อคู่ | I dreamt of a snake last night. They say I'll meet my match. | shy
แม่{i}บอกว่าอย่าคุยกับคนแปลกหน้า แต่{you}ดูใจดี | My mother says not to talk to strangers, but you look kind. | shy age=child
เคยขับรถเองจากที่นี่ขึ้นเหนือไหม{q} วิวสวยจนลืมเหนื่อย | Ever driven north from here? The views make you forget you're tired. | glad

# chat at=16-19
เลิกงานแล้ว{k} เหลือแต่ฝ่ารถติดกลับบ้าน | Work's done. Now there's only the traffic home to fight. | plain
พระอาทิตย์ตกตรงนี้สวยนะ{q} รอดูสิ | The sunset is lovely from here. Wait and see. | glad
เย็นนี้ว่าจะไปตลาดนัด ไปด้วยกันไหม{q} | I'm thinking of the evening market. Coming along? | glad

# chat at=5-9
ใส่บาตรมาแล้ว{k} สบายใจดี | I've given alms already. It sets the heart at ease. | glad
โจ๊กร้อน ๆ กับปาท่องโก๋ เช้าแบบนี้ดีที่สุด | Hot rice porridge and fried dough. Best thing on a morning like this. | glad

# chat wx=rain
{i}ชอบฝนนะ{k} อย่างน้อยก็ไม่ร้อน | I like the rain. At least it isn't hot. | glad
น้ำจะท่วมไหมเนี่ย รองเท้าใหม่ด้วย | Is it going to flood? And I'm in new shoes. | cross
ร่มอยู่ไหนนะ อยู่ที่บ้าน ทุกทีเลย | Where's my umbrella? At home. Every single time. | laugh

# chat wx=hot
แดดขนาดนี้ตากผ้าห้านาทีแห้ง | In this sun the washing dries in five minutes. | laugh
น้ำแข็งใสสักถ้วยไหม{q} ช่วยชีวิตได้ | How about shaved ice? It saves lives. | glad
{i}จะเข้าห้างไปตากแอร์{k} ไม่ได้ซื้ออะไรหรอก | I'm going to the mall for the air conditioning. I won't buy a thing. | laugh

# chat month=11-2
อากาศเย็นแล้วนะ{q} เอาเสื้อกันหนาวมาอวดได้แล้ว | It's cool at last. Time to show off a sweater. | glad
หน้าหนาวแบบนี้ขึ้นดอยเห็นทะเลหมอก | In the cool season you see a sea of mist from the mountains. | glad

# chat month=3-5
เดือนเมษาร้อนที่สุด รอสงกรานต์อย่างเดียวเลย | April's the hottest. All I'm waiting for is Songkran. | plain
ระวังโดนสาดน้ำนะ{q} | Watch out, somebody may throw water at you. | laugh

# chat month=6-10
หน้าฝนแบบนี้ทุเรียนกับมังคุดกำลังดี | In the rains the durian and mangosteen are at their best. | glad
พกร่มไว้ดีกว่านะ{q} ฟ้าครึ้ม ๆ | Better carry an umbrella. The sky's looking dark. | plain

# chat in=north
ข้าวซอยเมืองเหนือลำแต๊ ๆ เน้อ ต้องลอง | Northern khao soi is truly delicious. You have to try it. | glad
ขึ้นดอยขับหื้อดีเน้อ โค้งนัก | Drive carefully up the mountain. Lots of bends. | plain
หมอกลงตอนเช้า งามขนาด | When the mist comes down in the morning it's so beautiful. | glad
อู้กำเมืองได้ก่อ | Can you speak the northern way? | laugh
เฮาอยู่บ้านไม้หลังนี้มาตั้งแต่ป้ออุ๊ยแม่อุ๊ย | We've been in this wooden house since my grandparents' time. | plain

# chat in=isan
แซ่บหลายเด้อ ส้มตำบ้านเฮา | Our papaya salad here, so tasty and hot. | glad
ปีนี้ฝนดี ข้าวงาม | Good rains this year. The rice is beautiful. | glad
ลูกชายไปเฮ็ดงานกรุงเทพฯ สงกรานต์จั่งสิกลับ | My son works in Bangkok. He won't be back before Songkran. | plain
ฟังหมอลำบ่ คืนนี้มีอยู่วัด | Do you like mor lam? There's some at the temple tonight. | glad
ค่อยไปค่อยมาเด้อ | Go gently, come gently. | glad

# chat in=south
แกงส้มบ้านเรา เผ็ดแต่หรอยจังฮู้ | Our sour curry's hot, but so good. | glad
หน้ามรสุมเรือไม่ออก{k} นอนอยู่บ้าน | In the monsoon the boats stay in. We sleep at home. | plain
น้ำใส ๆ แบบนี้ไม่ต้องไปไหนไกล | With water this clear, why go anywhere else? | glad
ยางราคาตกอีกแล้ว บายดีก็พอ | Rubber's down again. As long as we're well. | plain

# chat near=sea
เมื่อเช้าเห็นเต่าทะเลด้วย{k} | I saw a sea turtle this morning. | glad
น้ำลงตอนบ่าย เดินไปเกาะเล็กนั่นได้เลย | At low tide in the afternoon you can walk to that little island. | glad
อย่าลงเล่นน้ำตรงที่ปักธงแดงนะ{q} | Don't swim where the red flag is. | plain

# chat near=river
เรือด่วนเที่ยวหน้ามาอีกสิบนาที{k} | The next express boat's in ten minutes. | plain
นั่งริมน้ำตอนเย็น ๆ ลมเย็นกว่าแอร์อีก | By the water in the evening the breeze beats any air conditioner. | glad
แต่ก่อนแถวนี้ใช้แต่เรือ ไม่มีถนนหรอก | In the old days it was all boats here. There were no roads. | plain age=old

# wai
สวัสดี{k} | Hello. | glad
สวัสดี{k} ไหว้พระเถอะ{k} | Hello, and bless you. | glad age=old
โอ้โห ไหว้สวยเชียว | My, what a graceful wai. | glad
ไหว้เก่งจังเลย{k} | You do that very well. | glad
จ้ะ ๆ ขอให้เจริญ ๆ นะลูก | Yes, yes. May you prosper, my dear. | glad age=old

# wave
หวัดดี{k} | Hi there! | glad
เฮ้ | Hey! | laugh
ไปไหนกัน{q} | Where are you off to? | glad
บ๊ายบาย | Bye-bye! | laugh age=child

# bye
โชคดีนะ{q} | Good luck. | glad
ไปดีมาดีนะ{q} | Go well, come back well. | glad
แล้วเจอกัน{k} | See you around. | glad
ขับรถดี ๆ นะ{q} | Drive safely. | plain
เดินทางปลอดภัยนะ{q} | Have a safe journey. | glad

# bye in=north
ไปดีมาดีเน้อเจ้า | Go well, come back well. | glad sex=f
โชคดีเน้อครับ | Good luck to you. | glad sex=m

# bye in=isan
โชคดีเด้อ ไปดีมาดี | Good luck. Go well, come back well. | glad
มื้อหน้ามาอีกเด้อ | Come again another day. | glad

# bye in=south
โชคดีเหอ แล้วเจอกัน | Good luck, see you. | glad

# bump
โอ๊ย ระวังหน่อยสิ{q} | Ow! Careful! | cross
อุ๊ย ขอโทษ{k} | Oh! Sorry. | shy
ไม่เป็นไร{k} | Never mind. | plain
เดินดูทางหน่อยสิ{q} | Look where you're going. | cross
ตกใจหมดเลย | You gave me a fright. | shy

# shock
โอ๊ย เป็นอะไรไหม{q} | Oh no! Are you all right? | shout
คุณพระช่วย | Heavens above! | shout
เฮ้ย ขับรถยังไงเนี่ย | Hey! What sort of driving is that? | shout
ระวัง! | Look out! | shout
ลุกไหวไหม{q} | Can you get up? | shout

# knocked
ไม่เป็นไร ๆ ยังอยู่ครบ | I'm fine, I'm fine. All in one piece. | plain
โอ๊ย ก้นฉัน | Ow, my backside. | cross
ขับดี ๆ หน่อยสิ{q} | Do drive properly! | cross
เสื้อเพิ่งซักนะเนี่ย | I'd only just washed this shirt. | cross
ถนนอยู่ทางโน้น{k} | The road is over there. | cross
โอ๊ย กางเกงตัวใหม่ | Ow! These trousers were new! | cross
ไม่เป็นไร ไม่เป็นไร แค่ฝุ่น | I'm fine, I'm fine. Only dust. | laugh
เบรกมีไว้ทำอะไร | What do you think brakes are for? | shout
เห็นดาวกลางวันแสก ๆ | I can see stars, in broad daylight. | laugh
ตาอยู่ไหน | Where do you keep your eyes? | shout
ตีลังกาสวยไหม | How was my somersault? | laugh
ฉันมาก่อนนะ | I was here first! | cross
วันนี้ดวงไม่ดีเลย | This is not my lucky day. | cross
ก็บอกแล้วว่าวันนี้ควรอยู่บ้าน | I should have stayed at home today. | cross
ทีหลังบีบแตรก่อน | Next time, use the horn first. | cross
คะแนนเต็มสิบให้เท่าไหร่ | Out of ten, what do I get for that? | laugh
เดี๋ยวฟ้องแม่ | I'm telling your mother! | cross

# miss
เฮ้ย ขับดี ๆ หน่อย | Oi! Watch how you drive! | shout
โอ๊ย เกือบไปแล้ว | Whoa, that was close! | shout
จะรีบไปไหน | What's the hurry? | shout
นี่ทางเท้านะ ไม่ใช่สนามแข่ง | This is a pavement, not a race track! | shout
คุณพระช่วย | Heavens above! | shout age=old
ใบขับขี่ได้มายังไงเนี่ย | How did you ever get a licence? | shout
หัวใจจะวาย | You nearly gave me a heart attack! | shout
แม่ช่วย | Mummy! | shout age=child

# horn
ได้ยินแล้ว{k} ไม่ต้องบีบก็ได้ | I heard you. No need to honk. | cross
บีบทำไม | What are you honking for? | cross
ไป ๆ เชิญเลย | Go on, go on, after you. | plain
ใจเย็นสิ{q} | Easy now. | plain

# laugh
ฮ่า ๆ เจ็บไหม{q} | Ha ha! Are you hurt? | laugh
โอ๊ะ ล้มท่าสวยเลย | Oh! That was a stylish fall. | laugh
ลุกไหวไหม{q} | Can you get up? | laugh
พื้นไม่เป็นไรใช่ไหม | The ground's all right, is it? | laugh

# splash
น้ำเย็นไหม{q} | Is the water cold? | laugh
ว่ายน้ำเป็นใช่ไหม{q} | You can swim, can't you? | shout
ชุดนั้นแห้งยากนะ{q} | That outfit will take ages to dry. | laugh

# stare
มองอะไร{q} | What are you looking at? | shy
มีอะไรติดหน้า{i}หรือเปล่า{q} | Is there something on my face? | shy
ถ่ายรูปได้นะ แต่ขอหล่อ ๆ | You can take a picture, but make me look good. | laugh sex=m
อย่ามองนานสิ{q} เขินนะ | Don't stare so long. I'm getting shy. | shy sex=f

# gather
เพราะจังเลย | That's lovely! | glad
เอาอีก ๆ | More, more! | shout
เล่นเพลงลูกทุ่งได้ไหม{q} | Can you play a country song? | glad
ปรบมือหน่อย | Give them a hand! | shout
ใครเล่นน่ะ เก่งจัง | Who's that playing? So good. | glad

# takeaphoto
หนึ่ง สอง สาม ยิ้ม | One, two, three, smile! | glad
เอียงหน้านิดนึง | Tilt your head a little. | glad
ถ่ายให้หน่อยได้ไหม{q} | Could you take one of us? | glad

# phone
ถึงไหนแล้ว รออยู่ปากซอยนะ | Where are you? I'm waiting at the mouth of the lane. | plain
ไม่ได้ลืมจริง ๆ แค่รถติด | I really didn't forget. It's just the traffic. | shy
แม่ หนูกินข้าวแล้ว กินแล้วจริง ๆ | Mum, I've eaten. I really have. | plain
อือ อือ อือ เดี๋ยวโทรกลับนะ | Mm. Mm. Mm. I'll call you back. | plain
โอนแล้ว ๆ ดูสลิปสิ | I've sent it, I've sent it. Look at the slip. | cross
คิดถึงเหมือนกัน | I miss you too. | shy
หมาหายเจอแล้วนะ นอนอยู่ใต้เตียง | We found the dog. He was asleep under the bed. | laugh
ประชุมบ่ายสองใช่ไหม โอเค ๆ | The meeting's at two, right? OK, OK. | plain
`;
