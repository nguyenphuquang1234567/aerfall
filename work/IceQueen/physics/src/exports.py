from pathlib import Path
import bpy,sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *

bpy.context.preferences.filepaths.save_version=0
sc.frame_end=241
sc.frame_set(1)
if True:
 bake=True
 rig=R
 links=[]
 for o in sc.objects:
  if o.type!='MESH':continue
  tree=o.data.materials[0].node_tree
  tex=next(n for n in tree.nodes if n.type=='TEX_IMAGE')
  out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
  bs=tree.nodes.new('ShaderNodeBsdfPrincipled')
  bs.inputs['Roughness'].default_value=.83
  tree.links.new(tex.outputs[0],bs.inputs[0])
  links.append((tree,tex,bs,out))
 for full in ([True] if bake else [True,False]):
  for o in sc.objects:o.select_set(o==rig or (o.type=='MESH' and (full or o.name!='Hair')))
  name='IceQueen-Gentle'
  for tree,tex,bs,out in links:tree.links.new(bs.outputs[0],out.inputs[0])
  sc.frame_set(1);bpy.context.view_layer.update()
  assert bpy.ops.export_scene.fbx(filepath=str(P/(name+'.fbx')),use_selection=True,object_types={'ARMATURE','MESH'},add_leaf_bones=False,bake_anim=bake,bake_anim_use_all_bones=True,bake_anim_use_nla_strips=False,bake_anim_use_all_actions=False,bake_anim_force_startend_keying=True,bake_anim_step=1.,bake_anim_simplify_factor=0.,path_mode='COPY',embed_textures=True,use_mesh_modifiers=False)=={'FINISHED'}
  if full:
   for tree,tex,bs,out in links:tree.links.new(tex.outputs[0],out.inputs[0])
   sc.frame_set(1);bpy.context.view_layer.update()
   assert bpy.ops.export_scene.gltf(filepath=str(P/(name+'.glb')),use_selection=True,export_animations=bake,export_animation_mode='SCENE',export_force_sampling=True,export_anim_slide_to_zero=True,export_skins=True,export_def_bones=False)=={'FINISHED'}
