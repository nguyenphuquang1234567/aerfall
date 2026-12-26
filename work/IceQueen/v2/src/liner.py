from start import *
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter1d
def arc(x,p):
    p=np.asarray(p,float)
    return PchipInterpolator(p[:,0],p[:,1:])(x)
def radial(a,z,r):
    t=np.radians(a)
    return np.stack([r*np.sin(t),z,8+r*np.cos(t)],axis=-1)
class Panel:
    def __init__(self,v,q,l):self.v=v;self.q=q;self.l=l
    def sheet(self,a,k,wrap=False,reverse=False,cap=False):
        ni,nj=a.shape[:2]
        x=np.arange(a.size//3).reshape(ni,nj)+len(self.v)
        if wrap:x=np.c_[x,x[:,0]]
        f=np.stack((x[:-1,:-1],x[:-1,1:],x[1:,1:],x[1:,:-1]),axis=-1).reshape(-1,4)
        if cap:
            assert nj==8
            f=np.vstack([f,[[x[0,j] for j in q] for q in [(0,7,6,1),(1,6,5,2),(2,5,4,3)]]])
        if reverse:f=f[:,::-1]
        self.q=np.vstack((self.q,f))
        self.v=np.r_[self.v,a.reshape(-1,3)]
        self.l=np.r_[self.l,np.full(ni*nj,k,int)]
def augment(v,q,l,skin):
    model=Panel(v,q,l)
    ang=np.linspace(-54,54,37)
    lower=arc(ang,[(-54,1125),(-48,1134),(-37,1147),(-31,1151.5),(-22,1153.2),(-17,1151.8),(-12,1146),(-7,1138),(-1,1131),(6,1127),(10,1128),(14,1142),(17,1150),(23,1153),(29,1152),(36,1148),(47,1138),(54,1125)]).ravel()
    t=np.array([0,.109,.275,.473,.718,1.])[:,None]
    z=lower+(1188-lower)*t
    a=ang[None,:]*(1-.038*t)-1.1*t
    r=skin(np.stack([z,a],axis=-1))
    # A fitted hairline that rolls into the inner arc. Keep openings at the brows.
    d=(1.22+smooth(t,0,.25)*1.55+smooth(t,.05,.85)*7.2)
    d=d+smooth(t,0,.22)*smooth(t,.82,.37)*(.46*np.sin(ang*.4)+.54*np.sin(ang*.214))
    d+=1.65*np.exp(-((np.abs(a)-36)/8)**2-((z-1148)/5)**2)
    w=radial(a,z,r+d)
    model.sheet(w,16)
    for side in [-1,1]:
        # A tapered temple lock flows forward from beside each ear toward the cheekbone.
        samples=np.array([1067,1068.6,1070.8,1073.2,1076.7,1081,1085.5,1091.,1098,1106,1114,1122,1131,1140,1150,1162,1175])
        p=arc(samples,[(1067,48,55.8,1.02,.65),(1074,64.5,61.3,7.1,2.55),(1084,76,66.4,13.7,3.7),(1093,81.5,70.4,16.5,4.25),(1108,83.5,74,17.3,4.5),(1124,82,74.7,17.7,4.9),(1144,79,74.3,17,4.7),(1165,75,74.4,15,5.3),(1176,73,73.8,10,4.8)])
        a,r,tw,th=p.T
        # Elliptical lenticular cross-section. The eight rail curves follow the full taper.
        phase=np.linspace(0,2*np.pi,8,endpoint=False)[None,:]
        u=np.cos(phase);w=np.sin(phase)
        phi=a[:,None]+tw[:,None]*u
        z=samples[:,None]+tw[:,None]*u*.13
        radius=r[:,None]+th[:,None]*w
        radius-=1.45*u**2*smooth(samples[:,None],1088,1108)
        sf=skin(np.stack([z,side*phi],axis=-1))
        needed=np.max(np.nan_to_num(sf,nan=0.)+1.83-radius,axis=1)
        offset=gaussian_filter1d(np.maximum(0,needed),1.45)
        radius+=np.maximum(needed,offset)[:,None]
        verts=radial(phi*side,z,radius)
        model.sheet(verts,17 if side==-1 else 18,True,side==1,True)
    return model.v,model.q,model.l
