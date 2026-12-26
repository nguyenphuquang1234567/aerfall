from nose_study import *
from scipy.interpolate import CubicSpline
from scipy.optimize import minimize
def ramp(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
def inside(x,h):
    return ((x/8.1)**2+((h-181.45)/10.42)**2)
reg=(inside(x,h)<1.)&(d>70)&(m.l==0)
ii=np.where(reg)[0]
base=v[:,:2].copy()
affected=reg[m.q].any(1)
alltri=np.vstack([m.q[affected][:,[j,(j+1)%4,(j+2)%4]] for j in range(4)])
def signed(pts,t=alltri):
    a,b,c=pts[t].transpose(1,0,2)
    return (b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1])
def relax(weight):
    w=np.linalg.norm(v[a]-v[b],axis=1).clip(.125,2.5)**(-weight)
    A=sp.csr_matrix((w,(a,b)),(N,N))
    A=A+A.T
    L=sp.diags(A.sum(1).A1)-A
    C=base.copy()
    C[ii]=spsolve(L[ii][:,ii],-L[ii][:,~reg]@base[~reg])
    return C
def check(z):
    areas=signed(z);sides=np.linalg.norm(z[a[reg[a]|reg[b]]]-z[b[reg[a]|reg[b]]],axis=1)
    print('folds',int(sum(areas<=0)),np.round(np.percentile(areas,[0,5,50,100]),5),'sides',np.round(np.percentile(sides,[0,5,50,100]),4),'max delta',round(float(np.linalg.norm(base-z,axis=1).max()),3),'center',np.round(np.percentile(abs(z[ii,0]),[10,50,90]),2))
if __name__=='__main__':
 report(reg)
 print('initial')
 check(base)
 for w in [0,.25,.5,.8,1.,1.3,1.7,2]:
    z=relax(w);print(w,end=' ');check(z)
