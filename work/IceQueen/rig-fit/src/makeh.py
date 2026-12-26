from pathlib import Path
s=Path('src/g.py').read_text()
s=s.replace("+.95*max(0,-spread-.04)","+1.43*max(0,-spread-.04)")
s=s.replace("ctr.influence=.58","""ctr.influence=.58
 dr=ctr.driver_add('influence').driver
 v=dr.variables.new();v.name='upper';v.type='TRANSFORMS'
 t=v.targets[0];t.id=R;t.bone_target=M+side+'Arm';t.transform_space='LOCAL_SPACE';t.transform_type='ROT_Z'
 dr.expression=f'.58-.36*min(1,max(0,-({sgn})*upper)/1.2)'""")
s=s.replace("ramp(a,466,422)","ramp(a,458,412)")
s=s.replace("  gain=[.94,.94,.78][idx]","  gain=[.914,.89,.714][idx]").replace("amt=side;gain=.34","amt=side;gain=.35")
s=s.replace("min(0,'+side+')*.135","min(0,'+side+')*.18")
Path("src/refine.py").write_text(s)
