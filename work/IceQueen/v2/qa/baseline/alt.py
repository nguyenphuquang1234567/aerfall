from start import *
from budgetfix import store,trim
from scipy.ndimage import gaussian_filter,gaussian_filter1d,maximum_filter1d
from scipy.interpolate import RegularGridInterpolator,CubicSpline
from scipy.sparse import eye
from scipy.sparse.linalg import factorized
data=np.load(root/'qa/rad.npz')
rr=data['g']
skin=RegularGridInterpolator((data['z'],data['az']),rr[:,:,0])
def clearance(v):
    x,z,d=v.T
    a=np.degrees(np.arctan2(x,d-8))
    return np.hypot(x,d-8)-skin(np.c_[np.clip(z,1056,1221),a])
def close(v,q,l):
    orig=v.copy()
    x,z,d=orig.T
    a=abs(x)
    # Fit the hair nearer the forehead and pull the body of the fringe into the roots.
    front=(np.isin(l,[8,10,1,2,3,4]))*smooth(z,1060,1120)*smooth(z,1249,1195)
    shift=front*(17.8-11*smooth(a,8,65))*smooth(d,46,105)
    shift+=np.isin(l,[8,10])*smooth(z,1152,1128)*smooth(a,41,12)*1.55
    v[:,2]-=shift
    # Extend the outer and inner arcs of the swept side pieces, keeping the eye line open.
    side=np.isin(l,[8])*smooth(z,1184,1135)*smooth(a,12,28)*smooth(a,56,38)
    v[:,1]-=side*3.45
    # The two fine outer tips arch toward the ear instead of standing off the cheek.
    cheek=(l==1)*smooth(z,1060,1099)*smooth(z,1160,1120)*smooth(d,37,71)*smooth(a,74,56)
    v[:,2]-=cheek*4.1
    v[:,2]+=3.7*np.exp(-((a-60)/11)**2-((z-1126)/15)**2-((d-63)/14)**2)*(l==1)
    M,D,sa,N,sc,bd=edgegeom(v,q)
    lap=eye(len(v))-M
    ids=np.where((shift+cheek>0)&(z<1218))[0]
    for _ in range(6):
        g=clearance(v[ids]);ii=ids[np.where(g<1.85)]
        if not len(ii):break
        pin=np.zeros(len(v));pin[ii]=1
        target=np.zeros(len(v))
        target[ii]=np.clip(2.05-clearance(v[ii]),0,10)*np.hypot(x[ii],d[ii]-8)/np.maximum(15,d[ii]-8)
        A=diags(.045+pin)+8.0*(lap.T@lap)
        inc=factorized(A.tocsc())(target)
        v[:,2]+=inc*smooth(z,1075,1100)
    print('max fringe depth correction',np.max(d-v[:,2]),'radial gap min',np.nanmin(clearance(v[ids])))
    return v,q,l
def run():
    v,q,l=close(*read('Hair'))
    from liner import augment
    v,q,l=augment(v,q,l,skin)
    print('pre',len(q),quality(v[q[15000:]]).min())
    v,q,l=trim('Hair',v,q,l)
    fixed=optimize(v.copy(),q,l,'Hair')
    subset=(v[:,1]>980)&((l==1)|(l>=16)|(l==8))
    v[subset]=fixed[subset]
    # Separate the inner nape layer slightly from the back shell where the two lie flat.
    w=(l==5)*np.exp(-np.sum(((v-[-30.,1080.,-34.])/14.)**2,axis=1))
    v-=w[:,None]*np.array([.393,-.514,.762])[None]*.62
    # Soften the S-bend in the hanging locks as viewed along their tangent.
    x,z,d=v.T
    h=1282-z
    f=smooth(h,214,242)*smooth(h,360,332)*smooth(d,34,57)*np.isin(l,[1,7,12])
    x+=np.sign(x)*3.15*f*np.exp(-((h-282)/29.)**2)
    d-=6.15*f*np.exp(-((h-296)/38.)**2)
    store('Hair',v,q,l)
if __name__=='__main__':run()
