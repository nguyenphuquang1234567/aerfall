import bpy
R=bpy.data.objects['IceQueen_Rig']
for b in R.data.bones:
 if b.name.startswith(('Hair3','LeftLock','Skirt01','Skirt03','Skirt04','LeftSleeve','LeftDrop','mixamorig:LeftLeg','mixamorig:LeftFoot')) or b.name in ['Root','mixamorig:Hips','mixamorig:LeftToeBase','mixamorig:LeftUpLeg']:
  print(b.name,b.parent.name if b.parent else 'None',[round(i,3) for i in b.head_local],[round(i,3)for i in b.tail_local])
bpy.ops.mesh.primitive_plane_add()
ob=bpy.context.object
m=ob.modifiers.new('p','CLOTH')
print('cloth',[(k,getattr(m.settings,k)) for k in ['quality','mass','tension_stiffness','shear_stiffness','bending_stiffness','pin_stiffness','air_damping','use_dynamic_mesh','time_scale','bending_model']])
print('cache',dir(m.point_cache)[-19:])
print('softbody',[(k,getattr(ob.modifiers.new('soft','SOFT_BODY').settings,k)) for k in ['goal_default','goal_spring','damping']])
