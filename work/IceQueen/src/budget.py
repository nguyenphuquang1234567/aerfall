from rebuild import *
def icount(q):
    ed=np.concatenate([q.ravel()[:,None], np.roll(q,-1,axis=1).ravel()[:,None]],axis=1)
    E,c=np.unique(np.sort(ed,axis=1),axis=0,return_counts=True)
    n=q.max()+1
    boundary=np.zeros(n,bool);boundary[E[c==1]]=True
    return E,c,np.bincount(E.ravel(),minlength=n),boundary
def collapse2(v,q,lab):
    for it in range(5):
        E,c,degree,boundary=icount(q)
        dead=np.where((degree==2)&~boundary)[0]
        if not len(dead):break
        discard=set()
        extra=[]
        for idx in dead:
            adj,corner=np.where(q==idx)
            if len(adj)!=2 or discard.intersection(adj):continue
            p,r=[np.roll(q[j],-k) for j,k in zip(adj,corner)]
            if p[1]!=r[-1] or p[-1]!=r[1] or p[2]==r[2]:continue
            extra.append([p[1],p[2],r[1],r[2]])
            discard.update(adj)
        if not discard:break
        q=np.vstack((np.delete(q,list(discard),axis=0),extra))
    W,F,L=compact(v,q,lab)
    return W,np.array(F),L

def simplify(v,q,lab,target):
    # Collapse low-error quad diagonals. Preserve cloth hems, silhouette ridges,
    # lock tips and a minimum interior valence of three.
    for it in range(8):
        if len(q)<=target:break
        E,c,deg,bd=icount(q)
        n=len(v)
        link=[set() for _ in range(n)]
        vf=[set() for _ in range(n)]
        for i,j in E.tolist():link[i].add(j);link[j].add(i)
        for i,f in enumerate(q.tolist()):
            for j in f:vf[j].add(i)
        p=v[q]
        normals=unit(np.cross(p[:,2]-p[:,0],p[:,3]-p[:,1]))
        area=norm(np.cross(p[:,2]-p[:,0],p[:,3]-p[:,1]))*.5
        vn=np.zeros_like(v)
        for j in range(4):
            np.add.at(vn,q[:,j],normals)
        smoothness=norm(vn)/np.maximum(1,deg)
        vn=unit(vn)
        q0=quality(p)
        quads=np.vstack([q,np.roll(q,1,axis=1)])
        a,b,c,d=quads.T
        cand=~(bd[a]|bd[c]|bd[b]|bd[d])&(deg[b]>=4)&(deg[d]>=4)&(deg[a]+deg[c]<=11)
        cand&=(smoothness[a]>.64)&(smoothness[c]>.64)
        I=np.where(cand)[0]
        a,b,c,d=quads[I].T
        old=I%len(q)
        # Reject edge collapses that change the number of holes or close narrow slits.
        ok=np.array([link[j]&link[k]=={m,o} and len(vf[j]&vf[k])==1 for j,m,k,o in zip(a,b,c,d)])
        a,b,c,d=quads[I[ok]].T;old=old[ok]
        wt=(1.012-smoothness[c])/(2.024-smoothness[c]-smoothness[a])
        pts=v[a]+(v[c]-v[a])*wt[:,None]
        nei=[list((vf[i]|vf[j])-{k}) for i,j,k in zip(a,c,old)]
        ids=np.repeat(np.arange(len(a)),list(map(len,nei)))
        fs=np.concatenate(nei)
        post=v[q[fs]].copy()
        post[(q[fs]==a[ids,None])|(q[fs]==c[ids,None])]=pts[ids]
        q1=quality(post)
        nor=unit(np.cross(post[:,2]-post[:,0],post[:,3]-post[:,1]))
        normal_loss=1.-dot(nor,normals[fs])
        plane_dist=abs(dot(normals[fs],pts[ids]-v[q[fs,0]]))
        def worst(cost):
            z=np.zeros(len(a));np.maximum.at(z,ids,cost);return z
        penalty=worst(5*np.maximum(.22-q1,0)+2.0*np.maximum(q0[fs]*.37-q1,0))
        bend=worst(normal_loss)
        err=worst(plane_dist)
        dist=norm(v[a]-v[c])
        base=np.median(dist)
        cost=(dist/base)*.18+2*err/base+1.8*bend+penalty
        cost+=.26*(deg[a]+deg[c]-8)+.13*(10-deg[b]-deg[d])
        cost+=q0[old]*.30+.25*(1.-dot(vn[a],vn[c]))
        cost[worst(-q1)>.001]+=10
        used=set();drop=[]
        mapper=np.arange(n)
        for i in np.argsort(cost):
            if cost[i]>9:break
            fid=old[i];u,w=a[i],c[i]
            if not used.isdisjoint(q[fid]):continue
            if not used.isdisjoint(link[u]) or not used.isdisjoint(link[w]):continue
            v[u]=pts[i];mapper[w]=u
            drop.append(fid)
            used.update(q[fid])
            if len(drop)==len(q)-target:break
        print("collapse",it,len(drop),flush=True)
        if not drop:raise RuntimeError('No legal collapses')
        q=mapper[np.delete(q,drop,axis=0)]
        W,F,L=compact(v,q,lab)
        v,q,lab=W,np.array(F),L
    return v,q,lab
def ringcut(v,q,lab,target):
    # Split strips across the largest under-sampled areas of the scalp and cheeks.
    E,c,deg,bd=icount(q)
    edgeid={tuple(e):i for i,e in enumerate(E.tolist())}
    key=lambda a,b:(min(a,b),max(a,b))
    old=[tuple(edgeid[key(a,b)] for a,b in zip(f,f[1:]+f[:1])) for f in q.tolist()]
    strips=comp(len(E),[(a,b) for f in old for a,b in ((f[0],f[2]),(f[1],f[3]))])
    lengths=norm(v[E[:,0]]-v[E[:,1]])
    m=np.bincount(strips)
    worth=np.bincount(strips,weights=lengths**1.3)/m
    cost=np.bincount(strips,weights=c).astype(int)//2
    sel=np.zeros(len(m),bool)
    need=target-len(q)
    # Crossed strips are split in both directions.
    others=defaultdict(Counter)
    for a,b,_,_ in old:
        i,j=strips[a],strips[b];others[i][j]+=1;others[j][i]+=1
    for i in np.argsort(-worth):
        gain=cost[i]+sum(t for j,t in others[i].items() if sel[j])+others[i][i]//2
        if gain>need:continue
        if cost[i]==0:continue
        sel[i]=True;need-=gain
        if need==0:break
    newq=[]
    vs=list(v);ls=list(lab)
    mids={}
    for j in np.where(sel[strips])[0]:
        mids[j]=len(vs);vs.append(v[E[j]].mean(0));ls.append(lab[E[j,0]])
    for f,ed in zip(q.tolist(),old):
        a,b,c,d=f;u,r,w,l=[mids.get(i) for i in ed]
        if u is None and r is None:newq.append(f)
        elif u is None:newq.extend([[a,b,r,l],[l,r,c,d]])
        elif r is None:newq.extend([[a,u,w,d],[u,b,c,w]])
        else:
            z=len(vs);vs.append(v[f].mean(0));ls.append(lab[a])
            newq.extend([[a,u,z,l],[b,r,z,u],[c,w,z,r],[d,l,z,w]])
    if need:print("remaining",need)
    return np.array(vs),np.array(newq),np.array(ls)
def load(p,stage):
    out=ROOT/'qa'/stage
    V,Q=readobj(out/(p+'.obj'))
    return V,np.array(Q),np.load(out/(p+'.npy'))
def run(p):
    v,q,l=collapse2(*load(p,'draft'));print(p,len(q),flush=True)
    if len(q)>15000:v,q,l=simplify(v,q,l,15000)
    else:v,q,l=ringcut(v,q,l,15000)
    print(p,quad_metrics(v,q),flush=True)
    save(p,v,q,l,'budget')
if __name__=='__main__':
 for x in sys.argv[1:] or ['Body','Hair','Head']:run(x)
