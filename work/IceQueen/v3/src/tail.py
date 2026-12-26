from data import *
def reverse_depth(v):
    # Undo the non-uniform offset used on the long locks in the original assembly.
    x,z,d=v.T
    h=1282-z
    a=np.linspace(-.5,.5,3001)
    y=curve(a,[(.5,27),(.43,63),(.32,121),(.23,169),(.16,207),(.055,270),(-.1,376),(-.28,496),(-.5,655)])
    u=np.interp(h-18*smooth(abs(x),165,255)*smooth(h,477,620),y[::-1],a[::-1])
    t=smooth(u,.19,.024)
    drift=flowing(u,[(.35,0),(.24,0),(.18,0),(.095,34),(.038,41),(-.07,60),(-.25,93),(-.38,139),(-.50,160)],.043)
    aux=d+drift+16*np.exp(-((x+105)/96)**2-((h-576)/107)**2)
    d0=aux.copy()
    for i in range(26):
        d0=aux+smooth((d0-8)/523+.071,-.05,.177)*t*43
    return (d0-8)/523
def printlayers(v,q,l):
    for h in [230,280,320,370,400,440,480,510,540,570,600,625,640]:
        T=contours(v,q,l,h)
        print(h,' '.join('%d,%.0f(%dx%d)'%(x,d,sx,sd) for (x,_,d),(sx,_,sd),e,a in sorted(T,key=lambda s:s[0][0]) if x>=-11 and (d<35 or h>409)))
if __name__=='__main__':
    v,q,l=read('Hair')
    printlayers(v,q,l)
    a=v.copy()
    rear=(v[:,2]<35)|(v[:,1]<860)
    a[rear,2]=reverse_depth(v)[rear]*627+8
    print('original d')
    printlayers(a,q,l)
