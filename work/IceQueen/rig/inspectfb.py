import bpy,numpy as np,os
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.expanduser('~/Downloads/IceQueen-v2-NoHair.fbx'))
for o in bpy.context.scene.objects:
 print(o.name,o.type,o.dimensions[:],len(o.vertex_groups))
 if o.type=='ARMATURE':
  for b in o.data.bones:print(b.name,b.parent.name if b.parent else '-',np.round(o.matrix_world@b.head_local,3))
for o in bpy.context.scene.objects:
 if o.name=='Body':
  for g in o.vertex_groups:
   if 'Hand' in g.name or 'Leg' in g.name:
    v=np.array([o.matrix_world@p.co for p in o.data.vertices if any(w.group==g.index and w.weight>.2 for w in p.groups)])
    if len(v): print(g.name,len(v),v.min(0).round(2),v.max(0).round(2))
