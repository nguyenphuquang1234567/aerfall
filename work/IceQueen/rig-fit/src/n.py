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
# A parent tail exactly on the child pivot makes some FBX readers silently lock the child's keyed translations.
# A tiny roll-independent rest tilt preserves every pivot and the translation channels.
for parent in [f'Hair{i}.{j}' for i in range(7) for j in range(1,4)]+[side+f'Sleeve{j}' for side in ['Left','Right'] for j in range(1,4)]:
 b=E[parent];b.tail.x+=.00175 if b.head.x>=0 else -.00175
for side,sign in [('Left',1),('Right',-1)]:
 for j,k in enumerate(['Arm','ForeArm']):
  tag=bone(side+'Drape'+str(j),M+side+k,(sign*273,307,-7),(sign*452,321,2),'Sleeves',(0,0,sign))
 hang=E[side+'Sleeve1']
 k=bone(side+'Fall',C,(sign*339,318,-8),(sign*343,393,-16),'Sleeves',(sign,0,0))
 E[k].matrix=hang.matrix.copy()
 E[k].use_deform=False
 E[side+'Sleeve1'].parent=E[side+'Drape1']
 E[side+'Lock1'].parent=E[C]
 # Add an FK offset for the volume of the sleeve and skirt. Sample raw arm input to avoid a dependency loop.
 parent=E[M+side+'Arm'].parent
 guard=bone(side+'Clearance',parent.name,(109*sign,295,0),(109*sign,295,-28),'Sleeves',(0,0,sign))
 E[M+side+'Arm'].parent=E[guard]
 lift=bone(side+'Lift',C,(25*sign,274,0),(25*sign,274,-26),'Sleeves',(0,0,sign))
 E[lift].use_deform=E[guard].use_deform=False
 parent.parent=E[lift]
bone('Ribbon',D,(-87,142,42),(-87,224,42),'Hair')
b=E['Pouch'];b.head=pt(82,448,70);b.tail=pt(82,545,70);b.align_roll(Vector((0,1,0)))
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
R['Sleeve clearance']=1.
R.id_properties_ui('Sleeve clearance').update(min=0,max=1,description='Automatic shoulder correction for wide cuffs. Set zero for exact FK placement')
driver('Ribbon',0,'min(.8,max(0,raiseR-0.55)*.88)',{'raiseR':(M+'RightArm','Z')})
sources={'abL':(M+'LeftUpLeg','Z'),'abR':(M+'RightUpLeg','Z'),'l':(M+'LeftUpLeg','X'),'r':(M+'RightUpLeg','X'),'f':(None,'Skirt follow')}
for side,sgn in [('Left',1),('Right',-1)]:
 src1={'u':(M+side+'Arm','Z'),'e':(M+side+'ForeArm','X')}
 pb=R.pose.bones[side+'Clearance']
 pb.rotation_mode='XYZ'
 dr=pb.driver_add('rotation_euler',1).driver
 v=dr.variables.new();v.name='q';v.type='SINGLE_PROP'
 t=v.targets[0];t.id=R;t.data_path='pose.bones["'+M+side+'Arm"].rotation_quaternion[3]'
 v=dr.variables.new();v.name='e';v.type='SINGLE_PROP'
 t=v.targets[0];t.id=R;t.data_path='pose.bones["'+M+side+'ForeArm"].rotation_quaternion[1]'
 v=dr.variables.new();v.name='clearance';v.type='SINGLE_PROP'
 t=v.targets[0];t.id=R;t.data_path='["Sleeve clearance"]'
 v=dr.variables.new();v.name='spread';v.type='TRANSFORMS'
 t=v.targets[0];t.id=R;t.bone_target=M+side+'UpLeg';t.transform_space='LOCAL_SPACE';t.transform_type='ROT_Z'
 lift=f'(0.77*max(0,-({sgn})*q-.16))'
 dr.expression=f'({-sgn})*clearance*(-{lift}+min(.83,.87*max(0,2*asin(max(0,min(1,{sgn}*q)))-.752+.315*max(0,-e-.22)+1.01*max(0,{-sgn}*spread-.04))))'
 def lift_driver(name,c,expr):
  pb=R.pose.bones[side+'Lift'];pb.rotation_mode='XYZ'
  drv=pb.driver_add(name,c).driver
  for key,dp in [('q','pose.bones["'+M+side+'Arm"].rotation_quaternion[3]'),('clearance','["Sleeve clearance"]')]:
   v=drv.variables.new();v.name=key;v.type='SINGLE_PROP'
   t=v.targets[0];t.id=R;t.data_path=dp
  drv.expression=expr
 lift_driver('rotation_euler',1,f'{-sgn}*clearance*{lift}')
 # local Z equals -sign * X
 lift_driver('location',2,f'-.036*clearance*{lift}')
 ctr=R.pose.bones[side+'Sleeve1'].constraints.new('COPY_ROTATION')
 ctr.name='Drape toward floor';ctr.target=R;ctr.subtarget=side+'Fall';ctr.influence=.58
 dr=ctr.driver_add('influence').driver
 v=dr.variables.new();v.name='upper';v.type='TRANSFORMS'
 t=v.targets[0];t.id=R;t.bone_target=M+side+'Arm';t.transform_space='LOCAL_SPACE';t.transform_type='ROT_Z'
 dr.expression=f'.535-.315*min(1,max(0,-({sgn})*upper)/1.2)'
 for j in range(2):
  expr=f'{sgn}*min(1.53,max(0,{sgn}*u)*2.18)'
  driver(side+'Drape'+str(j),1,expr,src1)
  # lift the envelope clear of the hip as the forearm comes in.
  k=side+'Drape'+str(j)
  if j==1:
   for q in [1,2,3,4]:
    fac=[0,25,74,128,167][q]
    move(side+'Sleeve'+str(q),[f'{sgn}*{[0,9,27,20,12][q]}*max(0,{sgn}*u)*max(0,1+e*0.82)',None,None],src1)
  R.data.bones[side+'Drape'+str(j)].color.palette='THEME03'
for i in range(12):
 idx=min(i,12-i);sign=1 if i<6 else -1
 side='l' if i<6 else 'r'
 key='Skirt%02d.1'%i
 b=R.data.bones[key];x0,y0,z0=np.array(b.head_local)/s
 if idx<3:
  amt='min(0,l,r)' if i==0 else 'min(0,'+side+')'
  if idx>0:amt='min(0,'+side+','+str([0,.71,.42][idx])+'*min(l,r))'
  gain=[.914,.89,.714][idx]
 elif idx>3:
  amt='max(0,l,r)' if i==6 else 'max(0,'+side+')'
  if idx==4:
   amt='(max(0,'+side+')+min(0,'+side+')*.18)'
  gain=[.8,.9,.97][idx-4]
 else:
  amt=side;gain=.35
 angle=f'(f*{gain}*{amt})'
 driver(key,0,angle,sources)
 # Counter offset from hem hinges, and spread the side panels as the thigh comes through.
 r0=10 if idx<3 else 0;z=-15
 ax=[0,15,32,39,24,8,0][idx]*sign
 ab='max(0,-abL)' if i<6 else 'max(0,abR)'
 bias=[0,79,148,149,79,32,0][idx]*sign
 move(key,[f'{ax}*abs({angle})+{bias}*{ab}*f' if ax else None,f'{r0}*(cos({angle})-1)-{z}*sin({angle})+7*{angle}',f'{r0}*sin({angle})+{z}*(cos({angle})-1)'],sources)
move('Pouch',['(22*max(0,-l,-0.56*r)+71*max(0,-abL))*f','(-24*max(0,-l,-0.56*r)-25*max(0,-abL))*f','5*max(0,-l,-0.56*r)*f'],sources)
driver('Pouch',0,'-0.47*max(0,-l,-0.56*r)*f',sources)
driver('Pouch',2,'(-0.68*max(0,-l,-0.56*r)-1.2*max(0,-abL))*f',sources)
for j in range(7):
 key='Hair%d.1'%j
 src2={**sources,'lean':(C,'X'),'u':(M+'LeftArm','Z'),'w':(M+'RightArm','Z')}
 sidefac=max(0,abs(j-3)-1)/2
 away='max(0,-u-.44)' if j>3 else 'max(0,w-.44)'
 move(key,[None,f'35*max(0,l,r)+{53*sidefac}*{away}',None],src2)
 for jj in [2,3,4]:
  fac=max(0,abs(j-3)-.8)/2.2
  q='max(0,u)' if j>3 else 'max(0,-w)'
  disp=f'({fac:.3f}*min(1,{q}*2.9))'
  move('Hair%d.%d'%(j,jj),[None,f'{[0,0,39,43,24][jj]}*{disp}+{[0,0,58,37,35][jj]}*max(0,l,r)+{[0,0,103,172,144][jj]}*max(0,-lean)',None],src2)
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
    if g==2:
     assign(o,idx,blend(D,'Ribbon',ramp(h,122,173)))
     continue
    if g in [3,4,8,10,16,17,18] or h<165:continue
    if d>31 or g in [7,12]:
     w=chain(h,[D]+[side+'Lock'+str(j) for j in range(1,4)],[199,245,285,362])
    else:
     w0=np.interp(h,[180,259,380,497,592,659],[76,103,185,256,288,258])
     j=max(0,min(6,3+3*x/w0));lo=int(j)
     def hw(i):return chain(h,[D]+['Hair%d.%d'%(i,k) for k in range(1,6)],[183,265,335,453,550,630])
     w=blend(hw(lo),hw(min(6,lo+1)),j-lo)
    assign(o,idx,w)
   elif g in [5,47] or (g==0 and 41<a<=151 and 242<h<346):
    top=blend(C,M+side+'Shoulder',ramp(a,41,115)*ramp(h,346,296))
    assign(o,idx,blend(top,M+side+'Arm',ramp(a,65,151)*max(ramp(h,346,310),ramp(a,90,117))))
   elif (reg[idx].startswith('sleeve') or (reg[idx].startswith('hand') and a<466)) and a>151:
    cuff=ramp(a,157,232)*ramp(a,458,412)
    if g in [2,3,55,56]:continue
    bend=ramp(a,215,291)
    normal=blend(blend(M+side+'Arm',M+side+'ForeArm',bend),M+side+'Hand',ramp(a,431,473))
    roll=blend(side+'Drape0',side+'Drape1',bend)
    sleeve=chain(h,[side+'Drape1']+[side+'Sleeve'+str(j) for j in range(1,5)],[308,367,435,520,574])
    w=blend(blend(normal,roll,cuff),sleeve,ramp(h,316,435)*ramp(a,160,253))
    assign(o,idx,dict(sorted(w.items(),key=lambda kv:-kv[1])[:4]))
   elif g==10 and h<665:
    fac=ramp(h,508,601)*ramp(h,662,631)
    o.data.vertices[idx].co.x*=1-.126*fac
    o.data.vertices[idx].co.y*=1-.08*fac
    t=ramp(h,512,617)
    mixleg=.5*(1-np.clip(a/47,0,1))*(1-np.clip((h-615)/51,0,1))
    other='Right' if side=='Left' else 'Left'
    assign(o,idx,blend(H,blend(M+side+'UpLeg',M+other+'UpLeg',mixleg),t))
   elif g==10 and 740<h<924:
    t=ramp(d,-3,48)
    q=(1-t)*np.clip((h-755)/137,0,1)+t*ramp(h,771,888)
    assign(o,idx,blend(M+side+'UpLeg',M+side+'Leg',q))
   elif g in [26,30] and h>314:
    assign(o,idx,blend(C,M+'Spine1',ramp(h,314,361)))
   elif g==46:
    assign(o,idx,blend(H,'Pouch',ramp(h,423,483)))
   elif reg[idx]=='skirt' or g in [8,24]:
    angle=math.atan2(x,d-6)*6/math.pi%12
    j=int(angle)
    def w(i):
     return chain(h,[H]+['Skirt%02d.%d'%(i,k) for k in range(1,6) if 'Skirt%02d.%d'%(i,k) in R.data.bones],[447,503,588,704,838,982])
    assign(o,idx,blend(w(j),w((j+1)%12),angle-j))
  o.data.update()
modify()
sc.frame_set(1);bpy.context.view_layer.update()
if 'save' in arg:
 sc.render.filepath='//renders/IceQueen_'
 for b in R.data.bones:
  if b.name.endswith(('Lift','Fall','Clearance','Drape0','Drape1')):b.hide=True
  if b.name.endswith('Sleeve1'):b.color.palette='THEME03'
  if b.name=='Ribbon':b.color.palette='THEME04'
 sc.camera.data.ortho_scale=2.04
 for area in bpy.context.screen.areas:
  if area.type=='VIEW_3D':
   sp=area.spaces.active
   sp.shading.type='SOLID';sp.shading.light='FLAT';sp.shading.color_type='TEXTURE'
   sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD';sp.shading.cavity_valley_factor=.6
   sp.shading.cavity_ridge_factor=.13
   sp.overlay.show_text=True
   sp.region_3d.view_rotation=Quaternion((1,0,0),math.pi/2)
   sp.region_3d.view_perspective='ORTHO'
 R.animation_data.action.name='Ice Queen | 01 Fit'
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(P/'Pose Test.blend'),compress=True)
 R.animation_data.action=None
 for pb in R.pose.bones:
  pb.matrix_basis.identity()
  if pb.name.startswith(M):pb.rotation_quaternion=Quaternion()
 sc.timeline_markers.clear();sc.frame_set(1);bpy.context.view_layer.update()
 bpy.ops.wm.save_as_mainfile(filepath=str(P/'Ice Queen Fit.blend'),compress=True)
else:capture(arg[0],range(1,122))
