import bpy,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
expected=np.load(P/'cache/nmain.npy',mmap_mode='r')
res={}
R.show_in_front
print('STATUS',R.animation_data.action,'fps',sc.render.fps,'groups',[(c.name,c.is_visible) for c in R.data.collections])
print('RIG',len(R.data.bones),len(R.animation_data.drivers),R.show_in_front,'textures',[(a.name,bool(a.packed_file)) for a in bpy.data.images if a.type=='IMAGE'])
print('hierarchy',[(b.name,b.parent.name if b.parent else None) for b in R.data.bones if b.name in ['mixamorig:LeftArm','mixamorig:RightArm','mixamorig:LeftShoulder','RightSleeve1']])
for o in [bpy.data.objects[k] for k in objects]:
 assert np.allclose(o.matrix_world,np.eye(4))
 assert len(o.data.uv_layers)>0
for key in ['skirt','bag','sleeveR','sleeveL','legL','legR','garterL','garterR','belts','bootR','bootL']:
 ids=np.flatnonzero(reg==key)
 o=bpy.data.objects['Body']
 names={o.vertex_groups[g.group].name for i in ids for g in o.data.vertices[int(i)].groups if g.weight>.001}
 unrelated=[]
 for k in names:
  if key in ['skirt','bag','belts']:
   if any(n in k for n in ['Hand','Leg','Arm','Sleeve','Drape']):unrelated.append(k)
  if key.startswith('sleeve'):
   if any(n in k for n in ['Foot','Leg','Hips','Skirt','Finger','Thumb','Pinky','Middle','Index','Ring']):unrelated.append(k)
  if key.startswith(('leg','garter','boot')):
   if any(n in k for n in ['Arm','Sleeve','Hand','Skirt','Pouch','Drape']):unrelated.append(k)
 print(key,sorted(names),'unrelated',unrelated)
 res[key]=dict(vertex_count=len(ids),bones=sorted(names),unrelated=unrelated)
for f in [1,61,121]:
 sc.frame_set(f)
 v=np.vstack([get(bpy.data.objects[k]) for k in objects])
 assert np.max(abs(v-expected[0]))<1.e-5
assert R.animation_data.action is None
assert all(d.driver.is_valid for d in R.animation_data.drivers)
print('Master rest and driver check OK')
(P/'qa'/'regions.json').write_text(json.dumps(res,indent=2))
