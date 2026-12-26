from base import *
import xatlas,shapely
from collections import defaultdict
import scipy.sparse as sp
def det2(pts):
 a,b,c=pts.transpose(1,0,2)
 return (b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1])
def adj(m):
    e=defaultdict(list)
    for i,q in enumerate(m.q.tolist()):
        for a,b in zip(q,q[1:]+q[:1]):e[min(a,b),max(a,b)].append(i)
    return np.array([t for t in e.values() if len(t)==2]).T
def overlap(t):
    shapes=shapely.polygons(t.astype('d'))
    it,jt=shapely.STRtree(shapes).query(shapes)
    keep=it<jt
    a,b=it[keep],jt[keep]
    keep=shapely.relate_pattern(shapes[a],shapes[b],'T********')
    return np.c_[a[keep],b[keep]]
def charts(m):
    q,t,v=m.q,m.t,m.v
    assert np.all(t[:,0]//4==np.repeat(np.arange(len(q)),2))
    a,b=adj(m)
    area=np.linalg.norm(np.cross(m.xyz[:,1]-m.xyz[:,0],m.xyz[:,2]-m.xyz[:,0]),axis=1).reshape(-1,2)
    norm=m.normal.reshape(-1,2,3)
    N=unit((area[:,:,None]*norm).sum(1))
    meet=(N[a]*N[b]).sum(1)>.36
    nb=[[] for _ in q]
    for i,j in np.c_[a[meet],b[meet]]:
        nb[i].append(j);nb[j].append(i)
    ids=np.full(len(q),-1)
    order=np.argsort(-area.sum(1))
    grow=np.zeros_like(N)
    for i,idx in enumerate(nb):
        grow[i]=N[i]+N[idx].sum(0)*.5
    grow=unit(grow)
    ct=0
    if m.name=='Head':
        # Give the central face an uninterrupted front projection wherever possible.
        p=m.center.reshape(-1,2,3).mean(1)
        region=(p[:,2]>25)&(m.l[q[:,0]]==0)&(np.min(norm[:,:,2],1)>.29)
        ids[region]=0
        ct+=1
    for i in order:
        if ids[i]>=0:continue
        d=grow[i]
        ids[i]=ct
        queue=[i]
        for j in queue:
            for k in nb[j]:
                if ids[k]==-1 and min(norm[k]@d)>.455:ids[k]=ct;queue.append(k)
        ct+=1
    def split(ids):
        keep=ids[a]==ids[b]
        _,ids=sp.csgraph.connected_components(sp.csr_matrix((np.ones(keep.sum()),(a[keep],b[keep])),shape=(len(q),len(q))),directed=False)
        return ids
    ids=split(ids)
    def project(ids):
        K=int(max(ids))+1
        axis=np.zeros((K,3))
        np.add.at(axis,ids,N*area.sum(1,keepdims=True)**.5)
        axis=unit(axis)
        if m.name=='Head':
            axis[np.unique(ids[region])]=[0,0,1]
        dx=unit(np.cross(np.eye(3)[np.argmin(abs(axis),axis=1)],axis))
        dy=np.cross(axis,dx)
        pts=v[q].astype('d')
        uvs=pts@np.stack([dx,dy],axis=-1)[ids]
        return uvs.reshape(-1,2)
    for r in range(4):
        uv=project(ids)
        if r>0 and m.name=='Head':
            region=region&(np.bincount(ids)[ids]>1)
            uv=project(ids)
        bad=np.unique(np.where(det2(uv[t])<.245*area.ravel())[0]//2)
        bad=bad[np.bincount(ids)[ids[bad]]>1]
        if len(bad):
            ids[bad]=np.arange(len(bad))+max(ids)+1
            ids=split(ids);continue
        break
    def aligned():
        uv=project(ids).reshape(-1,4,2)
        for j in np.where(np.bincount(ids)[ids]==1)[0]:
            d=unit(norm[j].mean(0))
            dx=unit(np.cross(np.eye(3)[np.argmin(abs(d))],d))
            dy=np.cross(d,dx)
            uv[j]=v[q[j]] @ np.stack([dx,dy],axis=-1)
        return uv.reshape(-1,2)
    for r in range(14):
        uv=aligned()
        inv=det2(uv[t])<1e-8
        if inv.any():print('INV',np.sum(inv))
        shift=np.array([ids%48,ids//48]).T.astype('d')*5000
        hits=overlap(np.round(uv[t],6)+np.repeat(shift,2,axis=0)[:,None])

        print(m.name,r,ids.max()+1,'charts, overlapping',len(hits),flush=True)
        if not len(hits):break
        # Merge smooth adjacent faces, prohibiting the union of pairs intersecting under this projection.
        conflicts=[set() for _ in q]
        for i,j in hits//2:
            if i!=j: conflicts[i].add(j);conflicts[j].add(i)
        label=np.arange(len(q))
        parts=[set([i]) for i in label]
        keep=ids[a]==ids[b]
        ii=np.flatnonzero(keep)
        seq=ii[np.argsort(-np.sum(N[a[ii]]*N[b[ii]],1))]
        for edge in seq:
            i,j=label[a[edge]],label[b[edge]]
            if i==j:continue
            if len(parts[i])<len(parts[j]):i,j=j,i
            if conflicts[i].isdisjoint(parts[j]):
                for k in parts[j]:label[k]=i
                parts[i].update(parts[j]);conflicts[i].update(conflicts[j])
        ids=split(label)
        bad=np.unique(np.where(det2(aligned()[t])<.17*area.ravel())[0]//2)
        if len(bad):
            ids[bad]=np.arange(len(bad))+max(ids)+1
            ids=split(ids)
    assert not inv.any() and not len(hits)
    factor=np.bincount(ids,weights=area.sum(1))/np.maximum(np.bincount(ids,weights=det2(uv[t]).reshape(-1,2).sum(1)),1e-14)
    gain=np.ones(len(factor))
    if m.name=='Head':
        z=m.center.reshape(-1,2,3).mean(1)
        gain[:]=.66
        gain[np.unique(ids[(z[:,2]>44)&(z[:,1]<1182)])]=1.55
        gain[np.unique(ids[m.l[q[:,0]]!=0])]=1.88
    if m.name=='Hair':
        gain[np.unique(ids[m.l[q[:,0]]==3])]=2.
    if m.name=='Body':
        gain[np.unique(ids[np.isin(m.l[q[:,0]],[27,29,39,43,49,6,52,22,16,36,21,28])])]=1.55
    weights=np.sqrt(factor)*gain
    uv*=np.repeat(weights[ids],4)[:,None]
    # each independent chart has a separate welded vertex set
    idv,inv=np.unique(np.c_[ids.repeat(4),q.ravel()],axis=0,return_inverse=True)
    flat=inv.ravel()
    pts=np.empty((len(idv),2),'f');pts[flat]=uv
    return ids,pts,flat
def pack(name):
    m=Mesh(name)
    ids,pts,flat=charts(m)
    tex=xatlas.Atlas()
    tex.add_uv_mesh(pts,flat[m.t].astype('uint32'),np.repeat(ids,2).astype('uint32')[:,None])
    opt=xatlas.PackOptions()
    opt.resolution=4096
    opt.padding=10
    opt.rotate_charts=False
    opt.bilinear=True
    tex.generate(pack_options=opt)
    mapping,tris,uv=tex[0]
    print(name,tex.chart_count,tex.width,tex.height,tex.utilization,flush=True)
    assert np.array_equal(mapping[tris],flat[m.t])
    out=np.zeros((len(flat),2),np.float32)
    out[m.t]=uv[tris]
    assert np.allclose(out[m.t],uv[tris],atol=.0000001)
    # a small gutter around the outer edge
    out=(out-.5)*.993+.5
    hits=overlap(out[m.t])
    print('hits',len(hits),'zero',(abs(det2(out[m.t]))<1e-12).sum(), 'flipped',(det2(out[m.t])<0).sum(),'usage',abs(det2(out[m.t])).sum()/2,flush=True)
    assert len(hits)==0
    np.savez(P/'cache'/(name+'-uv.npz'),uv=out,chart=ids)
if __name__=='__main__':
 for name in sys.argv[1:]:pack(name)
