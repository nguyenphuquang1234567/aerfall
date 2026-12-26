from quad import *
import os
def compact(V,F,L):
    remap=np.unique(np.concatenate([np.asarray(f) for f in F]))
    m=np.full(len(V),-1,int);m[remap]=np.arange(len(remap))
    return V[remap],[tuple(m[i] for i in f) for f in F],L[remap]
def prep(p):
    V,F,L=fit(p)
    small={'Body':{9,50},'Hair':{6,9,11,13},'Head':{6,13,15}}[p]
    F=[f for f in F if L[f[0]] not in small]
    # Drop isolated valence-two interior points left by the mesher.
    V,F,L=compact(V,F,L)
    return V,F,L
def simplify_pairs(V,T):
    from collections import Counter
    T=T.tolist()
    for it in range(4):
        es=edges([tuple(t) for t in T])
        deg=Counter(a for e in es for a in e)
        bd=set(a for e,n in es.items() if n==1 for a in e)
        drop={i for i,d in deg.items() if d==2 and i not in bd}
        if not drop:break
        T=[t for t in T if drop.isdisjoint(t)]
    return np.array(T)
def makequads(V,T,L,norig):
    paired,sel,deg,ext,edge_id,P=match(V,T,norig,.82)
    vs=list(V);ls=L.tolist()
    faces=paired.tolist()
    mids={}
    for a,b in sel.tolist():
        if min(a,b)<0:
            i=max(a,b)
            j,k,c=ext[i][1]
            # give the inserted edge an arched contour, regularized later
            pos=(V[j]+V[k])*.5
            t=pos-V[c]
            axis=unit(V[j]-V[k])
            t-=axis*dot(axis,t)
            pos+=unit(t)*min(norm(t)*.24,norm(V[k]-V[j])*.115)
        elif deg[a]==3 or deg[b]==3:
            j,r,k,s=P[edge_id[max(a,b),min(a,b)]]
            pos=(V[j]+V[k])*.5
            if deg[a]!=deg[b]:
                c=next(q for q in T[a if deg[a]==3 else b] if q!=j and q!=k)
                t=V[c]-pos
                axis=unit(V[j]-V[k])
                t-=axis*dot(axis,t)
                pos+=unit(t)*min(norm(t)*.16,norm(V[k]-V[j])*.17)
        else:continue
        mids[min(j,k),max(j,k)]=len(vs)
        vs.append(pos);ls.append(L[j])
    ta=np.zeros(len(T),bool)
    for a,b in sel.tolist():
        if min(a,b)<0 or deg[a]==3 or deg[b]==3:
            if a>=0:ta[a]=True
            if b>=0:ta[b]=True
    for i in np.where(ta)[0]:
        tri=T[i].tolist()
        path=[]
        for j,k in zip(tri,tri[1:]+tri[:1]):
            path.append(j)
            key=min(j,k),max(j,k)
            if key in mids:path.append(mids[key])
        if len(path)==4:
            faces.append(path)
        elif len(path)==6:
            ix=len(vs);vs.append(np.mean([vs[q] for q in path],axis=0));ls.append(L[tri[0]])
            for j in [0,2,4]:faces.append([path[j-1],path[j],path[j+1],ix])
        else:raise RuntimeError(path)
    W,Q,K=compact(np.array(vs),faces,np.array(ls))
    return W,np.array(Q),K

def quad_metrics(v,q):
    ps=v[q]
    c=quality(ps);l=norm(ps-np.roll(ps,1,axis=1))
    ang=corner(ps)
    e=edges(list(map(tuple,q.tolist())))
    return ('%dQ  low quality %d <=0, %d <.1, %d <.2. Distinct corners %s. shortest %.6f. Edge incidences %s'%(len(q),(c<=0).sum(),(c<.1).sum(),(c<.2).sum(),all(len(set(f))==4 for f in q),l.min(),Counter(e.values())))
def save(p,V,Q,L,folder='quad'):
    out=ROOT/'qa'/folder
    out.mkdir(exist_ok=True,parents=True)
    writeobj(out/(p+'.obj'),V,Q)
    np.save(out/(p+'.npy'),L)
def run(p):
    V,F,L=prep(p)
    T,n=triang(V,F)
    T=simplify_pairs(V,T)
    match.original={tuple(sorted(f)) for f in F if len(f)==4}
    W,Q,K=makequads(V,T,L,n)
    print(p,quad_metrics(W,Q))
    save(p,W,Q,K,'draft')
if __name__=='__main__':
 for p in sys.argv[1:] or ['Body','Hair','Head']:run(p)
