from fit import *
import pymatching, time
from collections import defaultdict,Counter
def norm(a):return np.linalg.norm(a,axis=-1)
def unit(a):return a/np.maximum(norm(a)[...,None],1e-12)
def dot(a,b):return (a*b).sum(axis=-1)
def corner(v):
    e=unit(np.roll(v,-1,axis=1)-v)
    p=np.cross(np.roll(e,1,axis=1),e)
    return dot(p,unit(p.sum(1))[:,None])
def quality(v):
    # Normal signed angle, penalize skew and bends.
    e=np.roll(v,-1,axis=1)-v
    l=norm(e)
    c=np.cross(np.roll(e,1,axis=1),e)
    s=dot(c,unit(c.sum(1))[:,None])/np.maximum(dot(e,e)+np.roll(dot(e,e),1,axis=1),1e-16)*2
    return s.min(1)
def triang(V,F):
    T=[f for f in F if len(f)==3];Q=np.array([f for f in F if len(f)==4])
    # Use the shorter internal diagonal unless this inverts a narrow corner.
    pts=V[Q]
    e=np.roll(pts,-1,axis=1)-pts
    N=unit(np.cross(np.roll(e,1,axis=1),e))
    d=norm(pts-np.roll(pts,2,axis=1))
    w=dot(N,np.roll(N,2,axis=1))*2+d/np.maximum(d+np.roll(d,1,axis=1),.00001)
    sel=w[:,0]>w[:,1]
    Q[sel]=np.roll(Q[sel],1,axis=1)
    occupied=set(edges(F))
    for j,(a,b,c,d) in enumerate(Q.tolist()):
        if (min(a,c),max(a,c)) in occupied:
            Q[j]=[b,c,d,a]
            a,c=b,d
        occupied.add((min(a,c),max(a,c)))
    return np.concatenate((np.array(T,int).reshape(-1,3),Q[:,[0,1,2]],Q[:,[2,3,0]])),len(T)
def match(V,T,norig,wt=1):
    # Minimum weight odd edge cover on the dual triangulation.
    lookup={}
    P=[];A=[];B=[]
    for i,(u,v,w) in enumerate(T.tolist()):
        for a,b,c in ((u,v,w),(v,w,u),(w,u,v)):
            if (b,a) in lookup:
                j,d=lookup.pop((b,a))
                P.append([a,d,b,c]);A.append(i);B.append(j)
            else:
                lookup[a,b]=(i,c)
    Q=np.array(P)
    A=np.array(A);B=np.array(B)
    q=quality(V[Q])
    n=(len(T)-norig)//2
    o=np.array([tuple(sorted(face)) in norig_set for face in P]) if (norig_set:=getattr(match,"original",set())) else (B>=norig)&(A-B==n)
    e=unit(np.cross(V[Q[:,2]]-V[Q[:,0]],V[Q[:,3]]-V[Q[:,1]]))
    w=np.clip(1.-q,0,2)**1.8 + np.maximum(0,.11-q)*4.8
    w[~o]+=.13
    w+=wt
    m=pymatching.Matching()
    edge_id={}
    for i,(a,b,cost) in enumerate(zip(A.tolist(),B.tolist(),w.tolist())):
        if (a,b) in edge_id and w[edge_id[a,b]] < cost:continue
        m.add_edge(a,b,weight=cost,merge_strategy="replace")
        edge_id[a,b]=i
    ext={}
    for (a,b),(i,c) in lookup.items():
        cost=.82+wt*.6+norm(V[c]-(V[a]+V[b])*.5)/max(norm(V[a]-V[b]),1e-4)*.3
        if i not in ext or cost<ext[i][0]:
            ext[i]=cost,(a,b,c)
    for i,(cost,_) in ext.items():m.add_boundary_edge(i,weight=cost)
    sel=m.decode_to_edges_array(np.ones(len(T),dtype=np.uint8))
    deg=Counter(k for a in sel.tolist() for k in a if k>=0)
    ids=np.array([edge_id[max(a,b),min(a,b)] for a,b in sel.tolist() if min(a,b)>=0 and deg[a]==1 and deg[b]==1])
    print('base',len(T),len(sel),'#3',sum(d==3 for d in deg.values()),'edge',sum(min(x)<0 for x in sel.tolist()),'orig',(o[ids]).sum(),len(ids), 'poor',[(t,int((q[ids]<t).sum())) for t in [-.2,0,.05,.15,.3]], flush=True)
    return Q[ids],sel,deg,ext,edge_id,Q
if __name__=='__main__':
 for p in (sys.argv[1:] or ['Head','Body','Hair']):
    V,F,L=fit(p)
    T,n=triang(V,F)
    print(p,'old ',len(F), (quality(V[np.array([f for f in F if len(f)==4])])<=0).sum(),flush=True)
    r=match(V,T,n,1.05)
