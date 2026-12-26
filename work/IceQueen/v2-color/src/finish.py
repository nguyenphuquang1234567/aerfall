import sys,pathlib,hashlib,json
P=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(P.parent/'src'))
from render import *
from mathutils import Quaternion
scene=sc
source=json.loads((P/'qa/original.json').read_text())
assert Path(bpy.data.filepath).resolve()==P/'Ice Queen v2 - Nose Fix.blend'
assert hashlib.sha256((P.parent/'v2/Ice Queen v2.blend').read_bytes()).hexdigest()==source['source_sha256']
scene.name='Ice Queen v2 • Color'
scene.view_settings.view_transform='Standard'
scene.view_settings.look='None'
scene.view_settings.exposure=0
scene.view_settings.gamma=1
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.image_settings.color_depth='8'
scene.render.resolution_percentage=100
scene.render.filepath='//preview/Render.png'
scene.render.film_transparent=False
scene.render.engine='CYCLES'
scene.cycles.samples=42
scene.cycles.use_denoising=True
scene.cycles.max_bounces=1
scene.cycles.adaptive_threshold=.021
scene.cycles.device='CPU'
scene.render.dither_intensity=.4
world=scene.world
bgn=world.node_tree.nodes.get("Background")
bgn.inputs[0].default_value=(.032,.052,.096,1.)
bgn.inputs[1].default_value=1
for ob in scene.objects:
 if ob.type=='LIGHT':ob.data.energy*=.59
world.color=(.035,.055,.101)
def model(name):
 ob=bpy.data.objects[name]
 me=ob.data
 assert not len(me.uv_layers)
 uv=np.load(P/'cache'/(name+'-uv.npz'))['uv']
 layer=me.uv_layers.new(name='UVMap',do_init=False)
 layer.data.foreach_set('uv',uv.ravel())
 layer.active_render=True
 me.update()
 path=P/'textures'/('IceQueen_'+name+'.png')
 img=bpy.data.images.load(str(path),check_existing=False)
 img.colorspace_settings.name='sRGB'
 img.alpha_mode='NONE'
 assert list(img.size)==[4096,4096]
 img.pack()
 img.filepath='//textures/'+path.name
 img.packed_files[0].filepath=img.filepath
 mat=bpy.data.materials.new('Ice Queen  •  '+name)
 mat.use_nodes=True
 mat.use_backface_culling=False
 mat.roughness=.83
 if hasattr(mat.cycles,'emission_sampling'):mat.cycles.emission_sampling='NONE'
 me.materials.clear()
 me.materials.append(mat)
 nt=mat.node_tree;nodes=nt.nodes
 nodes.clear()
 def node(t,x,y,label=None):
    n=nodes.new('ShaderNode'+t)
    n.location=x,y
    if label:n.label=label
    return n
 tex=node('TexImage',-618,125,name+'   /   Base Color   •   4K')
 tex.width=305
 tex.image=img
 tex.interpolation='Linear'
 tex.extension='EXTEND'
 uvn=node('UVMap',-878,120);uvn.uv_map='UVMap'
 nt.links.new(uvn.outputs[0],tex.inputs[0])
 diff=node('BsdfDiffuse',-197,25,'Soft studio light')
 diff.inputs['Roughness'].default_value=.67
 ink=node('Emission',-196,245,'Painted color')
 mix=node('MixShader',55,193,'Studio lighting  /  22%')
 mix.inputs[0].default_value=.22
 out=node('OutputMaterial',304,200)
 nt.links.new(tex.outputs[0],ink.inputs[0]);nt.links.new(tex.outputs[0],diff.inputs[0])
 nt.links.new(ink.outputs[0],mix.inputs[1]);nt.links.new(diff.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],out.inputs[0])
 for n in nodes:n.select=False
 tex.select=True;nodes.active=tex
 ob['Base Color']='Nano Banana 3 / calibrated multi-view / sRGB / 4096'
 ob['Source mesh']='Ice Queen v2'+(' / local nose repair' if name=='Head' else '')
 return ob
names=['Body','Head','Hair']
oo=[model(n) for n in names]
for m in list(bpy.data.materials):
 if m.users==0:bpy.data.materials.remove(m)
prepare_camera(0,0,(0,0,.85),1.812,(2048,2192))
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=bpy.data.objects['Head']
for scr in bpy.data.screens:
 for area in scr.areas:
    if area.type!='VIEW_3D':continue
    sp=area.spaces.active;sh=sp.shading
    sh.type='SOLID';sh.light='FLAT';sh.color_type='TEXTURE';sh.show_cavity=True
    sh.cavity_type='WORLD';sh.cavity_ridge_factor=.09;sh.cavity_valley_factor=.58
    sh.background_type='WORLD';sh.show_object_outline=False;sh.show_shadows=False
    sp.overlay.show_overlays=False
    sp.clip_start=.001
    if scr.name.startswith('Layout'):
        r=sp.region_3d
        r.view_perspective='ORTHO'
        r.view_rotation=Quaternion((1,0,0),math.pi*.5)
        r.view_distance=1.04
        r.view_location=Vector((0,-.015,1.335))
scene.display.matcap_ssao_distance=.015
scene.display.matcap_ssao_samples=16
scene.display.shading.color_type='TEXTURE';scene.display.shading.light='FLAT'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Ice Queen v2 Color.blend'),compress=True,relative_remap=False)
print('PACKED',[(i.filepath,bool(i.packed_file)) for i in bpy.data.images if i.source=='FILE'])
