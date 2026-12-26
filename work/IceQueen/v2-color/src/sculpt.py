from candidates import *
from scipy.optimize import minimize
from scipy.interpolate import CubicSpline,RBFInterpolator
import json
A,B,H,expo=8.08,9.5,181.1,1.8
sel=mask(A,B,H,expo)[pe].any(1)
patch=possible[sel]
ring=cycle(boundary(sel))
inside=np.setdiff1d(np.unique(pe[sel]),ring)
moving=np.r_[ring,inside]
assert len(inside)==672 and len(patch)==699
W,L=13,15
target=v[:,:2].copy()
target[:,1]-=1100
cent=np.array([0.,-.27])
k=56
theta=np.arange(k)*2*np.pi/k-np.pi/2
inner=np.arange(1.,10.)
grid=np.arange((L+1)*(W+1)).reshape(L+1,W+1)
circ=np.r_[grid[0,:-1],grid[:-1,-1],grid[-1,:0:-1],grid[:0:-1,0]]
circ=np.roll(circ,-6)
assert len(circ)==56
grid_idx=np.empty((L+1)*(W+1),int)
grid_idx[circ]=inside[8*k:9*k]
grid_idx[grid[1:-1,1:-1].ravel()]=inside[9*k:]
u,b=np.meshgrid(np.linspace(-1,1,W+1),np.linspace(-1,1,L+1))
gridpos=np.stack([u*2.72*np.sqrt(1-.33*b*b),b*3.34*np.sqrt(1-.33*u*u)],axis=-1).reshape(-1,2)+cent
target[grid_idx]=gridpos
surround=np.stack([np.cos(theta)*8.32,np.sin(theta)*10.0],axis=1)+np.array([0,.96])
target[ring]=.55*surround+.45*target[ring]
rows=np.vstack([ring,inside[:9*k].reshape(9,k)])
faces=[]
for i in range(1,10):
 r=i/9;f=(1-r)**1.33*.42+(1-r)*.58
 target[rows[i]]=surround*f+gridpos[circ]*(1-f)
 prev,row=rows[i-1:i+1]
 faces.append(np.array([prev,np.roll(prev,-1),np.roll(row,-1),row]).T)
faces.append(grid_idx[np.stack([grid[:-1,:-1],grid[:-1,1:],grid[1:,1:],grid[1:,:-1]],axis=-1).reshape(-1,4)])
q1=q.copy()
q1[patch]=np.vstack(faces)
touch=np.isin(q1,moving).any(1)
near=q1[touch]
local=np.unique(near)
mapped=np.full(len(x),-1)
mapped[local]=np.arange(len(local))
faces=mapped[near]
ind=mapped[moving]
ta=target[local]
orig=v[local,:2]-np.array([0,1100])
# Circular inner loops give the tip a continuous cross section. Keep the connection to the cheek in its exact position.
tri=np.vstack([faces[:,[j,(j+1)%4,(j+2)%4]] for j in range(4)])
def det(T):
 p,r,s=T[tri].transpose(1,0,2)
 return (r[:,0]-p[:,0])*(s[:,1]-p[:,1])-(s[:,0]-p[:,0])*(r[:,1]-p[:,1])
def fit():
 st=ta.copy()
 adj=np.stack([faces,np.roll(faces,-1,axis=1)],axis=-1).reshape(-1,2)
 a,b=np.unique(np.sort(adj,axis=-1),axis=0).T
 weights=np.zeros(len(st));weights[ind]=.42;weights[ind[:k]]=1.0
 size=np.linalg.norm(st[a]-st[b],axis=-1)
 floor=np.clip(np.median(np.linalg.norm(st[tri]-st[np.roll(tri,1,axis=1)],axis=2),axis=1)**2*.175,.028,.35)
 i,j,l=tri.T
 def solve(X):
    C=ta.copy();C[ind]=X.reshape(-1,2)
    diff=C-ta
    penalty=.5*(weights*(diff**2).sum(1)).sum()
    grad=weights[:,None]*diff
    edge=C[a]-C[b]
    norm=np.linalg.norm(edge,axis=1)+1.e-10
    rest=.2*size+.8*np.clip(size,.45,1.28)
    penalty+=.115*((norm-rest)**2).sum()
    g=.23*edge*((norm-rest)/norm)[:,None]
    np.add.at(grad,a,g);np.add.at(grad,b,-g)
    # Parallelogram regularization around the outer ring.
    r,t,z,w=faces.T
    twist=C[r]+C[z]-C[t]-C[w]
    penalty+=.32*(twist**2).sum()
    for vs,side in [(r,1),(z,1),(t,-1),(w,-1)]:np.add.at(grad,vs,side*.64*twist)
    ar=det(C)
    below=np.minimum(ar-floor,0)
    penalty+=12.*np.sum(below**2)
    for p,h0,h1 in [(i,j,l),(j,l,i),(l,i,j)]:
        d=C[h0]-C[h1]
        np.add.at(grad,p,24*below[:,None]*np.stack([d[:,1],-d[:,0]],axis=1))
    return penalty,grad[ind].ravel()
 result=minimize(solve,ta[ind].ravel(),jac=True,method='L-BFGS-B',options={'maxiter':350,'ftol':1.e-13,'gtol':1.e-7,'maxcor':7})
 st[ind]=result.x.reshape(-1,2)
 print('UV patch corners',det(st).min(),sum(det(st)<=0),'sides',np.round(np.percentile(np.linalg.norm(st[a]-st[b],axis=1),[0,10,50,90,100]),3),result.message)
 assert det(st).min()>.007
 V=v.copy();V[moving,:2]=st[ind]+np.array([0,1100])
 return V
baseline=CubicSpline([165,168,170,172,175,178,181,183,186,188,191,194,196],[75.95,76.35,76.68,76.99,77.29,77.55,77.78,77.91,78.06,78.20,78.49,78.70,78.5])
profile=CubicSpline([166,168,170,172,174.6,176.8,179.5,181,182.25,183.1,184.15,185.5,187,188,189,190.6,193,195],[75.96,76.23,76.63,77.11,77.99,79.13,80.96,81.9,82.27,82.12,81.38,79.87,78.62,78.34,78.36,78.48,78.65,78.6])
def depth(X,Y):
    sx=X-.022
    hh=1282-Y
    base=baseline(hh)
    neck=np.clip((hh-170)/17.,0,1)
    peak=profile(hh)-base
    width=1.49+.30*np.exp(-.5*((hh-182.4)/2.65)**2)
    sl=base-(.042-.014*neck)*sx**2+peak*np.exp(-.5*(sx/width)**2)
    sl+=.19*np.exp(-.5*((hh-183)/1.85)**2)*(np.exp(-.5*((sx-2.75)/1.04)**2)+np.exp(-.5*((sx+2.75)/1.04)**2))
    return sl
def surface(V):
    stay=np.setdiff1d(local,moving)
    # Correct for the actual curvature around the original cheek border.
    core=(np.abs(V[inside,0])<4.3)&(np.abs(V[inside,1]-1100)<5.7)
    anchors=V[inside[core]][::7,:2]
    residual=d[stay]-depth(x[stay],y[stay])
    print('match',np.percentile(residual,[0,25,50,75,100]))
    corr=RBFInterpolator(np.vstack([v[stay,:2],anchors]),np.r_[residual,np.zeros(len(anchors))],kernel='thin_plate_spline',smoothing=.082)
    def Z(x,y):return depth(x,y)+corr(np.stack([x,y],axis=-1))
    tc=V[moving,:2]
    xx,yy=tc.T
    V[moving,2]=Z(xx,yy)
    t=.012
    n=np.stack([Z(xx-t,yy)-Z(xx+t,yy),Z(xx,yy-t)-Z(xx,yy+t),np.full(len(xx),2*t)],axis=1)
    n/=np.linalg.norm(n,axis=1)[:,None]
    normals=np.zeros_like(V)
    normals[moving]=n
    print('peak',V[moving][V[moving,2].argmax()],'max boundary move',np.max(np.linalg.norm(V[ring]-v[ring],axis=1)))
    assert np.all(V[np.setdiff1d(np.arange(len(v)),moving)]==v[np.setdiff1d(np.arange(len(v)),moving)])
    np.savez(P/'cache'/'sculpt.npz',v=V,q=q1,n=normals,changed=moving,patch=patch,ring=ring,affected=np.flatnonzero(touch))
if __name__=='__main__':surface(fit())
