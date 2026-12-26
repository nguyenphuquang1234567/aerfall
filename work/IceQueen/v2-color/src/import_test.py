from pathlib import Path
import sys,json
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from render import *
results={}
for glb in sorted(base.glob('IceQueen-v2-Color*.glb')):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 assert bpy.ops.import_scene.gltf(filepath=str(glb),import_pack_images=True)=={'FINISHED'}
 names={n.name for n in bpy.context.scene.objects if n.type=='MESH'}
 assert names==({'Head','Body'} if 'NoHair' in glb.name else {'Head','Body','Hair'})
 sc=bpy.context.scene
 ims=[]
 for name in names:
    me=bpy.data.objects[name].data
    assert len(me.polygons)==30000 and len(me.uv_layers)==1
    tex=next(n for n in me.materials[0].node_tree.nodes if n.type=='TEX_IMAGE')
    im=tex.image
    assert im.size[:]==(4096,4096)
    ims.append(im.name)
    me.materials[0].node_tree.nodes.active=tex
 results[glb.name]={'meshes':sorted(names),'png':sorted(ims)}
 # Verify after a fresh import with none of the .blend file's nodes or lights.
 import scene as module,render as ren
 module.sc=sc;ren.sc=sc;module.obs=bpy.data.objects
 if sc.world is None:sc.world=bpy.data.worlds.new('QA')
 sh=start(980,'8')
 sh.light='FLAT';sh.color_type='TEXTURE';sh.show_cavity=False
 sc.world.color=(.03,.05,.09)
 prepare_camera(-24,2,(0,-.03,1.43),.604,(960,1040))
 render(base/'qa'/(glb.stem+'-import.png'))
(base/'qa/import.json').write_text(json.dumps(results,indent=2))
