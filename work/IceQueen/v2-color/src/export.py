import bpy,hashlib,sys,json,pathlib
base=pathlib.Path(__file__).resolve().parents[1]
assert pathlib.Path(bpy.data.filepath).resolve()==base/'Ice Queen v2 Color.blend'
# Export a glTF-native unlit color input. Never save this temporary node setup to the .blend.
for ob in bpy.context.scene.objects:
 if ob.type!='MESH':continue
 mat=ob.data.materials[0]
 tree=mat.node_tree
 tex=next(n for n in tree.nodes if n.type=='TEX_IMAGE')
 out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
 tree.links.new(tex.outputs[0],out.inputs[0])
for full in [True,False]:
 name='IceQueen-v2-Color'+('' if full else '-NoHair')+'.glb'
 for ob in bpy.context.scene.objects:
    ob.select_set(ob.type=='MESH' and (full or ob.name!='Hair'))
 status=bpy.ops.export_scene.gltf(filepath=str(base/name),export_format='GLB',use_selection=True,export_cameras=False,export_lights=False,export_materials='EXPORT',export_image_format='AUTO',export_texcoords=True,export_normals=True,export_yup=True,export_animations=False,export_skins=False,export_morph=False,export_draco_mesh_compression_enable=False)
 print(name,status)
 assert status=={'FINISHED'}
