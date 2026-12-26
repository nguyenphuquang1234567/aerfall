import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from pose import *
key=arg[0]
sim=np.load(P/'cache'/(key+'-rig.npz'))
mats=sim['mats'].astype('d')
assert len(mats)==241
names=list(sim['names'])
sc.frame_set(1)
R.animation_data_clear()
for b in R.pose.bones:
 for c in list(b.constraints):b.constraints.remove(c)
 b.matrix_basis=Matrix.Identity(4);b.rotation_mode='QUATERNION'
for k in ['Sleeve clearance','Skirt follow']:
 if k in R:del R[k]
# FBX readers may connect collinear bone pivots and then ignore translation keys.
# Preserve skin matrices exactly, including every pivot, while tilting the secondary bone tips.
bind0=np.array([np.array(R.data.bones[k].matrix_local) for k in names])
bpy.context.view_layer.objects.active=R;R.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for b in R.data.edit_bones:
 if not b.parent or not (b.name.startswith(('Hair','Skirt')) or b.name.endswith('Lock3')):continue
 if (b.head-b.parent.tail).length<.0001:
  b.parent.tail.x+=.00175 if b.parent.head.x>=0 else -.00175
bpy.ops.object.mode_set(mode='OBJECT')
bind1=np.array([np.array(R.data.bones[k].matrix_local) for k in names])
assert np.max(np.abs(bind1[:,:3,3]-bind0[:,:3,3]))<1.e-6
mats=mats@np.linalg.inv(bind0)@bind1
mats[-1]=mats[0]
for idx,name in enumerate(names):
 b=R.pose.bones[name];bone=b.bone
 bind=np.array(bone.matrix_local)
 if b.parent:
  par=names.index(b.parent.name)
  local_rest=np.linalg.inv(np.array(b.parent.bone.matrix_local))@bind
  mtx=np.linalg.inv(local_rest)@np.linalg.inv(mats[:,par])@mats[:,idx]
 else:mtx=np.linalg.inv(bind)@mats[:,idx]
 qprev=Quaternion()
 for frame,mat in enumerate(mtx,1):
  q=Matrix(mat.tolist()).to_quaternion().normalized()
  if q.dot(qprev)<0:q.negate()
  qprev=q
  b.rotation_quaternion=q;b.keyframe_insert('rotation_quaternion',frame=frame,group=name)
  if np.max(abs(mtx[:,:3,3]))>5.e-7:
   b.location=Vector(mat[:3,3]);b.keyframe_insert('location',frame=frame,group=name)
a=R.animation_data.action;a.name='Ice Queen | Gentle breeze | 8s'
for lay in a.layers:
 for strip in lay.strips:
  for bag in strip.channelbags:
   for curve in bag.fcurves:
    for kp in curve.keyframe_points:kp.interpolation='LINEAR'
    curve.modifiers.new('CYCLES')
sc.sync_mode='FRAME_DROP';sc.name='Ice Queen  |  Gentle breeze'
sc.frame_start=1;sc.frame_end=240;sc.frame_set(1)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active
  sp.overlay.show_overlays=False;sp.shading.background_type='WORLD'
  sp.shading.show_object_outline=False
  sp.region_3d.view_perspective='ORTHO'
  sp.region_3d.view_distance=2.08;sp.region_3d.view_location=(0,0,.85)
  sp.region_3d.view_rotation=Quaternion((1,0,0),pi/2)
  sp.shading.light='FLAT';sp.shading.color_type='TEXTURE';sp.shading.show_cavity=True
sc.frame_set(1);bpy.context.view_layer.update()
print('action',a.name,len(names),sc.render.fps,'fps')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Ice Queen - Gentle.blend'),compress=True)
