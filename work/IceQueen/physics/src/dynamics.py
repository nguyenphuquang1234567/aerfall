from pathlib import Path
import sys,math,bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from pose import *
bpy.context.preferences.filepaths.save_version=0
label=arg[0]
sc.frame_set(1)
D=R.copy();D.data=R.data.copy();D.animation_data_clear()
D.name='IQ · Deform';D.data.name='IQ · Simulated skin'
lab=bpy.data.collections.new('Dynamics  |  Ice Queen')
sc.collection.children.link(lab)
lab.objects.link(D);D.parent=R;D.matrix_parent_inverse=Matrix.Identity(4);D.matrix_basis=Matrix.Identity(4)
D.hide_render=True;D.hide_set(True)
for k in objects:
 ob=bpy.data.objects[k]
 for m in ob.modifiers:
  if m.type=='ARMATURE':m.object=D
for b in D.pose.bones:
 for c in list(b.constraints):b.constraints.remove(c)
 b.matrix_basis=Matrix.Identity(4)
 c=b.constraints.new('COPY_TRANSFORMS');c.name='Authored pose';c.target=R;c.subtarget=b.name;c.owner_space='POSE';c.target_space='POSE'
for key in ['Hair motion','Skirt motion','Sleeve motion']:
 R[key]=1.;R.id_properties_ui(key).update(min=0.,max=1.4,description='Blend simulated motion into the pose. 1 = tuned, 0 = pose only.')
R['Loop ease']=1.
R.id_properties_ui('Loop ease').update(min=0.,max=1.,description='Ease secondary motion at frames 1 and 241 for this preview. Set to 0 for a new non-looping shot.')
R.update_tag();bpy.context.view_layer.update()
sims={};meta={}
def weight(c,k,gain):
 c.influence=gain
 dr=c.driver_add('influence').driver;dr.type='SCRIPTED'
 v=dr.variables.new();v.name='amount';v.type='SINGLE_PROP';v.targets[0].id=R;v.targets[0].data_path='["'+k+' motion"]'
 v=dr.variables.new();v.name='ease';v.type='SINGLE_PROP';v.targets[0].id=R;v.targets[0].data_path='["Loop ease"]'
 dr.expression=f'min(1.0,amount*{gain:.5f})*(1-ease*.5*(1+cos(pi*min(1,abs(frame-1)/32,abs(frame-241)/40))))'
class Cage:
 def __init__(self,tag):
  self.tag=tag;self.v=[];self.faces=[];self.binding=[];self.goals={};self.active=[]
 def point(self,key,p,g):
  i=len(self.v);self.v.append(tuple(p));self.binding.append((key,float(g)));return i
 def grid(self,rows):
  for u,w in zip(rows[:-1],rows[1:]):
   for j in range(min(len(u),len(w))-1):
    self.faces.append((u[j],u[j+1],w[j+1],w[j]))
 def strip(self,chain,pins,gains,width,axis):
  rows=[]
  for j,key in enumerate(chain):
   p=R.data.bones[key].head_local
   col=[self.point(key,p+axis*w,pins[j]) for w in [-width,0,width]]
   rows.append(col)
   if gains[j]>0:self.active.append((key,col[1],gains[j]))
  self.grid(rows)
 def run(self,name,tension,bend,damp,pin,mass,gravity):
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.faces);mesh.update()
  ob=bpy.data.objects.new(name,mesh);lab.objects.link(ob)
  ob.display_type='WIRE';ob.hide_render=True;ob.hide_set(True)
  ob.parent=R;ob.matrix_parent_inverse=Matrix.Identity(4)
  pinset=ob.vertex_groups.new(name='Anchors')
  for j,(k,p) in enumerate(self.binding):
   vg=ob.vertex_groups.get(k) or ob.vertex_groups.new(name=k)
   vg.add([j],1,'REPLACE');pinset.add([j],p,'REPLACE')
  for key,index,gain in self.active:
   v=ob.vertex_groups.new(name='Follow | '+key);v.add([index],1,'REPLACE')
   b=D.pose.bones[key]
   c=b.constraints.new('COPY_LOCATION');c.target=ob;c.subtarget=v.name;c.name=self.tag+' inertia'
   weight(c,self.tag,gain);meta[key]=(ob.name,index,gain)
  arm=ob.modifiers.new('Moving anchors','ARMATURE');arm.object=R
  m=ob.modifiers.new(name,'CLOTH')
  st=m.settings;st.quality=12;st.mass=mass;st.time_scale=1.;st.air_damping=1.35
  st.tension_stiffness=tension;st.compression_stiffness=tension*.9;st.shear_stiffness=tension*.61
  st.bending_stiffness=bend;st.bending_damping=damp*.25;st.tension_damping=st.compression_damping=st.shear_damping=damp
  st.vertex_group_mass='Anchors';st.pin_stiffness=pin;st.use_dynamic_mesh=True
  st.effector_weights.gravity=gravity;st.effector_weights.wind={'Hair':.82,'Skirt':.49,'Sleeve':1.05}[self.tag]
  m.collision_settings.use_collision=False;m.collision_settings.use_self_collision=False
  pc=m.point_cache;pc.frame_start=1;pc.frame_end=n*3+1;pc.frame_step=1
  sims[name]=ob
  return ob
hair=Cage('Hair')
for j in range(7):
 tip=[.25,.30,.18,.21,.22,.31,.25][j]
 hair.strip([f'Hair{j}.{k}' for k in range(1,6)],[1,1,.27,.166,.091+tip*.132],[0,0,.33,.65,.775],.024+(.002*j)%0.006,(Y+X*(j-3)*.07).normalized())
for side in ['Left','Right']:
 hair.strip([side+'Lock'+str(k) for k in range(1,4)],[1,1,.094],[0,0,.59],.021,Y)
hair.run('01  Hair  |  9 ribbons',14,.14,3.6,.41,.135,.005)
dress=Cage('Skirt');cols=[]
for j in range(12):
 col=[]
 keys=[f'Skirt{j:02d}.{k}' for k in range(1,6) if f'Skirt{j:02d}.{k}' in R.data.bones]
 for k,key in enumerate(keys):
  p=R.data.bones[key].head_local
  index=dress.point(key,p,[1,1,.253,.192,.159][k])
  col.append(index)
  if k>=2:dress.active.append((key,index,[0,0,.29,.59,.65][k]))
 cols.append(col)
for j in [2,5,8]: dress.grid(cols[j:j+3])
for j in [0,1,4,7,10,11]:dress.grid([cols[j][:3],cols[(j+1)%12][:3]])
dress.run('02  Cloth  |  skirt',11,.12,4.,.55,.17,.008)
arms=Cage('Sleeve')
for side in ['Left','Right']:
 arms.strip([side+'Sleeve'+str(k) for k in range(1,5)],[1,1,.2,.108],[0,0,.54,.78],.048,(X+Y*.30).normalized())
arms.run('03  Cloth  |  sleeves',16,.13,4.,.44,.135,.01)
# Air current in world space. Keep the character's original volumetric design as the gravity equilibrium.
bpy.ops.rigidbody.world_add();sc.rigidbody_world.enabled=False
bpy.ops.object.effector_add(type='WIND',location=(-2,-1,.4))
w=bpy.context.object;w.name='Breeze';w.rotation_euler=Vector((.91,.40,.05)).to_track_quat('Z','Y').to_euler()
for col in list(w.users_collection):col.objects.unlink(w)
lab.objects.link(w);w.hide_render=True;w.hide_set(True)
for i in range(0,n+1,6):
 u=2*pi*i/n
 w.field.strength=9.+72*sin(u-.5)+31*sin(2*u+.2)+14*sin(3*u+.05)
 w.field.keyframe_insert(data_path='strength',frame=i+1)
addloop(w.animation_data.action)
R.hide_set(False)
bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=R;R.select_set(True)
bpy.context.view_layer.update()
sc.frame_set(1)
sc.sync_mode='NONE'
# The hidden deform skeleton receives the simulation while the animator keys the source.
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active
  sp.overlay.show_overlays=False
  sp.region_3d.view_perspective='ORTHO'
  sp.region_3d.view_distance=2.08
  sp.region_3d.view_location=(0,0,.85)
  sp.region_3d.view_rotation=Quaternion((1,0,0),pi/2)
  sp.shading.background_type='WORLD';sp.shading.show_object_outline=False
  sp.shading.light='FLAT';sp.shading.color_type='TEXTURE';sp.shading.show_cavity=True
sc.name='Ice Queen  |  Dynamics'
sc.frame_set(1);bpy.context.view_layer.update()
def sample(label,it):
 out=[];sub=[];nm=list(meta)
 source=[]
 for fi in range(1,n*it+2):
  sc.frame_set(fi)
  dg=bpy.context.evaluated_depsgraph_get()
  r=R.evaluated_get(dg);d=D.evaluated_get(dg)
  fkin=np.array([r.pose.bones[k].head[:] for k in nm])
  p=np.array([sims[meta[k][0]].evaluated_get(dg).data.vertices[meta[k][1]].co[:] for k in nm])
  vals=np.array([d.pose.bones[k].head[:] for k in nm])
  out.append(vals-fkin);sub.append(p-fkin)
  env=1-.5*(1+cos(pi*min(1,abs(fi-1)/32,abs(fi-241)/40)))
  expect=fkin+env*np.array([meta[k][2] for k in nm])[:,None]*(p-fkin)
  if fi%60==1:print('frame',fi,'constraint err',round(1000*abs(expect-vals).max(),4),'max mm',np.linalg.norm(out[-1],axis=1).max().round(4)*1000,flush=True)
  if fi>=(it-1)*n+1:source.append(np.array([b.matrix[:] for b in d.pose.bones]))
 np.savez(P/'cache'/(label+'-sim.npz'),out=out,raw=sub,nm=nm,bones=[b.name for b in D.pose.bones],mats=source)
 for j in ['Hair0.5','Hair3.5','Skirt05.5','RightSleeve4','LeftSleeve4','LeftLock3']:
  x=np.array(out)[-n-1:,nm.index(j)]*1000
  print(j,'mm ranges',x.min(0).round(2),x.max(0).round(2),'loop offset',(x[-1]-x[0]).round(2))
if __name__=='__main__':
 if 'save' in arg:
  bpy.ops.wm.save_as_mainfile(filepath=str(P/'Ice Queen - Dynamics.blend'),compress=True)
 sample(label,3 if 'long' in arg else 1)
