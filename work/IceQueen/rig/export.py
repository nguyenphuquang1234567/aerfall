import bpy,pathlib
P=pathlib.Path(__file__).resolve().parent
rig=bpy.data.objects['IceQueen_Rig']
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 tree=o.data.materials[0].node_tree
 tex=next(n for n in tree.nodes if n.type=='TEX_IMAGE')
 out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
 bs=tree.nodes.new('ShaderNodeBsdfPrincipled')
 bs.inputs['Roughness'].default_value=.83
 tree.links.new(tex.outputs[0],bs.inputs[0]);tree.links.new(bs.outputs[0],out.inputs[0])
for full in [True,False]:
 for o in bpy.context.scene.objects:o.select_set(o==rig or (o.type=='MESH' and (full or o.name!='Hair')))
 name='IceQueen-Rig'+('' if full else '-NoHair')
 bpy.ops.export_scene.fbx(filepath=str(P/(name+'.fbx')),use_selection=True,object_types={'ARMATURE','MESH'},add_leaf_bones=False,bake_anim=False,path_mode='COPY',embed_textures=True,use_mesh_modifiers=False)
 if full:
  for ob in bpy.context.scene.objects:
   if ob.type=='MESH':
    t=ob.data.materials[0].node_tree
    t.links.new(next(n for n in t.nodes if n.type=='TEX_IMAGE').outputs[0],next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
  bpy.ops.export_scene.gltf(filepath=str(P/(name+'.glb')),use_selection=True,export_animations=False,export_skins=True,export_def_bones=False)
  for ob in bpy.context.scene.objects:
   if ob.type=='MESH':
    t=ob.data.materials[0].node_tree
    t.links.new(next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED').outputs[0],next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
