from pathlib import Path
import sys,bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from core import *
from mathutils.bvhtree import BVHTree
from collections import Counter,defaultdict
sc=bpy.context.scene
o=bpy.data.objects['Body']
print('cloth',[(ob.name,m.collision_settings.use_collision,m.collision_settings.use_self_collision) for ob in sc.objects for m in ob.modifiers if m.type=='CLOTH'],'colliders',[ob.name for ob in sc.objects for m in ob.modifiers if m.type=='COLLISION'])
groups=defaultdict(list);qstat=Counter();drop={}
bpy.data.objects['IceQueen_Rig'].data.pose_position='REST'
for f in [1]:
 if f%40==0:print(f,flush=True)
 sc.frame_set(f)
 m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data;m.calc_loop_triangles()
 t=np.empty((len(m.loop_triangles),3),'i');m.loop_triangles.foreach_get('vertices',t.ravel())
 v=np.empty(B.shape,'f');m.vertices.foreach_get('co',v.ravel())
 mask=a[t].max(1)>430
 vv=v.tolist();I=np.flatnonzero(mask);J=np.flatnonzero(~mask)
 def tr(ids):return BVHTree.FromPolygons(vv,t[ids].tolist(),all_triangles=True)
 b=tr(I);c=tr(J)
 for i,j in [(I[i],I[j]) for i,j in b.overlap(b) if i<j]+[(I[i],J[j]) for i,j in b.overlap(c)]:
  if not set(t[i]).isdisjoint(t[j]):continue
  u,w=sorted((i,j),key=lambda k:a[t[k]].mean())
  x,y=(float(a[t[k]].mean()) for k in [u,w]);side='L' if X[t[w]].mean()>0 else 'R'
  label='cloth' if x<430 else 'wrist' if x<485 else 'palm/fingers'
  groups[side+label].append((f,x,y,u//2,w//2))
  qstat[side,u//2,w//2]+=1
 for side,sign in [('L',1),('R',-1)]:
  palm=np.flatnonzero((X*sign>480)&(L==0))
  collar=np.flatnonzero((a[t].mean(1)<62)&(h[t].mean(1)<295))
  tree=tr(collar)
  md=min(tree.find_nearest(v[k])[3] for k in palm)*1000
  if md<drop.get(side,(1e4,0))[0]:drop[side]=(md,f)
print('collar',drop)
for g,l in groups.items():
 xx=np.array(l)
 print(g,len(set(xx[:,0])),xx.min(0),xx.max(0),max(l,key=lambda q:q[2]-q[1]))
print('top',qstat.most_common(12))
(P/'qa/wrist_rest.json').write_text(json.dumps({'collar_vertex_surface_mm':drop,'pairs':{g:np.array(l).tolist()for g,l in groups.items()}}))
