"""Blender verification against the evaluated, triangulated saved file. Adjacent faces sharing a vertex or a welded neck boundary are exempt."""
import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
from stress import gen
from analyze import ptype
name=arg[0]
case=arg[1]
if case!='main':R.animation_data.action=sorted(bpy.data.actions,key=lambda a:a.name)[['main','mirror','stride','reach'].index(case)]
seam=[np.load(P.parent/('v2/qa/'+k+'_seam.npy')) for k in ['Body','Head']]
weld=np.arange(len(V));weld[seam[1]+offset[2]]=seam[0]
out=np.lib.format.open_memmap(P/'cache'/(name+'.npy'),mode='w+',dtype='f',shape=(121,len(V),3))
log={'frames':121,'bones':len(R.data.bones),'drivers':len(R.animation_data.drivers),'mesh':{},'neck_gap_mm':0.,'cross':{},'attachments':{},'internal':{},'unmatched':{},'frames_with_cross':[]}
oset=[bpy.data.objects[k] for k in objects]
for o in oset:
 m=o.data
 assert np.allclose(o.matrix_world,np.eye(4))
 assert len(m.polygons)==15000 and all(len(p.vertices)==4 for p in m.polygons)
 assert all(len(v.groups)>0 and len(v.groups)<=4 and abs(sum(q.weight for q in v.groups)-1)<1.e-5 for v in m.vertices)
 assert all(g.name in R.data.bones for g in o.vertex_groups)
 log['mesh'][o.name]=dict(quads=len(m.polygons),vertices=len(m.vertices),max_influences=max(len(v.groups) for v in m.vertices),packed=all(n.image.packed_file is not None for n in m.materials[0].node_tree.nodes if n.type=='TEX_IMAGE'))
base=None
for f in range(121):
 sc.frame_set(f+1)
 dg=bpy.context.evaluated_depsgraph_get()
 triangles=[]
 for i,o in enumerate(oset):
  m=o.evaluated_get(dg).data
  m.vertices.foreach_get('co',out[f,offset[i]:offset[i+1]].ravel())
  m.calc_loop_triangles()
  tq=np.empty((len(m.loop_triangles),3),'i')
  m.loop_triangles.foreach_get('vertices',tq.ravel())
  triangles.append(tq+offset[i])
 assert all(fc.driver.is_valid for fc in R.animation_data.drivers)
 v=out[f];assert np.isfinite(v).all()
 gap=float(np.linalg.norm(v[seam[0]]-v[seam[1]+offset[2]],axis=1).max()*1000)
 log['neck_gap_mm']=max(gap,log['neck_gap_mm'])
 tq=np.vstack(triangles)
 obj=BVHTree.FromPolygons(v.tolist(),tq.tolist(),all_triangles=True)
 x=np.asarray(obj.overlap(obj),dtype='i');x=x[x[:,0]<x[:,1]]
 ids=weld[tq[x]]
 x=x[~np.any(ids[:,0,:,None]==ids[:,1,None,:],axis=(1,2))]
 # exact region IDs for this triangulation, including non-planar quads
 a,b,c=vid[tq].T
 tid[:]=np.where(b==c,b,a)
 count=Counter()
 for i,j in x[tid[x[:,0]]!=tid[x[:,1]]]:
  k=ptype(i,j)
  if k:
   count[k]+=1
   log['cross'].setdefault(k,{})[f+1]=count[k]
 if count:log['frames_with_cross'].append(f+1)
 if f==0:
  log['rest_intersections']=len(x)
  base=set((i//2,j//2) for i,j in x)
  log['rest_topology_differences']=int((tq!=tri).any(axis=1).sum())
 # Report separately contacts across trim layers, at joints, and contacts inside each region
 new=np.asarray([(i,j) for i,j in x if (i//2,j//2) not in base and not ptype(i,j)],dtype='i').reshape(-1,2)
 if len(new):
  pts=out[0,tq[new]].mean(2)
  dist=np.linalg.norm(pts[:,0]-pts[:,1],axis=1)*1000
  for pair,r in zip(new,dist):
   k,l=pk(pair)
   row=log['internal' if k==l else 'attachments'].setdefault(k+'-'+l,{'max_rest_centroid_mm':0.,'peak_new_tri_pairs':0})
   if row['max_rest_centroid_mm']<r:
    row['max_rest_centroid_mm']=round(float(r),3);row['frame']=f+1
  for (k,l),num in Counter(map(pk,new)).items():
   row=log['internal' if k==l else 'attachments'][k+'-'+l]
   row['peak_new_tri_pairs']=max(num,row['peak_new_tri_pairs'])
 if count or f%15==0:print('live',name,f+1,dict(count),flush=True)
(P/'qa'/(name+'.json')).write_text(json.dumps(log,indent=2))
print('Done',name,len(log['frames_with_cross']),'frames failed.',log['neck_gap_mm'])
