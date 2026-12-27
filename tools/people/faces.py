# four first heads: python3 faces.py  -> man.json man2.json woman.json woman2.json beside it
import json,subprocess,sys
u='expression/units/asian/'
smile={u+'eyebrows-left-inner-up':.35,u+'eyebrows-right-inner-up':.35,u+'mouth-corner-puller':.42}
M={'macrodetails/asian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':1}
F={'macrodetails/asian-female-young':1,'macrodetails/universal-female-young-averagemuscle-averageweight':1}
eye=lambda w:{'both:eyes/*-eye-scale-incr':w}
H=(sys.argv[1:]+['short02','short04','long01','ponytail01'])[:4] if len(sys.argv)>4 else ['short02','short04','long01','ponytail01']
A={'man':(M|smile|eye(.3)|{'head/head-oval':.4,'mouth/mouth-scale-vert-decr':.2},H[0],'eyebrow012','eyelashes01'),
 'man2':(M|smile|eye(.15)|{'macrodetails/asian-male-old':.12,'head/head-square':.35,'nose/nose-width2-incr':.3},H[1],'eyebrow008','eyelashes01'),
 'woman':(F|smile|eye(.25)|{'head/head-oval':.5},H[2],'eyebrow008','eyelashes01'),
 'woman2':(F|smile|eye(.2)|{'head/head-round':.5,'nose/nose-width2-incr':.3,'head/head-fat-incr':.2},H[3],'eyebrow001','eyelashes01')}
P=[subprocess.Popen([sys.executable,'wear.py',n+'.json',json.dumps(w),'hair/'+h,'eyebrows/'+b,'eyelashes/'+l,'eyes/high-poly','teeth/teeth_base'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT) for n,(w,h,b,l) in A.items()]
for p in P: print(p.communicate()[0].decode().strip().splitlines()[-1])
