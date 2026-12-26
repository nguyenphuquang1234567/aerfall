import bpy, numpy as np, json, hashlib
from pathlib import Path as P
from collections import Counter
p=P(__file__).resolve().parents[1]
s=1.7/1255
meta={}
for name in ['Body','Head','Hair']:
 o=bpy.data.objects[name];m=o.data
 v=np.array([o.matrix_world@u.co for u in m.vertices])[:,[0,2,1]]*[1,1,-1]/s
 lab=np.load(p.parent/('v2/qa/geo/'+name+'.npy'))
 q=np.array([f.vertices[:] for f in m.polygons],np.int32)
 assert q.shape==(15000,4) and len(lab)==len(v)
 n=np.array([u.vector[:] for u in m.corner_normals])[:,[0,2,1]]*[1,1,-1]
 t=np.array([f.loops[:] for f in m.loop_triangles],np.int32)
 assert (lab[q].ptp(1)==0).all() if hasattr(lab[q],"ptp") else (np.ptp(lab[q],axis=1)==0).all()
 meta[name]=dict(geometry=hashlib.sha256((v*s).astype('f').tobytes()+q.tobytes()).hexdigest(),verts=len(v),faces=len(q),tris=len(t),groups=[g.name for g in o.vertex_groups])
 np.savez(p/'cache'/(name+'.npz'),v=v,q=q,t=t,n=n,l=lab)
 print(name,meta[name]['groups'])
 for k in np.unique(lab):
    a=v[lab==k]
    print(int(k),len(a),' '.join('%4d..%4d'%(b.min(),b.max()) for b in (a[:,0],1282-a[:,1],a[:,2])))
meta['source_sha256']=hashlib.sha256(P(bpy.data.filepath).read_bytes()).hexdigest()
(p/'qa'/'original.json').write_text(json.dumps(meta,indent=2))
