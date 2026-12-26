from pathlib import Path
p=Path('src/refine.py')
s=Path('src/a.py').read_text().replace("2.02,max(0,{sgn}*u)*2.68","2.27,max(0,{sgn}*u)*5.65").replace("72*max(0,l,r)","220*max(0,l,r)").replace("[166,238,275,362]","[199,245,285,362]").replace("[171,239,317,442,548,630]","[195,246,317,442,548,630]")
s=s.replace("34*max(0,-l)*f","60*max(0,-l)*f").replace("-57*max(0,-l)*f","-67*max(0,-l)*f")
s=s.replace("  R.data.bones[side+'Drape'", """  # lift the envelope clear of the hip as the forearm comes in.
  k=side+'Drape'+str(j)
  move(k,[f'{sgn}*{[20,34][j]}*max(0,{sgn}*u)',f'{[9,30][j]}*max(0,{sgn}*u)',f'{[6,25][j]}*max(0,{sgn}*u)'],src1)
  R.data.bones[side+'Drape'""")
s=s.replace("if g in [2,3,4,8,10,16,17,18] or h<165:continue","if g in [2,3,4,8,10,16,17,18] or h<165:continue")
p.write_text(s)
