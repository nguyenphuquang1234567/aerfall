from pathlib import Path
s=Path("src/e.py").read_text()
s=s.replace("sources={'l':","""R['Sleeve clearance']=1.
R.id_properties_ui('Sleeve clearance').update(min=0,max=1,description='Automatic shoulder correction for wide cuffs. Set zero for exact FK placement')
sources={'abL':(M+'LeftUpLeg','Z'),'abR':(M+'RightUpLeg','Z'),'l':""")
s=s.replace(" dr.expression=f'({-sgn})*min(0.455,max(0,{sgn}*q-0.18)*(0.66+max(0,-e-0.31)*1.20))'",""" v=dr.variables.new();v.name='clearance';v.type='SINGLE_PROP'
 t=v.targets[0];t.id=R;t.data_path='["Sleeve clearance"]'
 dr.expression=f'({-sgn})*clearance*min(0.69,max(0,{sgn}*q-0.18)*(0.66+max(0,-e-0.31)*1.20)+max(0,{sgn}*q-0.525)*2.20)'""")
s=s.replace(" amt=side;gain=.42"," amt=side;gain=.34")
s=s.replace("  gain=[.8,.9,.97][idx-4]","""  if idx==4:
   amt='(max(0,'+side+')+min(0,'+side+')*.135)'
  gain=[.8,.9,.97][idx-4]""")
s=s.replace(" move(key,[f'{ax}*abs({angle})' if ax else None,", """ ab='max(0,-abL)' if i<6 else 'max(0,abR)'
 bias=[0,79,148,149,79,32,0][idx]*sign
 move(key,[f'{ax}*abs({angle})+{bias}*{ab}*f' if ax else None,""")
s=s.replace("src2={**sources,'u'", "src2={**sources,'lean':(C,'X'),'u'")
s=s.replace("move(key,[None,'118*max(0,l,r)',None],src2)", "move(key,[None,'35*max(0,l,r)',None],src2)")
s=s.replace("f'{[0,0,39,43,24][jj]}*{disp}'", "f'{[0,0,39,43,24][jj]}*{disp}+{[0,0,58,37,35][jj]}*max(0,l,r)+{[0,0,103,172,144][jj]}*max(0,-lean)'")
s=s.replace("    if g in [2,3,4,8,10,16,17,18] or h<165:continue","""    if g==2:
     assign(o,idx,blend(D,side+'Lock1',.34*ramp(h,166,216)))
     continue
    if g in [3,4,8,10,16,17,18] or h<165:continue""")
s=s.replace("[196,248,317,442,548,630]","[183,265,335,453,550,630]")
s=s.replace("   elif g==46:","""   elif g in [26,30] and h>314:
    assign(o,idx,blend(C,M+'Spine1',ramp(h,314,361)))
   elif g==46:""")
Path('src/refine.py').write_text(s)
