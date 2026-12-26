import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
from mathutils import Vector,Quaternion
from math import radians
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
M='mixamorig:'
def q(a,n):return Quaternion(Vector(a),radians(n))
def turn(k,t,frame):
 pb=R.pose.bones[M+k];ref=pb.bone.matrix_local.to_quaternion()
 pb.rotation_mode='QUATERNION';pb.rotation_quaternion=ref.inverted()@t@ref
 pb.keyframe_insert(data_path='rotation_quaternion',frame=frame)
def pose(f,l,r,yaw=0,wrist=0,pitch=0,twist=0,lean=0,sway=0):
 for sign,p,arr in [(1,'Left',l),(-1,'Right',r)]:
  arm,fore,thigh,knee=arr[:4]
  swing,openleg,toe=(arr[4:]+[0]*3)[:3]
  turn(p+'Arm',q(X,swing)@q(Y,sign*arm),f)
  turn(p+'ForeArm',q(Z,-sign*fore),f)
  turn(p+'UpLeg',q(Y,-sign*openleg)@q(X,thigh),f)
  turn(p+'Leg',q(X,knee),f)
  turn(p+'Foot',q(X,toe),f)
  for digit in ['Index','Middle','Ring','Pinky','Thumb']:
   for j in range(1,4):turn(p+'Hand'+digit+str(j),q(Y,sign*wrist*(.45 if digit=='Thumb' else 1)),f)
 turn('Head',q(Z,yaw)@q(X,pitch),f)
 turn('Spine2',q(Z,twist)@q(X,lean)@q(Y,sway),f)
def gen(kind,R=R,sc=sc):
 sc.frame_set(1);R.animation_data.action=None
 for pb in R.pose.bones:
  if pb.name.startswith(M):pb.rotation_quaternion=Quaternion()
 sc.timeline_markers.clear()
 base=[0,0,0,0];pose(1,base,base);pose(121,base,base)
 if kind=='mirror':
  pose(31,[66,18,0,0],[66,18,0,0],-18)
  pose(61,[55,61,17,51],[-52,61,-46,51],27,31)
  pose(91,[73,80,-43,93],[35,80,-68,93],-34,44)
 elif kind=='stride':
  neutral=[78,18,0,0]
  fast=[76,11,-28,14,15,4,5]
  back=[72,34,19,38,-20,5,8]
  high=[77,24,-35,59,7,4,-9]
  pose(16,neutral,neutral,0,20)
  pose(31,fast,back,15,27,-6,-9,-4)
  pose(46,[77,20,1,5,0,2],high,9,26,0,-3,-2)
  pose(61,back,fast,-15,27,6,9,-4)
  pose(76,high,[77,20,1,5,0,2],-9,26,0,3,-2)
  pose(91,fast,back,15,27,-6,-9,-4)
  pose(106,neutral,neutral,0,20)
 elif kind=='reach':
  pose(31,[-75,28,-18,26,0,9],[82,15,-18,24,0,9],40,36,9,12,5)
  pose(61,[37,48,-50,77,-16,14],[37,48,-50,77,-16,14],0,8,-10,0,-12)
  pose(91,[82,15,-18,24,0,9],[-75,28,-18,26,0,9],-40,36,9,-12,5)
 R.animation_data.action.name='Ice Queen | '+kind
 sc.frame_set(1);bpy.context.view_layer.update()
if __name__=='__main__':gen(arg[1]);capture(arg[0],range(1,122))
