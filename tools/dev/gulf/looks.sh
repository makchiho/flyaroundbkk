#!/bin/bash
# Pictures with real materials and light of the places round the Gulf: tools/dev/gulf/looks.sh PLACE [out.png]
# PLACE: maeklong floating-market pattaya sanctuary hua-hin. The views are those by which each place should be judged: day, golden hour, night, inside.
S=${THAI:-$HOME/thai}
p=${1:?which place?}
out=${2:-$S/shots/gulf-$p.png}
cost='console.log(JSON.stringify(stats()).slice(0,300));'
more=
case $p in
  maeklong) # trainAt: for this page only, seconds in the round of a train: 80 = none near, awnings open; 121 = it passes
    V=("globalThis.trainAt=80; await hour(10); await eye(-14,1.65,0,10,1.3,0); $cost"
      'await eye(-40.5,1.6,0.3,-42.5,0.7,-2.2)'
      'globalThis.trainAt=121; await eye(46,2.2,0.6,10,1.6,-0.2)'
      'globalThis.trainAt=80; await hour(17.6); await look(0,2,0,95,25,28)'
      'await eye(11,1.7,16,11,1.3,40)'
      'await hour(19.6); await eye(30,1.7,0,0,1.4,0)'
      'await eye(-70,3,3,-110,2,-4)') ;;
  floating-market) # needs the land: the canals lie below the ground
    more='&land=1'
    V=("await hour(8.5); await eye(-0.5,4.6,-17.6,-0.8,0,-50,60); $cost"
      'await eye(-7.4,1.8,-34,-3.2,-0.4,-43,62)'
      'await eye(-2.5,0.6,-50,3.8,0.2,-44,60)'
      'await hour(17.5); await eye(-3,1.2,22,9,0.6,42,60)'
      'await look(0,0,20,130,30,30,50)'
      'await hour(19); await eye(-7.4,1.8,60,-6,1.2,40,62)') ;;
  pattaya)
    V=("await hour(17.4); await eye(676,6,-228,600,4,-172,62); $cost"
      'await eye(-40,20,-60,-80,2,-200,62)'
      'await eye(760,3.4,-316,800,1.5,-372,66)'
      'await hour(20); await eye(420,4.1,-55,300,5,0,62)'
      'await eye(676,5,-228,600,5,-172,62)'
      'await eye(-380,56,-20,-450,53,-6,66)'
      'await eye(300,9,-76,330,5,-20,62)') ;;
  sanctuary)
    V=("await hour(9.5); await look(0,46,0,190,38,4,46); $cost"
      'await eye(5,1.7,60,0,26,0,75)'
      'await eye(-30,4.1,1.5,0,10,0,80)'
      'await eye(9,4.1,-3,-2,17,4,90)'
      'await hour(17.7); await look(0,46,0,240,300,3,40)'
      'await eye(-30,2,52,-46,1.5,38,65)'
      'await hour(20); await look(0,40,0,170,40,2,50)') ;;
  hua-hin) # without the land there is no track and no platform of js/th/transit, only a stand-in
    V=("await hour(9); await eye(-14,2.2,-31,2,3.5,-6,70); $cost"
      'await eye(-22,7,30,2,4,0,62)'
      'await eye(-33,2.2,-11,-22,1.6,-16,70)'
      'await eye(-2,2.2,6,2,2,-4,85)'
      'await hour(17.4); await eye(30,1.7,14,46,3.5,0,55)'
      'await eye(40,1.6,938,60,5,898,70)'
      'await eye(120,4,950,20,2,915,60)'
      'await hour(19.8); await eye(-34,2.2,-9,0,3.4,-9,70)') ;;
  *) echo "no views for $p"; exit 2 ;;
esac
exec node "$S/tools/page.js" gulf "$out" "js/th/view.html?place=$p$more" --w 860 --h 500 --n 2 --max 400 "${V[@]}"
