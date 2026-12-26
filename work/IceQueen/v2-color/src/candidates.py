import numpy as np
from pathlib import Path
P=Path(__file__).resolve().parents[1]
m=np.load(P/'cache/old/Head.npz')
v=m['v'].astype('d')
x,y,d=v.T;h=1282-y
q=m['q']
region=(abs(x)<12)&(h<194)&(h>165)&(d>69)&(m['l']==0)
possible=np.flatnonzero(region[q].any(1))
pe=q[possible]
edges=np.stack((pe,np.roll(pe,-1,axis=1)),axis=2)
def boundary(sel):
    E=edges[sel].reshape(-1,2)
    a,b=E.T
    key=a.astype('int64')*len(x)+b
    inside=np.isin(key,b.astype('int64')*len(x)+a,assume_unique=True,kind='sort')
    border=E[~inside]
    return border
def cycle(border):
    a,b=border.T; nxt=dict(border)
    if len(nxt)<len(a):return None
    arr=[a[0]]
    while nxt.get(arr[-1])!=arr[0]:
        if arr[-1] not in nxt or len(arr)>len(a):return None
        arr.append(nxt[arr[-1]])
    if len(arr)!=len(a):return None
    return np.array(arr)
def mask(A,B,H,exp):
 return region&((abs(x/A)**exp+abs((h-H)/B)**exp)<1.)
def search():
    seen=set();out=[]
    for expo in [2.,2.5,1.8,3.]:
     for H in [181.1,181.5,181.9,180.8,182.2,180.5]:
      for B in np.arange(8.25,11.21,.25):
       if H+B>192.9:continue
       for A in np.arange(6.,10.5,.16):
        sel=mask(A,B,H,expo)[pe].any(1)
        key=sel.tobytes()
        if key in seen:continue
        seen.add(key)
        F=int(sel.sum())
        border=boundary(sel)
        K=len(border)
        for w in range(8,K//4+1):
            l=K//2-w
            G=F-w*l
            if l/w>2.25 or not 3<=G//K<=15 or G%K:continue
            ring=cycle(border)
            if ring is None:continue
            inside=np.setdiff1d(np.unique(pe[sel]),ring)
            if len(inside)!=F-K//2+1:continue
            pt=v[ring][:,:2]-[0,1282-H]
            size=pt/[A,B]
            rad=np.linalg.norm(size,axis=1)
            theta=np.unwrap(np.arctan2(size[:,1],size[:,0]))
            dt=np.diff(np.r_[theta,theta[0]+2*np.pi])
            dc=np.linalg.norm(np.roll(pt,1,axis=0)-pt,axis=1)
            score=40*np.maximum(-dt,0).sum()+5*rad.std()+.31*abs(l/w-1.20)+.23*abs(H-181.5)+.12*abs(A-8)+.088*abs(B-9.75)+.045*abs(G//K-7)+.4*dc.std()
            out.append([round(float(score),4),round(float(A),2),round(float(B),2),H,expo,int(K),w,l,G//K,F,round(float(dt.min()),3),round(float(dc.min()),2)])
    print('n',len(seen),len(out))
    for t in sorted(out)[:14]:print(t)
if __name__=='__main__':search()
