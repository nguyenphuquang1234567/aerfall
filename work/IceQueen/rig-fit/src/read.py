import bpy,pathlib
P=pathlib.Path(__file__).resolve().parents[1]
for f in [*P.glob('*.fbx'),*P.glob('*.glb')]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 if f.suffix=='.fbx':bpy.ops.import_scene.fbx(filepath=str(f))
 else:bpy.ops.import_scene.gltf(filepath=str(f))
 arm,=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
 print(f.name,len(arm.data.bones),[(a.name,a.frame_range[:]) for a in bpy.data.actions])
 for o in bpy.context.scene.objects:
  if o.type!='MESH' or not o.data.polygons:continue
  if not o.data.materials:print("other",o.name,len(o.data.polygons));continue
  print(o.name,len(o.data.vertices),len(o.data.polygons),len(o.vertex_groups),o.find_armature()==arm,[(n.image.name,n.image.size[:]) for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE'])
  assert o.find_armature()==arm
  assert all(abs(sum(t.weight for t in p.groups)-1)<.001 for p in o.data.vertices)
