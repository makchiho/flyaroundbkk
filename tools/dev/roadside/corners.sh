# corners.sh OUT hour [--phone --w 390 --h 780]: README.md here
D=$(cd "$(dirname "$0")" && pwd); O=$1; H=$2; shift 2
J=$(cat $D/count.js)
A="js=self.CO(); shot; js=return JSON.stringify([self.CO().slice(0,75).map(a=>[a[0],a[1][0],Math.round(a[1][1])]),(self.PI.costs?.()||[]).slice(0,28),self.PI.stats,Object.entries((await import(new URL('js/mod/signs.js',document.baseURI).href)).tally()).map(a=>[a[0],...a[1]]).sort((a,b)=>b[2]-a[2]).slice(0,24)]);"
R="js=await new Promise(r=>setTimeout(r,3000)); 3; js=await new Promise(r=>setTimeout(r,3000)); 4; js=await new Promise(r=>setTimeout(r,2000)); 3"
Q="14; js=$J; js=walk.put(-1732.6,563.4,2.8); 6; js=walk.put(-1876.207114,568.234372,-1.793837); yaw=-95.786846 pitch=-7 1; $R; $A; js=walk.put(-1732.640640,563.453397,2.780971); yaw=166.349628 pitch=-7 1; $R; $A; js=walk.put(-1934.666698,423.212284,1.865382); yaw=113.886401 pitch=-7 1; $R; $A"
timeout 290 node ~/thai/tools/play.js ${W:-roadside} $O.png --en 0,0,0 --hour $H --count "$@" "$Q" > $O.txt 2>&1
grep "shot\|FAIL\|rror" $O.txt | grep -o '"calls.*\|FAIL.*\|.*rror.*'
