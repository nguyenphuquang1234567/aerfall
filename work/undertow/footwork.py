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
lead=boot(-.204,.383,yaw=-9)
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
    track(R,2,R,3,push,4,lift,8,boot(-.171,-.649,.179,54,-12),
      12,boot(-.157,-.536,.348,69,-4),16,boot(-.162,-.383,.221,57,-13),
      20,move(R,.036,31),21,push,25,R),
    track(L,1,L,5,boot(.131,.114,.173,27,3),10,boot(.096,.321,.29,22,2),
      14,boot(.125,.571,.163,-5,6),17,boot(.149,.405,.073,-13,5),18,reach,19,L)),
  'a':(
    # Load the back toe, then trail the right shin through the draw.
    # The heel lands ahead of the hip and stays out through the shot.
    track(R,1,move(R,0,5),2,move(R,0,14),3,lift,6,boot(-.202,-.572,.214,52,-16),
      9,boot(-.239,-.686,.304,65,-17),12,boot(-.269,-.529,.142,52,-22),
      15,move(R,0,32),19,R,24,move(R,0,6),26,R),
    track(L,1,L,4,boot(.142,.182,.167,29,5),6,boot(.13,.286,.305,22,3),
      8,boot(.154,.442,.235,4,3),10,move(brake,.066,-12),11,move(brake,0,-6),
      12,brake,19,brake,20,move(brake,0,10),23,boot(.192,.302,.096,16,6),26,L)),
  'b':(
    # Cross the right knee *past* the left, stamp, then vault from
    # that same foot. The other leg folds straight into the turn.
    track(R,1,R,4,boot(-.181,-.102,.18,28,-17),7,boot(-.153,.228,.321,18,-11),
      9,boot(-.18,.364,.183,-5,-9),10,move(lead,.064,-10),11,move(lead,0,-6),
      12,lead,15,lead,16,move(lead,0,18),17,move(lead,.061,31),
      19,boot(-.218,.172,.27,47,-41,.27),22,air,29,air,
      33,boot(-.213,-.503,.211,45,-25),37,push,42,R),
    track(L,1,move(L,0,4),2,load,3,back,6,boot(.191,-.237,.192,43,13),
      9,boot(.217,-.449,.263,51,15),12,boot(.222,-.302,.202,47,14),
      15,boot(.229,.015,.216,38,13),17,boot(.204,.101,.337,43,14),21,floatL,
      29,floatL,33,boot(.175,.391,.151,1,9),34,reach,35,L)),
  'c':(
    track(R,3,R,7,move(R,.119,43),11,air,28,air,
      32,boot(-.186,-.573,.272,57,-24),35,boot(-.263,-.402,.166,49,-33),39,push,44,R),
    track(L,5,L,6,load,7,back,11,floatL,27,floatL,
      31,boot(.182,.496,.19,-6,3),33,move(brake,.048,-13),34,brake,
      44,brake,45,move(brake,0,13),48,boot(.197,.298,.106,12,4),51,L)),
  'q':(
    track(R,12,R,14,push,15,lift,20,air,26,air,30,boot(-.222,-.531,.237,49,-23),
      34,boot(-.26,-.382,.096,44,-29),37,push,42,R),
    track(L,10,L,14,boot(.142,.337,.112,-5,4),18,floatL,25,floatL,
      29,boot(.165,.527,.186,-12,3),31,reach,32,L,45,L,49,move(L,0,12),55,L)),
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
      177,move(brake,.21,12),178,move(brake,.092,-5),179,brake,193,brake,197,boot(.21,.3,.085,10,8),200,L))
}
