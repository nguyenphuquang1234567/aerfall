import bpy,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from core import *
from mathutils.kdtree import KDTree
v=np.load(P/'cache/final.npy',mmap_mode='r')
report={}
for file in sorted([*P.glob('*.fbx'),*P.glob('*.glb')]):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 sc=bpy.context.scene;sc.render.fps=30
 if file.suffix=='.fbx':bpy.ops.import_scene.fbx(filepath=str(file),anim_offset=0.)
 else:bpy.ops.import_scene.gltf(filepath=str(file))
 arm,=[o for o in sc.objects if o.type=='ARMATURE']
 num=241
 data=report[file.name]=dict(bones=len(arm.data.bones),frames=num,objects={},actions=[list(a.frame_range[:]) for a in bpy.data.actions])
 assert len(arm.data.bones)==170
 assert (len(bpy.data.actions)>0)==(num>1)
 meshes=[bpy.data.objects[key] for key in objects if key in bpy.data.objects]
 assert len(meshes)==(2 if 'NoHair' in file.name else 3)
 maps={};maximum={}
 for o in meshes:
  assert o.find_armature()==arm
  assert all(abs(sum(t.weight for t in p.groups)-1.)<1.e-4 for p in o.data.vertices)
  images=[list(n.image.size) for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE']
  assert [4096,4096] in images
  data['objects'][o.name]={'vertices':len(o.data.vertices),'faces':len(o.data.polygons),'textures':images}
 for f in range(num):
  sc.frame_set(f+int(round(data['actions'][0][0])))
  for o in meshes:
   oo=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
   pts=np.empty((len(oo.data.vertices),3),'f');oo.data.vertices.foreach_get('co',pts.ravel())
   mat=np.array(oo.matrix_world,dtype='f')
   pts=pts@mat[:3,:3].T+mat[:3,3]
   if f==0:
    i=objects.index(o.name);sub=v[0,offset[i]:offset[i+1]]
    if len(pts)==len(sub) and np.max(abs(pts-sub))<1.e-4:idx=np.arange(len(pts))+offset[i]
    else:
     tree=KDTree(len(sub))
     for n,p in enumerate(sub):tree.insert(p,n+int(offset[i]))
     tree.balance()
     idx=np.asarray([tree.find(p)[1] for p in pts])
    maps[o.name]=idx;maximum[o.name]=0.
    data['objects'][o.name]['matched_unique']=len(np.unique(idx))
   err=np.linalg.norm(pts-v[f,maps[o.name]],axis=1)*1000
   m=float(err.max())
   if m>maximum[o.name]:
    data['objects'][o.name]['peak_frame']=f+1
    data['objects'][o.name]['p99_at_peak_mm']=round(float(np.percentile(err,99)),6)
   maximum[o.name]=max(maximum[o.name],m)
 for name,k in maximum.items():data['objects'][name]['max_error_mm']=round(k,6)
 print('roundtrip',file.name,data['actions'],maximum,flush=True)
(P/'qa'/'roundtrip.json').write_text(json.dumps(report,indent=2))
