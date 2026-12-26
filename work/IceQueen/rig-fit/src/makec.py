from pathlib import Path
s=Path('src/b.py').read_text()
s=s.replace("for i in range(7):\n E",''' # Add an FK offset for the volume of the sleeve and skirt. Sample raw arm input to avoid a dependency loop.
 parent=E[M+side+'Arm'].parent
 guard=bone(side+'Clearance',parent.name,(109*sign,295,0),(109*sign,295,-28),'Sleeves',(0,0,sign))
 E[M+side+'Arm'].parent=E[guard]
for i in range(7):
 E''')
s=s.replace(" for j in range(2):\n  expr",''' pb=R.pose.bones[side+'Clearance']
 pb.rotation_mode='XYZ'
 dr=pb.driver_add('rotation_euler',1).driver
 v=dr.variables.new();v.name='q';v.type='SINGLE_PROP'
 t=v.targets[0];t.id=R;t.data_path='pose.bones["'+M+side+'Arm"].rotation_quaternion[3]'
 dr.expression=f'({-sgn})*min(0.245,max(0,{sgn}*q-0.18)*0.51)'
 for j in range(2):
  expr''')
s=s.replace("2.27,max(0,{sgn}*u)*5.65","1.83,max(0,{sgn}*u)*2.95")
s=s.replace("  move(k,[f'{sgn}*{[20,34][j]}*max(0,{sgn}*u)',f'{[9,30][j]}*max(0,{sgn}*u)',f'{[6,25][j]}*max(0,{sgn}*u)'],src1)","""  if j==1:
   for q in [1,2,3,4]:
    fac=[0,25,74,128,167][q]
    move(side+'Sleeve'+str(q),[f'{sgn}*{[0,14,35,31,20][q]}*max(0,{sgn}*u)*max(0,1+e*0.82)',None,None],src1)""")
s=s.replace("r0=round(y0+9,3);z=round(z0-(1282-520),3)","r0=0;z=-19")
s=s.replace("15*{angle}","7*{angle}").replace("[0,13,32,31,18,8,0]","[0,22,37,54,24,8,0]").replace("gain=.27","gain=.49")
s=s.replace("[475,574,610,704,838,982]","[447,503,588,704,838,982]")
s=s.replace("[195,246,317,442,548,630]","[196,248,317,442,548,630]")
s=s.replace("move(key,[None,'220*max(0,l,r)',None],sources)","""src2={**sources,'u':(M+'LeftArm','Z'),'w':(M+'RightArm','Z')}
 move(key,[None,'118*max(0,l,r)',None],src2)
 for jj in [2,3,4]:
  fac=max(0,abs(j-3)-.8)/2.2
  q='max(0,u)' if j>3 else 'max(0,-w)'
  disp=f'({fac:.3f}*min(1,{q}*2.9))'
  move('Hair%d.%d'%(j,jj),[None,f'{[0,0,39,43,24][jj]}*{disp}',None],src2)""")
s=s.replace("cuff=ramp(a,157,232)*ramp(a,448,411)","cuff=ramp(a,157,232)*ramp(a,466,422)")
s=s.replace("reg[idx].startswith('sleeve') and a>151","(reg[idx].startswith('sleeve') or (reg[idx].startswith('hand') and a<466)) and a>151")
s=s.replace("    bend=ramp(a,215,291)","    bend=ramp(a,215,291)")
s=s.replace("    normal=blend(M+side+'Arm',M+side+'ForeArm',bend)","    normal=blend(blend(M+side+'Arm',M+side+'ForeArm',bend),M+side+'Hand',ramp(a,431,473))")
s=s.replace("    sleeve=chain","    sleeve=chain")
s=s.replace("ramp(h,325,403)*ramp(a,206,252)","ramp(h,330,419)*ramp(a,208,260)")
Path('src/refine.py').write_text(s)
