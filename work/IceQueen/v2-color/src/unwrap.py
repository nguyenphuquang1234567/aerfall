import bpy,numpy as np
from pathlib import Path
import math
p=Path(__file__).resolve().parents[1]
for name in ['Body','Hair','Head']:
 o=bpy.data.objects[name]
 bpy.ops.object.select_all(action='DESELECT')
 o.select_set(True)
 bpy.context.view_layer.objects.active=o
 m=o.data
 m.uv_layers.new(name='UVMap')
 bpy.ops.object.mode_set(mode='EDIT')
 bpy.ops.mesh.select_all(action='SELECT')
 bpy.ops.uv.smart_project(angle_limit=math.radians(56),island_margin=0.0,area_weight=0.2,correct_aspect=False,scale_to_bounds=False)
 bpy.ops.object.mode_set(mode='OBJECT')
 uv=np.array([u.uv[:] for u in m.uv_layers.active.data],np.float32)
 np.save(p/'cache'/(name+'-smart.npy'),uv)
 print(name,uv.shape,flush=True)
