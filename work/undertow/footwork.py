"""Sole tracks authored separately so that only the moving leg changes support.
x, z denote the flat ankle above its footprint. Height is measured at the lowest
point of the boot. Flight releases this target to the articulated leg animation.
"""

# fmt: off
def boot(x,z,h=0,toe=0,yaw=0,flight=0):
    return (x,z,h,toe,yaw,flight)

def move(p,h=0,toe=0,flight=0):
    return (*p[:2],h,toe,p[4],flight)

def track(start,*k):
    keys=[(0,start),*zip(k[::2],k[1::2])]
    assert len(k)%2==0 and all(x[0]<y[0] for x,y in zip(keys,keys[1:]))
    # Do not translate a boot as it rolls from a heel strike or onto the toe.
    # Move laterally above the stones, clear of the contact patch.
    expanded=[keys[0]]
    for (t,a),(u,b) in zip(keys,keys[1:]):
        if u-t>=3 and (a[:2]!=b[:2] or a[4]!=b[4]):
            if a[2]==0 and b[2]>.055:
                expanded.append((t+1,move(a,.036,a[3]+.3*(b[3]-a[3]))))
            if b[2]==0 and a[2]>.055:
                expanded.append((u-1,move(b,.036,b[3]+.25*(a[3]-b[3]))))
        expanded.append((u,b))
    return expanded

R=boot(-.215,-.215,yaw=-26)
L=boot(.193,.237,yaw=7)
# On the octagonal step at the end of the fluke.
star=boot(-.118,-.154,yaw=-21)
port=boot(.115,.072,yaw=6)
# Only the first leg catches the weight of the dive.
brake=boot(.207,.382,yaw=5)
heel=boot(-.282,-.305,yaw=-34)
air=move(R,.11,27,1)
floatL=move(L,.11,7,1)
push=move(R,0,21)
lift=move(R,.036,34)
reach=move(L,.045,-9)
load=move(L,0,12)
back=move(L,.042,24)
# The balls of the feet push sequentially. The lead ankle dorsiflexes
# before heel strike and the trailing knee only unloads after that strike.
feet={
  'idle':(track(R),track(L)),
  'dash':(
    track(R,2,R,4,lift,7,boot(-.19,-.51,.173,47,-10),12,boot(-.171,-.26,.35,56,-4),
      17,boot(-.145,-.47,.225,49,-16),21,push,25,R),
    track(L,1,L,4,boot(.14,.194,.127,12,3),9,boot(.152,.327,.26,26,2),
      14,boot(.13,.525,.137,-8,6),18,reach,19,L)),
  'a':(
    track(R,2,R,3,push,4,lift,8,boot(-.243,-.556,.149,46,-25),
      12,boot(-.29,-.429,.097,41,-26),16,push,20,R),
    track(L,1,L,4,boot(.149,.26,.098,4,6),7,boot(.154,.421,.183,16,5),
      10,boot(.185,.36,.094,-11,6),11,reach,12,L)),
  'b':(
    track(R,1,R,4,boot(-.17,-.157,.116,19,-18),8,boot(-.247,-.079,.171,4,-24),
      11,move(R,.04,-5),12,R,15,R,17,lift,21,air,29,air,
      34,boot(-.267,-.42,.142,29,-31),38,push,41,R),
    track(L,2,L,3,load,4,back,7,boot(.238,.053,.157,27,18),
      10,boot(.24,.16,.082,8,15),13,L,14,L,17,move(L,.151,8),20,floatL,
      30,floatL,34,reach,35,L)),
  'c':(
    track(R,3,R,7,move(R,.126,30),11,air,28,air,
      33,boot(-.23,-.478,.22,44,-23),38,push,42,R),
    track(L,5,L,6,load,7,back,11,floatL,28,floatL,33,move(brake,.045,-11),34,brake,
      45,brake,48,boot(.202,.335,.083,8,5),51,L)),
  'q':(
    track(R,12,R,14,push,15,lift,20,air,26,air,31,boot(-.275,-.49,.151,43,-30),
      36,push,39,R),
    track(L,10,L,14,boot(.159,.32,.087,-6,5),18,floatL,26,floatL,31,reach,32,L)),
  'e':(
    track(R,6,R,7,push,8,lift,12,air,47,air,51,boot(-.22,-.47,.138,31,-29),
      54,boot(-.223,-.43,.109,40,-36),60,air,134,air,
      140,boot(-.267,-.49,.213,47,-31),146,push,150,R),
    track(L,4,L,8,boot(.148,.167,.181,31,4),12,floatL,46,floatL,51,reach,52,L,
      55,L,56,load,57,back,60,floatL,134,floatL,140,reach,141,L)),
  'f':(
    track(R,2,R,3,push,4,lift,8,boot(-.213,-.469,.195,38,-19),
      13,boot(-.238,-.393,.083,29,-24),15,boot(-.24,-.38,.13,46,-20),19,air,45,air,
      50,move(heel,.05,-8),51,heel,62,heel,66,boot(-.268,-.181,.113,16,-24),69,R),
    track(L,1,L,4,boot(.127,.204,.104,21,6),8,boot(.132,.442,.178,10,4),
      12,reach,13,L,14,L,15,load,16,back,20,floatL,46,floatL,
      51,boot(.164,.367,.186,-4,11),55,L,69,L,72,move(L,0,16),76,L)),
  'r':(
    track(R,36,R,39,push,40,lift,44,air,77,air,82,move(star,.047,-6),83,star,
      130,star,133,move(star,0,20),135,move(star,.105,37),139,air,172,air,
      178,boot(-.282,-.488,.195,42,-25),184,move(heel,0,19),188,heel,
      210,heel,216,boot(-.265,-.305,.115,19,-34),223,R),
    track(L,35,L,39,move(L,.147,12),43,floatL,79,floatL,
      83,move(port,.205,24),87,move(port,0,12),91,port,125,port,
      130,move(port,.085,20),135,floatL,171,floatL,
      177,move(brake,.107,-13),179,brake,193,brake,197,boot(.21,.3,.085,10,8),200,L))
}


# One cycle advances exactly 2.92 m. Contact frames line up with the two
# foley events in gait.js. Keep the tangent through the wrap by padding it.
def stride(sign,hit):
    d=2.92/38
    keys=[]
    for base in (hit-38,hit,hit+38):
        for i in range(11):
            toe=[-5,0,0,0,0,0,4,12,25,39,51][i]
            keys.append((base+i,boot(sign*.117,.333-d*i,0,toe,sign*6)))
        for i,x,z,h,toe in [(12,.128,-.604,.101,57),(15,.149,-.75,.276,73),
                             (19,.171,-.632,.448,87),(23,.162,-.373,.489,81),
                             (27,.141,.041,.355,59),(31,.123,.328,.235,31),
                             (35,.114,.477,.105,-2),(37,.117,.405,.039,-7)]:
            keys.append((base+i,boot(sign*x,z,h,toe,sign*6)))
    return keys
feet['run']=(stride(-1,31),stride(1,12))
