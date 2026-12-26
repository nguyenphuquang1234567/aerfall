from pathlib import Path
import sys,bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
from mathutils import Quaternion
d=bpy.data.objects['IQ · Deform']
drivers=d.animation_data.drivers
report={'cloth':{},'controls':{}}
for o in sc.objects:
 for m in o.modifiers:
  if m.type=='CLOTH':
   report['cloth'][o.name]=dict(vertices=len(o.data.vertices),faces=len(o.data.polygons),steps=m.settings.quality,pin=m.settings.vertex_group_mass,cache=[m.point_cache.frame_start,m.point_cache.frame_end],baked=m.point_cache.is_baked)
assert len(report['cloth'])==3
assert all(n.image.packed_file for k in objects for n in bpy.data.objects[k].data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE')
for i in range(1,80):sc.frame_set(i)
assert all(fc.driver.is_valid for fc in drivers)
print('live rig',len(R.pose.bones),'deformation rig',len(d.pose.bones),'blend drivers',len(drivers))
def points():
 return np.vstack([get(bpy.data.objects[n]) for n in objects])
on=points()
for p in ['Hair motion','Skirt motion','Sleeve motion']:
 R[p]=0.;R.update_tag();bpy.context.view_layer.update()
 delta=np.linalg.norm(points()-on,axis=1)*1.e3
 row={k:round(float(delta[vid==i].max()),4) for i,k in enumerate(labels) if np.any(vid==i) and np.max(delta[vid==i])>.01}
 report['controls'][p]=row
 print(p,row,flush=True)
 R[p]=1.;R.update_tag();bpy.context.view_layer.update()
 assert row
assert max(np.linalg.norm(points()-on,axis=1))<1.e-5
(P/'qa'/'sliders.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
