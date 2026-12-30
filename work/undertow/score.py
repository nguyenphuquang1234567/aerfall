"""Liora | Hải Táng. Blocking in metres at 60 Hz, angular channels in degrees."""

# fmt: off
# Pelvis height, heading, flip, bank, chest lean, twist, side bend, look, sway and advance.
ready=(.98,-11,0,0,7,-12,5,19,0,0)
crouch=(.763,-28,0,0,29,-23,14,39,-.093,-.08)
drive=(.807,26,0,-4,28,14,-17,-36,.04,.138)
aim=(.889,-19,0,0,12,-19,8,26,-.03,-.02)
# Blade grip relative to sternum and the direction of the blade in stage space.
low=(-.43,-.34,.093,-70,-29)
wind=(-.44,-.13,-.103,-109,-22)
high=(-.405,.229,.107,-67,60)
slash=(-.283,-.07,.416,6,1)
over=(.033,.043,.445,75,31)
sail=(-.55,.001,.103,-104,24)
# Left humerus swing, lift, internal rotation, elbow flex, roll, deviation and flexion.
pistol=(6,-48,-34,71,-28,1,2)
out=(-9,-13,-22,27,-36,1,0)
carry=(1,-68,-9,96,-38,0,-4)
lift=(26,41,-46,45,-30,0,0)
point=(56,-12,-31,32,-35,0,0)
brace=(19,-25,-32,109,-24,4,6)
# Ground planes use two IK ankle targets (x, z, clearance, toe pitch).
stand=(-.23,-.22,0,0,.223,.253,0,0)
pounce=(-.301,-.39,.047,26,.259,.37,0,0)
step=(-.234,.344,0,0,.259,-.32,.036,21)
# Flight blend, thigh flex, abduction, knee bend and toe point for each leg.
feet=(0,22,15,43,23,21,16,47,27)
stag=(1,99,21,123,28,-31,23,53,36)
fly=(1,-37,13,31,38,97,24,114,28)
kick=(1,112,20,15,28,-43,14,33,36)
drop=(1,33,18,56,38,-14,15,18,42)
tuck=(1,114,23,137,34,102,17,126,35)
def keys(*items):return list(zip(items[::2],items[1::2]))
def up(y,p):return (y,*p[1:])
def turn(n,p):return (p[0],n+p[1],*p[2:])
def angle(n,p):return (*p[:3],p[3]+n,p[4])
def roll(n,p):return (p[0],p[1],n,*p[3:])
pieces={}
def scene(name,last,body,arm,left,ground,legs,shots=(),cuts=()):
    pieces[name]=(last,dict(body=body,arm=arm,free=left,ground=ground,legs=legs),shots,cuts)
scene("idle",156,keys(0,ready,39,(.992,-9,0,0,5,-11,4,17,-.009,0),78,ready,117,(.97,-14,0,0,9,-14,5,23,.015,0),156,ready),
    keys(0,low,39,(-.424,-.32,.109,-65,-26),78,low,117,(-.443,-.353,.094,-75,-31),156,low),
    keys(0,pistol,78,(8,-52,-37,77,-24,1,-2),156,pistol),keys(0,stand),keys(0,feet))
scene("dash",28,keys(0,ready,5,crouch,11,(.723,4,0,-8,46,3,12,-3,.07,.22),19,drive,28,ready),
    keys(0,low,7,wind,16,(-.446,-.23,-.08,-139,1),28,low),
    keys(0,pistol,6,brace,14,carry,28,pistol),keys(0,stand,5,pounce,19,step,28,stand),keys(0,feet,8,fly,14,stag,20,feet))
# Backhand draw, trigger checked at the end of the cross-body follow-through.
scene("a",38,keys(0,ready,5,crouch,12,drive,16,(.92,31,0,-3,12,19,-8,-39,.071,.125),21,aim,25,up(.939,aim),38,ready),
    keys(0,low,5,wind,9,(-.45,-.26,.294,-52,-19),12,slash,16,over,21,high,28,sail,38,low),
    keys(0,pistol,10,out,15,carry,20,point,24,brace,38,pistol),keys(0,stand,6,pounce,15,pounce,23,stand),keys(0,feet),[(19,0,0)],[12])
# Descending reverse cut, scooping jump and a turning slash.
scene("b",53,keys(0,ready,6,up(.882,drive),13,aim,17,crouch,22,(1.46,-112,0,-32,14,-25,3,25,0,0),
    26,(1.657,-213,-14,-43,24,-28,-13,55,0,0),32,turn(-360,up(1.222,drive)),37,turn(-360,up(.715,drive)),44,turn(-360,up(.9,drive)),53,turn(-360,ready)),
    keys(0,low,7,over,13,(-.238,-.085,.39,0,-8),16,wind,22,angle(-135,wind),26,angle(-243,sail),32,angle(-360,slash),37,angle(-360,over),45,angle(-360,high),53,angle(-360,low)),
    keys(0,pistol,9,out,15,point,21,lift,27,brace,33,out,41,carry,53,pistol),
    keys(0,stand,7,step,15,pounce,36,step,42,step,47,(-.23,.21,.115,18,.21,.03,.05,10),53,stand),keys(0,feet,20,fly,26,kick,31,stag,37,feet),(),[13,32])
scene("c",66,keys(0,ready,6,crouch,13,up(1.197,aim),20,(1.69,-39,-38,23,-16,-21,4,31,.02,0),24,(1.72,-24,-41,32,-18,-16,-5,25,.03,0),
    31,up(1.277,crouch),35,up(.697,drive),40,up(.69,drive),52,(.885,29,0,0,7,17,-9,-34,.027,0),66,ready),
    keys(0,low,12,wind,23,sail,30,high,35,(-.238,-.13,.424,6,-8),40,(.028,-.243,.428,62,-26),50,over,60,sail,66,low),
    keys(0,pistol,11,point,17,brace,24,lift,35,out,42,carry,66,pistol),keys(0,stand,7,pounce,35,step,46,step,54,(-.22,.16,.16,24,.22,-.04,.115,0),66,stand),keys(0,feet,12,fly,21,stag,28,tuck,35,feet),[(12,0,-13)],[35])
scene("q",67,keys(0,ready,8,aim,14,(.81,-28,-8,0,-9,-17,10,39,-.12,-.14),21,(1.252,-29,17,36,16,-8,8,15,0,.095),
    27,(1.26,-14,22,32,19,3,7,9,0,.18),33,up(.75,drive),38,drive,44,aim,49,up(.959,aim),67,ready),
    keys(0,low,11,wind,22,(-.5,-.127,-.051,-133,3),29,wind,33,slash,37,over,45,sail,55,wind,67,low),
    keys(0,pistol,8,point,15,point,23,(49,18,-23,28,-22,5,3),30,brace,35,out,44,point,49,brace,67,pistol),
    keys(0,stand,11,pounce,33,step,38,step,46,stand),keys(0,feet,19,fly,28,stag,33,feet),[(8,0,0),(44,0,-3)],[33])
# Two separate arcs. The first is suspended from a high belay. The line
# changes to the enemy when the flintlock fires on the second apex.
scene("e",173,keys(0,ready,7,crouch,14,(1.91,-23,-20,13,-16,-19,7,28,0,-.09),20,up(2.63,aim),
    26,(2.935,-34,-16,-15,-12,-23,4,33,0,-.14),32,(2.8,-17,-8,-25,-12,-11,2,20,.04,-.02),
    42,(1.938,-31,-9,-39,-13,2,11,29,.09,.093),49,(1.075,-20,-9,-25,5,-18,9,33,0,.11),54,up(.872,drive),
    60,(1.132,47,5,17,12,25,-12,-43,-.05,.065),70,(2.66,14,0,33,-16,-12,0,4,0,0),
    78,up(3.21,aim),83,up(3.383,aim),88,(3.52,-23,-15,-17,-12,-17,8,21,0,0),94,up(3.4,aim),100,up(3.21,aim),
    106,(2.83,-63,18,49,6,-22,3,29,0,.03),112,(2.047,-24,15,38,23,-21,-8,33,0,.14),116,up(1.582,drive),
    121,(1.681,190,0,23,12,23,13,-52,0,0),126,turn(360,up(1.959,drive)),
    131,(2.116,393,0,-22,-12,11,-8,-30,0,0),135,turn(360,up(1.987,ready)),142,turn(360,up(.677,drive)),147,turn(360,up(.724,drive)),158,turn(360,up(.915,aim)),173,turn(360,ready)),
    keys(0,low,11,sail,20,wind,30,sail,44,(-.49,-.188,-.035,-122,4),49,wind,54,slash,61,over,72,high,81,sail,94,wind,
      107,(-.53,.03,.068,-126,14),112,wind,116,slash,121,angle(215,slash),126,angle(360,slash),131,angle(360,over),136,angle(360,high),
      142,angle(360,(-.25,-.17,.414,7,-19)),149,angle(360,(.029,-.149,.407,68,-23)),158,angle(360,sail),173,angle(360,low)),
    keys(0,pistol,6,carry,12,lift,19,point,23,brace,30,lift,40,lift,51,lift,56,lift,64,lift,71,brace,81,point,86,brace,93,point,98,brace,106,point,
      114,carry,120,out,127,brace,135,carry,141,out,153,brace,173,pistol),
    keys(0,stand,6,pounce,51,stand,55,step,142,step,151,step,157,(-.23,.11,.113,26,.21,0,.06,12),166,stand),
    keys(0,feet,13,stag,22,fly,32,drop,43,kick,49,fly,54,feet,60,stag,70,kick,81,fly,90,stag,99,tuck,110,fly,116,kick,122,stag,128,fly,134,tuck,139,drop,143,feet),
    [(19,0,-26),(32,-8,63),(45,2,68),(56,0,75),(81,0,-29),(93,0,-28)],[54,116,126,142])
scene("f",105,keys(0,ready,6,crouch,14,drive,18,(1.31,14,-42,-12,8,5,-13,-21,0,0),23,(2.13,-9,-139,-19,23,-21,0,24,0,0),
    26,(2.349,-18,-243,-13,25,-18,5,27,0,0),31,roll(-360,up(2.31,aim)),36,roll(-371,up(2.23,aim)),40,roll(-360,up(2.06,aim)),46,roll(-360,up(1.66,aim)),
    53,roll(-360,crouch),59,roll(-360,up(.844,aim)),66,roll(-360,up(.983,aim)),71,roll(-360,up(.96,aim)),76,roll(-360,(.82,19,0,-4,23,23,-14,-29,.075,.08)),88,roll(-360,up(.98,drive)),105,roll(-360,ready)),
    keys(0,low,7,wind,14,slash,18,over,23,(-.46,-.08,.021,-81,-34),31,sail,40,wind,53,wind,61,sail,67,high,72,slash,77,over,87,high,105,low),
    keys(0,pistol,13,out,23,carry,31,point,35,brace,38,point,42,brace,45,point,50,brace,58,point,68,brace,76,out,90,carry,105,pistol),
    keys(0,stand,13,pounce,53,pounce,69,pounce,76,step,87,step,95,(-.196,.12,.09,31,.247,-.03,.04,5),105,stand),
    keys(0,feet,17,stag,22,tuck,26,tuck,31,fly,40,kick,48,stag,54,feet),[(31,-4,-13),(38,3,-12),(45,0,-8)],[14,72])
# One foot takes weight on the outer fluke. The jump starts before the anchor drops.
deck=(6.67,21,0,0,22,-5,-9,-18,0,0)
scene("r",256,keys(0,ready,10,(.99,-9,0,0,7,-24,5,52,-.04,-.06),19,(1.008,-13,0,0,-1,-24,5,46,0,-.06),24,aim,30,up(.818,aim),
   38,crouch,46,(2.63,-16,-17,-22,-15,-21,6,33,0,-.07),58,(5.734,-47,-34,-24,-22,-16,7,42,.03,-.08),70,(7.11,-26,-17,-13,-7,-23,-8,26,.01,0),
   78,up(7.328,aim),86,up(6.51,deck),94,deck,110,(6.827,9,0,0,1,13,-7,-26,-.045,0),121,(6.832,7,0,0,-4,22,3,-35,-.06,.02),
   131,(6.425,-13,0,-8,31,19,14,-17,.045,.146),138,(6.996,-19,-31,-12,0,-22,11,26,0,0),148,(7.626,-15,-120,-31,14,-21,5,31,0,0),
   154,(7.38,-8,-214,-27,19,-9,8,17,0,0),161,roll(-325,up(6.075,aim)),168,roll(-360,up(4.02,aim)),178,roll(-360,up(1.292,drive)),
   182,roll(-360,up(.679,drive)),187,roll(-360,up(.763,drive)),196,roll(-360,aim),200,roll(-360,aim),204,roll(-360,up(.952,aim)),
   212,roll(-360,up(.821,aim)),225,roll(-360,(1.006,-9,0,0,-2,-13,4,15,0,-.03)),242,roll(-360,up(1.005,ready)),256,roll(-360,ready)),
   keys(0,low,15,sail,32,wind,39,(-.489,-.15,.076,-103,-18),48,(-.452,-.32,.126,-88,-43),64,sail,78,high,87,slash,98,over,112,high,123,high,131,(-.201,-.167,.45,0,-17),
    139,sail,150,(-.44,-.19,.1,-135,18),163,high,170,wind,181,slash,188,over,198,high,210,sail,225,(-.39,-.14,.224,-42,63),240,(-.396,-.31,.153,-44,-4),256,low),
   keys(0,pistol,10,(7,-46,-43,88,-33,0,0),17,(14,-37,-37,94,-31,0,6),24,point,29,brace,39,lift,51,lift,68,lift,78,carry,87,out,100,pistol,117,out,131,brace,140,out,154,carry,168,lift,182,out,191,carry,199,point,204,brace,215,point,229,brace,244,pistol,256,pistol),
   keys(0,stand,34,pounce,86,(-.16,-.136,0,0,.182,.212,.062,21),119,(-.16,-.136,0,0,.182,.212,.062,21),132,(-.16,-.136,.022,15,.182,.212,.069,22),181,step,189,step,199,pounce,216,pounce,236,stand),
   keys(0,feet,44,fly,58,drop,71,stag,78,tuck,86,feet,131,feet,139,kick,150,tuck,155,tuck,162,fly,169,stag,177,drop,182,feet),[(24,2,1),(41,6,64),(58,2,65),(200,0,0)],[131,181])
