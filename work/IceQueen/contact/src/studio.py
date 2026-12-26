import bpy,sys,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
from mathutils import Vector
sys.path.insert(0,str(P.parent/'v2-color/src'))
from show import setview,prepare_camera,render
setview()
sc.display.render_aa='16'
sc.display.matcap_ssao_samples=18
sc.display.matcap_ssao_distance=.023
sc.render.image_settings.compression=10
sc.render.use_persistent_data=True
sc.render.dither_intensity=.58
sh=sc.display.shading
sh.cavity_valley_factor=.7;sh.cavity_ridge_factor=.14
sc.frame_set(1)
def backdrop(angle,tilt,focus,span,res):
 prepare_camera(angle,tilt,focus,span,res)
 bpy.context.view_layer.update()
 T=sc.camera.matrix_world.copy()
 W,H=800,1000
 w=span*res[0]/max(res)*1.014;h=span*res[1]/max(res)*1.014
 y,x=np.meshgrid(np.linspace(-.5,.5,H,dtype='f')*h,np.linspace(-.5,.5,W,dtype='f')*w,indexing='ij')
 z=y+focus[2]
 def g(x0,z0,dx,dz):return np.exp(-((x-x0)/dx)**2-((z-z0)/dz)**2)
 def color(r,g,b):return np.array([r,g,b],np.float32)
 col=color(.009,.018,.042)+g(.08,.88,.89,1.08)[:,:,None]*color(.053,.09,.143)
 col+=g(-.53,1.92,.68,.98)[:,:,None]*color(.063,.11,.175)
 col+=g(.53,.48,.76,.83)[:,:,None]*color(.025,.017,.056)
 col+=g(0,.023,.85,.138)[:,:,None]*color(.084,.129,.189)
 col+=g(-.025,.012,.66,.068)[:,:,None]*color(.082,.115,.168)
 origin=(T.inverted()@Vector((0,-.033,.0)))
 cz=origin.y+focus[2]
 shade=(1-.28*g(-.015,cz,.324,.041))*(1-.33*g(.017,cz,.17,.019))
 for xx in [-.066,.066]:
  for dep in [-.113,-.075,-.034,.007]:
   foot=T.inverted()@Vector((xx,dep,0))
   shade*=(1-.48*g(foot.x,foot.y+focus[2],.049,.0068))
 col*=shade[:,:,None]
 tex=bpy.data.images.new('Cyclorama',width=W,height=H,alpha=False,float_buffer=True)
 rgba=np.ones((H,W,4),'f');rgba[:,:,:3]=col
 tex.pixels.foreach_set(rgba.ravel());tex.update()
 me=bpy.data.meshes.new('Studio sweep')
 me.from_pydata([T@Vector((u*w,v*h,-7)) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],[],[(0,1,2,3)])
 uv=me.uv_layers.new(name='UV')
 for i,t in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=t
 ob=bpy.data.objects.new('Studio',me);sc.collection.objects.link(ob)
 mat=bpy.data.materials.new('Blue hour');mat.use_nodes=True
 img=mat.node_tree.nodes.new('ShaderNodeTexImage');img.image=tex
 mat.node_tree.nodes.active=img
 mat.node_tree.links.new(img.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs[0])
 me.materials.append(mat)
 return ob
cams={
 'front':(-18,3,(0,0,.844),1.872,(1080,1350)),
 'rear':(-154,4,(0,.038,.844),1.872,(1080,1350)),
 'side':(56,3,(0,.045,.844),1.872,(1080,1350)),
 'face':(6,1,(0,-.05,1.319),.925,(1080,1350))}
for k in arg:
 if k not in cams:continue
 ob=backdrop(*cams[k])
 if 'film' in arg:
  sc.frame_start=1;sc.frame_end=240
  sc.render.filepath=str(P/'frames'/k)+'/'
  bpy.ops.render.render(animation=True)
 else:
  for f in [1,79,152]:
   sc.frame_set(f);render(P/'preview'/(k+str(f)+'.png'))
 bpy.data.objects.remove(ob,do_unlink=True)
