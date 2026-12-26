from pathlib import Path
import sys,math,bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mathutils import Vector,Quaternion,Matrix
from math import radians, pi, sin, cos, sqrt, exp
from capture import *
M='mixamorig:'
X,Y,Z=(Vector(v) for v in [(1,0,0),(0,1,0),(0,0,1)])
sides=[(1,'Left'),(-1,'Right')]
def rot(axis,degrees):return Quaternion(axis,radians(degrees))
def center(u,mid,width):
 t=min(1,max(0,(u-mid)/width*.5+.5))
 return t**3*(10+t*(-15+6*t))
def phrase(u,start,stay,end,w=1):
 return center(u,start,w)*(1-center(u,end,w*stay))
def addloop(a):
 for layer in a.layers:
  for strip in layer.strips:
   for cb in strip.channelbags:
    for fc in cb.fcurves:
     for key in fc.keyframe_points:key.interpolation='BEZIER';key.handle_left_type='AUTO_CLAMPED';key.handle_right_type='AUTO_CLAMPED'
     if not fc.modifiers:fc.modifiers.new('CYCLES')
n=240;fps=30
def play():
 sc.render.fps=fps;sc.render.fps_base=1
 sc.frame_start=1;sc.frame_end=n;sc.frame_set(1)
 assert not R.animation_data.action
 bones=R.data.bones
 axis={b.name:b.matrix_local.to_quaternion() for b in bones}
 def turn(k,dq,f):
  key=M+k;b=R.pose.bones[key];b.rotation_mode='QUATERNION'
  b.rotation_quaternion=axis[key].inverted()@dq@axis[key]
  b.keyframe_insert('rotation_quaternion',frame=f,group=key)
 H=M+'Hips'
 for i in range(0,n+1,3):
  f=i+1;t=i/fps;u=2*pi*t/8
  breath=sin(2*u-.64);air=sin(2*u-.07)
  lift=phrase(t,1.86,1.28,4.62,1.18)
  glance=phrase(t,1.22,1.22,3.72,.87)
  returnlook=phrase(t,4.55,1.08,6.28,.87)
  rise=phrase(t,2.12,1.08,4.55,1.18)
  sway=sin(u-.66);shift=sin(u-.28)
  # Weight transfer. Two rigid leg segments solved against fixed ankle points.
  hips=rot(Z,1.75*sway)@rot(Y,1.7*shift)@rot(X,-.8)
  delta=Vector((.023*sway+.004*air,-.004*breath-.006*lift,-.0095+.0015*breath-.002*lift))
  turn('Hips',hips,f)
  pb=R.pose.bones[H]
  pb.location=axis[H].inverted()@delta;pb.keyframe_insert('location',frame=f,group=H)
  for sign,side in sides:
   hip,knee,ankle=[bones[M+side+j].head_local.copy() for j in ['UpLeg','Leg','Foot']]
   base=bones[H].head_local
   p=base+delta+hips@(hip-base)
   a=(knee-hip).length;b=(ankle-knee).length
   d=ankle-p;r=d.length;d.normalize();assert r<a+b
   guide=Vector((.045*sign,-1,0));v=(guide-d*guide.dot(d)).normalized()
   x=(a*a-b*b+r*r)/(2*r);joint=p+d*x+v*sqrt(max(0,a*a-x*x))
   thigh=(knee-hip).rotation_difference(joint-p)
   shin=(ankle-knee).rotation_difference(ankle-joint)
   turn(side+'UpLeg',hips.inverted()@thigh,f);turn(side+'Leg',thigh.inverted()@shin,f);turn(side+'Foot',shin.inverted(),f)
  twist=5.8*glance-6.4*returnlook+2.1*sin(u-.85)
  turn('Spine',rot(Y,-2.4*shift)@rot(Z,.25*twist),f)
  turn('Spine1',rot(X,.6-.88*breath)@rot(Y,-.9*sway)@rot(Z,.28*twist),f)
  turn('Spine2',rot(X,.24-.88*air+.45*lift)@rot(Z,.47*twist)@rot(Y,-1.12*lift+.35*air),f)
  turn('Neck',rot(Z,3.3*glance-3.4*returnlook)@rot(Y,.8*air),f)
  turn('Head',rot(Z,11.8*glance-10.4*returnlook+1.55*sin(u+.1))@rot(X,1.55+.86*air+3.7*lift-2.6*returnlook)@rot(Y,-3.5*glance+2.34*returnlook-.68*air),f)
  for sign,side in sides:
   hand=side=='Left'
   amt=lift if hand else 0
   sh=1.25*breath+2.7*amt
   turn(side+'Shoulder',rot(Z,-sign*(1.5+3.5*amt))@rot(Y,sign*((2.0 if hand else -2.4-3.55*lift)-sh)),f)
   drop=(73 if hand else 76)+1.9*sin(2*u+.31*sign)-17*amt+sign*.84*sway
   swing=-11.5-2.6*shift*sign-7.8*amt+1.25*breath
   turn(side+'Arm',rot(X,swing)@rot(Y,drop*sign),f)
   elbow=(29 if hand else 19)+1.9*breath+sign*2.1*sway+37*amt
   turn(side+'ForeArm',rot(Z,-sign*elbow)@rot(X,-sign*(4+21*amt)),f)
   turn(side+'Hand',rot(Y,sign*(4-16*rise+1.6*air))@rot(Z,sign*(-4.3+7*rise+1.8*shift))@rot(X,-sign*(11*rise+1.4*breath)),f)
   for digit,angle in [('Index',10),('Middle',14),('Ring',18),('Pinky',21),('Thumb',8)]:
    for j,w in enumerate((.86,1,.78),1):
     turn(side+'Hand'+digit+str(j),rot(Y,sign*w*(angle*(1-(.68*rise if hand else .03*sway))+1.2*breath)),f)
 a=R.animation_data.action;a.name='Ice Queen | Soft breeze';addloop(a)
 sc.timeline_markers.clear()
 for k,tag in [(1,'Breathe'),(58,'Turn'),(100,'Lift'),(157,'Return'),(202,'Settle')]:sc.timeline_markers.new(tag,frame=k)
 sc.render.filepath='//renders/IceQueen_'
 sc.frame_set(1);bpy.context.view_layer.update()
 if sc.camera:
  sc.camera.location=(0,-4,.86);sc.camera.rotation_euler=(pi/2,0,0);sc.camera.data.ortho_scale=1.95
  sc.render.resolution_x=1600;sc.render.resolution_y=1760
 bpy.context.preferences.filepaths.save_version=0
if __name__=='__main__':
 play();bpy.ops.wm.save_as_mainfile(filepath=str(P/'cache'/'base.blend'),compress=True)
 capture('base',range(1,n+2))
