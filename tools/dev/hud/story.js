const who={noi:{th:'ป้าน้อย',en:'Auntie Noi'},me:{th:'เรา',en:'You'}};
const ui={mission:{id:'x',name:['ก๋วยเตี๋ยวเที่ยงคืน','Midnight noodles']},goal:['ขับไปที่ท่าเรือก่อนน้ำขึ้น','Drive to the pier before the tide'],more:['อย่าให้น้ำซุปหก','Keep the soup in the pot'],marks:[{E:-2180,N:-440,h:0,r:4,kind:'go',name:['ท่าเรือ','The pier']}],route:{E:-4000,N:200},clock:{left:74,of:120},meters:[{id:'soup',th:'น้ำซุป',en:'Soup',v:.62}],line:null,ask:null,beat:null,title:null,again:null,card:null,wide:false};
T.hud.hud.story={ui,who:(i)=>who[i],say(){},choose(){},pass(){},done(){}};
window.U=ui;
