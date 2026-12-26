import bpy,sys,math,numpy as np
from mathutils import Quaternion,Vector
from pathlib import Path
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P.parent/'v2-color/src'))
from show import setview,prepare_camera,render
setview()
R=bpy.data.objects['IceQueen_Rig'];M='mixamorig:'
def turn(k,axis,deg):
 pb=R.pose.bones[k];q=pb.bone.matrix_local.to_quaternion()
 pb.rotation_mode='QUATERNION';pb.rotation_quaternion=q.inverted()@Quaternion(Vector(axis),math.radians(deg))@q
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
for name in ['Body','Hair','Head']:
 o=bpy.data.objects[name];assert len(o.data.polygons)==15000
 assert all(0<len(v.groups)<=4 and abs(sum(t.weight for t in v.groups)-1)<1e-5 for v in o.data.vertices)
def key(frame):
 for pb in R.pose.bones:
  if pb.name.startswith(M):pb.keyframe_insert(data_path='rotation_quaternion',frame=frame)
key(1)
for i in [1,2,3]:
 for s,p in [(1,'Left'),(-1,'Right')]:
  turn(M+p+'Arm',Y,s*([0,66,-52,35][i] if s==1 else [0,66,55,73][i]))
  turn(M+p+'ForeArm',Z,-s*[0,18,61,80][i])
  turn(M+p+'UpLeg',X,([0,0,-46,-68] if s==1 else [0,0,17,-43])[i])
  turn(M+p+'Leg',X,[0,0,51,93][i])
  for f in ['Index','Middle','Ring','Pinky','Thumb']:
   for j in range(1,4):turn(M+p+'Hand'+f+str(j),Y,s*[0,0,31,44][i]*(.45 if f=='Thumb' else 1))
 turn(M+'Head',Z,[0,18,-27,34][i])
 key(i*30+1)
 bpy.context.scene.frame_set(i*30+1)
 bpy.context.view_layer.update()
 print('follow',R.pose.bones['Skirt01.1'].rotation_euler.x)
 for name in ['Body','Hair']:
  o=bpy.data.objects[name];m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
  a,b=np.array([e.vertices[:] for e in m.edges]).T
  v=np.array([t.co[:] for t in o.data.vertices]);u=np.array([t.co[:] for t in m.vertices])
  r=np.linalg.norm(u[a]-u[b],axis=1)/np.maximum(.001,np.linalg.norm(v[a]-v[b],axis=1))
  ix=np.argsort(-r)[:3]
  print(i,name,np.percentile(r,[95,99,100]).round(2),v[a[ix]].round(3).tolist())
 for angle in [0,65]:
  prepare_camera(angle,3,(0,0,.86),2.04,(1100,1216));render(P/f'pose{i}_{angle}.png')

for pb in R.pose.bones:
 if pb.name.startswith(M):pb.rotation_quaternion=Quaternion()
key(121)
R.animation_data.action.name='Ice Queen | Fit check'
sc=bpy.context.scene
sc.frame_start=1;sc.frame_end=121;sc.frame_set(1)
for frame,name in [(1,'Rest'),(31,'Arms down'),(61,'Stride'),(91,'Knee lift'),(121,'Rest')]:sc.timeline_markers.new(name,frame=frame)
prepare_camera(0,2,(0,0,.86),2.04,(1180,1300))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Pose Test.blend'),compress=True)
