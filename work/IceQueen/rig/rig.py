import bpy,numpy as np,math,json,os
from pathlib import Path
from mathutils import Vector,Quaternion
P=Path(__file__).resolve().parent
S=1.7/1255
def point(x,h,d):return Vector((S*x,-S*d,S*(1282-h)))
def sat(t):return max(0.,min(1.,float(t)))
def smooth(x,l,r):
 t=sat((x-l)/(r-l));return t*t*(3-2*t)
def mix(a,b,f):
 if isinstance(a,str):a={a:1}
 if isinstance(b,str):b={b:1}
 return {k:(1-f)*a.get(k,0)+f*b.get(k,0) for k in a.keys()|b.keys()}
def chain(t,keys,centers):
 if t<=centers[0]:return {keys[0]:1}
 for i in range(1,len(keys)):
  if t<centers[i]:return mix(keys[i-1],keys[i],smooth(t,centers[i-1],centers[i]))
 return {keys[-1]:1}
M='mixamorig:'
H=M+'Hips';C=M+'Spine2';N=M+'Neck';D=M+'Head'
sc=bpy.context.scene
bpy.ops.object.select_all(action='DESELECT')
arm=bpy.data.armatures.new('Ice Queen')
rig=bpy.data.objects.new('IceQueen_Rig',arm);bpy.data.objects['Body'].users_collection[0].objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);rig.show_in_front=True
arm.display_type='STICK'
bpy.ops.object.mode_set(mode='EDIT')
groups={};auto=[]
def bone(n,parent,a,b,col='Body',axis=(1,0,0)):
 o=arm.edit_bones.new(n);o.head=point(*a);o.tail=point(*b)
 if parent:o.parent=arm.edit_bones[parent]
 if 'Right' in n and axis==(0,0,1):axis=(0,0,-1)
 o.align_roll(Vector(axis).cross(o.tail-o.head))
 if col not in groups:groups[col]=arm.collections.new(col)
 groups[col].assign(o)
 return n
bone('Root',None,(0,1282,0),(0,1214,0)).__str__()
arm.edit_bones['Root'].use_deform=False
sp=[H,M+'Spine',M+'Spine1',C,N,D]
p=[(0,506,9),(0,439,8),(0,376,5),(0,323,4),(0,250,5),(0,207,6),(0,55,6)]
for i,k in enumerate(sp):bone(k,sp[i-1] if i else 'Root',p[i],p[i+1])
finger={'Thumb':(476,521,23,43,330,343),'Index':(512,562,21,22,325,331),'Middle':(513,568,10,10,324,329),'Ring':(510,561,-2,-3,325,328),'Pinky':(503,547,-14,-16,326,331)}
def strand(tag,parent,pts,col):
 for j in range(len(pts)-1):
  parent=bone(tag+str(j+1),parent,pts[j],pts[j+1],col)
for sign,side in [(1,'Left'),(-1,'Right')]:
 prefix=M+side
 def line(keys,pts,parent,ax):
  for k,a,b in zip(keys,pts,pts[1:]):parent=bone(prefix+k,parent,(sign*a[0],*a[1:]),(sign*b[0],*b[1:]),'Body',ax)
 line(['Shoulder','Arm','ForeArm','Hand'],[(25,274,0),(109,295,0),(273,307,-7),(452,321,2),(511,326,6)],C,(0,0,1))
 line(['UpLeg','Leg','Foot','ToeBase'],[(58,520,9),(51,835,21),(51,1177,0),(51,1247,64),(51,1256,112)],H,(1,0,0))
 for name,(x0,x1,d0,d1,h0,h1) in finger.items():
  par=prefix+'Hand'
  def F(t):return (sign*(x0+t*(x1-x0)),h0+t*(h1-h0),d0+t*(d1-d0))
  for j,(a,b) in enumerate(zip([0,.43,.75],[.43,.75,1])):par=bone(prefix+'Hand'+name+str(j+1),par,F(a),F(b),'Fingers',(0,0,1))
 strand(side+'Sleeve',prefix+'ForeArm',[(sign*a,h,d) for a,h,d in [(339,318,-8),(343,393,-16),(362,478,-42),(375,560,-80),(375,658,-82)]],'Sleeves')
 strand(side+'Lock',D,[(sign*a,h,d) for a,h,d in [(63,166,59),(72,236,81),(86,314,96),(74,403,97)]],'Hair')
 bone(side+'Drop',prefix+'Arm',(sign*161,321,-11),(sign*161,373,-11),'Sleeves')
bone('Pouch',H,(101,437,57),(135,542,68),'Skirt')
for i in range(7):
 a=(i-3)/3
 strand('Hair%d.'%i,D,[(a*w,h,d+abs(a)*u) for w,h,d,u in [(76,167,-64,66),(103,259,-108,61),(185,380,-180,82),(256,497,-235,106),(288,592,-269,137),(258,659,-247,106)]],'Hair')
for i in range(12):
 t=math.pi*i/6
 depth=math.cos(t);side='Left' if math.sin(t)>=0 else 'Right'
 long=depth<.65
 points=[(math.sin(t)*r,h,depth*r+z) for r,h,z in [(83,443,7),(117,532,4),(150,634,0),(202,762,-34),(259,900,-99),(309,1052,-147)]]
 tag='Skirt%02d.'%i
 strand(tag,H,points if long else points[:4],'Skirt')
 auto.append((tag+'1',i))
bpy.ops.object.mode_set(mode='OBJECT')
for pb in rig.pose.bones:
 col=pb.bone.collections[0].name
 pb.bone.color.palette={'Hair':'THEME04','Sleeves':'THEME03','Fingers':'THEME09','Body':'THEME01','Skirt':'THEME06'}[col]
rig['Skirt follow']=1.
rig.id_properties_ui('Skirt follow').update(min=0,max=1)
for key,i in auto:
 pb=rig.pose.bones[key];pb.rotation_mode='XYZ'
 dr=pb.driver_add('rotation_euler',0).driver
 for side,var in [('Left','l'),('Right','r')]:
  v=dr.variables.new();v.name=var;v.type='TRANSFORMS';t=v.targets[0];t.id=rig;t.bone_target=M+side+'UpLeg';t.transform_space='LOCAL_SPACE';t.transform_type='ROT_X'
 v=dr.variables.new();v.name='f';v.type='SINGLE_PROP';v.targets[0].id=rig;v.targets[0].data_path='["Skirt follow"]'
 a='min' if i<3 or i>9 else 'max'
 k='l' if i<6 else 'r'
 if i in [0,6]:k=a+'(l,r)'
 gain=[.96,.98,.76,.29,.59,.78,.83,.78,.59,.29,.76,.98][i]
 dr.expression=f'f*{gain}*{a}(0,{k})'
def neck(h):return chain(h,[D,N,C],[222,236,265])
def weight(name,x,h,d,g):
 a=abs(x);side='Left' if x>=0 else 'Right';p=M+side
 if name=='Head':return {D:1}
 if name=='Hair':
  if g in [2,3,4,8,10,16,17,18] or h<163:return {D:1}
  if d>31 or g in [7,12]:
   return chain(h,[D]+[side+'Lock'+str(i) for i in range(1,4)],[172,215,275,362])
  w=np.interp(h,[180,259,380,497,592,659],[76,103,185,256,288,258])
  j=max(0,min(6,3+3*x/w));lo=int(j)
  def strandw(i):return chain(h,[D]+['Hair%d.%d'%(i,k) for k in range(1,6)],[172,218,317,442,548,630])
  return mix(strandw(lo),strandw(min(6,lo+1)),j-lo)
 if g in [10,11,12,16,17,18,19,20,22,33,34,35,36,37,39,40,41,43]:
  if g==10 and h<666:return mix(H,p+"UpLeg",smooth(h,530,632)*(.34+.66*smooth(a,0,51)+(1-smooth(a,0,51))*.66*smooth(h,609,666)))
  return chain(h,[H,p+'UpLeg',p+'UpLeg',p+'Leg',p+'Leg',p+'Foot',p+'Foot',p+'ToeBase'],[508,582,785,882,1146,1206,1225,1270])
 if g in [6,52]:return {side+'Drop':1}
 if g in [5,47]:return mix(p+'Shoulder',p+'Arm',smooth(a,75,145))
 if g in [1,2,3,53,55,56] or (g==0 and ((a>105 and h<365) or (a>207 and h<560))):
  if g in [2,3,55,56]:return {side+'Sleeve4':1}
  if a>439:
   hand=p+'Hand'
   if a<472:return mix(p+'ForeArm',hand,smooth(a,431,473))
   digit='Thumb' if d>27+(a-484)*.1 and a<526 else 'Index' if d>15 else 'Middle' if d>3 else 'Ring' if d>-9 else 'Pinky'
   x0,x1,*_=finger[digit];t=(a-x0)/(x1-x0)
   if digit=='Thumb':t=min(t,(d-30)/19)
   else:t=min(t,(a-516)/42)
   key=hand+digit
   return chain(t,[hand,key+'1',key+'1',key+'2',key+'2',key+'3'],[-.17,.16,.33,.54,.66,.84])
  normal=chain(a,[p+'Shoulder',p+'Arm',p+'Arm',p+'ForeArm'],[74,151,233,309])
  hang=chain(h,[p+'ForeArm']+[side+'Sleeve'+str(k) for k in range(1,5)],[314,369,435,520,574])
  return mix(normal,hang,smooth(h,320,399)*smooth(a,211,277))
 if g==0 and h<263 and a<41:return neck(h)
 if g==0 and a>41 and h<346:return mix(C,mix(p+'Shoulder',p+'Arm',smooth(a,74,151)),smooth(a,41,100)*smooth(h,346,291))
 if g in [25,26,27,29,30,32]:return {C:1}
 if g in [48,49,51]:return {'Pouch':1}
 if g in [8,14,21,23,24,28,31,38,42,46]:return {H:1}
 if h<444:return chain(h,[C,M+'Spine1',M+'Spine',H],[317,365,392,421])
 ang=math.atan2(x,d-6)*6/math.pi%12
 j=int(ang)
 def skirt(i):return chain(h,[H]+['Skirt%02d.%d'%(i,k) for k in range(1,6) if 'Skirt%02d.%d'%(i,k) in arm.bones],[449,493,579,695,828,982])
 return mix(skirt(j),skirt((j+1)%12),ang-j)
report={}
for name in ['Body','Head','Hair']:
 o=bpy.data.objects[name];m=np.load(P.parent/'v2-color/cache'/(name+'.npz'))
 o.vertex_groups.clear();groups={}
 sets=[]
 weights=[]
 for idx,((x,z,d),g) in enumerate(zip(m['v'],m['l'])):
  weights.append(weight(name,x,1282-z,d,g))
 if name=='Body':
  adj=[[] for _ in weights]
  for e in o.data.edges:
   a,b=e.vertices;adj[a].append(b);adj[b].append(a)
  for iteration in range(4):
   out=weights.copy()
   for idx,((x,z,d),g) in enumerate(zip(m['v'],m['l'])):
    h=1282-z
    if not ((g==0 and (abs(x)>463 and abs(x)<532 and h<352 or 37<abs(x)<166 and 240<h<350)) or (g==10 and h<665)):continue
    avg={}
    for j in adj[idx]:
     for k,v in weights[j].items():avg[k]=avg.get(k,0)+v/len(adj[idx])
    out[idx]=mix(weights[idx],avg,.58)
   weights=out

 for idx,((x,z,d),g) in enumerate(zip(m['v'],m['l'])):
  ws=weights[idx]
  ws=dict(sorted(((k,w) for k,w in ws.items() if w>.00999),key=lambda p:-p[1])[:4])
  total=sum(ws.values());assert total>0
  for k,w in ws.items():
   assert k in arm.bones
   if k not in groups:groups[k]=o.vertex_groups.new(name=k)
   groups[k].add([idx],float(w/total),'REPLACE')
  sets.append(set(ws))
 for e in o.data.edges:
  i,j=e.vertices
  if sets[i].isdisjoint(sets[j]) and name!='Head':
   with open(P/'edges','a') as file:print(name,m['l'][i],m['v'][i].round(1),sets[i],sets[j],file=file)
 o.parent=rig;mod=o.modifiers.new('Ice Queen skin','ARMATURE');mod.object=rig
 report[name]=dict(verts=len(sets),groups=len(groups),max_influences=max(map(len,sets)))
for j in range(7):
 pb=rig.pose.bones['Hair%d.1'%j]
 pb.rotation_mode='XYZ'
 dr=pb.driver_add('rotation_euler',1).driver
 v=dr.variables.new();v.name='yaw';v.type='TRANSFORMS';t=v.targets[0];t.id=rig;t.bone_target=D;t.transform_space='LOCAL_SPACE';t.transform_type='ROT_Y'
 dr.expression='yaw*0.38'
for col in arm.collections:col.is_visible=col.name=='Body'
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active;space.overlay.show_overlays=True;space.overlay.show_floor=False;space.overlay.show_cursor=False;space.overlay.show_extras=False
  space.region_3d.view_location=(0,0,.85);space.region_3d.view_distance=1.76
print(report,len(arm.bones))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Ice Queen Rig.blend'),compress=True)
