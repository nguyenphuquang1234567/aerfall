"""Register independent T3 meshes to the original Ice Queen image, measured in reference pixels."""
from slices import *
from scipy.interpolate import PchipInterpolator
def curve(u,knots):
    x,y=zip(*sorted(knots))
    return PchipInterpolator(x,y)(np.clip(u,x[0],x[-1]))
def smooth(u,a,b):
    t=((u-a)/(b-a)).clip(0,1)
    return t*t*(3-2*t)
def flowing(u,knots,width=.032):
    from scipy.ndimage import gaussian_filter1d
    t=np.linspace(-.7,.7,1401)
    x,y=zip(*sorted(knots))
    v=np.interp(t,x,y)
    for a,b in ((0,1),(-1,-2)):
        region=(t<x[a]) if a==0 else (t>x[a])
        v[region]=y[a]+(t[region]-x[a])*(y[b]-y[a])/(x[b]-x[a])
    return np.interp(u,t,gaussian_filter1d(v,width*1000))
def fit(name):
    V,F,L=raw(name)
    x,u,d=V.T
    ax=abs(x)
    if name=='Body':
        X=x*1136
        Y=curve(u,[(-.485,1282),(-.335,1110),(-.28,1018),(-.207,940),(-.10,817),(.02,700),(.085,646),(.15,566),(.26,433),(.3,391),(.39,322),(.433,256),(.462,222),(.485,184)])
        # sleeve tip pendants and arms are not at the same rest height as the central skirt
        w=smooth(ax,.103,.142)*smooth(u,.04,.145)
        Y=Y+w*(curve(u,[(.066,658),(.164,554),(.33,372),(.39,321),(.413,289),(.432,267)])-Y)
        D=(d-.073)*1090
        # Anchor the decorative mounts. Keep hanging crystal tips at their measured positions.
        Y[np.isin(L,[6,52])]-=10*smooth(u[np.isin(L,[6,52])],.35,.377)
        D[L==29]-=4.4
        D[L==24]+=4
        D[L==23]-=2.6
        D[L==21]-=2.2
        D[np.isin(L,[15,45])]-=1.6
        bag=np.isin(L,[46,48,49,51])
        D[bag]-=6.2
        X[bag]-=2.8
        bow=np.isin(L,[25,26,27,30,32])
        D[bow]-=curve(u[bow],[(.321,16),(.385,5),(.411,13),(.42,20)])
        # Extend the hidden calves down the flared shafts and taper their profile.
        low=(L==10)&(u<-.205)
        Y[low]+=57*smooth(u[low],-.205,-.306)**2
        D[low]+=9*smooth(u[low],-.22,-.306)
    if name=='Head':
        X=x*177
        Y=curve(u,[(-.5,222),(-.347,200),(-.223,184),(-.095,160),(.03,134),(.3,86),(.50,50)])
        D=d*164+14
        # Ease the pointed nose into the illustrated shallow profile.
        D-=6.7*np.exp(-((u+.22)/.063)**2-(x/.055)**2)*smooth(d,.36,.465)
        # Seat the brow ends and pupil details on their own supporting shells.
        brow=np.isin(L,[1,10])
        D[brow]-=1.3*smooth(ax[brow],.244,.303)
        D[np.isin(L,[5,14])]-=.20
    if name=='Hair':
        e=edges(F)
        lower=comp(len(x),[(a,b) for a,b in e if max(u[a],u[b])<.25])
        fore=np.zeros(len(u),bool)
        for k,n in C.Counter(lower).most_common(30):
            s=lower==k
            if n>=100 and d[s].min()>.10 and u[s].min()<-.12:fore|=s
        acc=(L==2)|(L==3)|(L==4)
        Y=curve(u,[(.5,27),(.43,63),(.32,121),(.23,169),(.16,207),(.055,270),(-.1,376),(-.28,496),(-.5,655)])
        X=x*flowing(u,[(.50,497),(.18,505),(.05,548),(-.1,637),(-.31,652),(-.5,665)])
        D=(d-.071)*523+8
        # Rear layers, fanned to clear shoulders and bustle.
        q=~(fore|acc)
        # Ease the depth over the entire strand, including the portion hidden behind the ear.
        t=smooth(u,.19,.024)
        rear=flowing(u,[(.35,0),(.24,0),(.18,0),(.095,34),(.038,41),(-.07,60),(-.25,93),(-.38,139),(-.50,160)],.043)
        D[q]-=rear[q]+(smooth(d,-.05,.177)*t*43)[q]
        v=u[fore]
        Y[fore]=flowing(v,[(.30,132),(.23,169),(.16,206),(.052,262),(-.05,309),(-.14,360),(-.224,401)])
        D[fore]+=flowing(v,[(.32,0),(.22,0),(.12,-1),(.06,7),(-.03,31),(-.092,29),(-.155,13),(-.225,3)],.035)
        X[fore]=x[fore]*flowing(v,[(.32,500),(.22,507),(.12,532),(.05,570),(-.02,546),(-.13,544),(-.224,572)],.043)
        # Set the clip into the temple. Reveal the lash line and nudge the fringe inward.
        X[acc]+=5.5
        D[acc]-=4
        bangs=(L==8)|(L==10)
        b=smooth(u,.39,.226)*smooth(ax,.10,.03)*bangs
        X-=5.1*b
        Y-=3.5*b
        D-=b*4
        D[q]-=(16*np.exp(-((X+105)/96)**2-((Y-576)/107)**2))[q]
        Y[q]+=(18*smooth(abs(X),165,255)*smooth(Y,477,620))[q]
        # Keep the nape below the ear close to the head without passing through the neck.
    # right, up from the planted feet, forward
    W=np.stack([X,1282-Y,D],axis=1)
    return W,F,L
def writeobj(f,V,F):
    f.write_text(''.join('v %.8f %.8f %.8f\n'%tuple(v) for v in V)+''.join('f '+' '.join(str(i+1) for i in face)+'\n' for face in F))
if __name__=='__main__':
 for p in ['Head','Hair','Body']:
    V,F,L=fit(p)
    writeobj(ROOT/'qa/temp'/f'{p}.obj',V,F)
    np.save(ROOT/'qa/temp'/f'{p}.npy',L)
