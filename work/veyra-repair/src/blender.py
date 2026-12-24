"""Package the editable rig in its rest pose. Run with Blender --background --factory-startup."""
import bpy, json, sys
from pathlib import Path
import numpy as np
from mathutils import Quaternion, Vector
D=Path(__file__).resolve().parents[1]
OUT=D/'output'
TMP=D.parent/'record/veyra-repair'
sys.path.insert(0,str(Path.home()/'.codex/skills/blender-asset-qa/scripts'))
import qa_check, review_shots

def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.fps=60
    assert bpy.ops.import_scene.gltf(filepath=str(path),merge_vertices=True,disable_bone_shape=True,import_pack_images=True)=={'FINISHED'}
    rig=next(o for o in sc.objects if o.type=='ARMATURE')
    ob=next(o for o in sc.objects if o.type=='MESH')
    rig.animation_data.action=None
    for t in rig.animation_data.nla_tracks:t.mute=True
    for b in rig.pose.bones:b.matrix_basis.identity()
    for a in bpy.data.actions:a.use_fake_user=True
    rig.data.display_type='STICK'
    rig.hide_set(True);rig.hide_render=True
    sc.frame_start=0;sc.frame_end=502;sc.frame_set(0)
    bpy.context.view_layer.update()
    assert len(rig.data.bones)==75 and len(bpy.data.actions)==12 and ob.data.shape_keys is None
    return sc,ob

def check(ob):
    return qa_check.run(objects=[ob.name],profile='game')
sc,ob=load(D.parent/'veyra-texture/result/Veyra-Animated.glb')
before=check(ob)
sc,ob=load(OUT/'Veyra-Animated.glb')
for m in ob.data.materials:
    m.node_tree.nodes.active=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE')
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
bpy.context.view_layer.objects.active=ob
sc.view_settings.view_transform='Standard'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.light='FLAT';space.shading.color_type='TEXTURE'
            space.overlay.show_floor=False
            space.region_3d.view_location=(0,0,.98)
            space.region_3d.view_rotation=Quaternion((1,0,0),np.pi/2)
            space.region_3d.view_distance=3.15
            space.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
file=OUT/'Veyra.blend'
assert bpy.ops.wm.save_as_mainfile(filepath=str(file),compress=True)=={'FINISHED'}
assert bpy.ops.wm.open_mainfile(filepath=str(file))=={'FINISHED'}
sc=bpy.context.scene;ob=next(o for o in sc.objects if o.type=='MESH')
assert len(bpy.data.actions)==12 and len(ob.vertex_groups)==75 and ob.data.shape_keys is None
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE')
after=check(ob)
print('QA',before['errors'],after['errors'],after['warnings'],tuple(ob.dimensions))
assert before['errors']==after['errors']
(D/'qa/blender.json').write_text(json.dumps(dict(source=before,output=after),indent=2))
for mode in ['random','wire']:
    review_shots.run(objects=[ob.name],mode=mode,views=['front','three_quarter','back','top'],res=320,out=str(TMP/(mode+'.png')))
# Temporary cutaway of the saved model, leaving only the skin of both arms and hands.
m=ob.data
groups=np.load(TMP/'Veyra-Animated.npz')
xyz=np.empty(len(m.vertices)*3,'f');m.vertices.foreach_get('co',xyz);xyz=xyz.reshape(-1,3)
faces=np.empty(3*len(m.polygons),np.int32);m.polygons.foreach_get('vertices',faces);faces=faces.reshape(-1,3)
selected=[]
for side in ['Left','Right']:
    start,end,_,_=groups[side]
    assert np.all(abs(xyz[faces[start:end],0])<.47)
    selected.extend(range(start,end))
    q=xyz[faces]
    hand=(abs(q[:,:,0]).min(1)>.445)&(q[:,:,2].min(1)>1.39)
    test=np.array([all(all(ob.vertex_groups[g.group].name.startswith(side+('Hand' if 'Hand' in ob.vertex_groups[g.group].name else 'ForeArm')) for g in m.vertices[i].groups if g.weight>0) for i in f) for f in faces[hand]])
    selected.extend(np.flatnonzero(hand)[test & (np.arange(len(faces))[hand]<groups['Left'][0]) & ((q[hand,:,2].max(1)<1.465)&(q[hand,:,1].max(1)<.015))])
# Keep only faces connected to the arm loops via actual edges.
inuse=set(faces[np.array(selected)].ravel().tolist())
alltri=faces[np.unique(selected)]
seed=set(faces[groups['Left'][0]:groups['Left'][1]].ravel())|set(faces[groups['Right'][0]:groups['Right'][1]].ravel())
while True:
    old=len(seed)
    for f in alltri:
        if any(i in seed for i in f):seed.update(f)
    if len(seed)==old:break
alltri=[f for f in alltri if f[0] in seed]
print('arm triangles',len(alltri))
me=bpy.data.meshes.new('Arms');me.from_pydata(xyz.tolist(),[],alltri);me.update()
arm=bpy.data.objects.new('Arms',me);sc.collection.objects.link(arm)
ob.hide_render=True
cam=bpy.data.cameras.new('Camera');cam.type='ORTHO';cam.ortho_scale=1.626
co=bpy.data.objects.new('Camera',cam);sc.collection.objects.link(co);sc.camera=co
focus=Vector((0,-.02,1.43));co.location=focus+Vector((0,-2,.99));co.rotation_euler=(focus-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='BLENDER_WORKBENCH';sh=sc.display.shading;sh.color_type='SINGLE'
sh.light='STUDIO';sh.show_cavity=True;sh.show_object_outline=True
sc.render.resolution_x=1600;sc.render.resolution_y=192;sc.render.resolution_percentage=100
sc.render.filepath=str(D/'qa/Arms.png');sc.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
