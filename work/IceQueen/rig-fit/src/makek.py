from pathlib import Path
s=Path("src/j.py").read_text()
s=s.replace(" E[M+side+'Arm'].parent=E[guard]",""" E[M+side+'Arm'].parent=E[guard]
 lift=bone(side+'Lift',C,(25*sign,274,0),(25*sign,274,-26),'Sleeves',(0,0,sign))
 E[lift].use_deform=E[guard].use_deform=False
 parent.parent=E[lift]""")
s=s.replace(" dr.expression=f'({-sgn})*clearance*min(.83", """ lift=f'(0.91*max(0,-({sgn})*q-.16))'
 dr.expression=f'({-sgn})*clearance*({lift}+min(.83""").replace("*spread-.04)))'", """*spread-.04))))'
 def lift_driver(name,c,expr):
  pb=R.pose.bones[side+'Lift'];pb.rotation_mode='XYZ'
  drv=pb.driver_add(name,c).driver
  for key,dp in [('q','pose.bones["'+M+side+'Arm"].rotation_quaternion[3]'),('clearance','["Sleeve clearance"]')]:
   v=drv.variables.new();v.name=key;v.type='SINGLE_PROP'
   t=v.targets[0];t.id=R;t.data_path=dp
  drv.expression=expr
 lift_driver('rotation_euler',1,f'{sgn}*clearance*{lift}')
 # local Z equals -sign * X
 lift_driver('location',2,f'-.036*clearance*{lift}')""")
Path("src/refine.py").write_text(s)
