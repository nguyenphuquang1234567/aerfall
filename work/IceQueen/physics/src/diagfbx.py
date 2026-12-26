import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
keys=['Hair0.1','Hair0.2','Hair0.3','Hair0.4','Hair0.5','Hair3.4','RightSleeve1','RightSleeve2','RightSleeve3','RightSleeve4','RightDrape1','RightClearance','LeftLift','Skirt01.1','Skirt01.2']
def state(r):
 m={}
 bpy.context.scene.frame_set(61)
 for k in keys:
  pb=r.pose.bones[k];b=pb.bone
  mat=r.matrix_world@pb.matrix@b.matrix_local.inverted()@r.matrix_world.inverted()
  m[k]=(np.array(mat),b.use_connect,np.array(pb.location),pb.parent.name)
 return m
keys=[b.name for b in R.data.bones if b.parent];ref=state(R)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps=30
bpy.ops.import_scene.fbx(filepath=str(P/'IceQueen-Gentle.fbx'),anim_offset=0.)
r=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
t=state(r)
for k in keys:
 a,b,c,d=t[k]
 if np.max(abs(a-ref[k][0]))>.00001:print(k,b,d,'delta',np.round(a[:3,3]-ref[k][0][:3,3],3),np.abs(a[:3,:3]-ref[k][0][:3,:3]).max().round(4),'loc',c.round(3),ref[k][2].round(3))
