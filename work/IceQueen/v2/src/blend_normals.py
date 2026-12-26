"""Fair the shading over the pair of matched boundary rings using a joint neighborhood."""
import numpy as np
def skin_normals(objs,idx,newN):
    points=[];normals=[];refs=[]
    target={}
    for name,ring in idx.items():
        me=objs[name].data
        adj={}
        for e in me.edges:
            a,b=e.vertices
            adj.setdefault(a,set()).add(b)
            adj.setdefault(b,set()).add(a)
        seen=set()
        frontier=set(ring.tolist())
        for level in range(16 if name=='Head' else 5):
            for i in sorted(frontier):
                if level==0 and name!='Head':continue
                v=me.vertices[i]
                points.append(v.co[:])
                normals.append(v.normal[:] if level else newN[list(ring).index(i)])
                refs.append((name,i,level))
            seen.update(frontier)
            frontier=set().union(*(adj[i] for i in frontier))-seen
    p=np.asarray(points)*(1255/1.70)
    normals=np.asarray(normals)
    for i,(name,j,level) in enumerate(refs):
        if name=='Head' and level>=13 or name=='Body' and level>=3:continue
        ds=np.sum((p-p[i])**2,axis=1)
        weight=np.exp(-.5*ds/(3.2**2))*np.clip(normals@normals[i],0,1)**2
        avg=weight@normals
        avg=avg/np.linalg.norm(avg)
        w=np.clip((13-level)/3.5 if name=='Head' else (3-level)/2.7,0,1)*.84
        normal=w*avg+(1.-w)*normals[i]
        target[(name,j)]=normal/np.linalg.norm(normal)
    for i,j in zip(idx['Head'],idx['Body']):target['Body',j]=target['Head',i]
    return target
