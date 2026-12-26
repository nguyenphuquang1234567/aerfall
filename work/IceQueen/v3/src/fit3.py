from tail import *
from scipy.interpolate import RegularGridInterpolator
from scipy.ndimage import gaussian_filter
from scipy.sparse import eye
from scipy.sparse.linalg import factorized
G=np.load(base/'qa/dome_v2.npz')
origin=G['orig']
scalp=RegularGridInterpolator((G['e'],G['a']),G['head'],bounds_error=False,fill_value=np.nan)
def sphere(v):
    d=v-origin
    radius=norm(d)
    a=np.degrees(np.arctan2(d[:,0],d[:,2]))
    e=np.degrees(np.arcsin(d[:,1]/radius))
    gap=radius-scalp(np.c_[e,a])
    return radius,a,e,gap
def longlocks(v,q,l):
    w=v.copy()
    x,z,d=v.T
    h=1282-z
    # An inverse map to T3 depth, followed by a single placement of the lower curls.
    t=reverse_depth(v)
    back=(l==1)|(l==5)|(l==14)|(l==0)
    # The two locks over the bust have already been fitted in v2.
    region=back&((d<10)|(h>410))&(h>210)
    f=smooth(h,208,328)*region
    if not np.all(f[h>420]==1):print('skipped long curls',C.Counter(l[(h>420)&(f<1)]))
    E=edges(list(map(tuple,q.tolist())))
    locks=comp(len(v),[(i,j) for i,j in E if min(h[i],h[j])>380])
    sub=comp(len(v),[(i,j) for i,j in E if min(h[i],h[j])>443])
    shift=curve(h,[(210,12),(267,39),(317,58),(355,66),(401,76),(449,86),(499,88),(660,88)])
    shift+=45*smooth(h,380,532)*(locks==202)
    shift+=36*smooth(h,443,580)*(sub==105)
    shift-=10*np.sin(np.pi*np.clip((h-443)/200,0,1))**2*np.isin(sub,[55,9032])
    shift+=9*smooth(h,443,589)*np.isin(sub,[8940,5484,1704])
    shift+=13*smooth(h,540,640)*np.isin(sub,[55,9032])
    shift+=31*smooth(h,542,671)*np.isin(sub,[10,9279])
    newd=8+t*625-shift
    w[:,2]+=f*(newd-d)
    # Transition from roots to the undistorted T3 sweep.
    slope=curve(h,[(145,0),(180,.094),(206,.295),(234,.428),(272,.474),(300,.457),(328,.387),(361,.30),(402,.196),(458,.081),(520,0),(660,0)])
    weight=np.logaddexp(0,(-w[:,2]-40)/11)*11
    amp=slope
    w[:,2]+=amp*weight*back
    return w
def skull(v,q,l):
    old=v.copy()
    x,z,d=old.T
    r,ap,e,g=sphere(old)
    a=abs(ap)
    ok=(np.isfinite(g))&(z>1065)
    g=np.nan_to_num(g)
    rear=smooth(d,28,-23)
    high=smooth(z,1150,1199)
    lower=rear*smooth(z,1063,1121)
    k=1-(1-lower)*(1-high)
    # Keep a little loft in the parted front. The cap hugs the true shape of the head.
    crest=smooth(d,1,55)
    target=1.03+.026*g+crest*(.17*g+.8)*smooth(g,1,13)
    off=np.minimum(0,target-g)*k
    shift=unit(old-origin)*off[:,None]
    # Avoid drawing the roots up the nape as they descend past the occiput.
    shift[:,1]*=smooth(z,1102,1148)
    shift*=np.isin(l,[1,8,10,16,17,18])[:,None]*ok[:,None]
    shift*=(1.-smooth(abs(x),33,55)*smooth(z,1154,1128)*smooth(d,-36,-5))[:,None]
    root=np.isin(l,[17,18])
    shift[root]=(unit(old-origin)*((np.minimum(0.,1.55+.079*g-g))*smooth(z,1137,1172))[:,None])[root]
    # Smooth the deformation along connected strands only.
    M,D,sa,N,sc,bd=edgegeom(old,q)
    for _ in range(3):
        shift+=.15*(M@shift-shift)
    v=old+shift
    # Preserve accessory dimensions as the base moves.
    v[np.isin(l,[2,3,4])]+=np.array([4.8,-4.7,-2.0])
    return v

def drape(v,q,l):
    # Fit the depth of both sides of the curtain to a smooth vertical
    # tangent from the occiput, with a gradually flaring bottom.
    from scipy.interpolate import CubicSpline
    w=v.copy()
    x,z,d=v.T
    h=1282-z
    def guide(points):
        t,u=zip(*points)
        return CubicSpline(t,u,bc_type='clamped')(np.clip(h,t[0],t[-1]))
    front=guide([(143,15),(192,4),(233,23),(270,35),(320,39),(360,44),(414,46),(480,40)])
    delta=guide([(133,0),(149,-2.4),(165,-4.1),(180,-2.6),(204,5),(232,11.0),(259,13.9),(280,15.7),(306,19.2),(330,23),(357,27),(390,31),(425,32),(480,17),(523,6),(573,0)])
    depth=guide([(114,64),(174,61),(210,74),(240,82),(270,95),(295,113),(318,136),(346,166),(386,210),(430,253),(480,284),(526,287),(590,269)])
    weight=np.clip(np.logaddexp(0,(-d-front)/6)*6/np.maximum(depth-front,21),0,1.05)
    w[:,2]+=weight*delta*np.isin(l,[1,5,14,0])
    # A gradual arc above each shoulder with space for the ear and collar.
    w[:,2]+=7.5*np.exp(-((h-210.)/36.)**2)*smooth(abs(x),55,85)*smooth(d,-47,-11)*smooth(d,30,5)*np.isin(l,[1])
    E=edges(list(map(tuple,q.tolist())))
    groups=comp(len(w),[(i,j) for i,j in E if min(h[i],h[j])>235])
    fly=groups==351
    w[:,2]+=np.isin(l,[0,1,5,14])*smooth(h,293,396)*smooth(h,531,404)*smooth(-w[:,2],8,54)*smooth(-w[:,2],160,88)*10.5
    w[:,2]+=smooth(h,502,620)*smooth(-d,132,255)*17*(~fly)
    w[:,2]+=smooth(h,523,628)*14*fly
    w[:,2]+=fly*guide([(245,0),(289,-2.4),(330,-1.1),(381,-1.),(435,-4),(477,-5),(531,0)])
    # Give the middle layers more thickness over the shoulder line. Hold
    # the scalp in place. Develop the curve before the locks separate.
    vol=guide([(143,0),(165,1.5),(191,4.1),(219,8.6),(252,11.8),(284,13.1),(317,10.5),(360,5),(398,.1),(456,-3.0),(535,0)])
    w[:,2]-=vol*smooth(-w[:,2],28,78)*np.isin(l,[1,5,14,0])
    w[:,2]+=smooth(h,343,448)*smooth(h,568,460)*smooth(-w[:,2],75,152)*2.3
    w[:,2]-=fly*guide([(248,0),(292,2.8),(326,2.4),(380,8),(418,16),(451,19.5),(493,10),(534,0)])
    mirror=guide([(140,0),(156,-1.7),(175,-4.4),(193,-2.6),(205,1.8),(218,4.5),(248,14.6),(275,18.9),(301,19.5),(332,15.6),(370,7),(413,0)])
    back_edge=guide([(140,64),(175,66),(190,68),(220,75),(250,84),(280,98),(310,118),(340,143),(370,175),(400,207),(440,250)])
    w[:,2]+=mirror*np.clip((-w[:,2]-27.)/(back_edge-27.),0.,1.1)*np.isin(l,[1,5,14,0])
    w[:,2]+=9.0*np.exp(-((h-230)/28)**2)*smooth(abs(x),52,89)*smooth(d,-63,-14)*smooth(d,34,6)*(l==1)
    return w
def run():
    v,q,l=read('Hair')
    w=longlocks(v,q,l)
    w=skull(w,q,l)
    w=drape(w,q,l)
    # Fair the travel through the neck and shoulders along the connected loops.
    x,z,d=w.copy().T
    h=1282-z
    protect=smooth(d,34,-7)*smooth(h,148,207)*smooth(h,545,393)*np.isin(l,[1,5,14,0])
    M,D,sa,N,sc,bd=edgegeom(v,q)
    before=w-v
    delta=before.copy()
    for j in range(11):
        lap=M@delta-delta
        lap[bd]=(D@delta-delta)[bd]
        delta+=lap*.45
    w+=(delta-before)*protect[:,None]*.82
    M,D,sa,N,sc,bd=edgegeom(w,q)
    mask=(.25+.75*smooth(sa,.54,.98))*protect
    mask+=.7*smooth(sa,.74,.96)*smooth(h,180,130)*smooth(d,16,-19)*(l==1)
    for rep in range(11):
        for alpha in (.56,-.44):
            lap=M@w-w
            lap[bd]=(D@w-w)[bd]
            w+=mask[:,None]*alpha*lap
    # Keep a controlled clearance after fairing. The head remains untouched.
    def clearance(w):
        x,z,d=w.copy().T
        r,a,e,g=sphere(w)
        weight=smooth(z,1088,1136)*smooth(d,9,-12)*(l==1)
        gd=np.nan_to_num(g,nan=8.)
        offset=np.clip(1.84-gd,0,2.8)*weight
        offset+=.56*np.exp(-np.sum(((w-[-50,1185,-35])/[16,17,17])**2,axis=1))*weight
        for j in range(2):offset=.55*offset+.45*(M@offset)
        w+=offset[:,None]*unit(w-origin)
    clearance(w)
    w[:,0]-=.46*np.exp(-np.sum(((w-[-65.6,1165,24.4])/[6,12,9])**2,axis=1))*(l==1)
    # Tuck the tip of a narrow strand below its overlapping main lock.
    root=[10260,10307,10352,10591,10628,10636,10651,10693,10740,11027,11080,14713]
    w[root,0]-=[2.2,2.1,1.4,2.35,2.3,2.6,1.6,2.4,1.7,2.3,1.2,3.0]
    start=w.copy()
    w=optimize(w,q,l,'Hair')
    if quality(w[q]).min()<.135:w=optimize(w,q,l,'Hair')
    print('largest quad adjustment',norm(w-start).max())
    out=base/'qa/geo'
    print(quad_metrics(w,q))
    assert np.isfinite(w).all()
    np.savez(out/'hair.npz',v=w,q=q,l=l)
    np.save(out/'Hair.npy',l)
if __name__=='__main__':run()
