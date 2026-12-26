from pathlib import Path
s=Path("src/f.py").read_text()
s=s.replace("b=E['Pouch'];", """bone('Ribbon',D,(-87,142,42),(-87,224,42),'Hair')
b=E['Pouch'];""")
s=s.replace("sources={'abL'","""driver('Ribbon',0,'min(.8,max(0,raiseR-0.55)*.88)',{'raiseR':(M+'RightArm','Z')})
sources={'abL'""")
s=s.replace(" dr.expression=f'({-sgn})*clearance*min(0.69,max(0,{sgn}*q-0.18)*(0.66+max(0,-e-0.31)*1.20)+max(0,{sgn}*q-0.525)*2.20)'", """ v=dr.variables.new();v.name='spread';v.type='TRANSFORMS'
 t=v.targets[0];t.id=R;t.bone_target=M+side+'UpLeg';t.transform_space='LOCAL_SPACE';t.transform_type='ROT_Z'
 dr.expression=f'({-sgn})*clearance*min(.83,.87*max(0,2*asin(max(0,min(1,{sgn}*q)))-.774+.315*max(0,-e-.22)+.95*max(0,-spread-.04)))'""")
s=s.replace("22*max(0,-l,-0.56*r)*f","(22*max(0,-l,-0.56*r)+71*max(0,-abL))*f").replace("-24*max(0,-l,-0.56*r)*f","(-24*max(0,-l,-0.56*r)-25*max(0,-abL))*f").replace("-0.68*max(0,-l,-0.56*r)*f","(-0.68*max(0,-l,-0.56*r)-1.2*max(0,-abL))*f")
s=s.replace("blend(D,side+'Lock1',.34*ramp(h,166,216))","blend(D,'Ribbon',ramp(h,122,173))")
s=s.replace("ctr.influence=.5","ctr.influence=.58")
Path('src/refine.py').write_text(s)
