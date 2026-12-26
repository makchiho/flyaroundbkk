"""Sights everybody knows. The open map says nothing about how famous a place is, so their importance (0 to 9) is written down here by hand.
Where they stand comes from the map: the entry of that name nearest to the rough place given, see place(). Without one it is left out:
places from memory may be kilometres off."""

import re

import numpy as np

# kind, English, Thai, what its name holds in either language, longitude and latitude to about a kilometre, importance
FAMOUS = [
    # Bangkok and around
    ("wat", "Wat Pho", "วัดโพธิ์", r"วัดพระเชตุพน|วัดโพธิ์|^wat pho$", 100.493, 13.7465, 8),
    ("wat", "Wat Arun", "วัดอรุณ", r"วัดอรุณ|^wat arun", 100.489, 13.7437, 8),
    ("wat", "Wat Saket and the Golden Mount", "วัดสระเกศ (ภูเขาทอง)", r"วัดสระเกศ|ภูเขาทอง|golden mount|wat saket", 100.507, 13.754, 7),
    ("wat", "Wat Suthat", "วัดสุทัศน์", r"วัดสุทัศน์|wat suthat", 100.501, 13.751, 7),
    ("wat", "Wat Traimit", "วัดไตรมิตร", r"วัดไตรมิตร|wat traimit", 100.5137, 13.7377, 7),
    ("wat", "Wat Benchamabophit", "วัดเบญจมบพิตร", r"วัดเบญจม|benchamabophit", 100.514, 13.7665, 7),
    ("wat", "Wat Paknam", "วัดปากน้ำ ภาษีเจริญ", r"วัดปากน้ำ|wat pak ?nam", 100.4707, 13.7217, 6),
    ("market", "Chatuchak Market", "ตลาดนัดจตุจักร", r"จตุจักร|chatuchak", 100.5505, 13.7995, 7),
    ("market", "Damnoen Saduak Floating Market", "ตลาดน้ำดำเนินสะดวก", r"ดำเนินสะดวก|damnoen saduak", 99.959, 13.5196, 7),
    ("market", "Mae Klong Railway Market", "ตลาดร่มหุบ", r"ร่มหุบ|mae ?klong rail|maeklong rail", 100.0, 13.4075, 7),
    ("wat", "Phra Pathom Chedi", "พระปฐมเจดีย์", r"ปฐมเจดีย์|pathom ?chedi", 100.0601, 13.8197, 8),
    ("museum", "Ancient City", "เมืองโบราณ", r"^เมืองโบราณ|ancient (city|siam)|muang boran", 100.623, 13.5395, 7),
    # Ayutthaya, Lopburi, the middle
    ("wat", "Wat Mahathat, Ayutthaya", "วัดมหาธาตุ", r"วัดมหาธาตุ|wat (phra )?mahathat", 100.5676, 14.357, 8),
    ("wat", "Wat Phra Si Sanphet", "วัดพระศรีสรรเพชญ์", r"ศรีสรรเพชญ|si sanphet", 100.5583, 14.3558, 7),
    ("wat", "Wat Ratchaburana", "วัดราชบูรณะ", r"วัดราชบูรณะ|ratchaburana", 100.5674, 14.3589, 6),
    ("wat", "Wat Chaiwatthanaram", "วัดไชยวัฒนาราม", r"ไชยวัฒนาราม|chai ?wattanaram|chai ?watthanaram", 100.5417, 14.343, 8),
    ("wat", "Wat Yai Chai Mongkhon", "วัดใหญ่ชัยมงคล", r"วัดใหญ่ชัยมงคล|yai chai|yai chaya", 100.5925, 14.3456, 7),
    ("wat", "Wat Phanan Choeng", "วัดพนัญเชิง", r"วัดพนัญเชิง|วัดพนังเชิง|phanan ?choeng", 100.579, 14.3444, 6),
    ("wat", "Wat Phra Phutthabat", "วัดพระพุทธบาท", r"วัดพระพุทธบาท|phra phutthabat|phra buddhabat", 100.7905, 14.7187, 6),
    ("historic", "Phra Prang Sam Yot", "พระปรางค์สามยอด", r"ปรางค์สามยอด|prang sam yot", 100.614, 14.803, 7),
    ("wat", "Wat Muang", "วัดม่วง", r"^วัดม่วง$|^wat muang", 100.3775, 14.6105, 6),
    ("dam", "Pa Sak Jolasid Dam", "เขื่อนป่าสักชลสิทธิ์", r"ป่าสักชล|pa ?sak (jolasid|cholasit)", 101.07, 14.85, 6),
    # west
    ("historic", "Bridge over the River Kwai", "สะพานข้ามแม่น้ำแคว", r"สะพานข้ามแม่น้ำแคว|ข้ามแม่น้ำแคว|bridge.*kwai|kwai.*bridge|^saphan khwae yai", 99.503, 14.041, 8),
    ("waterfall", "Erawan Falls", "น้ำตกเอราวัณ", r"น้ำตกเอราวัณ|erawan (water)?falls|hlai k", 99.144, 14.368, 8),
    ("museum", "Hellfire Pass", "ช่องเขาขาด", r"ช่องเขาขาด|hellfire", 98.954, 14.353, 7),
    ("waterfall", "Sai Yok Noi Falls", "น้ำตกไทรโยคน้อย", r"ไทรโยคน้อย|sai yok noi", 99.0595, 14.2405, 5),
    ("historic", "Mon Bridge, Sangkhla Buri", "สะพานมอญ", r"สะพานมอญ|อุตตมานุสรณ์|\bmon bridge", 98.449, 15.147, 6),
    ("waterfall", "Thi Lo Su Falls", "น้ำตกทีลอซู", r"ทีลอซู|ti ?lo ?su|thi ?lo ?su|thee ?lor ?su", 98.753, 15.929, 8),
    # Sukhothai and around
    ("historic", "Wat Mahathat, Sukhothai", "วัดมหาธาตุ สุโขทัย", r"วัดมหาธาตุ|wat (phra )?mahathat", 99.7034, 17.017, 8),
    ("wat", "Wat Si Chum", "วัดศรีชุม", r"วัดศรีชุม|si chum", 99.693, 17.0268, 7),
    ("historic", "Si Satchanalai Historical Park", "อุทยานประวัติศาสตร์ศรีสัชนาลัย", r"ศรีสัชนาลัย|si satchanalai", 99.789, 17.431, 7),
    ("historic", "Kamphaeng Phet Historical Park", "อุทยานประวัติศาสตร์กำแพงเพชร", r"ประวัติศาสตร์กำแพงเพชร|kamphaeng phet hist", 99.516, 16.488, 6),
    ("wat", "Wat Phra Si Rattana Mahathat, Phitsanulok", "วัดใหญ่ พิษณุโลก", r"ศรีรัตนมหาธาตุ|sri? rattana ?mahathat", 100.262, 16.8235, 7),
    ("wat", "Wat Pha Sorn Kaew", "วัดผาซ่อนแก้ว", r"ซ่อนแก้ว|pha s[ao]r?n kaew|phasorn", 101.0509, 16.7903, 7),
    # north
    ("wat", "Wat Phra That Doi Suthep", "วัดพระธาตุดอยสุเทพ", r"พระธาตุดอยสุเทพ|that doi suthep", 98.9216, 18.805, 8),
    ("wat", "Wat Phra Singh", "วัดพระสิงห์", r"วัดพระสิงห์|phra sing", 98.9817, 18.7885, 8),
    ("wat", "Wat Chedi Luang", "วัดเจดีย์หลวง", r"วัดเจดีย์หลวง|chedi luang", 98.9866, 18.7869, 8),
    ("wat", "Wat Suan Dok", "วัดสวนดอก", r"วัดสวนดอก|suan ?dok", 98.9675, 18.788, 6),
    ("wat", "Wat Umong", "วัดอุโมงค์", r"วัดอุโมงค์|wat u ?mong", 98.951, 18.783, 6),
    ("historic", "Tha Phae Gate", "ประตูท่าแพ", r"ประตูท่าแพ|tha ?pae gate|tha phae gate", 98.9935, 18.7877, 7),
    ("peak", "Doi Inthanon", "ดอยอินทนนท์", r"ดอยอินทนนท์|doi inthanon", 98.4867, 18.5885, 8),
    ("peak", "Doi Luang Chiang Dao", "ดอยหลวงเชียงดาว", r"เชียงดาว|chiang dao", 98.889, 19.394, 7),
    ("wat", "Wat Rong Khun, the White Temple", "วัดร่องขุ่น", r"วัดร่องขุ่น|rong khun|white temple", 99.7632, 19.8242, 8),
    ("wat", "Wat Rong Suea Ten, the Blue Temple", "วัดร่องเสือเต้น", r"ร่องเสือเต้น|rong s[ue]+a? ten|blue temple", 99.8265, 19.9233, 7),
    ("museum", "Baan Dam, the Black House", "บ้านดำ", r"บ้านดำ|baan? dam|black house", 99.861, 19.992, 6),
    ("view", "Golden Triangle", "สามเหลี่ยมทองคำ", r"สามเหลี่ยมทองคำ|golden triangle", 100.0835, 20.3525, 8),
    ("view", "Phu Chi Fa", "ภูชี้ฟ้า", r"ภูชี้ฟ้า|phu ?chi ?fa", 100.4535, 19.851, 7),
    ("wat", "Wat Phra That Doi Tung", "วัดพระธาตุดอยตุง", r"ธาตุดอยตุง|that doi tung", 99.834, 20.326, 6),
    ("wat", "Wat Phra That Lampang Luang", "วัดพระธาตุลำปางหลวง", r"ธาตุลำปางหลวง|lampang luang", 99.3895, 18.2175, 7),
    ("wat", "Wat Phra That Hariphunchai", "วัดพระธาตุหริภุญชัย", r"หริภุญชัย|haripunch?ai|hariphun", 99.0085, 18.577, 7),
    ("wat", "Wat Phumin", "วัดภูมินทร์", r"วัดภูมินทร์|phumin", 100.7715, 18.775, 7),
    ("wat", "Wat Phra That Chae Haeng", "วัดพระธาตุแช่แห้ง", r"แช่แห้ง|chae ha?eng", 100.7915, 18.7585, 6),
    ("wat", "Wat Phra That Doi Kong Mu", "วัดพระธาตุดอยกองมู", r"ดอยกองมู|kong ?mu", 97.961, 19.3, 6),
    ("cave", "Tham Lot", "ถ้ำน้ำลอด", r"ถ้ำน้ำลอด|ถ้ำลอด|tham ?(nam ?)?lot|lod cave", 98.279, 19.567, 6),
    ("view", "Pai Canyon", "กองแลน ปายแคนยอน", r"กองแลน|ปายแคน|pai canyon", 98.4525, 19.305, 6),
    ("lake", "Pang Oung", "ปางอุ๋ง", r"ปางอุ๋ง|pang ?[ou]ng", 97.9055, 19.4985, 6),
    # north-east
    ("historic", "Phimai Historical Park", "ปราสาทหินพิมาย", r"หินพิมาย|ประวัติศาสตร์พิมาย|phimai hist|prasat.*phimai", 102.494, 15.221, 8),
    ("historic", "Phanom Rung", "ปราสาทพนมรุ้ง", r"พนมรุ้ง|phanom ?rung", 102.9402, 14.532, 8),
    ("historic", "Prasat Mueang Tam", "ปราสาทเมืองต่ำ", r"เมืองต่ำ|m[ue]+a?ng tam", 102.9825, 14.4965, 6),
    ("historic", "Pha Taem", "ผาแต้ม", r"ผาแต้ม|pha ?taem", 105.508, 15.399, 7),
    ("view", "Sam Phan Bok", "สามพันโบก", r"สามพันโบก|sam ?phan ?bok", 105.4, 15.796, 7),
    ("wat", "Wat Phra That Phanom", "วัดพระธาตุพนม", r"วัดพระธาตุพนม|that phanom", 104.724, 16.9427, 8),
    ("wat", "Wat Phu Thok", "วัดภูทอก", r"ภูทอก|เจติยาคีรีวิหาร|phu ?thok|phu ?tok", 103.8915, 18.1325, 7),
    ("view", "Hin Sam Wan, the Three Whales", "หินสามวาฬ", r"หินสามวาฬ|sam wan|three whale", 103.808, 18.27, 7),
    ("wat", "Phra Maha Chedi Chai Mongkhon", "พระมหาเจดีย์ชัยมงคล", r"เจดีย์ชัยมงคล|ผาน้ำย้อย|chedi chai ?mongk", 104.32, 16.335, 6),
    ("museum", "Sala Kaeo Ku", "ศาลาแก้วกู่", r"แก้วกู่|วัดแขก|kaew? ?ku|kaeo ?ku", 102.782, 17.888, 7),
    ("historic", "Ban Chiang", "บ้านเชียง", r"พิพิธภัณ.*บ้านเชียง|ban chiang (nat|mus|arch)", 103.238, 17.408, 7),
    ("historic", "Phu Phra Bat", "ภูพระบาท", r"ภูพระบาท|phu ?phra ?bat", 102.357, 17.731, 6),
    ("peak", "Phu Kradueng", "ภูกระดึง", r"ภูกระดึง|phu kradu?eng", 101.8, 16.885, 7),
    ("view", "Phu Thap Boek", "ภูทับเบิก", r"ภูทับเบิก|thap b(oe|er)k", 101.105, 16.905, 7),
    ("wat", "Wat Pa Maha Chedi Kaew, the bottle temple", "วัดล้านขวด", r"ล้านขวด|ป่ามหาเจดีย์แก้ว|maha chedi k|million bottle", 104.4185, 14.617, 6),
    ("wat", "Wat Phu Prao, the glowing temple", "วัดเรืองแสง", r"ภูพร้าว|เรืองแสง|phu prao|phu phrao", 105.4715, 15.139, 6),
    # east
    ("zoo", "Sanctuary of Truth", "ปราสาทสัจธรรม", r"สัจธรรม|sanctuary of truth", 100.889, 12.9728, 8),
    ("beach", "Pattaya Beach", "หาดพัทยา", r"^หาดพัทยา$|^pattaya beach", 100.88, 12.936, 7),
    ("garden", "Nong Nooch Garden", "สวนนงนุช", r"นงนุช|nong ?nooch", 100.935, 12.765, 7),
    ("zoo", "Khao Kheow Open Zoo", "สวนสัตว์เปิดเขาเขียว", r"สวนสัตว์เปิดเขาเขียว|kh?ao kh?[ei]+ow? (open )?zoo", 101.056, 13.215, 6),
    ("church", "Chanthaburi Cathedral", "อาสนวิหารพระนางมารีอาปฏิสนธินิรมล", r"ปฏิสนธินิรมล|immaculate conception", 102.118, 12.6085, 6),
    ("waterfall", "Haew Narok Falls", "น้ำตกเหวนรก", r"เหวนรก|haew? ?narok|heo narok", 101.388, 14.294, 7),
    ("waterfall", "Haew Suwat Falls", "น้ำตกเหวสุวัต", r"เหวสุวัต|haew? ?suwat|heo suwat", 101.416, 14.436, 6),
    # south
    ("beach", "Patong Beach", "หาดป่าตอง", r"หาดป่าตอง|^patong beach", 98.296, 7.894, 8),
    ("beach", "Karon Beach", "หาดกะรน", r"หาดกะรน|^karon beach", 98.294, 7.84, 7),
    ("beach", "Kata Beach", "หาดกะตะ", r"หาดกะตะ|^kata beach", 98.297, 7.82, 7),
    ("view", "Promthep Cape", "แหลมพรหมเทพ", r"พรหมเทพ|ph?romthep", 98.3045, 7.7585, 8),
    ("wat", "The Big Buddha of Phuket", "พระใหญ่ภูเก็ต", r"มิ่งมงคล|พระใหญ่|big buddha", 98.3128, 7.8276, 8),
    ("wat", "Wat Chalong", "วัดฉลอง", r"วัดฉลอง|วัดไชยธาราราม|wat chalong", 98.3368, 7.8468, 7),
    ("island", "James Bond Island", "เขาตะปู", r"ตะปู|เขาพิงกัน|james bond|kh?ao (ta ?pu|phing kan)", 98.5005, 8.2745, 8),
    ("beach", "Maya Bay", "อ่าวมาหยา", r"มาหยา|maya ?bay|ao maya", 98.7655, 7.678, 8),
    ("beach", "Railay Beach", "หาดไร่เลย์", r"ไร่เลย์|rai ?l[ae]y", 98.838, 8.012, 8),
    ("beach", "Phra Nang Beach", "หาดถ้ำพระนาง", r"ถ้ำพระนาง|phra ?nang", 98.8385, 8.005, 7),
    ("wat", "Wat Tham Suea, the Tiger Cave Temple", "วัดถ้ำเสือ", r"วัดถ้ำเสือ|tiger cave|tham s[ue]+a", 98.9246, 8.1244, 7),
    ("cave", "Emerald Cave, Ko Muk", "ถ้ำมรกต", r"ถ้ำมรกต|emerald cave|morakot", 99.288, 7.37, 6),
    ("wat", "Wat Phra Mahathat Woramahawihan", "วัดพระมหาธาตุวรมหาวิหาร", r"พระมหาธาตุ|phra ?mahathat", 99.966, 8.4113, 8),
    ("wat", "Wat Phra Borommathat Chaiya", "วัดพระบรมธาตุไชยา", r"บรมธาตุไชยา|boro?mm?athat chaiya", 99.184, 9.385, 6),
    ("wat", "Wat Phra Yai, the Big Buddha of Samui", "วัดพระใหญ่ เกาะสมุย", r"วัดพระใหญ่|big buddha|phra yai", 100.0605, 9.571, 7),
    ("beach", "Chaweng Beach", "หาดเฉวง", r"เฉวง|chaweng", 100.063, 9.53, 7),
    ("beach", "Haad Rin", "หาดริ้น", r"หาดริ้น|ha+[dt] rin", 100.068, 9.675, 6),
    ("dam", "Ratchaprapha Dam, Cheow Lan Lake", "เขื่อนรัชชประภา", r"รัชชประภา|เชี่ยวหลาน|ratchaprapha|cheow lan|chiao lan", 98.806, 8.973, 7),
    ("beach", "Samila Beach", "หาดสมิหลา", r"สมิหลา|samila", 100.594, 7.212, 6),
]  # fmt: skip

LIKE = {"wat", "historic", "view", "museum", "waterfall", "beach", "cave", "dam", "park", "zoo", "garden", "station", "market", "shrine", "peak", "island", "lake", "spring", "church"}


def place(source, rows, metres):
    """Looks the famous ones up in `source`, everything the map has, [kind, English, Thai, x, y, size, rank] each. -> them at their places, `rows`
    without the same places again, and the names the map lacks."""
    at = lambda L: np.array([[r[3], r[4]] for r in L])
    xy, seen = at(source), at(rows)
    gone, out, lost = set(), [], []
    for kind, en, th, text, lon, lat, rank in FAMOUS:
        p = metres(np.array([[lon, lat]]))[0]
        far = np.hypot(*(xy - p).T)
        name = re.compile(text, re.I)
        called = lambda r: r[0] in LIKE and (name.search(r[1] or "") or name.search(r[2] or ""))
        same = [i for i in np.nonzero(far < 4000)[0] if called(source[i])]
        if not same:
            lost.append(en)
            continue
        # of its own kind first, then the nearest
        x, y = source[min(same, key=lambda i: far[i] + 1500 * (source[i][0] != kind))][3:5]
        gone.update(i for i in np.nonzero(np.hypot(*(seen - [x, y]).T) < 700)[0] if called(rows[i]))
        out.append([kind, en, th, x, y, 0, rank])
    return out, [r for i, r in enumerate(rows) if i not in gone], lost
