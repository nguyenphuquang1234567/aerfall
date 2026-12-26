from pathlib import Path
import sys,bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from core import *
from analyze import ptype
from collections import Counter
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
ref=np.load(P/'cache/final.npy',mmap_mode='r')
seam=[np.load(P.parent/('v2/qa/'+k+'_seam.npy')) for k in ['Body','Head']]
weld=np.arange(len(V));weld[seam[1]+offset[2]]=seam[0]
path=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.fps=30
if path.suffix=='.fbx':bpy.ops.import_scene.fbx(filepath=str(path),anim_offset=0.)
else:bpy.ops.import_scene.gltf(filepath=str(path))
ids={};out={}
for f in range(241):
 sc.frame_set(f+int(round(bpy.data.actions[0].frame_range[0])))
 dg=bpy.context.evaluated_depsgraph_get()
 coords=[];ts=[];ns=[];k=0
 for i,o in enumerate(objects):
  ob=bpy.data.objects[o].evaluated_get(dg);m=ob.data
  pts=np.empty((len(m.vertices),3),'f')
  m.vertices.foreach_get('co',pts.ravel())
  mat=np.array(ob.matrix_world,dtype='f')
  pts=pts@mat[:3,:3].T+mat[:3,3]
  if f==0:
   sub=ref[0,offset[i]:offset[i+1]]
   tree=KDTree(len(sub))
   for n,p in enumerate(sub):tree.insert(p,n+int(offset[i]))
   tree.balance()
   ids[o]=np.array([tree.find(p)[1] for p in pts])
  ns.append(ids[o])
  m.calc_loop_triangles()
  tq=np.empty((len(m.loop_triangles),3),'i')
  m.loop_triangles.foreach_get('vertices',tq.ravel())
  ts.append(tq+k);coords.append(pts);k+=len(pts)
 v=np.vstack(coords);tq=np.vstack(ts);idmap=np.hstack(ns)
 obj=BVHTree.FromPolygons(v.tolist(),tq.tolist(),all_triangles=True)
 x=np.asarray(obj.overlap(obj),dtype='i');x=x[x[:,0]<x[:,1]]
 orig=idmap[tq];w=weld[orig[x]]
 x=x[~np.any(w[:,0,:,None]==w[:,1,None,:],axis=(1,2))]
 a,b,c=vid[orig].T
 tid[:]=np.where(b==c,b,a)
 count=Counter()
 for i,j in x[tid[x[:,0]]!=tid[x[:,1]]]:
  key=ptype(i,j)
  if key:count[key]+=1
 if count:out[f+1]=dict(count)
print('Reimported',path.name,'frames with cross',len(out),list(out.items())[:4])
(P/'qa'/('baked'+path.suffix+'.json')).write_text(json.dumps(dict(frames=241,cross=out),indent=2))
