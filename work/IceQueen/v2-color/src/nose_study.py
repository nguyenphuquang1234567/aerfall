from base import *
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import spsolve
m=Mesh("Head")
v=m.v.astype('d')
x,y,d=v.T;h=1282-y
e=np.sort(np.stack([m.q.ravel(),np.roll(m.q,-1,axis=1).ravel()],axis=1),axis=1)
e,count=np.unique(e,return_counts=True,axis=0)
a,b=e.T
N=len(x)
adj=sp.csr_matrix((np.ones(len(a)),(a,b)),(N,N))
adj=adj+adj.T
def report(reg):
    i=np.where(reg)[0]
    k,lab=connected_components(adj[i,:][:,i])
    print('mask',len(i),'cc',k,np.sort(np.bincount(lab))[::-1][:10])
    for j in np.argsort(-np.bincount(lab))[:4]:
        t=i[lab==j]
        print('component',j,'verts',len(t),'box',np.round(np.min(np.c_[x[t],h[t],d[t]],axis=0),2),np.round(np.max(np.c_[x[t],h[t],d[t]],axis=0),2))
    inside=(reg[a]&reg[b])
    print('Open',sum(inside&(count==1)),'degrees',np.bincount(adj.sum(1).A1[i].astype(int)),'edges',np.round(np.percentile(np.linalg.norm(v[a[inside]]-v[b[inside]],axis=1),[0,10,50,90,100]),3))
    f=reg[m.q].all(1)
    print('Euler',len(i)-inside.sum()+sum(f),'faces',f.sum(),'backfacing',(m.normal[np.repeat(f,2),2]<0).sum())
    o=inside&(count==1)
    if o.sum():
        t=np.unique(e[o]);print('open bounds',np.round(v[t].min(0),1),np.round(v[t].max(0),1))
def area(xy):
 t=xy[m.tri];u=t[:,1]-t[:,0];v=t[:,2]-t[:,0]
 return u[:,0]*v[:,1]-u[:,1]*v[:,0]
if __name__=='__main__':
 reg=(abs(x)<10)&(h>168)&(h<193)&(d>69)&(m.l==0)
 report(reg)
 reg=(abs(x)<6.7)&(h>172)&(h<191.5)&(d>72)&(m.l==0)
 report(reg)
 print('range')
 for j in (168,171,173,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,193):
    c=view('Head',300,0,0,30,(0,1102,0))
    ids,st,dp=m.view(c)
    print(j,' '.join('%5.2f'%dp[10*(j-165),150+i] for i in [0,5,10,15,20,25,30,35,40,50,60,75,90,110]))
