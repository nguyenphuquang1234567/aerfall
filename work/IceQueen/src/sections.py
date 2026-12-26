from budget import *
def contours(v,q,L,h):
    a=v[:,1]>1282-h
    ed={}
    adj=defaultdict(set)
    def edge(u,w):
        key=min(u,w),max(u,w)
        if key not in ed:
            p,r=v[u],v[w]
            ed[key]=p+(r-p)*((1282-h-p[1])/(r[1]-p[1]))
        return key
    ids=np.where((a[q].sum(1)!=4)&(a[q].sum(1)!=0))[0]
    for fi in ids.tolist():
        f=q[fi].tolist()
        cross=[edge(u,w) for u,w in zip(f,f[1:]+f[:1]) if a[u]!=a[w]]
        for e in cross:adj[e].update(cross)
    result=[]
    unvisited=set(ed)
    while unvisited:
        found={unvisited.pop()}
        todo=found.copy()
        while todo:
            u=todo.pop()
            for w in adj[u]:
                if w not in found:
                    found.add(w);unvisited.discard(w);todo.add(w)
        pts=np.array([ed[e] for e in found])
        result.append((pts.mean(0),np.ptp(pts,axis=0),found,pts))
    return result
if __name__=='__main__':
    v,q,L=load('Hair','aligned')
    for h in range(180,656,20):
        items=contours(v,q,L,h)
        print(h,' '.join('(%d,%d).%dx%d'%(x,d,w,t) for (x,_,d),(w,_,t),k,pts in sorted(items,key=lambda a:a[0][0]) if d<55 and w+t<66))
