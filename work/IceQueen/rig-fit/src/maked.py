from pathlib import Path
s=Path("src/c.py").read_text()
s=s.replace(" E[side+'Sleeve1'].parent", """ hang=E[side+'Sleeve1']
 k=bone(side+'Fall',C,(sign*339,318,-8),(sign*343,393,-16),'Sleeves',(sign,0,0))
 E[k].matrix=hang.matrix.copy()
 E[k].use_deform=False
 E[side+'Sleeve1'].parent""")
s=s.replace("for i in range(7):\n E","""b=E['Pouch'];b.head=pt(82,448,70);b.tail=pt(82,545,70);b.align_roll(Vector((0,1,0)))
for i in range(7):
 E""")
s=s.replace(" dr.expression=f'({-sgn})*min(0.245,max(0,{sgn}*q-0.18)*0.51)'",""" v=dr.variables.new();v.name='e';v.type='SINGLE_PROP'
 t=v.targets[0];t.id=R;t.data_path='pose.bones["'+M+side+'ForeArm"].rotation_quaternion[1]'
 dr.expression=f'({-sgn})*min(0.39,max(0,{sgn}*q-0.18)*(0.51+max(0,-e-0.31)*0.85))'
 ctr=R.pose.bones[side+'Sleeve1'].constraints.new('COPY_ROTATION')
 ctr.name='Drape toward floor';ctr.target=R;ctr.subtarget=side+'Fall';ctr.influence=.61""")
s=s.replace("min(1.83,max(0,{sgn}*u)*2.95)","min(1.53,max(0,{sgn}*u)*2.18)")
s=s.replace("[0,14,35,31,20]","[0,14,50,50,22]")
s=s.replace("r0=0;z=-19","r0=10 if idx<3 else 0;z=-15")
s=s.replace("move('Pouch',['60*max(0,-l)*f','-67*max(0,-l)*f','24*max(0,-l)*f'],sources)","""move('Pouch',['14*max(0,-l)*f','-16*max(0,-l)*f','-2*max(0,-l)*f'],sources)
driver('Pouch',0,'-0.7*max(0,-l)*f',sources)
driver('Pouch',2,'-0.52*max(0,-l)*f',sources)""")
s=s.replace("   elif reg[idx]=='skirt':","""   elif g==10 and 740<h<924:
    t=ramp(d,-3,48)
    q=(1-t)*np.clip((h-753)/163,0,1)+t*ramp(h,771,894)
    assign(o,idx,blend(M+side+'UpLeg',M+side+'Leg',q))
   elif g==46:
    assign(o,idx,blend(H,'Pouch',ramp(h,430,462)))
   elif reg[idx]=='skirt':""")
Path('src/refine.py').write_text(s)
