import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from core import *
from mathutils import Vector,Quaternion
import math
from capture import capture,R,sc,arg
from collections import Counter
from math import radians
M='mixamorig:'
H=M+'Hips';C=M+'Spine2';D=M+'Head'
def ramp(x,l,r):
 t=np.clip((x-l)/(r-l),0,1);return t*t*(3-2*t)
def pt(x,h,d):return Vector((s*x,-s*d,s*(1282-h)))
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=R;R.select_set(True)
sc.frame_set(1)
for fc in list(R.animation_data.drivers):R.driver_remove(fc.data_path,fc.array_index)
bpy.ops.object.mode_set(mode='EDIT')
arm=R.data;E=arm.edit_bones
def bone(key,parent,xyz,t,group,axis=(1,0,0)):
 b=E.new(key);b.head=pt(*xyz);b.tail=pt(*t);b.parent=E[parent]
 b.align_roll(Vector(axis).cross(b.tail-b.head))
 arm.collections[group].assign(b)
 return key
for side,sign in [('Left',1),('Right',-1)]:
 for j,k in enumerate(['Arm','ForeArm']):
  tag=bone(side+'Drape'+str(j),M+side+k,(sign*273,307,-7),(sign*452,321,2),'Sleeves',(0,0,sign))
 E[side+'Sleeve1'].parent=E[side+'Drape1']
 E[side+'Lock1'].parent=E[C]
for i in range(7):
 E['Hair%d.1'%i].parent=E[C]
for i in range(12):
 b=E['Skirt%02d.1'%i]
 # local X horizontal; Z points forward in Blender +Y
 b.tail=b.head+Vector((0,0,-.083));b.align_roll(Vector((0,1,0)))
bpy.ops.object.mode_set(mode='OBJECT')
def driver(key,idx,expr,source,prop='rotation_euler'):
 pb=R.pose.bones[key];pb.rotation_mode='XYZ'
 dr=pb.driver_add(prop,idx).driver
 for var,(k,tpe) in source.items():
  if var not in expr:continue
  v=dr.variables.new();v.name=var
  if not k:
   v.type='SINGLE_PROP';v.targets[0].id=R;v.targets[0].data_path='["'+tpe+'"]'
  else:
   v.type='TRANSFORMS';t=v.targets[0];t.id=R;t.bone_target=k;t.transform_space='LOCAL_SPACE';t.transform_type='ROT_'+tpe
 dr.expression=expr
def move(key,terms,src):
 # translation expressed in armature space
 rot=np.array(R.data.bones[key].matrix_local.to_3x3())
 for i in range(3):
  expr='+'.join(f'{float(rot[j,i]*s):.9f}*({term})' for j,term in enumerate(terms) if term and abs(rot[j,i])>.00001)
  if expr:driver(key,i,expr,src,'location')
sources={'l':(M+'LeftUpLeg','X'),'r':(M+'RightUpLeg','X'),'f':(None,'Skirt follow')}
for side,sgn in [('Left',1),('Right',-1)]:
 src1={'u':(M+side+'Arm','Z'),'e':(M+side+'ForeArm','X')}
 for j in range(2):
  expr=f'{sgn}*min(2.27,max(0,{sgn}*u)*5.65)'
  driver(side+'Drape'+str(j),1,expr,src1)
  # lift the envelope clear of the hip as the forearm comes in.
  k=side+'Drape'+str(j)
  move(k,[f'{sgn}*{[20,34][j]}*max(0,{sgn}*u)',f'{[9,30][j]}*max(0,{sgn}*u)',f'{[6,25][j]}*max(0,{sgn}*u)'],src1)
  R.data.bones[side+'Drape'+str(j)].color.palette='THEME03'
for i in range(12):
 idx=min(i,12-i);sign=1 if i<6 else -1
 side='l' if i<6 else 'r'
 key='Skirt%02d.1'%i
 b=R.data.bones[key];x0,y0,z0=np.array(b.head_local)/s
 if idx<3:
  amt='min(0,l,r)' if i==0 else 'min(0,'+side+')'
  gain=[.94,.97,.86][idx]
 elif idx>3:
  amt='max(0,l,r)' if i==6 else 'max(0,'+side+')'
  gain=[.8,.9,.97][idx-4]
 else:
  amt=side;gain=.27
 angle=f'(f*{gain}*{amt})'
 driver(key,0,angle,sources)
 # Counter offset from hem hinges, and spread the side panels as the thigh comes through.
 r0=round(y0+9,3);z=round(z0-(1282-520),3)
 ax=[0,13,32,31,18,8,0][idx]*sign
 move(key,[f'{ax}*abs({angle})' if ax else None,f'{r0}*(cos({angle})-1)-{z}*sin({angle})+15*{angle}',f'{r0}*sin({angle})+{z}*(cos({angle})-1)'],sources)
move('Pouch',['60*max(0,-l)*f','-67*max(0,-l)*f','24*max(0,-l)*f'],sources)
for j in range(7):
 key='Hair%d.1'%j
 move(key,[None,'220*max(0,l,r)',None],sources)
def blend(a,b,f):
 if isinstance(a,str):a={a:1.}
 if isinstance(b,str):b={b:1.}
 if f<=0:return a
 if f>=1:return b
 return {k:(1-f)*a.get(k,0)+f*b.get(k,0) for k in a.keys()|b.keys()}
def assign(o,i,new):
 norm=sum(v for v in new.values() if v>=.01)
 assert norm>0
 for g in [t.group for t in o.data.vertices[i].groups]:o.vertex_groups[g].remove([i])
 for k,v in new.items():
  if v<.01:continue
  group=o.vertex_groups.get(k) or o.vertex_groups.new(name=k)
  group.add([i],float(v/norm),'REPLACE')
def chain(t,keys,centers):
 if t<=centers[0]:return {keys[0]:1}
 for i in range(1,len(keys)):
  if t<centers[i]:return blend(keys[i-1],keys[i],ramp(t,centers[i-1],centers[i]))
 return {keys[-1]:1}
def modify():
 for name in ['Body','Hair']:
  o=bpy.data.objects[name];B,T,L,Q=data[name]
  for idx,((x,y,z),g) in enumerate(zip(B/s,L)):
   a=abs(x);h=1282-z;d=-y
   side='Left' if x>=0 else 'Right'
   if name=='Hair':
    if g in [2,3,4,8,10,16,17,18] or h<165:continue
    if d>31 or g in [7,12]:
     w=chain(h,[D]+[side+'Lock'+str(j) for j in range(1,4)],[199,245,285,362])
    else:
     w0=np.interp(h,[180,259,380,497,592,659],[76,103,185,256,288,258])
     j=max(0,min(6,3+3*x/w0));lo=int(j)
     def hw(i):return chain(h,[D]+['Hair%d.%d'%(i,k) for k in range(1,6)],[195,246,317,442,548,630])
     w=blend(hw(lo),hw(min(6,lo+1)),j-lo)
    assign(o,idx,w)
   elif reg[idx].startswith('sleeve') and a>151:
    cuff=ramp(a,157,232)*ramp(a,448,411)
    if g in [2,3,55,56]:continue
    bend=ramp(a,215,291)
    normal=blend(M+side+'Arm',M+side+'ForeArm',bend)
    roll=blend(side+'Drape0',side+'Drape1',bend)
    sleeve=chain(h,[side+'Drape1']+[side+'Sleeve'+str(j) for j in range(1,5)],[308,367,435,520,574])
    w=blend(blend(normal,roll,cuff),sleeve,ramp(h,325,403)*ramp(a,206,252))
    assign(o,idx,dict(sorted(w.items(),key=lambda kv:-kv[1])[:4]))
   elif g==10 and h<665:
    fac=ramp(h,508,601)*ramp(h,662,631)
    o.data.vertices[idx].co.x*=1-.126*fac
    o.data.vertices[idx].co.y*=1-.08*fac
   elif reg[idx]=='skirt':
    angle=math.atan2(x,d-6)*6/math.pi%12
    j=int(angle)
    def w(i):
     return chain(h,[H]+['Skirt%02d.%d'%(i,k) for k in range(1,6) if 'Skirt%02d.%d'%(i,k) in R.data.bones],[475,574,610,704,838,982])
    assign(o,idx,blend(w(j),w((j+1)%12),angle-j))
  o.data.update()
modify()
sc.frame_set(1);bpy.context.view_layer.update()
if 'save' in arg:
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(P/'Pose Test.blend'),compress=True)
 R.animation_data.action=None
 for pb in R.pose.bones:
  pb.matrix_basis.identity()
  if pb.name.startswith(M):pb.rotation_quaternion=Quaternion()
 sc.timeline_markers.clear();sc.frame_set(1);bpy.context.view_layer.update()
 bpy.ops.wm.save_as_mainfile(filepath=str(P/'Ice Queen Fit.blend'),compress=True)
else:capture(arg[0],range(1,122))
