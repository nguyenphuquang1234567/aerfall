import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from verify import *
def patches(o,eps=.00020,both=False):
    bm=bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm,faces=bm.faces[:])
    bm.verts.ensure_lookup_table();bm.faces.ensure_lookup_table()
    bm.verts.index_update();bm.faces.index_update()
    verts=[v.co.copy() for v in bm.verts]
    tris=[tuple(v.index for v in f.verts) for f in bm.faces]
    N=[f.normal.copy() for f in bm.faces]
    bm.free()
    tree=BVHTree.FromPolygons(verts,tris,epsilon=0)
    out=[]
    for i,tri in enumerate(tris):
        a,b,c=(verts[j] for j in tri)
        cen=(a+b+c)/3
        n=N[i]
        for p in (cen,cen.lerp(a,.6),cen.lerp(b,.6),cen.lerp(c,.6)):
            for _,_,j,ds in tree.find_nearest_range(p,eps):
                if i==j or not set(tri).isdisjoint(tris[j]):continue
                m=N[j];dp=n.dot(m)
                if abs(dp if both else max(0,dp)) < .999:continue
                t,s,r=(verts[l] for l in tris[j])
                dist=m.dot(p-t)
                if qa_check._point_in_tri(p-dist*m,t,s,r,m):
                    out.append((tri,tris[j],np.array(m),dist,dp))
    return out
def separate(o,l,eps=.0002):
    v=np.array([a.co for a in o.data.vertices])
    orig=v.copy()
    for iteration in range(12):
        rec=patches(o,eps,both=True)
        print(o.name,'near contacts',len(rec))
        if not rec:break
        shifts=np.zeros_like(v);count=np.zeros((len(v),1))
        for f,g,m,d,dp in rec:
            a,b=list(f),list(g)
            # Offset same-facing plates and near-flat backs along the local normal.
            if iteration==0 and dp>0:print('detail', l[f[0]],l[g[0]],'gap mm',round(1000*d,4),np.round(v[a].mean(0)*1000,2))
            if abs(d)<1e-8:d=1e-7 if f<g else -1e-7
            delta=(1 if d>0 else -1)*m*(eps*1.35-abs(d))
            for inds,sgn in ((a,.5),(b,-.5)):
                shifts[inds]+=delta*sgn
                count[inds]+=1
        change=shifts/np.maximum(count,1.)
        # Limit the step on small eyelash and pupil details.
        v+=change
        o.data.vertices.foreach_set('co',v.astype(np.float32).ravel())
        o.data.update()
    print(o.name,'movement mm',np.max(np.linalg.norm(v-orig,axis=1))*1000)
if __name__=='__main__':
    oo=readstage('seated',1.7/1255)
    for p,o in oo.items():
        o.data.materials.append(bpy.data.materials.new(p))
        separate(o,np.load(root/'qa/seated'/f'{p}.npy'))
    verify(oo)
